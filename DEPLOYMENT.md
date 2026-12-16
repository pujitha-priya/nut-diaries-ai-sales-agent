# Deployment checklist

- [ ] Replace demo admin credentials and `JWT_SECRET`.
- [ ] Use managed Postgres for production/multiple instances; back up data.
- [ ] Configure frontend origin allowlist in CORS.
- [ ] Store LLM key as a server secret; set spend limits and provider timeout.
- [ ] Add persistent queue and worker for scheduled jobs.
- [ ] Integrate an authorised communication provider only after consent capture, opt-out webhook, templates and throttling are implemented.
- [ ] Integrate payment provider in sandbox mode before real checkout.
- [ ] Add monitoring, structured logs, error tracking and database migrations.
- [ ] Run `npm test` and `npm run build` in CI.
- [ ] Run the evaluation matrix and attach measured results to the submission.


## Python intelligence service
Deploy `ai-service/` as a separate Python web service with the start command `uvicorn app.main:app --host 0.0.0.0 --port $PORT` and install `ai-service/requirements.txt`. Set `AI_SERVICE_URL` on the Node API to the deployed Python service URL and `AI_SERVICE_TIMEOUT_MS=2500`. The Node API has a local fallback if the Python service is unavailable. Keep the Python service private to the backend network where the hosting platform supports private service URLs.
