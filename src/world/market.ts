import * as THREE from 'three'
import { productById, productsOf, type DeptId, type Product } from '../data/products.ts'
import { AISLES, BRAND, type SignAtlas } from './atlas.ts'
import { Builder, rgb, type Bake, type RGB, type UvRect } from './builder.ts'
import { ProductField, type Chunk } from './field.ts'
import { floorMaterial, glowMaterial, shared, worldMaterial, zelligeMaterial } from './materials.ts'
import {
  CARTS, GONDOLA, GONDOLAS, HEIGHT, HOME_TABLES, LANES, LANE_Z, OBSTACLES, PORTALS, PRODUCE_ISLANDS, PROMOS, SHELF_Y, STORE, TEA, CAT,
} from './plan.ts'
import { displayDims, type GeoKey } from './shapes.ts'

const C = {
  white: rgb('#ffffff'), wall: rgb('#f3f6f9'), steel: rgb('#dfe5eb'), dark: rgb('#2b3646'), blue: rgb(BRAND.blue), deep: rgb(BRAND.deep), yellow: rgb(BRAND.yellow), red: rgb(BRAND.red),
  wood: rgb('#c69a63'), woodD: rgb('#8f6535'), jute: rgb('#cbb084'), grey: rgb('#9aa6b2'), black: rgb('#1a222e'), green: rgb('#0f7a4b'), cream: rgb('#f6ecd6'), brick: rgb('#b8653c'), ceil: rgb('#dfe5ea'),
} satisfies Record<string, RGB>

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }

export interface Mood { sky: RGB; day: number; warm: number }

/** Coloured light pools: warm ovens, cold dairy, daylight under the glass roof. */
function pools(mood: Mood): { x: number; z: number; r: number; c: RGB }[] {
  return [
    { x: -18.5, z: -17, r: 7.5, c: [1.12, 1.0, 0.8] },
    { x: 14.5, z: -18, r: 8.5, c: [0.9, 1.0, 1.12] },
    { x: -4.5, z: -17, r: 6, c: [1.1, 1.0, 0.86] },
    { x: -20, z: 16.4, r: 6.5, c: [1.12, 1.0, 0.82] },
    { x: 0, z: 13.5, r: 9, c: [0.92 + mood.sky[0] * 0.2 * mood.day, 0.92 + mood.sky[1] * 0.2 * mood.day, 0.94 + mood.sky[2] * 0.2 * mood.day] },
  ]
}

function storeBake(mood: Mood): Bake {
  const P = pools(mood)
  return (x, y, z, nx, ny, nz) => {
    let l = 0.78 + 0.2 * ny + 0.05 * Math.abs(nz) + 0.02 * nx
    l *= 0.76 + 0.24 * smooth(0, 1.8, y)
    if (ny < -0.5) l = y > 5 ? 0.97 : 0.6
    let r = l, g = l, b = l
    for (const p of P) {
      const k = 1 - smooth(p.r * 0.35, p.r, Math.hypot(x - p.x, z - p.z))
      r *= 1 + (p.c[0] - 1) * k; g *= 1 + (p.c[1] - 1) * k; b *= 1 + (p.c[2] - 1) * k
    }
    return [r, g, b]
  }
}

/** Contact shadows and pools for the floor, one texel per 20 cm. */
function floorLight(mood: Mood): THREE.DataTexture {
  const W = 260, H = 200
  const mask = new Float32Array(W * H)
  const sx = W / (STORE.x1 - STORE.x0), sz = H / (STORE.z1 - STORE.z0)
  for (const o of OBSTACLES) {
    for (let j = Math.max(0, Math.floor((o.z0 - STORE.z0) * sz)); j < Math.min(H, (o.z1 - STORE.z0) * sz); j++)
      for (let i = Math.max(0, Math.floor((o.x0 - STORE.x0) * sx)); i < Math.min(W, (o.x1 - STORE.x0) * sx); i++) mask[j * W + i] = 1
  }
  for (let i = 0; i < W; i++) { mask[i] = 1; mask[(H - 1) * W + i] = 1 }
  for (let j = 0; j < H; j++) { mask[j * W] = 1; mask[j * W + W - 1] = 1 }
  const blur = (src: Float32Array, r: number) => {
    const tmp = new Float32Array(W * H), out = new Float32Array(W * H)
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let s = 0; for (let k = -r; k <= r; k++) s += src[j * W + clamp(i + k, 0, W - 1)]!; tmp[j * W + i] = s / (2 * r + 1) }
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let s = 0; for (let k = -r; k <= r; k++) s += tmp[clamp(j + k, 0, H - 1) * W + i]!; out[j * W + i] = s / (2 * r + 1) }
    return out
  }
  const near = blur(blur(mask, 1), 1)
  const wide = blur(blur(mask, 4), 4)
  const P = pools(mood)
  const data = new Uint8Array(W * H * 4)
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = STORE.x0 + (i + 0.5) / sx, z = STORE.z0 + (j + 0.5) / sz
    const k = j * W + i
    const l = (1 - 0.42 * near[k]!) * (1 - 0.3 * wide[k]!) * 0.8
    const c = [l, l, l]
    for (const p of P) { const q = 1 - smooth(p.r * 0.2, p.r, Math.hypot(x - p.x, z - p.z)); for (let n = 0; n < 3; n++) c[n]! *= 1 + (p.c[n as 0]! - 1) * q * 1.2 }
    data.set([c[0]! * 255, c[1]! * 255, c[2]! * 255, 255].map((v) => clamp(v, 0, 255)), k * 4)
  }
  const t = new THREE.DataTexture(data, W, H)
  t.magFilter = t.minFilter = THREE.LinearFilter
  t.needsUpdate = true
  return t
}

const rand = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }

export interface MarketOptions { gloss: boolean; hi: boolean; density: number }

export class Market {
  readonly group = new THREE.Group()
  readonly field: ProductField
  readonly doors: [THREE.Mesh, THREE.Mesh]
  readonly beacons: THREE.Mesh[] = []
  private readonly signs: SignAtlas
  private readonly s: Builder
  private readonly z: Builder
  private readonly opt: MarketOptions
  private readonly r = rand(20260)

  constructor(signs: SignAtlas, zellige: THREE.Texture, field: ProductField, mood: Mood, opt: MarketOptions) {
    this.signs = signs
    this.field = field
    this.opt = opt
    const bake = storeBake(mood)
    this.s = new Builder(bake, signs.white)
    this.z = new Builder(bake)

    this.shell(mood)
    this.gondolas()
    this.produce()
    this.bakery()
    this.spices()
    this.dairy()
    this.home()
    this.promos()
    this.checkouts()
    this.teaRoom()
    this.entry()
    this.portals()

    const mat = worldMaterial(signs.texture)
    this.group.add(this.s.build(mat), this.z.build(zelligeMaterial(zellige)))

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(STORE.x1 - STORE.x0, STORE.z1 - STORE.z0).rotateX(-Math.PI / 2),
      floorMaterial(floorLight(mood), new THREE.Vector4(STORE.x0, STORE.z0, STORE.x1 - STORE.x0, STORE.z1 - STORE.z0), HEIGHT, opt.gloss),
    )
    floor.matrixAutoUpdate = false
    // Drawn after the furniture: most of it is hidden, so early depth rejection saves fill rate.
    floor.renderOrder = 5
    this.group.add(floor)

    const sky = new THREE.Mesh(new THREE.PlaneGeometry(14, 8.8).rotateX(Math.PI / 2), glowMaterial(shared.uSky.value, 1))
    sky.position.set(0, HEIGHT - 0.02, 13)
    ;(sky.material as THREE.ShaderMaterial).transparent = false
    this.group.add(sky)

    const glass = glowMaterial(new THREE.Color(0.7, 0.86, 1), 0.2)
    const leaf = new THREE.PlaneGeometry(1.7, 2.9)
    this.doors = [new THREE.Mesh(leaf, glass), new THREE.Mesh(leaf, glass)]
    this.doors[0].position.set(-0.85, 1.45, STORE.z1)
    this.doors[1].position.set(0.85, 1.45, STORE.z1)
    this.group.add(...this.doors)

    const fridge = new THREE.Mesh(new THREE.PlaneGeometry(14.6, 1.7), glowMaterial(new THREE.Color(0.8, 0.93, 1), 0.09, true))
    fridge.position.set(14.7, 1.15, -18.36)
    this.group.add(fridge)

    field.finish(opt.hi)
    this.group.add(field.root)
  }

  setDoor(open: number) {
    this.doors[0].position.x = -0.85 - open * 1.65
    this.doors[1].position.x = 0.85 + open * 1.65
  }

  // ── building shell ────────────────────────────────────────────────
  private shell(mood: Mood) {
    const { s, z } = this
    const { x0, x1, z0, z1 } = STORE
    const H = HEIGHT
    const wall = (a: number[], b: number[]) => {
      const seg = Math.round(Math.hypot(b[0]! - a[0]!, b[1]! - a[1]!) / 3)
      const q = (y0: number, y1: number, c: RGB, nv: number) => s.grid([a[0]!, y0, a[1]!], [b[0]!, y0, b[1]!], [b[0]!, y1, b[1]!], [a[0]!, y1, a[1]!], seg, nv, c)
      const len = Math.hypot(b[0]! - a[0]!, b[1]! - a[1]!)
      z.grid([a[0]!, 0, a[1]!], [b[0]!, 0, b[1]!], [b[0]!, 1.2, b[1]!], [a[0]!, 1.2, a[1]!], seg, 1, C.white, { u0: 0, v0: 0, u1: len / 0.6, v1: 2 })
      q(1.2, 1.28, C.blue, 1)
      q(1.28, 4.5, C.wall, 3)
      q(4.5, 5.15, C.blue, 1)
      q(5.15, H, C.wall, 1)
    }
    wall([x0, z1], [x0, z0]) // west, seen from the east
    wall([x0, z0], [x1, z0])
    wall([x1, z0], [x1, z1])
    wall([x1, z1], [1.9, z1])
    wall([-1.9, z1], [x0, z1])
    s.quad([1.9, 3, z1], [-1.9, 3, z1], [-1.9, H, z1], [1.9, H, z1], C.wall)

    // Ceiling with a glass roof over the entrance plaza
    const ce = (a: number, b: number, c: number, d: number) => s.grid([a, H, c], [b, H, c], [b, H, d], [a, H, d], Math.ceil((b - a) / 6), Math.ceil((d - c) / 6), C.ceil)
    ce(x0, x1, z0, 8.6); ce(x0, -7, 8.6, 17.4); ce(7, x1, 8.6, 17.4); ce(x0, x1, 17.4, z1)
    const frame = mood.day > 0.3 ? C.white : C.steel
    for (let i = -7; i <= 7; i += 2.8) s.box(i, H - 0.18, 13, 0.1, 0.18, 8.8, frame, { skip: 't' })
    for (let j = 8.6; j <= 17.5; j += 2.93) s.box(0, H - 0.18, j, 14, 0.18, 0.1, frame, { skip: 't' })

    // Light strips every five metres
    for (let x = -25.5; x <= 25; x += 5) {
      const seg = (a: number, b: number) => { s.box(x, H - 0.16, (a + b) / 2, 0.26, 0.1, b - a, C.white, { skip: 't', glow: 1 }); s.box(x, H - 0.07, (a + b) / 2, 0.42, 0.07, b - a, C.steel, { skip: 't' }) }
      if (Math.abs(x) < 7) seg(z0 + 1, 8) ; else seg(z0 + 1, z1 - 1)
    }
    // Trusses and one long air duct, because every hypermarket has them
    for (let k = -17; k < 8; k += 6) s.box(0, H - 0.42, k, x1 - x0, 0.09, 0.09, C.grey, { skip: 'lr' })
    s.tube([[x0, 5.45, 7.6], [x1, 5.45, 7.6]], 0.26, 10, C.steel)

    // Aisle signs, both faces
    AISLES.forEach((a, i) => {
      for (const zz of [GONDOLA.z1 + 0.9, GONDOLA.z0 - 0.9]) {
        const uv = this.signs.aisle[i]!
        s.quad([a.x - 1.3, 3.1, zz + 0.03], [a.x + 1.3, 3.1, zz + 0.03], [a.x + 1.3, 4.07, zz + 0.03], [a.x - 1.3, 4.07, zz + 0.03], C.white, uv, 0.6)
        s.quad([a.x + 1.3, 3.1, zz - 0.03], [a.x - 1.3, 3.1, zz - 0.03], [a.x - 1.3, 4.07, zz - 0.03], [a.x + 1.3, 4.07, zz - 0.03], C.white, uv, 0.6)
        s.box(a.x, 4.07, zz, 2.6, 0.04, 0.06, C.yellow, { skip: 'd' })
        for (const q of [-1.1, 1.1]) s.box(a.x + q, 4.1, zz, 0.015, H - 4.1, 0.015, C.grey, { skip: 'td' })
      }
    })
    // Department names, large, on the walls they belong to
    this.wallSign('fruits', x0 + 0.04, 1.3, Math.PI / 2, 8)
    this.wallSign('boulangerie', -18.5, z0 + 0.04, 0, 7)
    this.wallSign('epices', -4.6, z0 + 0.04, 0, 7)
    this.wallSign('cremerie', 14.7, z0 + 0.04, 0, 7)
    // Brand band above the entrance, seen on the way out
    s.quad([4, 3.4, z1 - 0.04], [-4, 3.4, z1 - 0.04], [-4, 4.96, z1 - 0.04], [4, 4.96, z1 - 0.04], C.white, this.signs.facade, 0.5)
    s.quad([-2.3, 3.0, z1 - 0.05], [-3.9, 3.0, z1 - 0.05], [-3.9, 3.35, z1 - 0.05], [-2.3, 3.35, z1 - 0.05], C.white, this.signs.exit, 1)
    // Hanging promotions along the cross aisle
    ;[-13, -8, 7.4, 17].forEach((x, i) => {
      const uv = this.signs.promo[i]!
      s.quad([x - 0.7, 2.9, 9.2], [x + 0.7, 2.9, 9.2], [x + 0.7, 4.65, 9.2], [x - 0.7, 4.65, 9.2], C.white, uv, 0.5)
      s.quad([x + 0.7, 2.9, 9.18], [x - 0.7, 2.9, 9.18], [x - 0.7, 4.65, 9.18], [x + 0.7, 4.65, 9.18], C.white, uv, 0.5)
      s.box(x, 4.65, 9.19, 0.015, H - 4.65, 0.015, C.grey, { skip: 'td' })
    })
  }

  private wallSign(d: DeptId, x: number, z: number, yaw: number, w: number) {
    const h = w / 4
    this.s.at(x, 3.0, z, yaw, () => {
      this.s.quad([-w / 2, 0, 0.05], [w / 2, 0, 0.05], [w / 2, h, 0.05], [-w / 2, h, 0.05], C.white, this.signs.dept.get(d)!, 0.7)
      this.s.box(0, -0.06, 0.03, w, 0.06, 0.1, C.yellow)
    })
  }

  private tagAt(p: Product, x: number, y: number, z: number, yaw: number, w = 0.15, lean = -0.12) {
    this.s.at(x, y, z, yaw, () => this.s.quad([-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, w / 2, 0], [-w / 2, w / 2, 0], C.white, this.signs.tag.get(p.id)!, 0.8), lean)
  }

  // ── shelving ──────────────────────────────────────────────────────
  /** Stocks one run of shelf. local x runs along the shelf, local z points at the customer. */
  private stock(c: Chunk, list: Product[], ox: number, oz: number, yaw: number, from: number, to: number, y: number, depth: number, light: number, clearance: number, shift: number, blockW: number) {
    const { r, field } = this
    const cs = Math.cos(yaw), sn = Math.sin(yaw)
    const world = (lx: number, lz: number) => [ox + cs * lx + sn * lz, oz - sn * lx + cs * lz] as const
    const n = Math.max(1, Math.round((to - from) / blockW))
    const bw = (to - from) / n
    for (let b = 0; b < n; b++) {
      const p = list[(b + shift) % list.length]!
      const [w, h, d] = displayDims(p)
      const gap = (['box', 'bag', 'pack', 'gable'].includes(p.shape) ? 0.012 : 0.018) + (1 - this.opt.density) * w * 0.5
      const count = Math.max(1, Math.floor((bw - 0.06) / (w + gap)))
      const pitch = (bw - 0.06) / count
      const stack = ['box', 'can', 'tub', 'pack'].includes(p.shape) ? Math.min(3, Math.floor((clearance - 0.03) / h)) : ['bowl', 'jar'].includes(p.shape) && h * 2 < clearance ? 2 : 1
      for (let i = 0; i < count; i++) {
        const lx = from + b * bw + 0.03 + pitch * (i + 0.5)
        const levels = Math.max(1, stack - (r() < 0.14 ? 1 : 0))
        if (r() < 0.02) continue
        for (let k = 0; k < levels; k++) {
          const lz = depth - 0.035 - d / 2 - r() * 0.02
          const [x, z] = world(lx + (r() - 0.5) * 0.006, lz)
          field.add(c, p, p.shape as GeoKey, x, y + k * h, z, yaw + (r() - 0.5) * (p.shape === 'box' ? 0.03 : 0.16), [w, h, d], light)
        }
      }
      for (let t = 0; t < Math.max(1, Math.round(bw / 1.2)); t++) {
        const [x, z] = world(from + b * bw + 0.14 + t * 1.15, depth + 0.016)
        this.tagAt(p, x, y - 0.09, z, yaw, 0.176, 0)
      }
    }
  }

  private gondolas() {
    const { s, field } = this
    const { z0, z1, half, height } = GONDOLA
    const len = z1 - z0
    const mid = (z0 + z1) / 2
    for (const g of GONDOLAS) {
      s.box(g.x, 0, mid, half * 2, 0.13, len, C.deep, { skip: 'd' })
      s.box(g.x, 0.13, mid, 0.07, height - 0.13, len, C.steel, { skip: 'd' })
      s.box(g.x, height, mid, 0.5, 0.05, len, C.blue, { skip: 'd' })
      for (const sign of [1, -1] as const) {
        const dept = sign > 0 ? g.east : g.west
        const list = productsOf(dept)
        const yaw = (sign * Math.PI) / 2
        SHELF_Y.forEach((y) => {
          s.box(g.x + sign * 0.28, y - 0.03, mid, 0.49, 0.028, len, C.white, { skip: sign > 0 ? 'l' : 'r' })
          s.box(g.x + sign * (half + 0.004), y - 0.092, mid, 0.012, 0.088, len, C.white, { skip: sign > 0 ? 'ltd' : 'rtd' })
        })
        for (const part of [0, 1]) {
          const c = field.chunk({ axis: 'x', at: g.x, sign })
          const a = -len / 2 + (part * len) / 2
          SHELF_Y.forEach((y, k) => this.stock(c, list, g.x, mid, yaw, a + 0.04, a + len / 2 - 0.04, y, half, 0.9 + k * 0.045, 0.42, k * 2 + part * 3 + (sign > 0 ? 1 : 0), 2.3))
        }
      }
      // End caps carry the department colours and a promotion
      for (const end of [1, -1]) {
        const ez = end > 0 ? z1 : z0
        s.box(g.x, 0, ez + end * 0.03, half * 2, height + 0.05, 0.06, C.white, { skip: 'd' })
        s.at(g.x, 0, ez + end * 0.065, end > 0 ? 0 : Math.PI, () => {
          const uv = this.signs.promo[(Math.abs(g.x) + (end > 0 ? 0 : 1)) % 4]!
          s.quad([-0.42, 0.62, 0], [0.42, 0.62, 0], [0.42, 1.67, 0], [-0.42, 1.67, 0], C.white, uv, 0.35)
          const l = this.signs.dept.get(end > 0 ? g.west : g.east)!, rr = this.signs.dept.get(end > 0 ? g.east : g.west)!
          s.quad([-0.5, 1.78, 0], [-0.01, 1.78, 0], [-0.01, 1.9, 0], [-0.5, 1.9, 0], C.white, l, 0.5)
          s.quad([0.01, 1.78, 0], [0.5, 1.78, 0], [0.5, 1.9, 0], [0.01, 1.9, 0], C.white, rr, 0.5)
          s.box(0, 0.13, 0.02, 0.9, 0.36, 0.05, C.blue, { skip: 'b' })
        })
      }
    }
  }

  // ── fresh produce ─────────────────────────────────────────────────
  private crate(c: Chunk, p: Product, x: number, z: number, yaw: number, w: number, d: number) {
    const { s, r, field } = this
    const tilt = 0.36
    const y0 = 0.72
    s.at(x, y0, z, yaw, () => {
      s.box(0, -0.02, 0, w, 0.05, d, rgb(p.col[0]).map((v) => v * 0.55) as unknown as RGB, { skip: 'd' })
      s.box(-w / 2, 0, 0, 0.035, 0.17, d, C.wood); s.box(w / 2, 0, 0, 0.035, 0.17, d, C.wood)
      s.box(0, 0, d / 2, w, 0.15, 0.035, C.wood); s.box(0, 0, -d / 2, w, 0.2, 0.035, C.wood)
    }, tilt)
    const [pw, ph, pd] = p.dims
    const key: GeoKey = p.shape === 'heap' ? 'ball' : p.shape
    const bunch = p.shape === 'bunch', long = p.shape === 'long'
    const sx = Math.max(pw * (bunch ? 0.98 : 1.02), 0.05), sz = Math.max((long ? pd : pd) * (bunch ? 0.8 : 1.0), 0.05)
    const nx = Math.floor((w - 0.08) / sx), nz = Math.floor((d - 0.08) / sz)
    const skip = 1 - this.opt.density
    const cy = Math.cos(yaw), sy = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt)
    const layers = pw > 0.2 || bunch ? 1 : 2
    for (let k = 0; k < layers; k++) {
      for (let i = 0; i < nx - k; i++) for (let j = 0; j < nz - k; j++) {
        if (k === 0 && layers > 1 && i > 0 && j > 0 && i < nx - 1 && j < nz - 1 && r() < 0.5) continue // hidden under the top layer
        if (r() < (k ? 0.12 + skip : 0.03)) continue
        const lx = (i - (nx - 1 - k) / 2) * sx + (r() - 0.5) * sx * 0.25
        const lz = (j - (nz - 1 - k) / 2) * sz + (r() - 0.5) * sz * 0.22
        const ly = 0.035 + k * ph * 0.72 + r() * ph * 0.1
        // same rotation order as Builder.at: pitch, then yaw
        const ty = ly * ct - lz * st, tz = ly * st + lz * ct
        field.add(c, p, key, x + cy * lx + sy * tz, y0 + ty, z - sy * lx + cy * tz, yaw + (long ? (r() - 0.5) * 0.4 : r() * 6.28 * (key === 'round' || key === 'ball' || bunch ? 1 : 0)), [pw * (0.94 + r() * 0.12), ph * (0.94 + r() * 0.1), pd], k ? 1.06 : 0.86)
      }
    }
    // Price board on a stake
    s.at(x, y0, z, yaw, () => {
      s.box(0, 0.05, -d / 2 + 0.02, 0.02, 0.62, 0.02, C.steel)
      s.quad([-0.24, 0.5, -d / 2 + 0.05], [0.24, 0.5, -d / 2 + 0.05], [0.24, 0.74, -d / 2 + 0.05], [-0.24, 0.74, -d / 2 + 0.05], C.white, this.signs.tag.get(p.id)!, 0.8)
    })
  }

  private produce() {
    const { s, field } = this
    const list = productsOf('fruits')
    // Wall bench under a striped awning
    const wall = field.chunk({ axis: 'x', at: -26, sign: 1 })
    for (let i = 0; i < 8; i++) {
      const z = -5.6 + i * 1.95
      s.box(-25.2, 0, z, 1.5, 0.62, 1.9, i % 2 ? C.green : C.white, { skip: 'dl' })
      this.crate(wall, list[i]!, -25.05, z, Math.PI / 2, 1.78, 1.05)
    }
    for (let i = 0; i < 16; i++) {
      const z = -6.5 + i * 0.975
      s.quad([-24.0, 2.5, z + 0.975], [-24.0, 2.5, z], [-25.95, 2.95, z], [-25.95, 2.95, z + 0.975], i % 2 ? C.white : C.blue, undefined, 0.25)
      s.quad([-24.0, 2.28, z + 0.975], [-24.0, 2.28, z], [-24.0, 2.5, z], [-24.0, 2.5, z + 0.975], i % 2 ? C.white : C.blue, undefined, 0.25)
      s.quad([-24.0, 2.5, z], [-24.0, 2.5, z + 0.975], [-25.95, 2.95, z + 0.975], [-25.95, 2.95, z], i % 2 ? C.white : C.blue)
    }
    for (const z of [-6.5, 1.3, 9.1]) s.box(-24.05, 0, z, 0.06, 2.5, 0.06, C.steel, { skip: 'td' })
    // Two islands, four crates each; the last two repeat citrus and herbs
    const rest = [...list.slice(8), list[11]!, list[0]!]
    PRODUCE_ISLANDS.forEach((isl, k) => {
      const c = field.chunk()
      s.box(isl.x, 0, isl.z, 4.0, 0.62, 2.1, C.white, { skip: 'd' })
      s.box(isl.x, 0.08, isl.z, 4.04, 0.16, 2.14, C.green, { skip: 'dt' })
      s.box(isl.x, 0.6, isl.z, 4.0, 0.55, 0.05, C.wood)
      ;[0, 1, 2, 3].forEach((q) => {
        const p = rest[(k * 4 + q) % rest.length]!
        this.crate(c, p, isl.x + (q % 2 ? 0.98 : -0.98), isl.z + (q < 2 ? 0.52 : -0.52), q < 2 ? 0 : Math.PI, 1.9, 0.98)
      })
    })
    // Scale
    s.box(-15.2, 0, 8.6, 0.6, 0.95, 0.5, C.white, { skip: 'd' }); s.box(-15.2, 0.95, 8.6, 0.42, 0.05, 0.36, C.steel); s.box(-15.2, 1.0, 8.4, 0.05, 0.4, 0.05, C.grey)
    s.at(-15.2, 1.32, 8.43, 0, () => s.quad([-0.16, 0, 0.03], [0.16, 0, 0.03], [0.16, 0.21, 0.03], [-0.16, 0.21, 0.03], C.white, this.signs.screen, 1), -0.2)
  }

  // ── bakery ────────────────────────────────────────────────────────
  private bakery() {
    const { s, z, r, field } = this
    const list = productsOf('boulangerie')
    const c = field.chunk({ axis: 'z', at: -19, sign: 1 })
    const x0 = -24.8, x1 = -12.2
    s.box((x0 + x1) / 2, 0, -17.3, x1 - x0, 0.86, 1.2, C.woodD, { skip: 'd' })
    z.quad([x0, 0.12, -16.69], [x1, 0.12, -16.69], [x1, 0.8, -16.69], [x0, 0.8, -16.69], C.white, { u0: 0, v0: 0, u1: (x1 - x0) / 0.68, v1: 1 })
    s.box((x0 + x1) / 2, 0.86, -17.3, x1 - x0 + 0.1, 0.05, 1.3, C.cream)
    const w = (x1 - x0) / list.length
    list.forEach((p, i) => {
      const cx = x0 + w * (i + 0.5)
      const tw = w - 0.14
      s.at(cx, 0.98, -17.2, 0, () => { s.box(0, -0.03, 0, tw, 0.03, 0.96, C.wood); s.box(0, 0, 0.48, tw, 0.05, 0.02, C.woodD) }, 0.2)
      const [pw, ph, pd] = p.dims
      const small = pw < 0.12
      const nx = Math.floor(tw / (pw * 1.06)), nz = Math.floor(0.92 / (Math.max(pd, pw * 0.7) * 1.08))
      const piles = p.shape === 'flower' ? 2 : small ? 3 : p.shape === 'disc' && ph > 0.04 ? 3 : 6
      for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) for (let k = 0; k < piles; k++) {
        if (k > 0 && r() < 0.12 * k + (1 - this.opt.density) * 0.4) break
        const lz = (b - (nz - 1) / 2) * Math.max(pd, pw * 0.7) * 1.08
        field.add(c, p, p.shape as GeoKey, cx + (a - (nx - 1) / 2) * pw * 1.06 + (r() - 0.5) * 0.012, 0.99 - lz * 0.2 + k * ph * 0.93, -17.2 + lz, r() * (p.shape === 'slab' ? 0.3 : 6.28), [pw, ph, pd], 0.92 + k * 0.03)
      }
      this.tagAt(p, cx, 0.9, -16.63, 0, 0.24)
    })
    // Oven: brick arch with embers
    z.quad([-21, 1.2, -19.9], [-16, 1.2, -19.9], [-16, 3.0, -19.9], [-21, 3.0, -19.9], C.white, { u0: 0, v0: 0, u1: 8, v1: 3 })
    s.box(-18.5, 0, -19.5, 3, 2.7, 0.9, C.brick, { skip: 'db' })
    const N = 10
    for (let i = 0; i < N; i++) {
      const a = Math.PI * (i / N), b = Math.PI * ((i + 1) / N)
      const pt = (t: number, q: number) => [-18.5 + Math.cos(t) * q, 1.15 + Math.sin(t) * q * 0.9, -19.03]
      const mid = [-18.5, 1.15, -19.03]
      s.quad(mid, pt(a, 0.8), pt(b, 0.8), mid, rgb('#ff8a2a'), undefined, 1)
      const o = (t: number, q: number) => [-18.5 + Math.cos(t) * q, 1.15 + Math.sin(t) * q * 0.9, -19.0]
      s.quad(o(a, 0.8), o(a, 1.02), o(b, 1.02), o(b, 0.8), i % 2 ? rgb('#8f4524') : rgb('#a9552e'))
    }
    s.box(-18.5, 0.98, -18.98, 2.2, 0.12, 0.3, C.steel)
    s.box(-18.5, 1.12, -19.02, 0.9, 0.09, 0.02, rgb('#ffd27a'), { glow: 1 })
    // Bread racks
    for (const x of [-23.4, -13.6]) {
      for (let k = 0; k < 4; k++) s.box(x, 0.5 + k * 0.55, -19.5, 1.9, 0.04, 0.7, C.wood)
      s.box(x - 0.95, 0, -19.5, 0.05, 2.5, 0.7, C.woodD); s.box(x + 0.95, 0, -19.5, 0.05, 2.5, 0.7, C.woodD)
      const bread = productById(x < -20 ? 'khobz' : 'khobzorge')!
      for (let k = 0; k < 4; k++) for (let i = 0; i < 7; i++) field.add(c, bread, 'disc', x - 0.78 + i * 0.26, 0.55 + k * 0.55 + 0.11, -19.36, 0, [0.24, 0.05, 0.24], 0.95, false)
    }
  }

  // ── spices and olives ─────────────────────────────────────────────
  private spices() {
    const { s, z, r, field } = this
    const list = productsOf('epices')
    const c = field.chunk({ axis: 'z', at: -18.4, sign: 1 })
    s.box(-4.4, 0, -17.5, 11.8, 0.34, 2.1, C.wood, { skip: 'd' })
    s.box(-4.4, 0.34, -18.1, 11.8, 0.3, 0.9, C.wood, { skip: 'd' })
    z.quad([-10.3, 0.04, -16.44], [1.5, 0.04, -16.44], [1.5, 0.32, -16.44], [-10.3, 0.32, -16.44], C.white, { u0: 0, v0: 0, u1: 42, v1: 1 })
    list.forEach((p, i) => {
      const powder = i < 5
      const x = powder ? -9.45 + i * 1.32 : -2.55 + (i - 5) * 1.4
      const col = rgb(p.col[0])
      if (powder) {
        for (const [dx, zz, y, k] of [[0, -16.95, 0.34, 1], [0.5, -18.05, 0.64, 0.86]] as const) {
          // Rolled jute sack with a sculpted cone
          s.lathe(x + dx, y, zz, [[0.4 * k, 0], [0.47 * k, 0.2], [0.44 * k, 0.46], [0.5 * k, 0.5], [0.46 * k, 0.54]], 14, C.jute)
          s.lathe(x + dx, y + 0.5, zz, [[0.45 * k, 0, col], [0.36 * k, 0.1, col.map((v) => v * 1.06) as unknown as RGB], [0.2 * k, 0.33, col], [0.07 * k, 0.56, col.map((v) => v * 1.1) as unknown as RGB], [0, 0.62]], 18, col)
        }
        field.addVolume(c, p, x, 0.95, -17, 0.46, 0.52, 0.5)
      } else {
        for (const [zz, y, k] of [[-16.95, 0.34, 1], [-18.05, 0.64, 0.92]] as const) {
          s.lathe(x, y, zz, [[0.3 * k, 0], [0.5 * k, 0.24], [0.6 * k, 0.4], [0.6 * k, 0.44], [0.55 * k, 0.42]], 18, C.blue)
          s.lathe(x, y + 0.36, zz, [[0.56 * k, 0, col], [0.4 * k, 0.1, col], [0, 0.17]], 14, col.map((v) => v * 0.7) as unknown as RGB)
          for (let q = 0; q < 95 * this.opt.density; q++) {
            const a = q * 2.399, rr = Math.sqrt(q / 95) * 0.52 * k
            field.add(c, p, 'ball', x + Math.cos(a) * rr, y + 0.37 + 0.16 * (1 - rr / (0.56 * k)) + r() * 0.01, zz + Math.sin(a) * rr, r() * 6, p.dims.map((v) => v * 1.75), 0.9 + r() * 0.15)
          }
        }
      }
      s.at(x, 0.36, -16.4, 0, () => s.quad([-0.17, 0, 0.0], [0.17, 0, 0.0], [0.17, 0.17, 0], [-0.17, 0.17, 0], C.white, this.signs.tag.get(p.id)!, 0.8), -0.25)
    })
    // Brass scale
    s.cyl(1.0, 0.34, -16.8, 0.14, 0.04, 10, C.yellow); s.cyl(1.0, 0.38, -16.8, 0.02, 0.5, 6, C.yellow)
    s.box(1.0, 0.86, -16.8, 0.6, 0.02, 0.02, C.yellow); for (const q of [-0.28, 0.28]) s.lathe(1.0 + q, 0.62, -16.8, [[0.02, 0], [0.11, 0.05]], 10, C.yellow)
  }

  // ── dairy ─────────────────────────────────────────────────────────
  private dairy() {
    const { s, field } = this
    const list = productsOf('cremerie')
    const x0 = 7.2, x1 = 22.2, cx = (x0 + x1) / 2
    s.box(cx, 0, -19.1, x1 - x0, 0.3, 1.5, C.deep, { skip: 'db' })
    s.box(cx, 2.1, -19.2, x1 - x0, 0.34, 1.4, C.blue, { skip: 'b' })
    s.quad([x0, 0.3, -19.7], [x1, 0.3, -19.7], [x1, 2.1, -19.7], [x0, 2.1, -19.7], rgb('#eaf5ff'), undefined, 0.6)
    s.box(cx, 2.06, -18.7, x1 - x0 - 0.2, 0.04, 0.12, C.white, { glow: 1 })
    for (const x of [x0, x1]) s.box(x, 0, -19.1, 0.08, 2.44, 1.5, C.white, { skip: 'db' })
    const ys = [0.33, 0.78, 1.22, 1.64]
    ys.forEach((y) => { s.box(cx, y - 0.03, -19.15, x1 - x0, 0.026, 0.95, C.white); s.box(cx, y - 0.09, -18.66, x1 - x0, 0.085, 0.012, C.white, { skip: 'b' }) })
    for (const part of [0, 1]) {
      const c = field.chunk({ axis: 'z', at: -19.6, sign: 1 })
      ys.forEach((y, k) => this.stock(c, list, cx, -19.1, 0, part ? 0.05 : -7.4, part ? 7.4 : -0.05, y, 0.45, 1.02 + k * 0.03, 0.4, k * 3 + part * 2, 1.85))
    }
  }

  // ── homeware tables ───────────────────────────────────────────────
  private home() {
    const { s, field } = this
    const list = ['tagine', 'theiere', 'bolfes', 'verres', 'couscoussier'].map((id) => productById(id)!)
    HOME_TABLES.forEach((t, k) => {
      const c = field.chunk()
      s.box(t.x, 0.7, t.z, 2.5, 0.06, 1.5, C.wood); s.box(t.x, 0, t.z, 1.9, 0.7, 0.9, C.white, { skip: 'dt' })
      s.box(t.x, 0.76, t.z, 1.7, 0.26, 0.6, C.wood, { skip: 'd' })
      const place = (p: Product, n: number, y: number, dz: number, w: number, yaw: number) => {
        for (let i = 0; i < n; i++) field.add(c, p, p.shape as GeoKey, t.x + (i - (n - 1) / 2) * (w / n), y, t.z + dz, yaw, displayDims(p), 1)
      }
      place(list[k ? 1 : 0]!, 4, 1.02, 0, 1.6, 0.3)
      place(list[k ? 0 : 2]!, k ? 6 : 10, 0.76, 0.54, 2.4, 0)
      place(list[k ? 3 : 1]!, k ? 14 : 7, 0.76, -0.54, 2.4, Math.PI)
      this.tagAt(list[k ? 1 : 0]!, t.x, 0.88, t.z + 0.31, 0, 0.24)
      this.tagAt(list[k ? 0 : 2]!, t.x, 0.7, t.z + 0.76, 0, 0.24)
      this.tagAt(list[k ? 3 : 1]!, t.x, 0.7, t.z - 0.76, Math.PI, 0.24)
    })
  }

  private promos() {
    const { s, field } = this
    ;[['couscousmoyen', 'huileolive'], ['eaupack', 'lessive']].forEach((ids, k) => {
      const at = PROMOS[k]!
      const c = field.chunk()
      s.box(at.x, 0, at.z, 1.6, 0.14, 1.6, C.red, { skip: 'd' })
      const p = productById(ids[0]!)!
      const [w, h, d] = p.dims
      // Stepped pyramid, the way every aisle manager loves it
      for (let lv = 0; lv < 4; lv++) {
        const side = 1.45 - lv * 0.32
        const nx = Math.floor(side / w), nz = Math.max(1, Math.floor(side / 2 / d) * 2)
        for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
          if (lv < 3 && i > 0 && i < nx - 1 && j > 1 && j < nz - 2) continue
          field.add(c, p, p.shape as GeoKey, at.x + (i - (nx - 1) / 2) * w * 1.01, 0.14 + lv * h, at.z + (j - (nz - 1) / 2) * d * 1.02, j < nz / 2 ? Math.PI : 0, p.dims, 0.94 + lv * 0.03)
        }
      }
      for (const yaw of [0, Math.PI]) s.at(at.x, 0, at.z, yaw, () => {
        s.quad([-0.35, 0.02, 0.83], [0.35, 0.02, 0.83], [0.35, 0.37, 0.86], [-0.35, 0.37, 0.86], C.white, this.signs.tag.get(p.id)!, 0.8)
      })
    })
  }

  // ── checkouts ─────────────────────────────────────────────────────
  private checkouts() {
    const { s } = this
    const { z0, z1 } = LANE_Z
    LANES.forEach((x, i) => {
      const L = z1 - z0
      const mid = (z0 + z1) / 2
      s.box(x, 0, mid, 0.95, 0.78, L, C.white, { skip: 'd' })
      s.box(x, 0.1, mid, 0.97, 0.12, L + 0.02, C.blue, { skip: 'dt' })
      s.box(x + 0.1, 0.78, mid - 0.5, 0.6, 0.05, L - 1.4, C.black, { skip: 'd' }) // belt
      s.box(x + 0.1, 0.78, mid + 0.5 + 0.02, 0.6, 0.055, 0.42, C.steel, { skip: 'd' }) // scanner
      s.box(x + 0.1, 0.835, mid + 0.52, 0.26, 0.004, 0.26, rgb('#7a1418'), { skip: 'd', glow: 0.6 })
      s.box(x + 0.1, 0.78, mid + 1.4, 0.7, 0.03, 0.9, C.steel, { skip: 'd' })
      s.box(x - 0.36, 0.78, mid + 0.35, 0.08, 0.5, 0.08, C.grey, { skip: 'd' })
      s.at(x - 0.36, 1.26, mid + 0.35, Math.PI / 2 + 0.5, () => { s.box(0, 0, 0, 0.36, 0.26, 0.05, C.black); s.quad([-0.16, 0.02, 0.03], [0.16, 0.02, 0.03], [0.16, 0.24, 0.03], [-0.16, 0.24, 0.03], C.white, this.signs.screen, 1) })
      // Lane light
      s.box(x - 0.4, 0.78, z0 + 0.15, 0.05, 1.9, 0.05, C.steel, { skip: 'd' })
      for (const yaw of [0, Math.PI]) s.at(x - 0.4, 2.35, z0 + 0.15, yaw, () => s.quad([-0.24, 0, 0.04], [0.24, 0, 0.04], [0.24, 0.6, 0.04], [-0.24, 0.6, 0.04], C.white, this.signs.lane[i]!, 0.8))
      s.box(x - 0.4, 2.96, z0 + 0.15, 0.3, 0.1, 0.12, rgb('#37d27c'), { glow: 1 })
    })
  }

  // ── tea room ──────────────────────────────────────────────────────
  private teaRoom() {
    const { s, z } = this
    // Zellige counter against the wall
    s.box(-23.3, 0, 18.8, 5.2, 0.98, 1.9, C.green, { skip: 'dlb' })
    z.quad([-20.69, 0.1, 19.75], [-20.69, 0.1, 17.85], [-20.69, 0.88, 17.85], [-20.69, 0.88, 19.75], C.white, { u0: 0, v0: 0, u1: 2.5, v1: 1 })
    z.quad([-20.7, 0.1, 17.84], [-25.9, 0.1, 17.84], [-25.9, 0.88, 17.84], [-20.7, 0.88, 17.84], C.white, { u0: 0, v0: 0, u1: 7, v1: 1 })
    s.box(-23.3, 0.98, 18.8, 5.3, 0.05, 2, C.cream)
    s.quad([-19.6, 3.0, 19.95], [-25.2, 3.0, 19.95], [-25.2, 4.6, 19.95], [-19.6, 4.6, 19.95], C.white, this.signs.cafe, 0.7)
    const table = (x: number, zz: number, r: number, h: number) => {
      s.cyl(x, 0, zz, 0.26, 0.04, 12, C.woodD); s.cyl(x, 0.04, zz, 0.05, h - 0.08, 8, C.woodD); s.cyl(x, h - 0.04, zz, r, 0.04, 20, C.wood)
      for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.5; const px = x + Math.cos(a) * (r + 0.42), pz = zz + Math.sin(a) * (r + 0.42); s.cyl(px, 0, pz, 0.21, 0.4, 12, i % 2 ? C.red : C.blue); s.cyl(px, 0.4, pz, 0.23, 0.07, 12, C.cream) }
    }
    table(-23, 14.4, 0.46, 0.62); table(-16.2, 18.2, 0.46, 0.62)
    table(TEA.x, TEA.z, 0.55, 0.72)
    s.lathe(TEA.x, 0.72, TEA.z, [[0.34, 0], [0.38, 0.03], [0.36, 0.03], [0.34, 0.012], [0, 0.012]], 20, rgb('#d9dfe4'))
    // Low planter keeps the room apart from the entrance
    s.box(-12.05, 0, 16.2, 0.34, 0.6, 7.6, C.wood, { skip: 'd' })
    const r = rand(5)
    for (let i = 0; i < 70; i++) { const zz = 12.6 + r() * 7.2; const h = 0.25 + r() * 0.4; const a = r() * 6.28; const g = rgb(r() < 0.5 ? '#3b8a3f' : '#2a6d35'); s.quad([-12.05, 0.55, zz], [-12.05 + Math.cos(a) * 0.12, 0.55 + h * 0.6, zz + Math.sin(a) * 0.1 - 0.05], [-12.05 + Math.cos(a) * 0.2, 0.55 + h, zz + Math.sin(a) * 0.2], [-12.05 + Math.cos(a) * 0.12, 0.55 + h * 0.6, zz + Math.sin(a) * 0.1 + 0.05], g); s.quad([-12.05, 0.55, zz], [-12.05 + Math.cos(a) * 0.12, 0.55 + h * 0.6, zz + Math.sin(a) * 0.1 + 0.05], [-12.05 + Math.cos(a) * 0.2, 0.55 + h, zz + Math.sin(a) * 0.2], [-12.05 + Math.cos(a) * 0.12, 0.55 + h * 0.6, zz + Math.sin(a) * 0.1 - 0.05], g) }
  }

  private entry() {
    const { s, z } = this
    // Star inlaid in the floor
    const star = (cx: number, cz: number, R: number, uv: number) => {
      for (let i = 0; i < 16; i++) {
        const p = (k: number) => { const a = (k * Math.PI) / 8, q = k % 2 ? R * 0.765 : R; return [cx + Math.cos(a) * q, 0.006, cz + Math.sin(a) * q] as const }
        const a = p(i), b = p((i + 1) % 16)
        const v = (q: readonly number[]) => z.vert(q[0]!, q[1]!, q[2]!, 0, 1, 0, C.white, (q[0]! - cx) * uv, (q[2]! - cz) * uv)
        z.tri(v([cx, 0.006, cz]), v(b), v(a))
      }
    }
    star(0, 13.2, 2.3, 0.85)
    s.box(0, 0, 19.2, 3.4, 0.012, 1.3, C.dark, { skip: 'd' })
    // Row of nested carts
    const y = 0.45
    for (let row = 0; row < 2; row++) for (let i = 0; i < 9; i++) {
      const x = CARTS.x0 + 0.45 + i * 0.36, zz = CARTS.z0 + 0.55 + row * 1.05
      s.box(x, y, zz, 0.62, 0.02, 0.5, C.grey); s.box(x - 0.3, y, zz, 0.02, 0.42, 0.5, C.grey); s.box(x, y + 0.2, zz - 0.25, 0.62, 0.02, 0.02, C.grey); s.box(x, y + 0.42, zz - 0.25, 0.64, 0.02, 0.02, C.grey); s.box(x, y + 0.42, zz + 0.25, 0.64, 0.02, 0.02, C.grey); s.box(x, y + 0.2, zz + 0.25, 0.62, 0.02, 0.02, C.grey)
      s.box(x - 0.4, 0.98, zz, 0.05, 0.05, 0.54, C.blue); s.box(x - 0.36, 0.1, zz - 0.2, 0.03, 0.9, 0.03, C.grey); s.box(x - 0.36, 0.1, zz + 0.2, 0.03, 0.9, 0.03, C.grey); s.box(x, 0.12, zz, 0.6, 0.03, 0.4, C.grey)
    }
    // Flour sacks: the cat's favourite spot
    s.at(CAT.x, 0, CAT.z, 0.2, () => { s.box(0, 0, 0, 0.8, 0.2, 0.52, C.cream, { skip: 'd' }); s.box(0.02, 0.2, 0, 0.74, 0.17, 0.48, rgb('#efe3c6'), { skip: 'd' }); s.box(0, 0.06, 0.262, 0.5, 0.09, 0.004, C.blue) })
  }

  // ── doors to the terroirs ─────────────────────────────────────────
  private portals() {
    const { s, z } = this
    for (const p of PORTALS) {
      s.at(p.x, 0, p.z, p.yaw, () => z.at(p.x, 0, p.z, p.yaw, () => {
        const R = 1.0, cy = 1.75, a0 = 0.35
        const N = 18
        const inner: number[][] = [], outer: number[][] = []
        for (let i = 0; i <= N; i++) {
          const t = -a0 + (i / N) * (Math.PI + a0 * 2)
          inner.push([Math.cos(t) * R, cy + Math.sin(t) * R, 0.12])
          outer.push([Math.max(-1.55, Math.min(1.55, Math.cos(t) * 2.4)), Math.max(0, Math.min(3.2, cy + Math.sin(t) * 2.2)), 0.12])
        }
        inner.unshift([0.86, 0, 0.12]); outer.unshift([1.55, 0, 0.12]); inner.push([-0.86, 0, 0.12]); outer.push([-1.55, 0, 0.12])
        for (let i = 0; i < inner.length - 1; i++) {
          const a = inner[i]!, b = outer[i]!, c = outer[i + 1]!, d = inner[i + 1]!
          const uv = (q: number[]) => [q[0]! / 0.62, q[1]! / 0.62] as const
          const v = (q: number[]) => z.vert(q[0]!, q[1]!, q[2]!, 0, 0, 1, C.white, ...uv(q))
          const A = v(a), B = v(b), CC = v(c), D = v(d)
          z.tri(A, B, CC); z.tri(A, CC, D)
          // reveal
          s.quad([a[0]!, a[1]!, 0], [a[0]!, a[1]!, 0.12], [d[0]!, d[1]!, 0.12], [d[0]!, d[1]!, 0], C.cream)
          s.quad([a[0]!, a[1]!, 0.12], [a[0]!, a[1]!, 0], [d[0]!, d[1]!, 0], [d[0]!, d[1]!, 0.12], C.cream)
        }
        s.box(0, 3.2, 0.08, 3.2, 0.08, 0.16, C.yellow); s.box(-1.58, 0, 0.08, 0.06, 3.2, 0.16, C.cream, { skip: 'd' }); s.box(1.58, 0, 0.08, 0.06, 3.2, 0.16, C.cream, { skip: 'd' })
        const uv: UvRect = this.signs.portal.get(p.id)!
        s.quad([-0.75, 3.34, 0.12], [0.75, 3.34, 0.12], [0.75, 4.28, 0.12], [-0.75, 4.28, 0.12], C.white, uv, 0.8)
      }))
    }
  }
}
