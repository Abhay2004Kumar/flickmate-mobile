# FlickMate mobile

React Native and Expo frontend for the sibling flickmate-go API. The app contains screens, view models, display helpers, API requests and device storage. It has no Next.js checkout, Prisma client or server credentials.

## Development

1. Set EXPO_PUBLIC_API_URL=https://flickmate-go.onrender.com in .env to use Render. To use a local API instead, leave it empty and start the Go server as described in its README.
2. Install dependencies with `npm ci` on a fresh checkout. Use Node 22.18 or newer.
3. Run `npm start -- --go --lan --port 8082` with an Expo client compatible with SDK 58. The browser preview is available at http://localhost:8082.

For local API development, leave EXPO_PUBLIC_API_URL blank. Expo Go uses Metro's private IPv4 address and port 4100. A local Android emulator falls back to 10.0.2.2 and other local clients to localhost. On a phone, keep both devices on the same trusted Wi-Fi network and set LISTEN_ADDR=0.0.0.0:4100 on the Go server. Restart Metro after changing the environment. For tunnels, a different port or hosted development, explicitly set the API origin without a trailing /api.

For a release, set EXPO_PUBLIC_API_URL to the HTTPS origin of the deployed Go service. EXPO_PUBLIC_WEB_URL is optional for title sharing. Expo public variables are visible to anyone with the app. Never include API keys or database credentials.

Native bearer sessions use Expo SecureStore scoped to the API origin. Browser previews only retain tokens in memory. The guest watchlist uses AsyncStorage. Signed-in lists, reviews and votes live on the server.

## Verification

Run `npm test` for the mobile unit tests. With EXPO_PUBLIC_API_URL set, `npm run test:api` checks public responses, input validation and access controls against that origin. It uses no member session and creates no test content. Use the isolated MongoDB integration suite in flickmate-go for account and community writes.

Run `npm run typecheck`, `npm run export:android` and `npm run export:ios`. See the Go project's docs/migration.md for the features available during migration.

## Hosted mobile testing

For Google sign-in with Render, install the FlickMate Android build. In Expo Go, tap the person icon and **Open FlickMate**. The installed app opens your profile if signed in or offers **Continue with Google**. The session stays in FlickMate. Expo Go and the web preview can use email sign-in. The hosted server accepts only the native return address `flickmate://auth/google`.

The Android debug APK still needs Metro. For Render, forward only port 8082 with `adb -d reverse tcp:8082 tcp:8082`. Configure the HTTPS origin in the release build environment too. The ignored .env is local to this computer. Google must authorize https://flickmate-go.onrender.com/api/auth/google/callback and Render must use that exact GOOGLE_REDIRECT_URI. Sign in to the hosted account and enable device alerts under Notifications. Native sessions and notification registrations are scoped to each backend.

## USB debugging on Android

For a phone connected to the development computer with USB debugging authorized, leave EXPO_PUBLIC_API_URL empty. Start Metro on port 8082 and the Go API on port 4100. With the SDK-compatible Expo Go installed, run these commands from Android platform-tools.

```sh
adb -d reverse tcp:8082 tcp:8082
adb -d reverse tcp:4100 tcp:4100
adb -d reverse tcp:3000 tcp:3000
adb -d shell am start -a android.intent.action.VIEW -d exp://127.0.0.1:8082 -p host.exp.exponent
```

To open an installed native debug APK use `adb -d shell am start -n app.flickmate.mobile/.MainActivity` in place of the last line. If the cable is reconnected, repeat the commands. When Metro reports a loopback host on a physical Android phone, the app uses the forwarded API port. For this USB-only workflow the backend can bind to 127.0.0.1. A LAN session uses the Metro LAN address instead.

## Google and Android builds

Use the person icon and Continue with Google. The native browser returns directly to flickmate://auth/google. For local USB testing use the Google web client registered for http://localhost:3000/api/auth/callback/google and forward port 3000 for the Go callback. When using `scripts/start-local.ps1`, set EXPO_PUBLIC_API_URL=http://127.0.0.1:3000 because that launcher serves the API and callback on the same port. The debug APK uses port 8082 when built with `npx expo run:android --port 8082`. Expo Go and the native APK have separate session stores. Signing in again on first launch is expected.

## Release notifications

For Android place the Firebase client file in google-services.json or set GOOGLE_SERVICES_JSON to its path. Register app.flickmate.mobile in the same project configured on the Go server. Android uses direct FCM delivery when available. For Expo push delivery on iOS or Android, set EXPO_PUBLIC_EAS_PROJECT_ID and configure the appropriate APNs or FCM credentials. Follow the [Expo setup guide](https://docs.expo.dev/push-notifications/push-notifications-setup/) to build and install a native app. Rebuild after changing plugins or Firebase settings. Keep push access tokens and provider credentials on the Go server.

On a physical device, sign in and open Notifications. Enable release alerts, grant permission and save a reminder for a confirmed release. Verify receipt with the app in the foreground and background, tap to open Notifications, then disable alerts and check that delivery stops. The control is hidden in Expo Go and browser previews and when the API disables push.
