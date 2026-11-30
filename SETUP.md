# Apex React Native CLI Exercise

This TypeScript app targets Android. It uses a demo login with optional Android biometrics, CMS-managed copy, public country data, simulated payments, and Firebase Cloud Messaging (FCM).

## Run the app

1. Install Node.js 22 LTS (22.13 or newer) or Node.js 24 LTS, JDK 17, and Android Studio. In Android Studio's SDK Manager, install Android SDK Platform 36, Build Tools 36.0.0, Platform-Tools, NDK (Side by side) 27.1.12297006, and CMake 3.22.1. Follow the React Native environment guide to set `JAVA_HOME`, `ANDROID_HOME`, and add `platform-tools` to your `PATH`. [React Native environment setup](https://reactnative.dev/docs/set-up-your-environment)
2. Boot an Android emulator or connect a physical device with USB debugging enabled. Verify that `adb devices` lists it with status `device`. Use a device with Google Play services for FCM. An Android 13 or newer test device also lets you verify the notification permission prompt.
3. Add your API key as described under [Countries API](#countries-api). Open a terminal in `ReactNative-Exercise` and start Metro.

   ```powershell
   npm.cmd ci
   npm.cmd start
   ```

4. In a second terminal in the same directory, build and launch the app.

   ```powershell
   npm.cmd run android -- --active-arch-only
   ```

   On macOS or Linux, use `npm` in place of `npm.cmd`.

5. To edit app copy while testing, start the [local CMS](#local-cms) in a third terminal.

The Android Gradle daemon uses JDK 17, as set in `android/gradle/gradle-daemon-jvm.properties`.

### Fix “SDK location not found” on Windows

Open Android Studio’s **Tools → SDK Manager**, install the SDK packages listed above, and copy the **Android SDK Location**. Run these commands in the terminal where you’ll launch the app. If SDK Manager shows a custom location, use that path for `ANDROID_HOME`. [Android SDK environment variables](https://developer.android.com/tools/variables#envar)

```powershell
$env:ANDROID_HOME = Join-Path $env:LOCALAPPDATA 'Android\Sdk'
$env:Path = (Join-Path $env:ANDROID_HOME 'platform-tools') + ';' + $env:Path
Test-Path (Join-Path $env:ANDROID_HOME 'platforms\android-36\android.jar')
adb devices
```

Once `Test-Path` returns `True` and `adb devices` lists a device, rerun the Android command above. If Metro is already running on port 8082, use `npm.cmd run android -- --port 8082 --active-arch-only`.

If Ninja reports that `build.ninja` is still dirty on Windows, install CMake 3.31.6 in SDK Manager. Add `cmake.dir=C:/Users/YOUR_NAME/AppData/Local/Android/Sdk/cmake/3.31.6` to `android/local.properties`, using your actual SDK path. This selects the newer Ninja included with CMake 3.31.6. [Reanimated Android build guidance](https://docs.swmansion.com/react-native-reanimated/docs/guides/building-on-windows/)

## Demo walkthrough

1. Check that both login placeholders are visible. Enter `demo@example.com` and any nonblank password, and check that the fields stay reachable with the keyboard open. Use the eye button to reveal or hide the password. Tap **Login** and press **OK** on **Welcome to Apex**. The first successful login opens the three-page tour. Finish or skip it to open Home, then sign in again to verify the tour stays dismissed.
2. Home initially shows six country cards in two columns, with populations and flags where available. Scroll near the end to fetch six more. You can also use **Load 6 more**.
3. Tap a country and select **Pay by Cash**. Compare the prefilled population with the card, then tap **Pay** and acknowledge the simulated confirmation. Open a country again and select **Pay by Whish Money** to load Google in the app.
4. Open the drawer and check the notification count and **Dark mode**. In **Settings**, check the app-specific install ID and the Android and app versions. Switch to Arabic and confirm the layout moves right to left. Switch back to English to restore the left-to-right layout.
5. Enroll a fingerprint or compatible face unlock in Android Settings. Sign in with your email and password, open **Settings**, and enable **Biometric login** by completing the Android prompt. Log out and try **Sign in with biometrics**. Disable the switch to remove the biometric option. Use the separate **Push notifications** switch to pause or resume delivery. After resuming, copy the current test token for a new Postman test.

## Local CMS

Run this from `ReactNative-Exercise` and leave it open while you test.

```powershell
npm.cmd run cms
```

Forward the CMS port to the connected Android device. Repeat this after reconnecting if the mapping is lost.

```powershell
adb reverse tcp:3000 tcp:3000
```

Open [the CMS editor](http://127.0.0.1:3000) on your computer. Select **English** or **العربية**, edit the labels, and select **Save changes**. The splash loads the selected language, and the app refreshes when it returns to the foreground and every 15 seconds while open.

Stop the CMS and reopen the app to test the bundled [English labels](src/labels.json) or [Arabic labels](src/labels.ar.json). An open app keeps the latest successful copy during a temporary outage.

Debug builds use `http://127.0.0.1:3000` by default. To use another CMS, set `CMS_URL` in `.env` to the base address and restart Metro. English labels are available at `/api/labels` and Arabic labels at `/api/labels?lang=ar`. Use an HTTPS address for a release build. The local editor listens only on this computer and saves changes to the ignored `cms/content.json` file.

## Screen capture protection

The app blocks screenshots, screen recording, `adb screencap`, and mirroring tools such as Vysor and scrcpy, which show a black frame. Protection is on by default. To change it, open the CMS editor and toggle **Block screenshots and screen recording** under **App settings**. The setting is stored as `settings.screenCaptureProtection` in `cms/content.json` and served at `GET /api/settings`. The app picks up the change within 15 seconds or when it returns to the foreground, and the drawer row **Screen capture protection** shows **Enabled** or **Disabled**.

To test it:

1. With protection on, press the screenshot buttons, start the system screen recorder, or run `adb exec-out screencap -p > shot.png`. Each attempt is blocked or produces a black image, and Vysor shows a black screen.
2. Clear the checkbox in the CMS and wait up to 15 seconds. Captures and Vysor work again.
3. Stop the CMS and cold-start the app. It applies the last value it received from the CMS.

Pop-up messages are also protected: the welcome dialog, the payment confirmation, errors, and foreground notifications. They use the in-app `SecureDialog` instead of Android's native `Alert`, which would ignore the protection.

## Country report PDF and email

1. Install Chrome or Edge on the computer running the CMS. The server detects standard installations. For a custom installation, set `PUPPETEER_EXECUTABLE_PATH` in `.env` to the full executable path and restart the CMS. [Puppeteer Core](https://pptr.dev/guides/installation)
2. To enable email, set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM` in `.env`. For Gmail, use `smtp.gmail.com`, port `587`, your Gmail address, and a Google app password in `SMTP_PASSWORD`. Restart the CMS after changes and open a new PDF preview. [Google app passwords](https://support.google.com/mail/answer/185833)
3. Connect Android to the [local CMS](#local-cms). Sign in with an email address you can receive mail at and any nonblank demo password. On Home, load the countries you want and tap **PDF**. The preview shows one page with the loaded countries, flags where available, and populations. Tap **Send** above the preview to email the same PDF to your sign-in address.

The editor and report endpoints run on localhost for the exercise. Sending from a shared deployment would require server-side account authentication.

## Countries API

Set `REST_COUNTRIES_API_KEY` in the project’s `.env` file. On a fresh checkout, copy `.env.example` to `.env` first. After changing the key, restart Metro with `npm.cmd start -- --reset-cache` and reload the app.

Home requests country names, codes, populations, and flag URLs from REST Countries v5 with `limit=6` and `offset`. It stops when the API reports `more: false`. [REST Countries v5 documentation](https://restcountries.com/docs/countries)

Git ignores `.env`. Use a dedicated key for local testing because anyone with a build containing your key can extract it.

## Configure Firebase

1. In a Firebase project you can administer, register an Android app with package name `com.apexexercise` and enable the Firebase Cloud Messaging API. [Firebase Android setup](https://firebase.google.com/docs/android/setup)
2. Download `google-services.json` and save it to `android/app/google-services.json`. Rebuild with `npm.cmd run android`. The build enables the Google Services plugin when this file is present. You can run the login, countries, and payments exercise before adding Firebase configuration.
3. Open the debug build, log in, and allow notifications when Android prompts. Open the hamburger menu, tap **Show test device token**, and long-press the token to copy it. Use the current token from the device you intend to test.

## Send an FCM test from Postman

1. Use a service account with **Firebase Cloud Messaging API Admin** (`roles/firebasecloudmessaging.admin`) in the target project. For keyless local testing, grant your Google account **Service Account Token Creator** on that service account. Enable the IAM Service Account Credentials API. Run the following with the Google Cloud CLI installed and replace the example account address and project ID.

   ```powershell
   gcloud auth login
   gcloud auth print-access-token --project=PROJECT_ID --impersonate-service-account=FCM_SENDER@PROJECT_ID.iam.gserviceaccount.com
   ```

   Use the short-lived access token in Postman. Keep OAuth credentials and service-account keys outside the app. [Google Cloud service account impersonation](https://docs.cloud.google.com/docs/authentication/use-service-account-impersonation) · [FCM HTTP v1 authorization](https://firebase.google.com/docs/cloud-messaging/send/v1-api)

2. In Postman, use **POST** with `https://fcm.googleapis.com/v1/projects/PROJECT_ID/messages:send`. Use **Bearer Token** for the OAuth access token and **Body → raw → JSON**. Replace `PROJECT_ID` and `DEVICE_TOKEN` with values from the same Firebase project.

   ```json
   {
     "message": {
       "token": "DEVICE_TOKEN",
       "notification": {
         "title": "Apex test notification",
         "body": "Sent from Postman"
       },
       "android": {
         "priority": "high"
       }
     }
   }
   ```

3. Send while the app is in the foreground. Verify that Postman returns a message name, the app shows an alert, and the drawer increments by one.
4. Press the device Home button to background the app and send a new message. Verify the notification appears in the system tray. Tap it to reopen the app and verify the drawer increments once for this message. To exercise the background data handler by itself, send a separate request replacing `notification` with `"data": { "test": "background" }` and keeping `android.priority` high. Return to the app and check the drawer. A data-only request does not create a tray notification by itself.
5. For a cold-start test, swipe the app away from Recents, send another notification, then open the app from that notification. Log in and confirm the count includes the new message. Android force-stop prevents FCM delivery until the app opens again.

The counter stores unique FCM message IDs on this installation. The first foreground receipt, background receipt, or notification open that the app records increases the count by one. Opening a notification already recorded in the background leaves the count unchanged. The counter survives app restarts and logout. Clear the Android app's storage to reset it.

## TypeScript check

```powershell
npm.cmd run typecheck
```

## Build a standalone APK

From `ReactNative-Exercise`, open PowerShell with JDK 17 configured and run this for an ARM64 Android phone.

```powershell
cd android
.\gradlew.bat :app:assembleRelease -PreactNativeArchitectures=arm64-v8a
```

Send `android/app/build/outputs/apk/release/app-release.apk`. The APK contains the JavaScript bundle and uses the project's test signing key. The recipient can install and open it on Android without Metro or a development computer. For other device architectures, omit the architecture flag to build with the project's default ABI list. [Android command-line build guide](https://developer.android.com/build/building-cmdline)

The app uses the REST Countries key supplied at build time, so use a key intended for sharing with the APK. Live CMS edits need a reachable HTTPS `CMS_URL`. The app uses [bundled labels](src/labels.json) when the CMS is unavailable. Firebase uses the project configured when the APK was built.
