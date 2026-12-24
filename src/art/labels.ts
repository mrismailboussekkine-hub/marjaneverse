import type { Product } from '../data/products.ts'
import { arch, drawMotif, khatam, type Ctx } from './motifs.ts'

export const LATIN = '"Alexandria Variable"'
export const ARABIC = '"Alexandria Variable"'

/** Largest size that fits the width, on up to two lines. */
export function fitText(c: Ctx, text: string, x: number, y: number, maxW: number, size: number, weight: number, maxLines = 2): number {
  const words = text.split(' ')
  for (let px = size; ; px *= 0.92) {
    c.font = `${weight} ${px}px ${LATIN}, sans-serif`
    const lines: string[] = []
    let line = ''
    for (const w of words) {
      const next = line ? `${line} ${w}` : w
      if (line && c.measureText(next).width > maxW) {
        lines.push(line)
        line = w
      } else line = next
    }
    lines.push(line)
    if ((lines.length <= maxLines && lines.every((l) => c.measureText(l).width <= maxW)) || px < size * 0.3) {
      const lh = px * 1.02
      lines.forEach((l, i) => c.fillText(l, x, y + (i - (lines.length - 1) / 2) * lh))
      return lines.length * lh
    }
  }
}

function zelligeBand(c: Ctx, y: number, h: number, w: number, a: string, b: string) {
  c.save()
  c.beginPath(); c.rect(0, y, w, h); c.clip()
  c.fillStyle = a; c.fillRect(0, y, w, h)
  c.fillStyle = b
  const r = h * 0.5
  for (let x = r; x < w + r; x += r * 2) { khatam(c, x, y + r, r * 0.94); c.fill() }
  c.fillStyle = a
  for (let x = r; x < w + r; x += r * 2) { khatam(c, x, y + r, r * 0.46, 0.765, 0); c.fill() }
  c.restore()
}

/** Front of pack. Works at any size, so the held product gets a sharp one. */
export function drawLabel(c: Ctx, p: Product, w: number, h: number) {
  const L = p.label
  if (!L) return
  const { bg, fg, ac } = L
  const cx = w / 2
  // Very flat packs lay out in a row instead of a column.
  const wide = w / h > 1.6
  c.save()
  c.beginPath(); c.rect(0, 0, w, h); c.clip()
  c.fillStyle = bg; c.fillRect(0, 0, w, h)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  const fr = p.name[0]
  const ar = p.name[2]

  if (wide) {
    c.fillStyle = ac; c.fillRect(0, 0, h * 1.05, h)
    drawMotif(c, L.motif, h * 0.52, h * 0.5, h * 0.36, fg === ac ? '#fff' : bg, fg)
    const tx = h * 1.05 + (w - h * 1.05) / 2
    const tw = (w - h * 1.05) * 0.88
    c.fillStyle = fg
    fitText(c, p.brand.toUpperCase(), tx, h * 0.17, tw, h * 0.15, 800, 1)
    fitText(c, fr, tx, h * 0.48, tw, h * 0.26, 800)
    fitText(c, ar, tx, h * 0.83, tw, h * 0.2, 700, 1)
    c.restore()
    return
  }

  let motifY = h * 0.4
  let motifS = w * 0.24
  let nameY = h * 0.69
  let nameColor = fg
  switch (L.style) {
    case 'band':
      c.fillStyle = fg; c.fillRect(0, h * 0.58, w, h * 0.23)
      c.fillStyle = ac; c.fillRect(0, h * 0.555, w, h * 0.025); c.fillRect(0, h * 0.81, w, h * 0.012)
      nameColor = bg
      motifY = h * 0.36
      break
    case 'arch':
      c.fillStyle = ac; arch(c, cx, h * 0.15, w * 0.68, h * 0.57); c.fill()
      c.fillStyle = bg; arch(c, cx, h * 0.18, w * 0.58, h * 0.575); c.fill()
      motifY = h * 0.38; motifS = w * 0.2
      break
    case 'medal':
      c.fillStyle = ac; c.beginPath(); c.arc(cx, h * 0.36, w * 0.34, 0, 7); c.fill()
      c.fillStyle = bg; c.beginPath(); c.arc(cx, h * 0.36, w * 0.305, 0, 7); c.fill()
      motifY = h * 0.36; motifS = w * 0.21
      break
    case 'split':
      c.fillStyle = ac; c.beginPath(); c.moveTo(0, h * 0.5); c.quadraticCurveTo(w * 0.5, h * 0.32, w, h * 0.42); c.lineTo(w, 0); c.lineTo(0, 0); c.closePath(); c.globalAlpha = 0.92; c.fill(); c.globalAlpha = 1
      motifY = h * 0.35
      break
    case 'zellige':
      zelligeBand(c, 0, h * 0.13, w, ac, bg === ac ? fg : bg)
      zelligeBand(c, h * 0.9, h * 0.1, w, ac, bg === ac ? fg : bg)
      motifY = h * 0.41; motifS = w * 0.22
      break
    case 'stripe':
      c.fillStyle = ac
      for (let i = 0; i < 9; i += 2) c.fillRect((i * w) / 9, 0, w / 9, h * 0.52)
      c.fillStyle = bg; c.beginPath(); c.arc(cx, h * 0.32, w * 0.31, 0, 7); c.fill()
      motifY = h * 0.32
      break
  }
  const brandOnAccent = L.style === 'split' || L.style === 'stripe'
  c.fillStyle = L.style === 'stripe' ? fg : brandOnAccent ? contrast(ac) : fg
  if (L.style === 'stripe') { c.fillStyle = bg; c.fillRect(w * 0.12, h * 0.035, w * 0.76, h * 0.085); c.fillStyle = fg }
  fitText(c, p.brand.toUpperCase(), cx, L.style === 'zellige' ? h * 0.2 : h * 0.08, w * (L.style === 'stripe' ? 0.7 : 0.88), h * 0.075, 900, 1)
  drawMotif(c, L.motif, cx, motifY, motifS, L.style === 'split' ? contrast(ac) : fg, L.style === 'split' ? bg : ac)
  c.fillStyle = nameColor
  fitText(c, fr, cx, nameY, w * 0.88, h * 0.098, 800)
  c.fillStyle = fg
  const arY = L.style === 'band' ? h * 0.872 : h * 0.825
  fitText(c, ar, cx, L.style === 'zellige' ? h * 0.8 : arY, w * 0.86, h * 0.078, 700, 1)
  if (L.style !== 'zellige') { c.globalAlpha = 0.75; fitText(c, p.size, cx, h * 0.948, w * 0.6, h * 0.045, 600, 1) }
  c.restore()
}

export function contrast(hex: string): string {
  const n = parseInt(hex.slice(1), 16)
  const l = ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255
  return l > 0.62 ? '#17223a' : '#ffffff'
}

export function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16)
  const f = (v: number) => Math.round(Math.min(255, Math.max(0, k < 0 ? v * (1 + k) : v + (255 - v) * k)))
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`
}
