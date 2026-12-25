# JMONI 1.2.0 — Build and Test Report

Date: 25 December 2026

## Release

- APK: `dist/JMONI-1.2.0.apk` (2,368,284 bytes)
- SHA-256: `0b28d9a1082d41ca4c9ccf080001cd9f06f740ec23404f70059986ebce0c71a7`
- Package: `ng.jmoni.app`
- Version: 1.2.0 (versionCode 3), minSdk 29, targetSdk 35, compileSdk 35
- Signature: APK Signature Scheme v2 verified; signer `CN=JMONI, OU=Mobile, O=JMONI, L=Lagos, C=NG`;
  certificate SHA-256 `b63fc2517ab0134943f85d0b4732564267657352942674128e9e1b6c1052de49`
  (same keystore as 1.0.0 and 1.1.0, so 1.2.0 installs as an update)
- Permissions: `INTERNET` plus the AndroidX internal permission
- Dex scan: no `textbee`, `paystack`, `flutterwave`, `sk_test`, `sk_live`, `tb_` or `FLWSECK` strings
  in the APK. The relay URL, `/api/v1/accounts/resolve` path and app version 1.2.0 are present.

## What changed in 1.2.0

### OPay benchmark UI

The visual language was revised using public OPay references: Uiland OPay screen captures, Brandfetch
logo palette, the OPay official site and the Google Play listing. OPay does not publish official app
design tokens, so the palette and typography are close approximations, not exact values.

- Palette: primary green `#02B776`, bright green `#12D29A`, dark green `#039E68`, deep purple `#210F60`,
  near-white canvas `#FAFAFC`, near-black text `#1F1F1F`.
- Balanced green header with a deep purple transfer banner, rounded white cards, bank brand colours
  in the bank picker, tabular numerals for money, and a four-item bottom navigation bar.
- Transfer flow mirrors OPay's sequence: bank select, account number, live account name, recipient
  confirmation, amount keypad, review, PIN, transaction receipt.
- Receipt uses a success summary, transaction detail rows, reference copy, SMS alert control and
  share/save actions.

### Production in-app copy

Removed simulation, demo and mock wording from all in-app screens, receipt text, receipt images and the
SMS confirmation dialog. The profile no longer shows starting balance or device-only storage rows.
The external SMS alert keeps the simulation disclosure required by the earlier product specification.

### Live account name verification

- The app calls `POST /api/v1/accounts/resolve` on the JMONI relay after 10 account digits.
- The relay calls **Paystack** (`GET /bank/resolve`, `PAYSTACK_SECRET_KEY`) or **Flutterwave**
  (`POST /v3/accounts/resolve`, `FLUTTERWAVE_SECRET_KEY`), selected by `ACCOUNT_VERIFY_PROVIDER` or key presence.
- The resolved name displays on the account, confirmation and review screens. Continue is disabled
  while loading, not found or unavailable. An unavailable state shows a Retry button.
- There is no local name directory, generated name or fallback name. A provider key is required for
  live verification; provider keys never enter the APK, preferences, source or responses.
- Request signing, D1 nonce replay protection, strict fields, idempotency for SMS and rate limits
  (verification: 60 per caller/min, 10 per account/min, 600 global/min) apply on the relay.

## Backend (relay)

- Site: `JMONI SMS Relay` (Freebuff Sites, Cloudflare Worker + D1 `DB`)
- Production URL: `https://jmoni-sms-relay-oozp2h.freebuff.site` — published, deployed 2026-12-25T06:30:12Z
- Preview URL: `https://jmoni-sms-relay-oozp2h-preview.freebuff.site` — published, deployed 2026-12-25T06:28:55Z
- Secrets set: `JMONI_APP_SECRET` (app request-signing key)
- Secrets still needed:
  - `PAYSTACK_SECRET_KEY` **or** `FLUTTERWAVE_SECRET_KEY` (live account name verification)
  - `TEXTBEE_API_KEY` and `TEXTBEE_DEVICE_ID` (owner's TextBee SMS device)

Deployed checks (production and preview, after the 1.2.0 deploy):

- `GET /health` -> 200
  `{"ok":true,"service":"jmoni-sms-relay","configured":false,"accountVerification":false,"accountVerificationProvider":null}`
- `POST /api/v1/accounts/resolve` without signature -> 401 `unauthorized`
- Signed request with `accountNumber: "123"` -> 400 `invalid_request`
- Signed valid account lookup -> 503 `not_configured` (no provider secret yet)
- Signed valid SMS send -> 503 `not_configured` (no TextBee secret yet)
- No provider key or app signing key appears in any response.

## Tests

All checks passed after the final code change.

- Android unit and UI tests: **40 tests, 0 failures**
  - `DomainTest`: 8 (money, bank directory, account rules, SMS template)
  - `WalletRepositoryTest`: 17 (wallet, PIN hashing/lockout, atomic transfers, idempotency,
    beneficiaries, SMS state, receipt text/image with no simulation wording)
  - `SmsRelayClientTest`: 13 (SMS signing and response paths; account resolution resolved,
    not-found, invalid, unavailable, rate-limited, network failure and verifier mapping)
  - `TransferFlowUiTest`: 1 (home, balance hide/show, unavailable shortcut, bank search, live
    verification not-found / unavailable / retry / resolved states, insufficient balance, amount
    entry, PIN setup, receipt without placeholder labels, SMS confirm dialog, second transfer with
    PIN verification, history, profile without credential or starting-balance rows)
  - `PreviewScreenshotTest`: 1 (writes 9 real UI PNGs)
- Relay tests (`node --test relay/relay.test.mjs`): **23 passed, 0 failed**
  (health, auth, stale timestamp, nonce replay, field validation, SMS template, provider request,
  idempotency, missing secrets, provider error without key leak, network error, retry after failure,
  SMS rate limit, status refresh, helper formatting, account health, Paystack resolve, account
  validation, missing account provider, provider not-found mapping, provider error without key leak,
  Flutterwave fallback, account rate limit)

## Screenshots

9 real UI captures at 1233 x 2673 px (411 x 891 dp, xxhdpi), generated by rendering the running
Compose UI with Robolectric native graphics:

- `01-home.png`
- `02-bank-selection.png`
- `03-account-verified.png`
- `04-amount.png`
- `05-confirmation.png`
- `06-pin.png`
- `07-receipt.png`
- `08-history.png`
- `09-profile.png`

Gallery ZIP: `dist/JMONI-Preview-Gallery.zip` (1,340,350 bytes)
SHA-256: `29ca08e9d0e9bfd3df3be240ab7851069f4ab366ae59fb32e4837fda6e028d07`

Source archive: `dist/JMONI-1.2.0-source.zip` (147,450 bytes, 50 files)
SHA-256: `f69a9761d8610d3f3332632db60a9ab5ab4ca5ae23f4d4dba80a5243070f6bb9`
The archive contains no keystore, signing properties, local SDK path or provider secret.

## Verification limits

- No physical Android device or emulator was available. UI tests and screenshots ran on the JVM
  with Robolectric; keyboard and responsive layout behaviour on a real handset were not checked.
- Live account name verification was **not** run against Paystack or Flutterwave because no provider
  secret exists in this environment. The relay is deployed and verified up to the provider boundary;
  Paystack and Flutterwave calls were tested with fake providers in the relay tests. Add
  `PAYSTACK_SECRET_KEY` or `FLUTTERWAVE_SECRET_KEY` in Sites → JMONI SMS Relay → Settings → Secrets to
  activate live verification. No app rebuild is needed.
- Real TextBee delivery was not verified because `TEXTBEE_API_KEY` and `TEXTBEE_DEVICE_ID` are not set.
- The app-embedded request-signing key is extractable from any APK. It is not a provider credential.
  Abuse protection relies on the fixed SMS template, strict validation, rate limits, nonces and idempotency.
- The external SMS alert still states that it is simulated. All in-app copy uses production language.
- OPay colour and typography values are approximations from public captures, not official design tokens.
