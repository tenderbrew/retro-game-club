# Retro Game Club

A monthly retro gaming community hosted by [Nintendo Pipeline](https://nintendopipeline.club/). Every month the club plays through a classic game together, hangs out on Discord, and awards trophies for beating it and for pulling off harder challenges.

**Live site:** [nintendopipeline.club](https://nintendopipeline.club/)
**Discord:** [discord.gg/2qv6qQbw4A](https://discord.gg/2qv6qQbw4A)

---

## How the Club Works

### Monthly Schedule

| Week | What's happening |
|------|------------------|
| 1–2  | Play the game of the month |
| 3    | Keep playing; share screenshots and gallery art |
| 4    | Keep playing; nominate and vote on next month's game |

### How Games Get Picked

1. Members nominate candidates during the final week of the month.
2. A first-round vote narrows the field.
3. A landslide wins outright; close races go to runoff rounds.
4. The winning platform/version is decided by the vote too.

### Platforms

Anything goes — original hardware, software emulation (RetroArch, Dolphin, DuckStation, etc.), or FPGA (MiSTer, Analogue). Whatever gets you playing.

### Joining

No sign-up. Join the Discord, start playing, submit your feats.

---

## The Trophy System

Each monthly game has up to three tiered trophies, plus occasional bonus trophies for unusual feats (high scores, no-death runs, obscure achievements).

| Tier | Points | Typical requirement |
|------|--------|---------------------|
| 🥇 Gold   | 10 | Mastery-level challenge or rare feat |
| 🥈 Silver | 5  | Moderate challenge beyond just finishing |
| 🥉 Bronze | 1  | Beat the game or reach a major milestone |
| ⭐ Bonus  | 1  | One-off special challenges |

Submissions run on the honor system — most proof is trivially fakeable, so we trust each other. Fabricating submissions can get trophies stricken or earn a suspension.

Trophies feed into two ranking systems:
- **[Leaderboards](https://nintendopipeline.club/leaderboards.html)** — per-year standings
- **[Hall of Fame](https://nintendopipeline.club/hall-of-fame.html)** — all-time rankings and MVP

---

## What's on the Site

- **[Home](https://nintendopipeline.club/)** — current game, upcoming events, retro gaming news feed, top players
- **[Game of the Month archive](https://nintendopipeline.club/game-of-the-month.html)** — every past pick, cover art, platform
- **Per-game pages** — where to play, pricing, trivia, critical reception, trophy winners, speedrun records (verified via the [speedrun.com API](https://github.com/speedruncomorg/api)), soundtrack notes, video spotlight, screenshots
- **[Trophies](https://nintendopipeline.club/trophy-challenges.html)** — every trophy, rarity, and who's claimed it
- **[Users](https://nintendopipeline.club/users.html)** — member directory with individual profile pages (stats, heatmaps, timelines, rivals)
- **[Gallery](https://nintendopipeline.club/gallery.html)** — community screenshots and fan art
- **[Resources](https://nintendopipeline.club/resources.html)** — emulation setup, where to buy, recommended guides

---

## Tech Stack

- **Static site**: plain HTML, CSS, and vanilla JavaScript. No build step, no framework.
- **Hosting**: GitHub Pages, served at [nintendopipeline.club](https://nintendopipeline.club/)
- **Styling**: dark theme, gold (`#d4af37`) accents, Garamond body, Courier New for headers
- **RSS feed**: retro gaming news pulled client-side from RetroRGB via [rss2json.com](https://rss2json.com/), with a static fallback baked into the HTML
- **Speedrun data**: verified against the [speedrun.com REST API](https://github.com/speedruncomorg/api) when building each game page
- **Image pipeline**: [`sharp`](https://sharp.pixelplumbing.com/) (Node.js) for trophy art (800×800 PNG with themed border + Courier New catchphrase), cover art normalization, and compositing
- **Analytics**: Google Analytics (G-WX2NTMVS3Y)

---

## Project Layout

```
index.html              Home page (hero, current game, events, news, top players)
game-of-the-month.html  Calendar grid of every past pick
trophy-challenges.html  Trophy index with rarity bars
leaderboards.html       Yearly rankings
hall-of-fame.html       All-time rankings and MVP
users.html              Member directory
rules.html              Rules & FAQ
resources.html          Emulation guides, where to play
gallery.html            Community submissions
404.html                Custom 404
games/                  One HTML file per month's game
trophies/               One HTML file per trophy (bronze/silver/gold/bonus)
users/                  One HTML file per member
images/
  covers/               Box art
  home/                 Home page banners
  trophies/             Trophy art (800x800)
  users/                Avatars
  screenshots/          Per-game screenshots
  video/                YouTube spotlight thumbnails
  art/                  Community fan art
styles.css              Global stylesheet
sitemap.xml             Sitemap
robots.txt              Robots directives
```

---

## Running Locally

It's a static site — no server required.

```sh
git clone https://github.com/tenderbrew/retro-game-club.git
cd retro-game-club
# open index.html in a browser, or:
python -m http.server 8000
```

Then visit `http://localhost:8000/`.

The trophy-card browser geometry regression uses Playwright. Install `playwright`
in the usual Node resolution path, or point `PLAYWRIGHT_MODULE` at a portable
Playwright module directory before running `node tools/test-trophy-card-layout.js`.
For an installed Chromium outside that module's browser cache, also set
`PLAYWRIGHT_EXECUTABLE_PATH` to its executable (no dependency installation is required
when reusing an existing isolated runtime). The quality interaction suite uses the
same variables: `node tools/test-quality-repairs.js`. Run
`node tools/test-quality-content.js` for corrected source identities, review scores,
quotation handling, screenshot descriptions and versioned cover consumers.
`data/gameplay-frame-contract.json` pins the six approved gameplay files, hashes,
slots, dimensions, scene descriptions and screenshot-source identities; both
quality suites check those exact integrations, including modal images and no-JS links.
`python3 tools/test-cover-mattes.py` verifies every exterior plaid pixel against
its recorded Git donor, aspect ratio and accepted complete-front file hashes;
it uses only the Python standard library. `--legacy` intentionally replays the
rejected black-backed files and must fail. Neither mode grants visual acceptance.
`data/non-achievement-copy-corrections.json` records exact authorized attribution
changes against the trophy synchronizer's frozen non-achievement-copy baseline;
all other list copy remains protected by that regression.
The optional `--stress` mode checks readable text after font enlargement and a
longer challenge; it does not require trophy cards to retain identical heights
when future copy exceeds the current catalog reserve.

---

## Contributing

The site is maintained by club leadership, but trophy submissions, screenshots, fan art, and game nominations all flow through [Discord](https://discord.gg/2qv6qQbw4A). If you spot a bug or a broken link, open an issue or PR.

---

## Monthly Update Process

This is the **default scope** for rolling the site over to a new month. Every step below is exercised by default — including the prior-month results pass and image generation. Skip a step only when the maintainer explicitly overrides.

### Inputs to gather first

- Next month's game: title, slug, platform/version
- Trophies: name, tier (gold/silver/bronze + any bonus), requirement, and a short Courier New catchphrase per trophy
- Calendar windows (default: **1–16 play / 16–23 discuss / 24–end vote**)
- Group event date (default: **the first Saturday strictly after the 16th** — never the boundary day)
- Speech bubble copy for the home hero
- Prior month's trophy results (who earned what)
- Cinema Toast Crunch film(s) for the month, if any

### Files to create

- `games/<year>-<month>-<slug>.html` — full game page (info, where-to-play, about, trivia, reception, trophies, speedruns, soundtrack, video, screenshots, sources)
- `trophies/trophy-<slug>-{gold,silver,beatgame,...}.html` — one per trophy
- `images/covers/<slug>.png` — 800×800, dark red plaid background (`rgb(68, 16, 26)`), box art centered at ~90%
- `images/home/<slug>-banner.jpg` — representative in-game screenshot for the home hero
- `images/screenshots/<slug>-1.jpg` … `-4.jpg` — pulled from PSXDataCenter or platform equivalent
- `images/video/<slug>-playthrough.jpg` — YouTube `hqdefault.jpg` for the spotlight video
- `images/trophies/trophy-<slug>-{gold,silver,beatgame,...}.png` — 800×800 with tier-colored gradient frame and Courier New nameplate

### Files to update every month

- `index.html` — hero banner + speech bubble, sidebar calendar, upcoming events, stat strip, top-players list, and the **RetroRGB news fallback** (refresh the static `#retro-news-feed` items to current RetroRGB posts — the client-side fetch has a baked-in fallback that otherwise goes stale)
- `game-of-the-month.html` — add the new month's card to the current year grid
- **`games/*.html` navigation — ALL pages, not just the new one** — rebuild every monthly game page's `game-nav`: complete the dropdown with the new game and repoint Next/Latest so "Latest" is the newest game (see the nav invariant in **Consistency rules**)
- `trophy-challenges.html` — append new trophies; bump prior-month rarity bars
- `leaderboards.html` and `hall-of-fame.html` — apply prior month's earned trophies
- `games/<previous-month>.html` — month stats and per-trophy winners. **Stats are winners-only** (we do not track non-winning participants): Players = distinct trophy winners, Trophies Earned = total wins, Challenges Cleared = trophies-with-a-winner / total trophies, Trophy Rate = `round(wins ÷ (players × challenges) × 100)`. Set "Other Participants" to "All participants earned trophies this month!" whenever there's ≥1 winner.
- `trophies/trophy-<previous-month>-*.html` — rarity tier/percentage and holder list (rarity formula in **Consistency rules** below).
- `users/user-<member>.html` — for every member who earned a trophy, keep the **whole** profile in sync, not just the headline stats: rank badge (= Hall of Fame rank), points, trophy counts, tier bar, milestones, crown jewel, trophy collection, games played, heatmap cell, timeline, personal-best spotlights (Gold Rate, Best Month, streak), **plus the "vs Club Average" (h2h) bars, the "Rarity Breakdown" buckets, and the "Closest Rival" card**. Those last three drift silently if skipped — they are NOT optional.
- `sitemap.xml` — add new URLs and bump `lastmod` on changed files

### Consistency rules (checked by `node tools/audit.js`)

Site-wide invariants — keep them true by construction. **Run `node tools/audit.js` from the repo root before committing a rollover** — it's a fast, dependency-free checker that fails on any broken invariant below (rarity tiers, profile Rarity Breakdowns, nav dropdowns + "Latest" links, member count, missing images, broken internal links, each profile's points/rank vs the trophy holder lists, and elapsed heatmap months still marked `heat-future`). If you *intentionally* change an invariant, update the script and this list in the same commit. (Not yet auto-checked: whether an *active* heatmap month shows the correct medal colour — verify that by hand.)

Run `node tools/test-speedruns.js` when changing game-page speedrun markup or its audit. Every ordinary monthly and bonus game page requires a populated `#section-speedruns.game-speedruns` section: each `.speedrun-card` has a nonempty category, an exact numeric time, and an identifiable named runner. Approximate times and generic placeholders such as Community Best, Community estimate, TBD, or Unknown fail the audit. The only current exception is the multi-game event `games/2025-june-gamecube-on-switch-online.html`; any future exception requires specific source evidence and documentation rather than a broad exemption. These checks establish local completeness and shape, not external factual proof, and perform no network requests.

New or repaired speedrun sections use `data-speedrun-verified="true"`. They also include a visible `<time class="speedrun-checked" datetime="YYYY-MM-DD">` with a real calendar date and, in every card, a `speedrun-run-link` to the individual `https://www.speedrun.com/<game>/runs/<id>` record with `target="_blank"`, `rel="noopener noreferrer"`, and visible text “View verified run”. Legacy named-record sections remain accepted without that marker; future templates should include it.

- **Member count / rarity denominator:** the club currently has **28 active members**. Every trophy rarity % is `round(holders ÷ 28 × 100)`, and every "N of NN members" / "out of NN club members" string uses **28** — on trophy pages, `trophy-challenges.html`, AND each profile's crown-jewel + "Rarest Trophy" spotlight cards. When membership changes, **recompute every rarity figure** and update this number here (and the `DENOM` constant in `tools/audit.js`).
- **Rarity tiers:** a trophy's rarity *tier* is a pure function of its holder count — **Legendary** ≤10% · **Rare** 11–20% · **Uncommon** 21–40% · **Common** >40% (0 holders = **Unclaimed**). On every trophy page the tier label, the `tcase-rarity-<tier>` CSS class, and the `N of 28 members (X%)` stat must all agree; and each profile's **Rarity Breakdown** buckets that member's trophies by these same tiers. Use **"Legendary"** everywhere — never the legacy "Ultra Rare". (This scheme is enforced by `tools/audit.js`; change the thresholds there + here together.)
- **Points:** `gold×10 + silver×5 + bronze×1` (bonus = 1), identical on every leaderboard / Hall of Fame / index / profile row.
- **Cross-file agreement:** a member's gold/silver/bronze/points/rank are identical across their profile, the yearly leaderboards, the Hall of Fame, the index top-players, and the trophy holder lists; per-year sums equal the all-time Hall of Fame totals; the profile rank badge equals the Hall of Fame rank.
- **Profile analytics panels** ("vs Club Average", "Rarity Breakdown", "Closest Rival") reflect current totals and the **recomputed club averages** every month — not stale snapshots.
- **Activity heatmaps tick forward:** every rollover, the just-elapsed month becomes an activity class (if the member earned a trophy) or **`heat-empty`** — titled, e.g. `title="May 2026"` — if they didn't. It is **never `heat-future`**; only genuinely-future months stay `heat-future`. Refresh the other silently-drifting per-profile spotlights the same pass: **Gold Rate**, the **current-streak badge** (a gap resets it to 1 — distinct from the "Longest Streak" historical best), and any **"Latest Trophy"** link (must point at the member's most recent award — including on `leaderboards.html`).
- **Game-page navigation is site-wide:** every monthly game page carries the full `game-nav` — a dropdown listing **all** monthly games, plus First / Previous / Next / **Latest** links, where "Latest" points at the newest game. Rebuild these on **all** pages every rollover, not just the new one — otherwise old pages keep a stale "Latest" and short dropdowns (exactly the drift the July 2026 audit found). Bonus pages keep their simpler "Back to Home / Past Games" nav.
- **Closest Rival card** is **points-based**: the rival is the member nearest in total points, *excluding exact-point ties* (tie on distance → pick the higher-pointed member). The card shows a gold/silver/bronze medal table comparing the **profile owner** (labelled with their own display name — never "You") against the rival, plus a points-gap badge reading `+N Ahead` / `-N Behind` / `Even`. Because earning a trophy shifts the points ladder, **rebuild every member's rival card** whenever standings change, not just the earner's — a single award can re-pair several members. Mandos's stripped-down profile has no rival card (or h2h panel) and is excluded from these refreshes.
- **Game month-stats are winners-only** (see the games bullet above).
- **Award-month attribution:** credit all trophy tiers belonging to a bonus game to the **first calendar month of its scheduled window**, not the closing or reporting month. Ordinary monthly games use their scheduled month. Apply consistently to holder labels, collections, timelines, heatmaps, month aggregates, Best Month, streaks, and yearly accounting. This is an attribution month, not a claimed completion day; preserve any separately supplied actual timestamp. Apply to current and future awards without bulk redating unrelated historical records. **Catch-up awards** recorded during December's Catch-Up Mania are credited to that December (holder label `Dec YYYY`), whatever the game's original month or bonus window, and each one is recorded in `data/catch-up-YYYY.json`.

### Asset generation conventions

All visual updates must pass [the artwork acceptance contract](docs/art-acceptance.md) before publication. It requires authentic complete retail-case artwork, the exact existing plaid canvas rather than a recreated pattern, a full consumer/reference census, desktop/tablet/phone pixel inspection, accurate provenance, and independent acceptance bound to the final files. A passing structural audit or decoded PNG is not a substitute.

- Cover and trophy art are produced with `sharp` (Node). The reference scripts live under `C:\tmp\cover-fmt\` during the rollover and can be re-run if a swap is needed.
- Trophy frame uses a tier-themed gradient (gold / silver / bronze) with subtle noise, dark nameplate, Courier New all-caps text.
- Home hero image is wrapped in a CRT scanline + vignette + diagonal-glare overlay (see `.hero-banner-crt` styles).

### Override discipline

Don't trim scope on your own initiative. If a section feels uncertain (review scores for an obscure import, speedrun data, soundtrack credits), flag the placeholders for the maintainer to verify rather than dropping the section. Only skip a step if the maintainer says so.

### Trophy requirement catalog

Trophy objective copy has one canonical source: `data/trophy-requirements.json`. During a monthly update, add each new trophy definition ID and its polished, imperative, sentence-case requirement to that catalog. Preserve every gameplay condition, number, proof requirement, and competitive rule.

After editing the catalog or adding trophy presentations, regenerate the static HTML and verify that no surface has drifted:

```sh
node tools/sync-trophy-cards.js --write
node tools/sync-trophy-cards.js --check
node tools/test-trophy-cards.js
```

The synchronizer manages visible CHALLENGE plates on detail cases, game and index plaques, profile collections, timelines, crown jewels, and rarest-trophy spotlights. Leaderboard latest-trophy links remain text-only. Do not hand-edit generated requirement text or challenge plates; update the catalog and rerun the synchronizer.

### Bonus games

Occasionally we run a **bonus game** alongside the regular monthly pick — usually triggered by a real-world hook (a new official release, a notable anniversary, a Nintendo announcement). Bonus games run on an extended window that doesn't have to align with month boundaries, and they share the site's framework but use a few distinct conventions:

- **Slug**: `games/<year>-bonus-<slug>.html` (e.g. `games/2026-bonus-star-fox-2.html`).
- **Game page**: same template as monthly picks — but the hero's date pill becomes a `bonus-badge` ("⭐ Bonus Game · Date Range") and the game-nav at the top/bottom replaces prev/next monthly chaining with simple "Back to Home / Past Games" links.
- **Trophies**: don't fabricate — if the maintainer hasn't supplied trophy info yet, render the `trophy-tbd-card` placeholder in the achievements section and log a follow-up so the trophies can be added later.
- **Home page**: insert the `bonus-callout` strip immediately after the main monthly hero on `index.html`. It's visually subordinate to the monthly pick.
- **Archive**: add the entry to a dedicated **Bonus Games** subsection on `game-of-the-month.html` — never mix bonus games into the monthly grid for that year.
- **Sitemap**: add the bonus URL alongside the regular monthly URL.
- **Stat strip / leaderboards / hall of fame**: bonus games do not contribute to the games count or trophy counts until trophies are defined and earned. Don't bump those numbers on bonus rollout.

### Annual Catch-Up Mania (December)

Every December the club skips a new game of the month and reopens every past trophy. That month's update differs from a normal rollover:

- **No new game page.** Game navigation stays unchanged ("Latest" remains November's pick) and the stat-strip game count does not move. Never put the event page under `games/`: `tools/audit.js` treats every `games/YYYY-<word>-*.html` file as a monthly game.
- **Event hub:** `catch-up-mania-YYYY.html` at the site root, with its ledger `data/catch-up-YYYY.json` (`page`, `creditMonth`, `locked`, `records`, `awards`). The counts, claims, unclaimed list and board are generated from the trophy pages, the requirement catalog, the archive and the ledger: run `node tools/build-catch-up-board.js --write`, then `--check`, and `node tools/test-catch-up-board.js`. Never hand-edit the marked `catch-up:*` regions. Hub trophy links use the text-only class `cu-trophy-link`, which `tools/sync-trophy-cards.js` accepts only on `catch-up-mania-YYYY.html`.
- **Home, archive and rules:** catch-up hero and speech bubble, a December calendar (Catch-Up Mania all month, discussion 16–23, vote for January 24–31), the group event on the first Saturday after the 16th, a December event card in the year's archive grid, and the Catch-Up Mania section on `rules.html`. Retire bonus callouts whose windows have ended.
- **Award batches:** confirm every claim against an existing member and trophy before building. For each batch, add the holder entry labelled `Dec YYYY` to the trophy page, append `{member, trophy, batch}` to the ledger, run the full prior-results reconciliation (profiles, rivals, club averages, leaderboards, Hall of Fame, home), regenerate the board, and update the fixed holder inventories in `tools/test-award-reconciliation.js` and `tools/test-trophy-cards.js`. Original games' month stats stay frozen; catch-up winners appear in winner panels marked as catch-up.
- **January 1:** resolve every December heatmap cell before the next daily news run, or `tools/audit.js` and the news publisher fail. Then mark the year's leaderboard final and switch the hub to its recap.
