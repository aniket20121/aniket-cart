import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useStore } from '../store.jsx'
import { EmptyState, TotalsBox, ProductImage } from '../components/ui.jsx'
import { formatINR, orderTotals, couponError } from '../lib/money.js'

export function useCartLines() {
  const { state, cart } = useStore()
  return useMemo(() => cart.map((i) => {
    const p = state.products.find((x) => x.id === i.productId)
    return p ? { ...i, product: p, pricePaise: p.pricePaise, mrpPaise: p.mrpPaise } : null
  }).filter(Boolean), [state.products, cart])
}

export default function Cart() {
  const store = useStore()
  const { state, setQty, removeFromCart, saveForLater, savedLater, moveToCart, user, showToast } = store
  const lines = useCartLines()
  const nav = useNavigate()
  const [couponInput, setCouponInput] = useState(sessionStorage.getItem('ac-coupon') || '')
  const [applied, setApplied] = useState(sessionStorage.getItem('ac-coupon') || '')
  const [couponMsg, setCouponMsg] = useState('')

  const coupon = applied ? state.coupons.find((c) => c.code === applied) : null
  const totals = orderTotals({ items: lines, coupon, paymentMethod: 'razorpay' })
  const savedProducts = savedLater.map((id) => state.products.find((p) => p.id === id)).filter(Boolean)

  const applyCoupon = () => {
    const code = couponInput.trim().toUpperCase()
    const found = state.coupons.find((c) => c.code === code)
    const subtotal = lines.reduce((s, l) => s + l.pricePaise * l.qty, 0)
    const err = couponError(found, subtotal)
    if (err) { setCouponMsg('❌ ' + err); setApplied(''); sessionStorage.removeItem('ac-coupon'); return }
    setApplied(code); sessionStorage.setItem('ac-coupon', code)
    setCouponMsg(`✅ ${code} applied — you save ${formatINR(orderTotals({ items: lines, coupon: found }).discountPaise)}`)
  }

  if (lines.length === 0 && savedProducts.length === 0) return (
    <main className="max-w-3xl mx-auto px-4 py-10">
      <EmptyState emoji="🛒" title="Your cart is empty" sub="Add something you like — demo prices, zero real spending." />
    </main>
  )

  return (
    <main className="max-w-7xl mx-auto px-3 sm:px-5 py-6 pb-16">
      <h1 className="text-3xl font-black mb-5">Shopping Cart <span className="text-slate-400 text-lg font-medium">({lines.length} items)</span></h1>
      <div className="grid lg:grid-cols-[1fr_380px] gap-6 items-start">
        <div className="space-y-3">
          {lines.map(({ product: p, qty }) => (
            <article key={p.id} className="glass rounded-3xl p-3.5 flex gap-4 fade-up">
              <Link to={`/product/${p.id}`} className="w-24 sm:w-32 shrink-0 rounded-2xl overflow-hidden">
                <ProductImage product={p} className="h-24 sm:h-28" />
              </Link>
              <div className="flex-1 min-w-0">
                <Link to={`/product/${p.id}`} className="font-bold leading-snug hover:text-rose-300 line-clamp-2">{p.name}</Link>
                <p className="text-xs text-slate-400">{p.brand} · {p.stock > 0 ? 'In stock' : 'Out of stock'}</p>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-lg font-extrabold">{formatINR(p.pricePaise)}</span>
                  <span className="text-sm text-slate-500 line-through">{formatINR(p.mrpPaise)}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 mt-2.5">
                  <div className="flex items-center border border-slate-700 rounded-xl overflow-hidden">
                    <button className="px-3 py-1.5" aria-label="Decrease quantity" onClick={() => qty > 1 ? setQty(p.id, qty - 1) : removeFromCart(p.id)}>−</button>
                    <span className="w-7 text-center font-bold text-sm">{qty}</span>
                    <button className="px-3 py-1.5" aria-label="Increase quantity" onClick={() => setQty(p.id, qty + 1)}>+</button>
                  </div>
                  <button className="text-sm text-rose-300 hover:underline" onClick={() => removeFromCart(p.id)}>Delete</button>
                  <button className="text-sm text-teal-300 hover:underline" onClick={() => saveForLater(p.id)}>Save for Later</button>
                </div>
              </div>
              <div className="text-right font-extrabold hidden sm:block">{formatINR(p.pricePaise * qty)}</div>
            </article>
          ))}

          {savedProducts.length > 0 && (
            <section className="pt-4">
              <h2 className="text-xl font-extrabold mb-3">Saved for Later ({savedProducts.length})</h2>
              <div className="space-y-3">
                {savedProducts.map((p) => (
                  <article key={p.id} className="glass rounded-3xl p-3.5 flex gap-4 items-center">
                    <span className="text-3xl" aria-hidden>{p.emoji}</span>
                    <div className="flex-1 min-w-0">
                      <Link to={`/product/${p.id}`} className="font-semibold line-clamp-1 hover:text-rose-300">{p.name}</Link>
                      <p className="font-bold">{formatINR(p.pricePaise)}</p>
                    </div>
                    <button className="btn-ghost !py-2 text-sm" onClick={() => moveToCart(p.id)}>Move to Cart</button>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-36">
          <div className="glass rounded-3xl p-5">
            <h3 className="font-bold mb-2">🎟️ Apply Coupon</h3>
            <div className="flex gap-2">
              <input className="input uppercase" placeholder="WELCOME10" value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)} aria-label="Coupon code" />
              <button className="btn-ghost" onClick={applyCoupon}>Apply</button>
            </div>
            {couponMsg && <p className="text-sm mt-2">{couponMsg}</p>}
            <ul className="text-xs text-slate-400 mt-3 space-y-1">
              {state.coupons.filter((c) => c.active).map((c) => (
                <li key={c.code}><button className="text-teal-300 font-bold hover:underline" onClick={() => setCouponInput(c.code)}>{c.code}</button> — {c.label}</li>
              ))}
            </ul>
          </div>
          <TotalsBox totals={totals} couponCode={applied} />
          <button className="btn-primary w-full !py-4 text-lg" disabled={lines.length === 0}
            onClick={() => user ? nav('/checkout') : (showToast('Please login to checkout'), nav('/login?next=/checkout'))}>
            Proceed to Checkout →
          </button>
          <p className="text-xs text-slate-500 text-center">Demo checkout — COD fee ₹20 applies if you choose Cash on Delivery.</p>
        </aside>
      </div>
    </main>
  )
}
