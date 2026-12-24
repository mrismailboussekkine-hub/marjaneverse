import { computed, effect, signal } from '@preact/signals'
import { addLine, setLine, totals, type CartLine, type TerroirId } from './core/cart.ts'
import type { Centimes } from './core/money.ts'
import type { DeptId } from './data/products.ts'
import { productById } from './data/products.ts'
import { missionById } from './data/missions.ts'

export type Lang = 'fr' | 'en' | 'ar'
export type Quality = 'auto' | 'low' | 'medium' | 'high'
export interface Settings {
  quality: Quality
  sound: number
  music: number
  sensitivity: number
  invertY: boolean
  reducedMotion: boolean
  showStats: boolean
}
export interface Ticket {
  n: number
  at: number
  lines: CartLine[]
  subtotal: Centimes
  discount: Centimes
  total: Centimes
  paid: Centimes
  method: 'cash' | 'demo'
  mission: string | null
  stars: number
  seconds: number
  meters: number
}
export type Panel = null | 'cart' | 'list' | 'map' | 'settings' | 'tickets' | 'help' | 'search'
export type View = 'boot' | 'title' | 'world' | 'catalog'
export type Checkout = null | { step: 'scan' | 'pay' | 'cash' | 'receipt'; scanned: number; ticket: Ticket | null }

const KEY = 'marjaneverse:v1'
interface Saved {
  lang: Lang; settings: Settings; cart: CartLine[]; list: string[]; mission: string | null
  stars: Record<string, number>; stamps: TerroirId[]; tickets: Ticket[]; helped: boolean
}
const prefersLess = matchMedia('(prefers-reduced-motion: reduce)').matches
const defaults: Saved = {
  lang: (navigator.language || 'fr').startsWith('ar') ? 'ar' : (navigator.language || 'fr').startsWith('en') ? 'en' : 'fr',
  settings: { quality: 'auto', sound: 0.7, music: 0.35, sensitivity: 1, invertY: false, reducedMotion: prefersLess, showStats: false },
  cart: [], list: [], mission: null, stars: {}, stamps: [], tickets: [], helped: false,
}
function load(): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Saved> | null
    if (!raw) return defaults
    const known = (id: unknown): id is string => typeof id === 'string' && !!productById(id)
    return {
      ...defaults, ...raw,
      settings: { ...defaults.settings, ...raw.settings },
      cart: (raw.cart ?? []).filter((l) => known(l?.id) && l.qty > 0),
      list: (raw.list ?? []).filter(known),
      mission: missionById(raw.mission ?? null)?.id ?? null,
    }
  } catch {
    return defaults
  }
}
const s0 = load()

export const lang = signal<Lang>(s0.lang)
export const settings = signal<Settings>(s0.settings)
export const cart = signal<CartLine[]>(s0.cart)
/** The visitor's own list, on top of the current mission. */
export const list = signal<string[]>(s0.list)
export const mission = signal<string | null>(s0.mission)
export const stars = signal<Record<string, number>>(s0.stars)
export const stamps = signal<TerroirId[]>(s0.stamps)
export const tickets = signal<Ticket[]>(s0.tickets)
export const helped = signal(s0.helped)

export const view = signal<View>('boot')
export const panel = signal<Panel>(null)
export const inspect = signal<{ id: string; held: boolean } | null>(null)
export const checkout = signal<Checkout>(null)
export const zone = signal<DeptId | null>(null)
export const prompt = signal<{ text: string; sub?: string } | null>(null)
export const caption = signal<string | null>(null)
export const toast = signal<{ text: string; tone: 'ok' | 'info'; n: number } | null>(null)
export const guide = signal<{ label: string; meters: number } | null>(null)
export const terroir = signal<{ id: TerroirId; found: number; total: number } | null>(null)
export const tea = signal<{ height: number; level: number; foam: number; done: boolean } | null>(null)
export const locked = signal(false)
export const touch = signal(matchMedia('(pointer: coarse)').matches)
export const canWebGL = signal(true)
export const stats = signal<{ fps: number; ms: number; scale: number; calls: number; tris: number; tier: string; gpu: string } | null>(null)
export const session = { seconds: 0, meters: 0 }

export const total = computed(() => totals(cart.value, productById, stamps.value))
export const todo = computed(() => {
  const m = missionById(mission.value)
  const ids = [...new Set([...(m?.items ?? []), ...list.value])]
  return ids.map((id) => ({ id, done: cart.value.some((l) => l.id === id) }))
})

effect(() => {
  const data: Saved = {
    lang: lang.value, settings: settings.value, cart: cart.value, list: list.value, mission: mission.value,
    stars: stars.value, stamps: stamps.value, tickets: tickets.value, helped: helped.value,
  }
  try { localStorage.setItem(KEY, JSON.stringify(data)) } catch { /* private mode: play without saving */ }
})
effect(() => {
  document.documentElement.lang = lang.value
  document.documentElement.dir = lang.value === 'ar' ? 'rtl' : 'ltr'
})
effect(() => { document.documentElement.classList.toggle('calm', settings.value.reducedMotion) })

let toastN = 0
export function say(text: string, tone: 'ok' | 'info' = 'ok') { toast.value = { text, tone, n: ++toastN } }

export function addToCart(id: string, qty: number) {
  const p = productById(id)
  if (p) cart.value = addLine(cart.value, p, qty)
}
export function setQty(id: string, qty: number) {
  const p = productById(id)
  if (p) cart.value = setLine(cart.value, p, qty)
}
export function toggleList(id: string) {
  list.value = list.value.includes(id) ? list.value.filter((x) => x !== id) : [...list.value, id]
}
export const patch = (s: Partial<Settings>) => { settings.value = { ...settings.value, ...s } }

/** What the interface may ask of the 3D world. Null until it has loaded, and always null in catalogue mode. */
export interface World {
  enter(): void
  resume(): void
  guideTo(d: DeptId | string): void
  stopGuide(): void
  teleport(d: DeptId): void
  closeInspect(added: boolean): void
  startCheckout(): boolean
  endCheckout(): void
  leaveTerroir(): void
  leaveTea(): void
  pour(on: boolean): void
  interact(): void
  setMove(x: number, y: number): void
  setLook(dx: number, dy: number): void
  tap(x: number, y: number): void
  spinHeld(dx: number, dy: number): void
  toTitle(): void
  playerAt(): { x: number; z: number; yaw: number }
  sfx(name: 'click' | 'coin' | 'cash' | 'stamp' | 'beep' | 'drop'): void
}
export const world = signal<World | null>(null)
