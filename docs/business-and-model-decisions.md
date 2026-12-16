# Business understanding and model decisions

## Chosen business
Nut Diaries is treated as a small direct-to-consumer ecommerce brand selling nuts, seeds, dry fruits and trail mixes. Product names, prices, stock and customer records in this repository are synthetic assignment data, not verified live commercial listings.

## Customer segments and needs
- Everyday snack shoppers: want convenient packs, taste and clear prices.
- Breakfast/smoothie shoppers: want seeds and easy usage ideas.
- Home cooks and bakers: want ingredient and pack-size details.
- Gift shoppers: may need bundle advice and human help.

## Example sales journey
Landing page → product discovery → need/budget qualification → catalogue-backed recommendation → objection handling → demo checkout → consent-based follow-up → reporting.

## Pain points and objections
- Unclear product/pack price; addressed by database lookup.
- Choice overload; addressed by asking one contextual question and recommending matching catalogue items.
- Competitor comparison; agent requests verifiable product details rather than making claims.
- Discount requests; agent cannot invent or authorise discounts.
- Uncertainty, complaints, allergy/medical questions or explicit human request; route to a person rather than provide unsupported advice.
- Re-engagement fatigue; explicit consent and opt-out state govern follow-ups.

## Conversion definition
A conversion is a successful creation of a demo order row. This is not a real paid transaction.

## Model selection
| Capability | Selected approach | Why | Trade-off |
|---|---|---|---|
| Conversation | Optional OpenAI-compatible chat completion | Natural multi-turn language and context | API cost, latency, network dependency; fallback available |
| Intent | Lightweight deterministic classifier | Fast, transparent, testable | Less flexible than a trained classifier |
| Retrieval | Keyword retrieval over SQLite catalogue | No vector infrastructure; exact catalogue facts | Weaker semantic recall than embeddings |
| Lead score | Explainable heuristic | Easy to inspect in a 5-day build | Not a calibrated conversion probability |
| Speech | Not implemented | Web chat is the selected channel for a 5-day scope | Voice can be a later extension |

## AI business value hypotheses
- Reduce repetitive product and pricing questions handled by staff.
- Improve response coverage outside staffed hours.
- Capture structured lead needs and objections.
- Identify products and funnel steps with demand/friction.

Measure these with a controlled pilot before claiming business impact. This demo contains no real customer baseline.
