# JMONI - local Nigerian wallet simulator (Android)

Kotlin + Jetpack Compose (Material 3) + SQLite. No login and no cloud wallet sync.
Every installation starts with a simulated balance of **N1,000,000,000.00** and a unique wallet ID.
The backend exists only for secure SMS alert delivery.

## Deliverables (v1.1.0)

- Signed release APK: https://jmoni-preview-gallery-zssqba.freebuff.site/JMONI-1.1.0.apk
  - 2,368,284 bytes, SHA-256 `cd7e5647fc23a45542794eaa2f731eca39a75c43c32ac4a2ef45c1e984ea4d4f`
  - Package `ng.jmoni.app`, version 1.1.0 (versionCode 2), minSdk 29, targetSdk 35
  - Signed with the same release key as 1.0.0 (cert SHA-256 `b63fc2517ab0134943f85d0b4732564267657352942674128e9e1b6c1052de49`)
- Preview gallery: https://jmoni-preview-gallery-zssqba.freebuff.site
- Gallery ZIP: https://jmoni-preview-gallery-zssqba.freebuff.site/JMONI-Preview-Gallery.zip
- Full source archive: https://jmoni-preview-gallery-zssqba.freebuff.site/JMONI-1.1.0-source.zip
- Build and test report: https://jmoni-preview-gallery-zssqba.freebuff.site/BUILD-REPORT.md
- SMS relay (production): https://jmoni-sms-relay-oozp2h.freebuff.site
- Release page: https://github.com/ayoistooslick/JMONI/releases/tag/v1.1.0

## What changed in 1.1.0

- OPay-inspired frontend with JMONI branding: gradient home header, overlapping quick-action card,
  banner, popular-bank grid, amount keypad screen, confirm screen, PIN screen, receipt, searchable
  history and profile.
- Simulation disclaimers removed from ordinary screens. Receipts and SMS alerts still state that the
  transaction is simulated.
- TextBee credentials removed from the app. Users never enter an API key, device ID or sender.
  Every installation uses the owner centrally configured sender through the JMONI SMS relay.

## SMS relay

The app never holds a TextBee credential. It calls the relay, which stores the owner TextBee API
key and device ID as server-side secrets.

- `POST /api/v1/sms/send` body: `transactionRef`, `recipientName`, `amountKobo`, `recipient`,
  `idempotencyKey`. The relay builds the fixed SMS template on the server.
- `GET /api/v1/sms/status/{idempotencyKey}` returns stored status and refreshes carrier status.
- `GET /health` reports whether provider secrets exist (never the values).

Protection: HMAC request signature with timestamp and single-use nonce, strict field validation,
rate limits in D1 (20 per caller per minute, 5 per recipient per minute, 300 global per minute),
idempotency in D1 (accepted or in-flight keys never send again), and a fixed SMS template.

Server secrets (Sites -> project -> Settings -> Secrets, preview and production):

- `TEXTBEE_API_KEY` - owner TextBee API key
- `TEXTBEE_DEVICE_ID` - owner TextBee device id
- `JMONI_APP_SECRET` - request-signing key shared with the app (set)
- `TEXTBEE_BASE_URL` - optional, defaults to `https://api.textbee.dev/api/v1`

Until `TEXTBEE_API_KEY` and `TEXTBEE_DEVICE_ID` are added, the relay returns HTTP 503
`not_configured` with a clear message. No provider key appears in the APK, app preferences,
network responses or source code.

SMS template:

```
JMONI SIMULATION ALERT

Recipient: [RECIPIENT]
Amount: N[AMOUNT]

This is a simulated transaction.
No real funds were transferred.
```

Alert-number behaviour is unchanged: default to the entered account number, editable by the user,
confirmation required before sending, no duplicates, and a failed SMS never reverses a transfer.

## Build

Secrets and signing material are never committed. Create `keystore.properties` and `local.properties`
(or use environment variables). The Gradle build embeds only the relay URL and the app
request-signing key, never a TextBee credential.

```bash
./gradlew :app:assembleRelease -x lintVitalRelease
./gradlew :app:testDebugUnitTest
node --test relay/relay.test.mjs
```

## Tests

- Android: 36 tests, 0 failures (Domain 9, WalletRepository 17, SmsRelayClient 8, TransferFlowUi 1, PreviewScreenshot 1)
- Relay: 15 tests, 0 failures
