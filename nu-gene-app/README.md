# NuGene App

Phone-friendly number game: five suggested numbers (1–50), revealed one ball at a time.

**Tagline:** NuGene: Smart picks built from past draw patterns.

**Built from:** NuGene Product Requirements Document (PRD).md & NuGene Feature Document.md

## Structure

```
nu-gene-app/
├── index.html              # Player entry point
├── builder/index.html      # Password-protected builder back-end
├── manifest.webmanifest    # PWA manifest (name, icons, standalone display)
├── sw.js                   # PWA service worker (offline shell cache)
├── icons/                  # PWA app icons (192, 512, maskable, apple-touch)
├── css/
│   ├── tokens.css          # Design system tokens (Phase 1)
│   ├── player.css          # Player screen styles (Phase 4)
│   └── builder.css         # Builder screen styles (Phase 6)
├── js/
│   ├── storage.js          # localStorage helpers (Phase 5)
│   ├── weighting.js        # Weighted pick engine (Phase 3)
│   ├── dates.js            # Draw date parsing/sorting helper
│   ├── api.js              # API client (Phase 2/7)
│   ├── pwa.js              # PWA install button + service worker registration
│   └── player.js           # Player app logic (Phases 4, 5, 8, 9)
├── builder/js/
│   └── builder.js          # Builder back-end logic (Phases 6, 7)
├── api/                    # Serverless endpoints (Vercel)
│   ├── auth.js             # Builder: verify password, issue session token
│   ├── ping-set.js         # Anonymous daily totals ping
│   ├── add-draw.js         # Builder: add one draw
│   ├── upload-draws.js     # Builder: bulk upload
│   ├── list-draws.js       # Builder: list draws
│   ├── delete-draw.js      # Builder: delete draw
│   ├── update-draw.js      # Builder: edit draw
│   ├── totals.js           # Builder: daily totals
│   ├── weighting.js        # Public: builder-added draws for player weighting
│   ├── _auth.js            # Server-side auth helper (signed tokens)
│   └── _store.js           # Shared store helper (Vercel Blob / local JSON)
├── data/
│   ├── draw-counts.json    # Supplied draw counts
│   └── past-sets.json      # 50 supplied past winning sets
├── tests/                  # Unit + E2E tests (Phase 10)
├── vercel.json             # Deployment routes
├── package.json
└── .gitignore
```

## Requirements covered (PRD)

- **P1–P17** Player experience — balls, reveals, codes, refresh, sound, same-day resume, midnight reset, offline state, footer note, no accounts.
- **B1–B8** Builder back-end — password gate, add/upload/edit/delete draws, validation, duplicates, daily totals.
- **Honest claims** — entertainment framing, no accuracy wording.

## Local development

This is a static site with optional serverless API functions.

```bash
cd nu-gene-app
# Serve static files (the player works fully client-side; API needs a serverless host)
npx serve .          # or any static server
```

For the builder API to work, deploy to Vercel (or adapt `api/_store.js` to a DB):

```bash
vercel dev
```

Run the unit checks:

```bash
node tests/auth.validate.js
node tests/dates.validate.js
node tests/weighting.validate.js
node tests/pwa.validate.js
```

## Install as an app (PWA)

NuGene is installable as a Progressive Web App on phones and desktop browsers:

- Open the live player and tap the **Install** button at the top right.
- On supported browsers (Chrome, Edge, Android) it opens the native install prompt.
- On iPhone/iPad and browsers without a native prompt, it shows **Share → Add to Home Screen** / browser-menu instructions.
- Once installed it launches in standalone mode with the NuGene icon, and the service worker caches the player shell and static assets for offline use.

Builder API calls and builder pages are never cached by the service worker.

## Android APK (Trusted Web Activity)

The `android/` folder at the repository root contains a Bubblewrap Trusted Web Activity (TWA)
project that packages the live PWA as an Android app (`app.nugene.twa`).

- The web app's Digital Asset Links file lives at `nu-gene-app/.well-known/assetlinks.json` and
  must stay in sync with the APK signing certificate's SHA-256 fingerprint.
- The signing keystore is **not committed** (`android/android.keystore` is ignored). Back it up
  together with its password — future APK updates must be signed with the same key.
- Build tools: JDK 17, Android SDK (platform 36, build-tools 36.1.0), and Bubblewrap CLI.
- `enableSiteSettingsShortcut` must stay `true`: the TWA library declares/calls
  `ManageDataLauncherActivity` during launch, and omitting it causes an immediate
  `IllegalArgumentException: Unknown component` crash.
- The built APK is copied to `dist/NuGene-1.0.1.apk` for installation on Android devices.

## Builder password + server config

The builder password is checked **server-side** in `api/auth.js`, which exchanges a correct
password for a short-lived HMAC-signed session token. All builder API endpoints require that token.

Set these Vercel environment variables (Project → Settings → Environment Variables):

| Variable | Purpose |
| --- | --- |
| `BUILDER_PASSWORD` | Builder login password (required in production) |
| `BUILDER_SESSION_SECRET` | Optional extra secret for signing session tokens |
| `NUGENE_READ_WRITE_TOKEN` | Private Vercel Blob read-write token for shared draws/totals |

Locally, if `BUILDER_PASSWORD` is unset, the dev fallback password is `nugene-builder`.
To change the live password, update `BUILDER_PASSWORD` in Vercel and redeploy (existing sessions expire on change).

## Open items (from PRD)

- Targets for sets/day and finished-set share — set after first weeks of data.
- Age rating for app store submission — v1 shows no age notice.
- Store listing wording check — no accuracy claims.

## License

Free, account-free, no ads at launch.
