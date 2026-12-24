import * as THREE from 'three'
import type { Product } from '../data/products.ts'
import type { LabelAtlas } from './atlas.ts'
import { rgb, type RGB, type UvRect } from './builder.ts'
import { makeShape, type GeoKey } from './shapes.ts'

export interface Slot {
  product: Product
  x: number; y: number; z: number
  hx: number; hy: number; hz: number
  id: number
  batch: Batch | null
  index: number
  takenAt: number
}

interface Item {
  x: number; y: number; z: number; yaw: number
  sx: number; sy: number; sz: number
  uv: UvRect; a: RGB; b: RGB; light: number; id: number
}

interface Batch {
  mesh: THREE.Mesh
  hi: THREE.InstancedBufferGeometry
  lo: THREE.InstancedBufferGeometry
  rs: THREE.InstancedBufferAttribute
  items: Item[]
}

export interface Chunk {
  group: THREE.Group
  batches: Batch[]
  slots: Slot[]
  box: THREE.Box3
  center: THREE.Vector3
  /** Shelves only sell from one side: skip them entirely from behind. */
  facing: { axis: 'x' | 'z'; at: number; sign: 1 | -1 } | null
  pending: Map<GeoKey, Item[]>
}

const NO_UV: UvRect = { u0: 0, v0: 0, u1: 0, v1: 0 }

/** All shelf stock. A chunk is a stretch of shelf; inside it each shape is one instanced draw. */
export class ProductField {
  readonly root = new THREE.Group()
  readonly chunks: Chunk[] = []
  private readonly material: THREE.ShaderMaterial
  private readonly atlas: LabelAtlas
  private readonly geo = new Map<string, THREE.BufferGeometry>()
  private nextId = 1
  private readonly taken: Slot[] = []
  hiDistance = 9
  viewDistance = 60

  constructor(material: THREE.ShaderMaterial, atlas: LabelAtlas) {
    this.material = material
    this.atlas = atlas
    this.root.matrixAutoUpdate = false
  }

  chunk(facing: Chunk['facing'] = null): Chunk {
    const c: Chunk = { group: new THREE.Group(), batches: [], slots: [], box: new THREE.Box3(), center: new THREE.Vector3(), facing, pending: new Map() }
    c.group.matrixAutoUpdate = false
    this.chunks.push(c)
    this.root.add(c.group)
    return c
  }

  uvOf(p: Product): UvRect { return this.atlas.rect.get(p.id) ?? NO_UV }

  add(c: Chunk, p: Product, key: GeoKey, x: number, y: number, z: number, yaw: number, dims: readonly number[], light: number, pickable = true) {
    const id = this.nextId++
    const list = c.pending.get(key) ?? []
    c.pending.set(key, list)
    const [w, h, d] = dims as [number, number, number]
    const a = rgb(p.label && ['box', 'gable', 'bag', 'pack'].includes(p.shape) ? p.label.bg : p.col[0])
    list.push({ x, y, z, yaw, sx: w, sy: h, sz: d, uv: this.uvOf(p), a, b: rgb(p.col[1]), light, id })
    const s = Math.abs(Math.sin(yaw)), k = Math.abs(Math.cos(yaw))
    const hx = (w * k + d * s) / 2, hz = (w * s + d * k) / 2
    if (pickable) c.slots.push({ product: p, x, y: y + h / 2, z, hx, hy: h / 2, hz, id, batch: null, index: list.length - 1, takenAt: 0 })
    c.box.expandByPoint(new THREE.Vector3(x - hx, y, z - hz)).expandByPoint(new THREE.Vector3(x + hx, y + h, z + hz))
  }

  /** A pickable volume with no instance of its own (spice cones, sacks). */
  addVolume(c: Chunk, p: Product, x: number, y: number, z: number, hx: number, hy: number, hz: number) {
    c.slots.push({ product: p, x, y, z, hx, hy, hz, id: this.nextId++, batch: null, index: -1, takenAt: 0 })
    c.box.expandByPoint(new THREE.Vector3(x - hx, y - hy, z - hz)).expandByPoint(new THREE.Vector3(x + hx, y + hy, z + hz))
  }

  private shape(key: GeoKey, lod: 0 | 1) {
    const k = `${key}${lod}`
    let g = this.geo.get(k)
    if (!g) this.geo.set(k, (g = makeShape(key, lod)))
    return g
  }

  finish(allowHi: boolean) {
    for (const c of this.chunks) {
      const byIndex = new Map<number, Batch>()
      for (const [key, items] of c.pending) {
        const n = items.length
        const pos = new Float32Array(n * 3), rs = new Float32Array(n * 4), uv = new Float32Array(n * 4), meta = new Float32Array(n * 2)
        const a = new Uint8Array(n * 3), b = new Uint8Array(n * 3)
        items.forEach((it, i) => {
          pos.set([it.x, it.y, it.z], i * 3)
          rs.set([it.yaw, it.sx, it.sy, it.sz], i * 4)
          uv.set([it.uv.u0, it.uv.v0, it.uv.u1, it.uv.v1], i * 4)
          meta.set([it.light, it.id], i * 2)
          a.set(it.a.map((x) => x * 255), i * 3)
          b.set(it.b.map((x) => x * 255), i * 3)
        })
        const rsAttr = new THREE.InstancedBufferAttribute(rs, 4)
        rsAttr.setUsage(THREE.DynamicDrawUsage)
        const attrs: [string, THREE.InstancedBufferAttribute][] = [
          ['iPos', new THREE.InstancedBufferAttribute(pos, 3)], ['iRS', rsAttr], ['iUv', new THREE.InstancedBufferAttribute(uv, 4)],
          ['iMeta', new THREE.InstancedBufferAttribute(meta, 2)], ['iA', new THREE.InstancedBufferAttribute(a, 3, true)], ['iB', new THREE.InstancedBufferAttribute(b, 3, true)],
        ]
        const sphere = c.box.getBoundingSphere(new THREE.Sphere())
        const make = (lod: 0 | 1) => {
          const base = this.shape(key, lod)
          const g = new THREE.InstancedBufferGeometry()
          for (const name of ['position', 'normal', 'uv', 'aPart']) g.setAttribute(name, base.getAttribute(name))
          g.setIndex(base.getIndex())
          for (const [name, attr] of attrs) g.setAttribute(name, attr)
          g.instanceCount = n
          g.boundingSphere = sphere
          return g
        }
        const lo = make(1)
        const hi = allowHi ? make(0) : lo
        const mesh = new THREE.Mesh(lo, this.material)
        mesh.matrixAutoUpdate = false
        const batch: Batch = { mesh, hi, lo, rs: rsAttr, items }
        for (const it of items) byIndex.set(it.id, batch)
        c.batches.push(batch)
        c.group.add(mesh)
      }
      c.pending.clear()
      for (const s of c.slots) s.batch = byIndex.get(s.id) ?? null
      c.box.getCenter(c.center)
    }
  }

  /** Visibility and detail, once per frame. */
  update(cam: THREE.Vector3, now: number) {
    const hi2 = this.hiDistance ** 2
    const far2 = this.viewDistance ** 2
    for (const c of this.chunks) {
      let visible = true
      if (c.facing) visible = (cam[c.facing.axis] - c.facing.at) * c.facing.sign > 0
      const d2 = c.box.distanceToPoint(cam) ** 2
      if (d2 > far2) visible = false
      c.group.visible = visible
      if (!visible) continue
      for (const b of c.batches) {
        const near = b.mesh.geometry === b.hi ? d2 < hi2 * 1.3 : d2 < hi2
        b.mesh.geometry = near ? b.hi : b.lo
      }
    }
    // Restock quietly when nobody is close.
    for (let i = this.taken.length - 1; i >= 0; i--) {
      const s = this.taken[i]!
      if (now - s.takenAt > 45 && Math.hypot(s.x - cam.x, s.z - cam.z) > 7) {
        this.setVisible(s, true)
        s.takenAt = 0
        this.taken.splice(i, 1)
      }
    }
  }

  private setVisible(s: Slot, on: boolean) {
    if (!s.batch) return
    const it = s.batch.items[s.index]!
    s.batch.rs.setXYZW(s.index, it.yaw, on ? it.sx : 0, on ? it.sy : 0, on ? it.sz : 0)
    s.batch.rs.addUpdateRange(s.index * 4, 4)
    s.batch.rs.needsUpdate = true
  }

  take(s: Slot, now: number) {
    if (s.index < 0 || s.takenAt) return
    this.setVisible(s, false)
    s.takenAt = now || 0.001
    this.taken.push(s)
  }
  putBack(s: Slot) {
    const i = this.taken.indexOf(s)
    if (i < 0) return
    this.taken.splice(i, 1)
    s.takenAt = 0
    this.setVisible(s, true)
  }

  hover(id: number) { this.material.uniforms.uHover!.value = id }

  /** Ray against slot boxes. Cheap: chunks reject first. */
  pick(o: THREE.Vector3, d: THREE.Vector3, reach: number): { slot: Slot; dist: number } | null {
    let best: Slot | null = null
    let bestT = reach
    const inv = [1 / (d.x || 1e-9), 1 / (d.y || 1e-9), 1 / (d.z || 1e-9)] as const
    const hit = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => {
      const a = (x0 - o.x) * inv[0], b = (x1 - o.x) * inv[0], c = (y0 - o.y) * inv[1], e = (y1 - o.y) * inv[1], f = (z0 - o.z) * inv[2], g = (z1 - o.z) * inv[2]
      const near = Math.max(Math.min(a, b), Math.min(c, e), Math.min(f, g))
      const far = Math.min(Math.max(a, b), Math.max(c, e), Math.max(f, g))
      return far >= Math.max(near, 0) ? Math.max(near, 0) : Infinity
    }
    for (const c of this.chunks) {
      if (!c.group.visible) continue
      if (hit(c.box.min.x, c.box.min.y, c.box.min.z, c.box.max.x, c.box.max.y, c.box.max.z) > bestT) continue
      for (const s of c.slots) {
        if (s.takenAt) continue
        const t = hit(s.x - s.hx, s.y - s.hy, s.z - s.hz, s.x + s.hx, s.y + s.hy, s.z + s.hz)
        if (t < bestT) { bestT = t; best = s }
      }
    }
    return best ? { slot: best, dist: bestT } : null
  }

  /** Nearest box in front, so a slightly missed tap still lands on a product. */
  pickLoose(o: THREE.Vector3, d: THREE.Vector3, reach: number) {
    const exact = this.pick(o, d, reach)
    if (exact) return exact
    const q = new THREE.Vector3()
    // Growing rings; upwards goes further so that aiming at a price label picks what stands on it
    for (const [a, b] of [[0.025, 0], [-0.025, 0], [0, 0.03], [0, -0.03], [0.055, 0.02], [-0.055, 0.02], [0, 0.065], [0.055, -0.05], [-0.055, -0.05], [0, 0.1], [0, -0.09]] as const) {
      q.set(d.x - d.z * a, d.y + b, d.z + d.x * a).normalize()
      const r = this.pick(o, q, reach)
      if (r) return r
    }
    return null
  }
}

/** A single product as a normal mesh: in the hand, in the cart, on the belt. */
export function singleGeometry(p: Product, dims: readonly number[], key: GeoKey, lod: 0 | 1, uv: UvRect): THREE.InstancedBufferGeometry {
  const base = makeShape(key, lod)
  const g = new THREE.InstancedBufferGeometry()
  for (const name of ['position', 'normal', 'uv', 'aPart']) g.setAttribute(name, base.getAttribute(name))
  g.setIndex(base.getIndex())
  const a = rgb(p.label && ['box', 'gable', 'bag', 'pack'].includes(p.shape) ? p.label.bg : p.col[0])
  g.setAttribute('iPos', new THREE.InstancedBufferAttribute(new Float32Array([0, 0, 0]), 3))
  g.setAttribute('iRS', new THREE.InstancedBufferAttribute(new Float32Array([0, dims[0]!, dims[1]!, dims[2]!]), 4))
  g.setAttribute('iUv', new THREE.InstancedBufferAttribute(new Float32Array([uv.u0, uv.v0, uv.u1, uv.v1]), 4))
  g.setAttribute('iMeta', new THREE.InstancedBufferAttribute(new Float32Array([1, 0]), 2))
  g.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(a), 3))
  g.setAttribute('iB', new THREE.InstancedBufferAttribute(new Float32Array(rgb(p.col[1])), 3))
  g.instanceCount = 1
  return g
}
