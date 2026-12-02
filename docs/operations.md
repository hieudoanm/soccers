# Operations — soccers

## Commands

```bash
pnpm install
pnpm typecheck && pnpm lint && pnpm test && pnpm build   # turbo gates
pnpm --filter @soccers/data contract:emit
pnpm --filter @soccers/data dbml
pnpm --filter @soccers/data import:football-data
pnpm --filter @soccers/data import:statsbomb
pnpm --filter @soccers/data export:csv
pnpm --filter @soccers/data sizes
```

## Conventions

- Node 26.13.1 + pnpm 12.23.0; TS scripts run natively (no transpile).
- Generated artifacts (`contract.*`, `schema.*`, `export/`, `dev.db`)
  come from scripts — never hand-edit.
- Conventional Commits via commitlint; Husky + lint-staged.
- Prisma 8 contract workflow — see repo `prisma-8` skill for edits.

## Debugging

- Data issues: re-run the relevant importer; check `dev.db` contents.
- Schema issues: `contract:emit` + `dbml` to regenerate artifacts.
- Site issues: `pnpm --filter <landing> dev` → `/soccers`.
