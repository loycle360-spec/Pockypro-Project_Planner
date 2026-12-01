# Pocket Project

Offline-first project planning for Android by ORIGENTEK (PTY) Ltd. **Plan. Organise. Deliver.**

## Foundation included

- Expo Router, TypeScript strict mode, Zustand and NativeWind configuration
- SQLite migration and parameterised project repository
- Onboarding, adaptive light/dark interface, dashboard, project list/creation/detail and About screen
- Android package `com.origentek.pocketproject`, version `1.0.0` / version code `1`, and API 36 build settings
- Offline Schedules workspace with Microsoft Project XML import, local SQLite storage, Gantt rendering, task progress/name editing and XML sharing

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:c83fe836f092be9ee4d19bb1fdc814d776b35fc4a2fea34e7548268384d5b544 -->

## Run on Android

From the repository root, install the lockfile and start Metro in Expo Go mode:

```sh
npm ci
npx expo start --go
```

Scan the QR code from an Android device with an Expo Go version that supports SDK 58. Use `npx expo start --go --tunnel` if the phone cannot reach the development machine on the local network. If a compatible Expo Go client is unavailable, install an internal EAS APK.

## Build with Expo Application Services (EAS)

The checked-in configuration points to `origentechappdev/pocket-project-p1`. Sign in to Expo with an account that has access to that project and verify the link before uploading. If you are moving the app to a different Expo account, link it to the intended EAS project first and keep `com.origentek.pocketproject` if this build must update an existing Android installation.

```sh
npx eas-cli@latest login
npx eas-cli@latest project:info
npx eas-cli@latest build --platform android --profile preview     # Installable APK for QA
npx eas-cli@latest build --platform android --profile production  # AAB for Google Play
```

EAS Build creates the artifact; distributing it or submitting it to Google Play is a separate step. Use the same Android signing key for updates to existing installations. Record the APK checksum and release notes when distributing directly.

## Validate locally

```sh
npm run typecheck
npm run lint
npm test -- --ci
npx expo-doctor
```

Expo web (`npx expo start --web`) is useful for a limited preview. Use Android to verify task and sprint transactions, document import, file sharing, and device storage.



<!-- /coderabbit-ai-generated:v1 -->## Privacy

There is no account, backend, analytics, advertising or network sync. Data is stored in the device-local SQLite database unless a future user-initiated export is used.

Microsoft Project XML plans can be imported and shared from the Schedules tab. Binary `.mpp` parsing requires a native parser integration and is not enabled in the current Expo build; export `.mpp` plans as Project XML before importing.

## Disclaimer

Pocket Project is independently developed by ORIGENTEK (PTY) Ltd and is not affiliated with, endorsed by, sponsored by, or certified by PMI or PeopleCert.
