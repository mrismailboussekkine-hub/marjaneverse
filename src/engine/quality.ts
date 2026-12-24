import type { Quality } from '../state.ts'

export type Tier = 'low' | 'medium' | 'high'
export interface TierSpec {
  tier: Tier
  /** Real screen pixels this tier may fill, whatever the browser or Windows zoom says */
  pixels: number
  maxDpr: number
  /** How far the governor may go below that, as a share of the starting resolution */
  floor: number
  msaa: boolean
  labelAtlas: number
  signScale: number
  aniso: number
  gloss: boolean
  sheen: boolean
  hiShapes: boolean
  hiDistance: number
  viewDistance: number
  density: number
  shoppers: number
  cartItems: number
}

export const TIERS: Record<Tier, TierSpec> = {
  low: { tier: 'low', pixels: 1.0e6, maxDpr: 1.5, floor: 0.6, msaa: false, labelAtlas: 1024, signScale: 0.5, aniso: 1, gloss: false, sheen: false, hiShapes: false, hiDistance: 0, viewDistance: 26, density: 0.72, shoppers: 4, cartItems: 16 },
  medium: { tier: 'medium', pixels: 2.1e6, maxDpr: 2, floor: 0.6, msaa: true, labelAtlas: 2048, signScale: 0.75, aniso: 4, gloss: true, sheen: true, hiShapes: true, hiDistance: 6, viewDistance: 40, density: 1, shoppers: 7, cartItems: 28 },
  high: { tier: 'high', pixels: 5.0e6, maxDpr: 2, floor: 0.65, msaa: true, labelAtlas: 4096, signScale: 1, aniso: 8, gloss: true, sheen: true, hiShapes: true, hiDistance: 14, viewDistance: 70, density: 1, shoppers: 11, cartItems: 48 },
}

export interface Gpu { ok: boolean; name: string; software: boolean; maxTexture: number }

export function probeGpu(): Gpu {
  const c = document.createElement('canvas')
  const gl = c.getContext('webgl2', { failIfMajorPerformanceCaveat: false })
  if (!gl) return { ok: false, name: 'none', software: false, maxTexture: 0 }
  // Firefox names the chip directly and warns about the extension; Chrome hides it behind the extension
  let name = String(gl.getParameter(gl.RENDERER))
  const ext = /^WebKit/i.test(name) && gl.getExtension('WEBGL_debug_renderer_info')
  if (ext) name = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
  const maxTexture = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  return { ok: maxTexture >= 2048, name, software: /swiftshader|llvmpipe|softpipe|basic render|software/i.test(name), maxTexture }
}

/** A first guess from the GPU name; the governor corrects it while you play. */
export function pickTier(q: Quality, gpu: Gpu): Tier {
  if (q !== 'auto') return q
  const cores = navigator.hardwareConcurrency || 4
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4
  const coarse = matchMedia('(pointer: coarse)').matches
  if (gpu.software || mem <= 2 || gpu.maxTexture < 4096) return 'low'
  // Firefox reports a whole family under one old name (an HD 620 says "HD Graphics 400, or similar"),
  // so the model number means nothing there: start in the middle and let the governor decide.
  const vague = /or similar/i.test(gpu.name) && /Intel/i.test(gpu.name)
  if (!vague && /(HD Graphics( (2|3|4|5)\d{2,3})?\b(?! 6))|GMA|Mali-(4|T6|T7)|Adreno.{0,6} [34]\d\d|PowerVR SGX|Radeon (HD|R[2-5])/i.test(gpu.name) && !/HD Graphics 6\d\d|Iris/i.test(gpu.name)) return 'low'
  if (/RTX|GTX|Quadro|Radeon (RX|Pro)|Arc\b|Apple M\d/i.test(gpu.name)) return 'high'
  if (coarse) return cores >= 8 && mem >= 6 ? 'medium' : 'low'
  return cores <= 2 ? 'low' : 'medium'
}

/** Canvas pixels per CSS pixel: as sharp as the screen, within the tier's budget. */
export function sharpness(spec: TierSpec, w: number, h: number, dpr: number): number {
  return Math.min(dpr || 1, spec.maxDpr, Math.sqrt(spec.pixels / Math.max(1, w * h)))
}
