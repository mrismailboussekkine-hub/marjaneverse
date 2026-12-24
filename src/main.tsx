import '@fontsource-variable/alexandria/index.css'
import '@fontsource/aref-ruqaa/400.css'
import '@fontsource/aref-ruqaa/700.css'
import './style.css'
import { signal } from '@preact/signals'
import { render } from 'preact'
import { pickTier, probeGpu, TIERS } from './engine/quality.ts'
import { t } from './i18n.ts'
import { canWebGL, panel, say, settings, view, world } from './state.ts'
import { App } from './ui/app.tsx'

const progress = signal(0)
const gpu = probeGpu()
canWebGL.value = gpu.ok
let loading: Promise<void> | null = null
let stop: (() => void) | null = null
let start: (() => void) | null = null

/** three.js and the store only download when somebody actually wants the 3D version. */
function load3d(): Promise<void> {
  return (loading ??= (async () => {
    try {
      const [{ Engine }] = await Promise.all([
        import('./engine/engine.ts'),
        // Signs and packaging are drawn with these, so they have to be there first.
        ...['800 40px "Alexandria Variable"', '700 40px "Alexandria Variable"', '600 40px "Alexandria Variable"'].flatMap((f) => [document.fonts.load(f, 'Marjane'), document.fonts.load(f, 'مرحبا')]),
      ])
      const canvas = document.getElementById('stage') as HTMLCanvasElement
      const engine = new Engine(canvas, TIERS[pickTier(settings.value.quality, gpu)], gpu)
      await engine.build((k) => { progress.value = Math.min(k, 0.99) })
      world.value = engine
      stop = () => engine.stop()
      start = () => engine.start()
      progress.value = 1
      if (view.value !== 'catalog') { view.value = 'title'; engine.start() }
      if (new URLSearchParams(location.search).has('debug')) (window as unknown as { mv: unknown }).mv = engine
    } catch (e) {
      console.error(e)
      canWebGL.value = false
      view.value = 'catalog'
      say(t('noWebgl'), 'info')
    }
  })())
}

function open3d() {
  panel.value = null
  view.value = progress.value >= 1 ? 'title' : 'boot'
  history.replaceState(null, '', location.pathname)
  void load3d().then(() => start?.())
}
function openCatalog() {
  view.value = 'catalog'
  stop?.()
  history.replaceState(null, '', '#catalogue')
}

render(<App progress={progress} open3d={open3d} openCatalog={openCatalog} />, document.getElementById('app')!)

if (!gpu.ok || gpu.software || location.hash === '#catalogue') {
  if (!gpu.ok || gpu.software) say(t(gpu.ok ? 'slowDevice' : 'noWebgl'), 'info')
  view.value = 'catalog'
} else void load3d()
