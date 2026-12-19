import { useEffect, useState } from 'react'
import { PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { api, inr, csv, CATS } from './api.js'
import Crud from './Crud.jsx'
const COL = ['#8F8CF0', '#FF9C8A', '#7FD1AE', '#F7B2C4', '#FFC98F', '#8061E8']
const useLoad = p => { const [d, s] = useState(null), [e, se] = useState(''); useEffect(() => { api(p).then(s).catch(x => se(x.message)) }, [p]); return [d, e] }
const Err = ({ e }) => e ? <p className="err" role="alert">{e}</p> : null

export function Dashboard() {
  const [s, e] = useLoad('summary'), [f] = useLoad('forecast')
  if (e) return <Err e={e} />; if (!s) return <div className="skel" />
  const pie = Object.entries(s.byCategory).map(([name, value]) => ({ name, value }))
  return <div className="stack"><div className="grid4">{[['Total Balance', s.balance], ['Income (this month)', s.income], ['Expenses (this month)', s.expenses], ['Savings (this month)', s.savings]].map(([n, v]) =>
    <div className="card" key={n}><small className="muted">{n}</small><h2>{inr(v)}</h2></div>)}</div>
    <div className="grid2"><div className="card"><h2>Expense overview</h2>{pie.length ? <ResponsiveContainer height={240}><PieChart><Pie data={pie} dataKey="value" innerRadius={60} outerRadius={95}>{pie.map((_, i) => <Cell key={i} fill={COL[i % 6]} />)}</Pie><Tooltip formatter={inr} /></PieChart></ResponsiveContainer> : <p className="muted">No expenses this month.</p>}
      {pie.map((p, i) => <div key={p.name} className="leg"><i style={{ background: COL[i % 6] }} />{p.name}<span>{Math.round(p.value / s.expenses * 100)}%</span></div>)}</div>
      <div className="card"><h2>Balance forecast</h2>{f?.projections ? <><ResponsiveContainer height={200}><LineChart data={f.series}><XAxis dataKey="day" /><YAxis width={60} /><Tooltip formatter={inr} /><Line dataKey="balance" stroke="#8061E8" dot={false} /></LineChart></ResponsiveContainer>
        <p>7 days: <b>{inr(f.projections.d7)}</b> · 15 days: <b>{inr(f.projections.d15)}</b> · 30 days: <b>{inr(f.projections.d30)}</b></p><p className="muted">{f.note}</p></> : <p className="muted">{f?.note || 'Loading…'}</p>}</div></div></div>
}
export const Transactions = () => <Crud title="transaction" path="transactions" exportName="transactions.csv" cols={['title', 'amount', 'type', 'category', 'date']}
  fields={[{ k: 'title', label: 'Title', req: 1 }, { k: 'amount', label: 'Amount (₹)', type: 'number', req: 1 }, { k: 'type', label: 'Type', options: ['expense', 'income'], req: 1 }, { k: 'category', label: 'Category', options: CATS, req: 1 }, { k: 'date', label: 'Date', type: 'date' }, { k: 'payment_method', label: 'Payment method' }, { k: 'description', label: 'Description' }]} />
export const Budgets = () => <Crud title="budget" path="budgets" cols={['category', 'month', 'amount']}
  fields={[{ k: 'category', label: 'Category', options: CATS, req: 1 }, { k: 'month', label: 'Month (first day)', type: 'date', req: 1 }, { k: 'amount', label: 'Limit (₹)', type: 'number', req: 1 }]} />
export const Subscriptions = () => <Crud title="subscription" path="subscriptions" cols={['name', 'amount', 'frequency', 'next_payment', 'active']}
  fields={[{ k: 'name', label: 'Name', req: 1 }, { k: 'amount', label: 'Amount (₹)', type: 'number', req: 1 }, { k: 'frequency', label: 'Frequency', options: ['weekly', 'monthly', 'yearly'], req: 1 }, { k: 'next_payment', label: 'Next payment', type: 'date', req: 1 }, { k: 'category', label: 'Category' }]}
  extra={(r, load) => <button className="ghost" onClick={async () => { await api('subscriptions/' + r.id, { method: 'PUT', body: { active: !r.active } }); load() }}>{r.active ? 'Pause' : 'Resume'}</button>} />
export const Notifications = () => <Crud title="notification" path="notifications" cols={['kind', 'message', 'read']}
  fields={[{ k: 'kind', label: 'Kind', options: ['budget', 'subscription', 'milestone', 'report'], req: 1 }, { k: 'message', label: 'Message', req: 1 }]}
  extra={(r, load) => <button className="ghost" onClick={async () => { await api('notifications/' + r.id, { method: 'PUT', body: { read: true } }); load() }}>Mark read</button>} />
export const Goals = () => { const [c] = useLoad('savings-contributions')
  return <Crud title="goal" path="savings-goals" cols={['name', 'target_amount']} fields={[{ k: 'name', label: 'Goal name', req: 1 }, { k: 'target_amount', label: 'Target (₹)', type: 'number', req: 1 }, { k: 'image_url', label: 'Image URL' }]}
    extra={(r, load) => { const saved = (c || []).filter(x => x.goal_id === r.id).reduce((a, x) => a + Number(x.amount), 0)
      return <><span className="muted">{inr(saved)} saved ({Math.round(saved / r.target_amount * 100)}%)</span><button className="ghost" onClick={async () => { const a = Number(prompt('Contribution amount (₹)')); if (a > 0) { await api('savings-contributions', { method: 'POST', body: { goal_id: r.id, amount: a } }); location.reload() } }}>+ Add</button></> }} /> }

export function Chat() {
  const [m, setM] = useState([]), [t, setT] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState('')
  useEffect(() => { api('chat').then(h => setM(h.map(x => ({ role: x.role, content: x.content })))).catch(e => setErr(e.message)) }, [])
  const send = async text => { if (!text.trim() || busy) return; setErr(''); setM(x => [...x, { role: 'user', content: text }]); setT(''); setBusy(true)
    try { const r = await api('chat', { method: 'POST', body: { message: text } }); setM(x => [...x, { role: 'assistant', content: r.reply }]) } catch (e) { setErr(e.message) } setBusy(false) }
  return <div className="card chat"><h2>AI Assistant</h2><div className="msgs">{!m.length && <p className="muted">Try a suggested question below.</p>}{m.map((x, i) => <div key={i} className={'msg ' + x.role}>{x.content}</div>)}{busy && <div className="msg assistant dots"><i /><i /><i /></div>}</div>
    <Err e={err} /><div className="chips">{['Where did I spend the most money?', 'How much did I save this month?', 'How can I improve my savings?'].map(q => <button key={q} className="ghost" onClick={() => send(q)}>{q}</button>)}</div>
    <form className="form" onSubmit={e => { e.preventDefault(); send(t) }}><input value={t} onChange={e => setT(e.target.value)} placeholder="Ask about your money…" aria-label="Message" /><button className="btn" disabled={busy}>Send</button></form>
    <small className="muted">Answers use your saved records. Not licensed financial advice.</small></div>
}

export function Insights() {
  const [h, e] = useLoad('health-score'), [tx] = useLoad('transactions'), [s] = useLoad('summary'), [cut, setCut] = useState(20), [save, setSave] = useState(2000)
  const exp = (tx || []).filter(t => t.type === 'expense'), by = {}; exp.forEach(t => (by[t.category] ||= []).push(Number(t.amount)))
  const stat = a => { const m = a.reduce((x, y) => x + y, 0) / a.length; return [m, Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length)] }
  const flags = exp.filter(t => { const a = by[t.category]; if (a.length < 5) return false; const [m, sd] = stat(a); return Number(t.amount) > m + 2 * sd && Number(t.amount) > m * 1.5 })
    .map(t => { const [m] = stat(by[t.category]); return { ...t, avg: m } })
  const shop = s?.byCategory?.Shopping || 0, monthly = save + shop * cut / 100
  return <div className="stack"><Err e={e} />
    <div className="card"><h2>Financial health score</h2>{h ? <><div className="ring" style={{ '--p': h.score }}><b>{h.score}</b><small>/100</small></div>
      {Object.entries(h.parts).map(([k, v]) => <div key={k} className="leg">{k.replace(/([A-Z])/g, ' $1')}<span>{v}/20</span></div>)}<p className="muted">Weakest areas: {h.improve.join(', ')}. {h.disclaimer}</p></> : <div className="skel" />}</div>
    <div className="card"><h2>Unusual spending</h2>{flags.length ? flags.map(f => <div key={f.id} className="flag"><b>{f.title}</b> {inr(f.amount)} on {f.date}<br /><small className="muted">Flagged because it is well above your usual {f.category} spend (average {inr(f.avg)}). Check it is expected. This is a statistical flag, not fraud detection.</small></div>) : <p className="muted">Nothing unusual found in your history (needs at least 5 expenses in a category).</p>}</div>
    <div className="card"><h2>What-if simulator</h2><label>Save extra per month: {inr(save)}<input type="range" min="0" max="20000" step="500" value={save} onChange={e => setSave(+e.target.value)} /></label>
      <label>Cut shopping by {cut}% (this month's shopping {inr(shop)})<input type="range" min="0" max="100" value={cut} onChange={e => setCut(+e.target.value)} /></label>
      <div className="grid4">{[1, 3, 6, 12].map(n => <div key={n} className="card tint"><small className="muted">{n} month{n > 1 ? 's' : ''}</small><h3>{inr(monthly * n)}</h3></div>)}</div><small className="muted">Extra savings versus your current spending. Simple projection, no interest assumed.</small></div></div>
}

export function Receipt() {
  const [d, setD] = useState(null), [note, setNote] = useState(''), [busy, setBusy] = useState(false), [img, setImg] = useState('')
  const pick = e => { const f = e.target.files[0]; if (!f) return; setImg(URL.createObjectURL(f)); const r = new FileReader()
    r.onload = async () => { setBusy(true); setNote(''); try { const j = await api('receipt', { method: 'POST', body: { image: r.result.split(',')[1], mimeType: f.type } }); setD(j.draft); setNote(j.note) } catch (x) { setNote(x.message) } setBusy(false) }; r.readAsDataURL(f) }
  const confirm_ = async () => { await api('transactions', { method: 'POST', body: { title: d.merchant || 'Receipt', amount: d.amount, type: 'expense', category: d.category, date: d.date || undefined, description: (d.items || []).join(', ') } }); setD(null); setImg(''); setNote('Saved as a transaction.') }
  return <div className="card"><h2>Receipt scanner</h2><input type="file" accept="image/*" capture="environment" onChange={pick} />{img && <img src={img} alt="Receipt preview" className="preview" />}{busy && <div className="skel" />}{note && <p className="muted">{note}</p>}
    {d && <div className="form"><input value={d.merchant || ''} placeholder="Merchant" onChange={e => setD({ ...d, merchant: e.target.value })} /><input type="number" value={d.amount ?? ''} placeholder="Amount" onChange={e => setD({ ...d, amount: e.target.value })} /><input type="date" value={d.date || ''} onChange={e => setD({ ...d, date: e.target.value })} />
      <select value={d.category} onChange={e => setD({ ...d, category: e.target.value })}>{CATS.map(c => <option key={c}>{c}</option>)}</select><button className="btn" disabled={!(Number(d.amount) > 0)} onClick={confirm_}>Confirm and save</button></div>}</div>
}

export function Reports() {
  const [tx] = useLoad('transactions'), [s] = useLoad('summary'), [from, setFrom] = useState(''), [to, setTo] = useState('')
  const r = (tx || []).filter(t => (!from || t.date >= from) && (!to || t.date <= to)), sum = ty => r.filter(t => t.type === ty).reduce((a, t) => a + Number(t.amount), 0)
  const by = {}; r.filter(t => t.type === 'expense').forEach(t => by[t.category] = (by[t.category] || 0) + Number(t.amount)); const top = Object.entries(by).sort((a, b) => b[1] - a[1])[0]
  return <div className="card report"><h2>Financial report</h2><div className="form no-print"><input type="date" value={from} onChange={e => setFrom(e.target.value)} aria-label="From" /><input type="date" value={to} onChange={e => setTo(e.target.value)} aria-label="To" />
    <button className="btn" onClick={() => csv('report.csv', r)}>Export CSV</button><button className="ghost" onClick={() => window.print()}>Save as PDF</button></div>
    <p>Income <b>{inr(sum('income'))}</b> · Expenses <b>{inr(sum('expense'))}</b> · Saved <b>{inr(sum('income') - sum('expense'))}</b></p>
    <p>Highest spending category: <b>{top ? `${top[0]} (${inr(top[1])})` : 'none yet'}</b></p>
    {s && <p className="muted">This month so far: income {inr(s.income)}, expenses {inr(s.expenses)}.</p>}
    {Object.entries(by).map(([k, v]) => <div key={k} className="leg">{k}<span>{inr(v)}</span></div>)}
    <small className="muted">Figures come from your saved transactions in the selected range. Use Print → Save as PDF for a PDF copy.</small></div>
}
