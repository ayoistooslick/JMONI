# JMONI — local Nigerian wallet app (Android)

Kotlin + Jetpack Compose (Material 3) + SQLite. No login and no cloud wallet sync.
Every installation starts with a local balance of **₦1,000,000,000.00** and a unique wallet ID.
The JMONI relay holds provider credentials for SMS alerts and live account name verification.

## Deliverables (v1.2.0)

- `dist/JMONI-1.2.0.apk` — signed release APK (R8 minified), package `ng.jmoni.app`, version 1.2.0 (versionCode 3)
- SHA-256: `0b28d9a1082d41ca4c9ccf080001cd9f06f740ec23404f70059986ebce0c71a7` (2,368,284 bytes)
- Android 10+ (minSdk 29, targetSdk 35), permissions: `INTERNET` plus the AndroidX internal permission
- Relay: `https://jmoni-sms-relay-oozp2h.freebuff.site` (Cloudflare Worker + D1; relay entrypoint in `relay/`, full source in the source archive)
- Preview gallery: `https://jmoni-preview-gallery-zssqba.freebuff.site`
- Screenshots: `dist/previews/*.png` (9 real UI captures) and `dist/JMONI-Preview-Gallery.zip`
- GitHub release: `https://github.com/ayoistooslick/JMONI/releases/tag/v1.2.0`
- Full source archive: `https://jmoni-preview-gallery-zssqba.freebuff.site/JMONI-1.2.0-source.zip`
- Build and test report: `https://jmoni-preview-gallery-zssqba.freebuff.site/BUILD-REPORT.md`

## What changed in 1.2.0

- **OPay benchmark UI**: green `#02B776` with deep purple `#210F60` brand accents, near-white canvas,
  tabular numerals, bank brand colours, rounded white cards, balance header, quick-action card,
  purple transfer banner, bottom navigation, keypad transfer flow and a receipt with transaction details.
- **Production in-app copy**: removed simulation, demo and mock labels from all in-app screens,
  receipts, receipt images and the SMS confirmation dialog. External SMS alerts still identify the
  simulated nature of the alert, as required by the product spec.
- **Live name-on-file verification**: after 10 account digits, the app asks the relay to verify the
  account name with the recipient's bank. The resolved name is shown on the account, confirmation and
  review screens before the transfer can continue. "Continue" stays disabled while verification is
  loading, not found or unavailable. A retry action is shown when verification is temporarily unavailable.
- **Server-side provider secrets**: the app never receives or stores Paystack, Flutterwave, TextBee or
  other provider credentials. Only the JMONI relay holds them.

## Live account name verification

The app calls `POST /api/v1/accounts/resolve` on the relay with signed fields
`{bankCode, accountNumber}`. The relay validates the fields, applies rate limits, then calls:

- **Paystack** by default: `GET https://api.paystack.co/bank/resolve?account_number=...&bank_code=...`
  with `Authorization: Bearer <PAYSTACK_SECRET_KEY>`.
- **Flutterwave** as fallback: `POST https://api.flutterwave.com/v3/accounts/resolve` with
  `Authorization: Bearer <FLUTTERWAVE_SECRET_KEY>`.

The relay normalizes the returned name and sends only the name back to the app. Provider errors are
reported with fixed messages and never include a key or raw provider body.

To activate live verification, add **one** of these secrets in Sites → JMONI SMS Relay → Settings →
Secrets for both preview and production:

- `PAYSTACK_SECRET_KEY` — Paystack secret key (test or live), or
- `FLUTTERWAVE_SECRET_KEY` — Flutterwave secret key.

Optional: `ACCOUNT_VERIFY_PROVIDER=paystack|flutterwave` to choose the provider when both keys exist.
No app rebuild is needed after adding the secret. Without a provider key the relay returns
`503 not_configured`, and the app shows "Account name verification is not available right now" with a
retry button. The transfer cannot continue until a real account name resolves.

**Status:** the relay endpoint is implemented, unit-tested against fake Paystack and Flutterwave
providers, and deployed. No Paystack or Flutterwave key was available in this environment, so the
live provider call was not run. Add a key to activate it.

## SMS relay (`relay/`)

The Android app sends no TextBee credential. It calls the relay, which stores the owner's TextBee
API key and device ID as server-side secrets.

- `POST /api/v1/sms/send` — body: `transactionRef`, `recipientName`, `amountKobo`, `recipient`,
  `idempotencyKey`. The relay builds the fixed SMS template on the server.
- `GET /api/v1/sms/status/{idempotencyKey}` — stored status plus carrier status from TextBee.
- `POST /api/v1/accounts/resolve` — body: `bankCode`, `accountNumber`; returns the verified account name.
- `GET /health` — reports SMS and account-verification configuration without any secret values.

Protection:
- Request signature: `X-JMONI-Timestamp`, single-use `X-JMONI-Nonce`, and
  `X-JMONI-Signature = hex(HMAC-SHA256(appKey, "<timestamp>.<nonce>.<sha256hex(body)>"))`.
  Old timestamps and reused nonces are rejected. The app key is an app-embedded request key, not a
  provider credential. Abuse control also uses the fixed SMS template, strict validation and rate limits.
- Field validation: exact field set, 10–15 digit SMS recipient, 10-digit account number, 2–6 digit bank code.
- Rate limits in D1: SMS 20 per caller address per minute, 5 per recipient, 300 global; account
  verification 60 per caller address per minute, 10 per account, 600 global.
- Idempotency in D1: an accepted or in-flight SMS key never sends again; a failed request can be retried.
- D1 tables are created automatically on first use.

Server secrets (Sites → JMONI SMS Relay → Settings → Secrets, for preview and production):
- `TEXTBEE_API_KEY` — TextBee API key (owner only)
- `TEXTBEE_DEVICE_ID` — TextBee device `_id` of the owner's sending phone
- `PAYSTACK_SECRET_KEY` **or** `FLUTTERWAVE_SECRET_KEY` — live account name verification
- `JMONI_APP_SECRET` — request-signing key shared with the app
- Optional: `TEXTBEE_BASE_URL`, `PAYSTACK_BASE_URL`, `FLUTTERWAVE_BASE_URL`, `ACCOUNT_VERIFY_PROVIDER`

SMS template (external alert, unchanged):
```
JMONI SIMULATION ALERT

Recipient: [RECIPIENT]
Amount: ₦[AMOUNT]

This is a simulated transaction.
No real funds were transferred.
```

Alert-number behaviour: the alert number defaults to the entered account number, the recipient can edit
it, and the user confirms before any SMS is sent. A failed SMS never reverses a transfer.

## Local bank list

`Banks.kt` contains 46 Nigerian banks and financial institutions with NUBAN codes. The selected bank
code and account number are sent to the relay for live name verification.

## Build

Secrets and signing material are never committed. Create these gitignored files:

`keystore.properties`
```
storeFile=jmoni-release.jks
storePassword=...
keyAlias=jmoni
keyPassword=...
```

`local.properties` (or environment variables with the same names)
```
sdk.dir=/path/to/android-sdk
# Optional overrides for the JMONI relay client:
# SMS_RELAY_URL=https://jmoni-sms-relay-oozp2h.freebuff.site
# SMS_RELAY_APP_SECRET=...   # app request-signing key; NOT a provider credential
```

```bash
./gradlew :app:assembleRelease -x lintVitalRelease
./gradlew :app:testDebugUnitTest
node --test relay/relay.test.mjs
```

## Tests

- `DomainTest.kt` — money parsing, bank directory, account rules, SMS template (8 tests)
- `WalletRepositoryTest.kt` — wallet, PIN hashing and lockout, atomic transfers, idempotency,
  beneficiaries, SMS state machine, receipt text/image (17 tests)
- `TransferFlowUiTest.kt` — full UI flow with verified account names, not-found and unavailable
  states, retry, receipt without placeholder labels, SMS confirm dialog, second transfer with PIN
  verification, history, profile (1 test)
- `SmsRelayClientTest.kt` — relay signing, SMS send/status paths and account-resolution
  resolved/not-found/invalid/unavailable/network paths (13 tests)
- `PreviewScreenshotTest.kt` — real Compose UI screenshot capture (1 test)
- `relay/relay.test.mjs` — auth, replay, validation, SMS template, idempotency, rate limits, provider
  failure, status refresh, Paystack and Flutterwave verification, secret redaction (23 tests)
