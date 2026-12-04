# 12 — Operations

See [`AGENTS.md`](../AGENTS.md) and `packages/data/AGENTS.md`.

- **Generated artifacts:** `contract.json`/`contract.d.ts`,
  `schema/schema.*`, `export/`, `dev.db` are script outputs — edit
  sources, not outputs.
- **No transpile:** `packages/*/scripts/*.ts` run natively on Node 26 —
  don't add a transpile step.
- **Prisma 8:** contract-based workflow (`contract emit`, `dbml`);
  see the repo's `prisma-8` skill for contract/migration edits.
- **Notebook reproducibility:** blog analyses must stay runnable
  top-to-bottom as `.mars` docs.
- **Rollback:** Pages redeploys from `master`; data regenerates via
  import scripts.

---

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
