// Only buyers can review: verifies a non-cancelled order containing the
// product exists for this user, then appends the review in a transaction.
import { db, requireUser, json, fail, parseBody } from './_shared.mjs'

export async function handler(event) {
  if (event.httpMethod !== 'POST') return json(405, { error: 'POST only' })
  try {
    const user = await requireUser(event)
    const { productId, rating, text } = parseBody(event)
    if (!productId || !(rating >= 1 && rating <= 5) || !String(text || '').trim())
      throw new Error('Product, 1–5 rating and review text required')

    const firestore = db()
    const ordersSnap = await firestore.collection('orders').where('userId', '==', user.uid).get()
    const bought = ordersSnap.docs.some((d) => {
      const o = d.data()
      return o.status !== 'Cancelled' && (o.lines || []).some((l) => l.productId === productId)
    })
    if (!bought) return json(403, { error: 'Only buyers can review this product' })

    const review = {
      id: 'r' + Date.now().toString(36),
      userName: user.name, rating, text: String(text).trim(),
      createdAt: Date.now(), verified: true,
    }
    const productRef = firestore.collection('products').doc(productId)
    await firestore.runTransaction(async (tx) => {
      const snap = await tx.get(productRef)
      if (!snap.exists) throw new Error('Product not found')
      tx.update(productRef, { reviews: [review, ...(snap.data().reviews || [])] })
    })
    return json(200, { review })
  } catch (err) {
    return fail(err)
  }
}
