# NuGene Implementation Plan

**Source:** NuGene Product Requirements Document (PRD).md — Nov 23, 2026  
**Status:** Planning / pre-build  
**Goal:** Ship Version 1 — phone-friendly website + private builder back-end page + anonymous daily totals

---

## Table of Contents

1. [Project Context & Requirements Summary](#1-project-context--requirements-summary)
2. [Phase 0 — Discovery & Foundations](#phase-0---discovery--foundations)
3. [Phase 1 — Design System](#phase-1---design-system)
4. [Phase 2 — Architectural Decisions](#phase-2---architectural-decisions)
5. [Phase 3 — Data Model & Weighting Engine](#phase-3---data-model--weighting-engine)
6. [Phase 4 — Player Experience (Frontend MVP)](#phase-4---player-experience-frontend-mvp)
7. [Phase 5 — State, Persistence & Lifecycle](#phase-5---state-persistence--lifecycle)
8. [Phase 6 — Builder Back-End Page](#phase-6---builder-back-end-page)
9. [Phase 7 — Daily Totals & Anonymous Analytics](#phase-7---daily-totals--anonymous-analytics)
10. [Phase 8 — Sound, Vibration & Accessibility](#phase-8---sound-vibration--accessibility)
11. [Phase 9 — Error Handling, Edge Cases & Connection State](#phase-9---error-handling-edge-cases--connection-state)
12. [Phase 10 — Testing & QA Matrix](#phase-10---testing--qa-matrix)
13. [Phase 11 — Launch, Deployment & Release](#phase-11---launch-deployment--release)
14. [Requirement Traceability (PRD ID → Phase)](#requirement-traceability-prd-id--phase)
15. [Open Items & Risks](#open-items--risks)

---

## 1. Project Context & Requirements Summary

NuGene is a free, account-free, phone-friendly web app that generates five suggested numbers (1–50), revealed one ball at a time.

**Two user roles:**
- **Player** — taps balls to reveal numbers, no account needed.
- **Builder** — you, the app owner; password-protected back-end page to manage draw data and view anonymous daily totals.

**Core principle:** Picks are entertainment. Never promise accuracy or wins. Tagline: *"NuGene: Smart picks built from past draw patterns."*

**Data inputs (supplied):**
- Draw counts per number (1–50), e.g., 42 (×113), 35 (×107), 44 & 48 (×104 each); low end: 22 (×61), 43 (×75), 1 (×78).
- 50 past winning sets (May–November) showing spread of low/high, odd/even, no repeats.

---

## Phase 0 — Discovery & Foundations

**Objective:** Confirm technical stack, tooling, hosting, and data before writing code.

| Task | Details | Owner | Exit Criteria |
|------|---------|-------|---------------|
| Confirm tech stack | Recommendation: vanilla HTML/CSS/JS or a lightweight framework (React/Preact/Vue) hosted statically (Vercel / Netlify / GitHub Pages). Phone-first means minimal bundle, no build step preferred for v1. | Tech lead | Stack decision documented |
| Secure draw data | Obtain the supplied draw counts and 50 past winning sets in a consumable format (JSON/CSV). | Builder | Data file committed to repo |
| Set up repo | Initialize git repo, add .gitignore, linting (ESLint), Prettier, basic CI (GitHub Actions) to run tests on push. | Tech lead | Repo with CI green |
| Define builder credentials | Single password for back-end page (v1). Decide storage approach (hashed password in env / simple gate). | Builder | Credential strategy documented |
| Choose analytics | Anonymous daily totals only — no cookies, no personal data, no third-party trackers. Custom serverless endpoint or local log-based counter. | Tech lead | Analytics approach documented |

**Outcome:** Go/no-go to Phase 1.

---

## Phase 1 — Design System

**Objective:** Establish the visual language before building any screen. Dark, sleek, minimal, mobile-first per PRD "Look and feel."

### 1.1 Design Tokens
| Category | Token | Value (example) | Usage |
|----------|-------|-----------------|-------|
| Background | `--color-bg` | `#0a0a0a` / `#0f0f0f` | App background |
| Surface | `--color-surface` | `#1a1a1a` | Cards, modals |
| Text primary | `--color-text-primary` | `#ffffff` | Headings, numbers |
| Text secondary | `--color-text-secondary` | `#a0a0a0` | Footer note, labels |
| Accent | `--color-accent` | `#00d4ff` | Active states, links |
| Ball colors (fixed, per ball) | `--ball-1` … `--ball-5` | 5 distinct bright colors | Ball N always same color |
| Glow | `--glow-soft` | `0 0 12px rgba(...)` | Reveal animation glow |
| Danger/warning | `--color-warn` | `#ffb300` | Validation errors, duplicate warning |
| Success | `--color-ok` | `#00e676` | "Copied", save confirmation |

### 1.2 Ball Color Palette (fixed — Ball N keeps the same color every time)
| Ball | Color (suggestion) |
|------|-------------------|
| Ball 1 | Bright red `#ff4d4d` |
| Ball 2 | Bright orange `#ff9f43` |
| Ball 3 | Bright yellow `#ffd43b` |
| Ball 4 | Bright green `#51cf66` |
| Ball 5 | Bright blue `#4dabf7` |

### 1.3 Typography
- **Display:** Bold, friendly, large numbers (balls). System sans or a clean Google Font (e.g., Inter / Plus Jakarta Sans).
- **Body:** Readable at small sizes, 14–16px, high contrast on dark bg.
- **Code badge:** Monospace, letter-spaced, uppercase.

### 1.4 Components to Spec
1. **Ball** — dim circle (hidden) → glowing circle with number (revealed). Fixed color per index. Next ball glows brighter.
2. **Ball strip** — row/column of 5 balls (responsive: horizontal on wide, stacked or wrapped on narrow).
3. **Code badge** — 3–4 letter code, tappable, copies on tap, shows "Copied" toast.
4. **Reveal all 5 button** — secondary action.
5. **Refresh button** — primary/tertiary action; pause between uses.
6. **Sound toggle** — off by default, one tap on.
7. **Footer note** — entertainment disclaimer, present on every screen.
8. **First-visit prompt** — "Tap Ball 1 to begin", dismisses after first tap.
9. **Refresh prompt** — "Start a new set?" Yes/Cancel modal (only when partly revealed).
10. **Connection error state** — dimmed balls + friendly retry message.
11. **Builder page shell** — password gate, form, draw list, daily totals table.

### 1.5 Deliverable
- `design-system.md` or `tokens.css` + Figma/sketch mocks (optional) for: player screen, builder screen, error/empty states, mobile breakpoints (320px–480px primary, up to 1024px supported).

**Exit criteria:** Design tokens locked; all 11 components specified; mobile-first breakpoints defined.

---

## Phase 2 — Architectural Decisions

**Objective:** Lock the technical blueprint so frontend and builder can be built in parallel.

### 2.1 Stack Recommendation (v1)
| Layer | Choice | Rationale |
|-------|--------|-----------|
| Frontend | Vanilla HTML/CSS/JS (or Preact for component simplicity) | Fastest load on phones, no build step, easy to host statically |
| Styling | Custom CSS with CSS variables (design system from Phase 1) | Dark theme, ball colors, glow animations |
| Hosting | Static site host (Vercel / Netlify / GitHub Pages) | Free tier, HTTPS, easy deploys |
| Backend (builder + totals) | Serverless functions (Vercel/Netlify functions) or a tiny Node/Express on a cheap VPS | Builder needs password protection + write access; totals need incrementing |
| Data store | JSON file + serverless, or SQLite on VPS, or Supabase/Firebase free tier | Low operational overhead for v1 |
| Auth | Single shared password (hashed) for builder page | One person only; helper logins are v2 |
| Storage for player state | `localStorage` (set code, numbers, revealed count, last-set date) | No accounts; same-day resume works client-side |

### 2.2 Directory Structure (suggested)
```
/nu-gene-app
  index.html              # Player entry point
  /css
    tokens.css            # Design system variables
    player.css            # Player screen styles
    builder.css           # Builder screen styles
  /js
    weighting.js          # Draw-number weighting engine
    storage.js            # localStorage helpers
    totals.js             # Daily totals client-side ping
    builder.js            # Backend page logic
    api.js                # Fetch wrapper for serverless endpoints
  /builder
    index.html            # Password-gated back-end page
  /api (serverless funcs)
    generate-set.js       # (optional) server-side set generation if needed
    add-draw.js           # Builder: add one draw
    upload-draws.js       # Builder: bulk upload
    list-draws.js         # Builder: view draws
    totals.js             # Builder: daily totals read
    ping-set.js           # Client pings when set generated/finished
  /data
    draw-counts.json      # Supplied draw counts
    past-sets.json        # 50 supplied winning sets
  /tests
```

### 2.3 Key Architectural Rules (from PRD)
1. **No accounts, no personal data.** localStorage only holds the current set (code + numbers + revealed count + date). Nothing is tied to a user.
2. **Sets generated client-side** (or optionally server-side) the moment a new set starts. Numbers never change once shown.
3. **Builder writes mutate the weighting data**, which affects future generated sets.
4. **Midnight reset** uses the player's *local* time.
5. **Same-day resume** returns the exact same set (code + balls + revealed state).
6. **Honest claims** — no "accurate"/"guaranteed"/"predicts" wording anywhere.

### 2.4 Security (v1 minimal)
- Builder page behind a simple password gate (client-side redirect + server-side function authorization for write endpoints).
- Password hashed server-side; never stored in frontend code.
- Rate-limit builder write endpoints to prevent abuse.

**Exit criteria:** Architecture doc signed off; repo scaffolded; serverless endpoints stubbed.

---

## Phase 3 — Data Model & Weighting Engine

**Objective:** Convert supplied draw data into a working "smart pick" algorithm that produces varied sets.

### 3.1 Data Structures

**Draw count entry:**
```json
{ "number": 42, "count": 113 }
```

**Past winning set:**
```json
{ "date": "2026-05-12", "numbers": [3, 14, 22, 35, 48] }
```

**Draw entry (builder-added):**
```json
{ "id": "uuid", "date": "2026-11-20", "numbers": [7, 19, 28, 33, 45] }
```

**Generated set (in memory / localStorage):**
```json
{ "code": "KQRT", "numbers": [12, 27, 31, 44, 49], "revealed": 3, "date": "2026-11-23", "finished": false }
```

### 3.2 Weighting Algorithm (from PRD P9)
- Numbers drawn more often → better chance of being chosen.
- Every number 1–50 can still appear (no number locked out).
- Mix low and high, odd and even (mirror the spread of past winning sets).
- No repeated number within a set.
- Each refresh gives a clearly different set.

**Suggested algorithm:**
1. Build a weight for each number 1–50 from draw counts (normalize counts to a weight distribution).
2. Blend with past winning sets: occasionally seed a number from a random past set to preserve "look and feel" of real draws.
3. Pick 5 numbers without replacement using weighted random selection.
4. Post-filter: ensure spread (e.g., at least one low 1–25 and one high 26–50; at least one odd and one even). If fails, re-roll with relaxed constraints.
5. Sort ascending (or keep generation order — PRD says Ball 1 is first number, Ball 2 second, etc., so keep generation order).
6. Generate a 3–4 letter unique code (random letters, check against recent codes if storing history; v1 no history so just ensure uniqueness within session/day).

**Builder-added draws:** Fold into the weighting by incrementing counts for those numbers and re-normalizing before the next set generation.

**Exit criteria:** Weighting engine unit-tested; produces 5 unique numbers 1–50; varied across refreshes; mirrors low/high & odd/even spread.

---

## Phase 4 — Player Experience (Frontend MVP)

**Objective:** Build the core player screen satisfying P1–P17.

### 4.1 Screen Layout (phone-first, no scrolling)
Per PRD P1: five balls, code badge, Reveal all 5, refresh, sound toggle, footer note — all visible without scrolling.

```
[Header: NuGene + tagline]
[Ball strip: Ball 1 … Ball 5]
[Code badge]
[Reveal all 5] [Refresh]
[Sound toggle]
[Footer note: entertainment disclaimer]
```

### 4.2 Ball Behavior (P3–P7)
- Hidden ball: dim circle, all tappable.
- Next ball in line glows slightly more (visual nudge, no lock).
- Tap Ball N → reveals Balls 1..N together, numbers appear on balls, later balls stay hidden.
- Numbers already revealed never change (P4).
- "Reveal all 5" reveals all hidden balls, keeps shown numbers (P6).
- When all 5 revealed: balls pulse with soft glow, code shows, "Your set is ready" appears once (P7).

### 4.3 Set Code (P8)
- 3–4 letter code, unique per set.
- Tap → copies to clipboard + shows "Copied" toast briefly.

### 4.4 Refresh (P10–P11)
- Partly revealed → prompt "Start a new set?" Yes/Cancel.
- Complete set → refresh immediately, new code, new numbers.
- Pause ~1–2 seconds between refreshes (disable button briefly).
- No cap on total sets.

### 4.5 First Visit (P14)
- "Tap Ball 1 to begin" prompt near Ball 1, disappears after first tap.

### 4.6 Sound & Vibration (P13)
- Off by default. One tap on sound toggle switches on (soft chime + light buzz on reveal).
- Persist preference in localStorage.

### 4.7 Footer Note (P16)
- Present on every screen: picks for entertainment, not guaranteed.

### 4.8 No Account (P17)
- First ball tappable on first open; no sign-in UI anywhere.

**Exit criteria:** Player screen end-to-end works; all P1–P17 player requirements verified manually.

---

## Phase 5 — State, Persistence & Lifecycle

**Objective:** Same-day resume, midnight reset, and client-side set persistence.

### 5.1 localStorage Schema
```
key: "nugene_current_set"
value: { code, numbers[], revealed, date (YYYY-MM-DD), finished, soundOn }
```

### 5.2 Lifecycle Rules (P12)
- **Same day return:** Read localStorage; if `date` == today's local date, restore exact set (code, numbers, revealed count). Balls show as left.
- **After local midnight:** `date` != today → clear old set, generate a brand new set with new code.
- **Local time:** Use the device's local date/time, not server time (midnight is player's local midnight).

### 5.3 Set Generation Trigger
- New set starts when: first visit, after midnight reset, after refresh confirmation, after "Reveal all 5" completes? (PRD: refresh replaces current set; nothing saved between sets — so only generate new on explicit new-set actions).

**Exit criteria:** Same-day resume verified; midnight reset verified via date manipulation in testing.

---

## Phase 6 — Builder Back-End Page

**Objective:** Password-protected page satisfying B1–B8.

### 6.1 Access (B1)
- Password gate before any builder UI. One shared password (v1). Helper logins are v2.

### 6.2 Add One Draw (B2)
- Form: five number inputs (1–50) + date picker.
- Submit → validation → save → appears in list.

### 6.3 Bulk Upload (B3)
- File input (spreadsheet/CSV). Parse rows, validate each, add all valid rows, report invalid rows.

### 6.4 Validation (B4, B7)
- Every entry: five different numbers, each 1–50.
- Reject 51, repeats, non-numbers, missing date.
- Added/edited/deleted draws change weighting for future sets (recompute counts on save).

### 6.5 Duplicate Warning (B5)
- Warn if the exact same draw (same 5 numbers + date, or same numbers set) already exists.

### 6.6 View / Edit / Delete (B6)
- List of all draws, newest first.
- Inline edit with re-validation.
- Delete with confirmation.
- Changes appear immediately.

### 6.7 Data Storage
- Server-side endpoint persists draws (JSON file or DB). Builder page fetches list on load.

**Exit criteria:** Builder can full CRUD draws; invalid entries rejected; duplicates warned; weighting updates after save.

---

## Phase 7 — Daily Totals & Anonymous Analytics

**Objective:** Anonymous daily totals per B8, success measures per PRD.

### 7.1 Events to Track (anonymous, no personal data)
- **Set generated:** when a new set starts (client pings serverless endpoint or logs locally).
- **Set finished:** when all 5 balls revealed.

### 7.2 Daily Totals View (on builder page)
- Per day: sets generated, sets finished, finish rate (%).
- No personal info stored.

### 7.3 Implementation
- Client sends a lightweight POST `/api/ping-set` with `{ event: 'generated' | 'finished', date }`.
- Server increments counters per date.
- Builder page reads `/api/totals` and renders a table.

**Exit criteria:** Totals match activity; no PII collected.

---

## Phase 8 — Sound, Vibration & Accessibility

**Objective:** Polish per PRD look & feel and P13.

- **Sound toggle:** off by default; one tap on. Persist in localStorage.
- **Reveal feedback:** soft chime (Web Audio API) + light vibration (`navigator.vibrate`) on reveal, only when sound on.
- **Accessibility:** ARIA labels on balls ("Ball 1, not yet revealed"), button roles, focus visible states, sufficient contrast, reduced-motion respect (`prefers-reduced-motion` disables glow pulse).

**Exit criteria:** Sound/vibration toggle works; keyboard navigable; WCAG AA contrast on dark theme.

---

## Phase 9 — Error Handling, Edge Cases & Connection State

**Objective:** P15 and graceful degradation.

- **Offline / cannot connect (P15):** Balls stay visible but dimmed. Friendly message: "NuGene can't connect right now. Check your connection and tap to try again." No blank screen, no technical error.
- **Retry:** Tap to retry (re-attempt generation / data load).
- **Clipboard failure:** Fallback to showing code so user can manually copy.
- **Invalid weighting data:** Fallback to uniform random if draw counts missing/corrupt.
- **Builder upload errors:** Report invalid rows individually without aborting valid ones.

**Exit criteria:** No blank screens in any failure mode; user always sees a friendly message.

---

## Phase 10 — Testing & QA Matrix

Map every PRD requirement to a test.

| PRD ID | Requirement | Test Type | Pass Criteria |
|--------|-------------|-----------|---------------|
| P1 | All elements visible without scrolling | Visual/mobile | 5 balls, code, reveal-all, refresh, sound toggle, footer all in viewport on 375px |
| P2 | 5 different numbers 1–50 | Unit | No repeats, range 1–50, across 1000 generated sets |
| P3 | Tap Ball N reveals 1..N | E2E | Tap Ball 3 → exactly 3 numbers shown |
| P4 | Revealed numbers never change | E2E | Reveal Ball 2, then Ball 4 → Balls 1–2 unchanged |
| P5 | Hidden balls tappable, next glows | Visual/E2E | All hidden balls tapable; ball N+1 brightest |
| P6 | Reveal all 5 | E2E | From any partial state, all 5 show; shown ones unchanged |
| P7 | Completion glow + "Your set is ready" | E2E | Animation plays once; message visible |
| P8 | Code 3–4 letters, copy + "Copied" | E2E | Tap code → clipboard matches; toast shows |
| P9 | Weighted, varied, low/high odd/even mix | Statistical | 1000 sets vary noticeably; spread present |
| P10 | Refresh prompt only when partial | E2E | Partial → prompt; complete → immediate |
| P11 | Pause between refreshes | E2E | Double-tap doesn't skip; ~1–2s cooldown |
| P12 | Same-day resume; midnight reset | E2E + date mock | Reopen same day → same set/code; new day → new set |
| P13 | Sound/vibration off by default, one tap on | E2E | Silent first reveal; toggle → sound on |
| P14 | First-visit prompt, disappears after tap | E2E | Shows on load; gone after Ball 1 tap |
| P15 | Offline: dimmed balls + friendly retry | E2E (offline) | No blank screen; message shown; retry works |
| P16 | Footer note on every screen | Visual | Footer present on player + builder screens |
| P17 | No account required | E2E | First ball tappable on first open; no sign-in UI |
| B1 | Builder password protected | Security | Page inaccessible without login |
| B2 | Add one draw | E2E | Valid draw appears in list |
| B3 | Bulk upload | E2E | Valid rows added; invalid reported |
| B4 | Validation 1–50, no repeats | Unit/ E2E | 51 rejected; repeats rejected |
| B5 | Duplicate warning | E2E | Duplicate attempt triggers warning |
| B6 | View newest first; edit/delete | E2E | List sorted newest; edits/deletes immediate |
| B7 | Draws affect weighting | Integration | New draw changes next generated set |
| B8 | Daily totals generated vs finished | E2E | Counts match activity; anonymous |

**Test tools:** Jest + React Testing Library (if using Preact/React) or plain JS vitest; Playwright/Cypress for E2E; Lighthouse for mobile performance.

**Exit criteria:** All P and B requirements green; Lighthouse mobile score ≥ 90.

---

## Phase 11 — Launch, Deployment & Release

**Objective:** Ship v1 per the PRD release plan.

1. **Clickable first version (prototype):** Build just the player reveal flow (balls + reveal + glow) to judge feel before full build.
2. **Version 1 launch:** Full player experience + builder back-end + daily totals, deployed as phone-friendly website.
3. **Learn:** Watch daily totals (sets generated/day, finished-set share). Set targets after first weeks of data (open item).
4. **Phone apps:** iOS/Android after website usage justifies it (v2+).
5. **Later:** sharing, insights, history/favorites, paid upgrade (not v1).

**Pre-launch checklist:**
- HTTPS enabled
- Footer note + honest tagline present (no accuracy wording)
- Builder password set and tested
- Draw data (counts + 50 sets) loaded
- Daily totals endpoint live
- Error/offline state tested on real phone

**Exit criteria:** Live URL; builder can log in; player can generate a set on phone; totals recording.

---

## Requirement Traceability (PRD ID → Phase)

| PRD ID | Phase |
|--------|-------|
| P1–P17 (Player) | 4, 5, 8, 9 |
| B1–B8 (Builder) | 6, 7 |
| Honest claims / footer / tagline | 1, 4, 11 |
| Speed / phone-first | 1, 2, 4, 11 |
| Privacy / no accounts | 2, 4, 11 |
| Look and feel | 1, 4, 8 |
| Data care / validation | 3, 6 |
| Age rating | Open item (not v1 build) |

---

## Open Items & Risks (from PRD)

**Open items (decisions needed, not blocking v1 build):**
1. Targets for sets per day and finished-set share — set after first weeks of data.
2. Age rating for app store submission — decide later (v1 shows no age notice).
3. Store listing wording check — ensure no accuracy claims.

**Risks & mitigation:**
| Risk | Mitigation |
|------|------------|
| Players read picks as guaranteed wins | Footer note + honest tagline + no accuracy wording anywhere |
| Wrong draw skews weighting | Entry checks + duplicate warning + edit/delete |
| Sets feel repetitive | Weighted choice with variety; all 50 numbers possible |
| No age notice | Decide at store submission; footer line can be added later |
| People refresh until they like a set | Pause between refreshes; same-day resume |

---

## Suggested Milestone Timeline (v1)

| Milestone | Phase | Target |
|-----------|-------|--------|
| Stack + repo + data secured | 0 | Week 1 |
| Design system locked | 1 | Week 1 |
| Architecture + weighting engine | 2, 3 | Week 2 |
| Player MVP (P1–P17) | 4, 5 | Weeks 3–4 |
| Builder back-end (B1–B8) | 6, 7 | Week 5 |
| Sound / a11y / error handling | 8, 9 | Week 6 |
| Testing + QA | 10 | Week 7 |
| Launch | 11 | Week 8 |

---

**Ready to build.** Which phase would you like to start with — Phase 1 (Design System) or Phase 2 (Architecture)? Or shall I begin scaffolding the repository?
