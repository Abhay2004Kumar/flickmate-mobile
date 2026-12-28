# FlickMate mobile

A React Native app using Expo SDK 58 and TypeScript. The interface is native. Express handles account data, the catalog and community activity.

## What is available

- Home, shelf pages, advanced discovery, mood follow-ups, anime, movie and series filters, search and filmographies
- Title details, trailers, spoiler-free insights, streaming, cast, crew, seasons, community verdicts, reviews, comments and reports
- Watchlist, favorites, watched history, progress, collections, personalized picks and release reminders
- Profiles, privacy settings, followers, discussions, polls, quizzes, badges and leaderboards
- Support, contact, help, terms and privacy. Stripe Checkout and Google sign-in open the system browser.

Guests keep a separate local watchlist in AsyncStorage. Signed-in members use the server library. Native sessions use Expo SecureStore and are scoped to the API origin. Browser preview sessions last for the current page. Google-only web users need the backend Google callback configured. A password account created here can sign in through the mobile API. The original web login remains Google-only.

### Configuration

Follow the backend README for MongoDB, Google OAuth, Stripe, Gemini and SMTP. Set `EXPO_PUBLIC_WEB_URL` to the public FlickMate web origin to include web links when sharing titles. In-app reminders are available through the bell. This build does not deliver background push notifications. For release builds use a reachable HTTPS API and test the provider redirects and secure storage on a device.


## Start

1. Start the separate `flickmate-backend` project with a TMDB key and check its `/health` endpoint.
2. Use Node 22.18 or newer and run `npm ci` at this repository root on a fresh checkout.
3. Run `npm start` for Expo. Use `npm run android` with an Android emulator, `npm run ios` with a simulator on macOS, or `npm run web` for the browser preview. Use an Expo client compatible with SDK 58.

| Client | Default backend |
| --- | --- |
| Android emulator | http://10.0.2.2:4000 |
| iOS simulator and web | http://localhost:4000 |
| Physical phone | Set EXPO_PUBLIC_API_URL to a reachable backend origin |

For a phone on a trusted local network, set the backend HOST to the computer's LAN address, then set `EXPO_PUBLIC_API_URL=http://192.168.1.20:4000` in this clone's root `.env` using the actual address. Restart Expo after changes. Use HTTPS for deployed builds. Public Expo variables ship with the app. Keep all provider and database credentials on the server.

## Expo Go on a physical phone

Connect the PC and phone to the same trusted Wi-Fi. The API needs to be reachable from the phone as well as from this PC. For example, if the PC's private IPv4 address is `192.168.1.10`, use these settings in the two separate local environment files.

| Project | Local setting |
| --- | --- |
| flickmate-backend | `DEV_LAN_HOST=192.168.1.10` with the default loopback HOST |
| flickmate-mobile | `EXPO_PUBLIC_API_URL=http://192.168.1.10:4000` |

Run `npm run dev` in the backend. Open `http://192.168.1.10:4000/health` in the phone browser. If it cannot connect, check the current PC address, Wi-Fi client isolation and the private-network firewall rules for Node. After changing the address, restart the backend and use `npm start -- --clear` in the mobile project. Reopen the project in Expo Go. Use an HTTPS API origin for release builds.

## Checks and source

Run `npm run typecheck` and `npx expo export --platform all`. These produce JS and asset bundles. Native release binaries require platform builds and signing. Replace the initial app identifiers in `app.json` before store registration.

The `mobile` branch includes the entire original checkout under `web/`. It uses the cloned catalog types, genre labels and pure helpers. No Next.js server is required. The original `main` commit is `54df34b` and there are no Git remotes.
