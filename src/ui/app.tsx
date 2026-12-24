import { useEffect, useState } from 'preact/hooks'
import { productById } from '../data/products.ts'
import { t } from '../i18n.ts'
import { canWebGL, cart, checkout, helped, inspect, panel, toast, total, view, world } from '../state.ts'
import { Mark, openPanel, ProductCard } from './bits.tsx'
import { Catalog } from './catalog.tsx'
import { CheckoutOverlay } from './checkout.tsx'
import { HelpPanel, Hud } from './hud.tsx'
import { CartPanel, LangSwitch, ListPanel, MapPanel, SearchPanel, SettingsPanel, TicketsPanel } from './panels.tsx'

function Title({ progress, onCatalog }: { progress: number; onCatalog: () => void }) {
  const ready = progress >= 1
  const enter = () => { world.value?.enter(); if (!helped.value) setTimeout(() => { if (view.value === 'world') openPanel('help') }, 4700) }
  return (
    <div class={`title ${ready ? 'ready' : ''}`}>
      <LangSwitch />
      <section class="tag welcome">
        <div class="band"><Mark size={26} /><b>MarjaneVerse</b></div>
        <h1>{t('tagline')}</h1>
        <p>{t('pitch')}</p>
        <button type="button" class="primary enter" disabled={!ready} onClick={enter} style={{ '--p': progress }}>
          <span>{ready ? (cart.value.length ? `${t('resumeShop')} (${total.value.articles})` : t('enter')) : t('loading')}</span>
        </button>
        <button type="button" class="link" onClick={onCatalog}>{t('no3d')}</button>
      </section>
      <p class="legal">{t('legal')}</p>
    </div>
  )
}

function Toast() {
  const v = toast.value
  const [show, setShow] = useState(false)
  useEffect(() => { if (!v) return; setShow(true); const x = setTimeout(() => setShow(false), 3600); return () => clearTimeout(x) }, [v?.n])
  return <div class={`toast ${show ? 'on' : ''} ${v?.tone ?? ''}`} role="status">{v?.text}</div>
}

export function App({ progress, open3d, openCatalog }: { progress: { value: number }; open3d: () => void; openCatalog: () => void }) {
  const v = view.value
  const ins = inspect.value
  const p = ins && productById(ins.id)
  const P = panel.value
  const done = (added: boolean) => { if (ins?.held && world.value) world.value.closeInspect(added); else inspect.value = null }
  return (
    <>
      {(v === 'boot' || v === 'title') && canWebGL.value && <Title progress={progress.value} onCatalog={openCatalog} />}
      {v === 'world' && <Hud />}
      {v === 'catalog' && <Catalog on3d={open3d} />}
      {p && (ins.held ? <div class="held"><ProductCard key={p.id} p={p} onDone={done} /></div> : <div class="scrim center" onClick={(e) => { if (e.target === e.currentTarget) done(false) }}><ProductCard key={p.id} p={p} picture onDone={done} /></div>)}
      {P === 'cart' && <CartPanel />}{P === 'list' && <ListPanel />}{P === 'map' && <MapPanel />}{P === 'search' && <SearchPanel />}{P === 'settings' && <SettingsPanel />}{P === 'tickets' && <TicketsPanel />}{P === 'help' && <HelpPanel />}
      {checkout.value && (v === 'catalog' && checkout.value.step !== 'receipt' ? <div class="scrim center"><CheckoutOverlay /></div> : <CheckoutOverlay />)}
      <Toast />
      <div id="curtain" aria-hidden="true"><svg viewBox="-50 -50 100 100" preserveAspectRatio="xMidYMid slice"><path fill-rule="evenodd" d={`M-900-900H900V900H-900Z${star(1)}`} /></svg></div>
    </>
  )
}
const star = (r: number) => Array.from({ length: 16 }, (_, i) => { const a = Math.PI / 8 + (i * Math.PI) / 8, q = i % 2 ? r * 0.765 : r; return `${i ? 'L' : 'M'}${(Math.cos(a) * q).toFixed(4)} ${(Math.sin(a) * q).toFixed(4)}` }).join('') + 'Z'
