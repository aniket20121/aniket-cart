// Seeds Firestore with the 44 demo products + coupons.
// Usage (after creating Firebase project + service account):
//   FIREBASE_SERVICE_ACCOUNT_BASE64=<base64> node scripts/seed-firestore.mjs
// Or point GOOGLE_APPLICATION_CREDENTIALS at the service-account JSON file.
import { initializeApp, cert, applicationDefault } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { seedProducts, seedCoupons } from '../src/data/products.js'

const b64 = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64
initializeApp({
  credential: b64
    ? cert(JSON.parse(Buffer.from(b64, 'base64').toString('utf8')))
    : applicationDefault(),
})

const db = getFirestore()
const batch = db.batch()
for (const p of seedProducts()) {
  const { id, ...data } = p
  batch.set(db.collection('products').doc(id), data)
}
for (const c of seedCoupons()) {
  const { code, ...data } = c
  batch.set(db.collection('coupons').doc(code), data)
}
await batch.commit()
console.log(`Seeded ${seedProducts().length} products and ${seedCoupons().length} coupons ✅`)
