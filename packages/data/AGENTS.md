# AGENTS.md — packages/data

Prisma 8 data platform. Guidance for agents working in `packages/data`.

## Structure

- `src/prisma/contract.prisma` — data contract; generated `contract.json`/`contract.d.ts`.
- `schema/schema.{dbml,svg,png}` — regenerated diagrams.
- `scripts/` — TypeScript importers/ exporters run by `node`.
- `dev.db` — SQLite database (gitignored, `DATABASE_URL` in `.env`).
- `export/`, `import/` — CSV dumps and raw download caches (gitignored).

## Commands

```bash
pnpm prisma contract emit        # contract.prisma -> contract.json/.d.ts
pnpm prisma db update            # apply contract to dev.db
pnpm dbml                        # regenerate schema diagrams
pnpm import:football-data [--leagues E0,SP1] [--seasons N] [--from YYYY] [--to YYYY] [--dry-run]
pnpm import:espn-stats [--leagues eng.1,...] [--from YYYY] [--to YYYY] [--dry-run] [--names]
pnpm import:awards [--dry-run] [--refresh]
pnpm import:statsbomb [--competitions 2,11] [--dry-run]
pnpm export:csv
pnpm sizes
```

## Conventions

- Prisma 8 ORM project (SQLite via `@prisma/orm-sqlite`). Data contract lives in `src/prisma/contract.prisma`; never edit `contract.json` / `contract.d.ts` by hand. Storage names are snake_case via `@map`/`@@map` on every field/model.
- Accessors: ORM lane uses model names and field names (`db.orm.Match`, `externalId`); SQL lane uses storage names (`db.sql.match`, `external_id`).
- Workflow: edit `contract.prisma` → `pnpm prisma contract emit` → `pnpm prisma db update` (or `migration plan` / `db migrate` for migration-based changes) → `pnpm dbml` regenerates all of them (`schema/schema.{dbml,svg,png}` via `scripts/contract-to-dbml.ts`).
- Helper scripts live in `scripts/` and are written in TypeScript (`.ts`), run directly with `node` (Node ≥22.6 type stripping; project uses Node 26).
- Database file: `dev.db` (gitignored), path from `DATABASE_URL` in `.env`.
- Data import: `node scripts/import-football-data.ts [--leagues E0,SP1] [--seasons N] [--from YYYY] [--to YYYY] [--dry-run]` imports football-data.co.uk CSVs — mmz4281 league files plus `/new/<CODE>.csv` single-file countries (ARG, AUT, BRA, CHN, DNK, FIN, IRL, JPN, MEX, NOR, POL, ROU, RUS, SWE, SWZ, USA; league names embedded per row, results+odds only). Idempotent via `Match.externalId`; `pnpm export:csv` dumps all tables to `export/<table>.csv`; raw source downloads and importer caches live under `import/` (gitignored).
- ESPN stats import: `pnpm import:espn-stats [--leagues eng.1,esp.1,...] [--from YYYY] [--to YYYY] [--dry-run] [--names]` enriches existing Match rows with ESPN scoreboard team statistics (possession, shots, shots on target, corners, fouls) into `match_team_stat` for ~30 league slugs. Does not create matches; only fills NULL columns (existing values win). `--names` dumps per-league ESPN↔DB team-name canon diffs for alias tuning. Idempotent via `UNIQUE(match_id, team_id)`.
- Awards import: `pnpm import:awards [--dry-run] [--refresh]` parses Wikipedia wikitext tables (cached under `import/wiki/`) into `award`/`award_winner` — Ballon d'Or (M/F), FIFA World Player, The Best FIFA (player/GK/coach M+W), PFA Player of the Year, European Golden Shoe. Idempotent via `external_id`; player/team/manager names fuzzy-matched.
- StatsBomb import: `pnpm import:statsbomb [--competitions 2,11] [--dry-run]` streams the hudl/open-data repo tarball once (~1.3 GB) and fills player-level tables (Player, MatchLineup, Goal, MatchEvent, PlayerMatchStat, MatchTeamStat xG, Manager, TeamManager, Venue) plus matches/standings for ~24 competitions incl. World Cups, Euros, Champions League. Matches overlapping football-data leagues (E0/SP1/I1/D1/F1) link to existing Match rows by season+teams+date; team names are fuzzy-matched via `normTeamName`, so some fixtures may still duplicate when names differ (e.g. "Man United" vs "Manchester United").

## Validation

`pnpm typecheck` + `pnpm lint` + `pnpm test` pass; `pnpm build` emits
contract + schema artifacts cleanly.
