// 7-day return after delivery; restores stock in a transaction.
import { db, requireUser, json, fail, parseBody, STEP_MS } from './_shared.mjs'
import { canReturn } from '../../src/lib/money.js'

export async function handler(event) {
  if (event.httpMethod !== 'POST') return json(405, { error: 'POST only' })
  try {
    const user = await requireUser(event)
    const { orderId } = parseBody(event)
    const firestore = db()
    const snap = await firestore.collection('orders').where('id', '==', orderId).limit(1).get()
    if (snap.empty) return json(404, { error: 'Order not found' })
    const ref = snap.docs[0].ref

    const order = await firestore.runTransaction(async (tx) => {
      const doc = await tx.get(ref)
      const o = doc.data()
      if (o.userId !== user.uid && !user.isAdmin) throw Object.assign(new Error('Not your order'), { status: 403 })
      if (o.status === 'Returned') return o
      if (!canReturn(o, Date.now(), STEP_MS)) throw new Error('Return window (7 days after delivery) is over or not delivered yet')
      if (!o.stockRestored) {
        for (const line of o.lines) {
          const pRef = firestore.collection('products').doc(line.productId)
          const pSnap = await tx.get(pRef)
          if (pSnap.exists) tx.update(pRef, { stock: (pSnap.data().stock || 0) + line.qty })
        }
      }
      tx.update(ref, { status: 'Returned', stockRestored: true, returnedAt: Date.now() })
      return { ...o, status: 'Returned', stockRestored: true }
    })
    return json(200, { order })
  } catch (err) {
    return fail(err)
  }
}
