import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../store.jsx'
import { ProductCard, SkeletonGrid } from '../components/ui.jsx'
import { percentOff, averageRating } from '../lib/money.js'

const BANNERS = [
  { title: 'Big Demo Sale is LIVE 🔥', sub: 'Up to 50% off + coupons WELCOME10 & CART20', grad: 'linear-gradient(110deg,#831843,#4c1d95 55%,#155e75)', emoji: '🛍️', to: '/search?sort=discount' },
  { title: 'Electronics Fest 🎧', sub: 'Headphones, watches, gaming gear — demo prices, real fun', grad: 'linear-gradient(110deg,#155e75,#0b0f1e 60%,#831843)', emoji: '🎮', to: '/search?category=Electronics' },
  { title: 'Free Delivery from ₹499 🚚', sub: 'COD available · 7-day demo returns · GST-inclusive prices', grad: 'linear-gradient(110deg,#14532d,#0b0f1e 60%,#713f12)', emoji: '📦', to: '/search' },
]

const CAT_EMOJI = { Electronics: '🎧', Fashion: '👟', 'Home & Kitchen': '🏠', Beauty: '✨', 'Sports & Fitness': '🏋️', 'Books & Toys': '📚', Grocery: '🍯' }

export default function Home() {
  const { state } = useStore()
  const [loading, setLoading] = useState(true)
  const [banner, setBanner] = useState(0)

  useEffect(() => { const t = setTimeout(() => setLoading(false), 550); return () => clearTimeout(t) }, [])
  useEffect(() => { const t = setInterval(() => setBanner((b) => (b + 1) % BANNERS.length), 4500); return () => clearInterval(t) }, [])

  const products = state.products
  const categories = [...new Set(products.map((p) => p.category))]
  const deals = [...products].filter((p) => p.stock > 0)
    .sort((a, b) => percentOff(b.mrpPaise, b.pricePaise) - percentOff(a.mrpPaise, a.pricePaise)).slice(0, 8)
  const trending = [...products].filter((p) => p.stock > 0)
    .sort((a, b) => averageRating(b.reviews.map((r) => r.rating)) * b.reviews.length - averageRating(a.reviews.map((r) => r.rating)) * a.reviews.length).slice(0, 8)
  const recent = state.recentlyViewed.map((id) => products.find((p) => p.id === id)).filter(Boolean)

  const section = (title, items) => items.length > 0 && (
    <section className="mt-10">
      <h2 className="text-xl sm:text-2xl font-extrabold mb-4">{title}</h2>
      {loading ? <SkeletonGrid n={4} /> : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {items.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
        </div>
      )}
    </section>
  )

  const b = BANNERS[banner]
  return (
    <main className="max-w-7xl mx-auto px-3 sm:px-5 pb-16">
      <section className="relative rounded-[2rem] overflow-hidden mt-4 p-6 sm:p-12 fade-up" style={{ background: b.grad }}>
        <span className="absolute right-3 sm:right-12 top-1/2 -translate-y-1/2 text-6xl sm:text-9xl opacity-50 sm:opacity-80" aria-hidden>{b.emoji}</span>
        <p className="text-teal-300 font-bold tracking-widest text-xs uppercase">Aniket Cart · Demo Store</p>
        <h1 className="text-3xl sm:text-5xl font-black mt-2 max-w-xl leading-tight">{b.title}</h1>
        <p className="text-slate-200 mt-2 max-w-[72%] sm:max-w-md">{b.sub}</p>
        <Link to={b.to} className="btn-primary mt-6">Shop the Sale →</Link>
        <div className="flex gap-2 mt-8">
          {BANNERS.map((_, i) => (
            <button key={i} aria-label={`Banner ${i + 1}`} onClick={() => setBanner(i)}
              className={`h-2 rounded-full transition-all ${i === banner ? 'w-8 bg-teal-300' : 'w-2 bg-white/40'}`} />
          ))}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-xl sm:text-2xl font-extrabold mb-4">Shop by Category</h2>
        <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
          {categories.map((c) => (
            <Link key={c} to={`/search?category=${encodeURIComponent(c)}`}
              className="glass rounded-3xl px-5 py-4 text-center min-w-[118px] lift">
              <div className="text-4xl mb-1.5" aria-hidden>{CAT_EMOJI[c] || '🛍️'}</div>
              <div className="text-sm font-semibold leading-tight">{c}</div>
              <div className="text-xs text-slate-400">{products.filter((p) => p.category === c).length} items</div>
            </Link>
          ))}
        </div>
      </section>

      <section className="glass rounded-3xl mt-8 p-5 flex flex-wrap gap-x-8 gap-y-2 text-sm">
        <span>🚚 <b>Free delivery</b> from ₹499</span>
        <span>💵 <b>COD</b> available (+₹20)</span>
        <span>↩️ <b>7-day</b> demo returns</span>
        <span>🎟️ Coupons: <b className="text-teal-300">WELCOME10</b> · <b className="text-teal-300">CART20</b> · <b className="text-teal-300">FLAT150</b></span>
      </section>

      {section('⚡ Deals of the Day', deals)}
      {section('👀 Recently Viewed', recent)}
      {section('🔥 Trending Now', trending)}
      {section('🛍️ All Products', products.slice(0, 12))}
      <div className="text-center mt-8">
        <Link to="/search" className="btn-ghost">Browse all {products.length} products →</Link>
      </div>
    </main>
  )
}
