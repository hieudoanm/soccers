# 03 — User Stories

- **As a football fan**, I want to browse a tournament's squads and
  knockout bracket. _Acceptance:_ `/touraments/<t>/<year>` renders
  groups/standings + interactive bracket.
- **As a fantasy player**, I want to build a squad. _Acceptance:_
  `/fantasy/` offers formations and match tracking.
- **As a data analyst**, I want to reproduce a blog analysis. _Acceptance:_
  each post links a runnable `.mars` notebook.
- **As a maintainer**, I want the DB schema documented. _Acceptance:_
  `pnpm --filter @soccers/data dbml` regenerates diagrams.
- **As a researcher**, I want raw data exports. _Acceptance:_
  `export:csv` produces CSVs from SQLite.
