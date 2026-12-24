import * as THREE from 'three'
import type { SignAtlas } from './atlas.ts'
import { Builder, rgb, type Bake, type RGB } from './builder.ts'
import { glowMaterial, skyMaterial, worldMaterial } from './materials.ts'
import type { Palette } from './mood.ts'
import { STORE } from './plan.ts'

export const sunBake = (p: { ambient: RGB; light: RGB; sun: THREE.Vector3 }, lamps: [number, number, number, number, RGB][] = []): Bake => (x, y, z, nx, ny, nz) => {
  const d = Math.max(0, nx * p.sun.x + ny * p.sun.y + nz * p.sun.z)
  const up = 0.75 + 0.25 * ny
  const out: [number, number, number] = [0, 0, 0]
  for (let i = 0; i < 3; i++) out[i as 0] = p.ambient[i]! * up + p.light[i]! * d * 1.35
  for (const [lx, ly, lz, r, c] of lamps) {
    const k = Math.max(0, 1 - Math.hypot(x - lx, y - ly, z - lz) / r) ** 2
    for (let i = 0; i < 3; i++) out[i as 0] += c[i]! * k
  }
  return out
}

const rand = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }

/** Date palm; both sides of each frond are drawn so no double-sided material is needed. */
export function palm(b: Builder, x: number, y: number, z: number, h: number, seed: number, opts: { fronds?: number; dates?: boolean; green?: RGB } = {}) {
  const r = rand(seed * 7919 + 13)
  const lean = (r() - 0.5) * 0.9, dir = r() * 6.28
  const pts: [number, number, number][] = []
  for (let i = 0; i <= 5; i++) { const t = i / 5; pts.push([x + Math.cos(dir) * lean * t * t, y + h * t, z + Math.sin(dir) * lean * t * t]) }
  b.tube(pts, (t) => 0.2 - t * 0.07, 7, rgb('#8a6a48'))
  const [tx, ty, tz] = pts[5]!
  const n = opts.fronds ?? 13
  const g = opts.green ?? rgb('#4c7f3c')
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 * 1.62 + r() * 0.3
    const rise = 0.75 - (i / n) * 1.25
    const L = 1.9 + r() * 0.5
    const c = Math.cos(a), s = Math.sin(a)
    const seg = 4
    const col = g.map((v) => v * (0.78 + r() * 0.4)) as unknown as RGB
    const at = (t: number, w: number): number[] => {
      const d = L * t
      const yy = ty + rise * d - 0.42 * d * d * 0.55
      const ww = w * 0.34 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.9))
      return [tx + c * d - s * ww, yy - Math.abs(w) * 0.12, tz + s * d + c * ww]
    }
    for (let k = 0; k < seg; k++) {
      const t0 = k / seg, t1 = (k + 1) / seg
      for (const side of [1, -1]) {
        b.quad(at(t0, 0), at(t0, side), at(t1, side), at(t1, 0), col)
        b.quad(at(t1, 0), at(t1, side), at(t0, side), at(t0, 0), col)
      }
    }
  }
  if (opts.dates) for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; b.ball(tx + Math.cos(a) * 0.42, ty - 0.35, tz + Math.sin(a) * 0.42, 0.16, 0.3, 0.16, rgb('#a85a1c'), 6, 4) }
}

function car(b: Builder, x: number, z: number, yaw: number, col: RGB, taxi?: { uv: SignAtlas['taxi'] }) {
  const glass = rgb('#22303f'), black = rgb('#15181d'), chrome = rgb('#c4ccd4')
  b.at(x, 0, z, yaw, () => {
    b.box(0, 0.28, 0, 1.62, 0.46, 3.7, col)
    // Cabin with sloped screens
    const y0 = 0.74, y1 = 1.36, w = 0.74, wt = 0.62
    const f0 = 0.85, f1 = 0.3, r0 = -1.55, r1 = -1.2
    b.quad([-w, y0, f0], [w, y0, f0], [wt, y1, f1], [-wt, y1, f1], glass)
    b.quad([w, y0, r0], [-w, y0, r0], [-wt, y1, r1], [wt, y1, r1], glass)
    b.quad([w, y0, f0], [w, y0, r0], [wt, y1, r1], [wt, y1, f1], glass)
    b.quad([-w, y0, r0], [-w, y0, f0], [-wt, y1, f1], [-wt, y1, r1], glass)
    b.quad([-wt, y1, f1], [wt, y1, f1], [wt, y1, r1], [-wt, y1, r1], col)
    for (const s of [-1, 1]) for (const q of [-1.15, 1.15]) b.at(s * 0.78, 0.31, q, 0, () => { b.ball(0, 0, 0, 0.11, 0.31, 0.31, black, 12, 8); b.ball(s * 0.04, 0, 0, 0.085, 0.17, 0.17, chrome, 8, 6) })
    for (const s of [-0.58, 0.58]) { b.box(s, 0.5, 1.86, 0.3, 0.14, 0.03, rgb('#fff6d8'), { glow: 0.7 }); b.box(s, 0.52, -1.86, 0.28, 0.13, 0.03, rgb('#c81e24'), { glow: 0.4 }) }
    if (taxi) {
      b.box(0, 1.36, -0.3, 1.1, 0.05, 1.0, chrome)
      b.box(0, 1.41, -0.3, 0.75, 0.24, 0.16, rgb('#ffffff'))
      for (const s of [1, -1]) b.at(0, 1.42, -0.3, s > 0 ? 0 : Math.PI, () => b.quad([-0.36, 0, 0.09], [0.36, 0, 0.09], [0.36, 0.22, 0.09], [-0.36, 0.22, 0.09], [1, 1, 1], taxi.uv, 0.6))
      for (const s of [1, -1]) b.box(s * 0.815, 0.5, 0, 0.006, 0.09, 3.5, rgb('#ffffff'))
    }
  })
}

export function buildExterior(signs: SignAtlas, p: Palette): THREE.Group {
  const group = new THREE.Group()
  const lampOn = p.day < 0.9
  const lamps: [number, number, number, number, RGB][] = lampOn
    ? [[-11, 6, 31, 10, [0.7, 0.55, 0.32]], [11, 6, 31, 10, [0.7, 0.55, 0.32]], [-11, 6, 46, 10, [0.7, 0.55, 0.32]], [11, 6, 46, 10, [0.7, 0.55, 0.32]], [0, 3, 21.5, 11, [0.95, 0.86, 0.66]]]
    : [[0, 3, 21.5, 6, [0.2, 0.19, 0.15]]]
  const b = new Builder(sunBake(p, lamps), signs.white)
  const white = rgb('#f4f6f8'), blue = rgb('#0055a6'), deep = rgb('#06356e'), yellow = rgb('#ffd21f'), asphalt = rgb('#7d848c'), line = rgb('#f3f5f7'), curb = rgb('#c9ced3')
  const Z = STORE.z1

  // Ground
  b.grid([-46, -0.02, 78], [46, -0.02, 78], [46, -0.02, 26], [-46, -0.02, 26], 18, 12, asphalt)
  b.grid([-46, 0, 26], [46, 0, 26], [46, 0, Z + 0.02], [-46, 0, Z + 0.02], 26, 4, rgb('#d9d5cb'))
  b.box(0, -0.02, 26.05, 92, 0.03, 0.18, curb)
  for (let i = -4; i <= 4; i++) b.quad([i * 0.95 - 0.28, 0.0, 30.4], [i * 0.95 + 0.28, 0.0, 30.4], [i * 0.95 + 0.28, 0.0, 26.6], [i * 0.95 - 0.28, 0.0, 26.6], line)
  for (const side of [-1, 1]) for (let i = 0; i < 9; i++) for (const zz of [34, 47]) b.quad([side * (6 + i * 2.7) - 0.05, 0, zz + 5], [side * (6 + i * 2.7) + 0.05, 0, zz + 5], [side * (6 + i * 2.7) + 0.05, 0, zz], [side * (6 + i * 2.7) - 0.05, 0, zz], line)

  // Façade: white wings with tall lit arches, blue portal volume in the middle
  const top = 8.2
  const wing = (x0: number, x1: number) => { b.grid([x0, 0, Z + 0.3], [x1, 0, Z + 0.3], [x1, top - 1.4, Z + 0.3], [x0, top - 1.4, Z + 0.3], 10, 5, white); b.quad([x0, top - 1.4, Z + 0.3], [x1, top - 1.4, Z + 0.3], [x1, top - 0.9, Z + 0.3], [x0, top - 0.9, Z + 0.3], blue); b.quad([x0, top - 0.9, Z + 0.3], [x1, top - 0.9, Z + 0.3], [x1, top - 0.78, Z + 0.3], [x0, top - 0.78, Z + 0.3], yellow) }
  wing(-34, -7.4); wing(7.4, 34)
  const arch = (x: number, y0: number, w: number, y1: number, z: number, col: RGB, glow: number) => {
    const N = 14, a0 = 0.35, r = w / 2, cy = y1 - r
    const mid = [x, cy, z]
    for (let i = 0; i < N; i++) { const t = (k: number) => -a0 + (k / N) * (Math.PI + 2 * a0); const q = (k: number) => [x + Math.cos(t(k)) * r, cy + Math.sin(t(k)) * r, z]; b.quad(mid, q(i), q(i + 1), mid, col, undefined, glow) }
    const e = Math.cos(a0) * r, ye = cy - Math.sin(a0) * r
    b.quad([x - e * 0.92, y0, z], [x + e * 0.92, y0, z], [x + e, ye, z], [x - e, ye, z], col, undefined, glow)
    b.quad([x - e, ye, z], [x + e, ye, z], mid, mid, col, undefined, glow)
  }
  const lit = p.day > 0.9 ? rgb('#8fb9da') : rgb('#ffd98f')
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const x = s * (11 + i * 4.6); arch(x, 0.5, 2.7, 5.5, Z + 0.31, blue, 0); arch(x, 0.5, 2.3, 5.25, Z + 0.32, lit, p.day > 0.9 ? 0.35 : 0.9); b.box(x, 0.5, Z + 0.34, 0.06, 4.6, 0.02, white); b.box(x, 2.6, Z + 0.34, 2.2, 0.06, 0.02, white) }

  const px = 7.4, pz = Z + 1.6
  const door = 1.9, dh = 3
  // Portal volume with the door opening left free
  b.grid([-px, 0, pz], [-door - 0.9, 0, pz], [-door - 0.9, 9.4, pz], [-px, 9.4, pz], 4, 5, blue)
  b.grid([door + 0.9, 0, pz], [px, 0, pz], [px, 9.4, pz], [door + 0.9, 9.4, pz], 4, 5, blue)
  b.grid([-door - 0.9, dh + 0.9, pz], [door + 0.9, dh + 0.9, pz], [door + 0.9, 9.4, pz], [-door - 0.9, 9.4, pz], 4, 4, blue)
  b.quad([-px, 0, Z + 0.3], [-px, 0, pz], [-px, 9.4, pz], [-px, 9.4, Z + 0.3], deep); b.quad([px, 0, pz], [px, 0, Z + 0.3], [px, 9.4, Z + 0.3], [px, 9.4, pz], deep)
  b.quad([-px, 9.4, pz], [px, 9.4, pz], [px, 9.4, Z], [-px, 9.4, Z], deep)
  const D = door + 0.9
  b.quad([-D, 0, pz], [-D, 0, Z], [-D, dh + 0.9, Z], [-D, dh + 0.9, pz], white, undefined, 0.3); b.quad([D, 0, Z], [D, 0, pz], [D, dh + 0.9, pz], [D, dh + 0.9, Z], white, undefined, 0.3)
  b.quad([-D, dh + 0.9, Z], [D, dh + 0.9, Z], [D, dh + 0.9, pz], [-D, dh + 0.9, pz], rgb('#fff3d2'), undefined, 1)
  b.quad([-D, 0, Z + 0.03], [-door, 0, Z + 0.03], [-door, dh + 0.9, Z + 0.03], [-D, dh + 0.9, Z + 0.03], white); b.quad([door, 0, Z + 0.03], [D, 0, Z + 0.03], [D, dh + 0.9, Z + 0.03], [door, dh + 0.9, Z + 0.03], white)
  b.quad([-door, dh, Z + 0.03], [door, dh, Z + 0.03], [door, dh + 0.9, Z + 0.03], [-door, dh + 0.9, Z + 0.03], yellow, undefined, 0.5)
  // Sign
  const sw = 6.6, sh = (sw * 2 * 300) / 1536
  b.quad([-sw, 5.6, pz + 0.05], [sw, 5.6, pz + 0.05], [sw, 5.6 + sh, pz + 0.05], [-sw, 5.6 + sh, pz + 0.05], [1, 1, 1], signs.facade, p.day > 0.9 ? 0.55 : 1)
  b.box(0, 5.42, pz + 0.05, sw * 2, 0.07, 0.08, yellow, { glow: 0.7 })
  b.quad([4.3, 1.2, pz + 0.03], [5.9, 1.2, pz + 0.03], [5.9, 3.08, pz + 0.03], [4.3, 3.08, pz + 0.03], [1, 1, 1], signs.hours, 0.8)
  b.quad([-5.8, 1.1, pz + 0.03], [-4.3, 1.1, pz + 0.03], [-4.3, 2.97, pz + 0.03], [-5.8, 2.97, pz + 0.03], [1, 1, 1], signs.promo[1]!, 0.7)
  b.quad([-34, top - 0.78, Z + 0.3], [34, top - 0.78, Z + 0.3], [34, top - 0.78, Z - 6], [-34, top - 0.78, Z - 6], white)

  // Planting, lamps, cars
  const spots = [-31, -24, -17.5, 17.5, 24, 31]
  spots.forEach((x, i) => { b.cyl(x, 0, 24.4, 0.75, 0.42, 12, white); palm(b, x, 0.3, 24.4, 5.2 + (i % 3) * 0.7, i + 3) })
  for (const [x, z] of [[-11, 31], [11, 31], [-11, 46], [11, 46]] as const) { b.cyl(x, 0, z, 0.07, 6.1, 7, rgb('#4b5663')); b.box(x + (x < 0 ? 0.5 : -0.5), 6.05, z, 1.2, 0.09, 0.3, rgb('#4b5663')); b.box(x + (x < 0 ? 0.7 : -0.7), 6.02, z, 0.7, 0.04, 0.24, rgb('#fff1cf'), { glow: lampOn ? 1 : 0.5 }) }
  const paint = ['#e8ebee', '#20262e', '#8d99a6', '#e8ebee', '#274f86', '#b9c1c9', '#6b1f24'].map(rgb)
  let k = 0
  for (const [x, z, yaw] of [[-7.35, 36.6, 0], [-12.75, 36.6, 0], [-15.45, 36.8, Math.PI], [7.35, 36.6, 0], [15.45, 36.5, Math.PI], [18.15, 36.6, 0], [-20.85, 49.6, 0], [12.75, 49.6, Math.PI], [-10.05, 49.6, 0]] as const) car(b, x, z, yaw, paint[k++ % paint.length]!)
  car(b, 9.2, 28.3, Math.PI / 2, rgb('#d0161f'), { uv: signs.taxi })
  // A pair of forgotten carts, naturally
  for (const [x, z] of [[-4.6, 33.4], [22.4, 41]] as const) { b.box(x, 0.45, z, 0.5, 0.42, 0.75, rgb('#aab4be'), { skip: 't' }); b.box(x, 0.95, z + 0.45, 0.54, 0.05, 0.05, blue); b.box(x, 0.12, z, 0.46, 0.03, 0.7, rgb('#8894a0')) }
  // Low skyline
  const r = rand(41)
  for (let i = 0; i < 34; i++) { const a = -2.7 + (i / 33) * 5.4; const R = 95; const h = 6 + r() * 13; const x = Math.sin(a) * R, z = 20 + Math.cos(a) * R; const tone = 0.6 + r() * 0.25; b.at(x, 0, z, a, () => b.box(0, 0, 0, 9 + r() * 6, h, 5, [tone, tone * 0.97, tone * 0.92], { skip: 'dl' })) }

  const mesh = b.build(worldMaterial(signs.texture))
  mesh.renderOrder = 1
  group.add(mesh)
  const sky = new THREE.Mesh(new THREE.SphereGeometry(100, 24, 12), skyMaterial(p.top, p.horizon, p.sun, p.glow, p.stars))
  sky.frustumCulled = false
  sky.renderOrder = 10
  group.add(sky)
  if (lampOn) {
    const cone = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 6).rotateX(-Math.PI / 2), glowMaterial(new THREE.Color(1, 0.9, 0.65), 0.16, true))
    cone.position.set(0, 0.03, Z + 3.4)
    group.add(cone)
  }
  return group
}
