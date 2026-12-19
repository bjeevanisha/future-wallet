import { useEffect, useState } from 'react'
import { api, csv } from './api.js'
export default function Crud({ title, path, fields, cols, exportName, extra }) {
  const [rows, setRows] = useState(null), [form, setForm] = useState({}), [edit, setEdit] = useState(null), [err, setErr] = useState(''), [q, setQ] = useState('')
  const load = () => api(path).then(setRows).catch(e => { setErr(e.message); setRows([]) })
  useEffect(() => { load() }, [path])
  const submit = async e => {
    e.preventDefault(); setErr('')
    try { await api(edit ? `${path}/${edit}` : path, { method: edit ? 'PUT' : 'POST', body: form }); setForm({}); setEdit(null); load() } catch (x) { setErr(x.message) }
  }
  const del = async id => { if (confirm('Delete this item?')) { await api(`${path}/${id}`, { method: 'DELETE' }); load() } }
  const shown = (rows || []).filter(r => !q || JSON.stringify(r).toLowerCase().includes(q.toLowerCase()))
  return <div className="stack">
    <div className="card"><h2>{edit ? 'Edit' : 'Add'} {title}</h2>
      <form onSubmit={submit} className="form">{fields.map(f => f.options
        ? <select key={f.k} value={form[f.k] ?? ''} onChange={e => setForm({ ...form, [f.k]: e.target.value })} required={f.req}><option value="">{f.label}</option>{f.options.map(o => <option key={o}>{o}</option>)}</select>
        : <input key={f.k} type={f.type || 'text'} placeholder={f.label} aria-label={f.label} required={f.req} min={f.type === 'number' ? 1 : undefined} value={form[f.k] ?? ''} onChange={e => setForm({ ...form, [f.k]: e.target.value })} />)}
        <button className="btn">{edit ? 'Save' : 'Add'}</button>{edit && <button type="button" className="ghost" onClick={() => { setEdit(null); setForm({}) }}>Cancel</button>}</form>
      {err && <p className="err" role="alert">{err}</p>}</div>
    <div className="card"><div className="row"><h2>{title} list</h2><input className="search" placeholder="Search…" value={q} onChange={e => setQ(e.target.value)} />
      {exportName && <button className="ghost" onClick={() => csv(exportName, shown)}>Export CSV</button>}</div>
      {rows === null ? <div className="skel" /> : !shown.length ? <p className="muted">Nothing here yet. Add your first item above.</p>
        : <div className="scroll"><table><thead><tr>{cols.map(c => <th key={c}>{c}</th>)}<th /></tr></thead><tbody>{shown.map(r => <tr key={r.id}>{cols.map(c => <td key={c}>{String(r[c] ?? '')}</td>)}
          <td className="act">{extra?.(r, load)}<button className="ghost" onClick={() => { setEdit(r.id); setForm(Object.fromEntries(fields.map(f => [f.k, r[f.k] ?? '']))) }}>Edit</button><button className="ghost danger" onClick={() => del(r.id)}>Delete</button></td></tr>)}</tbody></table></div>}</div></div>
}
