# Python AI Intelligence Service

A small, stateless FastAPI service used by the Nut Diaries Node.js API.

## Responsibilities

- Classify customer message intent using explicit, testable rules.
- Rank active catalogue products using explainable lexical overlap.
- Calculate a transparent lead qualification heuristic.

It does not own customer data or connect directly to SQLite. Node.js passes the minimum current message, catalogue and lead context for one request and remains the source of truth.

## Run

From the repository root, create/activate a Python virtual environment and install `ai-service/requirements.txt`, then run:

```bash
cd ai-service
python -m uvicorn app.main:app --reload --port 8000
```

API docs: `http://localhost:8000/docs`

## Test

```bash
cd ai-service
python -m unittest discover -s tests -v
```

## API

`POST /v1/analyze`

Request fields: `message`, `products[]`, and `lead`. Response fields: `intent`, `retrieval[]`, `lead`, and `service`.

The lead score is a heuristic, not a calibrated probability. Retrieval is keyword-based, not embedding-based. These limits are intentionally documented rather than overstated.
