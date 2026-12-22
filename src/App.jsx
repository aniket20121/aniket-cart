import { Routes, Route, Link, Navigate } from 'react-router-dom'
import Header from './components/Header.jsx'
import Home from './pages/Home.jsx'
import Search from './pages/Search.jsx'
import Product from './pages/Product.jsx'
import Cart from './pages/Cart.jsx'
import Wishlist from './pages/Wishlist.jsx'
import Auth from './pages/Auth.jsx'
import Checkout from './pages/Checkout.jsx'
import Orders from './pages/Orders.jsx'
import OrderDetail from './pages/OrderDetail.jsx'
import Invoice from './pages/Invoice.jsx'
import Admin from './pages/Admin.jsx'
import Account from './pages/Account.jsx'
import { useStore } from './store.jsx'

function Footer() {
  return (
    <footer className="border-t border-slate-800 no-print">
      <div className="max-w-7xl mx-auto px-5 py-10 grid sm:grid-cols-3 gap-6 text-sm text-slate-400">
        <div>
          <p className="text-lg font-black text-white">🛒 Aniket<span className="text-rose-400">Cart</span>.</p>
          <p className="mt-2">A portfolio demo shopping website by Aniket. Demo store: no real money or delivery.</p>
        </div>
        <div className="space-y-2">
          <p className="font-bold text-white">Shop</p>
          <Link className="block hover:text-teal-300" to="/search">All Products</Link>
          <Link className="block hover:text-teal-300" to="/search?sort=discount">Deals</Link>
          <Link className="block hover:text-teal-300" to="/cart">Cart</Link>
          <Link className="block hover:text-teal-300" to="/wishlist">Wishlist</Link>
        </div>
        <div className="space-y-2">
          <p className="font-bold text-white">Account</p>
          <Link className="block hover:text-teal-300" to="/account">My Account & Addresses</Link>
          <Link className="block hover:text-teal-300" to="/orders">My Orders</Link>
          <Link className="block hover:text-teal-300" to="/admin">Admin</Link>
          <p>Test card: 4111 1111 1111 1111 (Razorpay test mode)</p>
        </div>
      </div>
    </footer>
  )
}

export default function App() {
  const { toast } = useStore()
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/search" element={<Search />} />
          <Route path="/product/:id" element={<Product />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/login" element={<Auth />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/orders/:id" element={<OrderDetail />} />
          <Route path="/orders/:id/invoice" element={<Invoice />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/account" element={<Account />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
      <Footer />
      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-[#111830] border border-teal-400/40 text-white font-semibold px-5 py-3 rounded-2xl shadow-2xl pop max-w-[92vw] text-center" role="status">
          {toast}
        </div>
      )}
    </div>
  )
}
