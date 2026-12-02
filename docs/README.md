# soccers — Product Specification

Product strategy · Functional requirements · Architecture · Data model ·
Delivery roadmap

> This document is the product-strategy source. The normative implementation set
> is [`00`–`12`](#normative-documents). Where this document and the numbered
> documents disagree on implementation detail, the numbered documents govern.

## Normative documents

| #   | Document                                                 | Governs                                           |
| --- | -------------------------------------------------------- | ------------------------------------------------- |
| 00  | [`00-overview.md`](00-overview.md)                       | Product vision and scope                          |
| 01  | [`01-requirements.md`](01-requirements.md)               | Functional/non-functional requirements            |
| 02  | [`02-features.md`](02-features.md)                       | User-visible behaviour                            |
| 03  | [`03-user-stories.md`](03-user-stories.md)               | User goals and acceptance scenarios               |
| 04  | [`04-architecture.md`](04-architecture.md)               | Package boundaries, data platform, site structure |
| 05  | [`05-data-model.md`](05-data-model.md)                   | Prisma schema, SQLite db, import/export pipeline  |
| 06  | [`06-api-specification.md`](06-api-specification.md)     | Package scripts, site routes                      |
| 07  | [`07-ui-ux-design.md`](07-ui-ux-design.md)               | Site UX: tournaments, fantasy, blog               |
| 08  | [`08-tech-stack.md`](08-tech-stack.md)                   | Allowed technologies and dependency policy        |
| 09  | [`09-testing-strategy.md`](09-testing-strategy.md)       | Test layers, fixtures, acceptance criteria        |
| 10  | [`10-implementation-plan.md`](10-implementation-plan.md) | Phased delivery plan                              |
| 11  | [`11-deployment.md`](11-deployment.md)                   | CI, releases, GitHub Pages                        |
| 12  | [`12-operations.md`](12-operations.md)                   | Operations: monitoring, security, rollback        |

---

## 1. Product vision

A historical football/soccer data platform and a blog of
data-analysis notebooks: ~300k matches, 11k+ players with event-level
stats, standings, and competition data across 60+ leagues and
tournaments — stored in SQLite via Prisma 8 and analysed with Mars
notebooks.

## 2. Target users

| Persona      | Primary need                   | Desired outcome                 |
| ------------ | ------------------------------ | ------------------------------- |
| Football fan | Browse tournaments/stats       | `/touraments`, `/fantasy`       |
| Data analyst | Reproducible football analysis | `.mars` notebooks + blog        |
| Researcher   | Query the match database       | `packages/data` (SQLite/Prisma) |

## 3. Scope and priorities

- **P0** — Data platform (importers, SQLite schema, exports), Next.js
  site: tournaments browser, fantasy squad builder, blog/notebooks.
- **P1** — Additional leagues/seasons, richer analytics notebooks.

## 4. Functional requirements

See [`01-requirements.md`](01-requirements.md).

## 5. User journeys

### Journey A — Explore a tournament

1. `/touraments/` → pick competition + year → squads, groups/standings,
   interactive knockout bracket.

### Journey B — Read a data-analysis post

1. `/blog/<slug>` → article backed by a runnable `.mars` notebook →
   reproduce the analysis.

## 6. Application surface

| Surface            | Purpose                                                               |
| ------------------ | --------------------------------------------------------------------- |
| `packages/data`    | Prisma 8 contract, SQLite db, importers, schema diagrams, CSV exports |
| `packages/landing` | Next.js site: home, blog, `/touraments`, `/fantasy`                   |
| `assets/`          | Branding/images                                                       |

## 7. Technical architecture

See [`04-architecture.md`](04-architecture.md) and [`architecture.md`](architecture.md).

## 8. Current implementation status

Data platform + site implemented; ~300k matches / 11k+ players ingested;
11 competition tournament browsers with brackets; fantasy squad builder;
blog series backed by `.mars` notebooks.

## 9. Non-functional requirements

See [`01-requirements.md`](01-requirements.md).

## 10. Design and UX

See [`07-ui-ux-design.md`](07-ui-ux-design.md).

## 11. Testing strategy

See [`09-testing-strategy.md`](09-testing-strategy.md).

## 12. Deployment

See [`11-deployment.md`](11-deployment.md) and [`12-operations.md`](12-operations.md).

## 13. Contributing

See [`CONTRIBUTING.md`](../CONTRIBUTING.md) and [`AGENTS.md`](../AGENTS.md).

## 14. License

See [LICENSE](../LICENSE) (MIT).
