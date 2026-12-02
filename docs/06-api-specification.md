# 06 — API Specification

`soccers` is a static site + data package — no owned HTTP API.

## Package scripts (`@soccers/data`)

- `contract:emit` — Prisma contract → `contract.json`/`contract.d.ts`.
- `dbml` — schema → DBML diagrams (SVG/PNG).
- `import:football-data`, `import:statsbomb` — ingest sources.
- `export:csv` — SQLite → CSV exports.
- `sizes` — database size report.

## Site routes

`/` home, `/touraments/` + `/touraments/[tournament]/[year]` +
`/knock-out`, `/fantasy/`, `/blog/` + `/blog/series/` + post slugs.
