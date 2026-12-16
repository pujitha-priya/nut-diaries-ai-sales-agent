# Nut Diaries — End-to-End AI Sales Agent

A full-stack FDE assignment implementation for a fictional/synthetic Nut Diaries ecommerce business. It demonstrates lead ingestion, consent-aware AI sales conversations, catalogue-grounded product discovery, demo conversion, follow-up scheduling, management reporting, and agent reliability metrics.

> **Safety and demo boundary:** all customer data is synthetic/demo data. Orders are simulated and do not collect payment. Follow-ups are stored and marked ready for review; this app does not send external messages. Only leads with explicit consent can be scheduled, and opt-outs cancel pending follow-ups.

## Stack
- React 18 + Vite frontend
- Node.js + Express API (business workflows, auth, persistence and orchestration)
- Python + FastAPI intelligence microservice (intent classification, catalogue retrieval and transparent lead scoring)
- SQLite (`better-sqlite3`) persistence
- Optional OpenAI-compatible chat completions API; deterministic catalogue-grounded fallback when no key is configured
- Recharts dashboard, JWT-protected admin APIs, Zod validation

## Run locally
Requires Node.js 20+, npm, Python 3.10+ and pip.

```bash
cp .env.example .env
npm install
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r ai-service/requirements.txt
npm run dev:all
```

- Customer app: http://localhost:5173
- API health: http://localhost:4000/api/health
- Python AI health: http://localhost:8000/health
- Python API docs: http://localhost:8000/docs
- Admin dashboard: select **Analytics overview** → **Open admin dashboard**
- Demo admin: `admin@nutdiaries.demo` / `NutDiaries@123`

To enable the LLM, add `OPENAI_API_KEY` to `.env`. Keep the key server-side; never put it in the Vite client. `OPENAI_BASE_URL` and `OPENAI_MODEL` can be changed for a compatible provider. Without a key, the app remains usable with the rule-based fallback. If the Python service is unavailable, Node.js automatically uses its local intent/retrieval/lead-scoring fallback and logs the service failure.

## Demo flow (suggested live walkthrough)
1. Open the customer sales assistant and create a lead. Leave follow-up consent unchecked for the default privacy-safe demo; optionally check it to demonstrate consent-aware scheduling through the API.
2. Ask: “I need something for everyday snacking.” Then ask about chia seed prices.
3. Ask for an unauthorised discount. The agent must not invent a promotion.
4. Ask to compare a competitor. The agent asks for verifiable competitor details instead of making unsupported claims.
5. Ask to speak to a human. A human-handoff event is logged.
6. Open the catalogue and place a demo order. The lead status changes to converted.
7. In the API, schedule a follow-up only for a lead with consent. Ask the agent to stop messaging; opt-out cancels scheduled follow-ups.
8. Open Analytics overview and generate the daily report.

## API summary
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Health check |
| GET | `/api/products` | Public product catalogue |
| POST | `/api/leads` | Create a synthetic lead and conversation |
| POST | `/api/chat` | Run sales-agent turn |
| GET | `/api/conversations/:id` | Conversation history |
| POST | `/api/orders` | Record a demo order |
| POST | `/api/followups` | Schedule consent-checked follow-up |
| POST | `/api/leads/:id/opt-out` | Opt out and cancel scheduled follow-ups |
| POST | `/api/admin/login` | Admin login |
| GET | `/api/admin/overview` | Dashboard metrics (JWT) |
| GET | `/api/admin/leads` | Lead table (JWT) |
| GET | `/api/admin/activity` | Event stream (JWT) |
| POST | `/api/admin/reports/generate` | Generate management report (JWT) |
| GET | `/api/admin/reports/latest` | Latest report (JWT) |
| GET | `/api/admin/metrics` | Agent metrics (JWT) |

## Python intelligence service
The FastAPI service is in `ai-service/`. It exposes `GET /health` and `POST /v1/analyze`. It receives the current message, active catalogue and lead context; returns intent, ranked product IDs and a transparent lead score. It is stateless and does not access the SQLite database directly. Node.js remains the system of record and falls back locally if the Python service is unavailable. Run its unit tests with `cd ai-service && python -m unittest discover -s tests -v`.

## Architecture
See [`docs/architecture.md`](docs/architecture.md), [`docs/business-and-model-decisions.md`](docs/business-and-model-decisions.md), [`docs/evaluation.md`](docs/evaluation.md), and [`docs/unit-economics.md`](docs/unit-economics.md).

## Testing and build
```bash
npm test
npm run test:python
npm run build
```

## Known limitations / next steps
- LLM evaluation is a lightweight offline protocol; no automated factuality judge is claimed.
- Embedding-based semantic retrieval is represented by a transparent keyword retrieval baseline in the Python intelligence service. Swap it for a vector store + embedding model when product catalogue scale justifies it.
- Follow-ups are queued locally for review; add a provider such as an authorised email/SMS service only after consent, template approval, rate limits, and opt-out webhooks are implemented.
- Checkout is simulated; integrate a payment provider in test mode before any real transactions.
- Admin credentials are demo defaults. Configure strong secrets and a real user store before deployment.
- Daily reports can be generated from the dashboard/API; production scheduling should use a persistent job queue and a managed scheduler.

## Deployment outline
- Deploy `server` to Render/Fly.io/Railway with persistent disk for SQLite (or migrate to managed Postgres for multi-instance production).
- Set environment variables from `.env.example`; use a strong `JWT_SECRET` and private LLM key.
- Deploy `client` to Vercel/Netlify and set Vite proxy replacement / API base URL for production. Configure CORS to the exact frontend origin.
- For reliable production jobs and multiple replicas, replace the in-process follow-up poller with a queue (BullMQ/Redis) and a scheduled worker.
