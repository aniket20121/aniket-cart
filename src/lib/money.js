// Shared money logic — used by the frontend, demo mode, Netlify Functions and tests.
// ALL money is integer paise (₹1 = 100 paise). Never use floats for money.

export const FREE_DELIVERY_FROM_PAISE = 49900 // ₹499
export const DELIVERY_FEE_PAISE = 4000 // ₹40
export const COD_FEE_PAISE = 2000 // ₹20

export function formatINR(paise) {
  const rupees = Math.round(paise) / 100
  return '₹' + rupees.toLocaleString('en-IN', {
    minimumFractionDigits: Number.isInteger(rupees) ? 0 : 2,
    maximumFractionDigits: 2,
  })
}

export function percentOff(mrpPaise, pricePaise) {
  if (!mrpPaise || mrpPaise <= pricePaise) return 0
  return Math.round(((mrpPaise - pricePaise) / mrpPaise) * 100)
}

// items: [{ pricePaise, qty }]
export function subtotalPaise(items) {
  return items.reduce((sum, i) => sum + i.pricePaise * i.qty, 0)
}

// coupon: { code, type:'percent'|'flat', value, minOrderPaise, maxDiscountPaise, active }
// percent: value = % ; flat: value = paise off
export function couponDiscountPaise(coupon, subtotal) {
  if (!coupon || coupon.active === false) return 0
  if (subtotal < (coupon.minOrderPaise || 0)) return 0
  let discount
  if (coupon.type === 'percent') discount = Math.floor((subtotal * coupon.value) / 100)
  else discount = coupon.value
  if (coupon.maxDiscountPaise) discount = Math.min(discount, coupon.maxDiscountPaise)
  return Math.max(0, Math.min(discount, subtotal))
}

export function couponError(coupon, subtotal) {
  if (!coupon) return 'Coupon not found'
  if (coupon.active === false) return 'This coupon is not active'
  if (subtotal < (coupon.minOrderPaise || 0))
    return `Add ${formatINR(coupon.minOrderPaise - subtotal)} more to use ${coupon.code} (minimum ${formatINR(coupon.minOrderPaise)})`
  return null
}

export function deliveryFeePaise(subtotal) {
  if (subtotal === 0) return 0
  return subtotal >= FREE_DELIVERY_FROM_PAISE ? 0 : DELIVERY_FEE_PAISE
}

// paymentMethod: 'cod' | 'razorpay'
export function orderTotals({ items, coupon = null, paymentMethod = 'cod' }) {
  const subtotal = subtotalPaise(items)
  const discount = couponDiscountPaise(coupon, subtotal)
  const delivery = deliveryFeePaise(subtotal)
  const codFee = paymentMethod === 'cod' && subtotal > 0 ? COD_FEE_PAISE : 0
  const total = subtotal - discount + delivery + codFee
  const mrpTotal = items.reduce((s, i) => s + (i.mrpPaise || i.pricePaise) * i.qty, 0)
  return {
    subtotalPaise: subtotal,
    discountPaise: discount,
    deliveryPaise: delivery,
    codFeePaise: codFee,
    totalPaise: total,
    mrpTotalPaise: mrpTotal,
    savingsPaise: mrpTotal - subtotal + discount,
  }
}

// Prices are GST-inclusive. GST inside an amount = amount * rate / (100 + rate)
export function gstBreakup(amountPaise, ratePercent) {
  const gst = Math.round((amountPaise * ratePercent) / (100 + ratePercent))
  return { gstPaise: gst, taxablePaise: amountPaise - gst, ratePercent }
}

export function averageRating(ratings) {
  if (!ratings || ratings.length === 0) return 0
  return Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10
}

// ---- Order status timeline ----
export const ORDER_STATUSES = ['Placed', 'Packed', 'Shipped', 'Out for Delivery', 'Delivered']

// Effective status: time-based auto-advance (demo), never goes backwards vs stored status.
export function effectiveStatus(order, now = Date.now(), stepMs = 2 * 60 * 1000) {
  if (!order) return 'Placed'
  if (order.status === 'Cancelled' || order.status === 'Returned') return order.status
  const storedIdx = Math.max(0, ORDER_STATUSES.indexOf(order.status))
  const timeIdx = Math.min(ORDER_STATUSES.length - 1, Math.floor((now - order.placedAt) / stepMs))
  return ORDER_STATUSES[Math.max(storedIdx, timeIdx)]
}

export function deliveredAt(order, stepMs = 2 * 60 * 1000) {
  if (order.deliveredAt) return order.deliveredAt
  return order.placedAt + (ORDER_STATUSES.length - 1) * stepMs
}

export function canCancel(order, now = Date.now(), stepMs = 2 * 60 * 1000) {
  const s = effectiveStatus(order, now, stepMs)
  return s === 'Placed' || s === 'Packed'
}

export function canReturn(order, now = Date.now(), stepMs = 2 * 60 * 1000) {
  if (effectiveStatus(order, now, stepMs) !== 'Delivered') return false
  return now - deliveredAt(order, stepMs) <= 7 * 24 * 60 * 60 * 1000
}
