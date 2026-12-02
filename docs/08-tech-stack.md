# 08 — Tech Stack

| Layer      | Technology                                        |
| ---------- | ------------------------------------------------- |
| Runtime    | Node 26.13.1, pnpm 12.23.0                        |
| Monorepo   | pnpm workspaces + Turborepo                       |
| Data       | Prisma 8 (`@prisma/orm-sqlite`), SQLite           |
| Scripts    | TypeScript run natively by Node (no transpile)    |
| Site       | Next.js 16 static export, React, Tailwind/DaisyUI |
| Notebooks  | `.mars` executable docs (Mars platform)           |
| Formatting | Prettier + `prisma contract format`               |
| CI         | GitHub Actions: install→typecheck→lint→test→build |
| Hooks      | Husky + lint-staged + commitlint                  |
