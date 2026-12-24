import * as THREE from 'three'
import type { NavGrid, Point } from '../core/nav.ts'
import { DEPARTMENTS } from '../data/departments.ts'
import { rgb, type RGB } from './builder.ts'
import { peopleMaterial } from './materials.ts'
import { LANES } from './plan.ts'

const TINT: RGB = [0, 1, 0]
const TINT2: RGB = [0, 0, 1]
const SKIN = rgb('#c98f68')

/** Small rig builder: rig.x 0 body, 1 leg, 2 arm; rig.y side. */
class Body {
  pos: number[] = []; nor: number[] = []; col: number[] = []; rig: number[] = []; idx: number[] = []
  lathe(profile: [number, number][], seg: number, c: RGB, o: { x?: number; z?: number; sx?: number; sz?: number; part?: number; side?: number } = {}) {
    const { x = 0, z = 0, sx = 1, sz = 1, part = 0, side = 0 } = o
    const base = this.pos.length / 3
    profile.forEach(([r, y], j) => {
      const [ra, ya] = profile[Math.max(0, j - 1)]!, [rb, yb] = profile[Math.min(profile.length - 1, j + 1)]!
      const l = Math.hypot(rb - ra, yb - ya) || 1
      for (let k = 0; k <= seg; k++) {
        const a = Math.PI + (k / seg) * Math.PI * 2, s = Math.sin(a), q = Math.cos(a)
        this.pos.push(x + s * r * sx, y, z + q * r * sz)
        this.nor.push((s * (yb - ya)) / l, (ra - rb) / l, (q * (yb - ya)) / l)
        this.col.push(...c); this.rig.push(part, side)
      }
    })
    for (let j = 0; j < profile.length - 1; j++) for (let k = 0; k < seg; k++) { const a = base + j * (seg + 1) + k, b = a + seg + 1; this.idx.push(a, a + 1, b, a + 1, b + 1, b) }
  }
  head(y: number) {
    this.lathe([[0, y - 0.13], [0.07, y - 0.115], [0.1, y - 0.03], [0.1, y + 0.05], [0.065, y + 0.115], [0, y + 0.13]], 10, SKIN, { sz: 1.08 })
    this.lathe([[0.045, y - 0.22], [0.045, y - 0.08]], 7, SKIN)
    this.lathe([[0, y - 0.03], [0.018, y - 0.02], [0, y + 0.02]], 4, SKIN, { z: 0.108 })
    for (const s of [-1, 1]) this.lathe([[0, y + 0.0], [0.012, y + 0.012], [0, y + 0.026]], 4, [0.1, 0.07, 0.06], { x: s * 0.038, z: 0.099 })
  }
  arm(side: number, c: RGB, y1: number, r: number, hand = true, zf = 0) {
    const x = side * 0.2
    this.lathe([[r * 0.7, y1 - 0.5], [r, y1 - 0.3], [r * 1.1, y1 - 0.05], [0, y1 + 0.02]], 6, c, { x, z: zf, part: 2, side: side > 0 ? 0 : 1 })
    if (hand) this.lathe([[0, y1 - 0.6], [0.035, y1 - 0.55], [0.03, y1 - 0.48]], 5, SKIN, { x, z: zf, part: 2, side: side > 0 ? 0 : 1 })
  }
  leg(side: number, c: RGB) {
    const o = { x: side * 0.085, part: 1, side: side > 0 ? 1 : 0 }
    this.lathe([[0.055, 0.06], [0.065, 0.45], [0.09, 0.85]], 6, c, o)
    this.lathe([[0.05, 0], [0.06, 0.04], [0.04, 0.09]], 6, [0.14, 0.14, 0.16], { ...o, z: 0.03, sz: 1.7 })
  }
  done(n: number) {
    const g = new THREE.InstancedBufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3))
    g.setAttribute('aCol', new THREE.Float32BufferAttribute(this.col, 3))
    g.setAttribute('aRig', new THREE.Float32BufferAttribute(this.rig, 2))
    g.setIndex(this.idx)
    for (const [name, size] of [['iPR', 4], ['iWalk', 2], ['iTint', 3], ['iTint2', 3]] as const) {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(n * size), size)
      if (size !== 3) a.setUsage(THREE.DynamicDrawUsage)
      g.setAttribute(name, a)
    }
    g.instanceCount = n
    return g
  }
}

type Kind = 'djellaba' | 'casual' | 'staff'

function body(kind: Kind): Body {
  const b = new Body()
  if (kind === 'djellaba') {
    b.lathe([[0.25, 0.04], [0.235, 0.35], [0.19, 0.85], [0.175, 1.1], [0.19, 1.32], [0.12, 1.43], [0.05, 1.47]], 12, TINT, { sz: 0.78 })
    b.lathe([[0.012, 0.1], [0.012, 1.4]], 4, [0.96, 0.9, 0.72], { z: 0.148, sx: 1.4 })
    b.lathe([[0.02, 1.16], [0.1, 1.24], [0.13, 1.38], [0.06, 1.46]], 8, TINT, { z: -0.12 }) // hood
    b.arm(1, TINT, 1.38, 0.065); b.arm(-1, TINT, 1.38, 0.065)
    for (const s of [1, -1]) b.lathe([[0.05, 0], [0.06, 0.03], [0.03, 0.07]], 6, [0.93, 0.76, 0.3], { x: s * 0.085, z: 0.09, sz: 1.8, part: 1, side: s > 0 ? 1 : 0 })
    b.head(1.6)
    b.lathe([[0.1, 1.44], [0.118, 1.52], [0.118, 1.64], [0.085, 1.73], [0, 1.755]], 10, TINT2, { z: -0.022, sz: 1.05 }) // scarf or cap
  } else {
    const top = kind === 'staff' ? rgb('#0055a6') : TINT
    b.leg(1, rgb('#2b3950')); b.leg(-1, rgb('#2b3950'))
    b.lathe([[0.13, 0.8], [0.15, 0.95], [0.155, 1.15], [0.175, 1.34], [0.11, 1.43], [0.05, 1.46]], 10, top, { sz: 0.7 })
    if (kind === 'staff') { b.lathe([[0.162, 1.1], [0.166, 1.16]], 10, rgb('#ffd21f'), { sz: 0.72 }); b.lathe([[0, 1.24], [0.03, 1.26], [0.03, 1.3], [0, 1.32]], 5, [1, 1, 1], { x: 0.07, z: 0.108 }) }
    b.arm(1, top, 1.38, 0.05); b.arm(-1, top, 1.38, 0.05)
    b.head(1.6)
    b.lathe([[0.1, 1.56], [0.112, 1.62], [0.1, 1.7], [0.05, 1.745], [0, 1.75]], 10, kind === 'staff' ? rgb('#0055a6') : TINT2, { z: -0.018, sz: 1.06 })
    if (kind === 'staff') b.lathe([[0.02, 1.655], [0.09, 1.655], [0.09, 1.665], [0.02, 1.67]], 8, rgb('#ffd21f'), { z: 0.08 })
  }
  return b
}

interface Agent {
  kind: Kind; i: number
  x: number; z: number; yaw: number; y: number
  path: Point[]; wait: number; phase: number; amp: number; speed: number
  still: boolean; look: number
}

const ROBES = ['#7a8c6a', '#b9a37c', '#5b3f58', '#2f5d7c', '#8c4a3a', '#d9d2c2', '#44505c'].map(rgb)
const SCARF = ['#efe6d8', '#a83c52', '#2c6e6a', '#3b2a22', '#e0b84c', '#1f2430'].map(rgb)
const SHIRTS = ['#d94f3d', '#f2f2ee', '#3a7d5c', '#e0a92e', '#53627a', '#8a5fa0'].map(rgb)
const HAIR = ['#1c1513', '#2a1d17', '#4a3324', '#14110f'].map(rgb)

/** Shoppers wander between departments; staff keep to their posts. Three draw calls in total. */
export class People {
  readonly group = new THREE.Group()
  private readonly agents: Agent[] = []
  private readonly geo = new Map<Kind, THREE.InstancedBufferGeometry>()
  private readonly nav: NavGrid
  private t = 0

  constructor(nav: NavGrid, shoppers: number) {
    this.nav = nav
    const posts: [number, number, number][] = [
      ...LANES.map((x) => [x - 0.72, 13.9, Math.PI / 2] as [number, number, number]),
      [-20.4, -18.35, 0], [-16.6, -18.35, 0.2], [-22.6, 19.2, Math.PI], [0.2, -19.1, 0],
    ]
    const kinds: Kind[] = Array.from({ length: shoppers }, (_, i) => (i % 5 < 3 ? 'djellaba' : 'casual'))
    const count: Record<Kind, number> = { djellaba: 0, casual: 0, staff: 0 }
    for (const k of kinds) {
      const d = DEPARTMENTS[(this.agents.length * 5 + 2) % DEPARTMENTS.length]!
      this.agents.push({ kind: k, i: count[k]++, x: d.stand.x, z: d.stand.z, yaw: 0, y: 0, path: [], wait: 1 + this.agents.length * 1.7, phase: 0, amp: 0, speed: 0.75 + (this.agents.length % 4) * 0.12, still: false, look: 0 })
    }
    for (const [x, z, yaw] of posts) this.agents.push({ kind: 'staff', i: count.staff++, x, z, yaw, y: 0, path: [], wait: 0, phase: x, amp: 0, speed: 0, still: true, look: yaw })
    const mat = peopleMaterial()
    for (const kind of ['djellaba', 'casual', 'staff'] as const) {
      if (!count[kind]) continue
      const g = body(kind).done(count[kind])
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 60)
      const t1 = g.getAttribute('iTint') as THREE.InstancedBufferAttribute, t2 = g.getAttribute('iTint2') as THREE.InstancedBufferAttribute
      for (let i = 0; i < count[kind]; i++) {
        t1.setXYZ(i, ...((kind === 'djellaba' ? ROBES[i % ROBES.length]! : SHIRTS[i % SHIRTS.length]!) as [number, number, number]))
        t2.setXYZ(i, ...((kind === 'djellaba' ? SCARF[i % SCARF.length]! : HAIR[i % HAIR.length]!) as [number, number, number]))
      }
      this.geo.set(kind, g)
      const mesh = new THREE.Mesh(g, mat)
      mesh.frustumCulled = false
      mesh.matrixAutoUpdate = false
      this.group.add(mesh)
    }
    this.update(0, { x: 999, z: 999 })
  }

  update(dt: number, player: Point) {
    this.t += dt
    for (const a of this.agents) {
      const dp = Math.hypot(a.x - player.x, a.z - player.z)
      let moving = false
      if (!a.still) {
        if (a.path.length === 0) {
          a.wait -= dt
          if (a.wait <= 0) {
            const d = DEPARTMENTS[Math.floor(Math.random() * DEPARTMENTS.length)]!
            const to = { x: d.stand.x + (Math.random() - 0.5) * 1.2, z: d.stand.z + (Math.random() - 0.5) * 5 }
            a.path = this.nav.path(a, to).slice(1)
            a.look = Math.atan2(d.stand.lookX - d.stand.x, d.stand.lookZ - d.stand.z)
            a.wait = 5 + Math.random() * 9
          }
        } else if (dp > 1.15) {
          const p = a.path[0]!
          const dx = p.x - a.x, dz = p.z - a.z
          const d = Math.hypot(dx, dz)
          if (d < 0.12) a.path.shift()
          else {
            const step = Math.min(d, a.speed * dt)
            a.x += (dx / d) * step; a.z += (dz / d) * step
            a.look = Math.atan2(dx, dz)
            moving = true
          }
        }
        // Politely face you when you stand in the way
        if (dp < 1.15) a.look = Math.atan2(player.x - a.x, player.z - a.z)
      } else if (dp < 4) {
        const to = Math.atan2(player.x - a.x, player.z - a.z)
        const diff = Math.atan2(Math.sin(to - a.look), Math.cos(to - a.look))
        a.yaw += (a.look + Math.max(-0.8, Math.min(0.8, diff)) - a.yaw) * Math.min(1, dt * 3)
      }
      if (!a.still) { const diff = Math.atan2(Math.sin(a.look - a.yaw), Math.cos(a.look - a.yaw)); a.yaw += diff * Math.min(1, dt * 6) }
      a.amp += ((moving ? 1 : 0) - a.amp) * Math.min(1, dt * 7)
      a.phase += dt * (moving ? a.speed * 6.4 : 1.2)
      const g = this.geo.get(a.kind)!
      ;(g.getAttribute('iPR') as THREE.InstancedBufferAttribute).setXYZW(a.i, a.x, a.y, a.z, a.yaw)
      ;(g.getAttribute('iWalk') as THREE.InstancedBufferAttribute).setXY(a.i, a.phase, Math.max(a.amp, 0.03))
    }
    for (const g of this.geo.values()) { g.getAttribute('iPR').needsUpdate = true; g.getAttribute('iWalk').needsUpdate = true }
  }

  /** Shoppers block the player softly. */
  push(p: Point, radius: number): Point {
    let { x, z } = p
    for (const a of this.agents) {
      const dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz), m = radius + 0.24
      if (d < m && d > 1e-4) { x = a.x + (dx / d) * m; z = a.z + (dz / d) * m }
    }
    return { x, z }
  }
}
