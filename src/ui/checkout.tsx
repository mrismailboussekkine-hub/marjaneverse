import { useEffect, useState } from 'preact/hooks'
import { lineTotal, missionStars } from '../core/cart.ts'
import { DENOMINATIONS, formatMAD, makeChange, roundCash, type Centimes } from '../core/money.ts'
import { drawMark } from '../art/motifs.ts'
import { missionById } from '../data/missions.ts'
import { productById } from '../data/products.ts'
import { nameOf, t } from '../i18n.ts'
import { cart, checkout, lang, list, mission, panel, session, settings, stars, tickets, total, view, world, type Ticket } from '../state.ts'
import { money, qtyText, Star } from './bits.tsx'

export function beginCheckout() {
  if (!cart.value.length) return
  panel.value = null
  if (view.value === 'world' && world.value?.startCheckout()) return
  checkout.value = { step: 'pay', scanned: cart.value.length, ticket: null }
}

function finish(method: Ticket['method'], paid: Centimes) {
  const tt = total.value
  const lines = cart.value
  const m = missionById(mission.value)
  const res = m ? missionStars(m, lines, tt) : null
  const ticket: Ticket = {
    n: (tickets.value[0]?.n ?? 0) + 1, at: Date.now(), lines, subtotal: tt.subtotal, discount: tt.discount, total: tt.total, paid, method,
    mission: res?.complete ? m!.id : null, stars: res?.stars ?? 0, seconds: Math.round(session.seconds), meters: Math.round(session.meters),
  }
  tickets.value = [ticket, ...tickets.value].slice(0, 20)
  if (m && res?.complete) {
    stars.value = { ...stars.value, [m.id]: Math.max(stars.value[m.id] ?? 0, res.stars) }
    mission.value = null
  }
  list.value = list.value.filter((id) => !lines.some((l) => l.id === id))
  cart.value = []
  session.seconds = session.meters = 0
  world.value?.sfx('cash')
  checkout.value = { step: 'receipt', scanned: 0, ticket }
}

const TINT: Record<number, string> = { 20000: '#3f6fb5', 10000: '#a9683c', 5000: '#4a8a5c', 2000: '#7a5a9c' }

function Cash() {
  const due = total.value.total
  const [given, setGiven] = useState<number[]>([])
  const sum = given.reduce((a, b) => a + b, 0)
  const enough = sum >= due
  const put = (v: number) => { world.value?.sfx(v >= 2000 ? 'cash' : 'coin'); setGiven([...given, v]) }
  return (
    <>
      <dl class="sums cash"><div><dt>{t('toPay')}</dt><dd dir="ltr">{money(due)}</dd></div><div><dt>{t('given')}</dt><dd dir="ltr">{money(sum)}</dd></div><div class={`grand ${enough ? 'good' : ''}`}><dt>{t(enough ? 'change' : 'left')}</dt><dd dir="ltr" aria-live="polite">{money(Math.abs(sum - due))}</dd></div></dl>
      <div class="drawer" dir="ltr">
        {DENOMINATIONS.map((d) => (
          <button type="button" key={d.value} disabled={enough} class={d.kind} style={{ '--c': TINT[d.value] ?? (d.value >= 500 ? '#c9b06a' : d.value >= 100 ? '#c3cad1' : '#d0a65c') }} onClick={() => put(d.value)}>
            <b>{d.value >= 100 ? d.value / 100 : d.value}</b><span>{d.value >= 100 ? 'DH' : 'c'}</span>
          </button>
        ))}
      </div>
      <div class="row small"><button type="button" class="link" disabled={!given.length} onClick={() => setGiven(given.slice(0, -1))}>{t('undo')}</button><button type="button" class="link" disabled={enough} onClick={() => { world.value?.sfx('coin'); setGiven([...given, ...makeChange(due - sum).flatMap((c) => Array<number>(c.count).fill(c.value))]) }}>{t('exact')}</button></div>
      {enough && sum > due && <p class="hint" dir="ltr">{makeChange(sum - due).map((c) => `${c.count} × ${c.value >= 100 ? `${c.value / 100} DH` : `${c.value} c`}`).join(' + ')}</p>}
      <div class="row"><button type="button" class="primary" disabled={!enough} onClick={() => finish('cash', sum)}>{t('pay')}</button><button type="button" class="secondary" onClick={() => { checkout.value = { step: 'pay', scanned: cart.value.length, ticket: null } }}>{t('backStep')}</button></div>
    </>
  )
}

export function CheckoutOverlay() {
  const c = checkout.value!
  const lines = cart.value
  const seen = c.step === 'scan' ? lines.slice(0, c.scanned) : lines
  const partial = seen.reduce((s, l) => s + lineTotal(productById(l.id)!, l.qty), 0)
  useEffect(() => { document.querySelector<HTMLElement>('.till')?.focus({ preventScroll: true }) }, [c.step])
  const leave = () => { if (world.value && view.value === 'world') world.value.endCheckout(); else checkout.value = null }
  if (c.step === 'receipt' && c.ticket) return <Receipt k={c.ticket} onClose={leave} />
  return (
    <section class="till tag" role="dialog" aria-label={t('checkout')} tabIndex={-1} onKeyDown={(e) => { if (e.key === 'Escape') leave() }}>
      <div class="band"><span>{c.step === 'scan' ? t('scanning') : c.step === 'cash' ? t('cash') : t('howPay')}</span></div>
      {c.step !== 'cash' && (
        <ul class="roll">{seen.map((l) => { const p = productById(l.id)!; return <li key={l.id}><span>{nameOf(p.name)}</span><span>{qtyText(p, l.qty)}</span><span dir="ltr">{formatMAD(lineTotal(p, l.qty))}</span></li> })}</ul>
      )}
      {c.step === 'scan' && <><dl class="sums"><div class="grand"><dt>{t('subtotal')}</dt><dd dir="ltr">{money(partial)}</dd></div></dl><div class="row"><button type="button" class="primary" onClick={() => { checkout.value = { ...c, step: 'pay', scanned: lines.length } }}>{t('skip')}</button><button type="button" class="secondary" onClick={leave}>{t('backStep')}</button></div></>}
      {c.step === 'pay' && (
        <>
          <dl class="sums">{total.value.discount > 0 && <div class="good"><dt>{t('discount')}</dt><dd dir="ltr">−{money(total.value.discount)}</dd></div>}<div class="grand"><dt>{t('toPay')}</dt><dd dir="ltr">{money(roundCash(total.value.total))}</dd></div></dl>
          <div class="ways">
            <button type="button" onClick={() => { checkout.value = { ...c, step: 'cash' } }}><strong>{t('cash')}</strong><span>{t('cashHelp')}</span></button>
            <button type="button" onClick={() => finish('demo', total.value.total)}><strong>{t('demo')}</strong><span>{t('demoHelp')}</span></button>
          </div>
          <p class="hint">{t('noRealPay')}</p>
          <button type="button" class="link" onClick={leave}>{t('backStep')}</button>
        </>
      )}
      {c.step === 'cash' && <Cash />}
    </section>
  )
}

const when = (at: number) => new Intl.DateTimeFormat(lang.value === 'ar' ? 'ar-MA' : lang.value === 'fr' ? 'fr-MA' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(at)

export function TicketView({ k }: { k: Ticket }) {
  return (
    <article class="ticket">
      <h3>MarjaneVerse</h3>
      <p>{t('ticketNo', String(k.n).padStart(4, '0'))}<br />{when(k.at)}</p>
      <ul>{k.lines.map((l) => { const p = productById(l.id); return p && <li key={l.id}><span>{nameOf(p.name)}{(p.per === 'kg' || l.qty > 1) && <small>{qtyText(p, l.qty)}{` × ${formatMAD(p.price)}`}</small>}</span><span dir="ltr">{formatMAD(lineTotal(p, l.qty))}</span></li> })}</ul>
      <dl>
        {k.discount > 0 && <><div><dt>{t('subtotal')}</dt><dd dir="ltr">{formatMAD(k.subtotal)}</dd></div><div><dt>{t('discount')}</dt><dd dir="ltr">−{formatMAD(k.discount)}</dd></div></>}
        <div class="grand"><dt>{t('total')}</dt><dd dir="ltr">{money(k.total)}</dd></div>
        <div><dt>{t(k.method === 'cash' ? 'cash' : 'demo')}</dt><dd dir="ltr">{formatMAD(k.paid)}</dd></div>
        {k.paid > k.total && <div><dt>{t('change')}</dt><dd dir="ltr">{formatMAD(k.paid - k.total)}</dd></div>}
      </dl>
      {k.meters > 5 && <p>{t('walked', k.meters, Math.max(1, Math.round(k.seconds / 60)))}</p>}
      <p class="fine">{t('noRealPay')}</p>
      <i class="bars" aria-hidden="true" />
    </article>
  )
}

function saveTicket(k: Ticket) {
  const rows = k.lines.map((l) => { const p = productById(l.id)!; return [`${nameOf(p.name)}  ${qtyText(p, l.qty)}`, formatMAD(lineTotal(p, l.qty))] as const })
  const extra: (readonly [string, string])[] = [...(k.discount ? [[t('discount'), `−${formatMAD(k.discount)}`] as const] : []), [t('total'), money(k.total)], [t(k.method === 'cash' ? 'cash' : 'demo'), formatMAD(k.paid)], ...(k.paid > k.total ? [[t('change'), formatMAD(k.paid - k.total)] as const] : [])]
  const W = 720, H = 400 + (rows.length + extra.length) * 44 + 120
  const el = document.createElement('canvas'); el.width = W; el.height = H
  const c = el.getContext('2d')!
  const rtl = lang.value === 'ar'
  const f = (w: number, s: number) => { c.font = `${w} ${s}px "Alexandria Variable", sans-serif` }
  c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.fillStyle = '#0055a6'; c.fillRect(0, 0, W, 190); drawMark(c, W / 2, 84, 46)
  c.textAlign = 'center'; c.fillStyle = '#fff'; f(800, 30); c.fillText('MarjaneVerse', W / 2, 168)
  c.fillStyle = '#0b1e3f'; f(600, 22); c.fillText(t('ticketNo', String(k.n).padStart(4, '0')), W / 2, 240); f(400, 20); c.fillText(when(k.at), W / 2, 272)
  let y = 330
  const row = (a: string, b: string, bold: boolean) => { f(bold ? 800 : 500, bold ? 25 : 21); c.textAlign = rtl ? 'right' : 'left'; c.fillText(a, rtl ? W - 48 : 48, y, W - 230); c.textAlign = rtl ? 'left' : 'right'; c.fillText(b, rtl ? 48 : W - 48, y); y += 44 }
  rows.forEach((r) => row(r[0], r[1], false))
  c.fillRect(48, y - 26, W - 96, 2); y += 18
  extra.forEach((r, i) => row(r[0], r[1], i === (k.discount ? 1 : 0)))
  f(400, 17); c.textAlign = 'center'; c.fillText(t('noRealPay'), W / 2, y + 30)
  el.toBlob((b) => { if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `marjaneverse-ticket-${k.n}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000) })
}

function Receipt({ k, onClose }: { k: Ticket; onClose: () => void }) {
  const m = missionById(k.mission)
  const open = missionById(mission.value)
  const missing = open ? open.items.filter((id) => !k.lines.some((l) => l.id === id)).length : 0
  const inBudget = !!m && k.total <= m.budget
  useEffect(() => { if (m) world.value?.sfx('stamp'); document.querySelector<HTMLElement>('.receipt .primary')?.focus({ preventScroll: true }) }, [])
  return (
    <div class="scrim receipt" role="dialog" aria-modal="true" aria-label={t('thanks')} onKeyDown={(e) => { if (e.key === 'Escape') onClose() }}>
      <div class={`printer ${settings.value.reducedMotion ? '' : 'roll-out'}`}><TicketView k={k} /></div>
      <div class="after">
        <h2>{m ? nameOf(m.name) : t('thanks')}</h2>
        {m && <><p>{nameOf(m.epilogue)}</p><ul class="earned"><li><Star on /><span>{t('sList')}</span></li><li><Star on={inBudget} /><span>{t('sBudget')}</span></li><li><Star on={k.discount > 0} /><span>{t('sHarvest')}</span></li></ul></>}
        {!m && open && <p>{t('mMissing', missing)}</p>}
        <div class="row"><button type="button" class="primary" onClick={onClose}>{t('again')}</button><button type="button" class="secondary" onClick={() => saveTicket(k)}>{t('download')}</button></div>
      </div>
    </div>
  )
}
