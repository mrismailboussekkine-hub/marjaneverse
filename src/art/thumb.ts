import type { Product } from '../data/products.ts'
import { drawLabel, shade } from './labels.ts'
import type { Ctx } from './motifs.ts'

/** 2D still of a product, drawn from the same data and label as the 3D one. No WebGL needed. */
export function drawThumb(c: Ctx, p: Product, S: number) {
  const [dw, dh, dd] = p.dims
  const [A, B] = p.col
  c.clearRect(0, 0, S, S)
  const depth = p.shape === 'long' ? Math.max(dw, dd) : dw
  const k = (S * 0.76) / Math.max(depth, dh, p.shape === 'heap' || p.shape === 'round' ? 0 : 0.0001)
  let w = depth * k
  let h = dh * k
  if (p.shape === 'slab' || p.shape === 'disc') h = Math.max(h, w * 0.32)
  const x = S / 2
  const base = S * 0.5 + Math.min(h, S * 0.76) / 2
  const top = base - h

  const sg = c.createRadialGradient(x, base, 1, x, base, w * 0.62)
  sg.addColorStop(0, 'rgba(11,30,63,.28)'); sg.addColorStop(1, 'rgba(11,30,63,0)')
  c.save(); c.translate(x, base); c.scale(1, 0.16); c.translate(-x, -base); c.fillStyle = sg; c.fillRect(0, 0, S, S * 2); c.restore()

  const round = (x0: number, y0: number, ww: number, hh: number, r: number) => { c.beginPath(); c.roundRect(x0, y0, ww, hh, r) }
  const cyl = (x0: number, ww: number, col: string) => {
    const g = c.createLinearGradient(x0, 0, x0 + ww, 0)
    g.addColorStop(0, shade(col, -0.32)); g.addColorStop(0.22, shade(col, 0.06)); g.addColorStop(0.42, shade(col, 0.28)); g.addColorStop(0.7, col); g.addColorStop(1, shade(col, -0.38))
    return g
  }
  const sheen = (x0: number, y0: number, ww: number, hh: number) => {
    const g = c.createLinearGradient(x0, 0, x0 + ww, 0)
    g.addColorStop(0, 'rgba(0,0,0,.26)'); g.addColorStop(0.2, 'rgba(0,0,0,0)'); g.addColorStop(0.36, 'rgba(255,255,255,.24)'); g.addColorStop(0.52, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.3)')
    c.fillStyle = g; c.fillRect(x0, y0, ww, hh)
  }
  const label = (x0: number, y0: number, ww: number, hh: number) => { c.save(); c.translate(x0, y0); drawLabel(c, p, ww, hh); c.restore() }
  const ball = (bx: number, by: number, rx: number, ry: number, col: string) => {
    const g = c.createRadialGradient(bx - rx * 0.35, by - ry * 0.4, rx * 0.05, bx, by, rx * 1.05)
    g.addColorStop(0, shade(col, 0.45)); g.addColorStop(0.4, col); g.addColorStop(1, shade(col, -0.42))
    c.fillStyle = g; c.beginPath(); c.ellipse(bx, by, rx, ry, 0, 0, 7); c.fill()
  }

  switch (p.shape) {
    case 'box': {
      const s = w * 0.1
      c.fillStyle = shade(p.label?.bg ?? A, -0.3); c.beginPath(); c.moveTo(x + w / 2 - s, top); c.lineTo(x + w / 2, top - s * 0.7); c.lineTo(x + w / 2, base - s * 0.7); c.lineTo(x + w / 2 - s, base); c.fill()
      c.fillStyle = shade(p.label?.bg ?? A, 0.25); c.beginPath(); c.moveTo(x - w / 2, top); c.lineTo(x - w / 2 + s, top - s * 0.7); c.lineTo(x + w / 2, top - s * 0.7); c.lineTo(x + w / 2 - s, top); c.fill()
      label(x - w / 2, top, w - s, h)
      break
    }
    case 'gable': {
      const r = h * 0.17
      c.fillStyle = shade(p.label?.bg ?? A, -0.12); c.beginPath(); c.moveTo(x - w / 2, top + r); c.lineTo(x - w * 0.34, top + r * 0.3); c.lineTo(x + w * 0.34, top + r * 0.3); c.lineTo(x + w / 2, top + r); c.fill()
      c.fillStyle = B; c.fillRect(x - w * 0.38, top, w * 0.76, r * 0.38)
      label(x - w / 2, top + r, w, h - r); sheen(x - w / 2, top + r, w, h - r)
      break
    }
    case 'bag': {
      c.save(); c.beginPath(); c.moveTo(x - w * 0.47, top); c.lineTo(x + w * 0.47, top); c.quadraticCurveTo(x + w * 0.54, top + h * 0.5, x + w * 0.46, base); c.lineTo(x - w * 0.46, base); c.quadraticCurveTo(x - w * 0.54, top + h * 0.5, x - w * 0.47, top); c.clip()
      label(x - w * 0.54, top, w * 1.08, h); sheen(x - w * 0.54, top, w * 1.08, h)
      c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x - w, top + h * 0.035, w * 2, h * 0.012)
      c.restore()
      break
    }
    case 'bottle': {
      const nw = w * 0.36
      const sh = top + h * 0.3
      c.fillStyle = cyl(x - w / 2, w, A)
      c.beginPath(); c.moveTo(x - nw / 2, top + h * 0.05); c.lineTo(x + nw / 2, top + h * 0.05); c.lineTo(x + nw / 2, top + h * 0.13); c.quadraticCurveTo(x + w / 2, top + h * 0.17, x + w / 2, sh); c.lineTo(x + w / 2, base - w * 0.08); c.quadraticCurveTo(x + w / 2, base, x + w * 0.4, base); c.lineTo(x - w * 0.4, base); c.quadraticCurveTo(x - w / 2, base, x - w / 2, base - w * 0.08); c.lineTo(x - w / 2, sh); c.quadraticCurveTo(x - w / 2, top + h * 0.17, x - nw / 2, top + h * 0.13); c.fill()
      c.fillStyle = cyl(x - nw * 0.6, nw * 1.2, B); round(x - nw * 0.6, top, nw * 1.2, h * 0.075, 2); c.fill()
      const ly = top + h * 0.36
      const lh = h * 0.5
      label(x - w / 2, ly, w, lh); sheen(x - w / 2, ly, w, lh)
      break
    }
    case 'jar': case 'can': case 'tub': {
      const cap = p.shape === 'can' ? 0.05 : 0.17
      const tp = p.shape === 'tub' ? 0.1 : 0
      c.save(); c.fillStyle = cyl(x - w / 2, w, A)
      c.beginPath(); c.moveTo(x - w / 2, top + h * cap * 0.6); c.lineTo(x + w / 2, top + h * cap * 0.6); c.lineTo(x + w * (0.5 - tp), base - 3); c.quadraticCurveTo(x, base + w * 0.05, x - w * (0.5 - tp), base - 3); c.closePath(); c.fill(); c.clip()
      const ly = top + h * (p.shape === 'jar' ? 0.27 : cap)
      const lh = h * (p.shape === 'jar' ? 0.62 : 0.93)
      label(x - w / 2, ly, w, lh); sheen(x - w / 2, ly, w, lh); c.restore()
      c.fillStyle = cyl(x - w * 0.51, w * 1.02, p.shape === 'can' ? '#c8d0d8' : B); round(x - w * 0.51, top, w * 1.02, Math.max(3, h * cap), 3); c.fill()
      break
    }
    case 'jug':
      if (p.id === 'couscoussier') {
        c.fillStyle = cyl(x - w * 0.5, w, A); round(x - w * 0.5, top + h * 0.48, w, h * 0.52, 8); c.fill()
        round(x - w * 0.44, top + h * 0.16, w * 0.88, h * 0.32, 6); c.fill()
        c.fillStyle = cyl(x - w * 0.47, w * 0.94, B); round(x - w * 0.47, top + h * 0.11, w * 0.94, h * 0.05, 3); c.fill(); round(x - w * 0.52, top + h * 0.46, w * 1.04, h * 0.035, 3); c.fill(); round(x - w * 0.07, top, w * 0.14, h * 0.11, 4); c.fill()
      } else {
        c.fillStyle = cyl(x - w / 2, w, A); round(x - w / 2, top + h * 0.14, w, h * 0.86, w * 0.1); c.fill()
        c.strokeStyle = A; c.lineWidth = w * 0.09; c.beginPath(); c.arc(x + w * 0.14, top + h * 0.14, w * 0.2, Math.PI, 0); c.stroke()
        c.fillStyle = B; round(x - w * 0.36, top + h * 0.05, w * 0.22, h * 0.1, 3); c.fill()
        label(x - w * 0.42, top + h * 0.28, w * 0.84, h * 0.62)
      }
      break
    case 'cone': {
      c.save(); c.beginPath(); c.moveTo(x - w * 0.1, top); c.lineTo(x + w * 0.1, top); c.lineTo(x + w / 2, base); c.quadraticCurveTo(x, base + w * 0.12, x - w / 2, base); c.closePath(); c.fillStyle = A; c.fill(); c.clip()
      label(x - w / 2, top + h * 0.34, w, h * 0.66); sheen(x - w / 2, top, w, h * 1.1)
      c.fillStyle = B; c.fillRect(x - w, top, w * 2, h * 0.1); c.restore()
      break
    }
    case 'pack': {
      if (p.id === 'eaupack') {
        for (const i of [0, 1, 2]) { const bx = x - w / 2 + (i + 0.5) * (w / 3); c.fillStyle = cyl(bx - w / 6, w / 3, A); round(bx - w / 6.2, top + h * 0.1, w / 3.1, h * 0.9, w * 0.06); c.fill(); c.fillStyle = B; c.fillRect(bx - w * 0.05, top + h * 0.03, w * 0.1, h * 0.07) }
        label(x - w / 2, top + h * 0.42, w, h * 0.4); sheen(x - w / 2, top + h * 0.42, w, h * 0.4)
      } else { round(x - w / 2, top, w, h, w * 0.06); c.save(); c.clip(); label(x - w / 2, top, w, h); sheen(x - w / 2, top, w, h); c.restore() }
      break
    }
    case 'round': {
      const n = w > S * 0.7 && p.id === 'potiron' ? 1 : 3
      const pos = n === 1 ? [[0, 0, 0.42]] : [[-0.2, -0.1, 0.25], [0.2, -0.12, 0.25], [0.02, 0.12, 0.27]]
      const ratio = dh / dw
      for (const [a, b, r] of pos as [number, number, number][]) {
        const bx = x + a * S; const by = S * 0.53 + b * S; const R = r * S
        ball(bx, by, R, R * ratio, A)
        if (p.id === 'potiron') { c.strokeStyle = shade(A, -0.25); c.lineWidth = 2; for (const q of [0.3, 0.7]) { c.beginPath(); c.ellipse(bx, by, R * q, R * ratio, 0, 0, 7); c.stroke() } }
        if (p.id === 'navet') { c.save(); c.beginPath(); c.ellipse(bx, by, R, R * ratio, 0, 0, 7); c.clip(); c.fillStyle = B; c.globalAlpha = 0.75; c.fillRect(bx - R, by - R, R * 2, R * 0.7); c.restore() }
        c.fillStyle = B; c.beginPath(); c.ellipse(bx + R * 0.05, by - R * ratio * 0.86, R * 0.2, R * 0.09, -0.3, 0, 7); c.fill()
      }
      break
    }
    case 'long':
      for (const [i, r] of [[-1, -0.35], [1, 0.2], [0, -0.05]] as const) {
        c.save(); c.translate(x, S * 0.52 + i * S * 0.12); c.rotate(r)
        const g = c.createLinearGradient(0, -S * 0.09, 0, S * 0.09); g.addColorStop(0, shade(A, 0.3)); g.addColorStop(0.5, A); g.addColorStop(1, shade(A, -0.35))
        c.fillStyle = g; c.beginPath(); c.moveTo(-S * 0.36, 0)
        if (p.id === 'carotte') { c.quadraticCurveTo(-S * 0.1, -S * 0.09, S * 0.3, -S * 0.085); c.quadraticCurveTo(S * 0.37, 0, S * 0.3, S * 0.085); c.quadraticCurveTo(-S * 0.1, S * 0.07, -S * 0.36, 0) } else c.roundRect(-S * 0.36, -S * 0.075, S * 0.7, S * 0.15, S * 0.07)
        c.fill(); c.fillStyle = B; c.beginPath(); c.roundRect(S * 0.32, -S * 0.03, S * 0.09, S * 0.06, 3); c.fill(); c.restore()
      }
      break
    case 'bunch':
      c.strokeStyle = shade(B, 0.1); c.lineWidth = S * 0.012
      for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.13; c.beginPath(); c.moveTo(x + a * S * 0.12, S * 0.86); c.quadraticCurveTo(x + a * S * 0.2, S * 0.6, x + a * S * 0.6, S * 0.34); c.stroke() }
      for (let i = 0; i < 46; i++) { const t = (i * 0.618) % 1; const a = (t - 0.5) * 2; const y = S * (0.14 + ((i * 0.37) % 1) * 0.42); c.fillStyle = shade(i % 3 ? A : B, ((i * 7) % 5) * 0.07 - 0.1); c.save(); c.translate(x + a * S * 0.33 * (1 - (y / S - 0.14) * 0.7), y); c.rotate(a + i); c.beginPath(); c.ellipse(0, 0, S * 0.065, S * 0.034, 0, 0, 7); c.fill(); c.restore() }
      c.fillStyle = '#d62839'; c.fillRect(x - S * 0.07, S * 0.68, S * 0.14, S * 0.025)
      break
    case 'heap': {
      const powder = !p.id.startsWith('olives') && p.id !== 'dattes'
      if (powder) {
        const g = c.createLinearGradient(x - S * 0.36, 0, x + S * 0.36, 0); g.addColorStop(0, shade(A, -0.25)); g.addColorStop(0.4, shade(A, 0.2)); g.addColorStop(1, shade(A, -0.35))
        c.fillStyle = g; c.beginPath(); c.moveTo(x, S * 0.16); c.quadraticCurveTo(x + S * 0.12, S * 0.42, x + S * 0.34, S * 0.66); c.lineTo(x - S * 0.34, S * 0.66); c.quadraticCurveTo(x - S * 0.12, S * 0.42, x, S * 0.16); c.fill()
      } else for (let i = 0; i < 34; i++) { const row = Math.floor(i / 9); const col = i % 9; const s = p.id === 'dattes' ? 1.35 : 1; ball(x + (col - 4) * S * 0.078 * (1 - row * 0.17) + ((i * 13) % 5) * 1.2, S * (0.62 - row * 0.1) - (4 - Math.abs(col - 4)) * S * 0.012, S * 0.052 * s, S * 0.044 * s, i % 4 ? A : B) }
      c.fillStyle = '#b98a52'; c.beginPath(); c.moveTo(x - S * 0.4, S * 0.62); c.lineTo(x + S * 0.4, S * 0.62); c.lineTo(x + S * 0.31, S * 0.87); c.quadraticCurveTo(x, S * 0.92, x - S * 0.31, S * 0.87); c.closePath(); c.fill()
      c.fillStyle = '#a47540'; c.beginPath(); c.roundRect(x - S * 0.42, S * 0.6, S * 0.84, S * 0.06, S * 0.03); c.fill()
      break
    }
    case 'disc': case 'slab': {
      for (const i of [1, 0]) {
        const y = S * 0.56 + i * S * 0.13
        c.fillStyle = B; c.beginPath(); if (p.shape === 'slab') { c.save(); c.translate(x, y + S * 0.035); c.scale(1, 0.5); c.rotate(0.78); c.roundRect(-S * 0.27, -S * 0.27, S * 0.54, S * 0.54, S * 0.05); c.restore() } else c.ellipse(x, y + S * 0.045, S * 0.38, S * 0.2, 0, 0, 7); c.fill()
        const g = c.createRadialGradient(x - S * 0.1, y - S * 0.06, 2, x, y, S * 0.4); g.addColorStop(0, shade(A, 0.3)); g.addColorStop(0.75, A); g.addColorStop(1, B)
        c.fillStyle = g; c.beginPath(); if (p.shape === 'slab') { c.save(); c.translate(x, y); c.scale(1, 0.5); c.rotate(0.78); c.roundRect(-S * 0.27, -S * 0.27, S * 0.54, S * 0.54, S * 0.05); c.restore() } else c.ellipse(x, y, S * 0.38, S * 0.2, 0, 0, 7); c.fill()
      }
      c.fillStyle = p.id === 'baghrir' ? shade(B, -0.1) : shade(B, 0.12)
      const n = p.id === 'baghrir' ? 60 : 16
      for (let i = 0; i < n; i++) { const a = i * 2.4; const r = Math.sqrt(i / n) * 0.33; c.beginPath(); c.ellipse(x + Math.cos(a) * r * S, S * 0.56 + Math.sin(a) * r * S * 0.5, S * 0.009, S * 0.006, 0, 0, 7); c.fill() }
      break
    }
    case 'flower':
      for (const [a, b] of [[-0.16, 0.08], [0.17, 0.1], [0, -0.1]] as const) {
        c.strokeStyle = A; c.lineWidth = S * 0.055; c.lineCap = 'round'
        for (let i = 0; i < 6; i++) { const t = (i * Math.PI) / 3; c.beginPath(); c.ellipse(x + a * S + Math.cos(t) * S * 0.07, S * 0.52 + b * S + Math.sin(t) * S * 0.06, S * 0.075, S * 0.035, t, 0, 7); c.stroke() }
        c.fillStyle = B; for (let i = 0; i < 10; i++) { c.beginPath(); c.arc(x + a * S + Math.cos(i * 2.4) * S * 0.1, S * 0.52 + b * S + Math.sin(i * 2.4) * S * 0.08, S * 0.008, 0, 7); c.fill() }
      }
      break
    case 'crescent':
      for (const [i, y] of [[0, 0.36], [1, 0.55], [2, 0.74]] as const) { c.strokeStyle = B; c.lineWidth = S * 0.135; c.lineCap = 'round'; const q = x + (i - 1) * S * 0.05; c.beginPath(); c.arc(q, y * S - S * 0.14, S * 0.25, 0.55, Math.PI - 0.55); c.stroke(); c.strokeStyle = shade(A, 0.1); c.lineWidth = S * 0.105; c.beginPath(); c.arc(q, y * S - S * 0.15, S * 0.25, 0.55, Math.PI - 0.55); c.stroke() }
      break
    case 'tagine': {
      c.fillStyle = cyl(x - w * 0.42, w * 0.84, A); c.beginPath(); c.moveTo(x - w * 0.06, top + h * 0.08); c.quadraticCurveTo(x - w * 0.12, top + h * 0.45, x - w * 0.42, top + h * 0.72); c.lineTo(x + w * 0.42, top + h * 0.72); c.quadraticCurveTo(x + w * 0.12, top + h * 0.45, x + w * 0.06, top + h * 0.08); c.fill()
      c.beginPath(); c.arc(x, top + h * 0.05, w * 0.065, 0, 7); c.fill()
      c.fillStyle = cyl(x - w / 2, w, B); c.beginPath(); c.moveTo(x - w / 2, top + h * 0.72); c.lineTo(x + w / 2, top + h * 0.72); c.quadraticCurveTo(x + w * 0.42, base, x + w * 0.25, base); c.lineTo(x - w * 0.25, base); c.quadraticCurveTo(x - w * 0.42, base, x - w / 2, top + h * 0.72); c.fill()
      c.strokeStyle = '#f2dcc0'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - w * 0.3, top + h * 0.58); c.lineTo(x + w * 0.3, top + h * 0.58); c.stroke()
      break
    }
    case 'teapot':
      c.save(); c.translate(0, S * 0.02); drawTeapot(c, x, S * 0.5, S * 0.36, A, B); c.restore()
      break
    case 'glass': {
      const g = cyl(x - w * 0.42, w * 0.84, A); c.globalAlpha = 0.82; c.fillStyle = g; c.beginPath(); c.moveTo(x - w * 0.44, top); c.lineTo(x + w * 0.44, top); c.lineTo(x + w * 0.32, base); c.lineTo(x - w * 0.32, base); c.closePath(); c.fill(); c.globalAlpha = 1
      c.fillStyle = B; c.fillRect(x - w * 0.42, top + h * 0.12, w * 0.84, h * 0.035); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(x, top, w * 0.44, w * 0.07, 0, 0, 7); c.fill()
      break
    }
    case 'bowl':
      c.fillStyle = cyl(x - w / 2, w, A); c.beginPath(); c.moveTo(x - w / 2, top); c.lineTo(x + w / 2, top); c.quadraticCurveTo(x + w * 0.42, base - h * 0.1, x + w * 0.18, base); c.lineTo(x - w * 0.18, base); c.quadraticCurveTo(x - w * 0.42, base - h * 0.1, x - w / 2, top); c.fill()
      c.fillStyle = B; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(x + (i - 4) * w * 0.1, top + h * 0.34, w * 0.032, 0, 7); c.fill() }
      c.strokeStyle = B; c.lineWidth = 3; c.beginPath(); c.moveTo(x - w * 0.47, top + h * 0.16); c.lineTo(x + w * 0.47, top + h * 0.16); c.moveTo(x - w * 0.42, top + h * 0.52); c.lineTo(x + w * 0.42, top + h * 0.52); c.stroke()
      c.fillStyle = shade(A, -0.14); c.beginPath(); c.ellipse(x, top, w / 2, w * 0.09, 0, 0, 7); c.fill()
      break
  }
}

function drawTeapot(c: Ctx, x: number, y: number, s: number, A: string, B: string) {
  const g = c.createLinearGradient(x - s, 0, x + s, 0)
  g.addColorStop(0, shade(B, -0.3)); g.addColorStop(0.3, shade(A, 0.5)); g.addColorStop(0.6, A); g.addColorStop(1, shade(B, -0.35))
  c.fillStyle = g; c.strokeStyle = shade(B, -0.1); c.lineCap = 'round'
  c.lineWidth = s * 0.12; c.beginPath(); c.moveTo(x - s * 0.5, y + s * 0.4); c.bezierCurveTo(x - s * 1.15, y + s * 0.3, x - s * 1.0, y - s * 0.5, x - s * 0.3, y - s * 0.3); c.stroke()
  c.lineWidth = s * 0.17; c.beginPath(); c.moveTo(x + s * 0.5, y + s * 0.35); c.quadraticCurveTo(x + s * 0.85, y + s * 0.1, x + s * 0.98, y - s * 0.45); c.stroke()
  c.beginPath(); c.moveTo(x - s * 0.45, y + s * 0.85); c.quadraticCurveTo(x - s * 0.85, y + s * 0.15, x - s * 0.3, y - s * 0.3); c.lineTo(x + s * 0.3, y - s * 0.3); c.quadraticCurveTo(x + s * 0.85, y + s * 0.15, x + s * 0.45, y + s * 0.85); c.closePath(); c.fill()
  c.beginPath(); c.moveTo(x - s * 0.3, y - s * 0.34); c.quadraticCurveTo(x, y - s * 1.1, x + s * 0.3, y - s * 0.34); c.closePath(); c.fill()
  c.beginPath(); c.arc(x, y - s * 0.86, s * 0.09, 0, 7); c.fill()
}
