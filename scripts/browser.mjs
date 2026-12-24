import { chromium, firefox } from 'playwright-core'

/** Real Chrome or Edge with the machine's own GPU. Playwright's default flags would switch to software rendering. */
export async function launch({ channel = 'chrome', headless = true, width = 1366, height = 768, mobile = false, locale = 'fr-MA', dpr = mobile ? 2 : 1 } = {}) {
  // Firefox comes from: npx playwright-core install firefox
  const browser = channel === 'firefox' ? await firefox.launch({ headless }) : await chromium.launch({
    channel, headless,
    ignoreDefaultArgs: ['--disable-gpu', '--use-angle=swiftshader-webgl', '--enable-unsafe-swiftshader'],
    args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', ...(headless ? [] : ['--start-maximized'])],
  })
  const context = await browser.newContext({ locale, ...(headless ? { viewport: { width, height }, deviceScaleFactor: dpr, hasTouch: mobile, isMobile: mobile } : { viewport: null }) })
  const page = await context.newPage()
  page.setDefaultTimeout(9000)
  const errors = []
  page.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && /THREE|WebGL|shader/i.test(m.text()) && !/context was lost/i.test(m.text()))) errors.push(`${m.type()}: ${m.text().slice(0, 600)}`) })
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
  page.on('requestfailed', (r) => errors.push(`requestfailed: ${r.url()}`))
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()}: ${r.url()}`) })
  return { browser, context, page, errors }
}
export const BASE = process.env.BASE_URL ?? 'http://localhost:4173'
