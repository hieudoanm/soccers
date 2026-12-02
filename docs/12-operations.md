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
