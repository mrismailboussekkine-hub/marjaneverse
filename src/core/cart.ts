import { roundCash, type Centimes } from './money.ts'

export type TerroirId = 'meknes' | 'tafilalet' | 'souss' | 'atlas'

/** What the cart needs to know about a product; the full record lives in data/products. */
export interface Priced {
  id: string
  price: Centimes
  per: 'u' | 'kg'
  terroir?: TerroirId
}

/** qty is a unit count, or grams when the product is sold by weight. */
export interface CartLine {
  id: string
  qty: number
}

export const STEP_GRAMS = 250
export const MAX_UNITS = 24
export const MAX_GRAMS = 10000
export const HARVEST_DISCOUNT = 0.1

export const stepOf = (p: Priced) => (p.per === 'kg' ? STEP_GRAMS : 1)
export const defaultQty = (p: Priced) => (p.per === 'kg' ? 500 : 1)

export function clampQty(p: Priced, qty: number): number {
  const step = stepOf(p)
  const max = p.per === 'kg' ? MAX_GRAMS : MAX_UNITS
  return Math.min(max, Math.max(0, Math.round(qty / step) * step))
}

export function lineTotal(p: Priced, qty: number): Centimes {
  return p.per === 'kg' ? roundCash((p.price * qty) / 1000) : p.price * qty
}

export function addLine(lines: readonly CartLine[], p: Priced, qty: number): CartLine[] {
  const existing = lines.find((l) => l.id === p.id)
  return setLine(lines, p, (existing?.qty ?? 0) + qty)
}

export function setLine(lines: readonly CartLine[], p: Priced, qty: number): CartLine[] {
  const q = clampQty(p, qty)
  if (q === 0) return lines.filter((l) => l.id !== p.id)
  if (lines.some((l) => l.id === p.id)) return lines.map((l) => (l.id === p.id ? { ...l, qty: q } : l))
  return [...lines, { id: p.id, qty: q }]
}

export interface Totals {
  articles: number
  subtotal: Centimes
  discount: Centimes
  total: Centimes
}

export function totals(
  lines: readonly CartLine[],
  find: (id: string) => Priced | undefined,
  stamps: readonly TerroirId[],
): Totals {
  let articles = 0
  let subtotal = 0
  let eligible = 0
  for (const line of lines) {
    const p = find(line.id)
    if (!p) continue
    const amount = lineTotal(p, line.qty)
    articles += p.per === 'kg' ? 1 : line.qty
    subtotal += amount
    if (p.terroir && stamps.includes(p.terroir)) eligible += amount
  }
  const discount = roundCash(eligible * HARVEST_DISCOUNT)
  return { articles, subtotal, discount, total: subtotal - discount }
}

export interface MissionSpec {
  id: string
  budget: Centimes
  items: readonly string[]
}

/** One star for the full list, one for the budget, one for shopping with a harvest discount. */
export function missionStars(
  mission: MissionSpec,
  lines: readonly CartLine[],
  t: Totals,
): { complete: boolean; budget: boolean; harvest: boolean; stars: number } {
  const complete = mission.items.every((id) => lines.some((l) => l.id === id))
  const budget = complete && t.total <= mission.budget
  const harvest = complete && t.discount > 0
  return { complete, budget, harvest, stars: Number(complete) + Number(budget) + Number(harvest) }
}
