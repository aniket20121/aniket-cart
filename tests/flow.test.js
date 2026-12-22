import { describe, it, expect } from 'vitest'
import { seedProducts, seedCoupons } from '../src/data/products.js'
import { priceCart, applyStock, buildOrder, isValidPin } from '../src/lib/orderLogic.js'
import { canCancel } from '../src/lib/money.js'

// Scripted end-to-end logic flow mirroring the UI demo flow:
// search → cart → coupon → COD order → stock drops → cancel → stock returns
describe('catalogue', () => {
  it('has 40+ products across categories, all paise integers', () => {
    const products = seedProducts()
    expect(products.length).toBeGreaterThanOrEqual(40)
    expect(new Set(products.map((p) => p.category)).size).toBeGreaterThanOrEqual(6)
    for (const p of products) {
      expect(Number.isInteger(p.pricePaise)).toBe(true)
      expect(Number.isInteger(p.mrpPaise)).toBe(true)
      expect(p.pricePaise).toBeLessThanOrEqual(p.mrpPaise)
    }
  })
})

describe('order flow', () => {
  it('search → cart → coupon → COD → stock drops → cancel → stock returns', () => {
    let products = seedProducts()
    const coupons = seedCoupons()

    // search "headphones"
    const found = products.filter((p) => p.name.toLowerCase().includes('headphones'))
    expect(found.length).toBeGreaterThan(0)
    const target = found[0]
    const stockBefore = target.stock

    // cart: 1 × headphones (₹2,499) → WELCOME10 applies, capped ₹300
    const coupon = coupons.find((c) => c.code === 'WELCOME10')
    const { lines, totals } = priceCart(products, [{ productId: target.id, qty: 1 }], coupon, 'cod')
    expect(totals.subtotalPaise).toBe(target.pricePaise)
    expect(totals.discountPaise).toBe(24990) // 10% of ₹2,499
    expect(totals.deliveryPaise).toBe(0) // above ₹499
    expect(totals.codFeePaise).toBe(2000)
    expect(totals.totalPaise).toBe(target.pricePaise - 24990 + 2000)

    const order = buildOrder({
      id: 'TEST1', userId: 'u1', userName: 'Test', lines, totals,
      couponCode: 'WELCOME10', paymentMethod: 'cod',
      address: { name: 'Test', phone: '9876543210', line: 'Dummy', city: 'X', state: 'Y', pin: '560001' },
      idempotencyKey: 'test-key-1', now: Date.now(),
    })
    expect(order.status).toBe('Placed')

    // stock drops
    products = applyStock(products, lines, -1)
    expect(products.find((p) => p.id === target.id).stock).toBe(stockBefore - 1)

    // cancel before shipping → stock returns
    expect(canCancel(order)).toBe(true)
    products = applyStock(products, lines, +1)
    expect(products.find((p) => p.id === target.id).stock).toBe(stockBefore)
  })

  it('rejects overselling and invalid coupons', () => {
    const products = seedProducts()
    const p = products.find((x) => x.stock > 0 && x.stock < 100)
    expect(() => priceCart(products, [{ productId: p.id, qty: p.stock + 1 }], null, 'cod')).toThrow(/Only|out of stock/)
    const out = products.find((x) => x.stock === 0)
    expect(() => priceCart(products, [{ productId: out.id, qty: 1 }], null, 'cod')).toThrow(/out of stock/)
    const coupon = seedCoupons().find((c) => c.code === 'CART20') // min ₹1,999
    const cheap = products.find((x) => x.pricePaise < 50000 && x.stock > 0)
    expect(() => priceCart(products, [{ productId: cheap.id, qty: 1 }], coupon, 'cod')).toThrow(/more to use/)
    expect(() => priceCart(products, [], null, 'cod')).toThrow(/empty/)
  })

  it('PIN validation', () => {
    expect(isValidPin('560001')).toBe(true)
    expect(isValidPin('060001')).toBe(false)
    expect(isValidPin('56001')).toBe(false)
    expect(isValidPin('abcdef')).toBe(false)
  })
})
