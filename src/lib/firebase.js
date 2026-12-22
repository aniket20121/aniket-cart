// Real Firebase path — active only when VITE_FIREBASE_* env vars are set.
// With no env vars the app runs in local DEMO MODE (see store.jsx).
const cfg = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

export const firebaseConfigured = Boolean(cfg.apiKey && cfg.projectId && cfg.appId)
export const razorpayKeyId = import.meta.env.VITE_RAZORPAY_KEY_ID || ''

let appPromise = null
export async function getFirebase() {
  if (!firebaseConfigured) return null
  if (!appPromise) {
    appPromise = (async () => {
      const { initializeApp } = await import('firebase/app')
      const { getAuth } = await import('firebase/auth')
      const { getFirestore } = await import('firebase/firestore')
      const app = initializeApp(cfg)
      return { app, auth: getAuth(app), db: getFirestore(app) }
    })()
  }
  return appPromise
}

export async function firebaseSignUp(email, password, name) {
  const fb = await getFirebase()
  const { createUserWithEmailAndPassword, updateProfile } = await import('firebase/auth')
  const cred = await createUserWithEmailAndPassword(fb.auth, email, password)
  if (name) await updateProfile(cred.user, { displayName: name })
  return cred.user
}

export async function firebaseSignIn(email, password) {
  const fb = await getFirebase()
  const { signInWithEmailAndPassword } = await import('firebase/auth')
  const cred = await signInWithEmailAndPassword(fb.auth, email, password)
  return cred.user
}

export async function firebaseSignOut() {
  const fb = await getFirebase()
  if (!fb) return
  const { signOut } = await import('firebase/auth')
  await signOut(fb.auth)
}

// Products/coupons from Firestore when configured; caller falls back to seed data.
export async function fetchCatalogueFromFirestore() {
  const fb = await getFirebase()
  if (!fb) return null
  const { collection, getDocs } = await import('firebase/firestore')
  const [pSnap, cSnap] = await Promise.all([
    getDocs(collection(fb.db, 'products')),
    getDocs(collection(fb.db, 'coupons')),
  ])
  if (pSnap.empty) return null
  return {
    products: pSnap.docs.map((d) => ({ id: d.id, reviews: [], ...d.data() })),
    coupons: cSnap.docs.map((d) => ({ code: d.id, ...d.data() })),
  }
}

// Orders from Firestore: own orders, or all orders for admin.
export async function fetchOrdersFromFirestore(user) {
  const fb = await getFirebase()
  if (!fb || !user) return null
  const { collection, getDocs, query, where } = await import('firebase/firestore')
  const ref = user.role === 'admin'
    ? collection(fb.db, 'orders')
    : query(collection(fb.db, 'orders'), where('userId', '==', user.id))
  const snap = await getDocs(ref)
  return snap.docs.map((d) => d.data()).sort((a, b) => b.placedAt - a.placedAt)
}

// Authenticated call to a Netlify Function (server recalculates everything).
export async function callFunction(name, body) {
  const fb = await getFirebase()
  if (!fb || !fb.auth.currentUser) throw new Error('Login required')
  const token = await fb.auth.currentUser.getIdToken()
  const res = await fetch(`/.netlify/functions/${name}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`)
  return data
}
