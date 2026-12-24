import { effect } from '@preact/signals'
import * as THREE from 'three'
import { Governor } from '../core/governor.ts'
import { NavGrid, resolveCircle, type Point } from '../core/nav.ts'
import type { TerroirId } from '../core/cart.ts'
import { DEPARTMENTS, deptById } from '../data/departments.ts'
import { terroirById } from '../data/missions.ts'
import { productById, type DeptId } from '../data/products.ts'
import { nameOf, t } from '../i18n.ts'
import {
  caption, cart, checkout, guide, inspect, locked, panel, prompt, say, session, settings, stamps, stats, tea, terroir, touch, view, zone, type World,
} from '../state.ts'
import { buildLabelAtlas, buildSignAtlas, buildZellige, heldLabel, type LabelAtlas, type SignAtlas } from '../world/atlas.ts'
import { buildExterior } from '../world/exterior.ts'
import { ProductField, singleGeometry, type Slot } from '../world/field.ts'
import { Market } from '../world/market.ts'
import { glowMaterial, productMaterial, shared } from '../world/materials.ts'
import { moroccoHour, paletteFor } from '../world/mood.ts'
import { People } from '../world/people.ts'
import { CAT, GONDOLAS, GONDOLA, LANES, LANE_Z, OBSTACLES, PORTALS, portalStand, START, STORE, TEA } from '../world/plan.ts'
import { basketSpot, buildCart, buildCat, GuidePath, portalWindow, type WindowLook } from '../world/props.ts'
import { displayDims, type GeoKey } from '../world/shapes.ts'
import type { TerroirWorld } from '../world/terroir.ts'
import { Sound } from './audio.ts'
import { Input } from './input.ts'
import { sharpness, type Gpu, type TierSpec } from './quality.ts'

type Mode = 'title' | 'entering' | 'play' | 'inspect' | 'checkout' | 'tea' | 'busy'
interface Pose { x: number; y: number; z: number; yaw: number; pitch: number }
interface Hotspot { x: number; y: number; z: number; reach: number; text: () => string; act: () => void; when?: () => boolean }

const EYE = 1.62
const RADIUS = 0.42
const WINDOWS: Record<TerroirId, WindowLook> = {
  meknes: { top: '#3f86cf', hor: '#e4eee9', hill: '#7f9458', ground: '#a8935a', tree: '#7d9159', trunk: '#7d6a55', sun: [0.55, 0.62], kind: 0 },
  tafilalet: { top: '#4a86c4', hor: '#fbdcb0', hill: '#d98f4c', ground: '#d9ab6e', tree: '#4c7f3c', trunk: '#8a6a48', sun: [-0.5, 0.36], kind: 1 },
  souss: { top: '#4b93d6', hor: '#f3e3c4', hill: '#b58a5a', ground: '#c99a63', tree: '#7b8a45', trunk: '#84705a', sun: [0.4, 0.6], kind: 0 },
  atlas: { top: '#2f74bd', hor: '#dcebf5', hill: '#4d7550', ground: '#6f9a4c', tree: '#2f6048', trunk: '#6e5544', sun: [-0.45, 0.6], kind: 0 },
}
const ease = (x: number) => x * x * (3 - 2 * x)
const lerp = (a: number, b: number, k: number) => a + (b - a) * k
const angle = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k
const nextFrame = () => new Promise<void>((r) => { const id = setTimeout(r, 60); requestAnimationFrame(() => { clearTimeout(id); setTimeout(r, 0) }) })

export class Engine implements World {
  readonly renderer: THREE.WebGLRenderer
  private readonly camera = new THREE.PerspectiveCamera(60, 1, 0.08, 220)
  private readonly scene = new THREE.Scene()
  /** Trolley and held product: drawn on top so they never cut into shelves. */
  private readonly hand = new THREE.Scene()
  private readonly storeGroup = new THREE.Group()
  private readonly spec: TierSpec
  private readonly gpu: Gpu
  private readonly input: Input
  private readonly sound = new Sound()
  private readonly gov: Governor

  private signs!: SignAtlas
  private labels!: LabelAtlas
  private zellige!: THREE.Texture
  private field!: ProductField
  private productMat!: THREE.ShaderMaterial
  private market!: Market
  private exterior!: THREE.Group
  private people!: People
  private nav!: NavGrid
  private path = new GuidePath()
  private cat!: ReturnType<typeof buildCat>
  private readonly windows: THREE.Mesh[] = []

  private readonly cartRoot = new THREE.Group()
  private cartItems: ProductField | null = null
  private cartDirty = true
  private readonly spots = new Map<string, THREE.Vector3>()

  private mode: Mode = 'title'
  private pose: Pose = { x: 7, y: 2.4, z: 44, yaw: 0.16, pitch: 0.06 }
  private vel = { x: 0, z: 0 }
  private walked = 0
  private stride = 0
  private cartYaw = 0
  private tween: { from: Pose; to: Pose; t: number; dur: number; via?: Pose; done?: () => void } | null = null
  private hover: Slot | null = null
  private hot: Hotspot | null = null
  private held: { mesh: THREE.Mesh; tex: THREE.Texture; mat: THREE.ShaderMaterial; slot: Slot; from: THREE.Vector3; k: number; dir: 1 | -1; spin: number; tilt: number; dims: readonly number[]; add: boolean } | null = null
  private goal: { x: number; z: number; label: string; t: number } | null = null
  private terroirWorld: TerroirWorld | null = null
  private back: Pose | null = null
  private lane = 0
  private belt: { meshes: THREE.Mesh[]; t: number; beeped: number } | null = null
  private teaSet: { group: THREE.Group; pot: THREE.Mesh; stream: THREE.Mesh; fill: THREE.Mesh; foam: THREE.Mesh; pouring: boolean } | null = null
  private catT = 0
  private announce = 40
  private now = 0
  private last = 0
  private running = false
  private lost = false
  private frameN = 0
  private slowFor = 0
  private readonly fps = { n: 0, t: 0, calls: 0, tris: 0 }
  private readonly ray = { o: new THREE.Vector3(), d: new THREE.Vector3() }
  private zoneT = 0
  private doorOpen = 0
  private hotspots: Hotspot[] = []

  constructor(canvas: HTMLCanvasElement, spec: TierSpec, gpu: Gpu) {
    this.spec = spec
    this.gpu = gpu
    THREE.ColorManagement.enabled = false
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: spec.msaa, alpha: false, stencil: false, powerPreference: 'high-performance', precision: 'highp' })
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace
    this.renderer.toneMapping = THREE.NoToneMapping
    this.renderer.autoClear = false
    this.renderer.info.autoReset = false
    this.renderer.setClearColor(0xdbe6f0, 1)
    this.scene.matrixWorldAutoUpdate = true
    const cap = sharpness(spec, innerWidth, innerHeight, devicePixelRatio)
    this.gov = new Governor({ minScale: cap * spec.floor, maxScale: cap, targetMs: 16.7 })
    this.input = new Input(canvas)
    this.input.onAction = () => this.interact()
    this.input.onTap = (x, y) => this.tap(x, y)
    this.input.onKey = (c) => this.key(c)
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; this.running = false; view.value = 'catalog'; say(t('lostContext'), 'info') })
    addEventListener('resize', () => this.resize())
    document.addEventListener('visibilitychange', () => { this.sound.suspend(document.hidden); if (!document.hidden) this.last = performance.now() })
    this.resize()
  }

  // ── building ──────────────────────────────────────────────────────
  async build(progress: (k: number) => void) {
    const s = this.spec
    const max = this.gpu.maxTexture
    const palette = paletteFor(moroccoHour())
    shared.uSky.value.setRGB(...(palette.sky as [number, number, number]))
    const step = async (k: number) => { progress(k); await nextFrame() }
    await step(0.08)
    this.labels = buildLabelAtlas(Math.min(s.labelAtlas, max), s.aniso)
    await step(0.3)
    this.signs = buildSignAtlas(max < 4096 ? 0.5 : s.signScale, s.aniso)
    this.zellige = buildZellige(Math.max(2, s.aniso))
    await step(0.45)
    this.productMat = productMaterial(this.labels.texture, s.sheen)
    this.field = new ProductField(this.productMat, this.labels)
    this.field.hiDistance = s.hiDistance
    this.field.viewDistance = s.viewDistance
    this.market = new Market(this.signs, this.zellige, this.field, palette, { gloss: s.gloss, hi: s.hiShapes, density: s.density })
    await step(0.72)
    this.exterior = buildExterior(this.signs, palette)
    this.nav = new NavGrid(STORE, OBSTACLES)
    this.people = new People(this.nav, s.shoppers)
    await step(0.84)
    for (const p of PORTALS) { const m = portalWindow(WINDOWS[p.id], p.yaw); m.position.set(p.x + Math.sin(p.yaw) * 0.03, 0, p.z + Math.cos(p.yaw) * 0.03); this.windows.push(m); this.storeGroup.add(m) }
    this.cat = buildCat(this.signs.white, this.signs.texture)
    this.cat.group.position.set(CAT.x, 0.37, CAT.z)
    this.cat.group.rotation.y = -1.1
    this.buildTea()
    this.storeGroup.add(this.market.group, this.people.group, this.cat.group, this.path.mesh)
    this.scene.add(this.storeGroup, this.exterior)
    this.cartRoot.add(buildCart(this.signs))
    this.hand.add(this.cartRoot)
    this.hotspots = this.makeHotspots()
    effect(() => { void cart.value; this.cartDirty = true })
    effect(() => { void settings.value.sound; void settings.value.music; this.sound.volume() })
    effect(() => { if (panel.value) { this.input.unlock(); this.input.enabled = false } else this.input.enabled = this.mode === 'play' })
    await step(0.92)
    // Compile and upload before the curtain rises, not during the first steps
    this.applyPose()
    this.field.update(this.camera.position, 0)
    this.renderer.compile(this.scene, this.camera)
    this.renderer.compile(this.hand, this.camera)
    this.render()
    await step(1)
  }

  private buildTea() {
    const p = productById('theiere')!, g = productById('verres')!
    const uv = { u0: 0, v0: 0, u1: 0, v1: 0 }
    const mk = (pp: typeof p, key: GeoKey) => { const m = new THREE.Mesh(singleGeometry(pp, displayDims(pp), key, 0, uv), this.freeMat()); m.frustumCulled = false; return m }
    const group = new THREE.Group()
    const pot = mk(p, 'teapot'), glass = mk(g, 'glass')
    pot.position.set(-0.2, 0.75, 0.02); glass.position.set(0.12, 0.75, 0.04)
    const cyl = (r: number, r2: number, c: [number, number, number]) => new THREE.Mesh(new THREE.CylinderGeometry(r, r2, 1, 12).translate(0, 0.5, 0), glowMaterial(new THREE.Color(...c), 0.92))
    const stream = cyl(0.0035, 0.0045, [0.72, 0.5, 0.16]), fill = cyl(0.026, 0.021, [0.74, 0.5, 0.14]), foam = cyl(0.027, 0.026, [0.97, 0.93, 0.78])
    stream.visible = false
    fill.position.set(0.12, 0.756, 0.04); fill.scale.y = 0.001
    foam.position.set(0.12, 0.76, 0.04); foam.scale.y = 0.001
    group.add(pot, glass, fill, foam, stream)
    for (const [x, z] of [[0.2, -0.12], [0.06, -0.16], [0.24, 0.12]] as const) { const q = new THREE.Mesh(glass.geometry, glass.material); q.position.set(x, 0.75, z); q.frustumCulled = false; group.add(q) }
    group.position.set(TEA.x, 0, TEA.z)
    this.storeGroup.add(group)
    this.teaSet = { group, pot, stream, fill, foam, pouring: false }
  }

  /** Same look as shelf stock, but placed by its own matrix instead of an instance offset. */
  private freeMat(tex?: THREE.Texture): THREE.ShaderMaterial {
    const m = productMaterial(tex ?? this.labels.texture, this.spec.sheen)
    m.vertexShader = m.vertexShader
      .replace('vec3 v = normalize(cameraPosition - p);', 'p = (modelMatrix * vec4(p, 1.)).xyz; n = normalize(mat3(modelMatrix) * n); vec3 v = normalize(cameraPosition - p);')
    return m
  }

  private makeHotspots(): Hotspot[] {
    const out: Hotspot[] = PORTALS.map((p) => {
      const at = portalStand(p, 0.1)
      return { x: at.x, y: 1.6, z: at.z, reach: 4, text: () => t('enterTerroir', nameOf(terroirById(p.id).name)), act: () => void this.enterTerroir(p.id) }
    })
    out.push({ x: CAT.x, y: 0.5, z: CAT.z, reach: 2.6, text: () => t('petCat'), act: () => this.pet() })
    out.push({ x: TEA.x, y: 0.85, z: TEA.z, reach: 2.7, text: () => t('pourTea'), act: () => this.startTea() })
    LANES.forEach((x) => out.push({ x: x + 0.1, y: 0.95, z: 12.6, reach: 3.1, text: () => (cart.value.length ? t('payHere') : t('emptyLane')), act: () => { if (cart.value.length) this.startCheckout(); else say(t('emptyLane'), 'info') } }))
    out.push({ x: 0, y: 1.5, z: STORE.z1, reach: 3, text: () => t('goOutside'), act: () => this.toTitle() })
    return out
  }

  // ── main loop ─────────────────────────────────────────────────────
  start() {
    if (this.running || this.lost) return
    this.running = true
    this.last = performance.now()
    const loop = (ts: number) => {
      if (!this.running) return
      requestAnimationFrame(loop)
      if (document.hidden) { this.last = ts; return }
      // A panel is open: the world idles at half rate and gives the battery a break.
      if (panel.value && ++this.frameN % 2) return
      const ms = ts - this.last
      if (ms < 4) return
      this.last = ts
      this.frame(Math.min(0.05, ms / 1000), ms)
    }
    requestAnimationFrame(loop)
  }
  stop() { this.running = false; this.input.unlock() }

  private frame(dt: number, ms: number) {
    this.now += dt
    shared.uTime.value = this.now
    this.sound.tick()
    if (this.tween) this.runTween(dt)
    else if (this.mode === 'title') this.idleTitle()
    if (this.mode === 'play') this.walk(dt)
    if (this.mode === 'play' && !panel.value) this.aim()
    if (this.held) this.updateHeld(dt)
    if (this.belt) this.runBelt(dt)
    if (this.mode === 'tea') this.runTea(dt)
    this.applyPose()

    const p = this.camera.position
    if (this.terroirWorld) this.terroirWorld.update(dt, p)
    else {
      this.people.update(dt, this.mode === 'title' ? { x: 999, z: 999 } : p)
      this.field.update(p, this.now)
      const near = p.z > 9
      this.exterior.visible = near
      const want = Math.abs(p.x) < 4 && Math.abs(p.z - STORE.z1) < 4.5 ? 1 : 0
      if (want && this.doorOpen === 0 && this.mode !== 'title') this.sound.play('door')
      this.doorOpen = Math.min(1, Math.max(0, this.doorOpen + (want ? dt : -dt) * 1.5))
      this.market.setDoor(ease(this.doorOpen))
      this.animateCat(dt)
      this.guideTick(dt)
      if (this.mode === 'play') this.storeLife(dt)
    }
    if (this.cartDirty && !this.held) this.rebuildCart()
    this.placeCart(dt)
    this.render()
    this.measure(dt, ms)
  }

  private render() {
    const r = this.renderer
    r.info.reset()
    r.clear()
    r.render(this.scene, this.camera)
    this.fps.calls = r.info.render.calls
    this.fps.tris = r.info.render.triangles
    if (this.cartRoot.visible || this.held) {
      r.clearDepth()
      r.render(this.hand, this.camera)
      this.fps.calls = r.info.render.calls
      this.fps.tris = r.info.render.triangles
    }
  }

  private measure(dt: number, ms: number) {
    if (!panel.value && this.mode !== 'busy' && this.gov.frame(ms)) {
      this.resize()
      const s = this.spec
      this.field.hiDistance = this.gov.relief > 0 ? 0 : s.hiDistance
      this.field.viewDistance = this.gov.relief > 1 ? 18 : s.viewDistance
    }
    this.fps.n++
    this.fps.t += ms
    if (this.fps.t >= 500) {
      const avg = this.fps.t / this.fps.n
      if (settings.value.showStats) stats.value = { fps: 1000 / avg, ms: avg, scale: this.gov.scale, calls: this.fps.calls, tris: this.fps.tris, tier: this.spec.tier, gpu: this.gpu.name }
      else if (stats.value) stats.value = null
      this.slowFor = avg > 70 && this.gov.relief >= 2 ? this.slowFor + 0.5 : 0
      if (this.slowFor > 8) { this.slowFor = -9999; say(t('slowDevice'), 'info') }
      this.fps.n = 0; this.fps.t = 0
    }
    void dt
  }

  private resize() {
    const w = innerWidth, h = innerHeight
    const cap = sharpness(this.spec, w, h, devicePixelRatio)
    this.gov.limits(cap * this.spec.floor, cap)
    // Whole pixels, so the viewport never sticks out of the canvas by one
    this.renderer.setSize(Math.floor(w * this.gov.scale), Math.floor(h * this.gov.scale), false)
    this.camera.aspect = w / h
    // Never narrower than 80 degrees across, or a squarish window feels like looking through a tube
    this.camera.fov = w < h ? 74 : Math.min(76, Math.max(63, (2 * Math.atan(Math.tan(0.7) / (w / h)) * 180) / Math.PI))
    this.camera.updateProjectionMatrix()
  }

  private applyPose() {
    const p = this.pose
    const calm = settings.value.reducedMotion
    const bob = calm || this.mode !== 'play' ? 0 : Math.sin(this.stride * 2) * 0.012 * Math.min(1, Math.hypot(this.vel.x, this.vel.z) / 2.5)
    this.camera.position.set(p.x, p.y + bob, p.z)
    this.camera.rotation.set(p.pitch, p.yaw, 0, 'YXZ')
    this.camera.updateMatrixWorld()
  }

  private runTween(dt: number) {
    const w = this.tween!
    w.t = Math.min(1, w.t + dt / w.dur)
    const k = ease(w.t)
    const { from: a, to: b, via } = w
    const mixP = (p: Pose, q: Pose, s: number): Pose => ({ x: lerp(p.x, q.x, s), y: lerp(p.y, q.y, s), z: lerp(p.z, q.z, s), yaw: angle(p.yaw, q.yaw, s), pitch: lerp(p.pitch, q.pitch, s) })
    this.pose = via ? mixP(mixP(a, via, k), mixP(via, b, k), k) : mixP(a, b, k)
    if (w.t >= 1) { this.tween = null; w.done?.() }
  }
  private fly(to: Pose, dur: number, done?: () => void, via?: Pose) {
    this.tween = { from: { ...this.pose }, to, t: 0, dur: settings.value.reducedMotion ? Math.min(dur, 0.35) : dur, ...(via && { via }), ...(done && { done }) }
  }

  private idleTitle() {
    const k = settings.value.reducedMotion ? 0 : this.now
    const tall = innerWidth < innerHeight
    const z = tall ? 56 : 43
    const x = 4 + Math.sin(k * 0.09) * 4, zz = z - Math.sin(k * 0.07) * 2
    // Keep the entrance beside the welcome card, whichever side the language puts it on
    const aside = tall || innerWidth < 760 ? 0 : document.documentElement.dir === 'rtl' ? -0.25 : 0.25
    this.pose = { x, y: 2.1 + Math.sin(k * 0.13) * 0.35, z: zz, yaw: Math.atan2(x, zz - STORE.z1) + aside, pitch: tall ? -0.06 : 0.07 }
  }

  // ── title and entrance ────────────────────────────────────────────
  enter() {
    this.sound.start()
    if (this.mode !== 'title') { this.resume(); return }
    this.mode = 'entering'
    this.sound.play('chime')
    view.value = 'world'
    this.input.lock()
    this.fly({ x: START.x, y: EYE, z: START.z, yaw: 0, pitch: -0.03 }, 4.4, () => {
      this.mode = 'play'
      this.cartYaw = 0
      this.input.enabled = !panel.value
      this.sound.setPlace('store')
    }, { x: 0.4, y: 1.9, z: 31, yaw: 0, pitch: 0.05 })
  }
  resume() { if (this.mode === 'play') { this.input.enabled = true; this.input.lock() } }
  toTitle() {
    this.input.unlock(); this.input.enabled = false
    prompt.value = null; zone.value = null
    this.stopGuide()
    void this.wipe(() => { this.mode = 'title'; view.value = 'title'; this.sound.setPlace('outside') })
  }

  // ── walking ───────────────────────────────────────────────────────
  private walk(dt: number) {
    const inp = this.input
    this.pose.yaw += inp.dYaw + inp.turn() * dt * 1.9
    this.pose.pitch = Math.max(-1.25, Math.min(1.1, this.pose.pitch + inp.dPitch))
    inp.dYaw = inp.dPitch = 0
    const m = inp.move()
    const speed = m.run ? 4.6 : 2.7
    const s = Math.sin(this.pose.yaw), c = Math.cos(this.pose.yaw)
    const tx = (m.x * c - m.y * s) * speed, tz = (-m.x * s - m.y * c) * speed
    const k = 1 - Math.exp(-dt * 11)
    this.vel.x += (tx - this.vel.x) * k
    this.vel.z += (tz - this.vel.z) * k
    const v = Math.hypot(this.vel.x, this.vel.z)
    if (v < 0.01) { this.vel.x = this.vel.z = 0; return }
    let next: Point = { x: this.pose.x + this.vel.x * dt, z: this.pose.z + this.vel.z * dt }
    if (this.terroirWorld) {
      const w = this.terroirWorld
      for (const tr of w.trees) { const dx = next.x - tr.x, dz = next.z - tr.z, d = Math.hypot(dx, dz), q = tr.r + 0.3; if (d < q && d > 1e-4) next = { x: tr.x + (dx / d) * q, z: tr.z + (dz / d) * q } }
      const d = Math.hypot(next.x, next.z)
      if (d > 25) next = { x: (next.x / d) * 25, z: (next.z / d) * 25 }
      if (Math.abs(next.x - w.exit.x) < 1 && Math.abs(next.z - w.exit.z) < 0.5) { this.leaveTerroir(); return }
      this.pose.y += (w.heightAt(next.x, next.z) + EYE - this.pose.y) * Math.min(1, dt * 10)
    } else {
      next = this.people.push(next, RADIUS)
      next = resolveCircle(next, RADIUS, OBSTACLES)
      next.x = Math.min(STORE.x1 - RADIUS, Math.max(STORE.x0 + RADIUS, next.x))
      next.z = Math.min(STORE.z1 - RADIUS, Math.max(STORE.z0 + RADIUS, next.z))
      for (const p of PORTALS) { const a = portalStand(p, 0.6); if (Math.hypot(next.x - a.x, next.z - a.z) < 0.55) { void this.enterTerroir(p.id); return } }
    }
    const moved = Math.hypot(next.x - this.pose.x, next.z - this.pose.z)
    this.pose.x = next.x; this.pose.z = next.z
    this.walked += moved
    session.meters += moved
    const before = Math.floor(this.stride / Math.PI)
    this.stride += moved * 2.1
    if (Math.floor(this.stride / Math.PI) !== before) this.sound.play('step')
  }

  // ── looking at things ─────────────────────────────────────────────
  private setRay(sx = 0, sy = 0) {
    this.ray.o.copy(this.camera.position)
    this.ray.d.set(sx, sy, 0.5).unproject(this.camera).sub(this.ray.o).normalize()
  }
  private aim() {
    const free = !locked.value && !touch.value && this.input.mouse.over
    if (free) this.setRay((this.input.mouse.x / innerWidth) * 2 - 1, 1 - (this.input.mouse.y / innerHeight) * 2)
    else this.setRay()
    this.look()
  }
  private look() {
    const { o, d } = this.ray
    this.hover = null
    this.hot = null
    let best = 0.9
    const consider = (h: Hotspot) => {
      const x = h.x - o.x, y = h.y - o.y, z = h.z - o.z, l = Math.hypot(x, y, z)
      if (l > h.reach || (h.when && !h.when())) return
      const dot = (x * d.x + y * d.y + z * d.z) / l
      if (dot > best) { best = dot; this.hot = h }
    }
    const w = this.terroirWorld
    if (w) {
      for (const tg of w.targets) if (!tg.taken) consider({ x: tg.x, y: tg.y + 0.4, z: tg.z, reach: 3.4, text: () => t('harvest'), act: () => this.harvest(tg) })
      consider({ x: w.exit.x, y: this.pose.y, z: w.exit.z, reach: 4, text: () => t('backToStore'), act: () => this.leaveTerroir() })
    } else {
      const hit = this.field.pickLoose(o, d, touch.value ? 4 : 3.2)
      if (hit) this.hover = hit.slot
      else for (const h of this.hotspots) consider(h)
    }
    this.field.hover(this.hover?.id ?? -1)
    const h = this.hover as Slot | null
    const text = h ? nameOf(h.product.name) : (this.hot as Hotspot | null)?.text()
    if (text !== prompt.value?.text) prompt.value = text ? { text, ...(h && { sub: h.product.id }) } : null
  }
  interact() {
    if (panel.value) return
    if (this.mode !== 'play') return
    if (this.hover) this.grab(this.hover)
    else (this.hot as Hotspot | null)?.act()
  }
  tap(x: number, y: number) {
    if (this.mode !== 'play' || panel.value) return
    this.setRay((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2)
    this.look()
    const had = this.hover || this.hot
    this.interact()
    if (!had && !touch.value) this.input.lock()
  }
  setMove(x: number, y: number) { this.input.stick.x = x; this.input.stick.y = y }
  setLook(dx: number, dy: number) { this.input.look(dx, dy, 0.005) }

  private key(code: string): boolean {
    if (view.value !== 'world') return false
    if (code === 'Escape') { if (inspect.value) { this.closeInspect(false); return true } if (tea.value) { this.leaveTea(); return true } if (panel.value) { panel.value = null; return true } return false }
    if (this.mode === 'tea' && (code === 'Space' || code === 'KeyE')) return true
    if (this.mode !== 'play') return false
    if (code === 'KeyR' && this.terroirWorld) { this.leaveTerroir(); return true }
    const map: Record<string, typeof panel.value> = { KeyC: 'cart', Tab: 'cart', KeyL: 'list', KeyM: 'map', KeyF: 'search', KeyH: 'help' }
    // M sits on the comma key of an AZERTY keyboard, whose own M reports Semicolon.
    const p = map[code === 'Semicolon' ? 'KeyM' : code]
    if (!p) return false
    panel.value = panel.value === p ? null : p
    if (!panel.value) this.resume()
    return true
  }

  // ── product in hand ───────────────────────────────────────────────
  private grab(slot: Slot) {
    const p = slot.product
    this.mode = 'inspect'
    this.input.enabled = false
    this.input.unlock()
    this.input.onSpin = (dx, dy) => this.spinHeld(dx, dy)
    this.sound.play('pick')
    this.field.take(slot, this.now)
    this.field.hover(-1)
    prompt.value = null
    const tex = heldLabel(p.id, this.spec.aniso)
    const mat = this.freeMat(tex)
    const dims = displayDims(p)
    const mesh = new THREE.Mesh(singleGeometry(p, dims, p.shape as GeoKey, 0, { u0: 0, v0: 0, u1: 1, v1: 1 }), mat)
    mesh.frustumCulled = false
    this.hand.add(mesh)
    this.held = { mesh, tex, mat, slot, from: new THREE.Vector3(slot.x, slot.y - slot.hy, slot.z), k: 0, dir: 1, spin: 0, tilt: 0, dims, add: false }
    inspect.value = { id: p.id, held: true }
  }
  spinHeld(dx: number, dy: number) { if (this.held) { this.held.spin += dx * 0.011; this.held.tilt = Math.max(-0.7, Math.min(0.9, this.held.tilt + dy * 0.007)) } }
  private updateHeld(dt: number) {
    const h = this.held!
    h.k = Math.min(1, Math.max(0, h.k + (dt * h.dir) / (settings.value.reducedMotion ? 0.12 : 0.42)))
    const k = ease(h.k)
    const [w, hh, d] = h.dims as [number, number, number]
    const size = Math.max(w, hh, d)
    const tall = innerWidth < innerHeight
    const dist = size * (tall ? 2.5 : 2.1) + 0.12
    // Leave room for the price card: beside it on wide screens, above it on narrow ones.
    const rtl = document.documentElement.dir === 'rtl' ? -1 : 1
    const offX = tall ? 0 : -Math.min(0.36, 0.2 * (innerWidth / innerHeight)) * dist * rtl
    const offY = tall ? dist * 0.3 : 0
    const target = new THREE.Vector3(offX, offY - (hh / 2), -dist).applyMatrix4(this.camera.matrixWorld)
    if (h.dir < 0 && h.add) {
      const b = new THREE.Vector3(0, 0.75, -0.55).applyMatrix4(this.cartRoot.matrixWorld)
      h.mesh.position.lerpVectors(b, target, k)
      h.mesh.position.y += Math.sin(Math.PI * k) * 0.16
    } else h.mesh.position.lerpVectors(h.from, target, k)
    if (h.dir > 0 && !settings.value.reducedMotion) h.spin += dt * 0.35
    // Turn around the middle of the product, not its foot
    const pivot = hh / 2
    const face = this.pose.yaw + h.spin * k + (settings.value.reducedMotion ? 0.35 : 0)
    h.mesh.rotation.set(h.tilt * k + 0.12 * k, face, 0, 'YXZ')
    const off = new THREE.Vector3(0, pivot, 0)
    h.mesh.position.add(off).sub(off.clone().applyEuler(h.mesh.rotation))
    if (h.dir < 0 && h.k <= 0) {
      this.hand.remove(h.mesh)
      h.mesh.geometry.dispose(); h.mat.dispose(); h.tex.dispose()
      if (h.add) this.sound.play('drop')
      this.held = null
      this.cartDirty = true
    }
  }
  closeInspect(added: boolean) {
    inspect.value = null
    this.input.onSpin = null
    const h = this.held
    if (h) { h.dir = -1; h.add = added; if (!added) setTimeout(() => this.field.putBack(h.slot), settings.value.reducedMotion ? 100 : 380) }
    if (this.mode === 'inspect') { this.mode = 'play'; this.input.enabled = !panel.value; if (!panel.value) this.input.lock() }
  }

  // ── trolley ───────────────────────────────────────────────────────
  private rebuildCart() {
    this.cartDirty = false
    if (this.cartItems) { this.cartRoot.remove(this.cartItems.root); for (const c of this.cartItems.chunks) for (const b of c.batches) { b.hi.dispose(); b.lo.dispose() } }
    this.spots.clear()
    const f = (this.cartItems = new ProductField(this.cartMat ??= this.freeMat(), this.labels))
    const c = f.chunk()
    const fill = { x: 0, z: 0, row: 0, y: 0, top: 0 }
    const pieces: { id: string; dims: readonly number[] }[] = []
    for (const l of cart.value) {
      const p = productById(l.id)!
      const n = p.per === 'kg' ? (p.shape === 'heap' || p.dims[0] > 0.2 ? 1 : Math.min(6, Math.round(l.qty / 250))) : Math.min(6, l.qty)
      for (let i = 0; i < n; i++) pieces.push({ id: p.id, dims: displayDims(p) })
    }
    // Heavy things at the bottom, as anyone's mother would insist
    pieces.sort((a, b) => b.dims[0]! * b.dims[1]! * b.dims[2]! - a.dims[0]! * a.dims[1]! * a.dims[2]!)
    pieces.slice(0, this.spec.cartItems).forEach((q, i) => {
      const p = productById(q.id)!
      const [w, h, d] = q.dims as [number, number, number]
      const lay = h > 0.26 && w < 0.2
      const at = basketSpot(Math.min(w, 0.4), lay ? h * 0.75 : h, Math.min(d, 0.5), fill)
      f.add(c, p, p.shape as GeoKey, at.x, at.y, at.z, ((i * 37) % 11) * 0.05 - 0.25, [w, h, d], 0.98, false)
    })
    f.finish(false)
    f.root.matrixAutoUpdate = false
    this.cartRoot.add(f.root)
  }
  private cartMat: THREE.ShaderMaterial | null = null
  private placeCart(dt: number) {
    const on = (this.mode === 'play' || this.mode === 'inspect') && !this.terroirWorld
    this.cartRoot.visible = on
    if (!on) return
    const k = settings.value.reducedMotion ? 1 : 1 - Math.exp(-dt * 9)
    this.cartYaw = angle(this.cartYaw, this.pose.yaw, k)
    const back = innerWidth < innerHeight ? -0.42 : -0.3
    const s = Math.sin(this.cartYaw), c = Math.cos(this.cartYaw)
    const rattle = Math.hypot(this.vel.x, this.vel.z) > 0.4 && !settings.value.reducedMotion ? Math.sin(this.now * 31) * 0.0016 : 0
    this.cartRoot.position.set(this.pose.x + s * back, rattle, this.pose.z + c * back)
    this.cartRoot.rotation.y = this.cartYaw
    this.cartRoot.updateMatrixWorld(true)
  }

  // ── guidance ──────────────────────────────────────────────────────
  guideTo(id: DeptId | string) {
    if (this.terroirWorld) { this.leaveTerroir(); setTimeout(() => this.guideTo(id), 900); return }
    const dept = DEPARTMENTS.find((d) => d.id === id)
    const p = productById(id)
    const portal = PORTALS.find((q) => q.id === id)
    if (dept) this.goal = { x: dept.stand.x, z: dept.stand.z, label: nameOf(dept.name), t: 0 }
    else if (portal) { const a = portalStand(portal, 1.8); this.goal = { ...a, label: nameOf(terroirById(portal.id).name), t: 0 } }
    else if (id === 'caisse') { const x = LANES[1]! + 1.6; this.goal = { x, z: 11, label: t('checkout'), t: 0 } }
    else if (p) {
      let best: Slot | null = null, bd = Infinity
      for (const c of this.field.chunks) for (const s of c.slots) if (s.product === p) { const d = Math.hypot(s.x - this.pose.x, s.z - this.pose.z); if (d < bd) { bd = d; best = s } }
      if (!best) return
      const st = deptById(p.dept).stand
      const dx = st.x - best.x, dz = st.z - best.z
      const alongX = Math.abs(st.lookX - st.x) > Math.abs(st.lookZ - st.z)
      this.goal = { x: alongX ? best.x + Math.sign(dx) * 1.5 : best.x, z: alongX ? best.z : best.z + Math.sign(dz) * 1.9, label: nameOf(p.name), t: 0 }
    }
    panel.value = null
    this.resume()
  }
  stopGuide() { this.goal = null; this.path.set([]); guide.value = null }
  private guideTick(dt: number) {
    const g = this.goal
    if (!g) return
    g.t -= dt
    if (g.t > 0) return
    g.t = 0.4
    if (Math.hypot(g.x - this.pose.x, g.z - this.pose.z) < 1.5) { this.sound.play('harvest'); this.stopGuide(); return }
    const len = this.path.set(this.nav.path(this.pose, g))
    guide.value = { label: g.label, meters: Math.max(1, Math.round(len)) }
  }
  teleport(d: DeptId) {
    const s = deptById(d).stand
    panel.value = null
    void this.wipe(() => {
      if (this.terroirWorld) this.dropTerroir()
      this.pose = { x: s.x, y: EYE, z: s.z, yaw: Math.atan2(-(s.lookX - s.x), -(s.lookZ - s.z)), pitch: -0.12 }
      this.cartYaw = this.pose.yaw
      this.vel = { x: 0, z: 0 }
      this.stopGuide()
    }).then(() => this.resume())
  }
  playerAt() { return { x: this.pose.x, z: this.pose.z, yaw: this.pose.yaw } }

  // ── life in the store ─────────────────────────────────────────────
  private storeLife(dt: number) {
    session.seconds += dt
    this.zoneT -= dt
    if (this.zoneT <= 0) { this.zoneT = 0.35; const z = this.zoneAt(); if (z !== zone.value) zone.value = z }
    this.announce -= dt
    if (this.announce <= 0 && !panel.value) {
      this.announce = 85 + Math.random() * 50
      this.sound.play('chime')
      caption.value = t(`pa${1 + Math.floor(Math.random() * 6)}` as 'pa1')
      setTimeout(() => { caption.value = null }, 7000)
    }
  }
  private zoneAt(): DeptId | null {
    const { x, z, yaw } = this.pose
    if (z > GONDOLA.z0 - 0.6 && z < GONDOLA.z1 + 0.6 && x > -11.6 && x < 20) {
      const right = -Math.sin(yaw) > 0
      let best: DeptId | null = null, bd = 3.2
      for (const g of GONDOLAS) for (const [side, id] of [[-1, g.west], [1, g.east]] as const) { const dx = g.x - x; if (Math.sign(-dx) !== side) continue; const d = Math.abs(dx) + (dx > 0 === right ? 0 : 1.2); if (d < bd) { bd = d; best = id } }
      return best
    }
    if (x < -12 && z > -7.5 && z < 10) return 'fruits'
    if (x < -11 && z < -11.5) return 'boulangerie'
    if (x > -11 && x < 2.4 && z < -11.5) return 'epices'
    if (x > 6.4 && z < -12) return 'cremerie'
    if (x > 20 && z > -9 && z < 9) return 'maison'
    return null
  }
  private animateCat(dt: number) {
    this.catT = Math.max(0, this.catT - dt)
    const s = 1 + Math.sin(this.now * (this.catT > 0 ? 7 : 1.7)) * 0.012
    this.cat.body.scale.set(1, s, 1)
    this.cat.tail.rotation.y = Math.sin(this.now * (this.catT > 0 ? 3.2 : 0.7)) * (this.catT > 0 ? 0.32 : 0.08)
  }
  private pet() { this.catT = 5; this.sound.play('meow'); this.sound.purr(5); say(t('catPurrs')) }

  // ── tea ───────────────────────────────────────────────────────────
  private startTea() {
    this.mode = 'tea'
    this.input.enabled = false; this.input.unlock(); prompt.value = null
    this.fly({ x: TEA.x + 0.02, y: 1.32, z: TEA.z + 1.32, yaw: 0, pitch: -0.27 }, 0.9)
    const s = this.teaSet!
    s.fill.scale.y = s.foam.scale.y = 0.001
    tea.value = { height: 0, level: 0, foam: 0, done: false }
  }
  pour(on: boolean) { if (this.teaSet) this.teaSet.pouring = on }
  private runTea(dt: number) {
    const s = this.teaSet!, v = tea.value
    if (!v) return
    const pouring = s.pouring && !v.done
    const height = Math.min(1, Math.max(0, v.height + (pouring ? dt * 0.42 : -dt * 1.5)))
    const flowing = pouring && height > 0.03
    const level = flowing ? Math.min(1, v.level + dt * 0.21) : v.level
    const foam = flowing ? Math.min(1, v.foam + dt * 0.36 * height ** 1.6) : v.foam
    const done = v.done || level >= 1
    const y = 0.88 + height * 0.52
    const tilt = pouring || height > 0.05 ? -0.62 * Math.min(1, height * 7) : 0
    s.pot.position.set(-0.2 + Math.min(1, height * 5) * 0.12, 0.75 + (y - 0.75) * Math.min(1, height * 6), 0.04)
    s.pot.rotation.z = tilt
    const tip = new THREE.Vector3(0.115, 0.14, 0).applyEuler(s.pot.rotation).add(s.pot.position)
    if (flowing) s.pot.position.x += 0.12 - tip.x
    const bottom = 0.757 + level * 0.066
    s.stream.visible = flowing
    s.stream.position.set(0.12, bottom, 0.04)
    s.stream.scale.set(1, Math.max(0.001, tip.y - bottom), 1)
    s.fill.scale.set(0.9 + level * 0.25, Math.max(0.001, level * 0.066), 0.9 + level * 0.25)
    s.foam.position.y = 0.757 + level * 0.066
    s.foam.scale.set(0.95 + level * 0.18, Math.max(0.0005, foam * 0.017), 0.95 + level * 0.18)
    this.sound.pour(flowing, height)
    if (done && !v.done) { this.sound.pour(false, 0); this.sound.play(foam > 0.62 ? 'win' : 'harvest') }
    if (height !== v.height || level !== v.level || done !== v.done) tea.value = { height, level, foam, done }
  }
  leaveTea() {
    this.sound.pour(false, 0)
    tea.value = null
    const s = this.teaSet!
    s.pouring = false; s.stream.visible = false
    s.pot.position.set(-0.2, 0.75, 0.02); s.pot.rotation.z = 0
    this.fly({ x: TEA.x, y: EYE, z: TEA.z + 1.7, yaw: 0, pitch: -0.25 }, 0.6, () => { this.mode = 'play'; this.input.enabled = !panel.value; this.resume() })
  }

  // ── checkout ──────────────────────────────────────────────────────
  startCheckout(): boolean {
    if (!cart.value.length || this.mode !== 'play') return false
    const go = () => {
      this.lane = LANES.reduce((b, x, i) => (Math.abs(x - this.pose.x) < Math.abs(LANES[b]! - this.pose.x) ? i : b), 0)
      const x = LANES[this.lane]!
      this.mode = 'checkout'
      this.input.enabled = false; this.input.unlock()
      prompt.value = null; panel.value = null; zone.value = null
      this.stopGuide()
      const tall = innerWidth < innerHeight
      this.fly({ x: x + (tall ? 1.35 : 1.7), y: 1.72, z: 12.35, yaw: tall ? 0.72 + Math.PI / 2 : 0.8 + Math.PI / 2, pitch: tall ? -0.5 : -0.32 }, 1.2, () => this.loadBelt())
      checkout.value = { step: 'scan', scanned: 0, ticket: null }
    }
    if (this.terroirWorld || Math.min(...LANES.map((x) => Math.hypot(x - this.pose.x, 12 - this.pose.z))) > 7) {
      void this.wipe(() => { if (this.terroirWorld) this.dropTerroir(); this.pose = { x: LANES[1]! + 1.6, y: EYE, z: 10.6, yaw: Math.PI, pitch: -0.1 }; go() })
    } else go()
    return true
  }
  /** One piece per line on the belt keeps the wait short; the ticket carries the quantities. */
  private loadBelt() {
    const meshes = cart.value.map((l) => {
      const p = productById(l.id)!
      const dims = displayDims(p)
      const m = new THREE.Mesh(singleGeometry(p, dims, p.shape as GeoKey, 0, this.field.uvOf(p)), (this.cartMat ??= this.freeMat()))
      m.frustumCulled = false
      m.rotation.y = Math.PI / 2 + (Math.random() - 0.5) * 0.3
      m.visible = false
      this.storeGroup.add(m)
      return m
    })
    this.belt = { meshes, t: 0, beeped: 0 }
  }
  private runBelt(dt: number) {
    const b = this.belt!
    const fast = Math.max(1, b.meshes.length / 14)
    b.t += dt * 0.95 * fast
    const x = LANES[this.lane]! + 0.1
    b.meshes.forEach((m, i) => {
      const z = LANE_Z.z0 + 0.3 + b.t - i * 0.42
      m.visible = z > LANE_Z.z0 + 0.25 && z < 15.05
      m.position.set(x, z < 13.8 ? 0.83 : z < 14.25 ? 0.838 : 0.81, Math.min(z, 15.05))
    })
    const passed = Math.min(b.meshes.length, Math.max(0, Math.floor((LANE_Z.z0 + 0.3 + b.t - 14.02) / 0.42) + 1))
    if (passed > b.beeped) {
      b.beeped = passed
      this.sound.play('beep')
      const c = checkout.value
      if (c?.step === 'scan') checkout.value = { ...c, scanned: passed }
    }
    if (LANE_Z.z0 + 0.3 + b.t - (b.meshes.length - 1) * 0.42 > 15.05) {
      this.clearBelt()
      const c = checkout.value
      if (c?.step === 'scan') checkout.value = { ...c, step: 'pay', scanned: cart.value.length }
    }
  }
  private clearBelt() {
    if (!this.belt) return
    for (const m of this.belt.meshes) { this.storeGroup.remove(m); m.geometry.dispose() }
    this.belt = null
  }
  endCheckout() {
    this.clearBelt()
    checkout.value = null
    const x = LANES[this.lane]!
    this.fly({ x: x + 1.45, y: EYE, z: 10.9, yaw: 0, pitch: -0.05 }, 0.9, () => { this.mode = 'play'; this.cartYaw = 0; this.input.enabled = !panel.value; this.resume() })
  }

  // ── terroirs ──────────────────────────────────────────────────────
  /** Star-shaped curtain, drawn by the interface. */
  private async wipe(change: () => void | Promise<void>) {
    this.mode = 'busy'
    this.input.enabled = false
    const el = document.getElementById('curtain')
    el?.classList.add('shut')
    this.sound.play('whoosh')
    await new Promise((r) => setTimeout(r, settings.value.reducedMotion ? 160 : 520))
    this.mode = 'play'
    await change()
    await nextFrame()
    el?.classList.remove('shut')
    this.last = performance.now()
    if ((this.mode as Mode) === 'play' && !panel.value) this.input.enabled = true
  }
  private async enterTerroir(id: TerroirId) {
    if (this.terroirWorld || this.mode !== 'play') return
    const p = PORTALS.find((q) => q.id === id)!
    const out = portalStand(p, 2.2)
    this.back = { x: out.x, y: EYE, z: out.z, yaw: p.yaw + Math.PI, pitch: 0 }
    prompt.value = null; zone.value = null
    this.vel = { x: 0, z: 0 }
    await this.wipe(async () => {
      this.mode = 'busy'
      const { TerroirWorld: W } = await import('../world/terroir.ts')
      const w = new W(id, this.signs, this.zellige, this.spec.tier === 'low')
      this.terroirWorld = w
      this.scene.remove(this.storeGroup, this.exterior)
      this.scene.add(w.group)
      this.fogBefore ??= shared.uFog.value.clone()
      shared.uFog.value.set(w.fog[0], w.fog[1], w.fog[2])
      shared.uFogRange.value.set(26, 92)
      this.pose = { x: 0, y: w.heightAt(0, 7) + EYE, z: 7, yaw: 0, pitch: 0.02 }
      this.renderer.compile(w.group, this.camera, this.scene)
      terroir.value = { id, found: 0, total: w.targets.length }
      this.sound.setPlace('terroir')
      this.mode = 'play'
    })
    this.input.lock()
  }
  private fogBefore: THREE.Color | null = null
  private dropTerroir() {
    const w = this.terroirWorld
    if (!w) return
    this.scene.remove(w.group)
    w.dispose()
    this.terroirWorld = null
    this.scene.add(this.storeGroup, this.exterior)
    if (this.fogBefore) shared.uFog.value.copy(this.fogBefore)
    shared.uFogRange.value.set(24, 70)
    terroir.value = null
    this.sound.setPlace('store')
  }
  leaveTerroir() {
    if (!this.terroirWorld || this.mode === 'busy') return
    prompt.value = null
    this.vel = { x: 0, z: 0 }
    void this.wipe(() => { this.dropTerroir(); if (this.back) { this.pose = { ...this.back }; this.cartYaw = this.pose.yaw } })
  }
  private harvest(tg: TerroirWorld['targets'][number]) {
    const w = this.terroirWorld
    if (!w || tg.taken) return
    w.take(tg)
    this.sound.play('harvest')
    prompt.value = null
    const found = w.targets.filter((x) => x.taken).length
    terroir.value = { id: w.id, found, total: w.targets.length }
    if (found === w.targets.length) {
      this.sound.play('stamp'); this.sound.play('win')
      const isNew = !stamps.value.includes(w.id)
      if (isNew) stamps.value = [...stamps.value, w.id]
      say(t(isNew ? 'stampWon' : 'stampAgain', nameOf(terroirById(w.id).place)))
    }
  }

  sfx(name: Parameters<World['sfx']>[0]) { this.sound.start(); this.sound.play(name) }

  /** Used by the benchmark: put the camera anywhere without going through the interface. */
  debugPose(p: Partial<Pose>) { this.tween = null; this.mode = 'play'; this.input.enabled = true; Object.assign(this.pose, p); view.value = 'world' }
  debugState() { return { mode: this.mode, pose: { ...this.pose }, scale: this.gov.scale, relief: this.gov.relief, calls: this.fps.calls, tris: this.fps.tris, tier: this.spec.tier, gpu: this.gpu.name, slots: this.field.chunks.reduce((n, c) => n + c.slots.length, 0), hover: this.hover?.product.id ?? null, geometries: this.renderer.info.memory.geometries, textures: this.renderer.info.memory.textures } }
}
