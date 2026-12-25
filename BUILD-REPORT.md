# JMONI 1.1.0 — Build and Test Report

Date: 25 December 2026

## Release

- APK: `dist/JMONI-1.1.0.apk` (2,368,284 bytes)
- SHA-256: `cd7e5647fc23a45542794eaa2f731eca39a75c43c32ac4a2ef45c1e984ea4d4f`
- Package: `ng.jmoni.app`, version 1.1.0 (versionCode 2), minSdk 29, targetSdk 35
- Signature: APK Signature Scheme v2 verified; signer `CN=JMONI, OU=Mobile, O=JMONI, L=Lagos, C=NG`; certificate SHA-256 `b63fc2517ab0134943f85d0b4732564267657352942674128e9e1b6c1052de49` (same keystore as 1.0.0)
- Dex scan: no `textbee` string and no provider key in the APK

## Backend (SMS relay)

- Production URL: `https://jmoni-sms-relay-oozp2h.freebuff.site` (published)
- Preview URL: `https://jmoni-sms-relay-oozp2h-preview.freebuff.site`
- D1 database `DB` created in both environments
- Secret set: `JMONI_APP_SECRET` (app request-signing key)
- Secrets still needed: `TEXTBEE_API_KEY`, `TEXTBEE_DEVICE_ID` (owner TextBee account). Until they are added, a valid signed request returns HTTP 503 `not_configured` and no SMS is sent.

Deployed checks (production and preview):
- `GET /health` -> 200 `{"ok":true,"service":"jmoni-sms-relay","configured":false}`
- Unsigned `POST /api/v1/sms/send` -> 401
- Signed request with invalid recipient -> 400 `invalid_request`
- Signed valid request -> 503 `not_configured`
- Signed status request for unknown key -> 404 `not_found`
- No API key or secret in any response

## Tests

Android unit and UI tests: 36 tests, 0 failures.
- `DomainTest`: 9
- `WalletRepositoryTest`: 17
- `SmsRelayClientTest`: 8
- `TransferFlowUiTest`: 1
- `PreviewScreenshotTest`: 1

Relay tests (`node --test relay/relay.test.mjs`): 15 passed, 0 failed.

## Screenshots

8 real UI captures at 1233 x 2673 px (411 x 891 dp, xxhdpi): `01-home.png`, `02-bank-selection.png`, `03-transfer.png`, `04-confirmation.png`, `04-pin.png`, `05-receipt.png`, `06-history.png`, `07-profile.png`.

## Verification limits

- No physical Android device or emulator was available. UI tests and screenshots ran on the JVM with Robolectric.
- Real TextBee delivery was not verified because the owner TextBee secrets are not available in this environment.
- The app-embedded request-signing key is extractable from any APK. It is not a TextBee credential. Abuse protection relies on the fixed SMS template, strict field validation, rate limits and idempotency.
