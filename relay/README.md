# JMONI relay

Cloudflare Worker + D1 relay for the JMONI Android app. It keeps all provider credentials on the
server and exposes only signed, validated endpoints.

Deployed site: `JMONI SMS Relay` — `https://jmoni-sms-relay-oozp2h.freebuff.site`
Preview: `https://jmoni-sms-relay-oozp2h-preview.freebuff.site`

## Routes

### `GET /health`

Returns configuration state only, never secret values:

```json
{
  "ok": true,
  "service": "jmoni-sms-relay",
  "configured": true,
  "accountVerification": true,
  "accountVerificationProvider": "paystack"
}
```

`configured` is the SMS state (TextBee key and device ID present). `accountVerification` is true when
`PAYSTACK_SECRET_KEY` or `FLUTTERWAVE_SECRET_KEY` is present.

### `POST /api/v1/sms/send`

Body fields (exact set): `transactionRef`, `recipientName`, `amountKobo`, `recipient`, `idempotencyKey`.
The server builds the fixed alert text, so the relay cannot send arbitrary messages. Response statuses:
`accepted` (200), `duplicate` (200), `in_progress` (202), `invalid_request` (400), `unauthorized` (401),
`rate_limited` (429), `not_configured` (503), `failed` (502).

SMS template:
```
JMONI SIMULATION ALERT

Recipient: [RECIPIENT]
Amount: ₦[AMOUNT]

This is a simulated transaction.
No real funds were transferred.
```

### `GET /api/v1/sms/status/{idempotencyKey}`

Returns the stored state and, when available, refreshes the carrier state from TextBee. Statuses:
`accepted`, `in_progress`, `not_found` (404), `unauthorized` (401).

### `POST /api/v1/accounts/resolve`

Body fields (exact set): `bankCode` (2–6 digits), `accountNumber` (10 digits). The relay calls the
configured account verification provider, normalizes the name to uppercase, and returns:

```json
{
  "ok": true,
  "status": "resolved",
  "accountName": "ADEBAYO OLUWASEUN",
  "accountNumber": "0123456789",
  "bankCode": "057",
  "provider": "paystack"
}
```

Other statuses:
- `not_found` (404) — provider reports no matching account name.
- `invalid_request` (400) — malformed field set, bank code or account number.
- `unauthorized` (401) — missing, invalid, stale or replayed signature.
- `rate_limited` (429) — per-caller, per-account or global limit reached.
- `not_configured` (503) — no provider secret is set.
- `provider_error` (502) — provider is unreachable, rejected server credentials or returned no usable name.

Provider selection:
1. `ACCOUNT_VERIFY_PROVIDER=paystack|flutterwave` when that provider's key exists.
2. Otherwise Paystack when `PAYSTACK_SECRET_KEY` exists.
3. Otherwise Flutterwave when `FLUTTERWAVE_SECRET_KEY` exists.
4. Otherwise `not_configured`.

Paystack call: `GET {PAYSTACK_BASE_URL}/bank/resolve?account_number=...&bank_code=...` with
`Authorization: Bearer <PAYSTACK_SECRET_KEY>`.
Flutterwave call: `POST {FLUTTERWAVE_BASE_URL}/v3/accounts/resolve` with body
`{ "account_number": "...", "account_bank": "..." }` and
`Authorization: Bearer <FLUTTERWAVE_SECRET_KEY>`.

## Authentication

Every app request is signed with the JMONI app key:

- `X-JMONI-Timestamp` — Unix seconds. Requests more than 300 seconds from server time are rejected.
- `X-JMONI-Nonce` — random hex string. Stored in D1 and rejected on reuse.
- `X-JMONI-Signature` — hex `HMAC-SHA256(appKey, "<timestamp>.<nonce>.<sha256hex(body)>")`.

The app key is embedded in the APK. It is an app request key, not a TextBee, Paystack or Flutterwave
credential. Real abuse control comes from the fixed SMS template, strict field validation, rate limits
and idempotency.

## Rate limits and storage

D1 tables are created on first use: `sms_requests`, `rate_limits`, `used_nonces`.

- SMS: 20 per caller address per minute, 5 per recipient per minute, 300 global per minute.
- Account verification: 60 per caller address per minute, 10 per account per minute, 600 global per minute.
- SMS idempotency: an accepted or in-flight key never sends again. Failed sends may be retried with the
  same key. One SMS per transaction.
- Account verification responses are not stored in D1.

## Server secrets

Set these in Sites → JMONI SMS Relay → Settings → Secrets for **both preview and production**:

| Secret | Required | Purpose |
| --- | --- | --- |
| `JMONI_APP_SECRET` | Yes | Request-signing key shared with the app |
| `TEXTBEE_API_KEY` | For SMS | Owner's TextBee API key |
| `TEXTBEE_DEVICE_ID` | For SMS | Owner's TextBee sending device ID |
| `PAYSTACK_SECRET_KEY` | For verification | Paystack secret key (test or live) |
| `FLUTTERWAVE_SECRET_KEY` | For verification | Flutterwave secret key (alternative) |
| `ACCOUNT_VERIFY_PROVIDER` | No | `paystack` or `flutterwave` |
| `TEXTBEE_BASE_URL` | No | Defaults to `https://api.textbee.dev/api/v1` |
| `PAYSTACK_BASE_URL` | No | Defaults to `https://api.paystack.co` |
| `FLUTTERWAVE_BASE_URL` | No | Defaults to `https://api.flutterwave.com` |

Secrets are read from `env` only. They are never returned in responses, logged or written to the database.
Provider error bodies are not returned to the app; error messages are fixed strings.

## Tests

```bash
node --test relay/relay.test.mjs
```

The suite has 23 tests: health without secret leakage, signature and nonce replay protection, field
validation, SMS template, provider request, idempotency, missing secrets, provider errors without key
leaks, network failure, retry after failure, SMS rate limit, status refresh, Paystack verification,
Flutterwave fallback, not-found mapping, verification rate limit and name normalization.
