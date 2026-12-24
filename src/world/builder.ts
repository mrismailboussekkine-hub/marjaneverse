import * as THREE from 'three'

export type RGB = readonly [number, number, number]
/** Light arriving at a point for a given normal. Evaluated once, on the CPU, at build time. */
export type Bake = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => RGB
export interface UvRect { u0: number; v0: number; u1: number; v1: number }

export const rgb = (hex: string): RGB => {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

/** Accumulates static geometry into one draw call. Lighting ends up in vertex colours. */
export class Builder {
  private pos: number[] = []
  private col: number[] = []
  private uv: number[] = []
  private idx: number[] = []
  private readonly bake: Bake
  /** Texel used by untextured faces; points at white in the atlas. */
  private readonly white: readonly [number, number]
  private readonly m = new THREE.Matrix4()
  private hasM = false
  private readonly v = new THREE.Vector3()
  private readonly n = new THREE.Vector3()

  constructor(bake: Bake, white: readonly [number, number] = [0, 0]) {
    this.bake = bake
    this.white = white
  }

  get empty() { return this.idx.length === 0 }

  /** Everything added inside fn is moved by the transform. */
  at(x: number, y: number, z: number, yaw: number, fn: () => void, pitch = 0) {
    const prev = this.hasM ? this.m.clone() : null
    const local = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ')).setPosition(x, y, z)
    this.m.copy(prev ? prev.multiply(local) : local)
    const restore = prev ? this.m.clone().multiply(local.clone().invert()) : null
    this.hasM = true
    fn()
    if (restore) this.m.copy(restore)
    else this.hasM = false
  }

  vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, c: RGB, u = this.white[0], v = this.white[1], glow = 0): number {
    const { v: p, n } = this
    p.set(x, y, z)
    n.set(nx, ny, nz)
    if (this.hasM) {
      p.applyMatrix4(this.m)
      n.transformDirection(this.m)
    }
    const l = this.bake(p.x, p.y, p.z, n.x, n.y, n.z)
    this.pos.push(p.x, p.y, p.z)
    for (let i = 0; i < 3; i++) this.col.push(Math.min(255, Math.max(0, Math.round(c[i]! * (l[i]! + (1 - l[i]!) * glow) * 255))))
    this.uv.push(u, v)
    return this.pos.length / 3 - 1
  }

  tri(a: number, b: number, c: number) { this.idx.push(a, b, c) }

  /** Corners counter-clockwise from bottom-left as seen from the front. */
  quad(a: number[], b: number[], c: number[], d: number[], color: RGB, uv?: UvRect, glow = 0) {
    const ux = b[0]! - a[0]!, uy = b[1]! - a[1]!, uz = b[2]! - a[2]!
    const vx = d[0]! - a[0]!, vy = d[1]! - a[1]!, vz = d[2]! - a[2]!
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx
    const l = Math.hypot(nx, ny, nz) || 1
    nx /= l; ny /= l; nz /= l
    const put = (p: number[], u?: number, v?: number) => this.vert(p[0]!, p[1]!, p[2]!, nx, ny, nz, color, u, v, glow)
    const i = put(a, uv?.u0, uv?.v0)
    put(b, uv?.u1, uv?.v0)
    put(c, uv?.u1, uv?.v1)
    put(d, uv?.u0, uv?.v1)
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }

  /** Quad split into a grid so baked light can vary across it. */
  grid(a: number[], b: number[], c: number[], d: number[], nu: number, nv: number, color: RGB, uv?: UvRect) {
    const lerp = (p: number[], q: number[], t: number) => p.map((x, i) => x + (q[i]! - x) * t)
    for (let i = 0; i < nu; i++) {
      for (let j = 0; j < nv; j++) {
        const q = (s: number, t: number) => lerp(lerp(a, b, s), lerp(d, c, s), t)
        const s0 = i / nu, s1 = (i + 1) / nu, t0 = j / nv, t1 = (j + 1) / nv
        const r = uv && {
          u0: uv.u0 + (uv.u1 - uv.u0) * s0, u1: uv.u0 + (uv.u1 - uv.u0) * s1,
          v0: uv.v0 + (uv.v1 - uv.v0) * t0, v1: uv.v0 + (uv.v1 - uv.v0) * t1,
        }
        this.quad(q(s0, t0), q(s1, t0), q(s1, t1), q(s0, t1), color, r)
      }
    }
  }

  /** Box resting on y; skip lists faces nobody will see. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: RGB, opt: { skip?: string; front?: UvRect; top?: RGB; glow?: number } = {}) {
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, y1 = y + h
    const s = opt.skip ?? ''
    const g = opt.glow ?? 0
    if (!s.includes('f')) this.quad([x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1], opt.front ? [1, 1, 1] : color, opt.front, g)
    if (!s.includes('b')) this.quad([x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0], color, undefined, g)
    if (!s.includes('r')) this.quad([x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1], color, undefined, g)
    if (!s.includes('l')) this.quad([x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0], color, undefined, g)
    if (!s.includes('t')) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], opt.top ?? color, undefined, g)
    if (!s.includes('d')) this.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], color, undefined, g)
  }

  /** Surface of revolution; profile is [radius, y] from bottom to top. */
  lathe(x: number, y: number, z: number, profile: readonly (readonly [number, number, RGB?])[], seg: number, color: RGB, glow = 0) {
    for (let i = 0; i < profile.length - 1; i++) {
      const [r0, y0, c0] = profile[i]!
      const [r1, y1] = profile[i + 1]!
      const l = Math.hypot(r1 - r0, y1 - y0) || 1
      const nr = (y1 - y0) / l
      const ny = (r0 - r1) / l
      const col = c0 ?? color
      const base = this.pos.length / 3
      for (let k = 0; k <= seg; k++) {
        const a = (k / seg) * Math.PI * 2
        const s = Math.sin(a), c = Math.cos(a)
        this.vert(x + s * r0, y + y0, z + c * r0, s * nr, ny, c * nr, col, undefined, undefined, glow)
        this.vert(x + s * r1, y + y1, z + c * r1, s * nr, ny, c * nr, col, undefined, undefined, glow)
      }
      for (let k = 0; k < seg; k++) {
        const p = base + k * 2
        if (r0 > 1e-4) this.idx.push(p, p + 2, p + 1)
        if (r1 > 1e-4) this.idx.push(p + 1, p + 2, p + 3)
      }
    }
  }

  cyl(x: number, y: number, z: number, r: number, h: number, seg: number, color: RGB, r2 = r) {
    this.lathe(x, y, z, [[r, 0], [r2, h], [0, h]], seg, color)
  }

  /** Tube along a polyline. */
  tube(path: readonly (readonly [number, number, number])[], r: number | ((t: number) => number), seg: number, color: RGB) {
    const P = path.map((p) => new THREE.Vector3(...p))
    const up = new THREE.Vector3()
    const side = new THREE.Vector3()
    const dir = new THREE.Vector3()
    const base = this.pos.length / 3
    P.forEach((p, i) => {
      dir.subVectors(P[Math.min(i + 1, P.length - 1)]!, P[Math.max(i - 1, 0)]!).normalize()
      up.set(0, 1, 0)
      if (Math.abs(dir.y) > 0.95) up.set(1, 0, 0)
      side.crossVectors(dir, up).normalize()
      up.crossVectors(side, dir)
      const rr = typeof r === 'number' ? r : r(i / (P.length - 1))
      for (let k = 0; k <= seg; k++) {
        const a = (k / seg) * Math.PI * 2
        const nx = side.x * Math.cos(a) + up.x * Math.sin(a)
        const ny = side.y * Math.cos(a) + up.y * Math.sin(a)
        const nz = side.z * Math.cos(a) + up.z * Math.sin(a)
        this.vert(p.x + nx * rr, p.y + ny * rr, p.z + nz * rr, nx, ny, nz, color)
      }
    })
    for (let i = 0; i < P.length - 1; i++) {
      for (let k = 0; k < seg; k++) {
        const a = base + i * (seg + 1) + k
        const b = a + seg + 1
        this.idx.push(a, b, a + 1, a + 1, b, b + 1)
      }
    }
  }

  ball(x: number, y: number, z: number, rx: number, ry: number, rz: number, color: RGB, seg = 8, rings = 6) {
    const base = this.pos.length / 3
    for (let j = 0; j <= rings; j++) {
      const t = (j / rings) * Math.PI
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * Math.PI * 2
        const nx = Math.sin(t) * Math.sin(a), ny = -Math.cos(t), nz = Math.sin(t) * Math.cos(a)
        this.vert(x + nx * rx, y + ny * ry, z + nz * rz, nx, ny, nz, color)
      }
    }
    for (let j = 0; j < rings; j++) {
      for (let i = 0; i < seg; i++) {
        const a = base + j * (seg + 1) + i
        const b = a + seg + 1
        if (j > 0) this.idx.push(a, a + 1, b)
        if (j < rings - 1) this.idx.push(a + 1, b + 1, b)
      }
    }
  }

  build(material: THREE.Material): THREE.Mesh {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('aCol', new THREE.BufferAttribute(new Uint8Array(this.col), 3, true))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    const count = this.pos.length / 3
    g.setIndex(new THREE.BufferAttribute(count > 65535 ? new Uint32Array(this.idx) : new Uint16Array(this.idx), 1))
    g.computeBoundingSphere()
    this.pos = []; this.col = []; this.uv = []; this.idx = []
    const mesh = new THREE.Mesh(g, material)
    mesh.matrixAutoUpdate = false
    return mesh
  }
}
