# AI Business Intelligence System
> **B.Tech First-Year Digital Literacy Project** — Full-Stack Industrial Business Management Platform

A complete, production-ready web application with 25 integrated business intelligence modules, AI assistance powered by Google Gemini, and an industrial dockyard/construction theme — built with zero frameworks and deployable to Netlify in minutes.

---

## ✨ Features at a Glance

| # | Module | Route | Description |
|---|--------|-------|-------------|
| 1 | **Executive Dashboard** | `#/dashboard` | KPI cards, sales/expense charts, recent activity feed |
| 2 | **AI Business Assistant** | `#/assistant` | Gemini-powered chat grounded on live business data |
| 3 | **Sales Management** | `#/sales` | Record sales, daily/monthly/yearly views, bar charts |
| 4 | **Expense Management** | `#/expenses` | Categorised expenses, pie & trend charts |
| 5 | **Profit & Loss Calculator** | `#/profit-loss` | Waterfall P&L with printable statement |
| 6 | **Inventory Management** | `#/inventory` | SKU tracking, stock in/out, reorder alerts |
| 7 | **Customer Management** | `#/customers` | Customer directory, purchase history, top-customer chart |
| 8 | **Supplier Management** | `#/suppliers` | Vendor accounts, purchases, spend analytics |
| 9 | **Invoice Generator** | `#/invoices` | Auto-numbered GST invoices, CGST/SGST/IGST, PDF export |
| 10 | **Payment Tracking** | `#/payments` | Received/Pending/Overdue with partial payment support |
| 11 | **Budget Management** | `#/budgets` | Category caps, 80%/100% threshold warnings |
| 12 | **Cash Flow Management** | `#/cashflow` | Inflow vs outflow, running balance line chart |
| 13 | **Product Pricing Calculator** | `#/pricing` | Margin/markup/break-even with save-to-product option |
| 14 | **Import & Export Calculator** | `#/import-export` | Landed cost via Frankfurter rates + Open-Meteo weather |
| 15 | **Employee & Payroll** | `#/employees` | Attendance, absence deductions, salary slip PDF |
| 16 | **Tax (GST) Calculator** | `#/tax` | Output GST − ITC = payable, monthly bar chart |
| 17 | **Sales & Profit Prediction** | `#/prediction` | OLS linear regression, dashed forecast with confidence note |
| 18 | **Business Comparison** | `#/comparison` | Month/year side-by-side, % deltas, grouped bar chart |
| 19 | **Automatic Reports** | `#/reports` | Sales, Expenses, P&L, Tax, Inventory — PDF/Excel/CSV |
| 20 | **Low Stock Alerts** | `#/low-stock` | Restock suggestions, severity colours, nav badge |
| 21 | **Business Reminders** | `#/reminders` | Due-date alerts + Nager.Date Indian public holiday warnings |
| 22 | **AI Suggestions** | `#/suggestions` | Gemini-generated profit tips as priority cards |
| 23 | **Goal Tracker** | `#/goals` | Sales/profit targets, progress rings, days remaining |
| 24 | **Document Vault** | `#/documents` | Upload to Supabase Storage, preview, download, delete |
| 25 | **Bulk Data Import & Export** | `#/data` | CSV/Excel ingest wizard + full table export hub |

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Plain HTML5, CSS3, Vanilla JavaScript ES Modules |
| Charts | Chart.js **4.4.1** (pinned from cdnjs) |
| PDF | jsPDF **2.5.1** + AutoTable **3.8.2** (pinned from cdnjs) |
| Excel / CSV | SheetJS **0.18.5** + PapaParse **5.4.1** (pinned from cdnjs) |
| Backend | Netlify Functions — Node.js 18+ CommonJS |
| Database | Supabase Postgres (via `@supabase/supabase-js` service role key) |
| File Storage | Supabase Storage — private bucket `documents` |
| AI | Google Gemini API (`GEMINI_MODEL` env var) |
| Currency | Frankfurter `api.frankfurter.dev/v2/rates` (no key) |
| Holidays | Nager.Date `date.nager.at` (no key) — Indian calendar |
| Weather | Open-Meteo (no key) — port-city weather for shipping section |
| Auth | Single-password JWT (8-hour expiry, `JWT_SECRET`) |

---

## 🚀 Local Setup (3 Steps)

### Prerequisites
- Node.js ≥ 18 (`node -v`)
- Netlify CLI: `npm install -g netlify-cli` (or run `npm start` / `node test/local-server.js` without Netlify CLI)

### Step 1 — Clone & Install

```bash
git clone https://github.com/YOUR_USERNAME/ai-business-intelligence-system.git
cd "ai-business-intelligence-system"
npm install
```

### Step 2 — Configure Environment Variables

Copy the example file and fill in your values:

```bash
copy .env.example .env
```

Edit `.env`:

```env
# Supabase (get from supabase.com → Project Settings → API)
SUPABASE_URL=https://xxxxxxxxxxxxxxxx.supabase.co
SUPABASE_SERVICE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Google Gemini (get from aistudio.google.com)
GEMINI_API_KEY=AIzaSy...
GEMINI_MODEL=gemini-1.5-flash

# Application Authentication
APP_PASSWORD=Admin@BI2026
JWT_SECRET=change-this-to-a-long-random-secret-string-32chars

# Optional Overrides
PORT=8888
```

> **No Supabase? No problem.** If `SUPABASE_URL` is left blank, the system automatically falls back to a local JSON store (`_lib/db.js`) pre-loaded with 12 months of realistic seed data. Every chart and feature will work offline.

### Step 3 — Start Development Server

```bash
netlify dev
```

Or run directly with Node.js:

```bash
npm start
```

Open **http://localhost:8888** — log in with the password from your `.env` (`Admin@BI2026` by default).

---

## 🗄 Database Setup (Supabase)

If you want persistent cloud data:

1. Create a **free project** at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** → paste and run `supabase/schema.sql`
3. Run `supabase/seed.sql` to populate 12 months of sample data
4. Go to **Storage** → create a **private** bucket named exactly `documents`
5. Copy `Project URL` and `service_role` key into your `.env`

---

## 🧪 Running the Self-Test Suite

```bash
node test/self-test.js
```

Expected output: **33/33 tests passing** — verifying auth, 401 enforcement on all protected routes, all 25 API endpoints, and money arithmetic precision.

---

## ☁️ Deploy to Netlify via GitHub

1. Push this repo to GitHub
2. Go to [app.netlify.com](https://app.netlify.com) → **Add new site → Import from Git**
3. Select your GitHub repo
4. Build settings (auto-detected from `netlify.toml`):
   - **Publish directory:** `.`  
   - **Functions directory:** `netlify/functions`
5. Go to **Site configuration → Environment variables** and add all 5 variables from your `.env`
6. Click **Deploy site**

Netlify will deploy in ~30 seconds. Your site is live.

---

## 🔑 Environment Variables Reference

| Variable | Required | Description |
|----------|----------|-------------|
| `SUPABASE_URL` | Optional* | Supabase project URL |
| `SUPABASE_SERVICE_KEY` | Optional* | Supabase service role key (server-only) |
| `GEMINI_API_KEY` | Optional† | Google AI Studio API key |
| `GEMINI_MODEL` | Optional† | Gemini model name e.g. `gemini-1.5-flash` |
| `APP_PASSWORD` | **Required** | Login password for the application |
| `JWT_SECRET` | **Required** | Secret for signing/verifying JWTs (min 32 chars) |

*Falls back to local JSON store if not set.  
†Falls back to rule-based answers derived from real database data if not set.

---

## 📡 REST API Reference

All endpoints are at `/api/<module>`. Every response is `{ ok: true, data: ... }` or `{ ok: false, error: "..." }`. Every endpoint except `/api/auth` requires `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/auth` | Authenticate — returns JWT |
| `GET` | `/api/dashboard` | KPIs, charts data, activity feed |
| `POST` | `/api/assistant` | AI chat — body: `{ question }` |
| `GET/POST/PUT/DELETE` | `/api/sales` | Sales CRUD |
| `GET/POST/PUT/DELETE` | `/api/expenses` | Expense CRUD |
| `GET` | `/api/profit-loss` | P&L — query: `startDate`, `endDate` |
| `GET/POST/PUT/DELETE` | `/api/inventory` | Product & stock CRUD |
| `GET/POST/PUT/DELETE` | `/api/customers` | Customer CRUD |
| `GET/POST/PUT/DELETE` | `/api/suppliers` | Supplier CRUD |
| `GET/POST/PUT/DELETE` | `/api/invoices` | Invoice CRUD + PDF data |
| `GET/POST/PUT` | `/api/payments` | Payment tracking & partial payments |
| `GET/POST/PUT/DELETE` | `/api/budgets` | Budget category caps |
| `GET` | `/api/cashflow` | Cash flow summary |
| `POST` | `/api/pricing` | Pricing calculation — body: `{ direct_cost, overhead_allocation, desired_margin_pct, ... }` |
| `POST` | `/api/import-export` | Landed cost — body: `{ product_value, currency, quantity, ... }` |
| `GET/POST/PUT/DELETE` | `/api/employees` | Employee & attendance CRUD |
| `GET` | `/api/tax` | GST summary — query: `period` (YYYY-MM) |
| `GET` | `/api/prediction` | Forecast — query: `months` (3-6) |
| `GET` | `/api/comparison` | Period delta — query: `periodA`, `periodB` |
| `GET` | `/api/reports` | Report dataset — query: `type`, `startDate`, `endDate` |
| `GET` | `/api/low-stock` | Products at/below reorder level |
| `GET/POST/PUT/DELETE` | `/api/reminders` | Reminder CRUD with holiday checks |
| `GET` | `/api/suggestions` | AI-generated improvement tips |
| `GET/POST/PUT/DELETE` | `/api/goals` | Business goals CRUD |
| `GET/POST/DELETE` | `/api/documents` | Document upload/download via Supabase Storage |
| `GET` | `/api/data` | Export table — query: `table` |
| `POST` | `/api/data` | Bulk import — body: `{ table, rows[] }` |

---

## 📁 Project Structure

```
/
├── index.html                 # SPA shell with CDN scripts, sidebar, topbar
├── netlify.toml               # Netlify build config & /api/* redirect rules
├── package.json               # Node dependencies
├── .env.example               # Template for environment variables
├── .gitignore                 # Excludes .env, node_modules, local DB
│
├── css/
│   ├── base.css               # CSS variables, reset, typography
│   ├── layout.css             # Sidebar, topbar, main grid
│   ├── components.css         # Cards, tables, forms, badges, toasts
│   └── animations.css         # Dockyard SVG keyframes, reduced-motion
│
├── js/
│   ├── app.js                 # 🚀 Entrypoint — registers all 25 routes
│   ├── api.js                 # JWT session, fetch wrapper, 401 guard
│   ├── auth.js                # Login UI
│   ├── router.js              # Hash-based SPA router with auth guard
│   ├── ui.js                  # Toasts, modals, formatters, XSS escape
│   ├── charts.js              # Chart.js lifecycle wrapper + INR tooltips
│   ├── dashboard.js           # Feature 1
│   ├── assistant.js           # Feature 2
│   ├── sales.js               # Feature 3
│   ├── expenses.js            # Feature 4
│   ├── profitLoss.js          # Feature 5
│   ├── inventory.js           # Feature 6
│   ├── customers.js           # Feature 7
│   ├── suppliers.js           # Feature 8
│   ├── invoices.js            # Feature 9
│   ├── payments.js            # Feature 10
│   ├── budgets.js             # Feature 11
│   ├── cashflow.js            # Feature 12
│   ├── pricing.js             # Feature 13
│   ├── importExport.js        # Feature 14
│   ├── employees.js           # Feature 15
│   ├── tax.js                 # Feature 16
│   ├── prediction.js          # Feature 17
│   ├── comparison.js          # Feature 18
│   ├── reports.js             # Feature 19
│   ├── lowStock.js            # Feature 20
│   ├── reminders.js           # Feature 21
│   ├── suggestions.js         # Feature 22
│   ├── goals.js               # Feature 23
│   ├── documents.js           # Feature 24
│   └── dataImportExport.js    # Feature 25
│
├── netlify/functions/
│   ├── _lib/
│   │   ├── auth.js            # JWT sign, verify, requireAuth wrapper
│   │   ├── db.js              # Supabase client + local JSON fallback
│   │   ├── money.js           # Round-to-2dp, INR format, amount in words
│   │   ├── respond.js         # Standardized JSON responses + CORS
│   │   └── validate.js        # Server-side input validation helpers
│   ├── auth.js                # POST /api/auth
│   ├── dashboard.js ... data.js  # 25 feature functions
│
├── assets/svg/
│   ├── crane.svg              # Industrial crane animation
│   ├── excavator.svg          # JCB excavator animation
│   ├── truck.svg              # Heavy-duty truck animation
│   ├── cargo-ship.svg         # Cargo vessel animation
│   ├── forklift.svg           # Forklift animation
│   ├── worker.svg             # Site worker illustration
│   └── assistant-scene.svg    # AI assistant branding illustration
│
├── supabase/
│   ├── schema.sql             # 18 tables, sequence, storage bucket, indexes
│   └── seed.sql               # 12 months realistic business sample data
│
└── test/
    ├── local-server.js        # Zero-dep local HTTP server (alternative to netlify dev)
    └── self-test.js           # 33-test automated end-to-end verification suite
```

---

## 🔐 Security Design

- **Secrets never reach the browser** — Supabase service key, Gemini key, and JWT secret are accessed only inside Netlify Functions
- **Every endpoint validates its JWT** — returning `401` before any business logic runs
- **All inputs validated server-side** in `_lib/validate.js` — required fields, number ranges, enum sets, date formats, GST numbers, email, phone
- **Money precision** — all arithmetic goes through `_lib/money.js` with `Math.round(...* 100) / 100` to eliminate floating-point drift
- **XSS prevention** — `ui.escapeHtml()` applied to every piece of user-supplied data rendered in the DOM
- **No stack traces leaked** — all function handlers wrapped in `try/catch`; errors return plain English messages only

---

## 📋 Notes for Evaluators

- The app works **fully offline** without Supabase or Gemini credentials — just run `node test/local-server.js` and open `http://localhost:8888`
- Default login password: **`Admin@BI2026`**
- API fallbacks:
  - Frankfurter down → manual exchange-rate field shown to user
  - Open-Meteo down → weather widget shows "Weather data temporarily unavailable"
  - Nager.Date down → built-in statutory Indian holiday calendar used
  - Gemini unavailable → rule-based intelligent answers from real DB data
- Run `node test/self-test.js` to verify all 33 automated checks pass

---

*Digital Literacy Project — B.Tech First Year | AI Business Intelligence System v1.0*
