import { useStore } from '../store.jsx'
import { ProductCard, EmptyState } from '../components/ui.jsx'

export default function Wishlist() {
  const { state, wishlist } = useStore()
  const items = wishlist.map((id) => state.products.find((p) => p.id === id)).filter(Boolean)
  return (
    <main className="max-w-7xl mx-auto px-3 sm:px-5 py-6 pb-16">
      <h1 className="text-3xl font-black mb-5">❤️ My Wishlist <span className="text-slate-400 text-lg font-medium">({items.length})</span></h1>
      {items.length === 0
        ? <EmptyState emoji="🤍" title="Wishlist is empty" sub="Tap the heart on any product to save it here." />
        : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {items.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
          </div>
        )}
    </main>
  )
}
