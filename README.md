# FlickMate mobile

A React Native app using Expo SDK 54 and TypeScript. Home, Discover, Anime, title details, trailers, streaming availability, mood suggestions and spoiler-free insights use the Express service. Saved titles live on this device in AsyncStorage. Sign-in, account sync, verdicts, community and payments remain web-only.

## Start

1. Start the separate `flickmate-backend` project with a TMDB key and check its `/health` endpoint.
2. Use Node 22.18 or newer and run `npm ci` at this repository root on a fresh checkout.
3. Run `npm start` for Expo. Use `npm run android` with an Android emulator, `npm run ios` with a simulator on macOS, or `npm run web` for the browser preview. Use an Expo client compatible with SDK 54.

| Client | Default backend |
| --- | --- |
| Android emulator | http://10.0.2.2:4000 |
| iOS simulator and web | http://localhost:4000 |
| Physical phone | Set EXPO_PUBLIC_API_URL to a reachable backend origin |

For a phone on a trusted local network, set the backend HOST to the computer's LAN address, then set `EXPO_PUBLIC_API_URL=http://192.168.1.20:4000` in this clone's root `.env` using the actual address. Restart Expo after changes. Use HTTPS for deployed builds. Public Expo variables ship with the app. Keep all provider and database credentials on the server.

## Checks and source

Run `npm run typecheck` and `npx expo export --platform all`. These produce JS and asset bundles. Native release binaries require platform builds and signing. Replace the initial app identifiers in `app.json` before store registration.

The `mobile` branch includes the entire original checkout under `web/`. It uses the cloned catalog types, genre labels and pure helpers. No Next.js server is required. The original `main` commit is `54df34b` and there are no Git remotes.
