# 04 — Architecture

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

---

## Packages

| Package            | Role                                                                                    |
| ------------------ | --------------------------------------------------------------------------------------- |
| `packages/data`    | `@soccers/data` — Prisma 8 contract, SQLite db, importers, schema diagrams, CSV exports |
| `packages/landing` | Next.js static site — home, blog, tournaments, fantasy                                  |

## Data platform (`packages/data`)

- Prisma 8 contract → `contract.json`/`contract.d.ts` + `dev.db`.
- Importers: `import:football-data`, `import:statsbomb`.
- Exports/diagrams: `export:csv`, `dbml`, `sizes`.
- TypeScript scripts run natively by Node — no transpile.

## Site (`packages/landing`)

- Next.js 16 static export; routes: `/`, `/touraments/*`, `/fantasy`,
  `/blog/*`.
- Blog posts backed by `.mars` notebooks (Mars platform).
- Tournament data + brackets rendered at build time.

## Key decisions

- **Static-first:** all data baked into the static export — no runtime
  server or client fetching.
- **Prisma 8 contract workflow:** schema changes flow through
  `contract emit` + migrations, not hand-edited outputs.
- **Notebook-backed analysis:** every blog claim links a runnable
  `.mars` document for reproducibility.
