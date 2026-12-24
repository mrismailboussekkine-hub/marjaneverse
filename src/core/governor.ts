/**
 * Keeps the frame rate up by trading resolution first and detail second.
 * Pure so it can be tested: feed it frame times, it answers with a scale and a detail level.
 */
export interface GovernorConfig {
  minScale: number
  maxScale: number
  targetMs: number
}

export class Governor {
  scale: number
  /** 0 = full detail for the tier, 1 = reduced, 2 = minimum. */
  relief = 0
  private readonly cfg: GovernorConfig
  private acc = 0
  private frames = 0
  private worst = 0
  private calm = 0
  /** Scales that already proved too slow are not retried for a while. */
  private ceiling: number
  private ceilingAge = 0
  /** Resolution and pace before the current run of drops. */
  private start: { scale: number; ms: number } | null = null
  private hold = 0

  constructor(cfg: GovernorConfig) {
    this.cfg = { ...cfg }
    this.scale = cfg.maxScale
    this.ceiling = cfg.maxScale
  }

  /** The window changed: keep the same share of the new range. */
  limits(minScale: number, maxScale: number) {
    if (Math.abs(maxScale - this.cfg.maxScale) < 1e-4 && Math.abs(minScale - this.cfg.minScale) < 1e-4) return
    const k = maxScale / this.cfg.maxScale
    this.cfg.minScale = minScale
    this.cfg.maxScale = maxScale
    this.scale = Math.min(maxScale, Math.max(minScale, this.scale * k))
    this.ceiling = maxScale
    this.start = null
  }

  /** Returns true when something changed. */
  frame(ms: number): boolean {
    if (ms > 250) return false // tab switch or a one-off stall, not a trend
    this.acc += ms
    this.frames++
    this.worst = Math.max(this.worst, ms)
    if (this.acc < 900 || this.frames < 3) return false
    // One hitch (a sound starting, a shader compiling) says nothing about the scene
    const avg = (this.acc - this.worst) / (this.frames - 1)
    this.acc = this.frames = this.worst = 0
    if (++this.ceilingAge > 45) {
      this.ceiling = this.cfg.maxScale
      this.ceilingAge = 0
    }
    if (this.hold > 0) {
      this.hold--
      return false
    }
    if (avg > this.cfg.targetMs * 1.18) {
      this.calm = 0
      if (this.scale > this.cfg.minScale + 1e-3) {
        this.start ??= { scale: this.scale, ms: avg }
        this.ceiling = Math.max(this.cfg.minScale, this.scale - 0.05)
        this.ceilingAge = 0
        const ratio = Math.sqrt(this.cfg.targetMs / avg)
        this.scale = Math.max(this.cfg.minScale, Math.min(this.scale - 0.05, this.scale * Math.max(0.8, ratio)))
        return true
      }
      // At the floor and no faster than where we began: the display is capped or the processor
      // is the limit. Blurring the picture buys nothing, so give the sharpness back.
      if (this.start && avg > this.start.ms * 0.92) {
        this.scale = this.start.scale
        this.start = null
        this.hold = this.relief < 2 ? 20 : 400
        if (this.relief < 2) this.relief++
        return true
      }
      if (this.relief < 2) {
        this.relief++
        return true
      }
      return false
    }
    this.start = null
    if (avg < this.cfg.targetMs * 1.04) {
      if (++this.calm >= 4 && this.scale + 0.05 <= this.ceiling + 1e-3) {
        this.calm = 0
        this.scale = Math.min(this.cfg.maxScale, this.scale + 0.05)
        return true
      }
    } else this.calm = 0
    return false
  }
}
