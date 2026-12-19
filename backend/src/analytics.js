const sum = a => a.reduce((s, x) => s + Number(x.amount), 0);
const day = d => new Date(d + 'T00:00:00');
const mk = d => d.slice(0, 7);

export function summary({ tx }) {
  const m = mk(new Date().toISOString()), cur = tx.filter(t => mk(t.date) === m);
  const income = sum(cur.filter(t => t.type === 'income')), expenses = sum(cur.filter(t => t.type === 'expense'));
  const byCategory = {};
  cur.filter(t => t.type === 'expense').forEach(t => byCategory[t.category] = (byCategory[t.category] || 0) + Number(t.amount));
  const balance = sum(tx.filter(t => t.type === 'income')) - sum(tx.filter(t => t.type === 'expense'));
  return { month: m, balance, income, expenses, savings: income - expenses, byCategory };
}

// Transparent forecast: average daily income/expense over the last 90 days of history, projected forward.
export function forecast({ tx, subs }) {
  const { balance } = summary({ tx });
  if (!tx.length) return { sufficient: false, note: 'Add transactions to see a forecast.' };
  const first = tx.reduce((m, t) => (t.date < m ? t.date : m), tx[0].date);
  const days = Math.min(90, Math.max(1, Math.round((Date.now() - day(first)) / 864e5)));
  const since = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10), w = tx.filter(t => t.date >= since);
  const inc = sum(w.filter(t => t.type === 'income')) / days, exp = sum(w.filter(t => t.type === 'expense')) / days;
  const at = n => Math.round(balance + (inc - exp) * n);
  return {
    sufficient: days >= 14, dataDays: days, avgDailyIncome: Math.round(inc), avgDailyExpense: Math.round(exp),
    activeSubscriptions: subs.filter(s => s.active).length,
    projections: { d7: at(7), d15: at(15), d30: at(30) },
    series: Array.from({ length: 31 }, (_, i) => ({ day: i, balance: at(i) })),
    note: days >= 14 ? 'Estimate based on your last ' + days + ' days of activity. Not a guaranteed balance.' : 'Only ' + days + ' days of history, so this is a rough estimate. Add more data for a better forecast.',
  };
}

// Explainable 0-100 score: five components, 20 points each.
export function healthScore({ tx, budgets, goals, contribs }) {
  const s = summary({ tx }), lim = Object.fromEntries(budgets.filter(b => mk(b.month) === s.month).map(b => [b.category, Number(b.amount)]));
  const rate = s.income ? s.savings / s.income : 0;
  const savings = Math.max(0, Math.min(20, (rate / 0.2) * 20));
  const cats = Object.keys(lim);
  const budget = cats.length ? (cats.filter(c => (s.byCategory[c] || 0) <= lim[c]).length / cats.length) * 20 : 10;
  const exp = tx.filter(t => t.type === 'expense').map(t => Number(t.amount)), mean = exp.reduce((a, b) => a + b, 0) / (exp.length || 1);
  const sd = Math.sqrt(exp.reduce((a, b) => a + (b - mean) ** 2, 0) / (exp.length || 1)), cv = mean ? sd / mean : 1;
  const consistency = Math.max(0, Math.min(20, 20 - cv * 8));
  const target = goals.reduce((a, g) => a + Number(g.target_amount), 0), saved = sum(contribs);
  const emergency = target ? Math.min(20, (saved / target) * 20) : 0;
  const balanceScore = s.income ? Math.max(0, Math.min(20, (1 - s.expenses / s.income) * 40)) : 0;
  const parts = { savingsRate: savings, budgetManagement: budget, spendingConsistency: consistency, goalProgress: emergency, incomeVsExpense: balanceScore };
  const score = Math.round(Object.values(parts).reduce((a, b) => a + b, 0));
  const weak = Object.entries(parts).sort((a, b) => a[1] - b[1]).slice(0, 2).map(x => x[0]);
  return { score, parts: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, Math.round(v * 10) / 10])), improve: weak, disclaimer: 'Calculated from your records with a fixed formula. This is not a credit score.' };
}
