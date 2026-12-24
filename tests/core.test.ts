import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addLine, clampQty, lineTotal, missionStars, setLine, totals, type Priced } from '../src/core/cart.ts'
import { Governor } from '../src/core/governor.ts'
import { formatMAD, makeChange, roundCash } from '../src/core/money.ts'
import { NavGrid, resolveCircle } from '../src/core/nav.ts'

const oil: Priced = { id: 'oil', price: 6990, per: 'u', terroir: 'meknes' }
const carrot: Priced = { id: 'carrot', price: 650, per: 'kg' }
const find = (id: string) => [oil, carrot].find((p) => p.id === id)

test('formats dirhams the Moroccan way', () => {
  assert.equal(formatMAD(6990), '69,90')
  assert.equal(formatMAD(123450), '1\u202f234,50')
  assert.equal(formatMAD(5), '0,05')
})

test('change always adds up and uses real denominations', () => {
  for (const amount of [0, 10, 130, 9990, 12340, 38870]) {
    const sum = makeChange(amount).reduce((s, c) => s + c.value * c.count, 0)
    assert.equal(sum, roundCash(amount))
  }
  assert.deepEqual(makeChange(3010), [{ value: 2000, count: 1 }, { value: 1000, count: 1 }, { value: 10, count: 1 }])
})

test('weighed goods are priced by the gram and rounded to a coin', () => {
  assert.equal(lineTotal(carrot, 750), 490)
  assert.equal(clampQty(carrot, 333), 250)
  assert.equal(clampQty(oil, 99), 24)
})

test('adding merges lines, zero removes them', () => {
  let lines = addLine([], oil, 1)
  lines = addLine(lines, oil, 2)
  assert.deepEqual(lines, [{ id: 'oil', qty: 3 }])
  assert.deepEqual(setLine(lines, oil, 0), [])
})

test('harvest stamps discount only their own terroir', () => {
  const lines = [{ id: 'oil', qty: 1 }, { id: 'carrot', qty: 1000 }]
  assert.equal(totals(lines, find, []).total, 7640)
  const t = totals(lines, find, ['meknes'])
  assert.equal(t.discount, 700)
  assert.equal(t.total, 6940)
  assert.equal(totals(lines, find, ['souss']).discount, 0)
})

test('stars need the full list first', () => {
  const m = { id: 'm', budget: 8000, items: ['oil', 'carrot'] }
  const half = [{ id: 'oil', qty: 1 }]
  assert.equal(missionStars(m, half, totals(half, find, ['meknes'])).stars, 0)
  const full = [...half, { id: 'carrot', qty: 500 }]
  assert.equal(missionStars(m, full, totals(full, find, [])).stars, 2)
  assert.equal(missionStars(m, full, totals(full, find, ['meknes'])).stars, 3)
})

test('paths go around shelves', () => {
  const shelf = { x0: -1, z0: -4, x1: 1, z1: 6 }
  const nav = new NavGrid({ x0: -6, z0: -6, x1: 6, z1: 6 }, [shelf])
  const path = nav.path({ x: -4, z: 4 }, { x: 4, z: 4 })
  assert.ok(path.length >= 3)
  for (let i = 1; i < path.length; i++) assert.ok(nav.clear(path[i - 1]!, path[i]!))
  const sealed = new NavGrid({ x0: -6, z0: -6, x1: 6, z1: 6 }, [{ x0: -1, z0: -6, x1: 1, z1: 6 }])
  assert.deepEqual(sealed.path({ x: -4, z: 0 }, { x: 4, z: 0 }), [])
})

test('collisions never leave the player inside a shelf', () => {
  const r = { x0: -1, z0: -1, x1: 1, z1: 1 }
  for (const p of [{ x: 0, z: 0 }, { x: 1.2, z: 0 }, { x: 1.1, z: 1.1 }]) {
    const q = resolveCircle(p, 0.4, [r])
    const d = Math.hypot(q.x - Math.min(Math.max(q.x, -1), 1), q.z - Math.min(Math.max(q.z, -1), 1))
    assert.ok(d >= 0.4 - 1e-6)
  }
})

test('governor lowers resolution, then detail, and does not oscillate', () => {
  const g = new Governor({ minScale: 0.6, maxScale: 1, targetMs: 16.7 })
  // A GPU limited by pixels: resolution pays off, then detail goes too
  for (let i = 0; i < 400; i++) g.frame(14 + 24 * g.scale ** 2)
  assert.equal(g.scale, 0.6)
  assert.ok(g.relief > 0)
  // A 30 Hz display or a slow processor: fewer pixels change nothing, so stay sharp
  const c = new Governor({ minScale: 0.6, maxScale: 1, targetMs: 16.7 })
  for (let i = 0; i < 400; i++) c.frame(33.3)
  assert.equal(c.scale, 1)
  assert.ok(c.relief > 0)
  // A hitch every second is not a reason to blur the picture
  const j = new Governor({ minScale: 0.6, maxScale: 1, targetMs: 16.7 })
  for (let i = 0; i < 600; i++) j.frame(i % 50 === 7 ? 190 : 16.7)
  assert.equal(j.scale, 1)
  j.limits(0.9, 1.5)
  assert.equal(j.scale, 1.5)
  const h = new Governor({ minScale: 0.6, maxScale: 1, targetMs: 16.7 })
  let flips = 0
  for (let i = 0; i < 2400; i++) if (h.frame(h.scale > 0.8 ? 22 : 16.6)) flips++
  assert.ok(h.scale <= 0.85 && flips < 8, `scale ${h.scale}, flips ${flips}`)
  assert.equal(new Governor({ minScale: 0.6, maxScale: 1, targetMs: 16.7 }).frame(4000), false)
})
