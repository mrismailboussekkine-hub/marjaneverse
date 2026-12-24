import * as THREE from 'three'
import type { TerroirId } from '../core/cart.ts'
import type { SignAtlas } from './atlas.ts'
import { Builder, rgb, type RGB } from './builder.ts'
import { palm, sunBake } from './exterior.ts'
import { glowMaterial, shared, skyMaterial, worldMaterial, zelligeMaterial } from './materials.ts'
import { khatamShape } from './star.ts'

export interface Target { x: number; y: number; z: number; taken: boolean; mesh: THREE.Mesh; marker: THREE.Mesh }
interface Spec {
  top: string; hor: string; glow: string; sun: [number, number, number]; ambient: RGB; light: RGB
  ground: [string, string]; hill: string; far: string; amp: number; snow?: boolean
  fruit: string
}

const SPECS: Record<TerroirId, Spec> = {
  meknes: { top: '#3f86cf', hor: '#e4eee9', glow: '#fff0c2', sun: [0.55, 0.62, -0.4], ambient: [0.52, 0.55, 0.58], light: [0.52, 0.47, 0.36], ground: ['#a8935a', '#8a9a4e'], hill: '#7f9458', far: '#9fb3b0', amp: 1.1, fruit: '#4d5a22' },
  tafilalet: { top: '#4a86c4', hor: '#fbdcb0', glow: '#ffd08a', sun: [-0.6, 0.38, -0.55], ambient: [0.53, 0.5, 0.52], light: [0.58, 0.43, 0.26], ground: ['#d9ab6e', '#a99a55'], hill: '#d98f4c', far: '#e0a468', amp: 0.7, fruit: '#7a3f1c' },
  souss: { top: '#4b93d6', hor: '#f3e3c4', glow: '#ffe2a0', sun: [0.3, 0.7, 0.5], ambient: [0.54, 0.54, 0.55], light: [0.54, 0.46, 0.32], ground: ['#c99a63', '#b5a064'], hill: '#b58a5a', far: '#a9a08e', amp: 1.6, fruit: '#c9a227' },
  atlas: { top: '#2f74bd', hor: '#dcebf5', glow: '#fff8e6', sun: [-0.4, 0.66, 0.3], ambient: [0.52, 0.57, 0.65], light: [0.48, 0.46, 0.4], ground: ['#6f9a4c', '#8fa65c'], hill: '#4d7550', far: '#7d93ab', amp: 1.9, snow: true, fruit: '#4a90c8' },
}

const rand = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const mul = (a: RGB, k: number): RGB => [a[0] * k, a[1] * k, a[2] * k]
const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

export const TERROIR_RADIUS = 25

/** One of the places the products come from. Loaded on first visit, freed on the way out. */
export class TerroirWorld {
  readonly group = new THREE.Group()
  readonly targets: Target[] = []
  readonly trees: { x: number; z: number; r: number }[] = []
  readonly exit = { x: 0, z: 9.4 }
  readonly id: TerroirId
  private readonly spec: Spec
  readonly fog: RGB
  private readonly water: THREE.ShaderMaterial | null = null
  private readonly birds: THREE.Mesh[] = []
  private t = 0

  constructor(id: TerroirId, signs: SignAtlas, zellige: THREE.Texture, light: boolean) {
    this.id = id
    const k = (this.spec = SPECS[id])
    this.fog = rgb(k.hor)
    const sun = new THREE.Vector3(...k.sun).normalize()
    const b = new Builder(sunBake({ ambient: k.ambient, light: k.light, sun }), signs.white)
    const r = rand(id.length * 1013 + id.charCodeAt(0))
    const y = (x: number, z: number) => this.heightAt(x, z)

    // Trees first: the ground needs their shade
    const spots: [number, number][] = []
    const free = (x: number, z: number, d: number) => Math.hypot(x, z - 8) > 5 && spots.every(([a, c]) => Math.hypot(a - x, c - z) > d) && !this.wet(x, z, 1.4)
    if (id === 'meknes') { for (let i = -5; i <= 5; i++) for (let j = -6; j <= 5; j++) { const x = i * 6 + (r() - 0.5) * 1.2, z = j * 6 - 1 + (r() - 0.5) * 1.2; if (free(x, z, 3)) spots.push([x, z]) } }
    else { const n = id === 'tafilalet' ? 62 : id === 'souss' ? 26 : 58; const d = id === 'souss' ? 7 : 3.6; for (let i = 0; i < n * 9 && spots.length < n; i++) { const a = r() * 6.283, q = 4 + Math.sqrt(r()) * 31; const x = Math.cos(a) * q, z = Math.sin(a) * q; if (free(x, z, d)) spots.push([x, z]) } }
    spots.forEach(([x, z], i) => {
      const h = y(x, z)
      if (id === 'meknes') this.olive(b, x, h, z, r, light)
      else if (id === 'tafilalet') palm(b, x, h - 0.1, z, 4.6 + r() * 2.6, i + 11, { fronds: light ? 10 : 14, dates: true })
      else if (id === 'souss') this.argan(b, x, h, z, r, light, i === 2 || i === 6)
      else this.cedar(b, x, h, z, r, light)
      this.trees.push({ x, z, r: id === 'souss' ? 0.55 : 0.4 })
    })

    // Terrain with soft tree shade and paths baked in
    const N = light ? 48 : 84, S = 96
    const ga = rgb(k.ground[0]), gb = rgb(k.ground[1])
    const shadeR = id === 'tafilalet' ? 1.9 : id === 'atlas' ? 1.8 : 2.4
    const near = (x: number, z: number) => { let s = 0; for (const [a, c] of spots) { const d = Math.hypot(a - sun.x * 1.5 - x, c - sun.z * 1.5 - z); if (d < shadeR) s = Math.max(s, 1 - sm(shadeR * 0.35, shadeR, d)) } return s }
    const gridIdx: number[][] = []
    const e = 0.4
    for (let j = 0; j <= N; j++) {
      gridIdx.push([])
      for (let i = 0; i <= N; i++) {
        const x = (i / N - 0.5) * S, z = (j / N - 0.5) * S
        const h = y(x, z)
        const nx = y(x - e, z) - y(x + e, z), nz = y(x, z - e) - y(x, z + e)
        const l = Math.hypot(nx, 2 * e, nz)
        const patch = 0.5 + 0.5 * Math.sin(x * 0.7 + Math.sin(z * 0.5) * 2) * Math.cos(z * 0.6)
        let c = mix(ga, gb, patch * 0.8 + r() * 0.2)
        const path = 1 - sm(0.8, 1.9, Math.abs(x - Math.sin(z * 0.22) * 2.6))
        c = mix(c, mul(ga, 1.16), path * 0.75)
        if (this.wet(x, z, 0.6)) c = mul(id === 'atlas' ? rgb('#8d9488') : ga, 0.72)
        const far = sm(28, 46, Math.hypot(x, z))
        c = mix(c, rgb(k.hill), far)
        c = mul(c, (1 - near(x, z) * 0.46) * (0.95 + r() * 0.1))
        gridIdx[j]!.push(b.vert(x, h, z, nx / l, (2 * e) / l, nz / l, c))
      }
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = gridIdx[j]![i]!, d = gridIdx[j + 1]![i]!; b.tri(a, d, a + 1); b.tri(a + 1, d, d + 1) }

    // Far ridges
    for (let ring = 0; ring < 2; ring++) {
      const R = 64 + ring * 22, seg = 60
      const base = rgb(ring ? k.far : k.hill)
      const H = (i: number) => { const a = (i / seg) * 6.283; const m = id === 'atlas' ? 11 + ring * 13 : id === 'tafilalet' ? 5 + ring * 3 : 6 + ring * 5; return m * (0.55 + 0.3 * Math.sin(a * 3 + ring * 2) + 0.2 * Math.sin(a * 7 + ring) + 0.12 * Math.sin(a * 17)) }
      for (let i = 0; i < seg; i++) {
        const p = (q: number, yy: number) => { const a = (q / seg) * 6.283; return [Math.cos(a) * R, yy, Math.sin(a) * R] }
        const h0 = H(i), h1 = H((i + 1) % seg)
        const c = mix(base, rgb(k.hor), 0.25 + ring * 0.3)
        if (k.snow && ring) { b.quad(p(i + 1, -6), p(i, -6), p(i, h0 * 0.62), p(i + 1, h1 * 0.62), c, undefined, 0.6); b.quad(p(i + 1, h1 * 0.62), p(i, h0 * 0.62), p(i, h0), p(i + 1, h1), rgb('#f6fafe'), undefined, 0.7) }
        else b.quad(p(i + 1, -6), p(i, -6), p(i, h0), p(i + 1, h1), c, undefined, 0.6)
      }
    }

    this.dress(b, r)
    if (id === 'atlas' || id === 'tafilalet') {
      this.water = waterMaterial(k.hor, id === 'atlas' ? '#2f8fae' : '#4f9a92')
      const seg = 60
      const w = new Builder(() => [1, 1, 1])
      for (let i = 0; i < seg; i++) {
        const z0 = -46 + (i / seg) * 92, z1 = -46 + ((i + 1) / seg) * 92
        const a = this.stream(z0), c = this.stream(z1), hw = this.streamHalf(z0), hc = this.streamHalf(z1)
        const yy = (z: number) => this.base(this.stream(z), z) - 0.24
        w.quad([a - hw, yy(z0), z0], [c - hc, yy(z1), z1], [c + hc, yy(z1), z1], [a + hw, yy(z0), z0], [1, 1, 1], { u0: 0, v0: z0, u1: 1, v1: z1 })
      }
      const m = w.build(this.water)
      m.renderOrder = 4
      this.group.add(m)
    }

    const world = b.build(worldMaterial(signs.texture))
    world.renderOrder = 2
    this.group.add(world)

    // The way back
    const z = new Builder(sunBake({ ambient: k.ambient, light: k.light, sun }))
    const ey = y(this.exit.x, this.exit.z)
    z.at(this.exit.x, ey, this.exit.z, Math.PI, () => archFrame(z))
    this.group.add(z.build(zelligeMaterial(zellige)))
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 2.72), glowMaterial(new THREE.Color(0.92, 0.96, 1), 0.9))
    glow.position.set(this.exit.x, ey + 1.36, this.exit.z + 0.02)
    this.group.add(glow)

    const sky = new THREE.Mesh(new THREE.SphereGeometry(100, 24, 14), skyMaterial(new THREE.Color(...rgb(k.top)), new THREE.Color(...rgb(k.hor)), sun, new THREE.Color(...mul(rgb(k.glow), 0.8))))
    sky.frustumCulled = false
    sky.renderOrder = 10
    this.group.add(sky)

    // What there is to gather
    const basket = new Builder(sunBake({ ambient: k.ambient, light: k.light, sun }), signs.white)
    if (id === 'atlas') { basket.lathe(0, 0, 0, [[0.09, 0], [0.19, 0.12], [0.21, 0.26], [0.1, 0.42], [0.075, 0.5], [0.105, 0.56], [0.08, 0.56], [0.05, 0.48]], 14, rgb('#b8653c')); basket.tube([[0.09, 0.5, 0], [0.22, 0.46, 0], [0.24, 0.32, 0], [0.2, 0.24, 0]], 0.018, 6, rgb('#a0522d')); basket.lathe(0, 0.3, 0, [[0.2, 0], [0.19, 0.03]], 14, rgb('#f0e2c8')) }
    else { basket.lathe(0, 0, 0, [[0.2, 0], [0.27, 0.2], [0.29, 0.26], [0.25, 0.26]], 14, rgb('#b98a52')); for (let i = 0; i < 26; i++) { const a = i * 2.4, q = Math.sqrt(i / 26) * 0.23; basket.ball(Math.cos(a) * q, 0.25 + (0.23 - q) * 0.4, Math.sin(a) * q, 0.045, 0.04, 0.055, mul(rgb(k.fruit), 0.8 + (i % 4) * 0.13), 6, 4) } }
    const proto = basket.build(worldMaterial(signs.texture))
    const mk = new THREE.ShapeGeometry(khatamShape(0.17))
    const mm = glowMaterial(new THREE.Color(1, 0.82, 0.12), 0.95)
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i - 2.5) * 0.62 + (r() - 0.5) * 0.2, q = 9 + (i % 3) * 5.2
      let x = Math.cos(a) * q, zz = 4 + Math.sin(a) * q
      for (let n = 0; n < 30 && (this.wet(x, zz, 0.7) || spots.some(([p, c]) => Math.hypot(p - x, c - zz) < 1.15)); n++) { x += 0.45; zz += 0.17 }
      const yy = y(x, zz)
      const mesh = new THREE.Mesh(proto.geometry, proto.material)
      mesh.position.set(x, yy, zz)
      const marker = new THREE.Mesh(mk, mm)
      marker.position.set(x, yy + 1.25, zz)
      this.group.add(mesh, marker)
      this.targets.push({ x, y: yy, z: zz, taken: false, mesh, marker })
    }

    const wing = new THREE.BufferGeometry()
    wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.12, 0, 0, -0.12, 0.55, 0, -0.05, 0, 0, -0.12, 0, 0, 0.12, -0.55, 0, -0.05], 3))
    const wm = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uTime: shared.uTime }, vertexShader: 'uniform float uTime; void main(){ vec3 p = position; p.y += abs(p.x) * sin(uTime * 7. + modelMatrix[3].x) * .7; gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.); }', fragmentShader: 'void main(){ gl_FragColor = vec4(.16,.18,.22,1.); }' })
    for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(wing, wm); m.frustumCulled = false; this.birds.push(m); this.group.add(m) }
  }

  private base(x: number, z: number): number {
    const a = this.spec.amp
    const d = Math.hypot(x, z)
    return a * 0.35 * (Math.sin(x * 0.13 + 1) * Math.cos(z * 0.11) + 0.4 * Math.sin(x * 0.31 + z * 0.23)) * sm(3, 12, Math.hypot(x, z - 8)) + a * 2.6 * sm(26, 46, d)
  }
  private stream(z: number) { return this.id === 'atlas' ? 6.5 + Math.sin(z * 0.16) * 2.4 : -6 + Math.sin(z * 0.1) * 0.7 }
  private streamHalf(z: number) { return this.id === 'atlas' ? 1.0 + 1.7 * Math.exp(-((z + 6) ** 2) / 22) : 0.75 }
  wet(x: number, z: number, margin = 0) { return (this.id === 'atlas' || this.id === 'tafilalet') && Math.abs(x - this.stream(z)) < this.streamHalf(z) + margin }
  heightAt(x: number, z: number): number {
    const h = this.base(x, z)
    if (this.id !== 'atlas' && this.id !== 'tafilalet') return h
    const d = Math.abs(x - this.stream(z)), w = this.streamHalf(z)
    return h - 0.5 * (1 - sm(w * 0.7, w + 0.55, d))
  }

  private olive(b: Builder, x: number, y: number, z: number, r: () => number, light: boolean) {
    const t = rgb('#7d6a55')
    b.tube([[x, y - 0.1, z], [x + (r() - 0.5) * 0.4, y + 0.6, z + (r() - 0.5) * 0.4], [x + (r() - 0.5) * 0.7, y + 1.5, z + (r() - 0.5) * 0.7]], (q) => 0.28 - q * 0.12, 7, t)
    const n = light ? 4 : 8
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + r(), q = i === 0 ? 0 : 0.75 + r() * 0.5; const g = mix(rgb('#6f8452'), rgb('#9aa97a'), r()); b.ball(x + Math.cos(a) * q, y + 2.05 + r() * 0.75, z + Math.sin(a) * q, 0.7 + r() * 0.35, 0.55 + r() * 0.25, 0.7 + r() * 0.35, g, light ? 6 : 8, light ? 4 : 5) }
  }
  private argan(b: Builder, x: number, y: number, z: number, r: () => number, light: boolean, goats: boolean) {
    const t = rgb('#84705a')
    const limbs = 4
    b.tube([[x, y - 0.1, z], [x + 0.1, y + 0.9, z - 0.06]], (q) => 0.36 - q * 0.08, 8, t)
    for (let i = 0; i < limbs; i++) {
      const a = (i / limbs) * 6.28 + r()
      const ex = x + Math.cos(a) * 1.9, ez = z + Math.sin(a) * 1.9, ey = y + 2.0 + r() * 0.5
      b.tube([[x + 0.1, y + 0.8, z], [x + Math.cos(a) * 0.9, y + 1.45, z + Math.sin(a) * 0.9], [ex, ey, ez]], (q) => 0.21 - q * 0.12, 6, t)
      for (let j = 0; j < (light ? 2 : 4); j++) b.ball(ex + (r() - 0.5) * 1.5, ey + 0.35 + r() * 0.55, ez + (r() - 0.5) * 1.5, 0.75 + r() * 0.4, 0.38 + r() * 0.2, 0.75 + r() * 0.4, mix(rgb('#6d7f43'), rgb('#94994f'), r()), light ? 6 : 8, light ? 4 : 5)
      if (goats && i < 3) this.goat(b, x + Math.cos(a) * 1.15, y + 1.72, z + Math.sin(a) * 1.15, a + 1.2, r)
    }
  }
  /** They really do climb. */
  private goat(b: Builder, x: number, y: number, z: number, yaw: number, r: () => number) {
    const c = [rgb('#f1ece2'), rgb('#3a2c24'), rgb('#a0785a')][Math.floor(r() * 3)]!
    b.at(x, y, z, yaw, () => {
      b.ball(0, 0.42, 0, 0.17, 0.18, 0.32, c, 8, 6)
      b.ball(0, 0.68, 0.36, 0.085, 0.1, 0.15, c, 8, 5)
      b.tube([[0, 0.5, 0.24], [0, 0.66, 0.33]], 0.08, 6, c)
      for (const s of [-1, 1]) { b.tube([[s * 0.04, 0.75, 0.3], [s * 0.07, 0.88, 0.24], [s * 0.09, 0.93, 0.14]], (q) => 0.022 - q * 0.014, 5, rgb('#6b5a48')); b.ball(s * 0.11, 0.7, 0.28, 0.06, 0.02, 0.035, c, 5, 3); for (const q of [-0.2, 0.2]) b.tube([[s * 0.1, 0.35, q], [s * 0.1, 0.0, q]], 0.032, 5, mul(c, 0.85)) }
      b.tube([[0, 0.52, -0.3], [0, 0.62, -0.38]], 0.03, 5, c)
    })
  }
  private cedar(b: Builder, x: number, y: number, z: number, r: () => number, light: boolean) {
    const h = 5 + r() * 4
    b.cyl(x, y - 0.1, z, 0.24, h * 0.5, 7, rgb('#6e5544'), 0.14)
    const n = light ? 4 : 6
    for (let i = 0; i < n; i++) { const t = i / n; const R = (1 - t) * 1.75 + 0.35; b.lathe(x + (r() - 0.5) * 0.12, y + 1.1 + t * (h - 1.3), z + (r() - 0.5) * 0.12, [[0, -0.08], [R, 0], [R * 0.82, 0.12], [0.08, (h / n) * 1.1]], light ? 7 : 9, mix(rgb('#2f6048'), rgb('#4f8262'), t * 0.7 + r() * 0.3)) }
  }

  private dress(b: Builder, r: () => number) {
    const y = (x: number, z: number) => this.heightAt(x, z)
    const stone = rgb('#b9b1a2')
    const wall = (x0: number, z0: number, x1: number, z1: number) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.55); for (let i = 0; i < n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; b.at(x, y(x, z) - 0.05, z, r(), () => b.box(0, 0, 0, 0.5 + r() * 0.2, 0.42 + r() * 0.18, 0.4, mul(stone, 0.8 + r() * 0.3), { skip: 'd' })) } }
    if (this.id === 'meknes') {
      wall(-13, 11, -3.5, 13); wall(3.5, 13, 14, 11)
      const hx = -16, hz = -9, h = y(hx, hz)
      b.at(hx, h - 0.2, hz, 0.6, () => { b.box(0, 0, 0, 6, 3.2, 4.4, rgb('#f4efe4')); b.box(0, 3.2, 0, 6.2, 0.18, 4.6, rgb('#c9774c')); b.box(3.02, 0, 0, 0.05, 2.1, 1.1, rgb('#0f7a4b')); for (const q of [-1.4, 1.4]) b.box(3.02, 1.4, q, 0.05, 0.8, 0.6, rgb('#0055a6')); b.box(-4.2, 0, 0.6, 2.4, 2.2, 3, rgb('#ece4d4')) })
      const mx = -10.6, mz = -5, mh = y(mx, mz)
      b.cyl(mx, mh, mz, 1.0, 0.45, 18, stone); b.at(mx, mh + 0.45, mz, 0.5, () => { b.tube([[-0.14, 0.5, 0.45], [0.14, 0.5, 0.45]], 0.5, 16, mul(stone, 0.86)); b.box(0, 0.45, 0.2, 0.09, 0.09, 1.7, rgb('#7d5a3c')) })
      this.trees.push({ x: hx, z: hz, r: 3.8 }, { x: mx, z: mz, r: 1.2 })
      const ly = y(3.4, -3)
      for (const s of [-0.2, 0.2]) b.tube([[3.4 + s, ly, -2.2], [3.4 + s * 0.6, ly + 2.4, -3.2]], 0.03, 5, rgb('#a07a4c'))
      for (let i = 1; i < 7; i++) b.box(3.4, ly + i * 0.34, -2.2 - i * 0.142, 0.36, 0.03, 0.03, rgb('#a07a4c'))
    } else if (this.id === 'tafilalet') {
      const mud = rgb('#c98a56')
      for (const [x, z, w, h, d] of [[-17, -10, 7, 5, 6], [-13.4, -13.4, 2.4, 8, 2.4], [-20.8, -6.8, 2.4, 7.4, 2.4], [15, -14, 6, 4.2, 5], [18, -11, 2.2, 6.8, 2.2]] as const) {
        const g = y(x, z) - 0.3
        b.box(x, g, z, w, h, d, mul(mud, 0.95 + r() * 0.12), { skip: 'd' })
        for (let i = 0; i < Math.floor(w / 0.8); i++) for (const s of [1, -1]) b.box(x - w / 2 + 0.4 + i * 0.8, g + h, z + s * (d / 2 - 0.15), 0.36, 0.42, 0.3, mud, { skip: 'd' })
        for (let j = 0; j < Math.floor(h / 1.7); j++) for (let i = 0; i < Math.max(1, Math.floor(w / 1.6)); i++) b.box(x - w / 2 + 0.8 + i * 1.6, g + 1.5 + j * 1.6, z + d / 2 + 0.01, 0.28, 0.55, 0.02, rgb('#5a3520'), { skip: 'bd' })
        this.trees.push({ x, z, r: Math.max(w, d) * 0.62 })
      }
      for (let i = 0; i < 90; i++) { const z = -30 + r() * 60, s = r() < 0.5 ? 1 : -1, x = this.stream(z) + s * (1.0 + r() * 0.9), h = y(x, z), g = mix(rgb('#6f9a3e'), rgb('#9ab854'), r()); for (let k = 0; k < 3; k++) { const a = r() * 6.28, l = 0.25 + r() * 0.3; b.quad([x, h, z], [x + 0.05, h, z + 0.03], [x + Math.cos(a) * 0.16, h + l, z + Math.sin(a) * 0.16], [x + Math.cos(a) * 0.16, h + l, z + Math.sin(a) * 0.16], g); b.quad([x + 0.05, h, z + 0.03], [x, h, z], [x + Math.cos(a) * 0.16, h + l, z + Math.sin(a) * 0.16], [x + Math.cos(a) * 0.16, h + l, z + Math.sin(a) * 0.16], g) } }
      const pz = -2.5, px = this.stream(pz), py = this.base(px, pz)
      b.box(px, py - 0.02, pz, 2.6, 0.12, 0.9, rgb('#8a6440'))
    } else if (this.id === 'souss') {
      for (let i = 0; i < 70; i++) { const a = r() * 6.28, q = 3.5 + r() * 26, x = Math.cos(a) * q, z = Math.sin(a) * q; b.ball(x, y(x, z), z, 0.12 + r() * 0.24, 0.1 + r() * 0.14, 0.12 + r() * 0.24, mul(rgb('#c0a27e'), 0.8 + r() * 0.35), 6, 4) }
      // The cooperative's shade, with a hand mill under it
      const hx = -9.5, hz = -4.5, h = y(hx, hz)
      for (const [dx, dz] of [[-1.8, -1.3], [1.8, -1.3], [-1.8, 1.3], [1.8, 1.3]] as const) b.cyl(hx + dx, h - 0.2, hz + dz, 0.06, 2.5, 6, rgb('#8a6440'))
      for (let i = 0; i < 8; i++) for (const s of [1, -1]) { const x0 = hx - 2.1 + i * 0.525; const q = [[x0, h + 2.25, hz + 1.6], [x0 + 0.525, h + 2.25, hz + 1.6], [x0 + 0.525, h + 2.42, hz - 1.6], [x0, h + 2.42, hz - 1.6]]; b.quad(...((s > 0 ? q : [q[1]!, q[0]!, q[3]!, q[2]!]) as [number[], number[], number[], number[]]), i % 2 ? rgb('#c5304a') : rgb('#f2e6cf')) }
      b.cyl(hx, h, hz, 0.42, 0.24, 14, stone); b.cyl(hx, h + 0.24, hz, 0.3, 0.2, 14, mul(stone, 0.85)); b.tube([[hx + 0.18, h + 0.44, hz], [hx + 0.18, h + 0.72, hz]], 0.025, 6, rgb('#7d5a3c'))
      this.goat(b, 5.5, y(5.5, 1), 1, 2.2, r); this.goat(b, 7.2, y(7.2, -1), -1, -0.8, r)
    } else {
      for (let i = 0; i < 90; i++) { const z = -32 + r() * 62, s = r() < 0.5 ? 1 : -1, x = this.stream(z) + s * (this.streamHalf(z) + r() * 0.9 - 0.1), q = 0.16 + r() * 0.38; b.ball(x, y(x, z) + 0.02, z, q, q * 0.7, q * (0.8 + r() * 0.4), mul(rgb('#a9b0b4'), 0.75 + r() * 0.35), 7, 5) }
      const bz = 1.5, bx = this.stream(bz), by = this.base(bx, bz) + 0.12
      for (let i = 0; i < 13; i++) b.box(bx - 2.1 + i * 0.35, by + 0.18 * Math.sin((i / 12) * Math.PI), bz, 0.31, 0.07, 1.5, mul(rgb('#a07a4c'), 0.85 + r() * 0.25))
      for (const s of [-0.72, 0.72]) b.tube([[bx - 2.1, by + 0.75, bz + s], [bx, by + 1.0, bz + s], [bx + 2.1, by + 0.75, bz + s]], 0.04, 6, rgb('#8a6440'))
      for (let i = 0; i < 80; i++) { const a = r() * 6.28, q = 3 + r() * 22, x = Math.cos(a) * q, z = Math.sin(a) * q; if (this.wet(x, z, 0.4)) continue; b.ball(x, y(x, z) + 0.17, z, 0.05, 0.035, 0.05, [rgb('#ffd94a'), rgb('#f4f4f4'), rgb('#d86a9a')][i % 3]!, 5, 3); b.cyl(x, y(x, z), z, 0.008, 0.16, 3, rgb('#5c8a3c')) }
    }
  }

  update(dt: number, cam: THREE.Vector3) {
    this.t += dt
    if (this.water) this.water.uniforms.uTime!.value = this.t
    for (const t of this.targets) {
      if (t.taken) {
        if (t.mesh.visible) { t.mesh.position.y += dt * 1.6; t.mesh.scale.multiplyScalar(Math.max(0, 1 - dt * 3.4)); if (t.mesh.scale.x < 0.08) t.mesh.visible = false }
        continue
      }
      t.marker.position.y = t.y + 1.2 + Math.sin(this.t * 2 + t.x) * 0.07
      t.marker.rotation.y = Math.atan2(cam.x - t.x, cam.z - t.z)
      t.marker.rotation.z = this.t * 0.6
    }
    this.birds.forEach((m, i) => { const a = this.t * 0.12 + i * 0.28 + Math.sin(i * 3) * 0.2; const R = 26 + (i % 3) * 3; m.position.set(Math.cos(a) * R, 15 + Math.sin(this.t * 0.4 + i) + (i % 2), Math.sin(a) * R - 6); m.rotation.y = -a })
  }

  take(t: Target) { t.taken = true; t.marker.visible = false }

  dispose() {
    this.group.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose() } })
  }
}

function archFrame(z: Builder) {
  const a0 = 0.35, cy = 1.75, N = 18
  const inner: number[][] = [[0.86, 0, 0.12]], outer: number[][] = [[1.55, 0, 0.12]]
  for (let i = 0; i <= N; i++) { const t = -a0 + (i / N) * (Math.PI + a0 * 2); inner.push([Math.cos(t), cy + Math.sin(t), 0.12]); outer.push([Math.max(-1.55, Math.min(1.55, Math.cos(t) * 2.4)), Math.max(0, Math.min(3.2, cy + Math.sin(t) * 2.2)), 0.12]) }
  inner.push([-0.86, 0, 0.12]); outer.push([-1.55, 0, 0.12])
  for (const side of [1, -1]) for (let i = 0; i < inner.length - 1; i++) {
    const v = (q: number[]) => z.vert(q[0]!, q[1]!, side * q[2]!, 0, 0, side, [1, 1, 1], q[0]! / 0.62, q[1]! / 0.62)
    const A = v(inner[i]!), B = v(outer[i]!), C = v(outer[i + 1]!), D = v(inner[i + 1]!)
    if (side > 0) { z.tri(A, B, C); z.tri(A, C, D) } else { z.tri(A, C, B); z.tri(A, D, C) }
  }
  z.box(-1.6, 0, 0, 0.1, 3.2, 0.3, [0.95, 0.92, 0.84]); z.box(1.6, 0, 0, 0.1, 3.2, 0.3, [0.95, 0.92, 0.84]); z.box(0, 3.2, 0, 3.3, 0.1, 0.32, [0.95, 0.92, 0.84])
}

function waterMaterial(sky: string, deep: string) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uSky: { value: new THREE.Vector3(...rgb(sky)) }, uDeep: { value: new THREE.Vector3(...rgb(deep)) }, uFog: shared.uFog, uFogRange: shared.uFogRange },
    vertexShader: 'varying vec3 vP; varying vec2 vUv; varying float vD; void main(){ vP = position; vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.); vD = -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float uTime; uniform vec3 uSky, uDeep; varying vec3 vP; varying vec2 vUv; varying float vD;
      void main(){ vec3 v = normalize(cameraPosition - vP);
        float a = sin(vP.x*5.+uTime*1.3+sin(vP.z*3.+uTime*.7)*1.4) , b = sin(vP.z*6.5 - uTime*2.6 + sin(vP.x*4.)*1.7);
        vec3 n = normalize(vec3(a*.09, 1., b*.11)); float f = pow(1. - max(dot(n, v), 0.), 2.4);
        vec3 c = mix(uDeep, uSky, .22 + .7*f); c += smoothstep(.93, 1., a*b) * .35;
        float e = min(vUv.x, 1.-vUv.x); c = mix(c, vec3(.93,.97,.98), (1.-smoothstep(.0,.07+.02*a, e))*.5);
        gl_FragColor = vec4(mix(c, uSky, smoothstep(30., 60., vD)*.7), 1.); }`,
    side: THREE.DoubleSide,
  })
}
