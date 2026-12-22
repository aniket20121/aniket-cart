import { describe, it, expect } from 'vitest'
import {
  percentOff, subtotalPaise, couponDiscountPaise, deliveryFeePaise, orderTotals,
  gstBreakup, averageRating, effectiveStatus, canCancel, canReturn, formatINR,
} from '../src/lib/money.js'

describe('percentOff', () => {
  it('rounds as specified', () => {
    expect(percentOff(100000, 75000)).toBe(25)
    expect(percentOff(499900, 249900)).toBe(50)
    expect(percentOff(129900, 69900)).toBe(46)
    expect(percentOff(100000, 100000)).toBe(0)
    expect(percentOff(0, 0)).toBe(0)
  })
})

describe('subtotal + totals (integer paise)', () => {
  const items = [
    { pricePaise: 249900, mrpPaise: 499900, qty: 1 },
    { pricePaise: 69900, mrpPaise: 129900, qty: 2 },
  ]
  it('subtotal = sum(price × qty)', () => expect(subtotalPaise(items)).toBe(389700))
  it('free delivery from ₹499, else ₹40', () => {
    expect(deliveryFeePaise(49899)).toBe(4000)
    expect(deliveryFeePaise(49900)).toBe(0)
    expect(deliveryFeePaise(0)).toBe(0)
  })
  it('COD total = subtotal − coupon + delivery + ₹20', () => {
    const coupon = { code: 'X', type: 'percent', value: 10, minOrderPaise: 99900, maxDiscountPaise: 30000, active: true }
    const t = orderTotals({ items, coupon, paymentMethod: 'cod' })
    expect(t.discountPaise).toBe(30000) // 10% of 389700 = 38970, capped at 30000
    expect(t.deliveryPaise).toBe(0)
    expect(t.codFeePaise).toBe(2000)
    expect(t.totalPaise).toBe(389700 - 30000 + 0 + 2000)
  })
  it('small order pays delivery, online pays no COD fee', () => {
    const t = orderTotals({ items: [{ pricePaise: 29900, qty: 1 }], paymentMethod: 'razorpay' })
    expect(t.totalPaise).toBe(29900 + 4000)
    expect(t.codFeePaise).toBe(0)
  })
})

describe('coupons', () => {
  it('respects minimum order', () => {
    const c = { code: 'W', type: 'percent', value: 10, minOrderPaise: 99900, maxDiscountPaise: 30000, active: true }
    expect(couponDiscountPaise(c, 50000)).toBe(0)
    expect(couponDiscountPaise(c, 99900)).toBe(9990)
  })
  it('flat coupon capped by subtotal', () => {
    const c = { code: 'F', type: 'flat', value: 15000, minOrderPaise: 0, maxDiscountPaise: 15000, active: true }
    expect(couponDiscountPaise(c, 200000)).toBe(15000)
    expect(couponDiscountPaise({ ...c, maxDiscountPaise: 0 }, 10000)).toBe(10000)
  })
  it('inactive coupon gives 0', () => {
    expect(couponDiscountPaise({ type: 'percent', value: 50, active: false }, 100000)).toBe(0)
  })
})

describe('GST breakup (inclusive prices)', () => {
  it('GST = amount × rate / (100 + rate)', () => {
    expect(gstBreakup(11800, 18)).toEqual({ gstPaise: 1800, taxablePaise: 10000, ratePercent: 18 })
    expect(gstBreakup(10500, 5).gstPaise).toBe(500)
    expect(gstBreakup(10000, 0).gstPaise).toBe(0)
  })
})

describe('ratings + formatting', () => {
  it('average rating', () => {
    expect(averageRating([5, 4, 4])).toBe(4.3)
    expect(averageRating([])).toBe(0)
  })
  it('INR formatting', () => {
    expect(formatINR(249900)).toBe('₹2,499')
    expect(formatINR(49900)).toBe('₹499')
  })
})

describe('order status timeline', () => {
  const step = 2 * 60 * 1000
  const order = { status: 'Placed', placedAt: 1000000 }
  it('auto-advances every step and caps at Delivered', () => {
    expect(effectiveStatus(order, 1000000, step)).toBe('Placed')
    expect(effectiveStatus(order, 1000000 + step, step)).toBe('Packed')
    expect(effectiveStatus(order, 1000000 + 2 * step, step)).toBe('Shipped')
    expect(effectiveStatus(order, 1000000 + 99 * step, step)).toBe('Delivered')
  })
  it('cancel only before shipping', () => {
    expect(canCancel(order, 1000000 + step, step)).toBe(true)
    expect(canCancel(order, 1000000 + 2 * step, step)).toBe(false)
  })
  it('return only within 7 days of delivery', () => {
    const deliveredAt = 1000000 + 4 * step
    expect(canReturn(order, deliveredAt + 86400000, step)).toBe(true)
    expect(canReturn(order, deliveredAt + 8 * 86400000, step)).toBe(false)
    expect(canReturn(order, 1000000, step)).toBe(false)
  })
  it('cancelled stays cancelled', () => {
    expect(effectiveStatus({ ...order, status: 'Cancelled' }, 1000000 + 99 * step, step)).toBe('Cancelled')
  })
})
