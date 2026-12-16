# FDSE role alignment — project evidence

This project is designed to demonstrate a practical engineering workflow, not just a chatbot UI.

| FDSE capability | Evidence in this repository | How to demonstrate it |
|---|---|---|
| Understand a business workflow | Nut Diaries sales journey, objections, lead stages and conversion events | Explain the customer journey and why each workflow exists |
| Build end-to-end software | React client, Express API, Python FastAPI service, SQLite persistence | Run the app and walk through a customer conversation |
| Python fundamentals | Typed Pydantic request models, functions, regex-based intent rules, deterministic ranking, unit tests | Explain `detect_intent`, `retrieve_products` and `score_lead` |
| API integration | Node-to-Python HTTP request with timeout and JSON contract | Show `/docs`, `/health` and `/v1/analyze` |
| Reliability and debugging | Timeout, service-failure event, Node fallback, model fallback | Stop the Python service and explain expected fallback behavior; verify in a local run before claiming a demo result |
| Data and backend engineering | SQLite schema, REST endpoints, Zod validation, JWT-protected admin endpoints | Explain data ownership and request lifecycle |
| AI product thinking | Catalogue-grounded LLM prompt, deterministic retrieval baseline, human escalation | Explain why the model is not trusted as the source of prices or stock |
| Measurement | Admin metrics, daily report, latency and failure events, evaluation rubric | Discuss which metrics are measured and which require manual review |
| Responsible deployment | Synthetic demo data, no real payments, consent-gated follow-ups and opt-out handling | Explain boundaries and production requirements |

## 60-second project explanation

I built Nut Diaries, an end-to-end AI sales assistant for a fictional ecommerce business. The business problem is that customers need help choosing products, comparing options and getting answers, while the sales team needs structured leads and visibility into objections and conversions.

The application has a React frontend and a Node.js/Express backend. I separated the intelligence functions into a Python FastAPI service that classifies intent, ranks catalogue products and calculates an explainable lead qualification score. Node.js owns persistence and business workflows, and it calls Python over HTTP with a timeout. If the Python service is unavailable, Node.js uses its local fallback. Product prices and stock come from the catalogue, not from model memory. SQLite stores leads, conversations, orders and events, while the admin dashboard summarizes the funnel and system performance.

I chose this design to keep business state separate from stateless AI analysis, make the service boundary testable, and ensure that an external model or microservice failure does not automatically stop the customer workflow.

## Be precise about current limitations

- Product retrieval is explainable keyword overlap, not vector/embedding retrieval.
- Lead qualification is a heuristic, not a trained conversion probability.
- LLM factuality is not automatically proven; it needs a reviewed evaluation set.
- Checkout is simulated; no real payment is processed.
- Follow-ups are queued for review; no outbound messages are sent.
- SQLite is appropriate for a local demo/single instance; production multi-instance deployment should use managed PostgreSQL and a durable queue.
