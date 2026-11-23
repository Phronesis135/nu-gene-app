# NuGene App

Phone-friendly number game: five suggested numbers (1–50), revealed one ball at a time.

**Tagline:** NuGene: Smart picks built from past draw patterns.

**Built from:** NuGene Product Requirements Document (PRD).md & NuGene Feature Document.md

## Structure

```
nu-gene-app/
├── index.html              # Player entry point
├── builder/index.html      # Password-protected builder back-end
├── css/
│   ├── tokens.css          # Design system tokens (Phase 1)
│   ├── player.css          # Player screen styles (Phase 4)
│   └── builder.css         # Builder screen styles (Phase 6)
├── js/
│   ├── storage.js          # localStorage helpers (Phase 5)
│   ├── weighting.js        # Weighted pick engine (Phase 3)
│   ├── api.js              # API client (Phase 2/7)
│   └── player.js           # Player app logic (Phases 4, 5, 8, 9)
├── builder/js/
│   └── builder.js          # Builder back-end logic (Phases 6, 7)
├── api/                    # Serverless endpoints (Vercel/Netlify)
│   ├── ping-set.js         # Anonymous daily totals ping
│   ├── add-draw.js         # Builder: add one draw
│   ├── upload-draws.js     # Builder: bulk upload
│   ├── list-draws.js       # Builder: list draws
│   ├── delete-draw.js      # Builder: delete draw
│   ├── update-draw.js      # Builder: edit draw
│   ├── totals.js           # Builder: daily totals
│   └── _store.js           # File-based JSON store helper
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

## Builder password (v1)

`builder/js/builder.js` has `BUILDER_PASSWORD = "nugene-builder"`. Change this before launch.

## Open items (from PRD)

- Targets for sets/day and finished-set share — set after first weeks of data.
- Age rating for app store submission — v1 shows no age notice.
- Store listing wording check — no accuracy claims.

## License

Free, account-free, no ads at launch.
