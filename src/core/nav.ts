export interface Rect {
  x0: number
  z0: number
  x1: number
  z1: number
}
export interface Point {
  x: number
  z: number
}

/** Walkability grid used by the guide path on the floor and by the other shoppers. */
export class NavGrid {
  readonly cols: number
  readonly rows: number
  private readonly blocked: Uint8Array
  private readonly bounds: Rect
  private readonly cell: number

  constructor(bounds: Rect, obstacles: readonly Rect[], radius = 0.45, cell = 0.5) {
    this.bounds = bounds
    this.cell = cell
    this.cols = Math.ceil((bounds.x1 - bounds.x0) / cell)
    this.rows = Math.ceil((bounds.z1 - bounds.z0) / cell)
    this.blocked = new Uint8Array(this.cols * this.rows)
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const { x, z } = this.center(c, r)
        const hit =
          x < bounds.x0 + radius || x > bounds.x1 - radius || z < bounds.z0 + radius || z > bounds.z1 - radius ||
          obstacles.some((o) => x > o.x0 - radius && x < o.x1 + radius && z > o.z0 - radius && z < o.z1 + radius)
        if (hit) this.blocked[r * this.cols + c] = 1
      }
    }
  }

  private center(c: number, r: number): Point {
    return { x: this.bounds.x0 + (c + 0.5) * this.cell, z: this.bounds.z0 + (r + 0.5) * this.cell }
  }

  isBlocked(c: number, r: number): boolean {
    return c < 0 || r < 0 || c >= this.cols || r >= this.rows || this.blocked[r * this.cols + c] === 1
  }

  walkable(p: Point): boolean {
    return !this.isBlocked(...this.locate(p))
  }

  private locate(p: Point): [number, number] {
    return [Math.floor((p.x - this.bounds.x0) / this.cell), Math.floor((p.z - this.bounds.z0) / this.cell)]
  }

  /** Closest free cell, searched in growing rings. */
  private nearest(p: Point): number {
    const [c0, r0] = this.locate(p)
    for (let ring = 0; ring < 16; ring++) {
      let best = -1
      let bestD = Infinity
      for (let r = r0 - ring; r <= r0 + ring; r++) {
        for (let c = c0 - ring; c <= c0 + ring; c++) {
          if (Math.max(Math.abs(c - c0), Math.abs(r - r0)) !== ring || this.isBlocked(c, r)) continue
          const q = this.center(c, r)
          const d = (q.x - p.x) ** 2 + (q.z - p.z) ** 2
          if (d < bestD) {
            bestD = d
            best = r * this.cols + c
          }
        }
      }
      if (best >= 0) return best
    }
    return -1
  }

  /** Straight segment stays on free cells. */
  clear(a: Point, b: Point): boolean {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (this.cell * 0.4))
    for (let i = 0; i <= n; i++) {
      const t = n === 0 ? 0 : i / n
      if (!this.walkable({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t })) return false
    }
    return true
  }

  /** A* with a binary heap, then string-pulling. Empty when unreachable. */
  path(from: Point, to: Point): Point[] {
    const start = this.nearest(from)
    const goal = this.nearest(to)
    if (start < 0 || goal < 0) return []
    const size = this.cols * this.rows
    const g = new Float32Array(size).fill(Infinity)
    const f = new Float32Array(size).fill(Infinity)
    const prev = new Int32Array(size).fill(-1)
    const done = new Uint8Array(size)
    const gc = goal % this.cols
    const gr = Math.floor(goal / this.cols)
    const h = (i: number) => {
      const dx = Math.abs((i % this.cols) - gc)
      const dz = Math.abs(Math.floor(i / this.cols) - gr)
      return Math.max(dx, dz) + 0.4142 * Math.min(dx, dz)
    }
    const heap: number[] = []
    const less = (a: number, b: number) => f[a]! < f[b]!
    const push = (i: number) => {
      heap.push(i)
      let k = heap.length - 1
      while (k > 0) {
        const parent = (k - 1) >> 1
        if (!less(heap[k]!, heap[parent]!)) break
        ;[heap[k], heap[parent]] = [heap[parent]!, heap[k]!]
        k = parent
      }
    }
    const pop = () => {
      const top = heap[0]!
      const last = heap.pop()!
      if (heap.length > 0) {
        heap[0] = last
        let k = 0
        for (;;) {
          const l = 2 * k + 1
          const r = l + 1
          let m = k
          if (l < heap.length && less(heap[l]!, heap[m]!)) m = l
          if (r < heap.length && less(heap[r]!, heap[m]!)) m = r
          if (m === k) break
          ;[heap[k], heap[m]] = [heap[m]!, heap[k]!]
          k = m
        }
      }
      return top
    }
    g[start] = 0
    f[start] = h(start)
    push(start)
    while (heap.length > 0) {
      const cur = pop()
      if (cur === goal) break
      if (done[cur]) continue
      done[cur] = 1
      const cc = cur % this.cols
      const cr = Math.floor(cur / this.cols)
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if ((dc === 0 && dr === 0) || this.isBlocked(cc + dc, cr + dr)) continue
          if (dc !== 0 && dr !== 0 && (this.isBlocked(cc + dc, cr) || this.isBlocked(cc, cr + dr))) continue
          const next = (cr + dr) * this.cols + cc + dc
          const cost = g[cur]! + (dc !== 0 && dr !== 0 ? 1.4142 : 1)
          if (cost < g[next]!) {
            g[next] = cost
            f[next] = cost + h(next)
            prev[next] = cur
            push(next)
          }
        }
      }
    }
    if (prev[goal] === -1 && goal !== start) return []
    const raw: Point[] = []
    for (let i = goal; i !== -1; i = prev[i]!) raw.push(this.center(i % this.cols, Math.floor(i / this.cols)))
    raw.reverse()
    const out: Point[] = [raw[0]!]
    let anchor = 0
    for (let i = 2; i < raw.length; i++) {
      if (!this.clear(raw[anchor]!, raw[i]!)) {
        anchor = i - 1
        out.push(raw[anchor]!)
      }
    }
    if (raw.length > 1) out.push(raw[raw.length - 1]!)
    return out
  }
}

/** Push a circle out of every rectangle it overlaps; walls slide, corners round off. */
export function resolveCircle(p: Point, radius: number, rects: readonly Rect[]): Point {
  let { x, z } = p
  for (let pass = 0; pass < 2; pass++) {
    for (const r of rects) {
      const nx = Math.min(Math.max(x, r.x0), r.x1)
      const nz = Math.min(Math.max(z, r.z0), r.z1)
      const dx = x - nx
      const dz = z - nz
      const d2 = dx * dx + dz * dz
      if (d2 >= radius * radius) continue
      if (d2 > 1e-9) {
        const d = Math.sqrt(d2)
        x = nx + (dx / d) * radius
        z = nz + (dz / d) * radius
      } else {
        const exits: [number, number, number][] = [
          [x - r.x0, r.x0 - radius, z],
          [r.x1 - x, r.x1 + radius, z],
          [z - r.z0, x, r.z0 - radius],
          [r.z1 - z, x, r.z1 + radius],
        ]
        exits.sort((a, b) => a[0] - b[0])
        x = exits[0]![1]
        z = exits[0]![2]
      }
    }
  }
  return { x, z }
}
