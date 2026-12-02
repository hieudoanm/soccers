# 09 — Testing Strategy

- **Workspace gates** — `pnpm typecheck`, `pnpm lint` (prettier check),
  `pnpm test`, `pnpm build` via Turborepo.
- **Data** — importer/export script tests; contract emit verification.
- **Site** — Next.js build must produce static `out/`; route checks.
- **Acceptance:** all turbo tasks green; `/touraments`, `/fantasy`,
  `/blog` render in the static export.
