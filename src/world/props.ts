import * as THREE from 'three'
import { Builder, rgb, type Bake, type RGB } from './builder.ts'
import type { SignAtlas } from './atlas.ts'
import { shared, worldMaterial } from './materials.ts'
import { khatamShape } from './star.ts'

const studio: Bake = (_x, y, _z, nx, ny, nz) => { const l = 0.66 + 0.22 * ny + 0.1 * nz + 0.05 * nx + Math.min(0.06, y * 0.05); return [l, l, l] }

/** The visitor's trolley. Origin on the floor under the handle, facing -z. */
export function buildCart(signs: SignAtlas): THREE.Mesh {
  const b = new Builder(studio, signs.white)
  const wire = rgb('#b9c3cc'), blue = rgb('#0055a6'), dark = rgb('#39434f'), yellow = rgb('#ffd21f')
  const z0 = -0.12, z1 = -0.98
  const bar = (p: [number, number, number][], r = 0.007, c: RGB = wire) => b.tube(p, r, 5, c)
  const half = (z: number, y: number) => { const t = (z - z0) / (z1 - z0); return 0.29 - 0.05 * t - (0.96 - y) * 0.07 }
  const yb = 0.52, yt = 0.96
  // Rims
  for (const [y, r] of [[yt, 0.012], [0.82, 0.005], [0.67, 0.005], [yb, 0.009]] as const) {
    const a = half(z0, y), c = half(z1, y)
    bar([[-a, y, z0], [-c, y, z1], [c, y, z1], [a, y, z0], [-a, y, z0]], r)
  }
  for (let i = 0; i <= 9; i++) { const z = z0 + ((z1 - z0) * i) / 9; for (const s of [-1, 1]) bar([[s * half(z, yb), yb, z], [s * half(z, yt), yt, z]], 0.0045) }
  for (let i = -3; i <= 3; i++) { const k = i / 3.5; bar([[half(z1, yb) * k, yb, z1], [half(z1, yt) * k, yt, z1]], 0.0045); bar([[half(z0, yb) * k, yb, z0], [half(z1, yb) * k, yb, z1]], 0.0045) }
  // Handle with the brand on it
  bar([[-0.3, 1.03, 0.02], [0.3, 1.03, 0.02]], 0.021, blue)
  for (const s of [-1, 1]) { bar([[s * 0.29, 0.96, z0], [s * 0.3, 1.03, 0.02]], 0.011, dark); b.at(s * 0.305, 1.03, 0.02, 0, () => b.box(0, -0.025, 0, 0.03, 0.05, 0.05, yellow)); bar([[s * 0.26, 0.52, -0.16], [s * 0.25, 0.14, -0.04]], 0.011, dark); bar([[s * 0.22, 0.14, -0.04], [s * 0.2, 0.14, -0.86]], 0.011, dark) }
  b.at(0, 1.012, 0.043, 0, () => b.quad([-0.12, 0, 0.0], [0.12, 0, 0.0], [0.12, 0.047, 0.0], [-0.12, 0.047, 0.0], [1, 1, 1], signs.facade, 0.5), -0.6)
  for (const [x, z] of [[-0.24, -0.06], [0.24, -0.06], [-0.2, -0.84], [0.2, -0.84]] as const) b.tube([[x - 0.015, 0.06, z], [x + 0.015, 0.06, z]], 0.06, 9, dark)
  return b.build(worldMaterial(signs.texture))
}

/** Where the n-th article rests in the basket. */
export function basketSpot(w: number, h: number, d: number, fill: { x: number; z: number; row: number; y: number; top: number }): THREE.Vector3 {
  const W = 0.44, D = 0.76
  if (fill.x + w > W) { fill.x = 0; fill.z += fill.row + 0.006; fill.row = 0 }
  if (fill.z + d > D) { fill.x = 0; fill.z = 0; fill.row = 0; fill.y += fill.top * 0.82; fill.top = 0 }
  const p = new THREE.Vector3(-W / 2 + fill.x + w / 2, 0.535 + fill.y, -0.93 + fill.z + d / 2)
  fill.x += w + 0.004; fill.row = Math.max(fill.row, d); fill.top = Math.max(fill.top, h)

  return p
}

/** Mimoun, who works here. Curled up on the flour sacks. */
export function buildCat(white: readonly [number, number], tex: THREE.Texture): { group: THREE.Group; body: THREE.Mesh; tail: THREE.Mesh } {
  const mat = worldMaterial(tex)
  const g = rgb('#d9883a'), l = rgb('#f3d3a6'), st = rgb('#b3662a'), k = rgb('#2a1a14')
  const b = new Builder(studio, white)
  b.ball(0, 0.1, 0, 0.23, 0.12, 0.15, g, 14, 8)
  for (const x of [-0.12, -0.03, 0.06]) b.ball(x, 0.135, 0, 0.022, 0.092, 0.142, st, 8, 6)
  b.ball(0.2, 0.13, 0.07, 0.088, 0.078, 0.08, g, 12, 8)
  b.ball(0.255, 0.112, 0.1, 0.038, 0.03, 0.036, l, 8, 6)
  b.ball(0.288, 0.122, 0.112, 0.01, 0.008, 0.01, rgb('#c86a6a'), 6, 4)
  for (const [x, z] of [[0.17, 0.02], [0.2, 0.125]] as const) b.lathe(x, 0.18, z, [[0.034, 0], [0.018, 0.034], [0, 0.066]], 6, g)
  for (const [x, z] of [[0.27, 0.058], [0.232, 0.142]] as const) b.box(x, 0.146, z, 0.016, 0.004, 0.016, k)
  b.tube([[0.1, 0.03, 0.13], [0.2, 0.025, 0.17], [0.27, 0.03, 0.17]], 0.028, 7, l)
  const body = b.build(mat)
  body.matrixAutoUpdate = true
  const t = new Builder(studio, white)
  t.tube([[-0.18, 0.05, 0.03], [-0.25, 0.035, 0.12], [-0.17, 0.03, 0.2], [-0.03, 0.03, 0.21]], (x) => 0.03 - x * 0.012, 7, st)
  const tail = t.build(mat)
  tail.matrixAutoUpdate = true
  const group = new THREE.Group()
  group.add(body, tail)
  return { group, body, tail }
}

/** Stars laid on the floor that lead the way. One instanced draw. */
export class GuidePath {
  readonly mesh: THREE.InstancedMesh
  private readonly max = 72
  constructor() {
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uTime: shared.uTime },
      vertexShader: 'varying float vI; void main(){ vI = float(gl_InstanceID); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position,1.); }',
      fragmentShader: 'uniform float uTime; varying float vI; void main(){ float p = .5 + .5 * sin(uTime * 4. - vI * .55); gl_FragColor = vec4(mix(vec3(0.,.33,.65), vec3(1.,.82,.12), p), .55 + .4 * p); }',
    })
    this.mesh = new THREE.InstancedMesh(new THREE.ShapeGeometry(khatamShape(0.17)).rotateX(-Math.PI / 2), mat, this.max)
    this.mesh.frustumCulled = false
    this.mesh.count = 0
    this.mesh.renderOrder = 6
  }
  set(path: { x: number; z: number }[]): number {
    const m = new THREE.Matrix4()
    let n = 0, carry = 0.7, len = 0
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1]!, b = path[i]!
      const d = Math.hypot(b.x - a.x, b.z - a.z)
      len += d
      const yaw = Math.atan2(b.x - a.x, b.z - a.z)
      for (; carry < d && n < this.max; carry += 0.75) {
        m.makeRotationY(yaw).setPosition(a.x + ((b.x - a.x) * carry) / d, 0.012, a.z + ((b.z - a.z) * carry) / d)
        this.mesh.setMatrixAt(n++, m)
      }
      carry -= d
    }
    this.mesh.count = n
    this.mesh.instanceMatrix.needsUpdate = true
    return len
  }
}

export interface WindowLook { top: string; hor: string; hill: string; ground: string; tree: string; trunk: string; sun: [number, number]; kind: 0 | 1 }

/**
 * A door you can see through: the landscape behind the arch is evaluated per pixel from the view
 * ray, with real parallax between tree rows, so the arch reads as an opening and not as a poster.
 */
export function portalWindow(k: WindowLook, yaw: number): THREE.Mesh {
  const g = new THREE.BufferGeometry()
  const N = 20, a0 = 0.35, cy = 1.75
  const pos: number[] = [0, 1.2, 0]
  const ring: [number, number][] = [[-0.86, 0], [0.86, 0]]
  for (let i = 0; i <= N; i++) { const t = -a0 + (i / N) * (Math.PI + 2 * a0); ring.push([Math.cos(t), cy + Math.sin(t)]) }
  for (const [x, y] of ring) pos.push(x, y, 0)
  const idx: number[] = []
  for (let i = 1; i <= ring.length; i++) idx.push(0, i, i === ring.length ? 1 : i + 1)
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  const col = (h: string) => ({ value: new THREE.Vector3(...rgb(h)) })
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTop: col(k.top), uHor: col(k.hor), uHill: col(k.hill), uGr: col(k.ground), uTree: col(k.tree), uTrunk: col(k.trunk), uSun: { value: new THREE.Vector2(...k.sun) }, uYaw: { value: yaw }, uKind: { value: k.kind }, uTime: shared.uTime },
    vertexShader: 'varying vec3 vW; varying vec3 vL; void main(){ vL = position; vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vW; varying vec3 vL; uniform vec3 uTop,uHor,uHill,uGr,uTree,uTrunk; uniform vec2 uSun; uniform float uYaw,uKind,uTime;
      float h(float n){ return fract(sin(n*91.17)*4375.5); }
      void main(){
        vec3 d = normalize(vW - cameraPosition); float c = cos(uYaw), s = sin(uYaw);
        d = vec3(c*d.x - s*d.z, d.y, s*d.x + c*d.z); float f = max(-d.z, .05);
        float az = d.x / f, el = d.y / f;
        vec3 col = mix(uHor, uTop, clamp(el*1.6, 0., 1.));
        float sd = length(vec2(az, el) - uSun); col += vec3(1.,.9,.6) * (smoothstep(.1,.085,sd)*.6 + .28*exp(-sd*4.));
        float hill = .10 + .06*sin(az*2.6+1.) + .035*sin(az*7.+2.) ; col = mix(col, mix(uHill, uHor, .45), smoothstep(hill+.006, hill, el));
        float hill2 = .035 + .03*sin(az*3.7+4.); col = mix(col, uHill, smoothstep(hill2+.006, hill2, el));
        if (el < 0.) { float D = 1.6 / -el; float n = sin((vL.x + az*D)*3.)*sin(D*2.4); col = mix(uGr*(.94+.08*n), uHor, clamp(D/70.,0.,.65)); }
        for (int i = 2; i >= 0; i--) {
          float D = 7. + float(i)*7.; float sp = 4.6; float x = vL.x + az*D + float(i)*2.3; float y = 1.6 + el*D; float id = floor(x/sp); float q = (fract(x/sp)-.5)*sp + (h(id+float(i)*17.)-.5)*1.6;
          float H = mix(2.5, 4.6, uKind) * (.85+.3*h(id*3.1+float(i))); vec3 tc = mix(uTree*(.8+.35*h(id)), uHor, float(i)*.16);
          float tr = step(abs(q), mix(.13,.09,uKind)) * step(0., y) * step(y, H);
          col = mix(col, mix(uTrunk, uHor, float(i)*.16), tr);
          float can;
          if (uKind < .5) { vec2 p = vec2(q, (y-H-.2)*1.35); float wob = .18*sin(atan(p.y,p.x)*7.+id); can = smoothstep(1.5+wob, 1.42+wob, length(p)); }
          else { vec2 p = vec2(q, y-H); float a = atan(p.y, p.x); float r = length(p); can = step(r, 2.1) * smoothstep(.1,.35, .5+.5*cos(a*9.+sin(uTime*.8+id)*.12) - r*.16) * step(-1.2, p.y + r*.3); }
          col = mix(col, tc*(.82+.25*clamp((y-H)*.4+.5,0.,1.)), can);
        }
        float edge = length(vec2(vL.x, max(0., vL.y-1.75))); col += vec3(1.,.93,.7) * smoothstep(.72, 1., edge) * .22;
        gl_FragColor = vec4(col, 1.);
      }`,
  })
  const m = new THREE.Mesh(g, mat)
  m.rotation.y = yaw
  return m
}
