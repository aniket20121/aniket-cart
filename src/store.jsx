import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { seedProducts, seedCoupons } from './data/products.js'
import { priceCart, applyStock, buildOrder } from './lib/orderLogic.js'
import { effectiveStatus, canCancel, canReturn } from './lib/money.js'
import { firebaseConfigured, firebaseSignIn, firebaseSignUp, firebaseSignOut, fetchCatalogueFromFirestore, fetchOrdersFromFirestore, getFirebase, callFunction } from './lib/firebase.js'

const KEY = 'aniket-cart-v1'
export const STEP_MS = Math.max(1, Number(import.meta.env.VITE_DEMO_STEP_MINUTES || 2)) * 60 * 1000
// Demo accounts exist ONLY in local demo mode (no Firebase configured).
// They have no password anywhere in this repo: one-tap demoLogin() below is
// the only way in, and it is hard-blocked when Firebase is configured, so
// these accounts can never be used against a live backend. Live admin
// access comes only from a Firebase custom claim (see signIn).
export const DEMO_ADMIN_EMAIL = 'admin@aniket-cart.demo'
export const DEMO_USER_EMAIL = 'user@aniket-cart.demo'
const DEMO_EMAILS = [DEMO_ADMIN_EMAIL, DEMO_USER_EMAIL]

// Demo-only password hashing so plain passwords are not sitting in localStorage.
// Real auth is Firebase Auth when env vars are configured.
const hash = (s) => { let h = 5381; for (const c of 'ac-salt-' + s) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0; return String(h) }
const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)

function seedState() {
  return {
    users: [
      { id: 'admin1', name: 'Aniket (Admin)', email: DEMO_ADMIN_EMAIL, passHash: hash(uid('nopw')), role: 'admin' },
      { id: 'user1', name: 'Demo User', email: DEMO_USER_EMAIL, passHash: hash(uid('nopw')), role: 'user' },
    ],
    currentUserId: null,
    firebaseUser: null,
    products: seedProducts(),
    coupons: seedCoupons(),
    orders: [],
    carts: {},       // userId -> [{productId, qty}]
    savedLater: {},  // userId -> [productId]
    wishlists: {},   // userId -> [productId]
    addresses: { user1: [{ id: 'addr1', name: 'Demo User', phone: '9876543210', line: '12, MG Road (dummy address)', city: 'Bengaluru', state: 'Karnataka', pin: '560001' }] },
    recentlyViewed: [],
  }
}

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return seedState()
    const parsed = JSON.parse(raw)
    if (!parsed.products?.length) return seedState()
    const merged = { ...seedState(), ...parsed }
    // Rotate demo-account hashes on every load: demo accounts are one-tap
    // only (demoLogin), never password-loginable.
    merged.users = (merged.users || []).map((u) =>
      DEMO_EMAILS.includes(u.email) ? { ...u, passHash: hash(uid('nopw')) } : u)
    return merged
  } catch { return seedState() }
}

const Ctx = createContext(null)
export const useStore = () => useContext(Ctx)

export function StoreProvider({ children }) {
  const [state, setState] = useState(load)
  const [toast, setToast] = useState('')
  const [now, setNow] = useState(Date.now())
  const toastTimer = useRef()

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(state)) } catch {} }, [state])
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 15000); return () => clearInterval(t) }, [])

  // If Firebase is configured, prefer the live catalogue from Firestore.
  useEffect(() => {
    if (!firebaseConfigured) return
    fetchCatalogueFromFirestore()
      .then((cat) => { if (cat) setState((s) => ({ ...s, products: cat.products, coupons: cat.coupons })) })
      .catch(() => {})
  }, [])

  // Live mode: load orders from Firestore when a Firebase user is present.
  const firebaseUserKey = state.firebaseUser ? `${state.firebaseUser.id}:${state.firebaseUser.role}` : ''
  useEffect(() => {
    if (!firebaseConfigured || !state.firebaseUser) return
    fetchOrdersFromFirestore(state.firebaseUser)
      .then((orders) => {
        if (!orders) return
        setState((s) => {
          const byId = new Map(s.orders.map((o) => [o.id, o]))
          orders.forEach((o) => byId.set(o.id, o))
          return { ...s, orders: [...byId.values()].sort((a, b) => b.placedAt - a.placedAt) }
        })
      })
      .catch(() => {})
  }, [firebaseUserKey]) // eslint-disable-line

  const showToast = (msg) => {
    setToast(msg)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(''), 2600)
  }

  const user = firebaseConfigured ? state.firebaseUser : state.users.find((u) => u.id === state.currentUserId) || null
  const uidKey = user?.id || 'guest'
  const cart = state.carts[uidKey] || []
  const wishlist = state.wishlists[uidKey] || []
  const savedLater = state.savedLater[uidKey] || []
  const addresses = user ? state.addresses[user.id] || [] : []
  const myOrders = user ? state.orders.filter((o) => o.userId === user.id) : []

  const patch = (fn) => setState((s) => ({ ...s, ...fn(s) }))

  // Live mode: mirror admin/review/address writes to Firestore (rules enforce
  // admin-only catalogue writes and owner-only user data). Demo mode: no-op.
  const firestoreSync = (fn) => {
    if (!firebaseConfigured) return
    ;(async () => {
      const fb = await getFirebase()
      const fs = await import('firebase/firestore')
      await fn(fb.db, fs)
    })().catch((e) => showToast('Firestore sync failed: ' + e.message))
  }

  const api = {
    state, user, cart, wishlist, savedLater, addresses, myOrders, toast, showToast, now,
    isAdmin: user?.role === 'admin',
    firebaseConfigured,
    cartCount: cart.reduce((s, i) => s + i.qty, 0),

    async signUp(name, email, password) {
      email = email.trim().toLowerCase()
      if (DEMO_EMAILS.includes(email)) throw new Error('That email is reserved for the local demo.')
      if (firebaseConfigured) {
        const fu = await firebaseSignUp(email, password, name)
        patch(() => ({ firebaseUser: { id: fu.uid, name: name || fu.email, email: fu.email, role: 'user' }, currentUserId: null }))
        showToast('Account created 🎉')
        return
      }
      if (state.users.some((u) => u.email === email)) throw new Error('An account with this email already exists. Please login.')
      const newUser = { id: uid('u'), name, email, passHash: hash(password), role: 'user' }
      patch((s) => ({ users: [...s.users, newUser], currentUserId: newUser.id }))
      showToast('Account created 🎉')
    },

    // One-tap local demo login. Blocked outright in live (Firebase) mode.
    demoLogin(role) {
      if (firebaseConfigured) throw new Error('Demo login is disabled when Firebase is configured.')
      const email = role === 'admin' ? DEMO_ADMIN_EMAIL : DEMO_USER_EMAIL
      const found = state.users.find((u) => u.email === email)
      if (!found) throw new Error('Demo account unavailable. Reset demo data and try again.')
      patch(() => ({ currentUserId: found.id, firebaseUser: null }))
      showToast(`Welcome back, ${found.name} 👋`)
    },

    async signIn(email, password) {
      email = email.trim().toLowerCase()
      if (DEMO_EMAILS.includes(email)) throw new Error('Demo accounts have no password — use the one-tap demo buttons (local demo mode only).')
      if (firebaseConfigured) {
        const fu = await firebaseSignIn(email, password)
        let role = 'user'
        try { const r = await fu.getIdTokenResult(); if (r.claims.admin) role = 'admin' } catch {}
        patch(() => ({ firebaseUser: { id: fu.uid, name: fu.displayName || fu.email, email: fu.email, role }, currentUserId: null }))
        showToast(`Welcome back, ${fu.displayName || 'friend'} 👋`)
        return
      }
      const found = state.users.find((u) => u.email === email && u.passHash === hash(password))
      if (!found) throw new Error('Wrong email or password.')
      patch(() => ({ currentUserId: found.id }))
      showToast(`Welcome back, ${found.name} 👋`)
    },

    async signOut() {
      if (firebaseConfigured) await firebaseSignOut().catch(() => {})
      patch(() => ({ currentUserId: null, firebaseUser: null }))
      showToast('Logged out')
    },

    addToCart(productId, qty = 1, silent = false) {
      const p = state.products.find((x) => x.id === productId)
      if (!p || p.stock === 0) { showToast('Out of stock'); return false }
      const existing = cart.find((i) => i.productId === productId)
      const nextQty = Math.min(p.stock, (existing?.qty || 0) + qty)
      patch((s) => ({
        carts: { ...s.carts, [uidKey]: existing
          ? (s.carts[uidKey] || []).map((i) => i.productId === productId ? { ...i, qty: nextQty } : i)
          : [...(s.carts[uidKey] || []), { productId, qty: nextQty }] },
      }))
      if (!silent) showToast('Added to cart 🛒')
      return true
    },
    setQty(productId, qty) {
      const p = state.products.find((x) => x.id === productId)
      const q = Math.max(1, Math.min(p?.stock || 1, qty))
      patch((s) => ({ carts: { ...s.carts, [uidKey]: (s.carts[uidKey] || []).map((i) => i.productId === productId ? { ...i, qty: q } : i) } }))
    },
    removeFromCart(productId) {
      patch((s) => ({ carts: { ...s.carts, [uidKey]: (s.carts[uidKey] || []).filter((i) => i.productId !== productId) } }))
    },
    saveForLater(productId) {
      patch((s) => ({
        carts: { ...s.carts, [uidKey]: (s.carts[uidKey] || []).filter((i) => i.productId !== productId) },
        savedLater: { ...s.savedLater, [uidKey]: [...new Set([...(s.savedLater[uidKey] || []), productId])] },
      }))
      showToast('Saved for later')
    },
    moveToCart(productId) {
      patch((s) => ({ savedLater: { ...s.savedLater, [uidKey]: (s.savedLater[uidKey] || []).filter((id) => id !== productId) } }))
      api.addToCart(productId)
    },
    toggleWishlist(productId) {
      const has = wishlist.includes(productId)
      patch((s) => ({ wishlists: { ...s.wishlists, [uidKey]: has ? wishlist.filter((id) => id !== productId) : [...wishlist, productId] } }))
      showToast(has ? 'Removed from wishlist' : 'Added to wishlist ❤️')
    },
    viewProduct(productId) {
      patch((s) => ({ recentlyViewed: [productId, ...s.recentlyViewed.filter((id) => id !== productId)].slice(0, 10) }))
    },

    addAddress(addr) {
      const withId = { ...addr, id: uid('addr') }
      patch((s) => ({ addresses: { ...s.addresses, [user.id]: [...(s.addresses[user.id] || []), withId] } }))
      firestoreSync(async (db, fs) => fs.setDoc(fs.doc(db, 'users', user.id, 'addresses', withId.id), addr))
      return withId
    },
    deleteAddress(id) {
      patch((s) => ({ addresses: { ...s.addresses, [user.id]: (s.addresses[user.id] || []).filter((a) => a.id !== id) } }))
      firestoreSync(async (db, fs) => fs.deleteDoc(fs.doc(db, 'users', user.id, 'addresses', id)))
    },

    // Demo-mode order placement. Mirrors the server logic: reprices from the
    // catalogue, checks stock, decrements stock, idempotency-key dedupe.
    placeOrderLocal({ address, couponCode, paymentMethod, idempotencyKey }) {
      const existing = state.orders.find((o) => o.idempotencyKey === idempotencyKey)
      if (existing) return existing
      const coupon = couponCode ? state.coupons.find((c) => c.code === couponCode.toUpperCase()) : null
      if (couponCode && !coupon) throw new Error('Coupon not found')
      const { lines, totals } = priceCart(state.products, cart, coupon, paymentMethod)
      const order = buildOrder({
        id: 'AC' + Date.now().toString(36).toUpperCase(),
        userId: user.id, userName: user.name, lines, totals,
        couponCode: coupon?.code, paymentMethod, address, idempotencyKey,
      })
      patch((s) => ({
        products: applyStock(s.products, lines, -1),
        orders: [order, ...s.orders],
        carts: { ...s.carts, [uidKey]: [] },
      }))
      return order
    },

    // Live mode: mirror the server-created order locally for display.
    recordServerOrder(order) {
      if (state.orders.some((o) => o.id === order.id)) return
      patch((s) => ({
        products: applyStock(s.products, order.lines, -1),
        orders: [order, ...s.orders],
        carts: { ...s.carts, [uidKey]: [] },
      }))
    },
    cancelOrder(orderId) {
      const order = state.orders.find((o) => o.id === orderId)
      if (!order || !canCancel(order, Date.now(), STEP_MS)) throw new Error('This order can no longer be cancelled (already shipped).')
      patch((s) => ({
        products: order.stockRestored ? s.products : applyStock(s.products, order.lines, +1),
        orders: s.orders.map((o) => o.id === orderId ? { ...o, status: 'Cancelled', stockRestored: true, cancelledAt: Date.now() } : o),
      }))
      showToast('Order cancelled, stock restored')
    },
    returnOrder(orderId) {
      const order = state.orders.find((o) => o.id === orderId)
      if (!order || !canReturn(order, Date.now(), STEP_MS)) throw new Error('Return window (7 days after delivery) is over or order not delivered yet.')
      patch((s) => ({
        products: order.stockRestored ? s.products : applyStock(s.products, order.lines, +1),
        orders: s.orders.map((o) => o.id === orderId ? { ...o, status: 'Returned', stockRestored: true, returnedAt: Date.now() } : o),
      }))
      showToast('Return accepted (demo), stock restored')
    },
    addReview(productId, rating, text) {
      const bought = myOrders.some((o) => o.status !== 'Cancelled' && o.lines.some((l) => l.productId === productId))
      if (!bought) throw new Error('Only buyers can review this product. Order it first (demo).')
      const review = { id: uid('r'), userName: user.name, rating, text, createdAt: Date.now(), verified: true }
      patch((s) => ({
        products: s.products.map((p) => p.id === productId
          ? { ...p, reviews: [review, ...p.reviews] }
          : p),
      }))
      if (firebaseConfigured) {
        callFunction('add-review', { productId, rating, text })
          .catch((e) => showToast('Review sync failed: ' + e.message))
      }
      showToast('Review published ⭐')
    },
    hasBought(productId) {
      return myOrders.some((o) => o.status !== 'Cancelled' && o.lines.some((l) => l.productId === productId))
    },

    // ---- Admin ----
    adminSaveProduct(product, silent = false) {
      const existing = product.id ? state.products.find((p) => p.id === product.id) : null
      const final = existing
        ? { ...existing, ...product }
        : { reviews: [], createdAt: Date.now(), ...product, id: product.id || uid('p') }
      patch((s) => ({
        products: existing
          ? s.products.map((p) => p.id === final.id ? final : p)
          : [final, ...s.products],
      }))
      firestoreSync(async (db, fs) => {
        const { id, ...data } = final
        await fs.setDoc(fs.doc(db, 'products', id), data)
      })
      if (!silent) showToast('Product saved')
    },
    adminDeleteProduct(id) {
      patch((s) => ({ products: s.products.filter((p) => p.id !== id) }))
      firestoreSync(async (db, fs) => fs.deleteDoc(fs.doc(db, 'products', id)))
      showToast('Product deleted')
    },
    adminSaveCoupon(coupon) {
      patch((s) => ({
        coupons: s.coupons.some((c) => c.code === coupon.code)
          ? s.coupons.map((c) => c.code === coupon.code ? coupon : c)
          : [...s.coupons, coupon],
      }))
      firestoreSync(async (db, fs) => {
        const { code, ...data } = coupon
        await fs.setDoc(fs.doc(db, 'coupons', code), data)
      })
      showToast('Coupon saved')
    },
    adminDeleteCoupon(code) {
      patch((s) => ({ coupons: s.coupons.filter((c) => c.code !== code) }))
      firestoreSync(async (db, fs) => fs.deleteDoc(fs.doc(db, 'coupons', code)))
    },
    adminSetOrderStatus(orderId, status) {
      const order = state.orders.find((o) => o.id === orderId)
      patch((s) => ({
        products: status === 'Cancelled' && order && !order.stockRestored ? applyStock(s.products, order.lines, +1) : s.products,
        orders: s.orders.map((o) => o.id === orderId
          ? { ...o, status, stockRestored: status === 'Cancelled' ? true : o.stockRestored, deliveredAt: status === 'Delivered' ? Date.now() : o.deliveredAt }
          : o),
      }))
      if (firebaseConfigured && status === 'Cancelled') {
        // Server restores stock in a transaction.
        callFunction('cancel-order', { orderId }).catch((e) => showToast('Cancel sync failed: ' + e.message))
      }
      firestoreSync(async (db, fs) => {
        const snap = await fs.getDocs(fs.query(fs.collection(db, 'orders'), fs.where('id', '==', orderId)))
        await Promise.all(snap.docs.map((d) => fs.updateDoc(d.ref, {
          status,
          ...(status === 'Delivered' ? { deliveredAt: Date.now() } : {}),
        })))
      })
      showToast(`Order ${orderId} → ${status}`)
    },
    resetDemo() {
      const fresh = seedState()
      setState({ ...fresh, currentUserId: state.currentUserId, users: state.users })
      showToast('Demo data reset')
    },
    effectiveStatus: (order) => effectiveStatus(order, now, STEP_MS),
  }

  const value = useMemo(() => api, [state, now, toast]) // eslint-disable-line
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
