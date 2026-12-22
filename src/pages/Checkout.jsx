import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useStore } from '../store.jsx'
import { TotalsBox, EmptyState } from '../components/ui.jsx'
import { useCartLines } from './Cart.jsx'
import { formatINR, orderTotals } from '../lib/money.js'
import { isValidPin } from '../lib/orderLogic.js'
import { callFunction, razorpayKeyId } from '../lib/firebase.js'

const EMPTY_ADDR = { name: '', phone: '', line: '', city: '', state: '', pin: '' }

export function AddressForm({ initial = EMPTY_ADDR, onSave, saveLabel = 'Save Address' }) {
  const [a, setA] = useState(initial)
  const [err, setErr] = useState('')
  const set = (k) => (e) => setA({ ...a, [k]: e.target.value })
  const submit = (e) => {
    e.preventDefault()
    if (a.name.trim().length < 2) return setErr('Enter full name')
    if (!/^[6-9][0-9]{9}$/.test(a.phone.trim())) return setErr('Enter a valid 10-digit mobile number')
    if (a.line.trim().length < 8) return setErr('Enter address (house no, street, area) — dummy address is fine for demo')
    if (!a.city.trim() || !a.state.trim()) return setErr('Enter city and state')
    if (!isValidPin(a.pin)) return setErr('Enter a valid 6-digit PIN code')
    setErr(''); onSave({ ...a, pin: a.pin.trim(), phone: a.phone.trim() })
  }
  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid sm:grid-cols-2 gap-3">
        <input className="input" placeholder="Full name" value={a.name} onChange={set('name')} aria-label="Full name" />
        <input className="input" placeholder="10-digit mobile" inputMode="numeric" maxLength={10} value={a.phone}
          onChange={(e) => setA({ ...a, phone: e.target.value.replace(/\D/g, '') })} aria-label="Mobile number" />
      </div>
      <input className="input" placeholder="House no, street, area (dummy address OK)" value={a.line} onChange={set('line')} aria-label="Address line" />
      <div className="grid grid-cols-3 gap-3">
        <input className="input" placeholder="City" value={a.city} onChange={set('city')} aria-label="City" />
        <input className="input" placeholder="State" value={a.state} onChange={set('state')} aria-label="State" />
        <input className="input" placeholder="PIN code" inputMode="numeric" maxLength={6} value={a.pin}
          onChange={(e) => setA({ ...a, pin: e.target.value.replace(/\D/g, '') })} aria-label="PIN code" />
      </div>
      {err && <p className="text-rose-300 text-sm" role="alert">❌ {err}</p>}
      <button className="btn-primary">{saveLabel}</button>
    </form>
  )
}

export default function Checkout() {
  const store = useStore()
  const { state, user, addresses, addAddress, deleteAddress, placeOrderLocal, recordServerOrder, showToast, firebaseConfigured } = store
  const lines = useCartLines()
  const nav = useNavigate()
  const [selectedAddr, setSelectedAddr] = useState(addresses[0]?.id || '')
  const [showAddrForm, setShowAddrForm] = useState(addresses.length === 0)
  const [payment, setPayment] = useState('cod')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [showTestPay, setShowTestPay] = useState(false)
  const idempotencyKey = useRef('chk-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8))

  const couponCode = sessionStorage.getItem('ac-coupon') || ''
  const coupon = couponCode ? state.coupons.find((c) => c.code === couponCode) : null
  const totals = useMemo(
    () => orderTotals({ items: lines, coupon, paymentMethod: payment }),
    [lines, coupon, payment],
  )
  const address = addresses.find((a) => a.id === selectedAddr) || addresses[0]

  if (!user) return (
    <main className="max-w-3xl mx-auto px-4 py-10">
      <EmptyState emoji="🔐" title="Please login first" sub="You need an account to place a demo order." ctaTo="/login?next=/checkout" cta="Login / Sign Up" />
    </main>
  )
  if (lines.length === 0) return (
    <main className="max-w-3xl mx-auto px-4 py-10">
      <EmptyState emoji="🛒" title="Cart is empty" sub="Add products before checkout." />
    </main>
  )

  const finish = (order) => {
    sessionStorage.removeItem('ac-coupon')
    showToast('Order placed 🎉')
    nav(`/orders/${order.id}?placed=1`)
  }

  const placeDemo = () => {
    const order = placeOrderLocal({ address, couponCode, paymentMethod: payment, idempotencyKey: idempotencyKey.current })
    finish(order)
  }

  const placeLive = async () => {
    const data = await callFunction('create-order', {
      items: lines.map((l) => ({ productId: l.productId, qty: l.qty })),
      couponCode: couponCode || null, paymentMethod: payment, address,
      idempotencyKey: idempotencyKey.current,
    })
    if (payment === 'cod') { recordServerOrder(data.order); finish(data.order); return }
    // Razorpay test checkout
    await new Promise((resolve, reject) => {
      const s = document.createElement('script')
      s.src = 'https://checkout.razorpay.com/v1/checkout.js'
      s.onload = resolve; s.onerror = reject
      document.body.appendChild(s)
    })
    const rzp = new window.Razorpay({
      key: razorpayKeyId,
      amount: data.razorpayOrder.amount,
      currency: 'INR',
      name: 'Aniket Cart (Demo)',
      description: 'Test mode — no real money',
      order_id: data.razorpayOrder.id,
      prefill: { name: user.name, email: user.email },
      theme: { color: '#fb7185' },
      handler: async (resp) => {
        try {
          const verified = await callFunction('verify-payment', { ...resp, orderId: data.order.id })
          recordServerOrder(verified.order)
          finish(verified.order)
        } catch (e) { setError(e.message); setBusy(false) }
      },
      modal: { ondismiss: () => { setBusy(false); setError('Payment cancelled. Your order is saved as unpaid — try again.') } },
    })
    rzp.open()
  }

  const placeOrder = async () => {
    setError('')
    if (!address) return setError('Please add a delivery address (dummy address is fine).')
    if (payment === 'razorpay' && !firebaseConfigured) { setShowTestPay(true); return }
    setBusy(true)
    try {
      if (firebaseConfigured) await placeLive()
      else placeDemo()
    } catch (e) { setError(e.message) } finally { if (payment === 'cod' || !firebaseConfigured) setBusy(false) }
  }

  const payTest = async () => {
    setBusy(true)
    await new Promise((r) => setTimeout(r, 900)) // simulated Razorpay test payment
    try { setShowTestPay(false); placeDemo() }
    catch (e) { setError(e.message); setShowTestPay(false) }
    finally { setBusy(false) }
  }

  return (
    <main className="max-w-7xl mx-auto px-3 sm:px-5 py-6 pb-16">
      <h1 className="text-3xl font-black mb-5">Checkout</h1>
      <div className="grid lg:grid-cols-[1fr_380px] gap-6 items-start">
        <div className="space-y-5">
          <section className="glass rounded-3xl p-5">
            <h2 className="font-extrabold text-lg mb-1">📍 Delivery Address</h2>
            <p className="text-sm text-amber-300 mb-4">Demo store — please use a dummy address, not your real one.</p>
            <div className="space-y-3">
              {addresses.map((a) => (
                <label key={a.id} className={`flex gap-3 border rounded-2xl p-4 cursor-pointer ${address?.id === a.id ? 'border-teal-300 bg-teal-400/5' : 'border-slate-700'}`}>
                  <input type="radio" name="address" checked={address?.id === a.id} onChange={() => setSelectedAddr(a.id)} className="accent-teal-400 mt-1" />
                  <span className="flex-1 text-sm">
                    <b>{a.name}</b> · {a.phone}<br />
                    <span className="text-slate-300">{a.line}, {a.city}, {a.state} — {a.pin}</span>
                  </span>
                  <button type="button" className="text-rose-300 text-sm" aria-label="Delete address"
                    onClick={(e) => { e.preventDefault(); deleteAddress(a.id) }}>Delete</button>
                </label>
              ))}
            </div>
            {showAddrForm
              ? <div className="mt-4"><AddressForm onSave={(a) => { const saved = addAddress(a); setSelectedAddr(saved.id); setShowAddrForm(false); showToast('Address saved') }} /></div>
              : <button className="btn-ghost mt-4 !py-2.5" onClick={() => setShowAddrForm(true)}>+ Add New Address</button>}
          </section>

          <section className="glass rounded-3xl p-5">
            <h2 className="font-extrabold text-lg mb-4">💳 Payment Method</h2>
            <div className="space-y-3">
              <label className={`flex gap-3 border rounded-2xl p-4 cursor-pointer ${payment === 'razorpay' ? 'border-teal-300 bg-teal-400/5' : 'border-slate-700'}`}>
                <input type="radio" name="payment" checked={payment === 'razorpay'} onChange={() => setPayment('razorpay')} className="accent-teal-400 mt-1" />
                <span className="text-sm">
                  <b>Pay Online — Razorpay TEST MODE</b><br />
                  <span className="text-slate-300">Test card: <b className="text-teal-300">4111 1111 1111 1111</b>, any future expiry, any CVV. No real money.</span>
                </span>
              </label>
              <label className={`flex gap-3 border rounded-2xl p-4 cursor-pointer ${payment === 'cod' ? 'border-teal-300 bg-teal-400/5' : 'border-slate-700'}`}>
                <input type="radio" name="payment" checked={payment === 'cod'} onChange={() => setPayment('cod')} className="accent-teal-400 mt-1" />
                <span className="text-sm">
                  <b>Cash on Delivery</b> (+₹20 COD fee)<br />
                  <span className="text-slate-300">Demo — nothing will actually be delivered or collected.</span>
                </span>
              </label>
            </div>
          </section>

          <section className="glass rounded-3xl p-5">
            <h2 className="font-extrabold text-lg mb-3">🧾 Items ({lines.length})</h2>
            {lines.map(({ product: p, qty }) => (
              <div key={p.id} className="flex items-center gap-3 py-2 text-sm">
                <span aria-hidden>{p.emoji}</span>
                <Link to={`/product/${p.id}`} className="flex-1 line-clamp-1 hover:text-rose-300">{p.name}</Link>
                <span className="text-slate-400">× {qty}</span>
                <b>{formatINR(p.pricePaise * qty)}</b>
              </div>
            ))}
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-36">
          <TotalsBox totals={totals} couponCode={couponCode} />
          {error && <p className="text-rose-300 text-sm bg-rose-500/10 border border-rose-500/30 rounded-2xl px-4 py-3" role="alert">❌ {error}</p>}
          <button className="btn-primary w-full !py-4 text-lg" disabled={busy} onClick={placeOrder}>
            {busy ? 'Placing order…' : payment === 'cod' ? `Place Order · ${formatINR(totals.totalPaise)}` : `Pay ${formatINR(totals.totalPaise)} (Test)`}
          </button>
          <p className="text-xs text-slate-500 text-center">
            {firebaseConfigured ? 'Server recalculates totals & stock in a transaction.' : 'Demo mode: totals & stock handled locally with the same logic.'}
          </p>
        </aside>
      </div>

      {showTestPay && (
        <div className="fixed inset-0 z-50 bg-black/70 grid place-items-center p-4" role="dialog" aria-label="Razorpay test payment">
          <div className="glass rounded-[2rem] p-6 w-full max-w-sm fade-up !bg-[#111830]">
            <h2 className="text-xl font-black">💳 Razorpay <span className="text-amber-300">TEST MODE</span></h2>
            <p className="text-sm text-slate-400 mt-1">Simulated test payment — connect Razorpay test keys to use the real Razorpay checkout. No real money.</p>
            <div className="space-y-3 mt-5">
              <input className="input" defaultValue="4111 1111 1111 1111" aria-label="Test card number" />
              <div className="grid grid-cols-2 gap-3">
                <input className="input" defaultValue="12/30" aria-label="Expiry" />
                <input className="input" defaultValue="123" aria-label="CVV" />
              </div>
            </div>
            <button className="btn-primary w-full !py-3.5 mt-5" disabled={busy} onClick={payTest}>
              {busy ? 'Processing…' : `Pay ${formatINR(totals.totalPaise)}`}
            </button>
            <button className="w-full text-slate-400 text-sm mt-3 hover:text-white" onClick={() => setShowTestPay(false)}>Cancel</button>
          </div>
        </div>
      )}
    </main>
  )
}
