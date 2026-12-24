import * as THREE from 'three'
import type { Product, Shape } from '../data/products.ts'

/** Surface roles resolved per instance in the shader. */
const BODY = 0
const LABEL = 1
const ACCENT = 2
const METAL = 3

export type GeoKey = Shape | 'ball' | 'chrome'
type V3 = [number, number, number]

/** Unit geometry: width and depth 1 centred, height 1 from the ground. */
class Unit {
  pos: number[] = []
  nor: number[] = []
  uv: number[] = []
  part: number[] = []
  idx: number[] = []

  v(p: V3, n: V3, u: number, v: number, part: number, ao = 1): number {
    this.pos.push(...p); this.nor.push(...n); this.uv.push(u, v); this.part.push(part, ao)
    return this.pos.length / 3 - 1
  }
  quad(a: V3, b: V3, c: V3, d: V3, part: number, uv: [number, number, number, number] = [0, 0, 1, 1], ao = 1) {
    const e1 = b.map((x, i) => x - a[i]!) as V3, e2 = d.map((x, i) => x - a[i]!) as V3
    const n: V3 = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]
    const l = Math.hypot(...n) || 1
    const N = n.map((x) => x / l) as V3
    const i = this.v(a, N, uv[0], uv[1], part, ao * 0.9)
    this.v(b, N, uv[2], uv[1], part, ao * 0.9); this.v(c, N, uv[2], uv[3], part, ao); this.v(d, N, uv[0], uv[3], part, ao)
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, side = BODY, front = LABEL, top = BODY) {
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], front)
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], front)
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], side, undefined, 0.88)
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], side, undefined, 0.88)
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], top)
  }
  /** Bands of revolution. The label wraps the front; its edge columns stretch round the back. */
  lathe(bands: [r0: number, y0: number, r1: number, y1: number, part: number, ao?: number][], seg: number, cx = 0, cz = 0) {
    for (const [r0, y0, r1, y1, part, ao = 1] of bands) {
      const l = Math.hypot(r1 - r0, y1 - y0) || 1
      const nr = (y1 - y0) / l, ny = (r0 - r1) / l
      const base = this.pos.length / 3
      for (let k = 0; k <= seg; k++) {
        // start at the back so the seam is hidden
        const a = Math.PI + (k / seg) * Math.PI * 2
        const s = Math.sin(a), c = Math.cos(a)
        const u = Math.min(1, Math.max(0, (k / seg - 0.5) / 0.44 + 0.5))
        this.v([cx + s * r0, y0, cz + c * r0], [s * nr, ny, c * nr], u, 0, part, ao * 0.92)
        this.v([cx + s * r1, y1, cz + c * r1], [s * nr, ny, c * nr], u, 1, part, ao)
      }
      for (let k = 0; k < seg; k++) {
        const p = base + k * 2
        if (r0 > 1e-4) this.idx.push(p, p + 2, p + 1)
        if (r1 > 1e-4) this.idx.push(p + 1, p + 2, p + 3)
      }
    }
  }
  ball(cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, part: number, seg: number, rings: number, topPart = part, flat = 0) {
    const base = this.pos.length / 3
    for (let j = 0; j <= rings; j++) {
      const t = (j / rings) * Math.PI
      const ny = -Math.cos(t)
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * Math.PI * 2
        const nx = Math.sin(t) * Math.sin(a), nz = Math.sin(t) * Math.cos(a)
        const y = ny < 0 ? ny * (1 - flat) : ny
        this.v([cx + nx * rx, cy + y * ry, cz + nz * rz], [nx, ny, nz], 0, 0, j === rings ? topPart : part, 0.8 + 0.2 * (j / rings))
      }
    }
    for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
      const a = base + j * (seg + 1) + i, b = a + seg + 1
      if (j > 0) this.idx.push(a, a + 1, b)
      if (j < rings - 1) this.idx.push(a + 1, b + 1, b)
    }
  }
  tube(path: V3[], r: (t: number) => number, seg: number, part: number) {
    const P = path.map((p) => new THREE.Vector3(...p))
    const dir = new THREE.Vector3(), up = new THREE.Vector3(), side = new THREE.Vector3()
    const base = this.pos.length / 3
    P.forEach((p, i) => {
      dir.subVectors(P[Math.min(i + 1, P.length - 1)]!, P[Math.max(i - 1, 0)]!).normalize()
      up.set(0, 1, 0)
      if (Math.abs(dir.y) > 0.95) up.set(1, 0, 0)
      side.crossVectors(dir, up).normalize(); up.crossVectors(side, dir)
      const rr = r(i / (P.length - 1))
      for (let k = 0; k <= seg; k++) {
        const a = (k / seg) * Math.PI * 2
        const n: V3 = [side.x * Math.cos(a) + up.x * Math.sin(a), side.y * Math.cos(a) + up.y * Math.sin(a), side.z * Math.cos(a) + up.z * Math.sin(a)]
        this.v([p.x + n[0] * rr, p.y + n[1] * rr, p.z + n[2] * rr], n, 0, 0, part)
      }
    })
    for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < seg; k++) {
      const a = base + i * (seg + 1) + k, b = a + seg + 1
      this.idx.push(a, b, a + 1, a + 1, b, b + 1)
    }
  }
  done(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.nor.map((x) => Math.round(x * 127))), 3, true))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    g.setAttribute('aPart', new THREE.Float32BufferAttribute(this.part, 2))
    g.setIndex(this.idx)
    return g
  }
}

const rand = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }

/** lod 0 is for the hand and nearby shelves, 1 for the rest. */
export function makeShape(key: GeoKey, lod: 0 | 1): THREE.BufferGeometry {
  const u = new Unit()
  const S = lod ? 6 : 12
  switch (key) {
    case 'box': u.box(-0.5, 0, -0.5, 0.5, 1, 0.5); break
    case 'gable': {
      u.box(-0.5, 0, -0.5, 0.5, 0.84, 0.5)
      u.quad([-0.5, 0.84, 0.5], [0.5, 0.84, 0.5], [0.42, 0.95, 0.04], [-0.42, 0.95, 0.04], BODY)
      u.quad([0.5, 0.84, -0.5], [-0.5, 0.84, -0.5], [-0.42, 0.95, -0.04], [0.42, 0.95, -0.04], BODY)
      if (!lod) { u.quad([0.5, 0.84, 0.5], [0.5, 0.84, -0.5], [0.42, 0.95, -0.04], [0.42, 0.95, 0.04], BODY, undefined, 0.8); u.quad([-0.5, 0.84, -0.5], [-0.5, 0.84, 0.5], [-0.42, 0.95, 0.04], [-0.42, 0.95, -0.04], BODY, undefined, 0.8) }
      u.box(-0.42, 0.95, -0.04, 0.42, 1, 0.04, ACCENT, ACCENT, ACCENT)
      break
    }
    case 'bottle':
      u.lathe([[0.44, 0, 0.5, 0.03, BODY], [0.5, 0.03, 0.5, 0.14, BODY], [0.5, 0.14, 0.5, 0.64, LABEL], [0.5, 0.64, 0.46, 0.74, BODY], [0.46, 0.74, 0.19, 0.88, BODY], [0.19, 0.88, 0.18, 0.93, BODY], [0.22, 0.92, 0.22, 1, ACCENT], [0.22, 1, 0, 1, ACCENT]].filter((_, i) => !lod || i > 0) as never, S)
      break
    case 'jar':
      u.lathe([[0.45, 0, 0.5, 0.06, BODY], [0.5, 0.06, 0.5, 0.12, BODY], [0.5, 0.12, 0.5, 0.74, LABEL], [0.5, 0.74, 0.42, 0.83, BODY], [0.46, 0.83, 0.46, 1, ACCENT], [0.46, 1, 0, 1, ACCENT]].filter((_, i) => !lod || i > 0) as never, S)
      break
    case 'can':
      u.lathe([[0.5, 0, 0.5, 0.03, METAL], [0.5, 0.03, 0.5, 0.97, LABEL], [0.5, 0.97, 0.5, 1, METAL], [0.5, 1, 0.45, 0.985, METAL, 0.8], [0.45, 0.985, 0, 0.985, METAL]].filter((_, i) => !lod || (i !== 0 && i !== 2)) as never, S)
      break
    case 'tub':
      u.lathe([[0.4, 0, 0.47, 0.9, LABEL], [0.5, 0.9, 0.5, 0.97, ACCENT], [0.5, 0.97, 0, 1, ACCENT]], S)
      break
    case 'cone':
      u.lathe([[0.5, 0, 0.5, 0.05, BODY], [0.5, 0.05, 0.27, 0.62, LABEL], [0.27, 0.62, 0.13, 0.88, BODY], [0.13, 0.88, 0.08, 1, ACCENT], [0.08, 1, 0, 1, ACCENT]], S)
      break
    case 'jug':
      u.box(-0.5, 0, -0.5, 0.5, 0.8, 0.5)
      u.quad([-0.5, 0.8, 0.5], [0.5, 0.8, 0.5], [0.32, 0.88, 0.2], [-0.32, 0.88, 0.2], BODY)
      u.quad([0.5, 0.8, -0.5], [-0.5, 0.8, -0.5], [-0.32, 0.88, -0.2], [0.32, 0.88, -0.2], BODY)
      u.quad([0.5, 0.8, 0.5], [0.5, 0.8, -0.5], [0.32, 0.88, -0.2], [0.32, 0.88, 0.2], BODY, undefined, 0.85)
      u.quad([-0.5, 0.8, -0.5], [-0.5, 0.8, 0.5], [-0.32, 0.88, 0.2], [-0.32, 0.88, -0.2], BODY, undefined, 0.85)
      u.quad([-0.32, 0.88, 0.2], [0.32, 0.88, 0.2], [0.32, 0.88, -0.2], [-0.32, 0.88, -0.2], BODY)
      u.lathe([[0.1, 0.86, 0.1, 1, ACCENT], [0.1, 1, 0, 1, ACCENT]], lod ? 5 : 8, -0.24)
      if (!lod) u.tube([[-0.05, 0.86, 0], [0, 0.98, 0], [0.2, 0.98, 0], [0.27, 0.86, 0]], () => 0.045, 5, BODY)
      break
    case 'bag': {
      const nx = lod ? 2 : 5, ny = lod ? 2 : 6
      for (const side of [1, -1]) {
        const base = u.pos.length / 3
        for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
          const s = i / nx, t = j / ny
          const bulge = Math.pow(Math.sin(Math.PI * s), 0.55) * Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88)), 0.5)
          const w = 0.47 + 0.03 * Math.sin(Math.PI * t)
          const nX = (s - 0.5) * 1.1, nY = (t - 0.5) * 0.7
          const l = Math.hypot(nX, nY, 1)
          u.v([(s - 0.5) * 2 * w * side, t, side * (0.04 + 0.46 * bulge)], [(nX * side) / l, nY / l, side / l], s, t, LABEL, 0.86 + 0.14 * bulge)
        }
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = base + j * (nx + 1) + i, b = a + nx + 1; u.idx.push(a, a + 1, b, a + 1, b + 1, b) }
      }
      break
    }
    case 'pack':
      // Shrink-wrapped block with soft shoulders
      u.box(-0.5, 0, -0.5, 0.5, 0.9, 0.5, BODY, LABEL, BODY)
      if (!lod) for (const x of [-0.33, 0, 0.33]) for (const z of [-0.25, 0.25]) u.lathe([[0.1, 0.9, 0.06, 1, ACCENT], [0.06, 1, 0, 1, ACCENT]], 6, x, z)
      break
    case 'round':
      u.ball(0, 0.5, 0, 0.5, 0.5, 0.5, BODY, lod ? 6 : 12, lod ? 4 : 8, ACCENT)
      if (!lod) u.lathe([[0.05, 0.95, 0.03, 1.07, ACCENT], [0.03, 1.07, 0, 1.07, ACCENT]], 5)
      break
    case 'ball': u.ball(0, 0.5, 0, 0.5, 0.5, 0.5, BODY, lod ? 5 : 7, lod ? 3 : 5); break
    case 'disc':
      u.lathe([[0.42, 0, 0.5, 0.35, ACCENT], [0.5, 0.35, 0.43, 0.75, BODY], [0.43, 0.75, 0.24, 0.96, BODY], [0.24, 0.96, 0, 1, BODY]], lod ? 8 : 16)
      break
    case 'slab': u.box(-0.5, 0, -0.5, 0.5, 1, 0.5, ACCENT, ACCENT, BODY); break
    case 'long':
      u.ball(0, 0.5, 0, 0.5, 0.5, 0.5, BODY, lod ? 6 : 10, lod ? 4 : 6)
      u.tube([[0, 0.5, 0.44], [0, 0.55, 0.56]], (t) => 0.2 - t * 0.08, lod ? 4 : 6, ACCENT)
      break
    case 'bunch': {
      const r = rand(77)
      const n = lod ? 16 : 40
      for (let i = 0; i < n; i++) {
        const a = r() * 6.283, el = Math.pow(r(), 0.7)
        const R = 0.44 * Math.sin(el * 1.9 + 0.2) * (0.6 + r() * 0.4)
        const y = 0.45 + (1 - el) * 0.5
        const c = Math.cos(a), s = Math.sin(a)
        const L = 0.19, W = 0.12
        const p: V3 = [c * R, y, s * R]
        u.quad([p[0] - s * W, p[1] - 0.05, p[2] + c * W], [p[0] + c * L, p[1] - 0.02, p[2] + s * L], [p[0] + s * W, p[1] + 0.06, p[2] - c * W], [p[0] - c * L * 0.7, p[1] + 0.02, p[2] - s * L * 0.7], i % 3 ? BODY : ACCENT, undefined, 0.75 + r() * 0.35)
        u.quad([p[0] - c * L * 0.7, p[1] + 0.02, p[2] - s * L * 0.7], [p[0] + s * W, p[1] + 0.06, p[2] - c * W], [p[0] + c * L, p[1] - 0.02, p[2] + s * L], [p[0] - s * W, p[1] - 0.05, p[2] + c * W], i % 3 ? BODY : ACCENT, undefined, 0.7)
      }
      u.lathe([[0.12, 0, 0.09, 0.25, ACCENT], [0.09, 0.25, 0.2, 0.55, ACCENT]], lod ? 5 : 8)
      break
    }
    case 'heap': {
      // Wooden bowl, mound on top
      u.lathe([[0.26, 0, 0.44, 0.22, METAL, 0.62], [0.44, 0.22, 0.5, 0.42, METAL, 0.68], [0.5, 0.42, 0.44, 0.42, METAL, 0.8]], lod ? 8 : 16)
      u.lathe([[0.45, 0.4, 0.3, 0.66, BODY, 0.95], [0.3, 0.66, 0.13, 0.86, BODY], [0.13, 0.86, 0, 0.95, BODY, 1.05]], lod ? 8 : 16)
      if (!lod) { const r = rand(9); for (let i = 0; i < 16; i++) { const a = i * 2.4, q = Math.sqrt(i / 16) * 0.36; u.ball(Math.cos(a) * q, 0.9 - q * 1.15, Math.sin(a) * q, 0.07, 0.07, 0.07 + r() * 0.03, i % 3 ? BODY : ACCENT, 5, 3) } }
      break
    }
    case 'tagine':
      u.lathe([[0.3, 0, 0.42, 0.06, ACCENT], [0.42, 0.06, 0.5, 0.24, ACCENT], [0.5, 0.24, 0.45, 0.27, ACCENT], [0.44, 0.27, 0.36, 0.4, BODY], [0.36, 0.4, 0.17, 0.62, BODY], [0.17, 0.62, 0.075, 0.88, BODY], [0.075, 0.88, 0.1, 0.94, ACCENT], [0.1, 0.94, 0, 1, ACCENT]], lod ? 10 : 20)
      break
    case 'teapot':
      u.lathe([[0.2, 0, 0.23, 0.04, ACCENT], [0.23, 0.04, 0.34, 0.24, METAL], [0.34, 0.24, 0.31, 0.42, METAL], [0.31, 0.42, 0.18, 0.58, METAL], [0.19, 0.6, 0.15, 0.7, METAL, 0.92], [0.15, 0.7, 0.05, 0.88, METAL], [0.05, 0.88, 0.06, 0.94, ACCENT], [0.06, 0.94, 0, 1, ACCENT]], lod ? 8 : 18)
      u.tube([[0.28, 0.2, 0], [0.38, 0.34, 0], [0.43, 0.52, 0], [0.5, 0.64, 0]], (t) => 0.07 - t * 0.035, lod ? 4 : 7, METAL)
      u.tube([[-0.18, 0.56, 0], [-0.36, 0.64, 0], [-0.49, 0.48, 0], [-0.46, 0.28, 0], [-0.3, 0.18, 0]], () => 0.028, lod ? 4 : 6, ACCENT)
      break
    case 'glass':
      u.lathe([[0.36, 0, 0.42, 0.45, BODY, 0.9], [0.42, 0.45, 0.425, 0.52, ACCENT], [0.425, 0.52, 0.5, 1, BODY, 1.1], [0.47, 1, 0.34, 0.1, BODY, 0.7]], lod ? 6 : 12)
      break
    case 'bowl':
      u.lathe([[0.22, 0, 0.24, 0.1, ACCENT], [0.24, 0.1, 0.4, 0.42, BODY], [0.4, 0.42, 0.45, 0.6, ACCENT], [0.45, 0.6, 0.48, 0.86, BODY], [0.48, 0.86, 0.5, 1, ACCENT], [0.48, 1, 0.3, 0.35, BODY, 0.85], [0.3, 0.35, 0, 0.25, BODY, 0.75]], lod ? 8 : 18)
      break
    case 'crescent': {
      const pts: V3[] = []
      const n = lod ? 5 : 9
      for (let i = 0; i <= n; i++) { const a = -0.35 + (i / n) * 3.84; pts.push([Math.cos(a) * 0.4, 0.45, 0.35 - Math.sin(a) * 0.55]) }
      u.tube(pts, (t) => 0.05 + 0.13 * Math.sin(Math.PI * t), lod ? 5 : 7, BODY)
      break
    }
    case 'flower': {
      const n = lod ? 4 : 5
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.283
        const pts: V3[] = []
        const m = lod ? 5 : 8
        for (let k = 0; k <= m; k++) { const t = (k / m) * 6.283; const rx = 0.24 + Math.cos(t) * 0.2, rz = Math.sin(t) * 0.12; pts.push([Math.cos(a) * rx - Math.sin(a) * rz, 0.5 + Math.sin(t * 2 + i) * 0.25, Math.sin(a) * rx + Math.cos(a) * rz]) }
        u.tube(pts, () => 0.055, lod ? 3 : 5, BODY)
      }
      u.ball(0, 0.5, 0, 0.1, 0.35, 0.1, ACCENT, 5, 3)
      break
    }
    case 'chrome': u.lathe([[0.5, 0, 0.5, 1, METAL], [0.5, 1, 0, 1, METAL]], 8); break
  }
  return u.done()
}

/** Bulk goods are sold by the piece on display but held as a bowl. */
export function displayDims(p: Product): V3 {
  return p.shape === 'heap' ? [0.17, 0.11, 0.17] : [p.dims[0], p.dims[1], p.dims[2]]
}
