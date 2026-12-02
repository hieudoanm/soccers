# Architecture — soccers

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
