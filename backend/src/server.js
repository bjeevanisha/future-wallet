import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { createClient } from '@supabase/supabase-js';
import { forecast, healthScore, summary } from './analytics.js';
import { askGemini, scanReceipt } from './gemini.js';

const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN?.split(',') }));
app.use(express.json({ limit: '8mb' }));

// Every request uses the caller's own JWT, so Postgres RLS enforces per-user access. No service-role key needed.
async function auth(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Missing token' });
  const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY, { global: { headers: { Authorization: `Bearer ${token}` } } });
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) return res.status(401).json({ error: 'Invalid token' });
  req.db = db; req.user = data.user; next();
}
const wrap = f => (req, res) => f(req, res).catch(e => res.status(e.status || 500).json({ error: e.message }));
const bad = m => Object.assign(new Error(m), { status: 400 });

const SCHEMAS = {
  transactions: { req: ['title', 'amount', 'type', 'category'], all: ['title', 'amount', 'type', 'category', 'date', 'payment_method', 'description'], order: 'date' },
  budgets: { req: ['category', 'month', 'amount'], all: ['category', 'month', 'amount'], order: 'month' },
  savings_goals: { req: ['name', 'target_amount'], all: ['name', 'target_amount', 'image_url'], order: 'created_at' },
  savings_contributions: { req: ['goal_id', 'amount'], all: ['goal_id', 'amount', 'date'], order: 'date' },
  subscriptions: { req: ['name', 'amount', 'frequency', 'next_payment'], all: ['name', 'amount', 'frequency', 'next_payment', 'category', 'active'], order: 'next_payment' },
  notifications: { req: ['kind', 'message'], all: ['kind', 'message', 'read'], order: 'created_at' },
};
const pick = (o, keys) => Object.fromEntries(keys.filter(k => o[k] !== undefined).map(k => [k, o[k]]));

for (const [table, s] of Object.entries(SCHEMAS)) {
  const r = express.Router(); r.use(auth);
  r.get('/', wrap(async (req, res) => {
    const { data, error } = await req.db.from(table).select('*').order(s.order, { ascending: false });
    if (error) throw error; res.json(data);
  }));
  r.post('/', wrap(async (req, res) => {
    for (const k of s.req) if (req.body[k] === undefined || req.body[k] === '') throw bad(`${k} is required`);
    if ('amount' in req.body && !(Number(req.body.amount) > 0)) throw bad('amount must be greater than 0');
    const { data, error } = await req.db.from(table).insert(pick(req.body, s.all)).select().single();
    if (error) throw error; res.status(201).json(data);
  }));
  r.put('/:id', wrap(async (req, res) => {
    const { data, error } = await req.db.from(table).update(pick(req.body, s.all)).eq('id', req.params.id).select().single();
    if (error) throw error; res.json(data);
  }));
  r.delete('/:id', wrap(async (req, res) => {
    const { error } = await req.db.from(table).delete().eq('id', req.params.id);
    if (error) throw error; res.status(204).end();
  }));
  app.use(`/api/${table.replace('_', '-')}`, r);
}

const load = async db => {
  const [t, b, g, c, s] = await Promise.all(['transactions', 'budgets', 'savings_goals', 'savings_contributions', 'subscriptions'].map(n => db.from(n).select('*')));
  return { tx: t.data || [], budgets: b.data || [], goals: g.data || [], contribs: c.data || [], subs: s.data || [] };
};
const A = express.Router(); A.use(auth);
A.get('/summary', wrap(async (req, res) => res.json(summary(await load(req.db)))));
A.get('/forecast', wrap(async (req, res) => res.json(forecast(await load(req.db)))));
A.get('/health-score', wrap(async (req, res) => res.json(healthScore(await load(req.db)))));
A.get('/chat', wrap(async (req, res) => {
  const { data } = await req.db.from('chat_history').select('*').order('created_at');
  res.json(data || []);
}));
A.post('/chat', wrap(async (req, res) => {
  const msg = String(req.body.message || '').trim();
  if (!msg) throw bad('message is required');
  const d = await load(req.db);
  const { data: hist } = await req.db.from('chat_history').select('role,content').order('created_at', { ascending: false }).limit(10);
  const reply = await askGemini(msg, (hist || []).reverse(), { summary: summary(d), forecast: forecast(d), health: healthScore(d), recent: d.tx.slice(0, 40) });
  await req.db.from('chat_history').insert([{ role: 'user', content: msg }, { role: 'assistant', content: reply }]);
  res.json({ reply });
}));
A.post('/receipt', wrap(async (req, res) => {
  const { image, mimeType } = req.body;
  if (!image || !/^image\//.test(mimeType || '')) throw bad('image (base64) and image mimeType are required');
  res.json(await scanReceipt(image, mimeType)); // returns a draft only; client creates the transaction after the user confirms
}));
app.use('/api', A);

app.get('/health', (_, res) => res.json({ ok: true }));
app.use((e, _req, res, _next) => res.status(500).json({ error: e.message }));
app.listen(process.env.PORT || 4000, () => console.log('Future Wallet API on :' + (process.env.PORT || 4000)));
