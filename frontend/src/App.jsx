import { useEffect, useState } from 'react'
import { Routes, Route, NavLink, Navigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence, MotionConfig } from 'framer-motion'
import { LayoutDashboard, ArrowLeftRight, PieChart, Target, Repeat, Bot, Sparkles, ScanLine, FileText, Bell, Menu, LogOut } from 'lucide-react'
import { supabase, configured } from './api.js'
import * as P from './pages.jsx'
const NAV = [['/', 'Dashboard', LayoutDashboard], ['/transactions', 'Transactions', ArrowLeftRight], ['/budgets', 'Budgets', PieChart], ['/goals', 'Savings Goals', Target], ['/assistant', 'AI Assistant', Bot], ['/insights', 'Smart Insights', Sparkles], ['/receipt', 'Receipt Scanner', ScanLine], ['/subscriptions', 'Subscriptions', Repeat], ['/reports', 'Reports', FileText], ['/notifications', 'Notifications', Bell]]
const ROUTES = { '/': P.Dashboard, '/transactions': P.Transactions, '/budgets': P.Budgets, '/goals': P.Goals, '/assistant': P.Chat, '/insights': P.Insights, '/receipt': P.Receipt, '/subscriptions': P.Subscriptions, '/reports': P.Reports, '/notifications': P.Notifications }

function Auth() {
  const [mode, setMode] = useState('in'), [f, setF] = useState({ email: '', password: '', name: '' }), [msg, setMsg] = useState('')
  const go = async e => { e.preventDefault(); setMsg('')
    const r = mode === 'up' ? await supabase.auth.signUp({ email: f.email, password: f.password, options: { data: { full_name: f.name } } })
      : mode === 'forgot' ? await supabase.auth.resetPasswordForEmail(f.email, { redirectTo: location.origin }) : await supabase.auth.signInWithPassword({ email: f.email, password: f.password })
    setMsg(r.error ? r.error.message : mode === 'up' ? 'Check your email to confirm, then sign in.' : mode === 'forgot' ? 'Password reset email sent.' : '') }
  return <div className="auth"><form className="card" onSubmit={go}><h1>Future Wallet</h1><p className="muted">Plan • Track • Grow</p>
    {!configured && <p className="err">Supabase is not configured. Copy .env.example to .env and add your keys.</p>}
    {mode === 'up' && <input placeholder="Full name" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} required />}
    <input type="email" placeholder="Email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} required />
    {mode !== 'forgot' && <input type="password" placeholder="Password (min 6)" minLength={6} value={f.password} onChange={e => setF({ ...f, password: e.target.value })} required />}
    <button className="btn">{mode === 'up' ? 'Create account' : mode === 'forgot' ? 'Send reset link' : 'Sign in'}</button>{msg && <p role="alert" className="err">{msg}</p>}
    <p><button type="button" className="link" onClick={() => setMode(mode === 'in' ? 'up' : 'in')}>{mode === 'in' ? 'Create an account' : 'Back to sign in'}</button> · <button type="button" className="link" onClick={() => setMode('forgot')}>Forgot password?</button></p></form></div>
}
function Reset({ done }) { const [p, setP] = useState(''), [m, setM] = useState('')
  return <div className="auth"><form className="card" onSubmit={async e => { e.preventDefault(); const r = await supabase.auth.updateUser({ password: p }); r.error ? setM(r.error.message) : done() }}><h1>New password</h1><input type="password" minLength={6} value={p} onChange={e => setP(e.target.value)} required placeholder="New password" /><button className="btn">Update password</button><p className="err">{m}</p></form></div> }

export default function App() {
  const [session, setSession] = useState(undefined), [open, setOpen] = useState(false), [reset, setReset] = useState(false), loc = useLocation()
  useEffect(() => { supabase.auth.getSession().then(({ data }) => setSession(data.session)); const { data } = supabase.auth.onAuthStateChange((ev, s) => { setSession(s); if (ev === 'PASSWORD_RECOVERY') setReset(true) }); return () => data.subscription.unsubscribe() }, [])
  if (session === undefined) return <div className="skel" style={{ margin: 40 }} />
  if (!session) return <Auth />
  if (reset) return <Reset done={() => setReset(false)} />
  const name = session.user.user_metadata?.full_name || session.user.email.split('@')[0], h = new Date().getHours()
  return <MotionConfig reducedMotion="user"><div className="shell">
    <aside className={open ? 'open' : ''}><div className="logo">Future<br />Wallet</div><small>Plan • Track • Grow</small>
      <nav>{NAV.map(([to, l, I]) => <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)}><I size={18} />{l}</NavLink>)}</nav>
      <button className="side-out" onClick={() => supabase.auth.signOut()}><LogOut size={16} /> Sign out</button></aside>
    <main><header><button className="burger" aria-label="Menu" onClick={() => setOpen(!open)}><Menu /></button><div><h1>{h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'}, {name}!</h1><p className="muted">Let’s make your money work smarter today.</p></div></header>
      <AnimatePresence mode="wait"><motion.div key={loc.pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: .2 }}>
        <Routes>{Object.entries(ROUTES).map(([p, C]) => <Route key={p} path={p} element={<C />} />)}<Route path="*" element={<Navigate to="/" />} /></Routes></motion.div></AnimatePresence></main></div></MotionConfig>
}
