import * as THREE from 'three'
import type { RGB } from './builder.ts'
import type { Mood } from './market.ts'

export interface Palette extends Mood {
  top: THREE.Color; horizon: THREE.Color; glow: THREE.Color; sun: THREE.Vector3; stars: number
  ambient: RGB; light: RGB
}

/** The sky over the car park follows the clock in Casablanca. */
export function moroccoHour(d = new Date()): number {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Casablanca', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(d)
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 12)
  return (get('hour') % 24) + get('minute') / 60
}

const c = (h: string) => new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace)
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).normalize()

export function paletteFor(h: number): Palette {
  if (h >= 8 && h < 17) return { sky: [0.74, 0.88, 1], day: 1, warm: 0, top: c('#2f7fd6'), horizon: c('#cfe6f7'), glow: c('#fff2cf'), sun: v(0.5, 0.75, 0.55), stars: 0, ambient: [0.58, 0.63, 0.7], light: [0.46, 0.43, 0.36] }
  if (h >= 6 && h < 8) return { sky: [0.98, 0.84, 0.76], day: 0.7, warm: 0.6, top: c('#5a86c4'), horizon: c('#ffd2b0'), glow: c('#ffb27a'), sun: v(-0.8, 0.2, 0.5), stars: 0, ambient: [0.55, 0.54, 0.62], light: [0.5, 0.36, 0.26] }
  if (h >= 17 && h < 19.5) return { sky: [1, 0.76, 0.6], day: 0.7, warm: 1, top: c('#3b5fa8'), horizon: c('#ffb583'), glow: c('#ff9a52'), sun: v(0.75, 0.22, 0.45), stars: 0, ambient: [0.52, 0.5, 0.6], light: [0.56, 0.36, 0.22] }
  return { sky: [0.2, 0.28, 0.5], day: 0, warm: 0, top: c('#081230'), horizon: c('#24386a'), glow: c('#2a3c70'), sun: v(-0.4, 0.6, 0.6), stars: 0.8, ambient: [0.36, 0.42, 0.6], light: [0.1, 0.12, 0.18] }
}
