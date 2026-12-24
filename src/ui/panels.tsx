import { useMemo, useState } from 'preact/hooks'
import { lineTotal } from '../core/cart.ts'
import { formatMAD } from '../core/money.ts'
import { DEPARTMENTS, deptById } from '../data/departments.ts'
import { MISSIONS, missionById, TERROIRS } from '../data/missions.ts'
import { PRODUCTS, productById, type DeptId, type Product } from '../data/products.ts'
import { nameOf, secondName, t } from '../i18n.ts'
import {
  cart, inspect, lang, list, mission, panel, patch, setQty, settings, stamps, stars, tickets, todo, toggleList, total, view, world, type Lang, type Quality,
} from '../state.ts'
import { CARTS, GONDOLA, GONDOLAS, HOME_TABLES, LANES, LANE_Z, PORTALS, PRODUCE_ISLANDS, STORE, TEA } from '../world/plan.ts'
import { closePanel, Icon, money, openPanel, Sheet, Star, Stepper, Thumb } from './bits.tsx'
import { beginCheckout, TicketView } from './checkout.tsx'

export function CartPanel() {
  const tt = total.value
  const lines = cart.value
  return (
    <Sheet title={t('cart')} onClose={closePanel} foot={lines.length > 0 && (
      <>
        <dl class="sums">
          {tt.discount > 0 && <><div><dt>{t('subtotal')}</dt><dd dir="ltr">{money(tt.subtotal)}</dd></div><div class="good"><dt>{t('discount')}</dt><dd dir="ltr">−{money(tt.discount)}</dd></div></>}
          <div class="grand"><dt>{t('total')}</dt><dd dir="ltr">{money(tt.total)}</dd></div>
        </dl>
        <button type="button" class="primary wide" onClick={beginCheckout}>{t('checkout')}</button>
      </>
    )}>
      {lines.length === 0 ? (
        <div class="empty"><p>{t('emptyCart')}</p><button type="button" class="primary" onClick={() => openPanel('list')}>{t('pickList')}</button></div>
      ) : (
        <ul class="lines">
          {lines.map((l) => {
            const p = productById(l.id)!
            return (
              <li key={l.id}>
                <Thumb p={p} />
                <div class="what"><strong>{nameOf(p.name)}</strong><span>{p.brand}, {p.size}</span></div>
                <Stepper p={p} qty={l.qty} onChange={(q) => setQty(l.id, q)} />
                <span class="sum" dir="ltr">{formatMAD(lineTotal(p, l.qty))}</span>
                <button type="button" class="ghost" aria-label={`${t('remove')} ${nameOf(p.name)}`} onClick={() => setQty(l.id, 0)}><Icon n="close" /></button>
              </li>
            )
          })}
        </ul>
      )}
    </Sheet>
  )
}

function Need({ id, done }: { id: string; done: boolean }) {
  const p = productById(id)!
  return (
    <li class={done ? 'done' : ''}>
      <span class="box">{done && <Icon n="check" />}</span><span class="nm">{nameOf(p.name)}</span>
      {!done && (world.value && view.value === 'world'
        ? <button type="button" class="link" onClick={() => world.value!.guideTo(id)}>{t('guideMe')}</button>
        : <button type="button" class="link" onClick={() => { panel.value = null; inspect.value = { id, held: false } }}>{t('take')}</button>)}
    </li>
  )
}

export function ListPanel() {
  const cur = missionById(mission.value)
  return (
    <Sheet title={t('list')} onClose={closePanel} wide>
      {(cur || list.value.length > 0) && (
        <div class="paper">
          {cur && <><h3>{nameOf(cur.name)}</h3><p class="brief">{nameOf(cur.brief)}</p><ul>{cur.items.map((id) => <Need key={id} id={id} done={cart.value.some((l) => l.id === id)} />)}</ul><p class="bud">{t('budget')} : <span dir="ltr">{money(cur.budget)}</span></p></>}
          {list.value.length > 0 && <><h3>{t('myList')}</h3><ul>{list.value.map((id) => <Need key={id} id={id} done={cart.value.some((l) => l.id === id)} />)}</ul></>}
        </div>
      )}
      {list.value.length === 0 && <p class="hint">{t('myListEmpty')} <button type="button" class="link" onClick={() => openPanel('search')}>{t('search')}</button></p>}
      <h3 class="sec">{t('missions')}</h3>
      <p class="hint">{t('starsHelp')}</p>
      <ul class="missions">
        {MISSIONS.map((m) => {
          const got = stars.value[m.id] ?? 0
          const on = mission.value === m.id
          return (
            <li key={m.id} class={on ? 'on' : ''} style={{ '--c': m.color }}>
              <div class="stars" role="img" aria-label={`${got} / 3`}>{[1, 2, 3].map((n) => <Star key={n} on={got >= n} />)}</div>
              <h4>{nameOf(m.name)}</h4>
              <p>{nameOf(m.brief)}</p>
              <div class="thumbs">{m.items.slice(0, 5).map((id) => <Thumb key={id} p={productById(id)!} size={36} />)}{m.items.length > 5 && <span>+{m.items.length - 5}</span>}</div>
              <div class="ft"><span dir="ltr">{money(m.budget)}</span>
                {on ? <button type="button" class="secondary" onClick={() => { mission.value = null }}>{t('dropMission')}</button>
                  : <button type="button" class="primary" onClick={() => { mission.value = m.id; world.value?.sfx('stamp'); closePanel() }}>{t('startMission')}</button>}
              </div>
            </li>
          )
        })}
      </ul>
      <h3 class="sec">{t('passport')}</h3>
      <ul class="stamps">{TERROIRS.map((x) => { const on = stamps.value.includes(x.id); return <li key={x.id} class={on ? 'on' : ''} style={{ '--c': x.color }}><Star on={on} /><strong>{nameOf(x.place)}</strong><span>{on ? '−10 %' : nameOf(x.name)}</span>{!on && world.value && view.value === 'world' && <button type="button" class="link" onClick={() => world.value!.guideTo(x.id)}>{t('guideMe')}</button>}</li> })}</ul>
    </Sheet>
  )
}

const AREAS: Partial<Record<DeptId, [number, number, number, number]>> = {
  fruits: [-25.6, -7, -14, 9.4], boulangerie: [-25.4, -19.8, -12, -15.6], epices: [-10.6, -19.8, 1.8, -15.4], cremerie: [6.8, -19.8, 22.6, -16.6],
}
for (const g of GONDOLAS) { AREAS[g.west] = [g.x - 1.45, GONDOLA.z0 - 0.4, g.x - 0.06, GONDOLA.z1 + 0.4]; AREAS[g.east] = [g.x + 0.06, GONDOLA.z0 - 0.4, g.x + 1.45, GONDOLA.z1 + 0.4] }

export function MapPanel() {
  const [sel, setSel] = useState<DeptId | null>(null)
  const me = useMemo(() => world.value?.playerAt() ?? { x: 0, z: 17, yaw: 0 }, [])
  const wanted = new Set(todo.value.filter((x) => !x.done).map((x) => productById(x.id)!.dept))
  const S = STORE
  const pick = (d: DeptId) => setSel(d)
  return (
    <Sheet title={t('map')} onClose={closePanel} wide foot={sel && (
      <div class="row"><strong class="picked">{nameOf(deptById(sel).name)}</strong><button type="button" class="primary" onClick={() => world.value?.guideTo(sel)}>{t('guideMe')}</button><button type="button" class="secondary" onClick={() => world.value?.teleport(sel)}>{t('goThere')}</button></div>
    )}>
      <p class="hint">{t('mapHelp')}</p>
      <svg class="plan" viewBox={`${S.x0 - 1.4} ${S.z0 - 1.4} ${S.x1 - S.x0 + 2.8} ${S.z1 - S.z0 + 2.8}`} direction="ltr">
        <rect x={S.x0} y={S.z0} width={S.x1 - S.x0} height={S.z1 - S.z0} class="floor" rx="0.6" />
        {PRODUCE_ISLANDS.map((p) => <rect key={p.z} x={p.x - 2.1} y={p.z - 1.15} width="4.2" height="2.3" class="solid" />)}
        {HOME_TABLES.map((p) => <rect key={p.z} x={p.x - 1.3} y={p.z - 0.8} width="2.6" height="1.6" class="solid" />)}
        {LANES.map((x) => <rect key={x} x={x - 0.6} y={LANE_Z.z0} width="1.1" height={LANE_Z.z1 - LANE_Z.z0} class="solid lane" rx="0.2" />)}
        <rect x={CARTS.x0} y={CARTS.z0} width={CARTS.x1 - CARTS.x0} height={CARTS.z1 - CARTS.z0} class="solid" />
        <circle cx={TEA.x} cy={TEA.z} r="0.9" class="solid" />
        <rect x="-1.9" y={S.z1 - 0.25} width="3.8" height="0.6" class="gate" />
        {DEPARTMENTS.map((d) => {
          const [x0, z0, x1, z1] = AREAS[d.id]!
          const w = x1 - x0, h = z1 - z0
          const tall = h > w * 2
          const name = nameOf(d.name)
          const size = Math.min(tall ? 1.05 : 1.5, (tall ? h : w) / (name.length * 0.62))
          return (
            <g key={d.id} class={`area ${sel === d.id ? 'sel' : ''}`} style={{ '--c': d.color }} role="button" tabIndex={0} aria-label={name} aria-pressed={sel === d.id} onClick={() => pick(d.id)} onDblClick={() => world.value?.guideTo(d.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(d.id) } }}>
              <rect x={x0} y={z0} width={w} height={h} rx="0.35" />
              <text transform={`translate(${(x0 + x1) / 2} ${(z0 + z1) / 2})${tall ? ' rotate(-90)' : ''}`} font-size={size}>{name}</text>
              {wanted.has(d.id) && <circle cx={x1 - 0.2} cy={z0 + 0.2} r="0.62" class="want" />}
            </g>
          )
        })}
        {PORTALS.map((p) => {
          const tr = TERROIRS.find((x) => x.id === p.id)!
          const x = Math.max(S.x0, Math.min(S.x1, p.x)), z = Math.max(S.z0, Math.min(S.z1, p.z))
          return <g key={p.id} class="portal" role="button" tabIndex={0} aria-label={nameOf(tr.name)} style={{ '--c': tr.color }} onClick={() => world.value?.guideTo(p.id)} onKeyDown={(e) => { if (e.key === 'Enter') world.value?.guideTo(p.id) }}><title>{nameOf(tr.name)}, {nameOf(tr.place)}</title><path d={`M${x - 1} ${z + 1.1}V${z - 0.1}a1 1 0 0 1 2 0V${z + 1.1}Z`} /></g>
        })}
        <g transform={`translate(${me.x} ${me.z}) rotate(${(-me.yaw * 180) / Math.PI})`} class="me"><circle r="1.15" /><path d="M0 -0.8L0.6 0.6L0 0.25L-0.6 0.6Z" /><title>{t('youAreHere')}</title></g>
      </svg>
      <ul class="legend"><li><i class="me" />{t('youAreHere')}</li><li><i class="door" />{t('doors')}</li>{wanted.size > 0 && <li><i class="want" />{t('list')}</li>}</ul>
    </Sheet>
  )
}

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u065f]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/œ/g, 'oe')
const haystack = new Map(PRODUCTS.map((p) => [p.id, fold([...p.name, p.brand, p.origin, ...deptById(p.dept).name, ...p.note].join(' '))]))
export function findProducts(q: string, dept: DeptId | null = null, promo = false): Product[] {
  const words = fold(q).split(/\s+/).filter(Boolean)
  const score = (p: Product) => (words.length && fold(p.name.join(' ')).includes(words[0]!) ? 0 : 1)
  return PRODUCTS.filter((p) => (!dept || p.dept === dept) && (!promo || p.was) && words.every((w) => haystack.get(p.id)!.includes(w))).sort((a, b) => score(a) - score(b))
}

export function SearchPanel() {
  const [q, setQuery] = useState('')
  const res = q.trim() ? findProducts(q).slice(0, 24) : todo.value.filter((x) => !x.done).map((x) => productById(x.id)!)
  return (
    <Sheet title={t('search')} onClose={closePanel}>
      <input type="search" autofocus value={q} placeholder={t('searchPlaceholder')} aria-label={t('search')} onInput={(e) => setQuery(e.currentTarget.value)} onKeyDown={(e) => { if (e.key === 'Enter' && res[0]) world.value?.guideTo(res[0].id) }} />
      {q.trim() && res.length === 0 && <p class="hint">{t('noResult')}</p>}
      {!q.trim() && <div class="chips">{DEPARTMENTS.map((d) => <button type="button" key={d.id} style={{ '--c': d.color }} onClick={() => world.value?.guideTo(d.id)}>{nameOf(d.name)}</button>)}</div>}
      <ul class="found">
        {res.map((p) => (
          <li key={p.id}><Thumb p={p} /><div class="what"><strong>{nameOf(p.name)}</strong><span>{secondName(p.name)}</span><span dir="ltr">{money(p.price)}{p.per === 'kg' ? '/kg' : ''}</span></div>
            <div class="do"><button type="button" class="primary small" onClick={() => world.value?.guideTo(p.id)}>{t('guideMe')}</button><button type="button" class="link" aria-pressed={list.value.includes(p.id)} onClick={() => toggleList(p.id)}>{t(list.value.includes(p.id) ? 'onList' : 'addList')}</button></div></li>
        ))}
      </ul>
    </Sheet>
  )
}

const LANGS: [Lang, string][] = [['fr', 'Français'], ['ar', 'العربية'], ['en', 'English']]
export function LangSwitch() {
  return <div class="seg lang" role="group" aria-label={t('language')}>{LANGS.map(([k, n]) => <button type="button" key={k} lang={k} aria-pressed={lang.value === k} onClick={() => { lang.value = k }}>{n}</button>)}</div>
}
export function SettingsPanel() {
  const s = settings.value
  const range = (k: 'sound' | 'music' | 'sensitivity', min: number, max: number) => (
    <label class="field"><span>{t(k)}</span><input type="range" min={min} max={max} step="0.05" value={s[k]} onInput={(e) => patch({ [k]: Number(e.currentTarget.value) })} /></label>
  )
  const flag = (k: 'invertY' | 'reducedMotion' | 'showStats', name: 'invertY' | 'calm' | 'showStats') => (
    <label class="field"><span>{t(name)}</span><input type="checkbox" class="toggle" checked={s[k]} onChange={(e) => patch({ [k]: e.currentTarget.checked })} /></label>
  )
  const setQ = (q: Quality) => { if (q === s.quality) return; patch({ quality: q }); if (view.value !== 'catalog') location.reload() }
  return (
    <Sheet title={t('settings')} onClose={closePanel}>
      <h3 class="sec">{t('language')}</h3><LangSwitch />
      <h3 class="sec">{t('graphics')}</h3>
      <div class="seg" role="group" aria-label={t('graphics')}>{([['auto', 'qAuto'], ['low', 'qLow'], ['medium', 'qMedium'], ['high', 'qHigh']] as const).map(([k, n]) => <button type="button" key={k} aria-pressed={s.quality === k} onClick={() => setQ(k)}>{t(n)}</button>)}</div>
      <p class="hint">{t('graphicsHelp')}</p>
      {range('sound', 0, 1)}{range('music', 0, 1)}{range('sensitivity', 0.3, 2.2)}
      {flag('invertY', 'invertY')}{flag('reducedMotion', 'calm')}{flag('showStats', 'showStats')}
      <div class="row"><button type="button" class="secondary" onClick={() => openPanel('tickets')}>{t('tickets')}</button><button type="button" class="secondary" onClick={() => openPanel('help')}>{t('help')}</button>
        {view.value === 'world' && <button type="button" class="secondary" onClick={() => { panel.value = null; world.value?.toTitle() }}>{t('exitStore')}</button>}</div>
      <p class="legal">{t('legal')}</p>
    </Sheet>
  )
}

export function TicketsPanel() {
  return (
    <Sheet title={t('tickets')} onClose={closePanel}>
      {tickets.value.length === 0 ? <p class="hint">{t('noTickets')}</p> : <div class="stack">{tickets.value.map((x) => <TicketView key={x.n} k={x} />)}</div>}
    </Sheet>
  )
}
