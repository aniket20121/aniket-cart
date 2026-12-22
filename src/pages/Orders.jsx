import { Link } from 'react-router-dom'
import { useStore } from '../store.jsx'
import { EmptyState } from '../components/ui.jsx'
import { formatINR, ORDER_STATUSES } from '../lib/money.js'

export function StatusBadge({ status }) {
  const colors = {
    Placed: 'text-cyan-300 border-cyan-400/40', Packed: 'text-sky-300 border-sky-400/40',
    Shipped: 'text-violet-300 border-violet-400/40', 'Out for Delivery': 'text-amber-300 border-amber-400/40',
    Delivered: 'text-teal-300 border-teal-400/40', Cancelled: 'text-rose-300 border-rose-400/40',
    Returned: 'text-orange-300 border-orange-400/40',
  }
  return <span className={`text-xs font-bold border rounded-full px-2.5 py-1 ${colors[status] || ''}`}>{status}</span>
}

export function Timeline({ status }) {
  if (status === 'Cancelled' || status === 'Returned') {
    return <p className="text-rose-300 font-semibold">{status === 'Cancelled' ? '❌ This order was cancelled. Stock was restored.' : '↩️ This order was returned. Stock was restored.'}</p>
  }
  const idx = ORDER_STATUSES.indexOf(status)
  return (
    <ol className="flex items-start" aria-label={`Order status: ${status}`}>
      {ORDER_STATUSES.map((s, i) => (
        <li key={s} className="flex-1 text-center relative">
          {i > 0 && <span className={`absolute top-3.5 right-1/2 w-full h-1 rounded ${i <= idx ? 'bg-teal-400' : 'bg-slate-700'}`} />}
          <span className={`relative z-10 mx-auto grid place-items-center w-7 h-7 rounded-full text-xs font-black ${i <= idx ? 'bg-teal-400 text-[#070b1a]' : 'bg-slate-700 text-slate-400'}`}>
            {i < idx ? '✓' : i + 1}
          </span>
          <span className={`block text-[10px] sm:text-xs mt-1.5 leading-tight ${i <= idx ? 'text-teal-300 font-bold' : 'text-slate-500'}`}>{s}</span>
        </li>
      ))}
    </ol>
  )
}

export default function Orders() {
  const { user, myOrders, effectiveStatus } = useStore()
  if (!user) return (
    <main className="max-w-3xl mx-auto px-4 py-10">
      <EmptyState emoji="🔐" title="Please login" sub="Your demo orders will appear here." ctaTo="/login?next=/orders" cta="Login / Sign Up" />
    </main>
  )
  return (
    <main className="max-w-5xl mx-auto px-3 sm:px-5 py-6 pb-16">
      <h1 className="text-3xl font-black mb-2">📦 My Orders</h1>
      <p className="text-slate-400 text-sm mb-5">Demo tracking auto-advances every few minutes: Placed → Packed → Shipped → Out for Delivery → Delivered.</p>
      {myOrders.length === 0
        ? <EmptyState emoji="📦" title="No orders yet" sub="Place a demo order and watch it move through tracking." />
        : (
          <div className="space-y-4">
            {myOrders.map((o) => {
              const status = effectiveStatus(o)
              return (
                <article key={o.id} className="glass rounded-3xl p-5 fade-up">
                  <div className="flex flex-wrap gap-2 items-center">
                    <Link to={`/orders/${o.id}`} className="font-extrabold hover:text-rose-300">Order #{o.id}</Link>
                    <StatusBadge status={status} />
                    <span className="text-xs text-slate-400">{new Date(o.placedAt).toLocaleString('en-IN')}</span>
                    <span className="ml-auto font-extrabold">{formatINR(o.totalPaise)}</span>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-3 text-sm text-slate-300">
                    {o.lines.map((l) => <span key={l.productId} className="bg-white/5 rounded-full px-3 py-1">{l.emoji} {l.name} × {l.qty}</span>)}
                  </div>
                  <div className="mt-5"><Timeline status={status} /></div>
                  <div className="mt-4 flex gap-4 text-sm">
                    <Link to={`/orders/${o.id}`} className="text-teal-300 font-semibold hover:underline">Track / Details →</Link>
                    <Link to={`/orders/${o.id}/invoice`} className="text-slate-300 hover:underline">🧾 Invoice</Link>
                  </div>
                </article>
              )
            })}
          </div>
        )}
    </main>
  )
}
