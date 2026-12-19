# Nexora Web

The web app for Nexora (interesting profiles & realistic scenes). Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4.

It uses the same backend flow as the mobile app:

```
Browser  ->  Node API (Express, Firebase ID token)  ->  Python chat service
```

Characters and scenes come from the Node `/mix_profiles` and `/scenarios` endpoints. There is no store-style content filtering on the web.

## What is in it

- Landing page, Google / guest sign in, onboarding (name, age, language)
- Discover (swipe deck + grid, search, category and vibe filters), Scenes, character detail
- Chat with typing indicator, message menu (copy, report, retry), blurred media for free users, daily quota
- Chats list with unread badges, swipe / hover delete, block, report, share
- Create your own character (paid plans), "write it for me" draft helper
- Plans and Razorpay checkout (INR), same Firestore writes as the app
- Me: profile, language, reports and blocked, support, legal pages, delete account
- Layouts:
  - Phone (< 768px): full-screen pages, bottom tab bar, sheets from the bottom
  - Tablet and desktop: side nav; chat opens inside a phone frame with the chat list and character info placed around it depending on free width (three, two or one column modes); sheets stay inside the frame

## Setup

```bash
npm install
cp .env.example .env.local   # fill in the values below
npm run dev                  # http://localhost:3000
```

### Environment

| Variable | Notes |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | The Node API base URL |
| `NEXT_PUBLIC_IMAGE_HOST` | Optional. Empty means it is read from Firestore like the app |
| `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_APP_ID` | From a **Web app** in the Firebase console (same project as the mobile app) |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `..._AUTH_DOMAIN`, `..._STORAGE_BUCKET`, `..._MESSAGING_SENDER_ID` | Defaults to the Nexora project |
| `NEXT_PUBLIC_SITE_URL` | Used for metadata and share links |
| `FIREBASE_SERVICE` | Server only. Service account JSON, same value as on the Node API. Without it `/marketing` still redirects but clicks are not recorded |

### Razorpay

The web app never holds Razorpay keys. It asks the Node API for an order and the Node API returns the public key id. Set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` on the **Node** service (Railway variables). If they are missing, Node falls back to Firestore `global_settings/data.payment_config`.

### Firebase checklist

1. Register a Web app in the Firebase project and copy `apiKey` and `appId`.
2. Authentication: enable Google, and Anonymous if you want "Continue as guest".
3. Authentication > Settings > Authorized domains: add your web domain (and `localhost`).

## Scripts

```bash
npm run dev         # development
npm run typecheck   # tsc --noEmit
npm run build       # production build
npm start           # production server (used on Railway)
```

## Deploy (Railway)

`railway.json` runs `npm start` and checks `/health`. Set the `NEXT_PUBLIC_*` variables as build-time variables, because Next inlines them during `npm run build`.

## Marketing links

Share `/marketing?id=<campaign id>` (letters, numbers, `-` and `_`, up to 64 characters) in ads and influencer posts. Android goes to the Play Store, every other device to `/discover`.

Each click is written to Firestore. New ids are created on their first click, and link preview bots are not counted.

- `track_marketing/{id}`: `click` (total), `platform_clicks` (total per platform), and `timestamp`, `ipaddress`, `platform` of the latest click
- `track_marketing/{id}/clicks/{auto id}`: `timestamp`, `ipaddress`, `platform` for every click

## Legacy pages

`/family-policy`, `/delete-account` and `/app-ads.txt` are still served from `public/` (the first two through rewrites in `next.config.ts`).

## Not included yet

- Sign in with Apple
- Push notifications
- Razorpay is INR only
