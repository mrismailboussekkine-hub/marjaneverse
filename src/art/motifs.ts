import type { Motif } from '../data/products.ts'

export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D
const TAU = Math.PI * 2

/** Eight-pointed khatam star path, the recurring shape of the whole store. */
export function khatam(c: Ctx, x: number, y: number, r: number, inner = 0.765, rot = Math.PI / 8) {
  c.beginPath()
  for (let i = 0; i < 16; i++) {
    const a = rot + (i * Math.PI) / 8
    const q = i % 2 ? r * inner : r
    c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q)
  }
  c.closePath()
}

/** Horseshoe arch path with its foot on y1. */
export function arch(c: Ctx, x: number, y0: number, w: number, y1: number) {
  const r = w / 2
  const cy = y0 + r
  const a = 0.38
  c.beginPath()
  c.moveTo(x - r * 0.86, y1)
  c.lineTo(x - r * Math.cos(a), cy + r * Math.sin(a))
  c.arc(x, cy, r, Math.PI - a, TAU + a)
  c.lineTo(x + r * 0.86, y1)
  c.closePath()
}

function ellipse(c: Ctx, x: number, y: number, a: number, b: number, rot = 0) {
  c.beginPath()
  c.ellipse(x, y, a, b, rot, 0, TAU)
  c.fill()
}

function leaf(c: Ctx, x: number, y: number, len: number, wid: number, rot: number) {
  c.save()
  c.translate(x, y)
  c.rotate(rot)
  c.beginPath()
  c.moveTo(0, 0)
  c.quadraticCurveTo(len * 0.5, -wid, len, 0)
  c.quadraticCurveTo(len * 0.5, wid, 0, 0)
  c.fill()
  c.restore()
}

/** Draws a motif centred on (x, y) inside a square of side 2s. */
export function drawMotif(c: Ctx, m: Motif, x: number, y: number, s: number, fg: string, ac: string) {
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  c.lineWidth = 0.09
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.fillStyle = fg
  c.strokeStyle = fg
  switch (m) {
    case 'olive': {
      c.beginPath(); c.moveTo(-0.85, 0.5); c.quadraticCurveTo(0, 0.25, 0.85, -0.6); c.stroke()
      const L: [number, number, number][] = [[-0.55, 0.38, -2.2], [-0.2, 0.22, -2], [0.2, 0, -2.1], [0.5, -0.25, -1.9], [-0.35, 0.3, 0.6], [0.35, -0.1, 0.5], [0.8, -0.55, -0.7]]
      for (const [a, b, r] of L) leaf(c, a, b, 0.55, 0.16, r)
      c.fillStyle = ac
      ellipse(c, 0.02, 0.48, 0.2, 0.27, 0.3); ellipse(c, 0.62, 0.22, 0.18, 0.25, 0.2)
      break
    }
    case 'wheat': {
      for (const k of [-1, 0, 1]) {
        c.save(); c.rotate(k * 0.42); c.beginPath(); c.moveTo(0, 0.9); c.lineTo(0, -0.7); c.stroke()
        for (let i = 0; i < 4; i++) { leaf(c, 0, -0.1 - i * 0.2, 0.32, 0.12, -1); leaf(c, 0, -0.1 - i * 0.2, 0.32, 0.12, -2.14) }
        c.restore()
      }
      c.fillStyle = ac; c.fillRect(-0.3, 0.4, 0.6, 0.14)
      break
    }
    case 'teapot': {
      c.beginPath(); c.moveTo(-0.45, 0.7); c.quadraticCurveTo(-0.75, 0.1, -0.25, -0.25); c.lineTo(0.25, -0.25); c.quadraticCurveTo(0.75, 0.1, 0.45, 0.7); c.closePath(); c.fill()
      c.beginPath(); c.moveTo(-0.24, -0.3); c.quadraticCurveTo(0, -0.95, 0.24, -0.3); c.closePath(); c.fill()
      ellipse(c, 0, -0.78, 0.08, 0.1)
      c.beginPath(); c.moveTo(0.5, 0.35); c.quadraticCurveTo(0.78, 0.1, 0.9, -0.4); c.lineWidth = 0.13; c.stroke()
      c.beginPath(); c.moveTo(-0.45, 0.45); c.bezierCurveTo(-1.05, 0.4, -0.95, -0.35, -0.3, -0.2); c.lineWidth = 0.09; c.stroke()
      c.fillStyle = ac; c.save(); c.translate(0, 0.24); c.scale(0.22, 0.22); khatam(c, 0, 0, 1); c.fill(); c.restore()
      break
    }
    case 'leaf': {
      leaf(c, 0, 0.85, 1.5, 0.42, -Math.PI / 2); leaf(c, 0, 0.75, 1.05, 0.32, -2.5); leaf(c, 0, 0.75, 1.05, 0.32, -0.64)
      c.strokeStyle = ac; c.lineWidth = 0.05; c.beginPath(); c.moveTo(0, 0.85); c.lineTo(0, -0.45); c.moveTo(0, 0.7); c.lineTo(-0.6, 0.27); c.moveTo(0, 0.7); c.lineTo(0.6, 0.27); c.stroke()
      break
    }
    case 'date': {
      for (const r of [-2.7, -2.2, -1.57, -0.94, -0.44]) leaf(c, 0, -0.15, 0.95, 0.14, r)
      c.fillStyle = ac
      for (const [a, b] of [[-0.3, 0.2], [0, 0.3], [0.3, 0.2], [-0.16, 0.62], [0.16, 0.62]] as const) ellipse(c, a, b, 0.13, 0.21)
      break
    }
    case 'mountain': {
      c.beginPath(); c.moveTo(-1, 0.6); c.lineTo(-0.35, -0.5); c.lineTo(0.02, 0.1); c.lineTo(0.35, -0.25); c.lineTo(1, 0.6); c.closePath(); c.fill()
      c.fillStyle = ac; c.beginPath(); c.moveTo(-0.35, -0.5); c.lineTo(-0.57, -0.12); c.lineTo(-0.38, -0.2); c.lineTo(-0.25, -0.05); c.lineTo(-0.14, -0.16); c.closePath(); c.fill()
      c.strokeStyle = ac; c.beginPath(); c.moveTo(-0.7, 0.82); c.quadraticCurveTo(-0.35, 0.66, 0, 0.82); c.quadraticCurveTo(0.35, 0.98, 0.7, 0.82); c.stroke()
      break
    }
    case 'star':
      khatam(c, 0, 0, 0.92); c.fill(); c.fillStyle = ac; khatam(c, 0, 0, 0.55, 0.765, 0); c.fill(); c.fillStyle = fg; khatam(c, 0, 0, 0.24); c.fill()
      break
    case 'cow': {
      c.beginPath(); c.moveTo(-0.42, -0.35); c.lineTo(0.42, -0.35); c.quadraticCurveTo(0.45, 0.3, 0.3, 0.6); c.quadraticCurveTo(0, 0.95, -0.3, 0.6); c.quadraticCurveTo(-0.45, 0.3, -0.42, -0.35); c.fill()
      leaf(c, -0.38, -0.25, 0.55, 0.18, 2.9); leaf(c, 0.38, -0.25, 0.55, 0.18, 0.24)
      c.beginPath(); c.moveTo(-0.3, -0.35); c.quadraticCurveTo(-0.5, -0.6, -0.34, -0.82); c.moveTo(0.3, -0.35); c.quadraticCurveTo(0.5, -0.6, 0.34, -0.82); c.stroke()
      c.fillStyle = ac; ellipse(c, 0, 0.56, 0.3, 0.2); ellipse(c, 0.2, -0.08, 0.15, 0.2)
      break
    }
    case 'bee': {
      c.globalAlpha = 0.55; leaf(c, 0, -0.1, 0.8, 0.3, -2.3); leaf(c, 0, -0.1, 0.8, 0.3, -0.84); c.globalAlpha = 1
      ellipse(c, 0, 0.2, 0.36, 0.55); c.fillStyle = ac
      for (const yy of [-0.02, 0.24, 0.5]) c.fillRect(-0.33, yy, 0.66, 0.11)
      break
    }
    case 'argan': {
      for (const r of [-2.4, -1.57, -0.74]) leaf(c, 0, -0.05, 0.8, 0.2, r)
      c.fillStyle = ac; ellipse(c, -0.32, 0.35, 0.24, 0.32, 0.4); ellipse(c, 0.32, 0.35, 0.24, 0.32, -0.4); c.fillStyle = fg; ellipse(c, 0, 0.55, 0.2, 0.3)
      break
    }
    case 'orange':
      c.fillStyle = ac; ellipse(c, 0, 0.1, 0.75, 0.75); c.fillStyle = '#ffffffcc'; ellipse(c, 0, 0.1, 0.62, 0.62); c.fillStyle = ac
      for (let i = 0; i < 8; i++) { c.save(); c.translate(0, 0.1); c.rotate((i * TAU) / 8); c.beginPath(); c.moveTo(0.08, 0); c.arc(0, 0, 0.55, -0.3, 0.3); c.closePath(); c.fill(); c.restore() }
      c.fillStyle = fg; leaf(c, 0.1, -0.62, 0.6, 0.2, -0.5)
      break
    case 'tomato':
      c.fillStyle = ac; ellipse(c, 0, 0.15, 0.78, 0.66); c.fillStyle = fg
      for (let i = 0; i < 5; i++) leaf(c, 0, -0.42, 0.46, 0.11, -Math.PI / 2 + (i - 2) * 0.85)
      break
    case 'fish':
      for (const [yy, k] of [[-0.3, 1], [0.32, -1]] as const) {
        c.save(); c.translate(0, yy); c.scale(k, 1); c.fillStyle = fg
        c.beginPath(); c.moveTo(-0.85, 0); c.quadraticCurveTo(-0.2, -0.46, 0.5, 0); c.quadraticCurveTo(-0.2, 0.46, -0.85, 0); c.fill()
        c.beginPath(); c.moveTo(0.42, 0); c.lineTo(0.85, -0.25); c.lineTo(0.76, 0); c.lineTo(0.85, 0.25); c.closePath(); c.fill()
        c.fillStyle = ac; ellipse(c, -0.56, -0.05, 0.06, 0.06); c.restore()
      }
      break
    case 'pepper':
      c.fillStyle = ac; c.beginPath(); c.moveTo(-0.4, -0.45); c.quadraticCurveTo(0.35, -0.65, 0.4, 0); c.quadraticCurveTo(0.4, 0.65, 0.85, 0.85); c.quadraticCurveTo(-0.2, 0.95, -0.4, -0.45); c.fill()
      c.strokeStyle = fg; c.lineWidth = 0.13; c.beginPath(); c.moveTo(-0.1, -0.5); c.quadraticCurveTo(-0.15, -0.8, -0.4, -0.88); c.stroke()
      break
    case 'bubbles':
      for (const [a, b, r, k] of [[-0.35, 0.3, 0.42, 0], [0.38, 0.02, 0.3, 1], [-0.15, -0.45, 0.24, 1], [0.4, 0.62, 0.2, 0], [0.35, -0.65, 0.15, 0]] as const) { c.fillStyle = k ? ac : fg; ellipse(c, a, b, r, r); c.fillStyle = '#ffffff99'; ellipse(c, a - r * 0.35, b - r * 0.35, r * 0.2, r * 0.2) }
      break
    case 'rose':
      for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? ac : fg; const a = (i * TAU) / 8; ellipse(c, Math.cos(a) * 0.45, Math.sin(a) * 0.45, 0.36, 0.26, a) }
      c.fillStyle = '#fff4c8'; ellipse(c, 0, 0, 0.24, 0.24)
      break
    case 'bean':
      for (const [a, b, r, k] of [[-0.36, -0.15, -0.6, 0], [0.38, -0.3, 0.5, 1], [0.05, 0.42, 1.3, 0]] as const) { c.fillStyle = k ? ac : fg; ellipse(c, a, b, 0.34, 0.45, r); c.strokeStyle = k ? fg : ac; c.save(); c.translate(a, b); c.rotate(r); c.beginPath(); c.moveTo(0, -0.34); c.quadraticCurveTo(0.14, 0, 0, 0.34); c.stroke(); c.restore() }
      break
    case 'cookie':
      c.fillStyle = ac; ellipse(c, 0, 0, 0.82, 0.82); c.strokeStyle = fg; c.lineWidth = 0.06; c.beginPath(); c.arc(0, 0, 0.66, 0, TAU); c.stroke(); c.fillStyle = fg
      for (const [a, b] of [[-0.3, -0.3], [0.25, -0.35], [0.38, 0.15], [0, 0.05], [-0.4, 0.2], [0.02, 0.45]] as const) ellipse(c, a, b, 0.11, 0.09, a * 3)
      break
    case 'chip':
      for (const [a, b, r] of [[-0.4, 0.2, -0.5], [0.35, 0.35, 0.5], [0, -0.35, 0.1]] as const) { c.fillStyle = ac; ellipse(c, a, b, 0.5, 0.36, r); c.strokeStyle = '#ffffff88'; c.lineWidth = 0.05; c.save(); c.translate(a, b); c.rotate(r); c.beginPath(); for (const k of [-0.2, 0, 0.2]) { c.moveTo(-0.3, k); c.quadraticCurveTo(0, k - 0.1, 0.3, k) } c.stroke(); c.restore() }
      break
    case 'sparkle':
      for (const [a, b, r, k] of [[-0.1, 0.1, 0.8, 0], [0.62, -0.55, 0.36, 1], [-0.65, -0.6, 0.26, 1]] as const) { c.fillStyle = k ? ac : fg; c.beginPath(); for (let i = 0; i < 8; i++) { const t = (i * Math.PI) / 4; const q = i % 2 ? r * 0.26 : r; c[i ? 'lineTo' : 'moveTo'](a + Math.cos(t) * q, b + Math.sin(t) * q) } c.closePath(); c.fill() }
      break
    case 'drop':
      c.beginPath(); c.moveTo(0, -0.9); c.bezierCurveTo(0.2, -0.4, 0.65, 0, 0.62, 0.35); c.arc(0, 0.32, 0.62, 0, Math.PI); c.bezierCurveTo(-0.65, 0, -0.2, -0.4, 0, -0.9); c.fill()
      c.strokeStyle = ac; c.lineWidth = 0.11; c.beginPath(); c.arc(0, 0.32, 0.4, 0.3, 1.5); c.stroke()
      break
    case 'egg':
      for (const [a, b, k] of [[-0.42, 0.15, 0], [0.42, 0.15, 0], [0, -0.12, 1]] as const) { c.fillStyle = k ? '#fff8ea' : ac; ellipse(c, a, b, 0.34, 0.46) }
      c.fillStyle = fg; c.beginPath(); c.moveTo(-0.9, 0.25); c.lineTo(0.9, 0.25); c.lineTo(0.68, 0.75); c.lineTo(-0.68, 0.75); c.closePath(); c.fill()
      break
  }
  c.restore()
}

/** MarjaneVerse mark: an M made of two horseshoe doors with light behind them. */
export function drawMark(c: Ctx, x: number, y: number, s: number, m = '#ffffff', light = '#ffd21f') {
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  c.fillStyle = m
  c.beginPath()
  c.moveTo(-1, 0.86); c.lineTo(-1, -0.28); c.arc(-0.5, -0.28, 0.5, Math.PI, TAU - 0.0); c.lineTo(0, -0.28); c.arc(0.5, -0.28, 0.5, Math.PI, TAU); c.lineTo(1, 0.86)
  c.closePath(); c.fill()
  c.fillStyle = light
  arch(c, -0.49, -0.5, 0.58, 0.87); c.fill()
  arch(c, 0.49, -0.5, 0.58, 0.87); c.fill()
  c.restore()
}
