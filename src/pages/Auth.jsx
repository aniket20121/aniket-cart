import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useStore, DEMO_ADMIN } from '../store.jsx'

export default function Auth() {
  const { signIn, signUp, firebaseConfigured } = useStore()
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const nav = useNavigate()
  const [params] = useSearchParams()
  const next = params.get('next') || '/'

  const submit = async (e) => {
    e.preventDefault()
    setError(''); setBusy(true)
    try {
      if (mode === 'signup') {
        if (name.trim().length < 2) throw new Error('Please enter your name')
        if (password.length < 6) throw new Error('Password must be at least 6 characters')
        await signUp(name.trim(), email, password)
      } else {
        await signIn(email, password)
      }
      nav(next)
    } catch (err) {
      setError(err.message.replace('Firebase: ', '').replace(/\(auth\/.*\)\.?/, '').trim() || 'Something went wrong')
    } finally { setBusy(false) }
  }

  const quick = async (em, pw) => {
    setEmail(em); setPassword(pw); setError(''); setBusy(true)
    try { await signIn(em, pw); nav(next) }
    catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  return (
    <main className="max-w-md mx-auto px-4 py-10 pb-16">
      <form onSubmit={submit} className="glass rounded-[2rem] p-7 fade-up">
        <h1 className="text-3xl font-black text-center">🛒 Aniket<span className="text-rose-400">Cart</span></h1>
        <p className="text-center text-slate-400 text-sm mt-1">
          {firebaseConfigured ? 'Secured by Firebase Auth' : 'Demo mode — accounts are stored only in this browser'}
        </p>
        <div className="grid grid-cols-2 gap-2 mt-6 bg-[#0b0f1e] rounded-2xl p-1.5">
          {['login', 'signup'].map((m) => (
            <button type="button" key={m} onClick={() => setMode(m)}
              className={`py-2.5 rounded-xl font-bold capitalize ${mode === m ? 'bg-gradient-to-r from-rose-500 to-cyan-400 text-[#070b1a]' : 'text-slate-400'}`}>
              {m === 'login' ? 'Login' : 'Sign Up'}
            </button>
          ))}
        </div>
        <div className="space-y-3 mt-5">
          {mode === 'signup' && (
            <input className="input" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} required aria-label="Name" autoComplete="name" />
          )}
          <input className="input" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required aria-label="Email" autoComplete="email" />
          <input className="input" type="password" placeholder="Password (min 6 characters)" value={password}
            onChange={(e) => setPassword(e.target.value)} required aria-label="Password"
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} />
        </div>
        {error && <p className="text-rose-300 text-sm mt-3 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3.5 py-2.5" role="alert">{error}</p>}
        <button className="btn-primary w-full !py-3.5 mt-5" disabled={busy}>
          {busy ? 'Please wait…' : mode === 'login' ? 'Login →' : 'Create Account →'}
        </button>
        {!firebaseConfigured && (
          <div className="mt-6 border-t border-slate-700/60 pt-4 text-sm space-y-2">
            <p className="text-slate-400 font-semibold">One-tap demo logins:</p>
            <button type="button" className="btn-ghost w-full !py-2.5" onClick={() => quick('user@aniket-cart.demo', 'demo123')}>
              👤 Demo User — user@aniket-cart.demo / demo123
            </button>
            <button type="button" className="btn-ghost w-full !py-2.5 !border-rose-400/50 !text-rose-300" onClick={() => quick(DEMO_ADMIN.email, DEMO_ADMIN.password)}>
              👑 Demo Admin — {DEMO_ADMIN.email} / {DEMO_ADMIN.password}
            </button>
          </div>
        )}
      </form>
    </main>
  )
}
