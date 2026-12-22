import { useMemo, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useStore } from '../store.jsx'
import { formatINR } from '../lib/money.js'

export default function Header() {
  const { state, user, cartCount, wishlist, signOut, isAdmin } = useStore()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const nav = useNavigate()
  const boxRef = useRef()

  const suggestions = useMemo(() => {
    const term = q.trim().toLowerCase()
    if (term.length < 2) return []
    return state.products
      .filter((p) => (p.name + ' ' + p.category + ' ' + p.brand).toLowerCase().includes(term))
      .slice(0, 6)
  }, [q, state.products])

  const submit = (e) => {
    e.preventDefault()
    setOpen(false)
    nav(`/search?q=${encodeURIComponent(q.trim())}`)
  }

  const linkCls = ({ isActive }) => `px-2.5 py-1.5 rounded-lg text-sm font-medium ${isActive ? 'text-teal-300 bg-teal-400/10' : 'text-slate-300 hover:text-white'}`

  return (
    <header className="sticky top-0 z-40 no-print">
      <div className="bg-gradient-to-r from-rose-500 via-fuchsia-500 to-cyan-400 text-[#070b1a] text-center text-[13px] font-bold py-1.5 px-3">
        Demo store: no real money or delivery · Use a dummy address · Test payments only
      </div>
      <div className="bg-[#0b0f1e]/90 backdrop-blur border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-3 sm:px-5 py-3 flex items-center gap-3">
          <Link to="/" className="text-xl sm:text-2xl font-black whitespace-nowrap" aria-label="Aniket Cart home">
            🛒 Aniket<span className="text-rose-400">Cart</span><span className="text-teal-300">.</span>
          </Link>
          <form onSubmit={submit} className="relative flex-1 max-w-xl mx-auto" ref={boxRef}>
            <input value={q} onChange={(e) => { setQ(e.target.value); setOpen(true) }}
              onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 180)}
              placeholder="Search products, brands, categories…" aria-label="Search products"
              className="input !rounded-full !pr-12" />
            <button type="submit" aria-label="Search" className="absolute right-1 top-1 bottom-1 px-3.5 rounded-full bg-gradient-to-r from-rose-500 to-cyan-400 text-[#070b1a] font-bold">🔍</button>
            {open && suggestions.length > 0 && (
              <ul className="absolute left-0 right-0 top-full mt-2 glass rounded-2xl overflow-hidden shadow-2xl z-50">
                {suggestions.map((p) => (
                  <li key={p.id}>
                    <Link to={`/product/${p.id}`} onClick={() => setOpen(false)}
                      className="flex items-center gap-3 px-4 py-2.5 hover:bg-white/5">
                      <span aria-hidden>{p.emoji}</span>
                      <span className="flex-1 text-sm truncate">{p.name}</span>
                      <span className="text-sm font-bold text-teal-300">{formatINR(p.pricePaise)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </form>
          <nav className="hidden md:flex items-center gap-1" aria-label="Main">
            <NavLink to="/orders" className={linkCls}>Orders</NavLink>
            <NavLink to="/wishlist" className={linkCls}>Wishlist{wishlist.length ? ` (${wishlist.length})` : ''}</NavLink>
            {isAdmin && <NavLink to="/admin" className={linkCls}>Admin</NavLink>}
            {user
              ? <button onClick={signOut} className="px-2.5 py-1.5 text-sm text-slate-300 hover:text-white">Logout</button>
              : <NavLink to="/login" className={linkCls}>Login</NavLink>}
          </nav>
          <Link to="/cart" className="relative text-2xl px-1" aria-label={`Cart, ${cartCount} items`}>
            🛒
            {cartCount > 0 && <span key={cartCount} className="pop absolute -top-1.5 -right-1.5 bg-rose-500 text-white text-[11px] font-bold rounded-full min-w-5 h-5 grid place-items-center px-1">{cartCount}</span>}
          </Link>
        </div>
        <nav className="md:hidden flex justify-around pb-2 text-sm" aria-label="Mobile">
          <NavLink to="/" className={linkCls}>Home</NavLink>
          <NavLink to="/orders" className={linkCls}>Orders</NavLink>
          <NavLink to="/wishlist" className={linkCls}>Wishlist</NavLink>
          {isAdmin && <NavLink to="/admin" className={linkCls}>Admin</NavLink>}
          {user
            ? <button onClick={signOut} className="px-2.5 py-1.5 text-slate-300">Logout</button>
            : <NavLink to="/login" className={linkCls}>Login</NavLink>}
        </nav>
      </div>
    </header>
  )
}
