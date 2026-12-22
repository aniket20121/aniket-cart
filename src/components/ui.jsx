import { Link } from 'react-router-dom'
import { formatINR, percentOff, averageRating } from '../lib/money.js'
import { useStore } from '../store.jsx'

export function Stars({ value, size = 'text-sm' }) {
  return (
    <span className={`${size} text-amber-300`} aria-label={`Rated ${value} out of 5`}>
      {'★'.repeat(Math.round(value))}<span className="text-slate-600">{'★'.repeat(5 - Math.round(value))}</span>
      <span className="text-slate-300 ml-1">{value ? value.toFixed(1) : 'New'}</span>
    </span>
  )
}

export function ProductImage({ product, className = 'h-44', big = false }) {
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ background: product.gradient }}>
      <span className={`absolute inset-0 grid place-items-center ${big ? 'text-8xl' : 'text-6xl'} opacity-90`} aria-hidden>{product.emoji}</span>
      {product.image && (
        <img src={product.image} alt={product.name} loading="lazy"
          className="absolute inset-0 w-full h-full object-cover"
          onError={(e) => { e.currentTarget.style.display = 'none' }} />
      )}
      {percentOff(product.mrpPaise, product.pricePaise) > 0 && (
        <span className="absolute top-2 left-2 bg-rose-500 text-white text-xs font-bold px-2 py-1 rounded-full z-10">
          {percentOff(product.mrpPaise, product.pricePaise)}% OFF
        </span>
      )}
      {product.stock === 0 && (
        <span className="absolute inset-0 bg-black/60 grid place-items-center font-bold text-rose-300 z-10">Out of Stock</span>
      )}
    </div>
  )
}

export function ProductCard({ product, index = 0 }) {
  const { addToCart, toggleWishlist, wishlist } = useStore()
  const rating = averageRating((product.reviews || []).map((r) => r.rating))
  const wished = wishlist.includes(product.id)
  return (
    <article className="glass rounded-3xl overflow-hidden lift fade-up" style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}>
      <Link to={`/product/${product.id}`} aria-label={product.name}>
        <ProductImage product={product} />
      </Link>
      <div className="p-3.5">
        <p className="text-[11px] uppercase tracking-wider text-teal-300/80">{product.brand} · {product.category}</p>
        <Link to={`/product/${product.id}`} className="font-semibold leading-snug line-clamp-2 min-h-[2.6em] block hover:text-rose-300">{product.name}</Link>
        <Stars value={rating} />
        <p className="text-xs text-slate-400">{(product.reviews || []).length} reviews{product.stock > 0 && product.stock <= 10 ? ` · Only ${product.stock} left!` : ''}</p>
        <div className="flex items-baseline gap-2 mt-1.5">
          <span className="text-lg font-extrabold">{formatINR(product.pricePaise)}</span>
          <span className="text-sm text-slate-500 line-through">{formatINR(product.mrpPaise)}</span>
        </div>
        <div className="flex gap-2 mt-3">
          <button className="btn-primary flex-1 !py-2.5 text-sm" disabled={product.stock === 0}
            onClick={() => addToCart(product.id)} aria-label={`Add ${product.name} to cart`}>
            {product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
          </button>
          <button className="btn-ghost !px-3 !py-2.5" onClick={() => toggleWishlist(product.id)}
            aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}>{wished ? '❤️' : '🤍'}</button>
        </div>
      </div>
    </article>
  )
}

export function SkeletonGrid({ n = 8 }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4" aria-label="Loading products">
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className="glass rounded-3xl overflow-hidden">
          <div className="skeleton h-44 !rounded-none" />
          <div className="p-4 space-y-2"><div className="skeleton h-4 w-3/4" /><div className="skeleton h-4 w-1/2" /><div className="skeleton h-9 w-full" /></div>
        </div>
      ))}
    </div>
  )
}

export function EmptyState({ emoji, title, sub, ctaTo = '/', cta = 'Start Shopping' }) {
  return (
    <div className="glass rounded-3xl p-10 text-center fade-up">
      <div className="text-6xl mb-3" aria-hidden>{emoji}</div>
      <h2 className="text-xl font-bold">{title}</h2>
      <p className="text-slate-400 mt-1 mb-5">{sub}</p>
      <Link to={ctaTo} className="btn-primary">{cta}</Link>
    </div>
  )
}

export function TotalsBox({ totals, couponCode }) {
  const row = (label, value, cls = '') => (
    <div className={`flex justify-between py-1.5 ${cls}`}><span className="text-slate-400">{label}</span><span className="font-semibold">{value}</span></div>
  )
  return (
    <div className="glass rounded-3xl p-5">
      <h3 className="font-bold text-lg mb-2">Price Details</h3>
      {row('Subtotal', formatINR(totals.subtotalPaise))}
      {totals.discountPaise > 0 && row(`Coupon ${couponCode || ''}`, '− ' + formatINR(totals.discountPaise), 'text-teal-300')}
      {row('Delivery', totals.deliveryPaise === 0 ? 'FREE' : formatINR(totals.deliveryPaise), totals.deliveryPaise === 0 ? 'text-teal-300' : '')}
      {totals.codFeePaise > 0 && row('COD fee', formatINR(totals.codFeePaise))}
      <div className="border-t border-slate-700/60 mt-2 pt-2 flex justify-between text-lg font-extrabold">
        <span>Total</span><span>{formatINR(totals.totalPaise)}</span>
      </div>
      {totals.savingsPaise > 0 && <p className="text-teal-300 text-sm mt-1">You save {formatINR(totals.savingsPaise)} on this order 🎉</p>}
      <p className="text-xs text-slate-500 mt-2">Free delivery from ₹499 · Prices include GST · Demo store</p>
    </div>
  )
}
