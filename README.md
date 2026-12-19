# Future Wallet

AI personal finance app (INR). **Status: backend, database and a working demo dashboard are done. The React frontend is not built yet.**

## What is included
| Part | State |
|---|---|
| `supabase/migrations/001_init.sql` | 8 tables, RLS on all, profile trigger |
| `backend/` Express API | CRUD, summary, forecast, health score, Gemini chat, receipt scan |
| `frontend/` React + Vite | Sign up, login, forgot/reset password; Dashboard, Transactions, Budgets, Goals, Subscriptions, Notifications, AI Assistant, Insights (health score, unusual spending, what-if), Receipt Scanner, Reports (CSV, print to PDF) |
| `demo/demo-dashboard.html` | Standalone sample dashboard, no setup needed |

Known gaps: the frontend builds but has not been run against a live Supabase project or Gemini key. Budget alerts and notifications are created manually, not automatically. Reports have no AI summary or chart yet. Dashboard sparklines and count-up animations are not built. PDF uses the browser's Save as PDF.

## Setup
1. Create a Supabase project. In the SQL editor run `supabase/migrations/001_init.sql`.
2. `cp .env.example backend/.env` and fill in `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `GEMINI_API_KEY`.
3. `cd backend && npm install && npm start` (Node 18+). Check `GET http://localhost:4000/health`.
4. `cp frontend/.env.example frontend/.env`, fill it in, then `cd frontend && npm install && npm run dev` (opens on :5173).
5. Open `demo/demo-dashboard.html` for the no-setup demo.

## API
All `/api/*` routes need `Authorization: Bearer <Supabase access token>`.
- CRUD (`GET/POST /`, `PUT/DELETE /:id`): `/api/transactions`, `/api/budgets`, `/api/savings-goals`, `/api/savings-contributions`, `/api/subscriptions`, `/api/notifications`
- `GET /api/summary`, `GET /api/forecast`, `GET /api/health-score`
- `GET/POST /api/chat` (body `{message}`), `POST /api/receipt` (body `{image: base64, mimeType}`; returns a draft only)

## Security
The API forwards each user's own JWT to Supabase, so row level security decides what they can read. No service-role key is used. Keep `GEMINI_API_KEY` on the server only.

## Deploy
Backend: any Node host (Render, Railway) with the env vars above. Set `CORS_ORIGIN` to your frontend URL.

## Notes
- This code has only been syntax-checked, not run against a live Supabase project or Gemini key. Test each endpoint after setup.
- The forecast and health score use fixed formulas in `analytics.js`; Gemini only explains results.

## Run locally (VS Code)
1. Run `supabase/migrations/001_init.sql` in the Supabase SQL editor. For testing, turn off "Confirm email" under Authentication → Providers → Email.
2. `cp backend/.env.example backend/.env` and `cp frontend/.env.example frontend/.env`, then fill in your keys (same Supabase URL and anon key in both).
3. `npm run install:all`, then in two terminals: `npm run api` and `npm run web`. Open http://localhost:5173.

## Deploy
- **Backend → Render:** connect the GitHub repo, it reads `render.yaml`. Add the env vars. Set `CORS_ORIGIN` to your Netlify URL (no trailing slash).
- **Frontend → Netlify:** connect the repo, it reads `netlify.toml`. Add `VITE_API_URL` (your Render URL), `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
- **Supabase:** Authentication → URL Configuration: set Site URL and Redirect URLs to your Netlify URL.

You must supply your own Supabase and Gemini keys. They are not included and the app cannot connect to a database until you add them.
