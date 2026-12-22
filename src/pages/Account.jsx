import { Link } from 'react-router-dom'
import { useStore } from '../store.jsx'
import { EmptyState } from '../components/ui.jsx'
import { AddressForm } from './Checkout.jsx'

export default function Account() {
  const { user, addresses, addAddress, deleteAddress, myOrders, wishlist, signOut, showToast } = useStore()
  if (!user) return (
    <main className="max-w-3xl mx-auto px-4 py-10">
      <EmptyState emoji="👤" title="Please login" sub="Your account, addresses and orders live here." ctaTo="/login?next=/account" cta="Login / Sign Up" />
    </main>
  )
  return (
    <main className="max-w-4xl mx-auto px-3 sm:px-5 py-6 pb-16">
      <h1 className="text-3xl font-black">👋 {user.name}</h1>
      <p className="text-slate-400 mt-1">{user.email} · Role: {user.role}</p>
      <div className="flex flex-wrap gap-3 mt-5">
        <Link to="/orders" className="btn-ghost">📦 My Orders ({myOrders.length})</Link>
        <Link to="/wishlist" className="btn-ghost">❤️ Wishlist ({wishlist.length})</Link>
        <button className="btn-ghost !border-rose-400/50 !text-rose-300" onClick={signOut}>Logout</button>
      </div>
      <section className="glass rounded-3xl p-6 mt-8">
        <h2 className="font-extrabold text-lg mb-1">📍 Saved Addresses</h2>
        <p className="text-sm text-amber-300 mb-4">Demo store — use dummy addresses only.</p>
        <div className="space-y-3 mb-6">
          {addresses.length === 0 && <p className="text-slate-400 text-sm">No saved addresses yet.</p>}
          {addresses.map((a) => (
            <div key={a.id} className="border border-slate-700 rounded-2xl p-4 flex gap-3 text-sm">
              <span className="flex-1"><b>{a.name}</b> · {a.phone}<br />
                <span className="text-slate-300">{a.line}, {a.city}, {a.state} — {a.pin}</span></span>
              <button className="text-rose-300" onClick={() => deleteAddress(a.id)}>Delete</button>
            </div>
          ))}
        </div>
        <AddressForm onSave={(a) => { addAddress(a); showToast('Address saved') }} />
      </section>
    </main>
  )
}
