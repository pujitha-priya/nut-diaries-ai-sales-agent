# System architecture

```mermaid
flowchart LR
  C[Customer browser] --> UI[React + Vite]
  UI --> API[Express REST API]
  API --> AUTH[JWT admin guard]
  API --> AGENT[Node.js sales orchestration]
  AGENT --> PY[Python FastAPI intelligence service]
  PY --> INTENT[Intent classification]
  PY --> RET[Catalogue retrieval + lead scoring]
  RET --> AGENT
  AGENT --> DB[(SQLite catalogue + CRM)]
  AGENT --> LLM[Optional chat model]
  LLM --> AGENT
  AGENT --> DB
  API --> ORD[Demo order service]
  ORD --> DB
  API --> FU[Consent-aware follow-up queue]
  FU --> DB
  API --> REP[Reporting + BI]
  REP --> DB
  REP --> UI
```

## Request lifecycle
1. Lead intake validates fields and records source, goal, budget, contact preferences, consent and opt-out state.
2. A conversation is created and tied to the lead.
3. Each chat turn is persisted. Node.js sends the message, active catalogue and lead context to the Python FastAPI service. Intent detection identifies opt-out, handoff, price/discount objection, competitor comparison, purchase, product question, delivery, recommendation or general enquiry.
4. The Python retrieval layer ranks active, in-stock catalogue rows and supplies only those facts to the optional LLM. The model is constrained not to invent price, stock, discount, health claims or delivery promises.
5. If no model key is configured or the provider fails, the deterministic response layer handles the turn and logs model failure events.
6. Python recalculates the lead score from profile completeness, stated goal, budget and consent. The score is a transparent heuristic, not a trained conversion predictor. If Python is unavailable, Node.js uses its local fallback.
7. Demo orders update stock and mark the lead converted. No payment is collected.
8. Follow-ups require explicit consent. Opt-out immediately cancels scheduled follow-ups. Due jobs become `ready_for_review`; no external message is sent.
9. The reporting layer aggregates CRM, event, message and order tables and creates management observations/recommendations.

## Service boundary
- Python service is stateless and has no direct database credentials.
- Node.js remains the source of truth for customer records, conversations, orders and follow-ups.
- The Python service receives only the fields needed for a single analysis request.
- A bounded HTTP timeout and local Node.js fallback prevent Python-service downtime from blocking the customer chat.

## Reliability controls
- Request validation with Zod; bounded message size; helmet security headers.
- Model timeout and fallback; failures recorded as events.
- Product facts are retrieved from database rather than invented by the model.
- Unapproved discounts are never promised.
- Human escalation event for explicit requests.
- Consent gate and opt-out cancellation for follow-ups.
- Demo checkout explicitly states that no payment was collected.
