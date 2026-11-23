# NuGene Feature Document

Nov 23, 2026 · @Champion

## Overview

NuGene is a free, phone-friendly web app that shows five glowing balls and reveals a set of five numbers from 1 to 50, one tap at a time. Its tagline is "NuGene: Smart picks built from past draw patterns."

Players need no account and no setup. They open the app, tap Ball 1, and watch the set build.

An honest note on picks: number draws are random, so no app can reliably foresee them. NuGene builds its picks from past draw data to make them feel informed and varied, and presents them as suggestions for entertainment. It never promises accuracy or wins, in the app, the store listing or marketing.

## How picks are built

Each set is a weighted blend: numbers drawn more often get a better chance of being chosen, but every number from 1 to 50 can still appear, so each refresh gives a clearly different set.

The weighting draws on two sources you supplied:

- **Draw counts:** how many times each number from 1 to 50 was drawn in recent years. At the top are 42 (113 times), 35 (107), and 44 and 48 (104 each). At the bottom are 22 (61), 43 (75), and 1 (78).
- **Past winning sets:** the 50 sets listed from May to November. Each generated set should look like these, with a healthy spread of low and high numbers, odd and even numbers, and no repeated number.

Each set of five is created in full the moment a new set starts, so numbers never change once shown. Ball 1 is the first number of the set, Ball 2 adds a second, and so on up to Ball 5.

Numbers you add through the back-end page are folded into the weighting, so picks stay in line with the latest draws.

## The five balls

Tapping any ball reveals that ball and every ball before it at the same time, and the balls after it stay hidden. The number appears on the ball itself.

| Player action | What appears |
| --- | --- |
| Tap Ball 1 | Ball 1 shows one number |
| Tap Ball 2 | Balls 1 and 2 show two numbers |
| Tap Ball 3 | Balls 1, 2 and 3 show three numbers |
| Tap Ball 4 | Balls 1 to 4 show four numbers |
| Tap Ball 5 | All five numbers are shown and the set is finished |
| Tap Reveal all 5 | Whatever is still hidden is revealed; numbers already shown stay the same |

Hidden balls are all tappable. The next ball in line glows a little brighter, nudging players toward the natural order without blocking them from jumping ahead. There are no locks.

When all five are revealed, the balls pulse together with a soft glow, the code shows, and "Your set is ready" appears.

## Look and feel

NuGene is modern and minimal with playful, bold touches: a dark, sleek screen, big friendly numbers, bright ball colors and a soft glow on each reveal. There is no confetti.

- **Colors:** each ball has its own fixed bright color, Ball 1 to Ball 5, the same every time.
- **Screen contents:** the five balls, the set code as a small badge under them, a Reveal all 5 button, a refresh button, a sound toggle and a short footer note. Nothing else.
- **Sound and vibration:** a soft chime and a light buzz on phones when a ball is revealed. Both are off by default, and one tap on the sound toggle switches them on.
- **Style of reveal:** the number appears on the ball with a soft glow. Hidden balls are dim circles, with the next one in line glowing a little more.

## Set codes, refresh and resuming

Every set has a short code of three or four letters, such as "KQRT", so players can tell sets apart. No two sets ever share a code. Tapping the code copies it and shows a brief "Copied" confirmation.

| Situation | What happens |
| --- | --- |
| Refresh with a partly revealed set | A small prompt asks "Start a new set?" with Yes and Cancel |
| Refresh with all five revealed | A new set starts straight away with a new code |
| Refresh pressed again quickly | A pause of a second or two between refreshes; no cap on total sets |
| Player leaves and returns the same day | The same set appears exactly as they left it, with the same code and revealed balls |
| Player returns after midnight (their local time) | The old set is cleared and a fresh one starts |

There is no history. Refresh replaces the current set, and nothing is saved between sets.

## Notices, errors and first visit

- **Footer note:** a short line on every screen, such as "NuGene offers number suggestions for entertainment. Draws are random and results are not guaranteed."
- **First visit:** a one-line prompt near Ball 1, "Tap Ball 1 to begin", which disappears after the first tap.
- **If something goes wrong:** the balls stay on screen but dimmed, with a gentle line such as "NuGene can't connect right now. Check your connection and tap to try again."
- **Age notice:** none in version 1. App stores ask for an age rating at submission, so that decision comes then.

## Private back-end page

A password-protected page, for you only, keeps NuGene's picks up to date with newly drawn numbers.

- **Add one draw:** type five different numbers between 1 and 50 plus the date, then save.
- **Upload a file:** add many past draws at once from a spreadsheet.
- **View, edit and delete:** a list of every draw added, newest first, where any entry can be corrected in place or removed.
- **Checks:** every entry must be five different numbers from 1 to 50. The page warns if a draw is already in the list.
- **Access:** one private login, one person. Helpers can be added later if needed.

Adding draws keeps the weighting current. It does not make the picks more likely to match real draws, which is why the app keeps its "for entertainment" wording.

## Daily totals, launch and business model

- **Daily totals:** a private view on the back-end page shows how many sets were generated each day and how many were finished (all five revealed). No personal information is collected.
- **Launch:** a phone-friendly website first. Phone apps for iPhone and Android follow once people are using it.
- **Business model:** free with no ads at launch. An optional paid upgrade can be considered later if usage grows.
- **Accounts:** none. Players open the app and start.

## Left for later versions

- Sharing a set with friends
- A number insights panel showing the most and least drawn numbers
- A "How it works" explanation
- Saved history and favorite sets
- Player accounts
- Offline mode
- Helpers with their own back-end logins
- Detailed usage tracking (which balls are tapped, how often sound is used)
- An optional paid upgrade
