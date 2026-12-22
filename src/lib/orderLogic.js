// Pure order logic shared by demo mode + tests. The Netlify Functions mirror
// this server-side against Firestore (never trusting client prices).
import { orderTotals, couponError } from './money.js'

// cartItems: [{productId, qty}] ; products: full catalogue
export function priceCart(products, cartItems, coupon, paymentMethod) {
  if (!cartItems.length) throw new Error('Cart is empty')
  const lines = cartItems.map((item) => {
    const p = products.find((x) => x.id === item.productId)
    if (!p) throw new Error('A product in your cart no longer exists')
    if (item.qty < 1) throw new Error(`Invalid quantity for ${p.name}`)
    if (p.stock < item.qty)
      throw new Error(p.stock === 0 ? `${p.name} is out of stock` : `Only ${p.stock} left of ${p.name}`)
    return {
      productId: p.id, name: p.name, emoji: p.emoji, image: p.image,
      pricePaise: p.pricePaise, mrpPaise: p.mrpPaise, gstRate: p.gstRate, qty: item.qty,
    }
  })
  if (coupon) {
    const subtotal = lines.reduce((s, l) => s + l.pricePaise * l.qty, 0)
    const err = couponError(coupon, subtotal)
    if (err) throw new Error(err)
  }
  return { lines, totals: orderTotals({ items: lines, coupon, paymentMethod }) }
}

export function applyStock(products, lines, delta) {
  // delta -1 = reserve on order, +1 = restore on cancel/return
  return products.map((p) => {
    const line = lines.find((l) => l.productId === p.id)
    if (!line) return p
    return { ...p, stock: Math.max(0, p.stock + delta * line.qty) }
  })
}

export function buildOrder({ id, userId, userName, lines, totals, couponCode, paymentMethod, address, idempotencyKey, now = Date.now() }) {
  return {
    id, userId, userName, lines, ...totals,
    couponCode: couponCode || null,
    paymentMethod,
    paymentStatus: paymentMethod === 'cod' ? 'Pay on delivery' : 'Paid (test mode)',
    address, idempotencyKey,
    status: 'Placed', placedAt: now, stockRestored: false,
  }
}

export function isValidPin(pin) {
  return /^[1-9][0-9]{5}$/.test(String(pin || '').trim())
}
