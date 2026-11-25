# Apex React Native Exercise

An Android app built with React Native and TypeScript. It includes a demo login, a country grid with flags, simulated payment flows, and a drawer with dark mode, biometric login, and a Firebase notification count.

## Quick start

1. Install Node.js 22.13 or newer, JDK 17, and Android Studio. Set up the Android SDK and make sure `adb devices` lists an emulator or a USB-connected phone. See the [SDK checklist](SETUP.md#run-the-app).
2. From a fresh checkout, install dependencies and create your local configuration.

   ```powershell
   npm.cmd ci
   Copy-Item .env.example .env
   ```

   Add your REST Countries key as `REST_COUNTRIES_API_KEY` in `.env`.
3. Run `npm.cmd start` in one terminal. From a second terminal in the same folder, run `npm.cmd run android -- --active-arch-only`.
4. Sign in with `demo@example.com` and any nonblank password. The first successful login opens a three-page walkthrough. Tap a country to try the simulated payment options or use the drawer to change the theme or enable biometrics.

## Optional integrations

- **CMS.** Run `adb reverse tcp:3000 tcp:3000` and then `npm.cmd run cms`. Open the [local editor](http://127.0.0.1:3000) to change app labels and messages. The app fetches updates on launch and while open. It starts with [bundled labels](src/labels.json) if the CMS is unavailable.
- **Firebase Cloud Messaging.** Add your Firebase project's `google-services.json` to `android/app/` for package `com.apexexercise`, then rebuild. See [Firebase setup](SETUP.md#configure-firebase) and the [Postman test](SETUP.md#send-an-fcm-test-from-postman).

## Project layout

- `src/screens/` has the app screens, `src/components/` has reusable UI, and `src/navigation/` has the drawer.
- `src/services/` handles countries, CMS content, biometrics, and notifications. `cms/` contains the local editor and server.

Run `npm.cmd run typecheck` to check TypeScript. See [SETUP.md](SETUP.md) for a full walkthrough and Android troubleshooting.
