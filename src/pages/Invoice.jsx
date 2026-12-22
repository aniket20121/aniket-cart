import { Link, useParams } from 'react-router-dom'
import { useStore } from '../store.jsx'
import { EmptyState } from '../components/ui.jsx'
import { formatINR, gstBreakup } from '../lib/money.js'

export default function Invoice() {
  const { id } = useParams()
  const { state, user, isAdmin } = useStore()
  const order = state.orders.find((o) => o.id === id && (o.userId === user?.id || isAdmin))
  if (!order) return (
    <main className="max-w-3xl mx-auto px-4 py-10">
      <EmptyState emoji="🧾" title="Invoice not found" sub="Login with the account that placed the order." ctaTo="/orders" cta="My Orders" />
    </main>
  )

  const rows = order.lines.map((l) => {
    const amount = l.pricePaise * l.qty
    const { gstPaise, taxablePaise } = gstBreakup(amount, l.gstRate)
    return { ...l, amount, gstPaise, taxablePaise }
  })
  const totalGst = rows.reduce((s, r) => s + r.gstPaise, 0)
  const totalTaxable = rows.reduce((s, r) => s + r.taxablePaise, 0)

  return (
    <main className="max-w-3xl mx-auto px-3 sm:px-5 py-6 pb-16">
      <div className="flex gap-3 mb-5 no-print">
        <Link to={`/orders/${order.id}`} className="btn-ghost !py-2.5">← Order</Link>
        <button className="btn-primary !py-2.5" onClick={() => window.print()}>🖨️ Print / Save PDF</button>
      </div>
      <section className="invoice-sheet glass rounded-[2rem] p-6 sm:p-9">
        <div className="flex flex-wrap justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black">🛒 Aniket<span className="text-rose-400">Cart</span> — Tax Invoice</h1>
            <p className="text-sm text-slate-400">Demo store: no real money or delivery · GSTIN: DEMO0000XX</p>
          </div>
          <div className="text-sm text-right">
            <p>Invoice #: <b>INV-{order.id}</b></p>
            <p>Order #: <b>{order.id}</b></p>
            <p>Date: {new Date(order.placedAt).toLocaleDateString('en-IN')}</p>
          </div>
        </div>
        <div className="text-sm mt-5">
          <p className="text-slate-400 font-bold">Billed / Shipped to</p>
          <p><b>{order.address.name}</b> · {order.address.phone}<br />
            {order.address.line}, {order.address.city}, {order.address.state} — {order.address.pin}</p>
        </div>
        <div className="overflow-x-auto mt-6">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-slate-400 border-b border-slate-700">
                <th className="py-2 pr-2">Item</th><th className="py-2">Qty</th><th className="py-2">Rate</th>
                <th className="py-2">Taxable</th><th className="py-2">GST</th><th className="py-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.productId} className="border-b border-slate-800">
                  <td className="py-2.5 pr-2">{r.emoji} {r.name}</td>
                  <td className="py-2.5">{r.qty}</td>
                  <td className="py-2.5">{formatINR(r.pricePaise)}</td>
                  <td className="py-2.5">{formatINR(r.taxablePaise)}</td>
                  <td className="py-2.5">{r.gstRate}% · {formatINR(r.gstPaise)}</td>
                  <td className="py-2.5 text-right font-semibold">{formatINR(r.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="text-sm mt-5 space-y-1.5 max-w-sm ml-auto">
          <div className="flex justify-between"><span className="text-slate-400">Taxable value</span><span>{formatINR(totalTaxable)}</span></div>
          <div className="flex justify-between"><span className="text-slate-400">Total GST (included)</span><span>{formatINR(totalGst)}</span></div>
          <div className="flex justify-between"><span className="text-slate-400">Subtotal</span><span>{formatINR(order.subtotalPaise)}</span></div>
          {order.discountPaise > 0 && <div className="flex justify-between"><span className="text-slate-400">Coupon {order.couponCode}</span><span>− {formatINR(order.discountPaise)}</span></div>}
          <div className="flex justify-between"><span className="text-slate-400">Delivery</span><span>{order.deliveryPaise === 0 ? 'FREE' : formatINR(order.deliveryPaise)}</span></div>
          {order.codFeePaise > 0 && <div className="flex justify-between"><span className="text-slate-400">COD fee</span><span>{formatINR(order.codFeePaise)}</span></div>}
          <div className="flex justify-between text-lg font-black border-t border-slate-700 pt-2">
            <span>Grand Total</span><span>{formatINR(order.totalPaise)}</span>
          </div>
          <p className="text-xs text-slate-500 pt-1">Payment: {order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Razorpay test mode'} — {order.paymentStatus}. Prices are GST-inclusive; GST = amount × rate ÷ (100 + rate).</p>
        </div>
      </section>
    </main>
  )
}
