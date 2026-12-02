# 01 — Requirements

## Functional requirements

- **FR-1** Ingest football data (football-data + StatsBomb importers)
  into SQLite via Prisma 8.
- **FR-2** Store ~300k matches, 11k+ players with event-level stats,
  standings, competition data across 60+ leagues/tournaments.
- **FR-3** `/touraments/` browser — 11 competitions with per-year
  squads, groups/standings, interactive knockout brackets.
- **FR-4** `/fantasy/` squad builder (formations, match tracking).
- **FR-5** `/blog/` data-analysis posts backed by runnable `.mars`
  notebooks; `/blog/series/` groups posts into series.
- **FR-6** Schema diagrams (DBML → SVG/PNG), CSV exports, size reports.
- **FR-7** Contract emit (`contract.json`/`contract.d.ts`) from the
  Prisma 8 contract.

## Non-functional requirements

- **NFR-1** Node 26.13.1 + pnpm 12.23.0 + Turborepo; `pnpm
typecheck`/`lint`/`test`/`build` green.
- **NFR-2** Scripts in `packages/*/scripts/` are TypeScript run natively
  by Node — no transpile step.
- **NFR-3** Generated artifacts (`contract.json`, `schema.*`, `export/`,
  `dev.db`) come from scripts — edit sources, not outputs.
- **NFR-4** Static export only for the landing site.
