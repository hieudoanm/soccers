# 00 — Overview

Product vision and scope for `soccers`.

- **What it is:** a historical football data platform + analysis blog —
  ~300k matches, 11k+ players with event-level stats across 60+ leagues
  in SQLite (Prisma 8), surfaced through a Next.js site with tournament
  browsers, a fantasy squad builder, and Mars-notebook-backed blog posts.
- **Why it exists:** make football data explorable and analyzable —
  browse competitions, build squads, reproduce data stories.
- **Surfaces:** `packages/data` (data platform), `packages/landing`
  (Next.js site), `.mars` notebooks, `assets/`.
- **Scope boundary:** static-export site — no server runtime; data lives
  in the repo's SQLite db + generated exports.
