---
title: Bayer Leverkusen 2023–24
description:
  "This notebook looks back at **Bayer Leverkusen**'s 2023–24 season through the
  lens of the Soccers match database."
author: hieudoan
date: '2026-11-28T20:17'
tags:
  [
    'a-look-back',
    'clubs',
    'Bayer Leverkusen',
    'season review',
    'match data',
    'Soccers',
  ]
---

# Bayer Leverkusen 2023–24

## Abstract

This notebook looks back at **Bayer Leverkusen**'s 2023–24 season through the
lens of the Soccers match database. the season ended a 120-year wait for a first
Bundesliga title, with the club going unbeaten through the league campaign.
Every number below — the record, the competition splits, the home/away divide
and the points progression — is recomputed live from `matches.csv`, so the
analysis reflects exactly what the database records rather than a hand-checked
narrative.

**Keywords:** Bayer Leverkusen, season review, match data, Soccers

## Contents

- Methods
- Results
  - Data loading and match context
  - Season record
  - Home and away
  - Match-by-match results
  - Points progression
- Discussion
- Conclusion

## Introduction

Season reviews are a staple of football writing, but they are usually assembled
from memory and secondary sources. Here the season is reconstructed fixture by
fixture from a structured match database, which makes the exercise reproducible:
change the data and every table updates. The club's name appears in the database
under more than one spelling across eras and data providers, so the loader
matches a small set of known variants and excludes competitions that are not the
senior men's game.

## Methods

Match data were extracted from the Soccers football database (`packages/data`)
as the `matches.csv` snapshot. A fixture counts toward the club's season when
the club appears as either side, the match falls in the stated season, and the
competition is not excluded (for example, reserve or women's fixtures that share
the club's name). For each match the opponent, venue, goals for and against, and
result (win, draw or loss) were recorded. Points follow the standard 3/1/0 rule.
All tables and the chart are computed directly from the extracted rows inside
this notebook.

## Results

All figures and tables below are computed directly from the extracted match
data. The first code cell loads `data/matches.csv` and keeps only the fixtures
belonging to the club in the season under study; if the database holds no
matches for that season, the remaining cells will say so rather than fail.

```rust

use polars::prelude::*;
use std::collections::BTreeMap;

fn col_str(df: &DataFrame, name: &str) -> Vec<String> {
    let c = df.column(name).unwrap().clone().cast(&DataType::String).unwrap();
    c.str().unwrap().iter().map(|o| o.unwrap_or("").to_string()).collect()
}
fn col_i64(df: &DataFrame, name: &str) -> Vec<i64> {
    let c = df.column(name).unwrap().clone().cast(&DataType::Int64).unwrap();
    c.i64().unwrap().iter().map(|o| o.unwrap_or(0)).collect()
}

// ---- match extraction: every recorded fixture for the club in the season ----
let matches = LazyCsvReader::new("data/matches.csv")
    .finish()
    .expect("failed to open data/matches.csv")
    .collect()
    .expect("collect matches.csv failed");
let wanted_names = ["Bayer Leverkusen"];
let season = "2023";
let skip_leagues = ["Frauen Bundesliga"];
let date_v = col_str(&matches, "date");
let season_v = col_str(&matches, "season");
let league_v = col_str(&matches, "league");
let home_v = col_str(&matches, "home");
let away_v = col_str(&matches, "away");
let hg_v = col_i64(&matches, "hg");
let ag_v = col_i64(&matches, "ag");
let mut club_rows: Vec<(String, String, String, String, i64, i64)> = Vec::new();
for i in 0..matches.height() {
    if season_v[i] != season { continue; }
    if skip_leagues.iter().any(|s| league_v[i] == *s) { continue; }
    let is_home = wanted_names.iter().any(|n| home_v[i] == *n);
    let is_away = wanted_names.iter().any(|n| away_v[i] == *n);
    if is_home == is_away { continue; }
    let (opp, venue, gf, ga) = if is_home {
        (away_v[i].clone(), "H".to_string(), hg_v[i], ag_v[i])
    } else {
        (home_v[i].clone(), "A".to_string(), ag_v[i], hg_v[i])
    };
    club_rows.push((date_v[i].clone(), league_v[i].clone(), opp, venue, gf, ga));
}
club_rows.sort_by(|a, b| a.0.cmp(&b.0));
println!("{} recorded matches for {} in season {}", club_rows.len(), "Bayer Leverkusen", season);
if club_rows.is_empty() {
    println!("No matches found — check team naming and season coverage in matches.csv.");
}
```

```text
47 recorded matches for Bayer Leverkusen in season 2023
()
```

### Season record

The table below aggregates every recorded match for the club in the season,
overall and split by competition.

```rust


// ---- season record: overall and by competition ----
fn tally(rows: &[(String, String, String, String, i64, i64)]) -> (i64, i64, i64, i64, i64, i64) {
    let (mut w, mut d, mut l, mut gf, mut ga) = (0i64, 0i64, 0i64, 0i64, 0i64);
    for r in rows {
        gf += r.4; ga += r.5;
        if r.4 > r.5 { w += 1 } else if r.4 == r.5 { d += 1 } else { l += 1 }
    }
    (w, d, l, gf, ga, w * 3 + d)
}
fn result_of(gf: i64, ga: i64) -> &'static str {
    if gf > ga { "W" } else if gf == ga { "D" } else { "L" }
}

let mut comp_map: BTreeMap<String, Vec<(String, String, String, String, i64, i64)>> = BTreeMap::new();
for r in club_rows.iter() {
    comp_map.entry(r.1.clone()).or_default().push(r.clone());
}
let mut table: Vec<Vec<String>> = Vec::new();
for (comp, rows) in comp_map.iter() {
    let (w, d, l, gf, ga, pts) = tally(rows);
    table.push(vec![
        comp.clone(),
        rows.len().to_string(),
        format!("{}-{}-{}", w, d, l),
        format!("{}-{}", gf, ga),
        format!("{:+}", gf - ga),
        pts.to_string(),
    ]);
}
let (w, d, l, gf, ga, pts) = tally(&club_rows);
table.push(vec![
    "ALL".to_string(), club_rows.len().to_string(),
    format!("{}-{}-{}", w, d, l), format!("{}-{}", gf, ga),
    format!("{:+}", gf - ga), pts.to_string(),
]);
let headers = ["competition", "P", "W-D-L", "GF-GA", "GD", "pts"];
mars_table(&headers, &table);
```

```text
47 recorded matches for Bayer Leverkusen in season 2023
```

| competition        | P   | W-D-L  | GF-GA  | GD  | pts |
| ------------------ | --- | ------ | ------ | --- | --- |
| German Bundesliga  | 34  | 28-6-0 | 89-24  | +65 | 90  |
| UEFA Europa League | 13  | 9-3-1  | 31-13  | +18 | 30  |
| ALL                | 47  | 37-9-1 | 120-37 | +83 | 120 |

### Home and away

Splitting the same fixtures by venue tests whether the season's record was built
at home, on the road, or both.

```rust


// ---- home and away splits ----
let home_rows: Vec<_> = club_rows.iter().filter(|r| r.3 == "H").cloned().collect();
let away_rows: Vec<_> = club_rows.iter().filter(|r| r.3 == "A").cloned().collect();
let mut ha: Vec<Vec<String>> = Vec::new();
for (label, rows) in [("Home", &home_rows), ("Away", &away_rows)] {
    let (w, d, l, gf, ga, pts) = tally(rows);
    ha.push(vec![
        label.to_string(), rows.len().to_string(),
        format!("{}-{}-{}", w, d, l), format!("{}-{}", gf, ga),
        format!("{:+}", gf - ga), pts.to_string(),
    ]);
}
let ha_headers = ["venue", "P", "W-D-L", "GF-GA", "GD", "pts"];
mars_table(&ha_headers, &ha);
```

```text
47 recorded matches for Bayer Leverkusen in season 2023
```

| competition        | P   | W-D-L  | GF-GA  | GD  | pts |
| ------------------ | --- | ------ | ------ | --- | --- |
| German Bundesliga  | 34  | 28-6-0 | 89-24  | +65 | 90  |
| UEFA Europa League | 13  | 9-3-1  | 31-13  | +18 | 30  |
| ALL                | 47  | 37-9-1 | 120-37 | +83 | 120 |

| venue | P   | W-D-L  | GF-GA | GD  | pts |
| ----- | --- | ------ | ----- | --- | --- |
| Home  | 23  | 19-4-0 | 68-17 | +51 | 61  |
| Away  | 24  | 18-5-1 | 52-20 | +32 | 59  |

### Match-by-match results

Every recorded fixture in chronological order, with the opponent, venue and
outcome.

```rust


// ---- match-by-match results, chronological ----
let mut res: Vec<Vec<String>> = Vec::new();
for r in club_rows.iter() {
    res.push(vec![
        r.0.clone(), r.1.clone(), r.2.clone(),
        r.3.clone(), format!("{}-{}", r.4, r.5),
        result_of(r.4, r.5).to_string(),
    ]);
}
let res_headers = ["date", "competition", "opponent", "venue", "score", "result"];
mars_table(&res_headers, &res);
```

```text
47 recorded matches for Bayer Leverkusen in season 2023
```

| competition        | P   | W-D-L  | GF-GA  | GD  | pts |
| ------------------ | --- | ------ | ------ | --- | --- |
| German Bundesliga  | 34  | 28-6-0 | 89-24  | +65 | 90  |
| UEFA Europa League | 13  | 9-3-1  | 31-13  | +18 | 30  |
| ALL                | 47  | 37-9-1 | 120-37 | +83 | 120 |

| venue | P   | W-D-L  | GF-GA | GD  | pts |
| ----- | --- | ------ | ----- | --- | --- |
| Home  | 23  | 19-4-0 | 68-17 | +51 | 61  |
| Away  | 24  | 18-5-1 | 52-20 | +32 | 59  |

| date       | competition        | opponent                 | venue | score | result |
| ---------- | ------------------ | ------------------------ | ----- | ----- | ------ |
| 2023-08-19 | German Bundesliga  | RB Leipzig               | H     | 3-2   | W      |
| 2023-08-26 | German Bundesliga  | Borussia Mönchengladbach | A     | 3-0   | W      |
| 2023-09-02 | German Bundesliga  | Darmstadt 98             | H     | 5-1   | W      |
| 2023-09-15 | German Bundesliga  | Bayern Munich            | A     | 2-2   | D      |
| 2023-09-21 | UEFA Europa League | BK Häcken                | H     | 4-0   | W      |
| 2023-09-24 | German Bundesliga  | Heidenheim               | H     | 4-1   | W      |
| 2023-09-30 | German Bundesliga  | FSV Mainz 05             | A     | 3-0   | W      |
| 2023-10-05 | UEFA Europa League | Molde                    | A     | 2-1   | W      |
| 2023-10-08 | German Bundesliga  | FC Koln                  | H     | 3-0   | W      |
| 2023-10-21 | German Bundesliga  | Wolfsburg                | A     | 2-1   | W      |
| 2023-10-26 | UEFA Europa League | FK Qarabag               | H     | 5-1   | W      |
| 2023-10-29 | German Bundesliga  | Freiburg                 | H     | 2-1   | W      |
| 2023-11-04 | German Bundesliga  | Hoffenheim               | A     | 3-2   | W      |
| 2023-11-09 | UEFA Europa League | FK Qarabag               | A     | 1-0   | W      |
| 2023-11-12 | German Bundesliga  | Union Berlin             | H     | 4-0   | W      |
| 2023-11-25 | German Bundesliga  | Werder Bremen            | A     | 3-0   | W      |
| 2023-11-30 | UEFA Europa League | BK Häcken                | A     | 2-0   | W      |
| 2023-12-03 | German Bundesliga  | Borussia Dortmund        | H     | 1-1   | D      |
| 2023-12-10 | German Bundesliga  | Stuttgart                | A     | 1-1   | D      |
| 2023-12-14 | UEFA Europa League | Molde                    | H     | 5-1   | W      |
| 2023-12-17 | German Bundesliga  | Eintracht Frankfurt      | H     | 3-0   | W      |
| 2023-12-20 | German Bundesliga  | Bochum                   | H     | 4-0   | W      |
| 2024-01-13 | German Bundesliga  | Augsburg                 | A     | 1-0   | W      |
| 2024-01-20 | German Bundesliga  | RB Leipzig               | A     | 3-2   | W      |
| 2024-01-27 | German Bundesliga  | Borussia Mönchengladbach | H     | 0-0   | D      |
| 2024-02-03 | German Bundesliga  | Darmstadt 98             | A     | 2-0   | W      |
| 2024-02-10 | German Bundesliga  | Bayern Munich            | H     | 3-0   | W      |
| 2024-02-17 | German Bundesliga  | Heidenheim               | A     | 2-1   | W      |
| 2024-02-23 | German Bundesliga  | FSV Mainz 05             | H     | 2-1   | W      |
| 2024-03-03 | German Bundesliga  | FC Koln                  | A     | 2-0   | W      |
| 2024-03-07 | UEFA Europa League | FK Qarabag               | A     | 2-2   | D      |
| 2024-03-10 | German Bundesliga  | Wolfsburg                | H     | 2-0   | W      |
| 2024-03-14 | UEFA Europa League | FK Qarabag               | H     | 3-2   | W      |
| 2024-03-17 | German Bundesliga  | Freiburg                 | A     | 3-2   | W      |
| 2024-03-30 | German Bundesliga  | Hoffenheim               | H     | 2-1   | W      |
| 2024-04-06 | German Bundesliga  | Union Berlin             | A     | 1-0   | W      |
| 2024-04-11 | UEFA Europa League | West Ham United          | H     | 2-0   | W      |
| 2024-04-14 | German Bundesliga  | Werder Bremen            | H     | 5-0   | W      |
| 2024-04-18 | UEFA Europa League | West Ham United          | A     | 1-1   | D      |
| 2024-04-21 | German Bundesliga  | Borussia Dortmund        | A     | 1-1   | D      |
| 2024-04-27 | German Bundesliga  | Stuttgart                | H     | 2-2   | D      |
| 2024-05-02 | UEFA Europa League | AS Roma                  | A     | 2-0   | W      |
| 2024-05-05 | German Bundesliga  | Eintracht Frankfurt      | A     | 5-1   | W      |
| 2024-05-09 | UEFA Europa League | AS Roma                  | H     | 2-2   | D      |
| 2024-05-12 | German Bundesliga  | Bochum                   | A     | 5-0   | W      |
| 2024-05-18 | German Bundesliga  | Augsburg                 | H     | 2-1   | W      |
| 2024-05-22 | UEFA Europa League | Atalanta                 | A     | 0-3   | L      |

### Points progression

Cumulative points after each recorded match, with markers coloured by result
(green win, black draw, red loss).

```rust


// ---- cumulative points progression ----
use plotters::prelude::*;

if !club_rows.is_empty() {
    let n = club_rows.len();
    let mut cum = vec![0i64; n];
    let mut pts = 0i64;
    for (i, r) in club_rows.iter().enumerate() {
        pts += if r.4 > r.5 { 3 } else if r.4 == r.5 { 1 } else { 0 };
        cum[i] = pts;
    }
    let ymax = *cum.last().unwrap() as f64 * 1.1 + 1.0;
    let figure = plotters::evcxr::evcxr_figure((760, 400), |root| {
        root.fill(&WHITE)?;
        let mut chart = ChartBuilder::on(&root)
            .caption("Cumulative points after each recorded match", ("sans-serif", 16))
            .margin(30)
            .x_label_area_size(30)
            .y_label_area_size(40)
            .build_cartesian_2d(-0.5..(n as f64 - 0.5), 0.0..ymax)?;
        chart.configure_mesh()
            .y_desc("points")
            .x_desc("match number (chronological)")
            .draw()?;
        chart.draw_series(
            club_rows.iter().enumerate().map(|(i, r)| {
                let color = if r.4 > r.5 { &GREEN } else if r.4 == r.5 { &BLACK } else { &RED };
                Circle::new((i as f64, cum[i] as f64), 3, color.filled())
            }),
        )?;
        chart.draw_series(LineSeries::new(
            cum.iter().enumerate().map(|(i, p)| (i as f64, *p as f64)),
            &BLUE,
        ))?;
        Ok(())
    });
    figure.evcxr_display();
} else {
    println!("No recorded matches — nothing to chart.");
}
```

```text
47 recorded matches for Bayer Leverkusen in season 2023
()
```

| competition        | P   | W-D-L  | GF-GA  | GD  | pts |
| ------------------ | --- | ------ | ------ | --- | --- |
| German Bundesliga  | 34  | 28-6-0 | 89-24  | +65 | 90  |
| UEFA Europa League | 13  | 9-3-1  | 31-13  | +18 | 30  |
| ALL                | 47  | 37-9-1 | 120-37 | +83 | 120 |

| venue | P   | W-D-L  | GF-GA | GD  | pts |
| ----- | --- | ------ | ----- | --- | --- |
| Home  | 23  | 19-4-0 | 68-17 | +51 | 61  |
| Away  | 24  | 18-5-1 | 52-20 | +32 | 59  |

| date       | competition        | opponent                 | venue | score | result |
| ---------- | ------------------ | ------------------------ | ----- | ----- | ------ |
| 2023-08-19 | German Bundesliga  | RB Leipzig               | H     | 3-2   | W      |
| 2023-08-26 | German Bundesliga  | Borussia Mönchengladbach | A     | 3-0   | W      |
| 2023-09-02 | German Bundesliga  | Darmstadt 98             | H     | 5-1   | W      |
| 2023-09-15 | German Bundesliga  | Bayern Munich            | A     | 2-2   | D      |
| 2023-09-21 | UEFA Europa League | BK Häcken                | H     | 4-0   | W      |
| 2023-09-24 | German Bundesliga  | Heidenheim               | H     | 4-1   | W      |
| 2023-09-30 | German Bundesliga  | FSV Mainz 05             | A     | 3-0   | W      |
| 2023-10-05 | UEFA Europa League | Molde                    | A     | 2-1   | W      |
| 2023-10-08 | German Bundesliga  | FC Koln                  | H     | 3-0   | W      |
| 2023-10-21 | German Bundesliga  | Wolfsburg                | A     | 2-1   | W      |
| 2023-10-26 | UEFA Europa League | FK Qarabag               | H     | 5-1   | W      |
| 2023-10-29 | German Bundesliga  | Freiburg                 | H     | 2-1   | W      |
| 2023-11-04 | German Bundesliga  | Hoffenheim               | A     | 3-2   | W      |
| 2023-11-09 | UEFA Europa League | FK Qarabag               | A     | 1-0   | W      |
| 2023-11-12 | German Bundesliga  | Union Berlin             | H     | 4-0   | W      |
| 2023-11-25 | German Bundesliga  | Werder Bremen            | A     | 3-0   | W      |
| 2023-11-30 | UEFA Europa League | BK Häcken                | A     | 2-0   | W      |
| 2023-12-03 | German Bundesliga  | Borussia Dortmund        | H     | 1-1   | D      |
| 2023-12-10 | German Bundesliga  | Stuttgart                | A     | 1-1   | D      |
| 2023-12-14 | UEFA Europa League | Molde                    | H     | 5-1   | W      |
| 2023-12-17 | German Bundesliga  | Eintracht Frankfurt      | H     | 3-0   | W      |
| 2023-12-20 | German Bundesliga  | Bochum                   | H     | 4-0   | W      |
| 2024-01-13 | German Bundesliga  | Augsburg                 | A     | 1-0   | W      |
| 2024-01-20 | German Bundesliga  | RB Leipzig               | A     | 3-2   | W      |
| 2024-01-27 | German Bundesliga  | Borussia Mönchengladbach | H     | 0-0   | D      |
| 2024-02-03 | German Bundesliga  | Darmstadt 98             | A     | 2-0   | W      |
| 2024-02-10 | German Bundesliga  | Bayern Munich            | H     | 3-0   | W      |
| 2024-02-17 | German Bundesliga  | Heidenheim               | A     | 2-1   | W      |
| 2024-02-23 | German Bundesliga  | FSV Mainz 05             | H     | 2-1   | W      |
| 2024-03-03 | German Bundesliga  | FC Koln                  | A     | 2-0   | W      |
| 2024-03-07 | UEFA Europa League | FK Qarabag               | A     | 2-2   | D      |
| 2024-03-10 | German Bundesliga  | Wolfsburg                | H     | 2-0   | W      |
| 2024-03-14 | UEFA Europa League | FK Qarabag               | H     | 3-2   | W      |
| 2024-03-17 | German Bundesliga  | Freiburg                 | A     | 3-2   | W      |
| 2024-03-30 | German Bundesliga  | Hoffenheim               | H     | 2-1   | W      |
| 2024-04-06 | German Bundesliga  | Union Berlin             | A     | 1-0   | W      |
| 2024-04-11 | UEFA Europa League | West Ham United          | H     | 2-0   | W      |
| 2024-04-14 | German Bundesliga  | Werder Bremen            | H     | 5-0   | W      |
| 2024-04-18 | UEFA Europa League | West Ham United          | A     | 1-1   | D      |
| 2024-04-21 | German Bundesliga  | Borussia Dortmund        | A     | 1-1   | D      |
| 2024-04-27 | German Bundesliga  | Stuttgart                | H     | 2-2   | D      |
| 2024-05-02 | UEFA Europa League | AS Roma                  | A     | 2-0   | W      |
| 2024-05-05 | German Bundesliga  | Eintracht Frankfurt      | A     | 5-1   | W      |
| 2024-05-09 | UEFA Europa League | AS Roma                  | H     | 2-2   | D      |
| 2024-05-12 | German Bundesliga  | Bochum                   | A     | 5-0   | W      |
| 2024-05-18 | German Bundesliga  | Augsburg                 | H     | 2-1   | W      |
| 2024-05-22 | UEFA Europa League | Atalanta                 | A     | 0-3   | L      |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzYwIiBoZWlnaHQ9IjQwMCIgdmlld0JveD0iMCAwIDc2MCA0MDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3NjAiIGhlaWdodD0iNDAwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzgwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTIuOTAzMjI1ODA2NDUxNjE0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KQ3VtdWxhdGl2ZSBwb2ludHMgYWZ0ZXIgZWFjaCByZWNvcmRlZCBtYXRjaAo8L3RleHQ+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMzOSIgeDI9IjcwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijc3IiB5MT0iMzM5IiB4Mj0iNzciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iODQiIHkxPSIzMzkiIHgyPSI4NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI5MSIgeTE9IjMzOSIgeDI9IjkxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijk4IiB5MT0iMzM5IiB4Mj0iOTgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTA1IiB5MT0iMzM5IiB4Mj0iMTA1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjExMiIgeTE9IjMzOSIgeDI9IjExMiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMTkiIHkxPSIzMzkiIHgyPSIxMTkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTI2IiB5MT0iMzM5IiB4Mj0iMTI2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEzMyIgeTE9IjMzOSIgeDI9IjEzMyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNDAiIHkxPSIzMzkiIHgyPSIxNDAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTQ3IiB5MT0iMzM5IiB4Mj0iMTQ3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE1NCIgeTE9IjMzOSIgeDI9IjE1NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNjEiIHkxPSIzMzkiIHgyPSIxNjEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTY4IiB5MT0iMzM5IiB4Mj0iMTY4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE3NSIgeTE9IjMzOSIgeDI9IjE3NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxODIiIHkxPSIzMzkiIHgyPSIxODIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTg5IiB5MT0iMzM5IiB4Mj0iMTg5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE5NiIgeTE9IjMzOSIgeDI9IjE5NiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMDMiIHkxPSIzMzkiIHgyPSIyMDMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjEwIiB5MT0iMzM5IiB4Mj0iMjEwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIxNyIgeTE9IjMzOSIgeDI9IjIxNyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMjQiIHkxPSIzMzkiIHgyPSIyMjQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjMxIiB5MT0iMzM5IiB4Mj0iMjMxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIzOCIgeTE9IjMzOSIgeDI9IjIzOCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNDUiIHkxPSIzMzkiIHgyPSIyNDUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjUyIiB5MT0iMzM5IiB4Mj0iMjUyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI1OSIgeTE9IjMzOSIgeDI9IjI1OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNjYiIHkxPSIzMzkiIHgyPSIyNjYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjczIiB5MT0iMzM5IiB4Mj0iMjczIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI4MCIgeTE9IjMzOSIgeDI9IjI4MCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyODciIHkxPSIzMzkiIHgyPSIyODciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjk0IiB5MT0iMzM5IiB4Mj0iMjk0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMwMSIgeTE9IjMzOSIgeDI9IjMwMSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMDgiIHkxPSIzMzkiIHgyPSIzMDgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzE1IiB5MT0iMzM5IiB4Mj0iMzE1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMyMiIgeTE9IjMzOSIgeDI9IjMyMiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMjkiIHkxPSIzMzkiIHgyPSIzMjkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzM2IiB5MT0iMzM5IiB4Mj0iMzM2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM0MyIgeTE9IjMzOSIgeDI9IjM0MyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNTAiIHkxPSIzMzkiIHgyPSIzNTAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzU3IiB5MT0iMzM5IiB4Mj0iMzU3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM2NCIgeTE9IjMzOSIgeDI9IjM2NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNzEiIHkxPSIzMzkiIHgyPSIzNzEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzc4IiB5MT0iMzM5IiB4Mj0iMzc4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM4NSIgeTE9IjMzOSIgeDI9IjM4NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzOTIiIHkxPSIzMzkiIHgyPSIzOTIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzk5IiB5MT0iMzM5IiB4Mj0iMzk5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQwNiIgeTE9IjMzOSIgeDI9IjQwNiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MTMiIHkxPSIzMzkiIHgyPSI0MTMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDIwIiB5MT0iMzM5IiB4Mj0iNDIwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQyNyIgeTE9IjMzOSIgeDI9IjQyNyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MzQiIHkxPSIzMzkiIHgyPSI0MzQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDQxIiB5MT0iMzM5IiB4Mj0iNDQxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ0OCIgeTE9IjMzOSIgeDI9IjQ0OCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NTUiIHkxPSIzMzkiIHgyPSI0NTUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDYyIiB5MT0iMzM5IiB4Mj0iNDYyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ2OSIgeTE9IjMzOSIgeDI9IjQ2OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NzYiIHkxPSIzMzkiIHgyPSI0NzYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDgzIiB5MT0iMzM5IiB4Mj0iNDgzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ5MCIgeTE9IjMzOSIgeDI9IjQ5MCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0OTciIHkxPSIzMzkiIHgyPSI0OTciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTA0IiB5MT0iMzM5IiB4Mj0iNTA0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUxMSIgeTE9IjMzOSIgeDI9IjUxMSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MTgiIHkxPSIzMzkiIHgyPSI1MTgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTI1IiB5MT0iMzM5IiB4Mj0iNTI1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzMiIgeTE9IjMzOSIgeDI9IjUzMiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MzkiIHkxPSIzMzkiIHgyPSI1MzkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTQ2IiB5MT0iMzM5IiB4Mj0iNTQ2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1MyIgeTE9IjMzOSIgeDI9IjU1MyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NjAiIHkxPSIzMzkiIHgyPSI1NjAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTY3IiB5MT0iMzM5IiB4Mj0iNTY3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU3NCIgeTE9IjMzOSIgeDI9IjU3NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1ODEiIHkxPSIzMzkiIHgyPSI1ODEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTg4IiB5MT0iMzM5IiB4Mj0iNTg4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU5NSIgeTE9IjMzOSIgeDI9IjU5NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MDIiIHkxPSIzMzkiIHgyPSI2MDIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjA5IiB5MT0iMzM5IiB4Mj0iNjA5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYxNiIgeTE9IjMzOSIgeDI9IjYxNiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MjMiIHkxPSIzMzkiIHgyPSI2MjMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjMwIiB5MT0iMzM5IiB4Mj0iNjMwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYzNyIgeTE9IjMzOSIgeDI9IjYzNyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NDQiIHkxPSIzMzkiIHgyPSI2NDQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUxIiB5MT0iMzM5IiB4Mj0iNjUxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1OCIgeTE9IjMzOSIgeDI9IjY1OCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NjUiIHkxPSIzMzkiIHgyPSI2NjUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjcyIiB5MT0iMzM5IiB4Mj0iNjcyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY3OSIgeTE9IjMzOSIgeDI9IjY3OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2ODYiIHkxPSIzMzkiIHgyPSI2ODYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjkzIiB5MT0iMzM5IiB4Mj0iNjkzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwMCIgeTE9IjMzOSIgeDI9IjcwMCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MDciIHkxPSIzMzkiIHgyPSI3MDciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzE0IiB5MT0iMzM5IiB4Mj0iNzE0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcyMSIgeTE9IjMzOSIgeDI9IjcyMSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MjkiIHkxPSIzMzkiIHgyPSI3MjkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMzkiIHgyPSI3MjkiIHkyPSIzMzkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzM1IiB4Mj0iNzI5IiB5Mj0iMzM1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMzMSIgeDI9IjcyOSIgeTI9IjMzMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMjciIHgyPSI3MjkiIHkyPSIzMjciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzIyIiB4Mj0iNzI5IiB5Mj0iMzIyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxOCIgeDI9IjcyOSIgeTI9IjMxOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTQiIHgyPSI3MjkiIHkyPSIzMTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzA5IiB4Mj0iNzI5IiB5Mj0iMzA5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwNSIgeDI9IjcyOSIgeTI9IjMwNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMDEiIHgyPSI3MjkiIHkyPSIzMDEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjk2IiB4Mj0iNzI5IiB5Mj0iMjk2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI5MiIgeDI9IjcyOSIgeTI9IjI5MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODgiIHgyPSI3MjkiIHkyPSIyODgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjgzIiB4Mj0iNzI5IiB5Mj0iMjgzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3OSIgeDI9IjcyOSIgeTI9IjI3OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzUiIHgyPSI3MjkiIHkyPSIyNzUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjcwIiB4Mj0iNzI5IiB5Mj0iMjcwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2NiIgeDI9IjcyOSIgeTI9IjI2NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjIiIHgyPSI3MjkiIHkyPSIyNjIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjU3IiB4Mj0iNzI5IiB5Mj0iMjU3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI1MyIgeDI9IjcyOSIgeTI9IjI1MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNDkiIHgyPSI3MjkiIHkyPSIyNDkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQ1IiB4Mj0iNzI5IiB5Mj0iMjQ1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0MCIgeDI9IjcyOSIgeTI9IjI0MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzYiIHgyPSI3MjkiIHkyPSIyMzYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjMyIiB4Mj0iNzI5IiB5Mj0iMjMyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIyNyIgeDI9IjcyOSIgeTI9IjIyNyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjMiIHgyPSI3MjkiIHkyPSIyMjMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjE5IiB4Mj0iNzI5IiB5Mj0iMjE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxNCIgeDI9IjcyOSIgeTI9IjIxNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTAiIHgyPSI3MjkiIHkyPSIyMTAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjA2IiB4Mj0iNzI5IiB5Mj0iMjA2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwMSIgeDI9IjcyOSIgeTI9IjIwMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxOTciIHgyPSI3MjkiIHkyPSIxOTciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTkzIiB4Mj0iNzI5IiB5Mj0iMTkzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4OCIgeDI9IjcyOSIgeTI9IjE4OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxODQiIHgyPSI3MjkiIHkyPSIxODQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTgwIiB4Mj0iNzI5IiB5Mj0iMTgwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE3NSIgeDI9IjcyOSIgeTI9IjE3NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzEiIHgyPSI3MjkiIHkyPSIxNzEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTY3IiB4Mj0iNzI5IiB5Mj0iMTY3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE2MyIgeDI9IjcyOSIgeTI9IjE2MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTgiIHgyPSI3MjkiIHkyPSIxNTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTU0IiB4Mj0iNzI5IiB5Mj0iMTU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1MCIgeDI9IjcyOSIgeTI9IjE1MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDUiIHgyPSI3MjkiIHkyPSIxNDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQxIiB4Mj0iNzI5IiB5Mj0iMTQxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzNyIgeDI9IjcyOSIgeTI9IjEzNyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzIiIHgyPSI3MjkiIHkyPSIxMzIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTI4IiB4Mj0iNzI5IiB5Mj0iMTI4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyNCIgeDI9IjcyOSIgeTI9IjEyNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMTkiIHgyPSI3MjkiIHkyPSIxMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTE1IiB4Mj0iNzI5IiB5Mj0iMTE1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjExMSIgeDI9IjcyOSIgeTI9IjExMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDYiIHgyPSI3MjkiIHkyPSIxMDYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTAyIiB4Mj0iNzI5IiB5Mj0iMTAyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijk4IiB4Mj0iNzI5IiB5Mj0iOTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTMiIHgyPSI3MjkiIHkyPSI5MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4OSIgeDI9IjcyOSIgeTI9Ijg5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijg1IiB4Mj0iNzI5IiB5Mj0iODUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODEiIHgyPSI3MjkiIHkyPSI4MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI3NiIgeDI9IjcyOSIgeTI9Ijc2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjcyIiB4Mj0iNzI5IiB5Mj0iNzIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjgiIHgyPSI3MjkiIHkyPSI2OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2MyIgeDI9IjcyOSIgeTI9IjYzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjU5IiB4Mj0iNzI5IiB5Mj0iNTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNTUiIHgyPSI3MjkiIHkyPSI1NSIvPgo8dGV4dCB4PSIzMCIgeT0iMTk2IiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiB0cmFuc2Zvcm09InJvdGF0ZSgyNzAsIDMwLCAxOTYpIj4KcG9pbnRzCjwvdGV4dD4KPHRleHQgeD0iNDAwIiB5PSIzNzAiIGR5PSItMC41ZXgiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgptYXRjaCBudW1iZXIgKGNocm9ub2xvZ2ljYWwpCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijc3IiB5MT0iMzM5IiB4Mj0iNzciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTQ3IiB5MT0iMzM5IiB4Mj0iMTQ3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIxNyIgeTE9IjMzOSIgeDI9IjIxNyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyODciIHkxPSIzMzkiIHgyPSIyODciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzU3IiB5MT0iMzM5IiB4Mj0iMzU3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQyNyIgeTE9IjMzOSIgeDI9IjQyNyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0OTciIHkxPSIzMzkiIHgyPSI0OTciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTY3IiB5MT0iMzM5IiB4Mj0iNTY3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYzNyIgeTE9IjMzOSIgeDI9IjYzNyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MDciIHkxPSIzMzkiIHgyPSI3MDciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMzkiIHgyPSI3MjkiIHkyPSIzMzkiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjk2IiB4Mj0iNzI5IiB5Mj0iMjk2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI1MyIgeDI9IjcyOSIgeTI9IjI1MyIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTAiIHgyPSI3MjkiIHkyPSIyMTAiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTY3IiB4Mj0iNzI5IiB5Mj0iMTY3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyNCIgeDI9IjcyOSIgeTI9IjEyNCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4MSIgeDI9IjcyOSIgeTI9IjgxIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2OSw1MiA2OSwzMzkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIzMzkiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwzMzkgNjksMzM5ICIvPgo8dGV4dCB4PSI2MCIgeT0iMjk2IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDI5NiA2OSwyOTYgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyNTMiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjQwLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjUzIDY5LDI1MyAiLz4KPHRleHQgeD0iNjAiIHk9IjIxMCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KNjAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwyMTAgNjksMjEwICIvPgo8dGV4dCB4PSI2MCIgeT0iMTY3IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgo4MC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDE2NyA2OSwxNjcgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxMjQiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEwMC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDEyNCA2OSwxMjQgIi8+Cjx0ZXh0IHg9IjYwIiB5PSI4MSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMTIwLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsODEgNjksODEgIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI3MCwzNDAgNzI5LDM0MCAiLz4KPHRleHQgeD0iNzciIHk9IjM1MCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI3NywzNDAgNzcsMzQ1ICIvPgo8dGV4dCB4PSIxNDciIHk9IjM1MCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjUuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIxNDcsMzQwIDE0NywzNDUgIi8+Cjx0ZXh0IHg9IjIxNyIgeT0iMzUwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMTAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIyMTcsMzQwIDIxNywzNDUgIi8+Cjx0ZXh0IHg9IjI4NyIgeT0iMzUwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMTUuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIyODcsMzQwIDI4NywzNDUgIi8+Cjx0ZXh0IHg9IjM1NyIgeT0iMzUwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIzNTcsMzQwIDM1NywzNDUgIi8+Cjx0ZXh0IHg9IjQyNyIgeT0iMzUwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjUuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0MjcsMzQwIDQyNywzNDUgIi8+Cjx0ZXh0IHg9IjQ5NyIgeT0iMzUwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMzAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0OTcsMzQwIDQ5NywzNDUgIi8+Cjx0ZXh0IHg9IjU2NyIgeT0iMzUwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMzUuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1NjcsMzQwIDU2NywzNDUgIi8+Cjx0ZXh0IHg9IjYzNyIgeT0iMzUwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KNDAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2MzcsMzQwIDYzNywzNDUgIi8+Cjx0ZXh0IHg9IjcwNyIgeT0iMzUwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KNDUuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI3MDcsMzQwIDcwNywzNDUgIi8+CjxjaXJjbGUgY3g9Ijc3IiBjeT0iMzMzIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI5MSIgY3k9IjMyNyIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTA1IiBjeT0iMzIwIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIxMTkiIGN5PSIzMTgiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjEzMyIgY3k9IjMxMSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTQ3IiBjeT0iMzA1IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIxNjEiIGN5PSIyOTgiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjE3NSIgY3k9IjI5MiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTg5IiBjeT0iMjg2IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyMDMiIGN5PSIyNzkiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjIxNyIgY3k9IjI3MyIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMjMxIiBjeT0iMjY2IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyNDUiIGN5PSIyNjAiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjI1OSIgY3k9IjI1MyIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMjczIiBjeT0iMjQ3IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyODciIGN5PSIyNDAiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjMwMSIgY3k9IjIzNCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMzE1IiBjeT0iMjMyIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIzMjkiIGN5PSIyMjkiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjM0MyIgY3k9IjIyMyIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMzU3IiBjeT0iMjE2IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIzNzEiIGN5PSIyMTAiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjM4NSIgY3k9IjIwNCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMzk5IiBjeT0iMTk3IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI0MTMiIGN5PSIxOTUiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjQyNyIgY3k9IjE4OCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDQxIiBjeT0iMTgyIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI0NTUiIGN5PSIxNzUiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjQ2OSIgY3k9IjE2OSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDgzIiBjeT0iMTYzIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI0OTciIGN5PSIxNjAiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjUxMSIgY3k9IjE1NCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNTI1IiBjeT0iMTQ3IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI1MzkiIGN5PSIxNDEiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjU1MyIgY3k9IjEzNCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNTY3IiBjeT0iMTI4IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI1ODEiIGN5PSIxMjIiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjU5NSIgY3k9IjExNSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNjA5IiBjeT0iMTEzIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI2MjMiIGN5PSIxMTEiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjYzNyIgY3k9IjEwOSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNjUxIiBjeT0iMTAyIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI2NjUiIGN5PSI5NiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNjc5IiBjeT0iOTMiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjY5MyIgY3k9Ijg3IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI3MDciIGN5PSI4MSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNzIxIiBjeT0iODEiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwRkYiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI3NywzMzMgOTEsMzI3IDEwNSwzMjAgMTE5LDMxOCAxMzMsMzExIDE0NywzMDUgMTYxLDI5OCAxNzUsMjkyIDE4OSwyODYgMjAzLDI3OSAyMTcsMjczIDIzMSwyNjYgMjQ1LDI2MCAyNTksMjUzIDI3MywyNDcgMjg3LDI0MCAzMDEsMjM0IDMxNSwyMzIgMzI5LDIyOSAzNDMsMjIzIDM1NywyMTYgMzcxLDIxMCAzODUsMjA0IDM5OSwxOTcgNDEzLDE5NSA0MjcsMTg4IDQ0MSwxODIgNDU1LDE3NSA0NjksMTY5IDQ4MywxNjMgNDk3LDE2MCA1MTEsMTU0IDUyNSwxNDcgNTM5LDE0MSA1NTMsMTM0IDU2NywxMjggNTgxLDEyMiA1OTUsMTE1IDYwOSwxMTMgNjIzLDExMSA2MzcsMTA5IDY1MSwxMDIgNjY1LDk2IDY3OSw5MyA2OTMsODcgNzA3LDgxIDcyMSw4MSAiLz4KPC9zdmc+)

## Discussion

Leverkusen's 2023–24 season is the great Bundesliga story of the decade: Xabi
Alonso's side went through the entire league campaign without defeat to take the
title. The club's name also appears in the women's Bundesliga and in a duplicate
domestic dataset under a short spelling; the loader matches only the full senior
name and excludes the women's competition, so each fixture is counted once. The
men's Bundesliga and European coverage looks solid, so the tables should
faithfully capture an unbeaten league season — a rare feat worth examining
fixture by fixture.

## Conclusion

An unbeaten champions-elect season, documented match by match — the rarest kind
of record the data can verify.
