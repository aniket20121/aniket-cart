import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useStore } from '../store.jsx'
import { ProductCard, ProductImage, Stars, EmptyState } from '../components/ui.jsx'
import { formatINR, percentOff, averageRating } from '../lib/money.js'
import { isValidPin } from '../lib/orderLogic.js'

export default function Product() {
  const { id } = useParams()
  const store = useStore()
  const { state, addToCart, toggleWishlist, wishlist, viewProduct, user, hasBought, addReview, showToast } = store
  const nav = useNavigate()
  const product = state.products.find((p) => p.id === id)
  const [qty, setQty] = useState(1)
  const [thumb, setThumb] = useState(0)
  const [pin, setPin] = useState('')
  const [pinMsg, setPinMsg] = useState('')
  const [rating, setRating] = useState(5)
  const [reviewText, setReviewText] = useState('')

  useEffect(() => { if (product) viewProduct(product.id) }, [id]) // eslint-disable-line
  useEffect(() => { setQty(1); setThumb(0); window.scrollTo(0, 0) }, [id])

  const related = useMemo(() => product
    ? state.products.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4)
    : [], [state.products, product])

  if (!product) return (
    <main className="max-w-3xl mx-auto px-4 py-10">
      <EmptyState emoji="😕" title="Product not found" sub="It may have been removed by the admin." />
    </main>
  )

  const ratingAvg = averageRating(product.reviews.map((r) => r.rating))
  const deliveryDate = new Date(Date.now() + 3 * 86400000)
    .toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })
  const gallery = [0, 1, 2].map((i) => product.image
    ? product.image.replace('w=800', `w=900&h=${700 + i * 120}`)
    : null)

  const buyNow = () => { if (addToCart(product.id, qty, true)) nav(user ? '/checkout' : '/login?next=/checkout') }

  const submitReview = (e) => {
    e.preventDefault()
    try { addReview(product.id, rating, reviewText.trim()); setReviewText('') }
    catch (err) { showToast(err.message) }
  }

  return (
    <main className="max-w-7xl mx-auto px-3 sm:px-5 py-6 pb-16">
      <p className="text-sm text-slate-400 mb-4">
        <Link to="/" className="hover:text-teal-300">Home</Link> /{' '}
        <Link to={`/search?category=${encodeURIComponent(product.category)}`} className="hover:text-teal-300">{product.category}</Link> /{' '}
        <span className="text-slate-200">{product.name}</span>
      </p>
      <div className="grid md:grid-cols-2 gap-6 lg:gap-10">
        <div>
          <div className="glass rounded-[2rem] overflow-hidden fade-up">
            <ProductImage product={{ ...product, image: gallery[thumb] }} className="h-80 sm:h-[26rem]" big />
          </div>
          <div className="flex gap-3 mt-3">
            {gallery.map((g, i) => (
              <button key={i} onClick={() => setThumb(i)} aria-label={`View image ${i + 1}`}
                className={`rounded-2xl overflow-hidden w-20 h-16 border-2 ${thumb === i ? 'border-teal-300' : 'border-transparent opacity-70'}`}
                style={{ background: product.gradient }}>
                {g && <img src={g} alt="" className="w-full h-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none' }} />}
              </button>
            ))}
          </div>
        </div>

        <div className="fade-up">
          <p className="text-teal-300 text-sm font-semibold uppercase tracking-wider">{product.brand} · {product.category}</p>
          <h1 className="text-3xl font-black mt-1 leading-tight">{product.name}</h1>
          <div className="flex items-center gap-2 mt-2">
            <Stars value={ratingAvg} size="text-base" />
            <span className="text-slate-400 text-sm">({product.reviews.length} reviews)</span>
          </div>
          <div className="flex items-baseline gap-3 mt-4">
            <span className="text-4xl font-black">{formatINR(product.pricePaise)}</span>
            <span className="text-lg text-slate-500 line-through">{formatINR(product.mrpPaise)}</span>
            <span className="text-teal-300 font-bold">{percentOff(product.mrpPaise, product.pricePaise)}% off</span>
          </div>
          <p className="text-xs text-slate-500">MRP {formatINR(product.mrpPaise)} · Inclusive of all taxes (GST {product.gstRate}%)</p>
          <p className={`mt-3 font-semibold ${product.stock === 0 ? 'text-rose-400' : product.stock <= 10 ? 'text-amber-300' : 'text-teal-300'}`}>
            {product.stock === 0 ? 'Out of stock' : product.stock <= 10 ? `Hurry — only ${product.stock} left in stock` : 'In stock'}
          </p>
          <p className="text-slate-300 mt-1">🚚 FREE delivery by <b>{deliveryDate}</b> on orders ₹499+ (demo estimate)</p>

          <div className="flex gap-2 mt-4 max-w-sm">
            <input className="input" placeholder="Enter PIN code" inputMode="numeric" maxLength={6}
              value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} aria-label="PIN code" />
            <button className="btn-ghost whitespace-nowrap" onClick={() =>
              setPinMsg(isValidPin(pin) ? `✅ Delivery available to ${pin} by ${deliveryDate} (demo)` : '❌ Enter a valid 6-digit PIN code')}>
              Check
            </button>
          </div>
          {pinMsg && <p className="text-sm mt-2">{pinMsg}</p>}

          <div className="flex flex-wrap items-center gap-3 mt-6">
            <div className="flex items-center glass rounded-2xl overflow-hidden">
              <button className="px-4 py-3 text-lg" aria-label="Decrease quantity" onClick={() => setQty(Math.max(1, qty - 1))}>−</button>
              <span className="w-8 text-center font-bold" aria-label="Quantity">{qty}</span>
              <button className="px-4 py-3 text-lg" aria-label="Increase quantity" onClick={() => setQty(Math.min(product.stock || 1, qty + 1))}>+</button>
            </div>
            <button className="btn-primary flex-1 min-w-[140px]" disabled={product.stock === 0}
              onClick={() => addToCart(product.id, qty)}>🛒 Add to Cart</button>
            <button className="btn-ghost flex-1 min-w-[140px] !border-rose-400/60 !text-rose-300" disabled={product.stock === 0}
              onClick={buyNow}>⚡ Buy Now</button>
            <button className="btn-ghost !px-4" aria-label="Toggle wishlist" onClick={() => toggleWishlist(product.id)}>
              {wishlist.includes(product.id) ? '❤️' : '🤍'}
            </button>
          </div>

          <div className="glass rounded-3xl p-5 mt-6">
            <h2 className="font-bold mb-2">About this item</h2>
            <p className="text-slate-300 text-sm">{product.description}</p>
            <ul className="mt-3 space-y-1.5 text-sm text-slate-300">
              {(product.highlights || []).map((h) => <li key={h}>✓ {h}</li>)}
            </ul>
          </div>
        </div>
      </div>

      <section className="mt-12 grid lg:grid-cols-[1fr_380px] gap-6 items-start">
        <div>
          <h2 className="text-2xl font-extrabold mb-4">Customer Reviews</h2>
          {product.reviews.length === 0
            ? <p className="text-slate-400">No reviews yet. Buy it (demo) and be the first!</p>
            : product.reviews.map((r) => (
              <article key={r.id} className="glass rounded-3xl p-5 mb-3">
                <div className="flex flex-wrap gap-2 items-center">
                  <span className="w-9 h-9 rounded-full bg-gradient-to-br from-rose-500 to-cyan-400 grid place-items-center font-black text-[#070b1a]">{r.userName[0]}</span>
                  <b>{r.userName}</b>
                  {r.verified && <span className="text-xs text-teal-300 border border-teal-400/40 rounded-full px-2 py-0.5">Verified Purchase</span>}
                  <span className="text-xs text-slate-500 ml-auto">{new Date(r.createdAt).toLocaleDateString('en-IN')}</span>
                </div>
                <Stars value={r.rating} />
                <p className="text-slate-300 mt-1">{r.text}</p>
              </article>
            ))}
        </div>
        <form onSubmit={submitReview} className="glass rounded-3xl p-5">
          <h3 className="font-bold text-lg">Write a review</h3>
          {!user
            ? <p className="text-slate-400 text-sm mt-2"><Link to="/login" className="text-teal-300 underline">Login</Link> and buy this product to review it. Only buyers can review.</p>
            : !hasBought(product.id)
              ? <p className="text-slate-400 text-sm mt-2">Only buyers can review this product. Order it first (demo — COD works), then come back here.</p>
              : (
                <>
                  <div className="flex gap-1 my-3" role="radiogroup" aria-label="Your rating">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button type="button" key={n} onClick={() => setRating(n)} aria-label={`${n} stars`}
                        className={`text-3xl ${n <= rating ? 'text-amber-300' : 'text-slate-600'}`}>★</button>
                    ))}
                  </div>
                  <textarea className="input" rows={3} required value={reviewText} onChange={(e) => setReviewText(e.target.value)}
                    placeholder="How was it?" aria-label="Review text" />
                  <button className="btn-primary w-full mt-3">Publish Review</button>
                </>
              )}
        </form>
      </section>

      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="text-2xl font-extrabold mb-4">Related Items</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            {related.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
          </div>
        </section>
      )}
    </main>
  )
}
