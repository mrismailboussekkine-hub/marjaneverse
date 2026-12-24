import { locked, panel, settings, touch } from '../state.ts'

/** Raw intent, independent of the device. Key codes are physical, so ZQSD works on AZERTY as WASD does on QWERTY. */
export class Input {
  yaw = 0
  pitch = 0
  /** Accumulated look since the last frame, radians. */
  dYaw = 0
  dPitch = 0
  stick = { x: 0, y: 0 }
  mouse = { x: 0, y: 0, over: false }
  onAction: () => void = () => {}
  onTap: (x: number, y: number) => void = () => {}
  onKey: (code: string) => boolean = () => false
  onSpin: ((dx: number, dy: number) => void) | null = null
  enabled = false
  private readonly keys = new Set<string>()
  private readonly el: HTMLElement
  private drag: { id: number; x: number; y: number; moved: number; t: number } | null = null
  private lockRefused = false

  constructor(el: HTMLElement) {
    this.el = el
    addEventListener('keydown', (e) => {
      const t = e.target as HTMLElement
      if (t.matches('input, textarea, select')) return
      if (this.onKey(e.code)) { e.preventDefault(); return }
      if (!this.enabled || panel.value) return
      if (/^(Key[WASD]|Arrow|Shift)/.test(e.code)) { this.keys.add(e.code); if (e.code.startsWith('Arrow')) e.preventDefault() }
      if ((e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') && !e.repeat && !t.matches('button, a')) { e.preventDefault(); this.onAction() }
    })
    addEventListener('keyup', (e) => this.keys.delete(e.code))
    addEventListener('blur', () => this.keys.clear())
    document.addEventListener('pointerlockchange', () => { locked.value = document.pointerLockElement === el; this.keys.clear() })
    document.addEventListener('pointerlockerror', () => { this.lockRefused = true })
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') touch.value = true
      if (locked.value) { if (e.button === 0) this.onAction(); return }
      this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, t: performance.now() }
      try { el.setPointerCapture(e.pointerId) } catch { /* pointer already gone */ }
    })
    el.addEventListener('pointermove', (e) => {
      this.mouse.x = e.clientX; this.mouse.y = e.clientY; this.mouse.over = e.pointerType !== 'touch'
      if (locked.value) { this.look(e.movementX, e.movementY, 0.0021); return }
      const d = this.drag
      if (!d || d.id !== e.pointerId) return
      const dx = e.clientX - d.x, dy = e.clientY - d.y
      d.x = e.clientX; d.y = e.clientY; d.moved += Math.abs(dx) + Math.abs(dy)
      if (this.onSpin) this.onSpin(dx, dy)
      else if (d.moved > 4) this.look(e.pointerType === 'touch' ? dx : -dx, e.pointerType === 'touch' ? dy : -dy, e.pointerType === 'touch' ? 0.0052 : 0.0042)
    })
    const end = (e: PointerEvent) => {
      const d = this.drag
      if (!d || d.id !== e.pointerId) return
      this.drag = null
      if (d.moved < 9 && performance.now() - d.t < 450 && e.type === 'pointerup') this.onTap(e.clientX, e.clientY)
    }
    el.addEventListener('pointerup', end)
    el.addEventListener('pointercancel', end)
    el.addEventListener('contextmenu', (e) => e.preventDefault())
  }

  look(dx: number, dy: number, k: number) {
    if (!this.enabled) return
    const s = settings.value
    // Pointer lock occasionally reports a huge jump on the first event.
    if (Math.abs(dx) > 400 || Math.abs(dy) > 400) return
    this.dYaw -= dx * k * s.sensitivity
    this.dPitch -= dy * k * s.sensitivity * (s.invertY ? -1 : 1)
  }

  /** x right, y forward, length at most 1. */
  move(): { x: number; y: number; run: boolean } {
    if (!this.enabled) return { x: 0, y: 0, run: false }
    const k = this.keys
    const on = (...c: string[]) => (c.some((q) => k.has(q)) ? 1 : 0)
    let x = on('KeyD') - on('KeyA') + this.stick.x
    let y = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown') + this.stick.y
    const l = Math.hypot(x, y)
    if (l > 1) { x /= l; y /= l }
    return { x, y, run: on('ShiftLeft', 'ShiftRight') === 1 || Math.hypot(this.stick.x, this.stick.y) > 0.97 }
  }
  /** Left and right arrows turn, for keyboard-only play. */
  turn(): number { return this.enabled ? (this.keys.has('ArrowLeft') ? 1 : 0) - (this.keys.has('ArrowRight') ? 1 : 0) : 0 }

  lock() {
    if (touch.value || this.lockRefused || document.pointerLockElement === this.el) return
    try {
      const r = this.el.requestPointerLock() as unknown as Promise<void> | undefined
      r?.catch?.(() => { /* drag to look still works */ })
    } catch { this.lockRefused = true }
  }
  unlock() { if (document.pointerLockElement) document.exitPointerLock() }
}
