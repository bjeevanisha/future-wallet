import { createClient } from '@supabase/supabase-js'
export const supabase = createClient(import.meta.env.VITE_SUPABASE_URL || 'http://localhost', import.meta.env.VITE_SUPABASE_ANON_KEY || 'missing')
export const configured = !!import.meta.env.VITE_SUPABASE_URL
export async function api(path, { method = 'GET', body } = {}) {
  const { data } = await supabase.auth.getSession()
  const r = await fetch((import.meta.env.VITE_API_URL || 'http://localhost:4000') + '/api/' + path, {
    method, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + data.session?.access_token }, body: body && JSON.stringify(body) })
  if (r.status === 204) return null
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error || 'Request failed (' + r.status + ')')
  return j
}
export const inr = n => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN')
export const CATS = ['Food & Dining','Shopping','Travel','Entertainment','Health & Beauty','Education','Bills & Utilities','Salary','Freelance','Other']
export const csv = (name, rows) => { if (!rows.length) return; const k = Object.keys(rows[0]); const t = [k.join(','), ...rows.map(r => k.map(c => JSON.stringify(r[c] ?? '')).join(','))].join('\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv' })); a.download = name; a.click() }
