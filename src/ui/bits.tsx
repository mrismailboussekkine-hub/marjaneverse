import type { ComponentChildren } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { defaultQty, lineTotal, stepOf, type CartLine } from '../core/cart.ts'
import { formatMAD, splitPrice, type Centimes } from '../core/money.ts'
import { drawThumb } from '../art/thumb.ts'
import { drawMark } from '../art/motifs.ts'
import { deptById } from '../data/departments.ts'
import { terroirById } from '../data/missions.ts'
import type { Product } from '../data/products.ts'
import { nameOf, secondName, t } from '../i18n.ts'
import { addToCart, lang, list, panel, say, stamps, toggleList, world } from '../state.ts'

const ICONS: Record<string, string> = {
  cart: 'M3 4h2.2l2 11h10.6l2-8H6.4M9 19.5a1 1 0 1 0 0-.01M16.5 19.5a1 1 0 1 0 0-.01',
  list: 'M6 3.5h12v17l-3-1.6-3 1.6-3-1.6-3 1.6zM9 8.5h6M9 12.5h6',
  map: 'M3.5 6.5l5.5-2.5 6 2.5 5.5-2.5v13.5L15 20l-6-2.5L3.5 20zM9 4v13.5M15 6.5V20',
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.4 15.4L20.5 20.5',
  gear: 'M4 7.5h9M17 7.5h3M4 16.5h3M11 16.5h9M15 7.5m-2 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0M9 16.5m-2 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  ticket: 'M6 3.5h12v17l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4-2 1.4zM9 8h6M9 11.5h6M9 15h3',
  help: 'M9 9a3 3 0 1 1 4.4 2.7c-1 .6-1.4 1.1-1.4 2.3M12 17.6v.1',
  close: 'M6 6l12 12M18 6L6 18', minus: 'M6 12h12', plus: 'M6 12h12M12 6v12', check: 'M5 12.5l4.5 4.5L19 7.5',
  door: 'M5 21V10a7 7 0 0 1 14 0v11M9 21v-9a3 3 0 0 1 6 0v9M3 21h18', exit: 'M14 4H5v16h9M10 12h11M17.5 8.5L21 12l-3.5 3.5', speaker: 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11', hand: 'M8 12V6.5a1.5 1.5 0 0 1 3 0V11M11 10.5V5a1.5 1.5 0 0 1 3 0v6M14 11V6.5a1.5 1.5 0 0 1 3 0V14c0 4-2 6.5-5.5 6.5S7 18.500 5 14.800c-.8-1.500 1-2.800 2.200-1.500L8 14',
}
export const Icon = ({ n }: { n: string }) => (
  <svg viewBox="0 0 24 24" class="icon" aria-hidden="true"><path d={ICONS[n]} fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" /></svg>
)

export const Star = ({ on }: { on: boolean }) => (
  <svg viewBox="-12 -12 24 24" class={`khatam ${on ? 'on' : ''}`} aria-hidden="true">
    <path d={Array.from({ length: 16 }, (_, i) => { const a = Math.PI / 8 + (i * Math.PI) / 8, r = i % 2 ? 8.4 : 11; return `${i ? 'L' : 'M'}${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}` }).join('') + 'Z'} />
  </svg>
)

function Canvas({ size, draw, cls, label }: { size: number; draw: (c: CanvasRenderingContext2D, s: number) => void; cls?: string; label?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = ref.current!
    const io = new IntersectionObserver((e) => {
      if (!e.some((x) => x.isIntersecting)) return
      io.disconnect()
      const k = Math.min(2, devicePixelRatio || 1)
      el.width = el.height = Math.round(size * k)
      const c = el.getContext('2d')!
      void document.fonts.ready.then(() => draw(c, el.width))
    }, { rootMargin: '200px' })
    io.observe(el)
    return () => io.disconnect()
  }, [draw, size])
  return <canvas ref={ref} class={cls} style={{ width: `${size}px`, height: `${size}px` }} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': 'true' })} />
}
const thumbs = new Map<string, (c: CanvasRenderingContext2D, s: number) => void>()
export function Thumb({ p, size = 56 }: { p: Product; size?: number }) {
  if (!thumbs.has(p.id)) thumbs.set(p.id, (c, s) => drawThumb(c, p, s))
  return <Canvas size={size} draw={thumbs.get(p.id)!} cls="thumb" />
}
const mark = (c: CanvasRenderingContext2D, s: number) => drawMark(c, s / 2, s * 0.53, s * 0.4)
export const Mark = ({ size = 34 }: { size?: number }) => <span class="mark"><Canvas size={size} draw={mark} /></span>

export function Price({ c, unit, big }: { c: Centimes; unit?: string; big?: boolean }) {
  const { whole, cents } = splitPrice(c)
  return (
    <span class={`price ${big ? 'big' : ''}`} dir="ltr">
      <span class="sr">{formatMAD(c)} {unit ?? 'DH'}</span>
      <span aria-hidden="true" class="w">{whole}</span><span aria-hidden="true" class="c"><b>{cents}</b><i>{unit ?? t('dh')}</i></span>
    </span>
  )
}
export const money = (c: Centimes) => `${formatMAD(c)} ${t('dh')}`
export const qtyText = (p: Product, q: number) => (p.per === 'kg' ? (q >= 1000 ? `${String(q / 1000).replace('.', lang.value === 'en' ? '.' : ',')} kg` : `${q} g`) : `${q}`)

export function Stepper({ p, qty, onChange, min }: { p: Product; qty: number; onChange: (q: number) => void; min?: number }) {
  const s = stepOf(p)
  return (
    <div class="stepper" role="group" aria-label={t(p.per === 'kg' ? 'weight' : 'quantity')}>
      <button type="button" aria-label={t('less')} disabled={qty <= (min ?? s)} onClick={() => onChange(qty - s)}><Icon n="minus" /></button>
      <output aria-live="polite">{qtyText(p, qty)}</output>
      <button type="button" aria-label={t('more')} onClick={() => onChange(qty + s)}><Icon n="plus" /></button>
    </div>
  )
}

export function Sheet({ title, children, onClose, wide, foot }: { title: string; children: ComponentChildren; onClose: () => void; wide?: boolean; foot?: ComponentChildren }) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    const el = ref.current!
    ;(el.querySelector<HTMLElement>('[autofocus]') ?? el).focus({ preventScroll: true })
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose() }
      if (e.key !== 'Tab') return
      const all = [...el.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input, select, [tabindex="0"]')].filter((x) => x.offsetParent)
      const a = all[0], z = all[all.length - 1]
      if (!a || !z) return
      if (e.shiftKey && (document.activeElement === a || document.activeElement === el)) { e.preventDefault(); z.focus() }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus() }
    }
    el.addEventListener('keydown', key)
    return () => { el.removeEventListener('keydown', key); before?.focus?.({ preventScroll: true }) }
  }, [])
  return (
    <div class="scrim" onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <section ref={ref} class={`sheet ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}>
        <header><h2>{title}</h2><button type="button" class="ghost" aria-label={t('close')} onClick={onClose}><Icon n="close" /></button></header>
        <div class="body">{children}</div>
        {foot && <footer>{foot}</footer>}
      </section>
    </div>
  )
}

/** The price card: a shelf label you can act on. Shared by the 3D store and the catalogue. */
export function ProductCard({ p, onDone, picture }: { p: Product; onDone: (added: boolean) => void; picture?: boolean }) {
  const [qty, setQ] = useState(defaultQty(p))
  const d = deptById(p.dept)
  const terroir = p.terroir ? terroirById(p.terroir) : null
  const stamped = !!p.terroir && stamps.value.includes(p.terroir)
  const noted = list.value.includes(p.id)
  const ref = useRef<HTMLElement>(null)
  useEffect(() => { ref.current?.querySelector<HTMLElement>('.primary')?.focus({ preventScroll: true }) }, [])
  return (
    <section ref={ref} class={`tag product ${p.was ? 'sale' : ''}`} role="dialog" aria-label={nameOf(p.name)} onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); onDone(false) } }}>
      <div class="band"><span>{nameOf(d.name)}</span><span lang={lang.value === 'ar' ? 'fr' : 'ar'}>{secondName(d.name)}</span></div>
      {picture && <div class="pic"><Thumb p={p} size={176} /></div>}
      <h2>{nameOf(p.name)}</h2>
      <p class="second" lang={lang.value === 'ar' ? 'fr' : 'ar'}>{secondName(p.name)}</p>
      <p class="note">{nameOf(p.note)}</p>
      <dl><div><dt>{t('brand')}</dt><dd>{p.brand}</dd></div><div><dt>{t('format')}</dt><dd>{p.size}</dd></div><div><dt>{t('origin')}</dt><dd>{p.origin}</dd></div></dl>
      {terroir && (
        <div class="terroir" style={{ '--c': terroir.color }}>
          <p>{stamped ? t('harvestOn') : t('harvestHint', nameOf(terroir.place))}</p>
          {!stamped && world.value && <button type="button" class="link" onClick={() => { onDone(false); world.value?.guideTo(terroir.id) }}>{t('showDoor')}</button>}
        </div>
      )}
      <div class="buy">
        <div class="at"><Price c={p.price} big unit={p.per === 'kg' ? 'DH/kg' : t('dh')} />{p.was && <s dir="ltr">{formatMAD(p.was)}</s>}</div>
        <Stepper p={p} qty={qty} onChange={setQ} />
      </div>
      <div class="row">
        <button type="button" class="primary" onClick={() => { addToCart(p.id, qty); say(t('added', nameOf(p.name))); onDone(true) }}>{t('add')}<b dir="ltr">{formatMAD(lineTotal(p, qty))}</b></button>
        <button type="button" class="secondary" onClick={() => onDone(false)}>{picture ? t('close') : t('putBack')}</button>
      </div>
      <button type="button" class="link noted" aria-pressed={noted} onClick={() => toggleList(p.id)}>{noted && <Icon n="check" />}{t(noted ? 'onList' : 'addList')}</button>
    </section>
  )
}

export const openPanel = (p: typeof panel.value) => { world.value?.sfx('click'); panel.value = p }
export const closePanel = () => { panel.value = null; world.value?.resume() }
export const lineKey = (l: CartLine) => l.id
