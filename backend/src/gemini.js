const URL_BASE = 'https://generativelanguage.googleapis.com/v1beta/models/';
async function call(body) {
  if (!process.env.GEMINI_API_KEY) throw Object.assign(new Error('GEMINI_API_KEY is not set on the server.'), { status: 503 });
  const r = await fetch(`${URL_BASE}${process.env.GEMINI_MODEL || 'gemini-2.0-flash'}:generateContent?key=${process.env.GEMINI_API_KEY}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json();
  if (!r.ok) throw Object.assign(new Error(j.error?.message || 'Gemini request failed'), { status: 502 });
  return j.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || '';
}
const RULES = `You are Future Wallet's finance assistant. Use ONLY the JSON data provided; never invent transactions or numbers. If data is missing, say so. Amounts are in INR (₹). Give short, actionable advice. Forecasts are estimates, not guarantees. You are not a licensed financial advisor.`;
export const askGemini = (message, history, data) => call({
  systemInstruction: { parts: [{ text: RULES + '\nUser data: ' + JSON.stringify(data) }] },
  contents: [...history.map(h => ({ role: h.role === 'user' ? 'user' : 'model', parts: [{ text: h.content }] })), { role: 'user', parts: [{ text: message }] }],
});
export async function scanReceipt(image, mimeType) {
  const text = await call({
    contents: [{ role: 'user', parts: [{ inlineData: { mimeType, data: image } }, { text: 'Read this receipt. Reply with JSON only: {"merchant":string|null,"amount":number|null,"date":"YYYY-MM-DD"|null,"items":string[],"category":one of Food & Dining|Shopping|Travel|Entertainment|Health & Beauty|Education|Bills & Utilities|Other,"readable":boolean}. Use null for anything you cannot read.' }] }],
    generationConfig: { responseMimeType: 'application/json' },
  });
  try { return { draft: JSON.parse(text), note: 'Review and confirm before saving.' }; }
  catch { return { draft: null, note: 'Could not read this receipt. Try a clearer photo.' }; }
}
