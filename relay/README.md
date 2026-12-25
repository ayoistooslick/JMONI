# JMONI SMS relay

Cloudflare Worker + D1. The owner TextBee credentials live in server-side secrets only.

Routes: `GET /health`, `POST /api/v1/sms/send`, `GET /api/v1/sms/status/{idempotencyKey}`.

Request signing: `X-JMONI-Timestamp`, single-use `X-JMONI-Nonce`, and
`X-JMONI-Signature = hex(HMAC-SHA256(appKey, "<timestamp>.<nonce>.<sha256hex(body)>"))`.

Controls: fixed server-built SMS template, strict field validation, D1 rate limits
(20 per caller per minute, 5 per recipient per minute, 300 global per minute), D1 idempotency
(accepted or in-flight keys never send again; failed keys can be retried), and replay protection
through single-use nonces.

Secrets: `TEXTBEE_API_KEY`, `TEXTBEE_DEVICE_ID`, `JMONI_APP_SECRET`, optional `TEXTBEE_BASE_URL`.

Files: `relay.js` (handler), `worker.js` (entrypoint), `relay.test.mjs` (15 node tests),
`deploy.json` (Sites manifest). The full source archive is linked from the root README.
