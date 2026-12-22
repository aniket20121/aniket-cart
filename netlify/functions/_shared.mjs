// Shared server helpers for Netlify Functions.
// Secrets come ONLY from Netlify env vars — never commit them.
import { initializeApp, cert, getApps } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import crypto from 'node:crypto'

export function db() {
  if (!getApps().length) {
    const b64 = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64
    if (!b64) throw new Error('FIREBASE_SERVICE_ACCOUNT_BASE64 env var is not set in Netlify')
    const serviceAccount = JSON.parse(Buffer.from(b64, 'base64').toString('utf8'))
    initializeApp({ credential: cert(serviceAccount) })
  }
  return getFirestore()
}

export async function requireUser(event) {
  const header = event.headers.authorization || event.headers.Authorization || ''
  const token = header.replace(/^Bearer\s+/i, '')
  if (!token) throw Object.assign(new Error('Login required'), { status: 401 })
  db() // ensure app initialised
  const decoded = await getAuth().verifyIdToken(token)
  const adminEmails = (process.env.ADMIN_EMAILS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)
  return {
    uid: decoded.uid,
    email: decoded.email || '',
    name: decoded.name || decoded.email || 'Customer',
    isAdmin: decoded.admin === true || adminEmails.includes((decoded.email || '').toLowerCase()),
  }
}

export const json = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

export const fail = (err) => json(err.status || 400, { error: err.message || 'Request failed' })

export function parseBody(event) {
  try { return JSON.parse(event.body || '{}') } catch { throw new Error('Invalid JSON body') }
}

// Razorpay signature: HMAC_SHA256(order_id + "|" + payment_id, key_secret)
export function verifyRazorpaySignature(orderId, paymentId, signature) {
  const secret = process.env.RAZORPAY_KEY_SECRET
  if (!secret) throw new Error('RAZORPAY_KEY_SECRET env var is not set in Netlify')
  const expected = crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex')
  const a = Buffer.from(expected)
  const b = Buffer.from(signature || '')
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

export async function createRazorpayOrder(amountPaise, receipt) {
  const keyId = process.env.RAZORPAY_KEY_ID
  const secret = process.env.RAZORPAY_KEY_SECRET
  if (!keyId || !secret) throw new Error('Razorpay test keys are not set in Netlify env vars')
  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Basic ' + Buffer.from(`${keyId}:${secret}`).toString('base64'),
    },
    body: JSON.stringify({ amount: amountPaise, currency: 'INR', receipt, notes: { store: 'Aniket Cart demo' } }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error?.description || 'Razorpay order creation failed')
  return data
}

export const STEP_MS = Math.max(1, Number(process.env.DEMO_STEP_MINUTES || 2)) * 60 * 1000
