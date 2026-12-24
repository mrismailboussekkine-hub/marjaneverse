/** All amounts are integer centimes of dirham (1 DH = 100). */
export type Centimes = number

/** Moroccan cash drawer, largest first. */
export const DENOMINATIONS: { value: Centimes; kind: 'note' | 'coin' }[] = [
  { value: 20000, kind: 'note' },
  { value: 10000, kind: 'note' },
  { value: 5000, kind: 'note' },
  { value: 2000, kind: 'note' },
  { value: 1000, kind: 'coin' },
  { value: 500, kind: 'coin' },
  { value: 200, kind: 'coin' },
  { value: 100, kind: 'coin' },
  { value: 50, kind: 'coin' },
  { value: 20, kind: 'coin' },
  { value: 10, kind: 'coin' },
]

/** Smallest circulating coin is 10 centimes, so every total lands on it. */
export const roundCash = (c: number): Centimes => Math.round(c / 10) * 10

export function formatMAD(c: Centimes): string {
  const sign = c < 0 ? '-' : ''
  const abs = Math.abs(Math.round(c))
  const whole = Math.floor(abs / 100)
  const cents = String(abs % 100).padStart(2, '0')
  return `${sign}${String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f')},${cents}`
}

export function splitPrice(c: Centimes): { whole: string; cents: string } {
  const [whole, cents] = formatMAD(c).split(',') as [string, string]
  return { whole, cents }
}

/** Greedy change is optimal for this coin system. */
export function makeChange(amount: Centimes): { value: Centimes; count: number }[] {
  let left = roundCash(amount)
  const out: { value: Centimes; count: number }[] = []
  for (const { value } of DENOMINATIONS) {
    const count = Math.floor(left / value)
    if (count > 0) {
      out.push({ value, count })
      left -= count * value
    }
  }
  return out
}
