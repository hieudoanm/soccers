# 04 — Architecture

See [`architecture.md`](architecture.md) for details.

- **`packages/data`** (`@soccers/data`) — Prisma 8 contract + SQLite
  (`dev.db`), importers (football-data, StatsBomb), migrations,
  `export/` CSVs, schema diagrams; TypeScript scripts run natively by
  Node.
- **`packages/landing`** — Next.js static-export site: marketing home,
  blog (Markdown + `.mars` notebooks), `/touraments` browser,
  `/fantasy` squad builder.
- **Toolchain** — pnpm workspaces + Turborepo; Node runs TS scripts
  directly (no transpile).

## Data flow

```
external sources ──► packages/data importers ──► SQLite (Prisma 8)
                            │ contract emit / dbml / export:csv
                            ▼
              schema.* diagrams + CSV exports + dev.db
                            │ consumed at build time
                            ▼
              packages/landing static site → GitHub Pages
```
