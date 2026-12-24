import * as THREE from 'three'
import { formatMAD, splitPrice } from '../core/money.ts'
import { DEPARTMENTS } from '../data/departments.ts'
import { TERROIRS } from '../data/missions.ts'
import { PRODUCTS, type DeptId } from '../data/products.ts'
import { ARABIC, drawLabel, fitText, LATIN } from '../art/labels.ts'
import { drawMark, drawMotif, khatam, type Ctx } from '../art/motifs.ts'
import type { UvRect } from './builder.ts'

export const BRAND = { blue: '#0055a6', deep: '#06356e', ink: '#0b1e3f', yellow: '#ffd21f', red: '#e0202b', white: '#ffffff', paper: '#f5f8fb' }

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d', { alpha: false })!]
}

function texture(c: HTMLCanvasElement, aniso: number, repeat = false) {
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.NoColorSpace
  t.anisotropy = aniso
  t.generateMipmaps = true
  t.minFilter = THREE.LinearMipmapLinearFilter
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
  // The bitmap lives on the GPU now; drop the CPU copy.
  t.onUpdate = () => { c.width = c.height = 1; t.onUpdate = () => {} }
  return t
}

/** Shelf packer over one canvas. Authored at 2048, drawn at `scale`. */
class Packer {
  private x = 0
  private y = 0
  private row = 0
  readonly ctx: CanvasRenderingContext2D
  readonly canvas: HTMLCanvasElement
  private readonly W: number
  private readonly H: number
  constructor(W: number, H: number, scale: number) {
    this.W = W
    this.H = H
    const [c, ctx] = canvas(W * scale, H * scale)
    this.canvas = c
    this.ctx = ctx
    ctx.scale(scale, scale)
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, W, H)
    this.x = 16
    this.row = 16
  }
  get white(): readonly [number, number] { return [6 / this.W, 1 - 6 / this.H] }
  add(w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void): UvRect {
    if (this.x + w > this.W) { this.x = 0; this.y += this.row; this.row = 0 }
    if (this.y + h > this.H) throw new Error('sign atlas is full')
    const { x, y, ctx } = this
    this.x += w
    this.row = Math.max(this.row, h)
    ctx.save()
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip()
    ctx.translate(x, y)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    draw(ctx, w, h)
    ctx.restore()
    const e = 1.5
    return { u0: (x + e) / this.W, u1: (x + w - e) / this.W, v0: 1 - (y + h - e) / this.H, v1: 1 - (y + e) / this.H }
  }
}

export interface LabelAtlas { texture: THREE.Texture; rect: Map<string, UvRect> }

export function buildLabelAtlas(size: number, aniso: number): LabelAtlas {
  const packed = PRODUCTS.filter((p) => p.label)
  const cols = 10
  const rows = Math.ceil(packed.length / cols)
  const [c, ctx] = canvas(size, size)
  const cw = size / cols
  const ch = size / rows
  const rect = new Map<string, UvRect>()
  packed.forEach((p, i) => {
    const col = i % cols
    const row = Math.floor(i / cols)
    ctx.save()
    ctx.translate(col * cw, row * ch)
    // Lay the label out at its real proportions, then squeeze it into the cell.
    const [lw, lh] = labelSize(p.id)
    ctx.scale(cw / lw, ch / lh)
    drawLabel(ctx, p, lw, lh)
    ctx.restore()
    const e = 2 / size
    rect.set(p.id, { u0: col / cols + e, u1: (col + 1) / cols - e, v0: 1 - (row + 1) / rows + e, v1: 1 - row / rows - e })
  })
  return { texture: texture(c, aniso), rect }
}

const bodyShare: Record<string, number> = { bottle: 0.5, jar: 0.62, jug: 0.62, cone: 0.6, gable: 0.84, pack: 1 }
/** Label canvas size in pixels, matching the proportions of the printed area. */
export function labelSize(id: string, base = 256): [number, number] {
  const p = PRODUCTS.find((x) => x.id === id)!
  const share = p.id === 'eaupack' ? 0.4 : (bodyShare[p.shape] ?? 0.94)
  const wrap = ['bottle', 'jar', 'can', 'tub', 'jug', 'cone'].includes(p.shape) ? 1.12 : 1
  const r = Math.min(3.2, Math.max(0.55, (p.dims[0] * wrap) / (p.dims[1] * share)))
  return r >= 1 ? [Math.round(base * r), base] : [base, Math.round(base / r)]
}

export function heldLabel(id: string, aniso: number): THREE.Texture {
  const p = PRODUCTS.find((x) => x.id === id)!
  const [w, h] = labelSize(id, 512)
  const [c, ctx] = canvas(w, h)
  if (p.label) drawLabel(ctx, p, w, h)
  else { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h) }
  return texture(c, aniso)
}

export interface SignAtlas {
  texture: THREE.Texture
  white: readonly [number, number]
  tag: Map<string, UvRect>
  dept: Map<DeptId, UvRect>
  aisle: UvRect[]
  portal: Map<string, UvRect>
  facade: UvRect
  mark: UvRect
  promo: UvRect[]
  exit: UvRect
  lane: UvRect[]
  screen: UvRect
  taxi: UvRect
  cafe: UvRect
  hours: UvRect
}

export const AISLES: readonly { n: number; x: number; left?: DeptId; right?: DeptId }[] = [
  { n: 1, x: -10.5, right: 'huiles' },
  { n: 2, x: -5.5, left: 'couscous', right: 'conserves' },
  { n: 3, x: -0.5, left: 'the', right: 'petitdej' },
  { n: 4, x: 4.5, left: 'biscuits', right: 'snacks' },
  { n: 5, x: 9.5, left: 'boissons', right: 'eaux' },
  { n: 6, x: 14.5, left: 'entretien', right: 'beaute' },
  { n: 7, x: 19.5, left: 'maison' },
]

export function buildSignAtlas(scale: number, aniso: number): SignAtlas {
  const pk = new Packer(2048, 2688, scale)
  const both = (c: Ctx, fr: string, ar: string, x: number, yF: number, yA: number, w: number, sF: number, sA: number) => {
    fitText(c, fr, x, yF, w, sF, 800, 1)
    c.font = `700 ${sA}px ${ARABIC}, sans-serif`
    fitText(c, ar, x, yA, w, sA, 700, 1)
  }
  const D = new Map(DEPARTMENTS.map((d) => [d.id, d]))

  const facade = pk.add(1536, 300, (c, w, h) => {
    c.fillStyle = BRAND.blue; c.fillRect(0, 0, w, h)
    drawMark(c, 165, h / 2 + 6, 92)
    c.textAlign = 'left'; c.fillStyle = '#fff'
    c.font = `800 158px ${LATIN}, sans-serif`; c.fillText('Marjane', 300, h * 0.44)
    const m = c.measureText('Marjane').width
    c.fillStyle = BRAND.yellow; c.fillText('Verse', 300 + m, h * 0.44)
    c.fillStyle = '#ffffffdd'; c.font = `600 54px ${ARABIC}, sans-serif`; c.fillText('المغرب كله تحت سقف واحد', 306, h * 0.82)
  })
  const mark = pk.add(256, 300, (c, w, h) => { c.fillStyle = BRAND.blue; c.fillRect(0, 0, w, h); drawMark(c, w / 2, h / 2 + 6, 92) })
  const hours = pk.add(256, 300, (c, w, h) => {
    c.fillStyle = BRAND.ink; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'
    c.font = `700 34px ${LATIN}`; c.fillText('Ouvert', w / 2, 60); c.font = `700 34px ${ARABIC}`; c.fillText('مفتوح', w / 2, 112)
    c.fillStyle = BRAND.yellow; c.font = `800 58px ${LATIN}`; c.fillText('9h – 22h', w / 2, 186); c.fillStyle = '#ffffffbb'; c.font = `500 26px ${LATIN}`; c.fillText('7j / 7', w / 2, 246)
  })

  const dept = new Map<DeptId, UvRect>()
  for (const d of DEPARTMENTS) {
    dept.set(d.id, pk.add(512, 128, (c, w, h) => {
      c.fillStyle = d.color; c.fillRect(0, 0, w, h)
      c.fillStyle = '#fff'
      both(c, d.name[0], d.name[2], w / 2, h * 0.34, h * 0.76, w * 0.9, 50, 38)
    }))
  }

  const aisle = AISLES.map((a) => pk.add(512, 192, (c, w, h) => {
    c.fillStyle = BRAND.blue; c.fillRect(0, 0, w, h)
    c.fillStyle = BRAND.yellow; c.fillRect(0, 0, 118, h)
    c.fillStyle = BRAND.ink; c.font = `800 118px ${LATIN}`; c.fillText(String(a.n), 59, h / 2 + 6)
    const list = [a.left, a.right].filter((x): x is DeptId => !!x)
    list.forEach((id, i) => {
      const dd = D.get(id)!
      const y = list.length === 1 ? h / 2 : h * (0.26 + i * 0.48)
      c.fillStyle = '#fff'; fitText(c, dd.name[0], 118 + (w - 118) / 2, y - 17, w - 150, 36, 800, 1)
      c.fillStyle = '#cfe4fb'; fitText(c, dd.name[2], 118 + (w - 118) / 2, y + 21, w - 150, 28, 700, 1)
    })
    if (list.length === 2) { c.fillStyle = '#ffffff33'; c.fillRect(140, h / 2 - 1, w - 165, 2) }
  }))

  const promoArt: [string, string, string, string][] = [
    [BRAND.red, '−15%', 'sur les huiles d’olive', 'زيت الزيتون'],
    [BRAND.red, 'Arrivage', 'clémentines de Berkane', 'كليمانتين بركان'],
    [BRAND.red, 'Prix ronds', 'chaque vendredi', 'كل يوم جمعة'],
    [BRAND.blue, 'Récoltez', 'et gagnez 10 % en caisse', 'اقطف واربح'],
  ]
  const promo = promoArt.map(([bg, big, fr, ar]) => pk.add(256, 320, (c, w, h) => {
    c.fillStyle = bg; c.fillRect(0, 0, w, h)
    c.fillStyle = '#ffffff22'; khatam(c, w * 0.5, h * 0.36, w * 0.55); c.fill()
    c.fillStyle = bg === BRAND.blue ? BRAND.yellow : '#fff'; fitText(c, big, w / 2, h * 0.36, w * 0.86, 84, 800, 1)
    c.fillStyle = '#fff'; fitText(c, fr, w / 2, h * 0.63, w * 0.82, 32, 700)
    fitText(c, ar, w / 2, h * 0.85, w * 0.82, 36, 700, 1)
  }))
  const portal = new Map(TERROIRS.map((t) => [t.id as string, pk.add(256, 160, (c, w, h) => {
    c.fillStyle = BRAND.ink; c.fillRect(0, 0, w, h)
    c.fillStyle = BRAND.yellow; fitText(c, t.name[0], w / 2, h * 0.27, w * 0.9, 38, 800, 1)
    c.fillStyle = '#fff'; fitText(c, t.name[2], w / 2, h * 0.56, w * 0.9, 34, 700, 1)
    c.fillStyle = '#ffffffb0'; fitText(c, t.place[0], w / 2, h * 0.83, w * 0.9, 24, 600, 1)
  })]))
  const exit = pk.add(256, 96, (c, w, h) => { c.fillStyle = '#138a4e'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; both(c, 'Sortie', 'خروج', w / 2, h * 0.32, h * 0.74, w, 36, 32) })
  const cafe = pk.add(512, 160, (c, w, h) => { c.fillStyle = '#0f7a4b'; c.fillRect(0, 0, w, h); drawMotif(c, 'teapot', 78, h / 2, 52, '#fff', BRAND.yellow); c.fillStyle = '#fff'; both(c, 'Salon de thé', 'صالون أتاي', w * 0.6, h * 0.33, h * 0.74, w * 0.62, 50, 42) })
  const lane = [1, 2, 3, 4].map((n) => pk.add(128, 160, (c, w, h) => { c.fillStyle = BRAND.blue; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = `800 92px ${LATIN}`; c.fillText(String(n), w / 2, h * 0.4); both(c, 'Caisse', 'صندوق', w / 2, h * 0.74, h * 0.9, w, 24, 20) }))
  const screen = pk.add(192, 128, (c, w, h) => { c.fillStyle = '#0c2c1f'; c.fillRect(0, 0, w, h); c.fillStyle = '#7dffb0'; c.font = `700 30px monospace`; c.fillText('BIENVENUE', w / 2, h * 0.32); c.font = `700 30px ${ARABIC}`; c.fillText('مرحبا', w / 2, h * 0.7) })
  const taxi = pk.add(192, 64, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#b8141d'; c.font = `800 30px ${LATIN}`; c.fillText('PETIT TAXI', w / 2, h / 2 + 2) })

  const tag = new Map<string, UvRect>()
  for (const p of PRODUCTS) {
    tag.set(p.id, pk.add(146, 73, (c, w, h) => {
      const sale = !!p.was
      c.fillStyle = sale ? BRAND.red : '#fff'; c.fillRect(0, 0, w, h)
      c.fillStyle = sale ? BRAND.yellow : BRAND.blue; c.fillRect(0, 0, w, 17)
      c.fillStyle = sale ? BRAND.ink : '#fff'; fitText(c, p.name[0], w / 2, 9, w * 0.94, 12, 700, 1)
      c.fillStyle = sale ? '#fff' : BRAND.ink
      const { whole, cents } = splitPrice(p.price)
      c.textAlign = 'left'; c.font = `800 46px ${LATIN}`
      const ww = c.measureText(whole).width
      c.font = `800 22px ${LATIN}`
      const x0 = (w - ww - 36) / 2
      c.fillText(cents, x0 + ww + 3, 35)
      c.font = `700 13px ${LATIN}`; c.fillText(p.per === 'kg' ? 'DH/kg' : 'DH', x0 + ww + 3, 55)
      c.font = `800 46px ${LATIN}`; c.fillText(whole, x0, 46)
      if (p.was) { c.font = `600 11px ${LATIN}`; c.textAlign = 'right'; const old = formatMAD(p.was); c.fillText(old, w - 5, 66); const m = c.measureText(old).width; c.fillRect(w - 5 - m, 65, m, 1.5) }
    }))
  }
  const white = pk.white
  return { texture: texture(pk.canvas, aniso), white, tag, dept, aisle, portal, facade, mark, promo, exit, lane, screen, taxi, cafe, hours }
}

/** One repeat of an eight-fold star-and-cross zellige. */
export function buildZellige(aniso: number, size = 256): THREE.Texture {
  const [c, x] = canvas(size, size)
  const s = size
  x.fillStyle = '#f4f3ec'; x.fillRect(0, 0, s, s)
  const star = (cx: number, cy: number, r: number, col: string, inner: string) => {
    x.fillStyle = '#ffffff'; khatam(x, cx, cy, r * 1.06, 0.765, 0); x.fill()
    x.fillStyle = col; khatam(x, cx, cy, r, 0.765, 0); x.fill()
    x.fillStyle = '#f4f3ec'; khatam(x, cx, cy, r * 0.62, 0.765, Math.PI / 8); x.fill()
    x.fillStyle = inner; khatam(x, cx, cy, r * 0.5, 0.765, 0); x.fill()
    x.fillStyle = '#f4f3ec'; khatam(x, cx, cy, r * 0.2); x.fill()
  }
  x.fillStyle = '#7fb4dc'; x.fillRect(0, 0, s, s)
  star(s / 2, s / 2, s * 0.36, '#0055a6', '#f2b91d')
  for (const [a, b] of [[0, 0], [s, 0], [0, s], [s, s]] as const) star(a, b, s * 0.36, '#1f7a5a', '#0055a6')
  x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = s * 0.012
  x.strokeRect(0, 0, s, s)
  // Hand-cut look: small brightness differences between glazes.
  for (let i = 0; i < 260; i++) { x.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,20,50,.05)'; x.fillRect(((i * 61) % 97) / 97 * s, ((i * 37) % 89) / 89 * s, s * 0.05, s * 0.05) }
  return texture(c, aniso, true)
}
