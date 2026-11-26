# Apex React Native Exercise

An Android app built with React Native and TypeScript. It includes a country grid, simulated payments, English and Arabic settings, push notifications, and a one-page PDF country report.

## Quick start

1. Install Node.js 22.13 or newer, JDK 17, and Android Studio. Set up the Android SDK and make sure `adb devices` lists an emulator or a USB-connected phone. See the [SDK checklist](SETUP.md#run-the-app).
2. From a fresh checkout, install dependencies and create your local configuration.

   ```powershell
   npm.cmd ci
   Copy-Item .env.example .env
   ```

   Add your REST Countries key as `REST_COUNTRIES_API_KEY` in `.env`.
3. Run `npm.cmd start` in one terminal. From a second terminal in the same folder, run `npm.cmd run android -- --active-arch-only`.
4. Sign in with `demo@example.com` and any nonblank password. The first login opens a short walkthrough. Open **Settings** in the drawer to change language, pause notifications, or enable biometrics.

## Optional integrations

- **CMS.** Run `adb reverse tcp:3000 tcp:3000` and `npm.cmd run cms`. Use the [local editor](http://127.0.0.1:3000) to update English and Arabic labels. The app uses bundled labels in each language when the CMS is unavailable.
- **Country PDF.** With the CMS running and Chrome or Edge installed, tap **PDF** on Home. Set up SMTP to email the previewed report to the sign-in email. See [PDF setup](SETUP.md#country-report-pdf-and-email).
- **Firebase Cloud Messaging.** Add your Firebase project's `google-services.json` to `android/app/` for package `com.apexexercise`, then rebuild. See [Firebase setup](SETUP.md#configure-firebase) and the [Postman test](SETUP.md#send-an-fcm-test-from-postman).

## Project layout

- `src/screens/` has the app screens, `src/components/` has reusable UI, and `src/navigation/` has the drawer.
- `src/services/` handles countries, CMS content, biometrics, and notifications. `cms/` contains the local editor and server.

Run `npm.cmd run typecheck` to check TypeScript. See [SETUP.md](SETUP.md) for a full walkthrough and Android troubleshooting.
