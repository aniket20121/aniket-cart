import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useStore } from '../store.jsx'
import { ProductCard, EmptyState } from '../components/ui.jsx'
import { percentOff, averageRating, formatINR } from '../lib/money.js'

const PRICE_BUCKETS = [
  { label: 'All prices', max: Infinity },
  { label: 'Under ₹500', max: 50000 },
  { label: 'Under ₹1,000', max: 100000 },
  { label: 'Under ₹2,000', max: 200000 },
  { label: 'Under ₹5,000', max: 500000 },
]

export default function Search() {
  const { state } = useStore()
  const [params, setParams] = useSearchParams()
  const q = (params.get('q') || '').toLowerCase()
  const [category, setCategory] = useState(params.get('category') || 'All')
  const [priceMax, setPriceMax] = useState(Infinity)
  const [minRating, setMinRating] = useState(0)
  const [inStockOnly, setInStockOnly] = useState(false)
  const [sort, setSort] = useState(params.get('sort') || 'relevance')
  const [showFilters, setShowFilters] = useState(false)

  const categories = ['All', ...new Set(state.products.map((p) => p.category))]

  const results = useMemo(() => {
    let list = state.products.filter((p) => {
      if (q && !(p.name + ' ' + p.category + ' ' + p.brand).toLowerCase().includes(q)) return false
      if (category !== 'All' && p.category !== category) return false
      if (p.pricePaise > priceMax) return false
      if (averageRating(p.reviews.map((r) => r.rating)) < minRating) return false
      if (inStockOnly && p.stock === 0) return false
      return true
    })
    const by = {
      'price-asc': (a, b) => a.pricePaise - b.pricePaise,
      'price-desc': (a, b) => b.pricePaise - a.pricePaise,
      rating: (a, b) => averageRating(b.reviews.map((r) => r.rating)) - averageRating(a.reviews.map((r) => r.rating)),
      discount: (a, b) => percentOff(b.mrpPaise, b.pricePaise) - percentOff(a.mrpPaise, a.pricePaise),
      newest: (a, b) => b.createdAt - a.createdAt,
    }
    if (by[sort]) list = [...list].sort(by[sort])
    return list
  }, [state.products, q, category, priceMax, minRating, inStockOnly, sort])

  const filters = (
    <div className="glass rounded-3xl p-5 space-y-5">
      <div>
        <h3 className="font-bold mb-2">Category</h3>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <button key={c} className={`chip ${category === c ? 'active' : ''}`} onClick={() => setCategory(c)}>{c}</button>
          ))}
        </div>
      </div>
      <div>
        <h3 className="font-bold mb-2">Price</h3>
        <div className="flex flex-wrap gap-2">
          {PRICE_BUCKETS.map((b) => (
            <button key={b.label} className={`chip ${priceMax === b.max ? 'active' : ''}`} onClick={() => setPriceMax(b.max)}>{b.label}</button>
          ))}
        </div>
      </div>
      <div>
        <h3 className="font-bold mb-2">Rating</h3>
        <div className="flex gap-2">
          {[0, 3, 4, 4.5].map((r) => (
            <button key={r} className={`chip ${minRating === r ? 'active' : ''}`} onClick={() => setMinRating(r)}>
              {r === 0 ? 'Any' : `${r}★ & up`}
            </button>
          ))}
        </div>
      </div>
      <label className="flex items-center gap-2.5 cursor-pointer">
        <input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} className="w-4.5 h-4.5 accent-teal-400" />
        In stock only
      </label>
      <button className="btn-ghost w-full !py-2 text-sm" onClick={() => {
        setCategory('All'); setPriceMax(Infinity); setMinRating(0); setInStockOnly(false); setParams({})
      }}>Clear all filters</button>
    </div>
  )

  return (
    <main className="max-w-7xl mx-auto px-3 sm:px-5 py-6 pb-16">
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <h1 className="text-2xl font-extrabold flex-1">
          {q ? `Results for “${params.get('q')}”` : category !== 'All' ? category : 'All Products'}
          <span className="text-slate-400 text-base font-medium ml-2">{results.length} items</span>
        </h1>
        <button className="btn-ghost !py-2 lg:hidden" onClick={() => setShowFilters(!showFilters)}>⚙️ Filters</button>
        <label className="text-sm text-slate-400">Sort
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort products"
            className="input !w-auto !py-2 ml-2 inline-block">
            <option value="relevance">Relevance</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Rating</option>
            <option value="discount">Discount</option>
            <option value="newest">Newest</option>
          </select>
        </label>
      </div>
      <div className="grid lg:grid-cols-[280px_1fr] gap-5 items-start">
        <div className={`${showFilters ? 'block' : 'hidden'} lg:block lg:sticky lg:top-36`}>{filters}</div>
        {results.length === 0
          ? <EmptyState emoji="🔍" title="No products found" sub="Try a different search or clear the filters." ctaTo="/search" cta="See all products" />
          : (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
              {results.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
            </div>
          )}
      </div>
      <p className="text-xs text-slate-500 mt-6">Prices include GST. Free delivery from {formatINR(49900)}.</p>
    </main>
  )
}
