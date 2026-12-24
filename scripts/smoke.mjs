// Plays the shop like a customer would and fails on any broken step, console error or failed request.
// npm run build && npm run preview, then: npm run smoke -- [desktop|worlds|catalog|mobile] [--channel msedge] [--shots folder]
import { mkdirSync } from 'node:fs'
import { BASE, launch } from './browser.mjs'

const args = process.argv.slice(2)
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i < 0 ? d : args[i + 1] }
const channel = opt('channel', 'chrome')
const shots = opt('shots', null)
if (shots) mkdirSync(shots, { recursive: true })
const parts = ['desktop', 'worlds', 'catalog', 'mobile'].filter((p) => !['desktop', 'worlds', 'catalog', 'mobile'].some((q) => args.includes(q)) || args.includes(p))
let failed = 0
const seed = (page, data) => page.addInitScript((d) => { if (!sessionStorage.seeded) { sessionStorage.seeded = 1; localStorage.setItem('marjaneverse:v1', JSON.stringify(d)) } }, data)

async function scene(name, options, play) {
  const t = Date.now()
  const { browser, page, errors } = await launch({ channel, ...options })
  let n = 0
  const shot = async (label) => { if (shots) await page.screenshot({ path: `${shots}/${name}-${String(++n).padStart(2, '0')}-${label}.jpg`, type: 'jpeg', quality: 78 }) }
  const ok = (cond, what) => { console.log(`  ${cond ? 'ok  ' : 'FAIL'} ${what}`); if (!cond) failed++ }
  console.log(name)
  try { await play({ page, shot, ok }) } catch (e) { failed++; console.log(`  FAIL ${String(e).split('\n').slice(0, 4).join(' | ')}`); await shot('failure').catch(() => {}) }
  ok(errors.length === 0, `no console errors or failed requests${errors.length ? `: ${errors.slice(0, 4).join(' || ')}` : ''}`)
  await browser.close()
  console.log(`  ${((Date.now() - t) / 1000).toFixed(1)} s`)
}
const state = (page) => page.evaluate(() => window.mv.debugState())
const ready = (page) => page.waitForFunction(() => window.mv, null, { timeout: 40000 })
const inStore = (page) => page.waitForFunction(() => window.mv.debugState().mode === 'play', null, { timeout: 12000 })

if (parts.includes('desktop')) await scene('desktop', {}, async ({ page, shot, ok }) => {
  await page.goto(`${BASE}/?debug`)
  await ready(page)
  await page.click('.enter')
  await inStore(page)
  await page.waitForSelector('.keys')
  await shot('help')
  await page.click('.sheet footer .primary')
  // walking: the player's own keyboard
  const a = await state(page)
  await page.keyboard.down('KeyW'); await page.waitForTimeout(700); await page.keyboard.up('KeyW')
  const b = await state(page)
  ok(a.pose.z - b.pose.z > 0.8, `W walks forward (${(a.pose.z - b.pose.z).toFixed(1)} m)`)
  await page.mouse.move(700, 400); await page.mouse.down(); await page.mouse.move(560, 400, { steps: 6 }); await page.mouse.up()
  const c = await state(page)
  ok(Math.abs(c.pose.yaw - b.pose.yaw) > 0.05, 'the mouse turns the head')
  await page.keyboard.press('Escape').catch(() => {})
  // missions
  await page.evaluate(() => document.exitPointerLock?.())
  await page.keyboard.press('KeyL'); await page.waitForSelector('.missions'); await shot('missions')
  await page.click('.missions li:nth-child(2) .primary')
  await page.waitForSelector('.notebook'); await page.waitForTimeout(300)
  ok(await page.locator('.notebook li').count() >= 5, 'the mission list is on screen')
  // search and guidance
  await page.keyboard.press('KeyF'); await page.fill('.sheet input[type=search]', 'huile olive'); await page.waitForTimeout(150); await shot('search')
  ok(await page.locator('.found li').count() > 0, 'search finds olive oil')
  await page.click('.found li:first-child .primary'); await page.waitForSelector('.guide'); await page.waitForTimeout(500); await shot('guide')
  ok(true, 'the star path shows the way')
  // map
  await page.keyboard.press('KeyM'); await page.waitForSelector('.plan'); await page.click('.area[aria-label^="Thé"]'); await shot('map')
  await page.click('.sheet footer .secondary'); await page.waitForTimeout(1500); await inStore(page)
  // take a product from the shelf
  const aimed = await page.waitForFunction(() => document.querySelector('.shelf'), null, { timeout: 5000 }).then(() => true, () => false)
  ok(aimed, 'looking at the shelf shows a price label'); await shot('aim')
  await page.keyboard.press('KeyE'); await page.waitForSelector('.held .product'); await page.waitForTimeout(700); await shot('held')
  await page.click('.held .stepper button:last-child')
  await page.click('.held .product .buy ~ .primary, .held .product .primary'); await page.waitForTimeout(900)
  ok(/2/.test(await page.locator('.till-pill .n').innerText()), 'two pieces went into the trolley'); await shot('trolley')
  // the rest of the list through the catalogue function, then the cart
  await page.evaluate(() => { const e = window.mv; e.debugPose({ x: -4.5, z: -13.4, y: 1.62, yaw: 0, pitch: -0.42 }) }); await page.waitForTimeout(400)
  if (await page.locator('.shelf').count()) { await page.keyboard.press('KeyE'); await page.waitForSelector('.held .product'); await page.waitForTimeout(600); await shot('spice'); await page.click('.held .product .primary'); await page.waitForTimeout(700) }
  await page.keyboard.press('KeyC'); await page.waitForSelector('.lines'); await shot('cart')
  ok(await page.locator('.lines li').count() >= 1, 'the trolley panel lists the products')
  await page.click('.sheet footer .primary')
  await page.waitForSelector('.till'); await page.waitForTimeout(3200); await shot('belt')
  await page.waitForSelector('.ways', { timeout: 20000 }); await shot('pay')
  await page.click('.ways button:first-child'); await page.click('.drawer .note:first-child'); await shot('cash')
  await page.click('.till .primary'); await page.waitForSelector('.receipt .ticket'); await page.waitForTimeout(1900); await shot('receipt')
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 6000 }), page.click('.receipt .secondary')])
  ok(dl.suggestedFilename().endsWith('.png'), 'the ticket downloads as a picture')
  await page.click('.receipt .primary'); await page.waitForTimeout(1300)
  ok((await page.locator('.till-pill .n').innerText()).trim() === '0', 'the trolley is empty after paying')
  await inStore(page)
  ok(true, 'back in the store, ready for another round')
})

if (parts.includes('worlds')) await scene('worlds', {}, async ({ page, shot, ok }) => {
  await seed(page, { helped: true })
  await page.goto(`${BASE}/?debug`); await ready(page)
  await page.click('.enter'); await inStore(page)
  for (const id of ['meknes', 'tafilalet', 'souss', 'atlas']) {
    await page.evaluate((x) => window.mv.enterTerroir(x), id)
    await page.waitForSelector('.terroir-card'); await page.waitForTimeout(700); await shot(id)
    const n = await page.evaluate(() => { const w = window.mv.terroirWorld; for (const t of w.targets) window.mv.harvest(t); return w.targets.length })
    await page.waitForTimeout(250)
    ok(n === 6 && (await page.locator('.pips i.on').count()) === 6, `${id}: six harvested, passport stamped`)
    await page.keyboard.press('KeyR'); await page.waitForTimeout(1300); await inStore(page)
  }
  const mem = await state(page)
  ok(mem.textures <= 12, `landscapes are freed after leaving (${mem.geometries} geometries, ${mem.textures} textures)`)
  await page.evaluate(() => window.mv.startTea()); await page.waitForSelector('.tea'); await page.waitForTimeout(1100)
  const hold = page.locator('.hold'); const box = await hold.boundingBox()
  await page.mouse.move(box.x + 20, box.y + 20); await page.mouse.down(); await page.waitForTimeout(2600); await shot('tea'); await page.waitForTimeout(3600); await page.mouse.up()
  ok(await page.locator('.hold').count() === 0, 'the glass of tea is poured'); await shot('tea-done')
  await page.click('.tea .secondary'); await page.waitForTimeout(900); await inStore(page)
  ok(true, 'left the tea corner')
})

if (parts.includes('catalog')) await scene('catalog', { width: 1280, height: 800 }, async ({ page, shot, ok }) => {
  await seed(page, { helped: true })
  let three = false
  page.on('request', (r) => { if (/engine/.test(r.url())) three = true })
  await page.goto(`${BASE}/#catalogue`)
  await page.waitForSelector('.grid li'); await page.waitForTimeout(500); await shot('home')
  ok(!three, 'the 2D shop never downloads the 3D engine')
  ok(await page.locator('.grid li').count() >= 90, `all products listed (${await page.locator('.grid li').count()})`)
  await page.fill('.cq input', 'the menthe'); ok(await page.locator('.grid li').count() > 0, 'search ignores accents')
  await page.fill('.cq input', 'زيت'); ok(await page.locator('.grid li').count() > 0, 'search works in Arabic')
  await page.fill('.cq input', ''); await page.click('.chips .red'); await page.click('.grid li:first-child .addb'); await page.click('.grid li:nth-child(2) .open'); await page.waitForSelector('.product'); await shot('product')
  await page.click('.product .primary'); await page.click('.cbar .till-pill'); await page.waitForSelector('.lines'); await shot('cart')
  ok(await page.locator('.lines li').count() === 2, 'two products in the cart')
  await page.reload(); await page.waitForSelector('.grid li'); ok((await page.locator('.till-pill .n').innerText()).trim() !== '0', 'the cart survives a reload')
  await page.click('.cbar .till-pill'); await page.click('.sheet footer .primary'); await page.waitForSelector('.ways'); await page.click('.ways button:nth-child(2)'); await page.waitForSelector('.receipt'); await page.waitForTimeout(1800); await shot('receipt')
  await page.click('.receipt .primary')
  // a whole shopping list, from the first item to the stars
  await page.click('.cbar nav button:first-child'); await page.click('.missions li:nth-child(2) .primary')
  for (let i = 0; i < 12; i++) {
    await page.click('.cbar nav button:first-child'); await page.waitForSelector('.paper')
    const next = page.locator('.paper li:not(.done) .link').first()
    if (!(await next.count())) break
    await next.click(); await page.click('.product .primary'); await page.waitForSelector('.product', { state: 'detached' })
  }
  await shot('list-done'); await page.keyboard.press('Escape')
  await page.click('.cbar .till-pill'); await page.click('.sheet footer .primary'); await page.click('.ways button:first-child'); await page.click('.till .row.small .link:last-child'); await page.click('.till .primary'); await page.waitForSelector('.earned'); await page.waitForTimeout(1700); await shot('stars')
  ok(await page.locator('.earned .khatam.on').count() === 2, 'a complete list within budget earns two stars, the third needs a harvest')
  await page.click('.receipt .primary'); await page.click('.cintro .lang button:nth-child(2)'); await page.waitForTimeout(300)
  ok(await page.evaluate(() => document.documentElement.dir) === 'rtl', 'Arabic flips the layout'); await shot('arabic')
})

if (parts.includes('mobile')) await scene('mobile', { width: 390, height: 844, mobile: true }, async ({ page, shot, ok }) => {
  await page.goto(`${BASE}/?debug`); await ready(page); await page.waitForTimeout(500); await shot('title')
  await page.tap('.enter'); await inStore(page); await page.waitForSelector('.keys'); await shot('help'); await page.tap('.sheet footer .primary')
  const a = await state(page)
  const s = await page.locator('.stick').boundingBox()
  const cdp = await page.context().newCDPSession(page)
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
  await touch('touchStart', s.x + 64, s.y + 64); await touch('touchMove', s.x + 64, s.y + 10); await page.waitForTimeout(900); await touch('touchEnd')
  const b = await state(page)
  ok(a.pose.z - b.pose.z > 0.8, `the thumb stick walks (${(a.pose.z - b.pose.z).toFixed(1)} m)`)
  await touch('touchStart', 300, 300); for (let i = 1; i < 8; i++) await touch('touchMove', 300 - i * 14, 300); await touch('touchEnd')
  const c = await state(page)
  ok(Math.abs(c.pose.yaw - b.pose.yaw) > 0.1, 'dragging looks around'); await shot('store')
  await page.evaluate(() => window.mv.debugPose({ x: -0.7, z: -1, y: 1.62, yaw: Math.PI / 2, pitch: -0.15 })); await page.waitForTimeout(500); await shot('shelf')
  await page.tap('.shelf'); await page.waitForSelector('.held .product'); await page.waitForTimeout(700); await shot('product')
  await page.tap('.held .product .primary'); await page.waitForTimeout(800); ok((await page.locator('.till-pill .n').innerText()).trim() === '1', 'a tap puts the product in the trolley')
  await page.tap('.till-pill'); await page.waitForSelector('.lines'); await shot('cart'); await page.tap('.sheet footer .primary'); await page.waitForSelector('.ways', { timeout: 20000 }); await shot('pay')
  await page.tap('.ways button:first-child'); await page.waitForTimeout(200); await shot('cash'); await page.tap('.drawer .note:first-child'); await page.tap('.till .primary'); await page.waitForSelector('.receipt .ticket'); await page.waitForTimeout(1800); await shot('receipt')
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nothing overflows sideways')
})

console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed')
process.exit(failed ? 1 : 0)
