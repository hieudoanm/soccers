# soccers

[![CI](https://github.com/hieudoanm/soccers/actions/workflows/ci.yaml/badge.svg?branch=master)](https://github.com/hieudoanm/soccers/actions/workflows/ci.yaml?branch=master) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Topics: `football`, `soccer`, `sqlite`, `prisma`, `open-data`, `data-analysis`, `mars`

**soccers** — a historical football/soccer data platform and a blog of
data-analysis notebooks: **~300k matches**, 11k+ players with event-level
stats, standings, and competition data across 60+ leagues and tournaments —
all stored in SQLite via Prisma 8, and analysed with
[Mars](https://github.com/hieudoanm/mars) notebooks.

[Live site](https://hieudoanm.github.io/soccers) · [Technical docs](./AGENTS.md)

![soccers — Every match. Every stat. One database.](assets/branding/png/og.png)

## Features

| Feature                | Route                           | What it does                                                                                                                                                                                                                                                                              |
| ---------------------- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Tournaments**        | `/touraments/`                  | Tournament browser — 11 competitions (World Cup, Euros, Copa América, AFCON, AFC, ASEAN, CONCACAF, Premier League, La Liga, Bundesliga, Champions League) with per-year squads, groups/standings, and interactive knockout brackets at `/touraments/[tournament]/[year]` and `/knock-out` |
| **Fantasy**            | `/fantasy/`                     | Fantasy squad builder (`SquadManager`) — pick formations and track matches                                                                                                                                                                                                                |
| **Blog**               | `/blog/`                        | Football data-analysis posts, each backed by a runnable `.mars` notebook                                                                                                                                                                                                                  |
| **Series**             | `/blog/series/`                 | Posts grouped into Match Analysis, Management, and Record Books series                                                                                                                                                                                                                    |
| **Home Advantage**     | `/blog/home-advantage/`         | Home vs away win rates across 301k matches — the modern parity trend                                                                                                                                                                                                                      |
| **Win Streaks**        | `/blog/win-streaks/`            | How rare is five-in-a-row? 4,110 streaks ≥5 — Celtic's 25 is the record                                                                                                                                                                                                                   |
| **Two-Goal Lead**      | `/blog/two-goal-lead/`          | Is 2–0 the most dangerous lead? Goal-by-goal replay of 3,703 matches                                                                                                                                                                                                                      |
| **Comebacks**          | `/blog/comebacks/`              | Who erases deficits? 57% trail, 10.5% recover, zero 3+-goal comebacks                                                                                                                                                                                                                     |
| **Underdogs**          | `/blog/underdogs/`              | Elo sweep over 301k matches — who beats stronger opponents?                                                                                                                                                                                                                               |
| **Dying Minutes**      | `/blog/late-goals/`             | 23% of all goals arrive after minute 76                                                                                                                                                                                                                                                   |
| **Away Days**          | `/blog/away-day/`               | Home/away win-rate splits — Meppen's +38pt gap is the extreme                                                                                                                                                                                                                             |
| **Opening Goal**       | `/blog/opening-goal/`           | Scoring first wins 71.2% — best protectors and recoverers                                                                                                                                                                                                                                 |
| **Draw Specialists**   | `/blog/draw-specialists/`       | Marseille draws 45% of the time — who are the draw merchants?                                                                                                                                                                                                                             |
| **Fixture Congestion** | `/blog/fixture-congestion/`     | Does short rest hurt? The effect is real but marginal                                                                                                                                                                                                                                     |
| **New Manager Bounce** | `/blog/manager-change/`         | 43 EPL managerial changes — the bounce is real but oversold                                                                                                                                                                                                                               |
| **Best Debut Season**  | `/blog/manager-debut/`          | 80 first seasons ranked vs club expectations — pre-season hires win                                                                                                                                                                                                                       |
| **Attack vs Defence**  | `/blog/attack-vs-defence/`      | 33 EPL seasons — attack predicts position better; titles go to balanced teams                                                                                                                                                                                                             |
| **Unbeaten Seasons**   | `/blog/unbeaten-seasons/`       | 10 unbeaten team-seasons in 592 league-seasons — a gradient tail, not a special category                                                                                                                                                                                                  |
| **Possession**         | `/blog/possession/`             | 111k matches with ESPN stats — possession predicts winning at ρ=0.12; shots do it twice as well                                                                                                                                                                                           |
| **Corners**            | `/blog/corners/`                | 166k matches — corner share predicts winning at ρ=0.05 in the EPL; a team marker, not a match winner                                                                                                                                                                                      |
| **Blown Leads**        | `/blog/blown-leads/`            | 1,004 league-seasons — an 8-point lead blows 36% of the time; 20+ never has                                                                                                                                                                                                               |
| **Greatest Escapes**   | `/blog/greatest-escapes/`       | 4,744 bottom-three team-seasons with ≤10 left — 37% escape; 1-game escapes live in 10-team leagues                                                                                                                                                                                        |
| **First Half Table**   | `/blog/first-half-table/`       | 897 league-seasons — the mid-season leader wins 57% of titles; halfway table predicts final at ρ=0.84                                                                                                                                                                                     |
| **Title Defences**     | `/blog/title-defences/`         | 947 title defences — only 25% retain; Salzburg and Bayern own the record at 11 straight                                                                                                                                                                                                   |
| **Substitutions**      | `/blog/substitutions/`          | 24.7k sub events — 75% arrive after minute 60; early subs mirror the scoreboard, not the result                                                                                                                                                                                           |
| **Clean Sheets**       | `/blog/clean-sheets/`           | 15.7k team-seasons — Olympiakos' 73.5% is the record; −GA/game predicts points better than CS%                                                                                                                                                                                            |
| **Record Books**       | `/blog/best-of-premier-league/` | 20 "Best of" competitions — league titles, tournament records, unbeaten sides, top scorers                                                                                                                                                                                                |

## Monorepo layout

```text
.
├── .github/workflows/ci.yaml   # typecheck → lint → test → build
├── assets/                     # branding SVG/PNG sources + sync scripts
├── packages/
│   ├── data/                   # @soccers/data — Prisma 8 data platform
│   │   ├── src/prisma/         # contract.prisma + emitted contract.{json,d.ts}
│   │   ├── scripts/            # import-football-data, import-statsbomb,
│   │   │                       # export-csv, contract-to-dbml, file-sizes
│   │   ├── schema/             # generated schema.dbml/.svg/.png diagrams
│   │   ├── export/              # generated CSV exports
│   │   ├── import/               # raw source downloads & importer caches (gitignored)
│   │   └── dev.db              # SQLite database (gitignored, reproducible)
│   └── landing/                # @soccers/landing — Next.js site (static export)
│       ├── md/posts/           # blog post sources (Markdown + front matter)
│       ├── mars/posts/         # .mars notebooks that produce the analyses
│       │   └── football-analysis/  # data/*.csv exports (gitignored)
│       ├── src/app/            # App Router: /, /blog (+series, search), /fantasy,
│       │                       # /touraments (+[tournament]/[year]/knock-out)
│       ├── src/components/     # atoms/molecules/organisms/templates (blog, tournaments)
│       ├── src/data/touraments/ # per-tournament, per-year data (club + international)
│       └── out/                # static export for GitHub Pages
├── AGENTS.md                   # technical reference for contributors/agents
└── turbo.json                  # task graph and cache outputs
```

## Data platform

`packages/data` is a **Prisma 8** project: `contract.prisma` is the source of
truth, `prisma contract emit` produces typed `db.orm` / `db.sql` accessors,
and `dev.db` is a plain SQLite file (~178 MB, fully reproducible).

- **ORM lane:** `db.orm.Match`, `db.sql.match` — model names in the ORM,
  snake_case storage names (`@@map`/`@map`) in SQL.
- **Schema diagram:** `pnpm dbml` regenerates `schema/schema.{dbml,svg,png}`.
- **Browse the data:** `pnpm db` opens `sqlite3 dev.db`;
  `pnpm db:web` serves it read-only in Datasette at `localhost:8001`.
- **CSV export:** `pnpm export:csv` dumps every table to `export/`.

### Data sources

- **football-data.co.uk** — results, stats, and standings for 20+ European
  leagues (1993–present) plus 16 single-file countries (ARG, AUT, BRA, CHN,
  DNK, FIN, IRL, JPN, MEX, NOR, POL, ROU, RUS, SWE, SWZ, USA).
- **StatsBomb open data** — event-level JSON (passes, shots, cards,
  substitutions, lineups) for World Cups, Euros, Champions League, and
  domestic leagues back to 1958; streamed once from the repo tarball.

| Table                                                   | Rows (approx.) | Contents                                            |
| ------------------------------------------------------- | -------------- | --------------------------------------------------- |
| `match`                                                 | 301,353        | Fixtures, scores, dates, status                     |
| `match_team_stat`                                       | 257,030        | Shots, shots on target, corners, fouls, cards, xG   |
| `player_match_stat`                                     | 152,133        | Per-player goals, assists, xG, passes, duels, cards |
| `match_lineup`                                          | 152,133        | Starting XI + subs per match                        |
| `goal`                                                  | 11,328         | Goals with minute, type, assist                     |
| `match_event`                                           | 29,297         | Cards, substitutions, injuries                      |
| `standing`                                              | 16,064         | Computed league tables                              |
| `player` / `team`                                       | 11,794 / 808   | Squad lists and club metadata                       |
| `manager`/`venue`/`referee`/`country`/`league`/`season` | —              | Reference data                                      |
| `transfer`, `injury`                                    | 0              | No free historical source yet                       |

## Analysis notebooks

Every blog post is generated from a **Mars notebook** (`.mars`, Rust
runtime) living next to its exported Markdown:

```text
mars/posts/record-books/best-of-premier-league.mars   # the analysis
mars/posts/record-books/best-of-premier-league.md     # exported output
md/posts/record-books/best-of-premier-league.md       # blog source
```

Posts are organised into **series** by directory — `match-analysis`,
`management`, and `record-books` — surfaced at `/blog/series` (series
metadata lives in `src/lib/series-meta.ts`).

Outside the blog, the site ships two interactive sections:

- **Tournaments** (`/touraments/` — note the spelling) — a browser for 11
  competitions backed by typed per-year datasets in `src/data/touraments/`
  (`club/` and `international/`). Each `/touraments/[tournament]/[year]` page
  renders squads and groups/standings; `/knock-out` renders an interactive
  bracket (`components/templates/touraments/`).
- **Fantasy** (`/fantasy/`) — the `SquadManager` organism: a fantasy squad
  builder UI for picking formations and tracking matches.

Workflow: edit cells → `mars notebook run <file>.mars` (~1 min; deps are
pinned in notebook `cargo_lock`) → `mars notebook export <file>.mars md
<file>.md` → copy into `md/posts/` with front matter. Notebooks use
**polars** (CSV → lazy group-bys), **ndarray** (trend statistics), and
**plotters** (SVG charts rendered inline as `data:` URIs). Goal-timing
analyses run on the StatsBomb subset (~3,700 matches with event data);
result-only analyses cover all 301k matches.

To regenerate the analysis inputs from `dev.db`:

```bash
cd packages/data
sqlite3 -header -csv dev.db "SELECT ..." > ../landing/mars/posts/data/matches_full.csv
```

(see each notebook's intro cell for the exact query)

## Get Started

Requirements: Node **26.13.1** (see `.nvmrc`) and pnpm **12**.

```bash
pnpm install
pnpm dev          # http://localhost:3000
```

Root scripts fan out through Turborepo:

| Command          | Description                                               |
| ---------------- | --------------------------------------------------------- |
| `pnpm dev`       | Development server                                        |
| `pnpm build`     | Production build; static export in `packages/landing/out` |
| `pnpm lint`      | ESLint across the workspace                               |
| `pnpm typecheck` | `tsc --noEmit` across the workspace                       |
| `pnpm test`      | Vitest unit tests (80% coverage thresholds)               |
| `pnpm format`    | Prettier + `prisma contract format`                       |

```bash
pnpm --filter @soccers/data db         # sqlite3 shell on dev.db
pnpm --filter @soccers/data db:web     # Datasette browser UI on :8001
pnpm --filter @soccers/data import:football-data   # football-data.co.uk importer
pnpm --filter @soccers/data import:statsbomb       # StatsBomb open-data importer (~7 min)
pnpm --filter @soccers/data sizes                  # CSV/DB file sizes
```

## Adding a blog post

Drop a `.md` file into `packages/landing/md/posts/` — the top-level
directory becomes the post's **series** (see `/blog/series`); files at
the root are uncategorised. Front matter:

```markdown
---
title: 'Post title'
description: 'One-line summary'
author: 'hieudoan'
date: '2026-11-25T09:30'
order: 13
tags: ['football', 'analysis']
---

Post body in Markdown (GFM tables supported, fenced code is highlighted).
```

For a data-driven post, create the `.mars` notebook under
`mars/posts/<series>/`, run it, export to `.md`, then copy it into
`md/posts/` and prepend the front matter.

## Deployment

`.github/workflows/ci.yaml` runs on every push and pull request to
`master`: checkout → pnpm install → `pnpm typecheck` → `pnpm lint` →
`pnpm test` → `pnpm build`.

The landing builds with `BASE_PATH=/soccers` and `output: 'export'`,
producing `packages/landing/out`, which is deployed to GitHub Pages at
`https://hieudoanm.github.io/soccers`. Set **Settings → Pages → Source**
to **GitHub Actions** once; the workflow cannot configure that itself.

## Contributing

`pnpm typecheck`, `pnpm lint`, and `pnpm test` must pass before a change is
done; keep diffs minimal. Data-platform conventions live in
[`packages/data/AGENTS.md`](packages/data/AGENTS.md) — see
[`AGENTS.md`](AGENTS.md) and [`CONTRIBUTING.md`](CONTRIBUTING.md).

## License

MIT — see [LICENSE](./LICENSE).
