import * as THREE from 'three'
export function khatamShape(r: number, inner = 0.765): THREE.Shape {
  const s = new THREE.Shape()
  for (let i = 0; i < 16; i++) { const a = Math.PI / 8 + (i * Math.PI) / 8, q = i % 2 ? r * inner : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q) }
  s.closePath()
  return s
}
