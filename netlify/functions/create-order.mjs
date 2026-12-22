// Creates an order server-side: prices are re-read from Firestore (client
// prices are never trusted), stock is decremented in a transaction, and the
// idempotency key prevents duplicate orders on double-tap / retry.
import { db, requireUser, json, fail, parseBody, createRazorpayOrder } from './_shared.mjs'
import { priceCart } from '../../src/lib/orderLogic.js'

export async function handler(event) {
  if (event.httpMethod !== 'POST') return json(405, { error: 'POST only' })
  try {
    const user = await requireUser(event)
    const { items, couponCode, paymentMethod, address, idempotencyKey } = parseBody(event)
    if (!Array.isArray(items) || items.length === 0) throw new Error('Cart is empty')
    if (!['cod', 'razorpay'].includes(paymentMethod)) throw new Error('Invalid payment method')
    if (!address?.name || !/^[1-9][0-9]{5}$/.test(address.pin || '')) throw new Error('Valid address with 6-digit PIN required')
    if (!idempotencyKey) throw new Error('idempotencyKey required')

    const firestore = db()
    const orderDocId = `${user.uid}_${String(idempotencyKey).replace(/[^a-zA-Z0-9_-]/g, '')}`
    const orderRef = firestore.collection('orders').doc(orderDocId)

    const order = await firestore.runTransaction(async (tx) => {
      const existing = await tx.get(orderRef)
      if (existing.exists) return { ...existing.data(), duplicate: true }

      const productRefs = items.map((i) => firestore.collection('products').doc(i.productId))
      const productSnaps = await Promise.all(productRefs.map((r) => tx.get(r)))
      const products = productSnaps.map((snap, i) => {
        if (!snap.exists) throw new Error(`Product ${items[i].productId} not found`)
        return { id: snap.id, ...snap.data() }
      })

      let coupon = null
      if (couponCode) {
        const cSnap = await tx.get(firestore.collection('coupons').doc(String(couponCode).toUpperCase()))
        if (!cSnap.exists) throw new Error('Coupon not found')
        coupon = { code: cSnap.id, ...cSnap.data() }
      }

      // Server-side repricing + stock validation (throws on oversell/bad coupon)
      const { lines, totals } = priceCart(products, items, coupon, paymentMethod)

      // Decrement stock inside the same transaction — no overselling.
      lines.forEach((line) => {
        const p = products.find((x) => x.id === line.productId)
        tx.update(firestore.collection('products').doc(line.productId), { stock: p.stock - line.qty })
      })

      const newOrder = {
        id: 'AC' + Date.now().toString(36).toUpperCase(),
        userId: user.uid, userName: user.name, lines, ...totals,
        couponCode: coupon?.code || null,
        paymentMethod,
        paymentStatus: paymentMethod === 'cod' ? 'Pay on delivery' : 'Pending payment',
        address, idempotencyKey, status: 'Placed',
        placedAt: Date.now(), stockRestored: false,
      }
      tx.set(orderRef, newOrder)
      return newOrder
    })

    if (paymentMethod === 'razorpay' && order.paymentStatus !== 'Paid (test mode)') {
      if (!order.razorpayOrderId) {
        const rzp = await createRazorpayOrder(order.totalPaise, order.id)
        await orderRef.update({ razorpayOrderId: rzp.id })
        order.razorpayOrderId = rzp.id
      }
      return json(200, {
        order,
        razorpayOrder: { id: order.razorpayOrderId, amount: order.totalPaise, currency: 'INR' },
      })
    }
    return json(200, { order })
  } catch (err) {
    return fail(err)
  }
}
