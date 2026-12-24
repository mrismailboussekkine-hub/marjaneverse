import { useMemo, useState } from 'preact/hooks'
import { defaultQty } from '../core/cart.ts'
import { formatMAD } from '../core/money.ts'
import { DEPARTMENTS } from '../data/departments.ts'
import type { DeptId } from '../data/products.ts'
import { nameOf, secondName, t } from '../i18n.ts'
import { addToCart, canWebGL, cart, inspect, lang, list, mission, say, total } from '../state.ts'
import { Icon, Mark, openPanel, Price, Thumb } from './bits.tsx'
import { findProducts, LangSwitch } from './panels.tsx'

/** The whole store without WebGL: same products, prices, lists, discounts and checkout. */
export function Catalog({ on3d }: { on3d: () => void }) {
  const [q, setQ] = useState('')
  const [dept, setDept] = useState<DeptId | null>(null)
  const [promo, setPromo] = useState(false)
  const items = useMemo(() => findProducts(q, dept, promo), [q, dept, promo])
  const n = total.value.articles
  return (
    <div class="catalog">
      <header class="cbar">
        <span class="logo"><Mark /><b>Marjane<i>Verse</i></b></span>
        <label class="cq"><Icon n="search" /><input type="search" value={q} placeholder={t('searchPlaceholder')} aria-label={t('search')} onInput={(e) => setQ(e.currentTarget.value)} /></label>
        <nav>
          <button type="button" onClick={() => openPanel('list')}><Icon n="list" /><span>{t('list')}</span>{(mission.value || list.value.length > 0) && <em />}</button>
          <button type="button" onClick={() => openPanel('settings')}><Icon n="gear" /><span>{t('settings')}</span></button>
          <button type="button" class="till-pill" onClick={() => openPanel('cart')} aria-label={`${t('cart')}, ${n}`}><span class="n"><Icon n="cart" />{n}</span><Price c={total.value.total} /></button>
        </nav>
      </header>
      <div class="cintro">
        <h1>{t('tagline')}</h1>
        {canWebGL.value ? <button type="button" class="primary" onClick={on3d}>{t('to3d')}</button> : <p>{t('noWebgl')}</p>}
        <LangSwitch />
      </div>
      <div class="chips" role="group" aria-label={t('allDepts')}>
        <button type="button" aria-pressed={!dept && !promo} onClick={() => { setDept(null); setPromo(false) }}>{t('allDepts')}</button>
        <button type="button" class="red" aria-pressed={promo} onClick={() => setPromo(!promo)}>{t('promoOnly')}</button>
        {DEPARTMENTS.map((d) => <button type="button" key={d.id} style={{ '--c': d.color }} aria-pressed={dept === d.id} onClick={() => setDept(dept === d.id ? null : d.id)}>{nameOf(d.name)}</button>)}
      </div>
      <main>
        <p class="hint" role="status">{items.length ? t('results', items.length) : t('noResult')}</p>
        <ul class="grid">
          {items.map((p) => {
            const inCart = cart.value.some((l) => l.id === p.id)
            return (
              <li key={p.id} class={p.was ? 'sale' : ''}>
                <button type="button" class="open" onClick={() => { inspect.value = { id: p.id, held: false } }}>
                  <Thumb p={p} size={148} />
                  <strong>{nameOf(p.name)}</strong><span lang={lang.value === 'ar' ? 'fr' : 'ar'}>{secondName(p.name)}</span>
                </button>
                <div class="foot"><span class="pr"><Price c={p.price} unit={p.per === 'kg' ? 'DH/kg' : t('dh')} />{p.was && <s dir="ltr">{formatMAD(p.was)}</s>}</span>
                  <button type="button" class={`addb ${inCart ? 'in' : ''}`} aria-label={`${t('add')} ${nameOf(p.name)}`} onClick={() => { addToCart(p.id, defaultQty(p)); say(t('added', nameOf(p.name))) }}><Icon n={inCart ? 'check' : 'plus'} /></button></div>
              </li>
            )
          })}
        </ul>
      </main>
      <footer class="cfoot">{t('legal')}</footer>
    </div>
  )
}
