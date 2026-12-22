import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useStore, STEP_MS } from '../store.jsx'
import { EmptyState, TotalsBox } from '../components/ui.jsx'
import { StatusBadge, Timeline } from './Orders.jsx'
import { formatINR, canCancel, canReturn } from '../lib/money.js'
import { callFunction } from '../lib/firebase.js'

export default function OrderDetail() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const store = useStore()
  const { state, user, isAdmin, effectiveStatus, cancelOrder, returnOrder, showToast, firebaseConfigured, now } = store
  const [error, setError] = useState('')
  const order = state.orders.find((o) => o.id === id && (o.userId === user?.id || isAdmin))

  if (!order) return (
    <main className="max-w-3xl mx-auto px-4 py-10">
      <EmptyState emoji="📦" title="Order not found" sub="Login with the account that placed it." ctaTo="/orders" cta="My Orders" />
    </main>
  )

  const status = effectiveStatus(order)
  const act = async (kind) => {
    setError('')
    try {
      if (firebaseConfigured) await callFunction(kind === 'cancel' ? 'cancel-order' : 'return-order', { orderId: order.id })
      if (kind === 'cancel') cancelOrder(order.id)
      else returnOrder(order.id)
    } catch (e) { setError(e.message) }
  }

  return (
    <main className="max-w-5xl mx-auto px-3 sm:px-5 py-6 pb-16">
      {params.get('placed') && (
        <div className="rounded-3xl p-5 mb-5 bg-teal-400/10 border border-teal-400/40 fade-up">
          <h1 className="text-2xl font-black">🎉 Order placed successfully!</h1>
          <p className="text-slate-300 text-sm mt-1">Demo order — no real money was taken and nothing will be delivered. Watch the tracking move every {STEP_MS / 60000} min.</p>
        </div>
      )}
      <div className="flex flex-wrap gap-3 items-center">
        <h1 className="text-3xl font-black">Order #{order.id}</h1>
        <StatusBadge status={status} />
        <span className="text-slate-400 text-sm">{new Date(order.placedAt).toLocaleString('en-IN')}</span>
      </div>

      <section className="glass rounded-3xl p-6 mt-5">
        <Timeline status={status} />
        <p className="text-xs text-slate-500 mt-4 text-center">
          Demo auto-tracking: one step every {STEP_MS / 60000} minute(s). Cancel is allowed before shipping; returns within 7 days of delivery.
        </p>
      </section>

      <div className="grid lg:grid-cols-[1fr_360px] gap-6 mt-6 items-start">
        <div className="space-y-5">
          <section className="glass rounded-3xl p-5">
            <h2 className="font-extrabold text-lg mb-3">Items</h2>
            {order.lines.map((l) => (
              <div key={l.productId} className="flex items-center gap-3 py-2.5 border-b border-slate-800 last:border-0">
                <span className="text-3xl" aria-hidden>{l.emoji}</span>
                <div className="flex-1 min-w-0">
                  <Link to={`/product/${l.productId}`} className="font-semibold line-clamp-1 hover:text-rose-300">{l.name}</Link>
                  <p className="text-xs text-slate-400">{formatINR(l.pricePaise)} × {l.qty} · GST {l.gstRate}% included</p>
                </div>
                <b>{formatINR(l.pricePaise * l.qty)}</b>
              </div>
            ))}
          </section>
          <section className="glass rounded-3xl p-5 text-sm">
            <h2 className="font-extrabold text-lg mb-2">📍 Delivery Address</h2>
            <p><b>{order.address.name}</b> · {order.address.phone}<br />
              <span className="text-slate-300">{order.address.line}, {order.address.city}, {order.address.state} — {order.address.pin}</span></p>
            <h2 className="font-extrabold text-lg mt-5 mb-2">💳 Payment</h2>
            <p className="text-slate-300">{order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Razorpay (test mode)'} — {order.paymentStatus}</p>
          </section>
        </div>
        <aside className="space-y-4">
          <TotalsBox totals={order} couponCode={order.couponCode} />
          {error && <p className="text-rose-300 text-sm" role="alert">❌ {error}</p>}
          {canCancel(order, now, STEP_MS) && (
            <button className="btn-ghost w-full !border-rose-400/60 !text-rose-300" onClick={() => act('cancel')}>
              ❌ Cancel Order (stock returns)
            </button>
          )}
          {canReturn(order, now, STEP_MS) && (
            <button className="btn-ghost w-full" onClick={() => act('return')}>
              ↩️ Return within 7 days (stock returns)
            </button>
          )}
          <Link to={`/orders/${order.id}/invoice`} className="btn-primary w-full">🧾 View / Print Invoice</Link>
          <button className="btn-ghost w-full" onClick={() => showToast('Demo support: nothing to fix, it is all pretend 😄')}>
            Need help?
          </button>
        </aside>
      </div>
    </main>
  )
}
