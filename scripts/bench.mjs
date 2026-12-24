// Walks a fixed route through the store in a real browser and reports frame pacing.
// npm run build && npm run preview, then: npm run bench -- [--width 1280 --height 720 --dpr 1.5 --channel chrome --quality auto --cpu 1 --headed]
import { BASE, launch } from './browser.mjs'

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : (process.argv[i + 1] ?? true) }
const width = Number(arg('width', 1280)), height = Number(arg('height', 720)), dpr = Number(arg('dpr', 1.5)), cpu = Number(arg('cpu', 1))
const quality = arg('quality', 'auto')
const { browser, page, errors } = await launch({ channel: arg('channel', 'chrome'), width, height, headless: !process.argv.includes('--headed'), dpr })
if (cpu > 1) await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: cpu })
await page.addInitScript((q) => { if (!localStorage.getItem('marjaneverse:v1')) localStorage.setItem('marjaneverse:v1', JSON.stringify({ settings: { quality: q }, helped: true })) }, quality)
const t0 = Date.now()
await page.goto(`${BASE}/?debug`)
await page.waitForFunction(() => window.mv, null, { timeout: 60000 })
const ready = Date.now() - t0

const result = await page.evaluate(async () => {
  const mv = window.mv
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
  const H = Math.PI / 2
  // name, seconds, [x, z, yaw] waypoints
  const legs = [
    ['entrance hall', 5, [[0, 18, 0], [0, 12, 0.5], [0, 9, -0.5]]],
    ['aisles', 7, [[-0.5, 9, 0], [-0.5, -9, 0], [-0.5, -12, H], [-5.5, -11, Math.PI], [-5.5, 6, Math.PI]]],
    ['shelf close-up', 4, [[-0.7, 4, H], [-0.7, -4, H]]],
    ['fresh produce', 5, [[-13, 8, 0.8], [-15, 0, 1.4], [-13.5, -6, 0.3]]],
    ['bakery and spices', 5, [[-18, -13, 0], [-5, -13, 0], [6, -13.5, -0.6]]],
    ['checkouts', 4, [[-10, 9.5, 2.6], [12, 9.5, 3.6]]],
  ]
  // Time spent per frame: scripts on the processor, drawing on the graphics chip
  const gl = mv.renderer.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2')
  let cpuMs = [], gpuMs = [], open = [], nth = 0
  const frame = mv.frame.bind(mv), render = mv.render.bind(mv)
  mv.frame = (dt, ms) => { const t = performance.now(); frame(dt, ms); cpuMs.push(performance.now() - t) }
  mv.render = () => {
    const q = ext && ++nth % 5 === 0 ? gl.createQuery() : null
    if (q) gl.beginQuery(ext.TIME_ELAPSED_EXT, q)
    render()
    if (q) { gl.endQuery(ext.TIME_ELAPSED_EXT); open.push(q) }
    open = open.filter((x) => { if (!gl.getQueryParameter(x, gl.QUERY_RESULT_AVAILABLE)) return true; if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) gpuMs.push(gl.getQueryParameter(x, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(x); return false })
  }
  const mid = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? +s[s.length >> 1].toFixed(1) : null }
  const cost = () => { const r = { 'cpu ms': mid(cpuMs), 'gpu ms': mid(gpuMs) }; cpuMs = []; gpuMs = []; return r }
  const run = (seconds, pts) => new Promise((done) => {
    const ms = []
    let last = 0, begin = 0
    const step = (ts) => {
      if (!begin) begin = ts
      if (last) ms.push(ts - last)
      last = ts
      const k = Math.min(1, (ts - begin) / 1000 / seconds) * (pts.length - 1)
      const i = Math.min(pts.length - 2, Math.floor(k)), f = k - i, a = pts[i], b = pts[i + 1]
      mv.debugPose({ x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, yaw: a[2] + (b[2] - a[2]) * f, y: 1.62, pitch: -0.08 })
      if (k >= pts.length - 1) done(ms); else requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  })
  const stat = (ms) => { const s = [...ms].sort((a, b) => a - b); const sum = s.reduce((x, y) => x + y, 0); return { fps: +(1000 * s.length / sum).toFixed(1), p95: +s[Math.floor(s.length * 0.95)].toFixed(1), p99: +s[Math.floor(s.length * 0.99)].toFixed(1), worst: +s.at(-1).toFixed(1), slow: ms.filter((x) => x > 34).length } }
  mv.debugPose({ x: 0, z: 17, yaw: 0, y: 1.62, pitch: -0.05 })
  await sleep(1500)
  const rows = {}, all = []
  for (const [name, sec, pts] of legs) { const ms = await run(sec, pts); all.push(...ms); const d = mv.debugState(); rows[name] = { ...stat(ms), ...cost(), scale: +d.scale.toFixed(2), relief: d.relief, calls: d.calls, ktris: Math.round(d.tris / 1000) } }
  rows['WHOLE STORE'] = stat(all)
  for (const id of ['meknes', 'atlas']) {
    await mv.enterTerroir(id); await sleep(700)
    const ms = await run(4, [[0, 7, 0], [6, -2, 1.2], [-4, -6, 3]])
    const d = mv.debugState()
    rows[`terroir ${id}`] = { ...stat(ms), ...cost(), scale: +d.scale.toFixed(2), relief: d.relief, calls: d.calls, ktris: Math.round(d.tris / 1000) }
    mv.leaveTerroir(); await sleep(1100)
  }
  const d = mv.debugState()
  return { rows, canvas: `${mv.renderer.domElement.width}x${mv.renderer.domElement.height}`, gpu: d.gpu, tier: d.tier, heapMB: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1048576), geometries: d.geometries, textures: d.textures }
})
console.log(`${result.gpu}\ntier ${result.tier}, canvas ${result.canvas}, ready in ${ready} ms, JS heap ${result.heapMB} MB, ${result.geometries} geometries, ${result.textures} textures`)
console.table(result.rows)
if (errors.length) console.log('errors:\n' + errors.join('\n'))
await browser.close()
process.exit(errors.length ? 1 : 0)
