import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../store.jsx'
import { EmptyState } from '../components/ui.jsx'
import { StatusBadge } from './Orders.jsx'
import { formatINR, ORDER_STATUSES } from '../lib/money.js'

const EMPTY_PRODUCT = { name: '', category: 'Electronics', brand: '', mrp: '', price: '', stock: '10', gstRate: '18', emoji: '🛍️', image: '' }

export default function Admin() {
  const store = useStore()
  const { state, isAdmin, user, effectiveStatus, adminSaveProduct, adminDeleteProduct,
    adminSaveCoupon, adminDeleteCoupon, adminSetOrderStatus, resetDemo, showToast } = store
  const [tab, setTab] = useState('products')
  const [form, setForm] = useState(EMPTY_PRODUCT)
  const [editingId, setEditingId] = useState(null)
  const [couponForm, setCouponForm] = useState({ code: '', type: 'percent', value: '10', minOrder: '999', maxDiscount: '300' })

  if (!user || !isAdmin) return (
    <main className="max-w-3xl mx-auto px-4 py-10">
      <EmptyState emoji="👑" title="Admin only" sub="Login with an admin account. In local demo mode, use the one-tap Demo Admin button on the login page." ctaTo="/login?next=/admin" cta="Admin Login" />
    </main>
  )

  const revenue = state.orders.filter((o) => o.status !== 'Cancelled').reduce((s, o) => s + o.totalPaise, 0)
  const lowStock = state.products.filter((p) => p.stock <= 10)

  const saveProduct = (e) => {
    e.preventDefault()
    const mrp = Math.round(Number(form.mrp) * 100)
    const price = Math.round(Number(form.price) * 100)
    if (!form.name.trim() || !(mrp > 0) || !(price > 0) || price > mrp) return showToast('Check name and prices (price must be ≤ MRP)')
    adminSaveProduct({
      id: editingId || undefined,
      name: form.name.trim(), category: form.category, brand: form.brand.trim() || 'Aniket Cart',
      mrpPaise: mrp, pricePaise: price, stock: Math.max(0, parseInt(form.stock) || 0),
      gstRate: Number(form.gstRate) || 0, emoji: form.emoji || '🛍️',
      image: form.image.trim(), gradient: 'linear-gradient(150deg,#831843,#155e75)',
      description: `${form.name.trim()} — demo listing. No real product will be shipped.`,
      highlights: ['Premium build quality', 'Easy 7-day return (demo)', 'GST-inclusive price'],
    })
    setForm(EMPTY_PRODUCT); setEditingId(null)
  }

  const editProduct = (p) => {
    setEditingId(p.id)
    setForm({ name: p.name, category: p.category, brand: p.brand, mrp: p.mrpPaise / 100, price: p.pricePaise / 100, stock: p.stock, gstRate: p.gstRate, emoji: p.emoji, image: p.image || '' })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const saveCoupon = (e) => {
    e.preventDefault()
    const code = couponForm.code.trim().toUpperCase()
    if (!code) return showToast('Enter a coupon code')
    adminSaveCoupon({
      code, type: couponForm.type,
      value: couponForm.type === 'percent' ? Number(couponForm.value) : Math.round(Number(couponForm.value) * 100),
      minOrderPaise: Math.round(Number(couponForm.minOrder || 0) * 100),
      maxDiscountPaise: Math.round(Number(couponForm.maxDiscount || 0) * 100),
      active: true,
      label: couponForm.type === 'percent'
        ? `${couponForm.value}% off above ₹${couponForm.minOrder} (max ₹${couponForm.maxDiscount})`
        : `₹${couponForm.value} off above ₹${couponForm.minOrder}`,
    })
    setCouponForm({ code: '', type: 'percent', value: '10', minOrder: '999', maxDiscount: '300' })
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  return (
    <main className="max-w-7xl mx-auto px-3 sm:px-5 py-6 pb-16">
      <h1 className="text-3xl font-black">👑 Admin Panel</h1>
      <p className="text-slate-400 text-sm mt-1">Only you can see this. Demo mode changes save in this browser; live mode uses Firestore + admin claim.</p>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
        {[
          ['Products', state.products.length], ['Orders', state.orders.length],
          ['Demo Revenue', formatINR(revenue)], ['Low Stock (≤10)', lowStock.length],
        ].map(([label, value]) => (
          <div key={label} className="glass rounded-3xl p-5">
            <p className="text-slate-400 text-sm">{label}</p>
            <p className="text-2xl font-black mt-1">{value}</p>
          </div>
        ))}
      </div>

      <div className="flex gap-2 mt-6 overflow-x-auto no-scrollbar">
        {['products', 'coupons', 'orders', 'danger'].map((t) => (
          <button key={t} className={`chip capitalize ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
            {t === 'danger' ? '⚠️ Reset Demo' : t}
          </button>
        ))}
      </div>

      {tab === 'products' && (
        <div className="grid lg:grid-cols-[360px_1fr] gap-6 mt-5 items-start">
          <form onSubmit={saveProduct} className="glass rounded-3xl p-5 space-y-3">
            <h2 className="font-extrabold">{editingId ? 'Edit Product' : 'Add Product'}</h2>
            <input className="input" placeholder="Product name" value={form.name} onChange={set('name')} required aria-label="Product name" />
            <div className="grid grid-cols-2 gap-3">
              <input className="input" placeholder="Brand" value={form.brand} onChange={set('brand')} aria-label="Brand" />
              <select className="input" value={form.category} onChange={set('category')} aria-label="Category">
                {['Electronics', 'Fashion', 'Home & Kitchen', 'Beauty', 'Sports & Fitness', 'Books & Toys', 'Grocery'].map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs text-slate-400">MRP ₹<input className="input mt-1" type="number" min="1" value={form.mrp} onChange={set('mrp')} required /></label>
              <label className="text-xs text-slate-400">Price ₹<input className="input mt-1" type="number" min="1" value={form.price} onChange={set('price')} required /></label>
              <label className="text-xs text-slate-400">Stock<input className="input mt-1" type="number" min="0" value={form.stock} onChange={set('stock')} /></label>
              <label className="text-xs text-slate-400">GST %<input className="input mt-1" type="number" min="0" max="28" value={form.gstRate} onChange={set('gstRate')} /></label>
            </div>
            <div className="grid grid-cols-[80px_1fr] gap-3">
              <input className="input text-center" value={form.emoji} onChange={set('emoji')} aria-label="Emoji" />
              <input className="input" placeholder="Image URL (optional, Unsplash)" value={form.image} onChange={set('image')} aria-label="Image URL" />
            </div>
            <button className="btn-primary w-full">{editingId ? 'Save Changes' : 'Add Product'}</button>
            {editingId && <button type="button" className="btn-ghost w-full" onClick={() => { setEditingId(null); setForm(EMPTY_PRODUCT) }}>Cancel Edit</button>}
          </form>
          <div className="glass rounded-3xl p-4 overflow-x-auto">
            <table className="w-full text-sm min-w-[560px]">
              <thead><tr className="text-left text-slate-400 border-b border-slate-700">
                <th className="py-2">Product</th><th>Price</th><th>Stock</th><th>Actions</th>
              </tr></thead>
              <tbody>
                {state.products.map((p) => (
                  <tr key={p.id} className="border-b border-slate-800">
                    <td className="py-2.5 pr-3">{p.emoji} <Link to={`/product/${p.id}`} className="hover:text-rose-300 font-medium">{p.name}</Link>
                      <span className="block text-xs text-slate-500">{p.category}</span></td>
                    <td>{formatINR(p.pricePaise)}<span className="block text-xs text-slate-500 line-through">{formatINR(p.mrpPaise)}</span></td>
                    <td>
                      <input type="number" min="0" value={p.stock} aria-label={`Stock for ${p.name}`}
                        className="input !w-20 !py-1.5"
                        onChange={(e) => adminSaveProduct({ ...p, stock: Math.max(0, parseInt(e.target.value) || 0) }, true)} />
                    </td>
                    <td className="whitespace-nowrap">
                      <button className="text-teal-300 hover:underline mr-3" onClick={() => editProduct(p)}>Edit</button>
                      <button className="text-rose-300 hover:underline" onClick={() => adminDeleteProduct(p.id)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'coupons' && (
        <div className="grid lg:grid-cols-[360px_1fr] gap-6 mt-5 items-start">
          <form onSubmit={saveCoupon} className="glass rounded-3xl p-5 space-y-3">
            <h2 className="font-extrabold">Add / Update Coupon</h2>
            <input className="input uppercase" placeholder="CODE e.g. SALE15" value={couponForm.code}
              onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value })} required aria-label="Coupon code" />
            <select className="input" value={couponForm.type} onChange={(e) => setCouponForm({ ...couponForm, type: e.target.value })} aria-label="Coupon type">
              <option value="percent">Percent off</option>
              <option value="flat">Flat ₹ off</option>
            </select>
            <label className="text-xs text-slate-400 block">{couponForm.type === 'percent' ? 'Percent %' : 'Amount ₹'}
              <input className="input mt-1" type="number" min="1" value={couponForm.value} onChange={(e) => setCouponForm({ ...couponForm, value: e.target.value })} /></label>
            <label className="text-xs text-slate-400 block">Minimum order ₹
              <input className="input mt-1" type="number" min="0" value={couponForm.minOrder} onChange={(e) => setCouponForm({ ...couponForm, minOrder: e.target.value })} /></label>
            <label className="text-xs text-slate-400 block">Maximum discount ₹
              <input className="input mt-1" type="number" min="0" value={couponForm.maxDiscount} onChange={(e) => setCouponForm({ ...couponForm, maxDiscount: e.target.value })} /></label>
            <button className="btn-primary w-full">Save Coupon</button>
          </form>
          <div className="space-y-3">
            {state.coupons.map((c) => (
              <div key={c.code} className="glass rounded-3xl p-5 flex flex-wrap gap-3 items-center">
                <div className="flex-1">
                  <b className="text-teal-300 text-lg">{c.code}</b>
                  <p className="text-sm text-slate-400">{c.label} · {c.active ? 'Active' : 'Inactive'}</p>
                </div>
                <button className="btn-ghost !py-2 text-sm" onClick={() => adminSaveCoupon({ ...c, active: !c.active })}>
                  {c.active ? 'Deactivate' : 'Activate'}
                </button>
                <button className="text-rose-300 hover:underline text-sm" onClick={() => adminDeleteCoupon(c.code)}>Delete</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div className="space-y-3 mt-5">
          {state.orders.length === 0 && <p className="text-slate-400">No orders yet. Place a demo order as a user to see it here.</p>}
          {state.orders.map((o) => (
            <article key={o.id} className="glass rounded-3xl p-5">
              <div className="flex flex-wrap gap-2 items-center">
                <Link to={`/orders/${o.id}`} className="font-extrabold hover:text-rose-300">#{o.id}</Link>
                <StatusBadge status={effectiveStatus(o)} />
                <span className="text-sm text-slate-400">{o.userName} · {o.paymentMethod.toUpperCase()} · {new Date(o.placedAt).toLocaleString('en-IN')}</span>
                <span className="ml-auto font-extrabold">{formatINR(o.totalPaise)}</span>
              </div>
              <p className="text-sm text-slate-300 mt-2">{o.lines.map((l) => `${l.name} × ${l.qty}`).join(' · ')}</p>
              <div className="flex flex-wrap gap-2 mt-3 items-center">
                <span className="text-sm text-slate-400">Set status:</span>
                {[...ORDER_STATUSES, 'Cancelled'].map((s) => (
                  <button key={s} className="chip !py-1.5 text-xs" onClick={() => adminSetOrderStatus(o.id, s)}>{s}</button>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}

      {tab === 'danger' && (
        <div className="glass rounded-3xl p-6 mt-5 max-w-xl">
          <h2 className="font-extrabold text-lg text-rose-300">Reset demo data</h2>
          <p className="text-slate-300 text-sm mt-2">
            Restores the original 44 products and coupons, clears all orders, carts and wishlists in this browser.
            Your login accounts stay. This cannot be undone.
          </p>
          <button className="btn-primary mt-4" onClick={() => { if (window.confirm('Reset all demo data?')) resetDemo() }}>
            Reset Demo Data
          </button>
        </div>
      )}
    </main>
  )
}
