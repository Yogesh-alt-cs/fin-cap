# FinCap — Financial Literacy & Unified Money Companion

**FinCap** is an educational financial literacy and personal finance web application tailored for beginners in India. It combines interactive micro-lessons, deterministic calculators, an AI-powered Tutor & Quiz Generator (via OpenRouter Gemini), a digital payment Scam Checker, and a **Connected Apps** unified finance dashboard.

> **Educational & Safety Notice:** FinCap is strictly educational and does not provide investment, tax, or legal advice. It never collects OTPs, UPI PINs, banking passwords, or card PINs.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS v4, `lucide-react`
- **Backend (Local & Serverless):** Node.js (`server/index.mjs`) + Vercel Serverless catch-all (`api/[...path].mjs`)
- **AI Provider:** OpenRouter (`google/gemini-2.5-flash` with automatic `google/gemini-2.5-flash-lite` fallback)
- **Live News:** Google News India RSS (`/api/live-news`)
- **Persistence:**
  - Learning progress, 5-level difficulty, quiz history, saved budgets, and AI chat sessions in browser `localStorage` (`fincap_state_v2`)
  - Connected Apps accounts, consents, transactions, budgets, savings goals, and audit logs in `server/data/fincap_connected.json` locally (or `/tmp/fincap-data/fincap_connected.json` on Vercel)

---

## Features & Pages

1. **Home (`src/components/LandingView.tsx`)**
   - Hero overview, live AI connection indicator, quick links to calculators, Scam Check, AI Tutor, and Profile Setup.
2. **Learn Hub (`src/components/LearnHubView.tsx`, `src/data/fincapData.ts`)**
   - **6 Curated Modules:**
     - `MOD // 01` **Interest** (including DICGC ₹5 lakh deposit insurance)
     - `MOD // 02` **Budgeting** (50/30/20 rule, emergency fund, UPI AutoPay hygiene)
     - `MOD // 03` **Credit** (minimum due trap, EMIs, CIBIL 300–900, free annual credit report)
     - `MOD // 04` **Digital Payment Safety** (UPI PIN rule, fake KYC, 1930 helpline, UPI Lite limits)
     - `MOD // 05` **Banking & KYC** (Savings vs. BSBD accounts, KYC/CKYC, UPI/NEFT/IMPS/RTGS, nominees)
     - `MOD // 06` **Saving & Investing** (Inflation, FD/RD/PPF, SIP concepts, spotting return scams)
   - Each lesson includes plain-English explanations, real-life ₹ examples, key guidelines, **How to Use This Today**, **Wikipedia study links**, and **Ask AI** buttons.
   - **10-Question AI Quizzes (`src/components/QuizDialog.tsx`):** Generates 10 unique concept & scenario questions per attempt across **5 difficulty levels** (`Level 1 · Starter` to `Level 5 · Pro`), with automatic fallback to curated questions if offline.
3. **Calculators & Planner (`src/components/ToolsView.tsx`)**
   - **Interest Calculator:** 5–30 year range with an interactive SVG Compound vs. Simple growth chart (Y-axis ₹ labels, hover/tap year inspection, gradient fill).
   - **EMI Loan Calculator:** Monthly EMI, total interest, and principal vs. interest split bar.
   - **50 / 30 / 20 Budget Planner:** Category sliders, visual target markers (`50%`, `30%`, `20%`), and budget saving.
   - **AI Result Explainer:** Plain-English explanation of exact computed numbers (with deterministic fallback if OpenRouter credits are low).
4. **Scam Check (`src/components/ScamCheckView.tsx`)**
   - Analyzes pasted SMS/WhatsApp/call scripts for UPI, KYC, urgency, and screen-sharing red flags, blocking accidental OTP/PIN/card/PAN/Aadhaar input client- and server-side.
5. **AI Tutor (`src/components/AiTutorView.tsx`)**
   - Structured answers (`oneLineAnswer`, `simpleExplanation`, `exampleWithNumbers`, `rememberTakeaway`, `followUpQuestion`) with optional **Live Web Search + Source Links**, a **Live RBI, UPI & Finance News** feed, **New Chat**, **Clear Chat**, and **Saved Local Browser History**.
6. **Connected Apps (`src/components/ConnectedAppsView.tsx`, `src/components/ConnectAccountModal.tsx`)**
   - **Demo Mode Account Aggregator** supporting Banks (`HDFC`, `SBI`, `ICICI`, `Axis`) and UPI Apps (`Google Pay`, `PhonePe`, `Paytm`, `BHIM`).
   - **6-Step Connection Wizard:** Select Provider → Review Permissions → Authorize (no OTP/PIN) → Select Accounts → Import → Success.
   - **Include in Dashboard Toggle:** Independent red/grey sliding switch per linked account that dynamically updates **Total Received**, **Total Spent**, **Net Cash Flow**, **Savings Rate**, **Category Donut**, **Daily Spending Trend**, **Payment App Attribution**, **Budgets**, and **Transactions** in real time.
   - **Transaction Engine (`server/connectedApps/engine.mjs`):** Deduplicates overlapping imports, excludes own-account internal transfers, handles refunds/cashbacks/failed/pending transactions, auto-categorizes into 13 categories, and remembers manual category edits.
   - **Auto-Sync & Controls:** Background auto-polling, Demo **Simulate Live Txn** button, consent refresh/revoke, single-account removal, plugin disconnect, and full data deletion.
7. **Progress (`src/components/DashboardView.tsx`)**
   - Money Confidence Meter, 5-level difficulty switcher, module badges, **Quiz History & Level Log** (including `X/10 Qs` & AI badge), saved budgets, and recent tutor chats.
8. **Glossary & Safety (`src/components/GlossarySafetyView.tsx`)**
   - Searchable financial terms, scam stories, 1930 cyber helpline, `cybercrime.gov.in`, and full local data reset.

---

## Project Structure

```text
├── api/
│   └── [...path].mjs              # Vercel Serverless catch-all API handler
├── public/
│   └── fincap-logo.jpg            # App & browser favicon
├── server/
│   ├── index.mjs                  # Core HTTP & AI/News API server
│   ├── dev.mjs                    # Concurrent local dev runner (API + Vite)
│   └── connectedApps/
│       ├── db.mjs                 # File-backed store, user scoping & audit logs
│       ├── engine.mjs             # Transaction processing, dedup & analytics
│       ├── providers.mjs          # Bank & UPI provider abstraction (Demo/Real)
│       └── routes.mjs             # /api/connected/* REST endpoints
├── src/
│   ├── App.tsx                    # Root shell, navigation & localStorage state
│   ├── components/                # UI views & dialogs
│   ├── data/                      # Curriculum, quizzes & glossary data
│   └── utils/                     # API clients, calculators & guardrails
├── .env.example                   # Environment template
├── vercel.json                    # Vercel API rewrite rules
└── package.json
```

---

## How the App Works

1. **Frontend (`src/`):** React 19 + TypeScript single-page app styled with Material 3 × Nothing OS tokens (`src/index.css`). All API calls go to relative `/api/*` paths.
2. **Local Dev Proxy (`vite.config.ts`) & Backend (`server/index.mjs`):** Locally, `npm run dev` launches both Vite (`http://localhost:5173`) and the Node HTTP server (`http://127.0.0.1:8787`), with Vite proxying `/api/*` to `127.0.0.1:8787`. On Vercel, `vercel.json` routes `/api/*` to `api/[...path].mjs`, which invokes the exact same `handleApiRequest` handler.
3. **Deterministic Math + Privacy Guardrails:** Calculators (`src/utils/calculators.ts`) and Connected Apps totals (`server/connectedApps/engine.mjs`) compute all ₹ figures deterministically. Sensitive patterns (card numbers, PAN, Aadhaar, OTP, PIN, CVV) are blocked client- and server-side (`src/utils/safetyGuardrails.ts` & `containsSensitiveData` in `server/index.mjs`).
4. **Connected Apps Transaction Engine (`server/connectedApps/`):**
   - Imports transactions from linked Banks & UPI Apps (Demo Account Aggregator adapter in `providers.mjs`), deduplicates by `externalRef` and fuzzy `(date, amount, merchant, direction)`, and excludes own-account transfers from income/spending.
   - Only accounts with **Include in Dashboard** toggled ON (`includeInDashboard !== false`) contribute to dashboard totals, charts, budgets, and insights.

---

## AI Integration & Changing the API Key

FinCap routes all AI requests server-side through **OpenRouter** (`https://openrouter.ai/api/v1/chat/completions`) so your API key is never exposed in browser code:

- **AI Tutor (`POST /api/tutor`):** Uses `google/gemini-2.5-flash` with optional OpenRouter live web search (`plugins: [{ id: 'web' }]`) and returns clickable citation links (`sources`).
- **10-Question Quiz Generator (`POST /api/generate-quiz`):** Uses `google/gemini-2.5-flash-lite` with randomized scenario seeds and strict JSON schema output.
- **Scam Check (`POST /api/scam-check`) & Calculator Explainer (`POST /api/explain-result`):** Uses structured JSON schemas, with automatic `402` retry/fallback and deterministic calculator explanations if OpenRouter credits run low.
- **Live Finance News (`GET /api/live-news`):** Uses Google News India RSS directly (0 OpenRouter credits consumed).

### How to Change or Update the API Key

**Locally:**
1. Open `.env` in the project root (or create it from `.env.example`).
2. Replace `OPENROUTER_API_KEY` with your new key from [https://openrouter.ai/keys](https://openrouter.ai/keys):
   ```env
   OPENROUTER_API_KEY=sk-or-v1-your-new-key-here
   OPENROUTER_MODEL=google/gemini-2.5-flash
   API_PORT=8787
   ```
3. You can also change `OPENROUTER_MODEL` to any OpenRouter Gemini model (e.g. `google/gemini-2.5-flash-lite` or `google/gemini-2.5-pro`).
4. Restart the dev server (`Ctrl+C`, then `npm run dev`) so the new key is loaded.

**On Vercel:**
1. Go to **Vercel Dashboard → Your Project → Settings → Environment Variables**.
2. Edit `OPENROUTER_API_KEY` (and optionally `OPENROUTER_MODEL`).
3. Trigger a **Redeploy** from the Deployments tab for the updated key to take effect.

---

## How to Install & Run Locally

### 1. Prerequisites
- **Node.js** 18+ (tested with Node 22/25) and **npm**
- An **OpenRouter API Key** from [https://openrouter.ai/keys](https://openrouter.ai/keys)

### 2. Clone & Install Dependencies
```bash
git clone https://github.com/Yogesh-alt-cs/fin-cap.git
cd fin-cap
npm install
```

### 3. Configure Environment Variables
Create `.env` from `.env.example` in the project root:
```bash
cp .env.example .env
```
Then open `.env` and set your OpenRouter API key:
```env
OPENROUTER_API_KEY=sk-or-v1-your-key-here
OPENROUTER_MODEL=google/gemini-2.5-flash
API_PORT=8787
```

### 4. Start the Application
```bash
npm run dev
```
This starts both servers concurrently:
- **Frontend (Vite):** http://localhost:5173/
- **Backend API:** http://127.0.0.1:8787

### Other Scripts
- `npm run dev:api` — Run only the Node API server (`server/index.mjs`)
- `npm run dev:web` — Run only the Vite frontend
- `npm run build` — Type-check (`tsc -b`) and build production bundle (`dist/`)
- `npm run preview` — Preview production build locally
- `npx tsc -b` — Run TypeScript type-checking

---

## Deploying to Vercel

1. Push the repository to GitHub.
2. Import the project in **Vercel**.
3. In **Vercel Project Settings → Environment Variables**, add:
   - `OPENROUTER_API_KEY` = your OpenRouter API key
   - `OPENROUTER_MODEL` = `google/gemini-2.5-flash`
4. Deploy. `vercel.json` automatically routes `/api/*` requests to `api/[...path].mjs`.

> **Note:** In production on Vercel, Connected Apps demo state is stored in `/tmp/fincap-data/fincap_connected.json` (ephemeral across cold starts). For persistent multi-user production storage and live banking feeds, connect a managed database (e.g., PostgreSQL) and configure an RBI-licensed Account Aggregator (Sahamati / FIP) adapter in `server/connectedApps/providers.mjs`.
