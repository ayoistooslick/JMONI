# JMONI — local-only Nigerian banking simulator (Android)

Kotlin + Jetpack Compose (Material 3) + SQLite. No backend, no login, no cloud sync.
Every installation starts with a simulated balance of **₦1,000,000,000.00** and a unique wallet ID.

## Download JMONI 1.0.0

- Release page: https://github.com/ayoistooslick/JMONI/releases/tag/v1.0.0
- APK (2,368,284 bytes): https://jmoni-preview-gallery-zssqba.freebuff.site/JMONI-1.0.0.apk
- Preview gallery: https://jmoni-preview-gallery-zssqba.freebuff.site/
- Preview gallery ZIP: https://jmoni-preview-gallery-zssqba.freebuff.site/JMONI-Preview-Gallery.zip
- APK SHA-256: `c92efb1ce1a4142b6d93b0453acf03df032d8a762ad766059f8a6f69473046`
- Package `ng.jmoni.app`, version 1.0.0, Android 10+ (minSdk 29, targetSdk 35)

The preview images were rendered from the real Compose UI at 1233 × 2673 px using Robolectric.

## Build

Secrets and signing material are never committed. Create these two gitignored files:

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
TEXTBEE_API_KEY=...      # optional
TEXTBEE_DEVICE_ID=...    # optional, TextBee device _id
TEXTBEE_BASE_URL=https://api.textbee.dev/api/v1
```

```bash
./gradlew :app:assembleRelease -x lintVitalRelease
./gradlew :app:testDebugUnitTest
```

The TextBee key can also be saved at runtime in **Profile > SMS alerts** (private app storage).
The delivered APK was built with no TextBee credentials embedded, so SMS alerts are off until a
key is added.

## TextBee SMS alerts

- `POST {base}/gateway/send-sms` with header `x-api-key`, body `{"recipients":[...],"message":"...","deviceId":"..."}`
  and header `Idempotency-Key` set to the transaction reference.
- The alert is sent only after the local transfer is committed, and only after the user confirms.
- Status is stored per transaction: Not sent, Sending, Accepted by TextBee, Sent, Delivered, Failed, Unknown.
  `GET /gateway/devices/{deviceId}/sms-batch/{smsBatchId}` refreshes the status when a device ID is saved.
- A failed SMS never reverses the transfer. Accepted/sent alerts are never sent again.
- The alert number defaults to the recipient account number and can be edited to a real phone number.
  For real SMS delivery, enter a handset number that can receive texts.

## Local account directory

Recipient names come from `LocalAccountDirectory` (built-in demo entries plus deterministic generated
names for any 10-digit number; numbers starting with `00000` return "not found"). It never contacts a bank.
Add entries with `addAccount()` or implement `AccountDirectory` to extend it.
