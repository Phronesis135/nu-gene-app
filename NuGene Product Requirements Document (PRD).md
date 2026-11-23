# NuGene Product Requirements Document (PRD)

Nov 23, 2026 · @Champion

## Summary, problem and goals

NuGene is a free, account-free, phone-friendly web app that gives fans of number games a set of five suggested numbers (1 to 50), revealed one ball at a time. Version 1 aims to prove that people enjoy the experience and come back to it.

**Problem:** fans of number games like to base their picks on past draw patterns, but have no simple, enjoyable way to turn that data into a pick.

**Goals for version 1**

1. Let a first-time visitor reveal a full set within seconds, with no sign-up.
2. Build each set from the supplied draw counts and past winning sets, with enough variety that every refresh feels new.
3. Give the builder a private way to keep the draw data current.
4. Show the builder, through anonymous daily totals, whether people use the app.

**Product principle:** NuGene presents picks as entertainment. Number draws are random, so the product never promises accuracy or wins.

## Target users and positioning

| User | Need | How NuGene serves it |
| --- | --- | --- |
| Player: a fan of number games | A quick, fun set of picks that feels informed | Five balls revealed by tap, built from past draw data |
| Builder: you, the app owner | Keep the data current and see whether people use the app | Private back-end page with draw entry and daily totals |

**Positioning:** "NuGene: Smart picks built from past draw patterns." The wording hints at the data behind the picks without promising results.

Players are assumed to be on phones most of the time, so the design starts from a small screen.

## Scope

Version 1 is the player experience, the private back-end page and anonymous daily totals, delivered as a phone-friendly website.

| In version 1 | Not in version 1 |
| --- | --- |
| Five balls revealed by tap, plus Reveal all 5 | Sharing a set |
| Weighted picks with variety from supplied data | Number insights panel |
| Short set codes with tap to copy | "How it works" link |
| Refresh with confirmation for partly revealed sets | Saved history and favorites |
| Same-day resume and midnight reset | Player accounts |
| Optional sound and vibration, off by default | Offline mode |
| Private page to add, upload, edit and delete draws | Helper logins for the back-end page |
| Anonymous daily totals for the builder | Detailed usage tracking |
| Footer note and friendly error message | Ads and paid upgrade |
| Phone-friendly website | iPhone and Android apps (follow after launch) |

## Player requirements

| ID | Requirement | How we know it works |
| --- | --- | --- |
| P1 | The screen shows five balls, a set code badge, Reveal all 5, refresh, a sound toggle and the footer note | All elements visible on a phone without scrolling |
| P2 | Each set contains five different numbers from 1 to 50 | No set ever repeats a number or leaves the range |
| P3 | Tapping Ball N reveals Balls 1 to N together, with numbers shown on the balls; later balls stay hidden | Tapping Ball 3 shows exactly three numbers |
| P4 | Numbers already revealed never change during a set | Revealing more balls leaves earlier numbers untouched |
| P5 | Hidden balls are all tappable; the next ball in line glows slightly more | No locks shown; next ball visibly brighter |
| P6 | Reveal all 5 reveals every hidden ball and keeps numbers already shown | Works from any partly revealed state |
| P7 | When all five are revealed, balls pulse with a soft glow, the code shows, and "Your set is ready" appears | Message visible and animation plays once |
| P8 | Each set has a 3 to 4 letter code, unique across sets; tapping it copies it and shows "Copied" | Pasted text matches the code |
| P9 | Picks are weighted toward more frequently drawn numbers, can include any number from 1 to 50, and mix low and high and odd and even | Repeated sets differ noticeably |
| P10 | Refresh on a partly revealed set asks "Start a new set?"; on a complete set it refreshes immediately | Prompt appears only for partly revealed sets |
| P11 | Refresh pauses a second or two between uses, with no cap on total sets | Double-taps do not skip an animation |
| P12 | Returning the same day shows the same set and revealed balls; after local midnight a new set starts | Same code and balls after reopening |
| P13 | Sound and vibration are available, off by default, and switched on with one tap | No sound until the player turns it on |
| P14 | A first-time visitor sees "Tap Ball 1 to begin", which disappears after the first tap | Prompt gone after first tap |
| P15 | If the app cannot connect, balls stay visible but dimmed with a friendly retry message | No blank screen or technical error |
| P16 | The footer note on every screen says picks are for entertainment and not guaranteed | Present on all screens |
| P17 | No account or sign-in is required | First ball can be tapped on first open |

## Builder requirements

| ID | Requirement | How we know it works |
| --- | --- | --- |
| B1 | A password-protected back-end page is available to one person: the builder | Page cannot be opened without the login |
| B2 | The builder can add one draw: five different numbers from 1 to 50 plus a date | A valid draw appears in the list |
| B3 | The builder can upload a file of past draws to add many at once | All valid rows are added; invalid rows are reported |
| B4 | Every entry is checked: five different numbers, each from 1 to 50 | A typo such as 51 or a repeated number is rejected |
| B5 | The page warns when a draw is already in the list | Duplicate attempt triggers a warning |
| B6 | The builder sees every draw added, newest first, and can edit or delete any of them | Edits and deletions appear immediately |
| B7 | Added, edited and deleted draws change how future sets are weighted | New data affects the next set generated |
| B8 | The page shows, per day, how many sets were generated and how many were finished | Totals match activity; no personal information stored |

## Quality, trust and responsibility

- **Honest claims:** the app, store listing and marketing never use words such as "accurate", "guaranteed" or "predicts your winning numbers". The approved tagline is "Smart picks built from past draw patterns."
- **Speed:** a first-time visitor can reveal Ball 1 within seconds of opening the app.
- **Phone first:** the design is built for small screens and also works on larger ones.
- **Privacy:** no accounts and no personal data. Daily totals are anonymous counts only.
- **Look and feel:** dark, sleek and minimal with bold, friendly numbers, bright fixed ball colors and a soft glow on reveals. No confetti, no ads.
- **Data care:** all draw entries are checked before saving so a mistake cannot skew picks.
- **Age rating:** version 1 shows no age notice. An age rating must be chosen when the app is submitted to the app stores.

## Success measures, risks and assumptions

**Success measures.** Version 1 has two measures, both read from the daily totals: sets generated per day, and the share of those sets that were finished (all five balls revealed). Targets for each are to be set by the builder after the first weeks of data.

| Risk | Why it matters | Response |
| --- | --- | --- |
| Players read picks as guaranteed wins | Draws are random; disappointment or harm for players, and store rejection risk | Footer note, honest tagline, no accuracy wording anywhere |
| Wrong draw entered at the back end | A bad entry quietly skews the weighting | Entry checks, duplicate warning, view, edit and delete |
| Sets feel repetitive | Refresh is a core feature | Weighted choice with variety; all 50 numbers possible |
| No age notice | Number games are for adults and stores ask for a rating | Decide the age rating at store submission; a footer line can be added later |
| People refresh until they like a set | Undermines the reveal moment | Pause between refreshes; same-day resume |

**Assumptions**

- The draw counts and the 50 past winning sets supplied are accurate and complete.
- Players are mainly on phones.
- Anonymous totals are enough to judge interest before investing in phone apps.

## Release plan and open items

1. **Clickable first version:** a working prototype so the feel of the balls, reveals and glow can be judged before building the full app.
2. **Version 1 launch:** phone-friendly website with the private back-end page and daily totals.
3. **Learn:** watch daily totals for interest and finished sets.
4. **Phone apps:** iPhone and Android versions once people are using the website.
5. **Later:** sharing, number insights, history and favorites, and an optional paid upgrade, if usage supports them.

**Open items**

- Targets for sets per day and finished-set share.
- Age rating to choose when submitting to the app stores.
- Wording check on the store listing so it never claims accuracy.
