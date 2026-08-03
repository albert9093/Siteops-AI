# SiteSpec Copilot — Construction & Engineering: Site Safety & Specs Copilot

A prototype copilot for site supervisors and project managers. It handles:

1. **Building Code & Spec Q&A** — RAG over a curated corpus of building-code excerpts. The model cites clause IDs in every answer.
2. **Document-Grounded Chat** — upload a site log, PDF, or spec file (📎 in the chat box) and the copilot answers using *your* uploaded data alongside the code corpus.
3. **Subcontractor Delay & Dependency Mapper (monsoon-aware)** — paste daily site logs, pick a Sri Lankan region, and get back a JSON dependency graph, critical path, risks, schedule-reshuffle recommendations, and a dedicated `weather_impact` section that accounts for the region's current monsoon season and a live 7-day rain forecast.
4. **Visual Hazard & Safety Compliance Checker** — upload a site photo, the model (vision-capable) flags PPE, fall protection, scaffolding, housekeeping, electrical, and fire issues, and an auto-generated `SAF-…` safety ticket is logged.
5. **Snowflake Analytics + demo dashboard** — a Snowflake-powered analytics view to monitor project health, cost variance, workforce progress, and regional workload. When warehouse credentials are not configured, the app automatically switches to a live-style demo dataset so the frontend still shows a dynamic dashboard.

This repository also includes a lightweight CocoCLI-style operational pattern for data and analytics orchestration: it keeps the warehouse call, query execution, and dashboard rendering simple and repeatable for project stakeholders.

The default LLM provider is **Groq** (`https://api.groq.com/openai/v1`), using `openai/gpt-oss-120b` for text and `qwen/qwen3.6-27b` for vision. Swap one environment variable to switch models.

## Stack

- **Frontend:** React 18 + Vite + TailwindCSS (light theme: brown + white + green)
- **Backend:** Node.js + Express, OpenAI-compatible client pointed at the Groq inference endpoint
- **Analytics layer:** Snowflake warehouse adapter with optional demo-mode fallback for dashboards and KPI views
- **CLI pattern:** CocoCLI-style workflow wrapper for data/warehouse command automation
- **Single `package.json` orchestration** — two commands to install and run everything

## Quick start (2 commands)

```bash
# 1) Install root + server + client deps
npm run install:all

# 2) Run backend (5050) + frontend (5173) in parallel
npm run dev
```

Then open **http://localhost:5173**.

> The frontend dev server proxies `/api` to `http://localhost:5050`, so the React UI and Express API just work together.

## Environment variables

Copy `.env.example` → `server/.env` and paste your Groq API key. The Snowflake values are optional; if they are left blank the dashboard automatically renders a demo view.

```env
GROQ_API_KEY="gsk_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
GROQ_BASE_URL="https://api.groq.com/openai/v1"
GROQ_ENDPOINT="https://api.groq.com/openai/v1/chat/completions"
GROQ_MODEL="openai/gpt-oss-120b"
GROQ_VISION_MODEL="qwen/qwen3.6-27b"

SNOWFLAKE_ACCOUNT="your_account"
SNOWFLAKE_USER="your_user"
SNOWFLAKE_PASSWORD="your_password"
SNOWFLAKE_WAREHOUSE="COMPUTE_WH"
SNOWFLAKE_DATABASE="CONSTRUCTION_ANALYTICS"
SNOWFLAKE_SCHEMA="PUBLIC"
SNOWFLAKE_ROLE="SYSADMIN"

PORT=5050
```

- **Get a free API key:** https://console.groq.com/keys (no credit card required)
- **Text model:** `GROQ_MODEL` defaults to `openai/gpt-oss-120b` — Groq's recommended general-purpose model. Other options include `qwen/qwen3.6-27b` or any model listed at https://console.groq.com/docs/models.
- **Vision model:** `GROQ_VISION_MODEL` defaults to `qwen/qwen3.6-27b` for the photo hazard checker. Groq's multimodal lineup rotates fairly often — check https://console.groq.com/docs/vision if this one gets deprecated.

> ⚠️ **Security note:** the version of this project you're reading now had a real GitHub token
> hard-coded in `server/.env`. That token has been stripped out and replaced with a placeholder.
> If that token was ever committed anywhere (git history, a shared zip, etc.), **revoke it** at
> https://github.com/settings/tokens immediately and never commit real API keys — always keep
> `.env` in `.gitignore` and only put secrets in `.env.example` as placeholders.

## Project layout

```
construction-copilot/
├── package.json           ← root: orchestrates install + dev (2 commands)
├── vercel.json             ← Vercel deployment config (client + API)
├── api/
│   └── index.js            ← Vercel serverless entrypoint (imports server/app.js)
├── .env.example             ← template; copy into server/.env
├── server/                 ← Express API
│   ├── app.js               ← Express app (routes, middleware) — no .listen()
│   ├── index.js              ← local/dev entrypoint — imports app.js, calls .listen()
│   ├── routes/
│   │   ├── chat.js            ← POST /api/chat  (RAG Q&A + uploaded-document grounding)
│   │   ├── delay.js           ← POST /api/delay (dependency mapper + monsoon-aware weather_impact)
│   │   ├── hazard.js          ← POST /api/hazard (vision + ticket)
│   │   └── documents.js       ← POST /api/documents (upload PDF/log/txt → extracted text)
│   ├── services/
│   │   ├── groqModels.js      ← OpenAI-compatible Groq adapter
│   │   ├── snowflake.js       ← Snowflake analytics service with demo fallback
│   │   └── weather.js         ← Open-Meteo rain-forecast lookup (no API key needed)
│   ├── routes/
│   │   └── snowflake.js       ← GET /api/snowflake → KPI and regional dashboard payload
│   ├── data/
│   │   ├── buildingCodes.js   ← RAG corpus
│   │   └── monsoonCalendar.js ← Sri Lanka monsoon seasons/zones + weather-sensitivity guide
│   └── .env                   ← your Groq + optional Snowflake secrets (not committed)
└── client/                 ← React + Tailwind
    ├── vite.config.js       ← proxies /api → :5050
    ├── tailwind.config.js   ← brown + white + green theme
    └── src/
        ├── App.jsx
        ├── components/
        │   ├── Sidebar.jsx
        │   ├── Dashboard.jsx
        │   ├── CodeCopilot.jsx    ← chat UI + 📎 document upload
        │   ├── DelayMapper.jsx
        │   └── HazardChecker.jsx
        └── lib/api.js
```

## API

| Method | Path                | Description                                                        |
| ------ | ------------------- | ------------------------------------------------------------------ |
| GET    | `/api/health`        | Liveness + which Groq model is active                              |
| POST   | `/api/chat`           | `{ question, history, documentIds }` → RAG + document-grounded answer |
| GET    | `/api/chat/corpus`    | List of indexed RAG documents                                      |
| POST   | `/api/delay`          | `{ logs, region }` → trades / dependencies / critical path / recommendations / `weather_impact` |
| POST   | `/api/hazard`         | multipart `photo` OR `{ imageBase64 }` → findings + ticket          |
| POST   | `/api/documents`      | multipart `file` (pdf/txt/log/md/csv/json) → `{ id, filename, chars, preview }` |
| GET    | `/api/documents`      | List currently uploaded documents                                  |
| DELETE | `/api/documents/:id`  | Remove an uploaded document from memory                            || GET     | `/api/snowflake`      | Fetch Snowflake dashboard KPI + regional demo/live analytics data |
All endpoints hit the Groq inference endpoint with the OpenAI-compatible chat-completions
shape. The single adapter lives in `server/services/groqModels.js`.

### Uploading logs / PDFs / photos and chatting about them

1. In the **Code & Spec Q&A** tab, click the 📎 button to upload a daily site log, spec PDF, or
   any `.txt` / `.log` / `.md` / `.csv` / `.json` file. The server extracts its text
   (`server/routes/documents.js`, using `pdf-parse` for PDFs) and stores it in memory.
2. Every question you ask afterward includes that document's text as context, alongside the
   regulatory RAG excerpts — the model is instructed to prioritize your uploaded data for
   questions about your project, and cite it by filename.
3. Site **photos** go through the separate **Hazard Checker** tab (`/api/hazard`), which uses
   the Groq vision model directly on the image rather than extracted text.

> Uploaded documents are held in an in-memory `Map` on the server — fine for a single-process
> prototype, but they reset on server restart and (see Vercel note below) don't persist across
> serverless invocations. Swap the `store` in `documents.js` for Redis / a database / S3 for
> production use.

### Snowflake + CocoCLI analytics

The new **Snowflake Analytics** page gives the project a warehouse-ready analytical layer for:

- site health and progress tracking
- cost variance and budget monitoring
- regional trade performance
- project-level risk and KPI summaries

The backend service in `server/services/snowflake.js` checks for Snowflake credentials. If the environment is configured, it opens a live Snowflake connection and returns a warehouse-backed dashboard payload. If not, it automatically falls back to a dynamic demo dataset so the UI still shows realistic project metrics without breaking the frontend experience.

This pattern fits a CocoCLI-style workflow well: one command path can validate credentials, run the query, and return a compact payload for the dashboard. It keeps data operations clear, repeatable, and easy to expose in a lightweight web UI.

### Monsoon-aware scheduling

The **Delay Mapper** tab has a region picker (16 Sri Lankan districts/cities). On each analysis:

1. `server/data/monsoonCalendar.js` resolves the region's climate zone (Wet / Dry / Intermediate)
   and the currently-active monsoon window — Southwest Monsoon / "Yala" (~May–Sept, heaviest in
   the wet zone), Northeast Monsoon / "Maha" (~Dec–Feb, heaviest in the dry zone), and the two
   inter-monsoon thunderstorm windows (Mar–Apr, Oct–Nov — the latter is historically Sri Lanka's
   highest flash-flood/landslide risk period). This is deterministic, computed from the date —
   not model-guessed.
2. `server/services/weather.js` fetches a live 7-day rain forecast for that region from
   [Open-Meteo](https://open-meteo.com) (free, no API key required). If the network call fails
   (offline, blocked egress, etc.) the route falls back to the seasonal baseline only and says so.
3. Both are handed to the model as **factual context** (not something it has to know or guess),
   with instructions to flag weather-sensitive trades (excavation, concrete pours, roofing,
   exterior painting, scaffolding, road works, crane lifts) and produce concrete adjustments —
   e.g. front-loading exterior work into dry windows and shifting interior/finishing trades into
   forecasted wet days.
4. The response includes a `weatherContext` object (the server-computed facts: season, zone, live
   forecast, wet-day count) alongside the model's `analysis.weather_impact` (its narrative
   interpretation: risk level, per-trade sensitivity, schedule adjustments) — the UI renders both
   in a dedicated "🌧️ Monsoon & weather risk" panel.



This repo ships a `vercel.json` that builds the React client as a static site and the Express
API as a Vercel serverless function (`api/index.js` → `server/app.js`).

1. Push this repo to GitHub/GitLab/Bitbucket and import it in the Vercel dashboard, **or** run
   `vercel` from the project root with the Vercel CLI.
2. In the Vercel project's **Settings → Environment Variables**, add:
   - `GROQ_API_KEY`
   - (optional) `GROQ_MODEL`, `GROQ_VISION_MODEL`, `GROQ_BASE_URL`, `GROQ_ENDPOINT` if you want to override the defaults
3. Deploy. Vercel will:
   - Run `npm run build` inside `client/` (via `@vercel/static-build`) and serve the output at `/`
   - Deploy `api/index.js` as a serverless function and route `/api/*` to it

**Serverless limitations to know about:**
- File uploads (`/api/hazard`, `/api/documents`) use in-memory buffers, not disk — this is
  required on Vercel (the filesystem is read-only except `/tmp`), but it also means uploaded
  documents are **not shared across separate serverless invocations** and won't survive a cold
  start. For a real deployment, back `documents.js`'s store with a database or object storage
  (S3, Vercel Blob, etc.).
- Cold starts on the serverless function add latency to the first request after inactivity.

## Notes

- The RAG corpus in `server/data/buildingCodes.js` is intentionally small for a prototype — drop
  in your real PDF/HTML extracts (e.g. UDA / CIDA / SLS documents for a Sri Lanka edition) and
  swap `retrieveRelevantCodes()` for a vector search (FAISS, pgvector, Pinecone, …) when you're
  ready to scale.
- Hazard detection relies on whatever the photo makes visible. The model only flags what it sees;
  the system prompt explicitly forbids invented violations.
- For production, add rate limiting, request logging, persistent document storage, and an auth
  layer in front of the API.
