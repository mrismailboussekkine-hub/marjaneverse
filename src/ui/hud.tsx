import { useEffect, useRef, useState } from 'preact/hooks'
import { formatMAD } from '../core/money.ts'
import { deptById } from '../data/departments.ts'
import { missionById, terroirById } from '../data/missions.ts'
import { productById, type DeptId } from '../data/products.ts'
import { nameOf, secondName, t } from '../i18n.ts'
import {
  caption, checkout, guide, helped, inspect, lang, locked, mission, panel, prompt, stats, tea, terroir, todo, total, touch, world, zone,
} from '../state.ts'
import { Icon, Mark, openPanel, Price, Sheet, closePanel } from './bits.tsx'

function Top() {
  const tt = total.value
  const n = tt.articles
  const b = (k: 'list' | 'map' | 'search' | 'settings', icon: string, key: string) => (
    <button type="button" class="tool" onClick={() => openPanel(k)} aria-label={t(k)}><Icon n={icon} /><span>{t(k)}</span>{key && !touch.value && <kbd>{key}</kbd>}</button>
  )
  return (
    <div class="top">
      <div class="tools">{b('list', 'list', 'L')}{b('map', 'map', 'M')}{b('search', 'search', 'F')}{b('settings', 'gear', '')}</div>
      <button type="button" class="till-pill" onClick={() => openPanel('cart')} aria-label={`${t('cart')}, ${n} ${t(n > 1 ? 'articles' : 'article')}, ${formatMAD(tt.total)} DH`}>
        <span class="n"><Icon n="cart" />{n}</span><Price c={tt.total} />
      </button>
    </div>
  )
}

function Notebook() {
  const [open, setOpen] = useState(!touch.value)
  const items = todo.value
  if (!items.length || terroir.value) return null
  const m = missionById(mission.value)
  const left = items.filter((x) => !x.done).length
  return (
    <aside class={`notebook ${open ? 'open' : ''}`}>
      <button type="button" class="head" aria-expanded={open} onClick={() => setOpen(!open)}><strong>{m ? nameOf(m.name) : t('myList')}</strong><span dir="ltr">{items.length - left}/{items.length}</span></button>
      {open && <ul>{items.map((x) => <li key={x.id} class={x.done ? 'done' : ''}><button type="button" disabled={x.done} onClick={() => world.value?.guideTo(x.id)}>{nameOf(productById(x.id)!.name)}</button></li>)}</ul>}
      {open && left === 0 && <button type="button" class="primary small" onClick={() => world.value?.guideTo('caisse')}>{t('checkout')}</button>}
    </aside>
  )
}

function Prompt() {
  const p = prompt.value
  if (!p) return null
  const prod = p.sub ? productById(p.sub) : undefined
  const act = () => world.value?.interact()
  if (prod) return (
    <button type="button" class={`tag shelf ${prod.was ? 'sale' : ''}`} onClick={act} tabIndex={-1}>
      <span class="band"><span>{nameOf(prod.name)}</span><span lang={lang.value === 'ar' ? 'fr' : 'ar'}>{secondName(prod.name)}</span></span>
      <span class="in"><Price c={prod.price} big unit={prod.per === 'kg' ? 'DH/kg' : t('dh')} />{prod.was && <s dir="ltr">{formatMAD(prod.was)}</s>}<span class="go">{!touch.value && <kbd>E</kbd>}{t('take')}</span></span>
    </button>
  )
  return <button type="button" class="hint-pill" onClick={act} tabIndex={-1}>{!touch.value && <kbd>E</kbd>}{p.text}</button>
}

/** Announced once per visit: closing a panel must not repeat it. */
let announced: DeptId | null = null
function Zone() {
  const z = zone.value
  const [shown, setShown] = useState<typeof z>(null)
  useEffect(() => {
    if (!z || z === announced) return
    const a = setTimeout(() => { announced = z; setShown(z) }, 350)
    const b = setTimeout(() => setShown(null), 3000)
    return () => { clearTimeout(a); clearTimeout(b) }
  }, [z])
  if (!shown || guide.value || terroir.value) return null
  const d = deptById(shown)
  return <div class="zone" key={shown} style={{ '--c': d.color }}><strong>{nameOf(d.name)}</strong><span lang={lang.value === 'ar' ? 'fr' : 'ar'}>{secondName(d.name)}</span></div>
}

function Stick() {
  const ref = useRef<HTMLDivElement>(null)
  const knob = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const el = ref.current!
    let id = -1
    const set = (e: PointerEvent) => {
      const r = el.getBoundingClientRect(), R = r.width / 2
      let x = (e.clientX - r.left - R) / (R * 0.72), y = (e.clientY - r.top - R) / (R * 0.72)
      const l = Math.hypot(x, y)
      if (l > 1) { x /= l; y /= l }
      knob.current!.style.transform = `translate(${x * R * 0.55}px, ${y * R * 0.55}px)`
      world.value?.setMove(x, -y)
    }
    const down = (e: PointerEvent) => { id = e.pointerId; try { el.setPointerCapture(id) } catch { /* fine */ } set(e) }
    const move = (e: PointerEvent) => { if (e.pointerId === id) set(e) }
    const up = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; knob.current!.style.transform = ''; world.value?.setMove(0, 0) }
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up)
    return () => world.value?.setMove(0, 0)
  }, [])
  return <div class="stick" ref={ref} aria-hidden="true"><span ref={knob} /></div>
}

function TeaGame() {
  const v = tea.value!
  const hold = (on: boolean) => (e: Event) => { e.preventDefault(); world.value?.pour(on) }
  useEffect(() => {
    const d = (e: KeyboardEvent) => { if (e.code === 'Space' || e.code === 'KeyE') { e.preventDefault(); if (!e.repeat) world.value?.pour(e.type === 'keydown') } }
    addEventListener('keydown', d); addEventListener('keyup', d)
    return () => { removeEventListener('keydown', d); removeEventListener('keyup', d) }
  }, [])
  return (
    <section class="tea tag" role="dialog" aria-label={t('teaTitle')}>
      <div class="band"><span>{t('teaTitle')}</span></div>
      <p>{v.done ? t(v.foam > 0.62 ? 'teaGreat' : 'teaOk') : t('teaHelp')}</p>
      <div class="gauge"><span>{t('teaFoam')}</span><i><b style={{ width: `${Math.round(v.foam * 100)}%` }} /></i></div>
      <div class="row">
        {v.done ? <button key="again" type="button" class="primary" onClick={() => { world.value?.pour(false); tea.value = { height: 0, level: 0, foam: 0, done: false } }}>{t('teaAgain')}</button>
          : <button key="pour" type="button" class="primary hold" onPointerDown={hold(true)} onPointerUp={hold(false)} onPointerLeave={hold(false)} onPointerCancel={hold(false)} onContextMenu={(e) => e.preventDefault()}>{t('teaHold')}</button>}
        <button type="button" class="secondary" onClick={() => world.value?.leaveTea()}>{t('close')}</button>
      </div>
    </section>
  )
}

function TerroirCard() {
  const v = terroir.value!
  const d = terroirById(v.id)
  const [open, setOpen] = useState(true)
  useEffect(() => { const x = setTimeout(() => setOpen(false), 13000); return () => clearTimeout(x) }, [])
  return (
    <aside class="terroir-card" style={{ '--c': d.color }}>
      <h2>{nameOf(d.name)}<span>{nameOf(d.place)}</span></h2>
      {open && <p>{nameOf(d.story)}</p>}
      <div class="pips" role="img" aria-label={t('found', v.found, v.total, nameOf(d.harvest))}>{Array.from({ length: v.total }, (_, i) => <i key={i} class={i < v.found ? 'on' : ''} />)}</div>
      <span class="cnt">{t('found', v.found, v.total, nameOf(d.harvest))}</span>
      <button type="button" class="link" onClick={() => world.value?.leaveTerroir()}>{t('backToStore')}{!touch.value && <kbd>R</kbd>}</button>
    </aside>
  )
}

export function HelpPanel() {
  const rows: [string, string][] = touch.value
    ? [[t('kStick'), t('hMove')], [t('kDrag'), t('hLook')], [t('kTap'), t('hTake')]]
    : [[lang.value === 'en' ? 'W A S D' : 'Z Q S D', t('hMove')], ['Shift', t('hRun')], [t('kMouse'), t('hLook')], [t('kClick'), t('hTake')], ['C  L  M  F', t('hPanels')], [lang.value === 'fr' ? 'Échap' : 'Esc', t('hFree')]]
  return (
    <Sheet title={t('help')} onClose={() => { helped.value = true; closePanel() }} foot={<button type="button" class="primary wide" autofocus onClick={() => { helped.value = true; closePanel() }}>{t('gotIt')}</button>}>
      <dl class="keys">{rows.map(([k, v]) => <div key={k}><dt><kbd>{k}</kbd></dt><dd>{v}</dd></div>)}</dl>
    </Sheet>
  )
}

export function Hud() {
  const quiet = !!inspect.value || !!checkout.value || !!tea.value
  const g = guide.value
  const s = stats.value
  return (
    <div class="hud">
      {!quiet && <><Top />{!terroir.value && <Notebook />}</>}
      {!quiet && terroir.value && <TerroirCard />}
      {!quiet && !panel.value && <><Prompt /><Zone />{(locked.value || touch.value) && <i class={`dot ${prompt.value ? 'on' : ''}`} />}{touch.value && <Stick />}</>}
      {!quiet && !panel.value && !locked.value && !touch.value && !prompt.value && <p class="free">{t('clickToLook')}</p>}
      {g && !quiet && <div class="guide"><strong>{g.label}</strong><span>{t('meters', g.meters)}</span><button type="button" class="ghost" aria-label={t('stopGuide')} onClick={() => world.value?.stopGuide()}><Icon n="close" /></button></div>}
      {caption.value && !quiet && <p class="pa" role="status"><Icon n="speaker" />{caption.value}</p>}
      {tea.value && <TeaGame />}
      {s && <pre class="stats" dir="ltr">{`${s.fps.toFixed(0)} fps  ${s.ms.toFixed(1)} ms\n${s.tier}  x${s.scale.toFixed(2)}\n${s.calls} calls  ${(s.tris / 1000).toFixed(0)}k tris`}</pre>}
    </div>
  )
}
export { Mark }
