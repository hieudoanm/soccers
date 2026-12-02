# 11 — Deployment

- **Site:** `packages/landing` static export → GitHub Pages at
  `/soccers`.
- **Data:** `dev.db` + generated exports live in the repo; importers run
  locally via package scripts.
- **CI:** `.github/workflows` runs install → typecheck → lint → test →
  build; Pages deploy on `master`.
