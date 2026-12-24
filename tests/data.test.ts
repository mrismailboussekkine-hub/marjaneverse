import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addLine, defaultQty, totals, type CartLine } from '../src/core/cart.ts'
import { DEPARTMENTS } from '../src/data/departments.ts'
import { MISSIONS } from '../src/data/missions.ts'
import { PRODUCTS, productById, productsOf } from '../src/data/products.ts'

test('every product is complete and payable in real coins', () => {
  assert.equal(new Set(PRODUCTS.map((p) => p.id)).size, PRODUCTS.length)
  for (const p of PRODUCTS) {
    assert.ok(p.price > 0 && p.price % 10 === 0, p.id)
    assert.ok(!p.was || p.was > p.price, p.id)
    for (const t of [...p.name, ...p.note]) assert.ok(t.length > 1, p.id)
    assert.match(p.name[2], /[\u0600-\u06ff]/, p.id)
  }
})

test('every department is stocked', () => {
  for (const d of DEPARTMENTS) assert.ok(productsOf(d.id).length >= 4, d.id)
})

test('every mission can be finished inside its budget without the discount', () => {
  for (const m of MISSIONS) {
    let lines: CartLine[] = []
    for (const id of m.items) {
      const p = productById(id)
      assert.ok(p, `${m.id}: ${id}`)
      lines = addLine(lines, p, defaultQty(p))
    }
    const t = totals(lines, productById, [])
    assert.ok(t.total <= m.budget, `${m.id}: ${t.total} > ${m.budget}`)
    assert.ok(t.total >= m.budget * 0.7, `${m.id}: budget is too generous (${t.total} of ${m.budget})`)
    assert.ok(m.items.some((id) => productById(id)!.terroir), `${m.id} has no harvest star`)
  }
})
