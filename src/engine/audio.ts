import { settings } from '../state.ts'

/** Every sound is synthesised. Nothing to download, nothing to license. */
export class Sound {
  private ctx: AudioContext | null = null
  private master!: GainNode
  private music!: GainNode
  private amb!: GainNode
  private noise!: AudioBuffer
  private next = 0
  private step = 0
  private place: 'store' | 'outside' | 'terroir' = 'outside'
  private purring: { stop: () => void } | null = null
  private pourNode: { g: GainNode; f: BiquadFilterNode } | null = null

  /** Must be called from a user gesture. */
  start() {
    if (this.ctx) { void this.ctx.resume(); return }
    try { this.ctx = new AudioContext({ latencyHint: 'balanced' }) } catch { return }
    const c = this.ctx
    this.master = c.createGain(); this.master.connect(c.destination)
    this.music = c.createGain(); this.music.connect(this.master)
    this.amb = c.createGain(); this.amb.gain.value = 0; this.amb.connect(this.master)
    const len = c.sampleRate * 2
    this.noise = c.createBuffer(1, len, c.sampleRate)
    const d = this.noise.getChannelData(0)
    let b = 0
    for (let i = 0; i < len; i++) { b = b * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = b * 9 }
    const hum = c.createBufferSource(); hum.buffer = this.noise; hum.loop = true
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420
    hum.connect(lp).connect(this.amb); hum.start()
    this.next = c.currentTime + 0.4
    this.volume()
  }
  volume() {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    this.master.gain.setTargetAtTime(settings.value.sound, t, 0.1)
    this.music.gain.setTargetAtTime(settings.value.music * 0.5, t, 0.2)
  }
  suspend(on: boolean) { if (this.ctx) void (on ? this.ctx.suspend() : this.ctx.resume()) }
  setPlace(p: Sound['place']) {
    this.place = p
    if (this.ctx) this.amb.gain.setTargetAtTime(p === 'store' ? 0.16 : p === 'terroir' ? 0.1 : 0.06, this.ctx.currentTime, 0.8)
  }

  private tone(f: number, t: number, dur: number, vol: number, type: OscillatorType = 'sine', to?: number, dest: AudioNode = this.master) {
    const c = this.ctx!
    const o = c.createOscillator(), g = c.createGain()
    o.type = type; o.frequency.setValueAtTime(f, t)
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur)
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g).connect(dest); o.start(t); o.stop(t + dur + 0.02)
  }
  private hiss(t: number, dur: number, vol: number, freq: number, q = 1, dest: AudioNode = this.master) {
    const c = this.ctx!
    const s = c.createBufferSource(); s.buffer = this.noise; s.playbackRate.value = 1.6
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    s.connect(f).connect(g).connect(dest); s.start(t, Math.random()); s.stop(t + dur + 0.02)
  }

  play(name: 'click' | 'coin' | 'cash' | 'stamp' | 'beep' | 'drop' | 'pick' | 'step' | 'door' | 'chime' | 'whoosh' | 'meow' | 'win' | 'harvest') {
    if (!this.ctx || this.ctx.state !== 'running') return
    const t = this.ctx.currentTime
    switch (name) {
      case 'click': this.tone(900, t, 0.05, 0.08, 'triangle', 600); break
      case 'coin': this.tone(2300 + Math.random() * 300, t, 0.35, 0.09); this.tone(3700, t + 0.01, 0.25, 0.05); break
      case 'cash': this.hiss(t, 0.16, 0.5, 1800, 0.7); break
      case 'stamp': this.tone(150, t, 0.16, 0.5, 'sine', 60); this.hiss(t, 0.08, 0.4, 900); break
      case 'beep': this.tone(1980, t, 0.09, 0.1, 'square'); break
      case 'drop': this.tone(190, t, 0.12, 0.25, 'triangle', 90); this.hiss(t, 0.1, 0.35, 700); break
      case 'pick': this.hiss(t, 0.12, 0.3, 1300); this.tone(420, t, 0.09, 0.06, 'triangle', 640); break
      case 'step': this.hiss(t, 0.075, this.place === 'store' ? 0.16 : 0.24, this.place === 'store' ? 620 + Math.random() * 160 : 380, 1.2); break
      case 'door': this.hiss(t, 0.9, 0.35, 500, 0.6); break
      case 'chime': [659, 523, 587, 392].forEach((f, i) => this.tone(f, t + i * 0.32, 1.1, 0.11)); break
      case 'whoosh': this.hiss(t, 0.7, 0.6, 800, 0.5); break
      case 'meow': this.tone(520, t, 0.45, 0.12, 'sawtooth', 760); this.tone(760, t + 0.18, 0.4, 0.08, 'sawtooth', 480); break
      case 'win': [523, 659, 784, 1046].forEach((f, i) => { this.tone(f, t + i * 0.11, 0.6, 0.12, 'triangle'); this.tone(f * 1.5, t + i * 0.11, 0.4, 0.04) }); break
      case 'harvest': [587, 740, 880].forEach((f, i) => this.tone(f, t + i * 0.07, 0.4, 0.1, 'triangle')); break
    }
  }
  purr(seconds: number) {
    if (!this.ctx || this.purring) return
    const c = this.ctx, t = c.currentTime
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 26
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 180
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.4); g.gain.setValueAtTime(0.5, t + seconds - 0.6); g.gain.linearRampToValueAtTime(0, t + seconds)
    o.connect(f).connect(g).connect(this.master); o.start(t); o.stop(t + seconds)
    this.purring = { stop: () => o.stop() }
    o.onended = () => { this.purring = null }
  }
  /** Tea: the higher the pour, the brighter the splash. */
  pour(on: boolean, height: number) {
    if (!this.ctx) return
    const c = this.ctx
    if (on && !this.pourNode) {
      const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true; s.playbackRate.value = 1.8
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2.2
      const g = c.createGain(); g.gain.value = 0
      s.connect(f).connect(g).connect(this.master); s.start()
      this.pourNode = { g, f }
    }
    if (!this.pourNode) return
    this.pourNode.f.frequency.setTargetAtTime(700 + height * 2100, c.currentTime, 0.05)
    this.pourNode.g.gain.setTargetAtTime(on ? 0.4 : 0, c.currentTime, 0.05)
  }

  /** Quiet 6/8 groove with a plucked line in Hijaz, scheduled a little ahead. */
  tick() {
    const c = this.ctx
    if (!c || c.state !== 'running' || settings.value.music <= 0) { if (c) this.next = Math.max(this.next, c.currentTime + 0.2); return }
    const beat = 60 / 92 / 3
    if (this.next < c.currentTime - 0.5) this.next = c.currentTime + 0.1
    while (this.next < c.currentTime + 0.35) {
      const k = this.step % 12
      const t = this.next
      if (k === 0 || k === 7) this.tone(78, t, 0.28, 0.3, 'sine', 52, this.music)
      if (k === 3 || k === 6 || k === 10) this.hiss(t, 0.07, 0.32, 2600, 1.4, this.music)
      const phrase = Math.floor(this.step / 12) % 8
      const scale = [146.8, 155.6, 185, 196, 220, 233.1, 261.6, 293.7, 311.1, 370]
      const line = [[4, -1, 3, -1, 2, 3, 4, -1, -1, 5, -1, 4], [3, -1, 2, -1, 1, -1, 2, -1, -1, -1, -1, -1], [4, -1, 5, 6, -1, 5, 4, -1, 3, -1, 2, -1], [1, -1, 2, -1, 1, 0, 0, -1, -1, -1, -1, -1], [7, -1, 6, -1, 5, 4, 5, -1, -1, 4, -1, 3], [4, -1, 3, -1, 2, -1, 3, -1, -1, -1, -1, -1], [2, 3, 4, -1, 5, -1, 4, 3, 2, -1, 1, -1], [0, -1, -1, 1, 0, -1, 0, -1, -1, -1, -1, -1]][phrase]!
      const n = line[k]!
      if (n >= 0) {
        this.tone(scale[n]! * 2, t, 0.7, 0.13, 'triangle', undefined, this.music)
        this.tone(scale[n]! * 4.01, t, 0.25, 0.04, 'sawtooth', undefined, this.music)
      }
      if (k === 0) this.tone(scale[phrase % 2 ? 2 : 0]!, t, 1.8, 0.07, 'sine', undefined, this.music)
      this.next += beat
      this.step++
    }
  }
}
