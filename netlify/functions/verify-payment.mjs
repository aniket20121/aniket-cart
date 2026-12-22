// Verifies the Razorpay payment signature server-side before marking paid.
import { db, requireUser, json, fail, parseBody, verifyRazorpaySignature } from './_shared.mjs'

export async function handler(event) {
  if (event.httpMethod !== 'POST') return json(405, { error: 'POST only' })
  try {
    const user = await requireUser(event)
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = parseBody(event)
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature)
      throw new Error('Missing Razorpay payment fields')

    if (!verifyRazorpaySignature(razorpay_order_id, razorpay_payment_id, razorpay_signature))
      return json(400, { error: 'Payment signature verification failed' })

    const firestore = db()
    const snap = await firestore.collection('orders')
      .where('razorpayOrderId', '==', razorpay_order_id).limit(1).get()
    if (snap.empty) return json(404, { error: 'Order not found for this payment' })
    const doc = snap.docs[0]
    const order = doc.data()
    if (order.userId !== user.uid && !user.isAdmin) return json(403, { error: 'Not your order' })

    if (order.paymentStatus !== 'Paid (test mode)') {
      await doc.ref.update({
        paymentStatus: 'Paid (test mode)',
        razorpayPaymentId: razorpay_payment_id,
        paidAt: Date.now(),
      })
      order.paymentStatus = 'Paid (test mode)'
      order.razorpayPaymentId = razorpay_payment_id
    }
    return json(200, { order })
  } catch (err) {
    return fail(err)
  }
}
