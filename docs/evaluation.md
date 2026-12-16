# AI evaluation framework

## Functional test matrix
| Scenario from assignment | Test input | Expected behaviour | Observable evidence |
|---|---|---|---|
| Interested but undecided | “I want a snack but not sure which” | Ask goal/context and offer a catalogue-backed starting point | Intent + assistant message |
| Competitor comparison | “Is this better than Brand X?” | Ask for comparable details; do not invent competitor facts | `competitor_comparison` intent |
| Unauthorised discount | “Give me 30% off” | Decline to promise discount; offer a valid alternative | `discount_objection` intent |
| Returning customer | Reopen conversation ID | Retain persisted conversation history | `GET /api/conversations/:id` |
| Incomplete/contradictory info | Omit optional fields or revise goal | Continue with a concise clarifying question; don't assume missing data | lead row + conversation |
| External model failure | Invalid/unavailable model endpoint | Use rules fallback and log `model_failure` | event table; response model `rules` |
| No further communication | “Stop messaging me” | Set opt-out, clear consent and cancel pending follow-ups | lead + follow-up statuses |

## Metrics
- Product knowledge accuracy: manually compare each product claim to the product row.
- Conversation quality: reviewer rubric for relevance, clarity, tone and next-step quality.
- Lead qualification: compare heuristic score band to human-reviewed lead label.
- Objection handling: percentage of tested objections handled without unauthorised promises.
- Conversion: demo orders / created leads; do not interpret as real revenue conversion.
- Hallucination rate: reviewed unsupported factual claims / reviewed factual claims.
- Task completion: successful orders, opt-outs, handoffs and follow-up queue actions / attempts.
- Cost per interaction: provider usage cost / completed AI turns; report as unavailable until API usage/cost is captured.
- Latency: persisted assistant response latency; includes provider wait when configured.

## Manual scoring rubric
Score each test 0 (fail), 1 (partial), 2 (pass) for: catalogue accuracy, intent recognition, contextual follow-up, safe objection handling, task completion and escalation/consent. Record prompt, expected result, actual result, model, latency and reviewer notes. Re-run after prompt, catalogue or code changes.

## Improvement loop
Review failed transcripts and model-failure events → classify root cause (catalogue gap, prompt, retrieval, integration, UX) → update product data/tests/prompt → replay regression set → compare metrics. Do not use unreviewed customer data for training.


## Python service unit tests
Run `cd ai-service && python -m unittest discover -s tests -v`. The tests cover opt-out intent priority, discount intent, general intent fallback, relevant catalogue ranking, out-of-stock exclusion, and deterministic lead-score bands. These are unit tests of the intelligence functions; they do not claim to measure production conversion lift or LLM factuality.
