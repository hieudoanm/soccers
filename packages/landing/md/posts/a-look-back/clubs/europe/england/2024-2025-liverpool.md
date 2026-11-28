---
title: Liverpool 2024–25
description:
  "This notebook looks back at **Liverpool**'s 2024–25 season through the lens
  of the Soccers match database."
author: hieudoan
date: '2026-11-28T20:17'
tags:
  [
    'a-look-back',
    'clubs',
    'Liverpool',
    'season review',
    'match data',
    'Soccers',
  ]
---

# Liverpool 2024–25

## Abstract

This notebook looks back at **Liverpool**'s 2024–25 season through the lens of
the Soccers match database. the season Liverpool ended a 35-year league title
drought under Arne Slot. Every number below — the record, the competition
splits, the home/away divide and the points progression — is recomputed live
from `matches.csv`, so the analysis reflects exactly what the database records
rather than a hand-checked narrative.

**Keywords:** Liverpool, season review, match data, Soccers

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
change the data and every table updates. The club appears in the database under
a single senior men's name for this season; the women's side uses a distinct
spelling and is naturally excluded.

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
let wanted_names = ["Liverpool"];
let season = "2024";
let skip_leagues: [&str; 0] = [];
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
println!("{} recorded matches for {} in season {}", club_rows.len(), "Liverpool", season);
if club_rows.is_empty() {
    println!("No matches found — check team naming and season coverage in matches.csv.");
}
```

```text
48 recorded matches for Liverpool in season 2024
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
48 recorded matches for Liverpool in season 2024
```

| competition            | P   | W-D-L  | GF-GA  | GD  | pts |
| ---------------------- | --- | ------ | ------ | --- | --- |
| Champions League       | 10  | 8-0-2  | 18-6   | +12 | 24  |
| English Premier League | 38  | 25-9-4 | 86-41  | +45 | 84  |
| ALL                    | 48  | 33-9-6 | 104-47 | +57 | 108 |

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
48 recorded matches for Liverpool in season 2024
```

| competition            | P   | W-D-L  | GF-GA  | GD  | pts |
| ---------------------- | --- | ------ | ------ | --- | --- |
| Champions League       | 10  | 8-0-2  | 18-6   | +12 | 24  |
| English Premier League | 38  | 25-9-4 | 86-41  | +45 | 84  |
| ALL                    | 48  | 33-9-6 | 104-47 | +57 | 108 |

| venue | P   | W-D-L  | GF-GA | GD  | pts |
| ----- | --- | ------ | ----- | --- | --- |
| Home  | 24  | 18-4-2 | 52-18 | +34 | 58  |
| Away  | 24  | 15-5-4 | 52-29 | +23 | 50  |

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
48 recorded matches for Liverpool in season 2024
```

| competition            | P   | W-D-L  | GF-GA  | GD  | pts |
| ---------------------- | --- | ------ | ------ | --- | --- |
| Champions League       | 10  | 8-0-2  | 18-6   | +12 | 24  |
| English Premier League | 38  | 25-9-4 | 86-41  | +45 | 84  |
| ALL                    | 48  | 33-9-6 | 104-47 | +57 | 108 |

| venue | P   | W-D-L  | GF-GA | GD  | pts |
| ----- | --- | ------ | ----- | --- | --- |
| Home  | 24  | 18-4-2 | 52-18 | +34 | 58  |
| Away  | 24  | 15-5-4 | 52-29 | +23 | 50  |

| date       | competition            | opponent            | venue | score | result |
| ---------- | ---------------------- | ------------------- | ----- | ----- | ------ |
| 2024-08-17 | English Premier League | Ipswich             | A     | 2-0   | W      |
| 2024-08-25 | English Premier League | Brentford           | H     | 2-0   | W      |
| 2024-09-01 | English Premier League | Man United          | A     | 3-0   | W      |
| 2024-09-14 | English Premier League | Nott'm Forest       | H     | 0-1   | L      |
| 2024-09-17 | Champions League       | AC Milan            | A     | 3-1   | W      |
| 2024-09-21 | English Premier League | Bournemouth         | H     | 3-0   | W      |
| 2024-09-28 | English Premier League | Wolves              | A     | 2-1   | W      |
| 2024-10-02 | Champions League       | Bologna             | H     | 2-0   | W      |
| 2024-10-05 | English Premier League | Crystal Palace      | A     | 1-0   | W      |
| 2024-10-20 | English Premier League | Chelsea             | H     | 2-1   | W      |
| 2024-10-23 | Champions League       | RB Leipzig          | A     | 1-0   | W      |
| 2024-10-27 | English Premier League | Arsenal             | A     | 2-2   | D      |
| 2024-11-02 | English Premier League | Brighton            | H     | 2-1   | W      |
| 2024-11-05 | Champions League       | Bayer Leverkusen    | H     | 4-0   | W      |
| 2024-11-09 | English Premier League | Aston Villa         | H     | 2-0   | W      |
| 2024-11-24 | English Premier League | Southampton         | A     | 3-2   | W      |
| 2024-11-27 | Champions League       | Real Madrid         | H     | 2-0   | W      |
| 2024-12-01 | English Premier League | Man City            | H     | 2-0   | W      |
| 2024-12-04 | English Premier League | Newcastle           | A     | 3-3   | D      |
| 2024-12-10 | Champions League       | Girona              | A     | 1-0   | W      |
| 2024-12-14 | English Premier League | Fulham              | H     | 2-2   | D      |
| 2024-12-22 | English Premier League | Tottenham           | A     | 6-3   | W      |
| 2024-12-26 | English Premier League | Leicester           | H     | 3-1   | W      |
| 2024-12-29 | English Premier League | West Ham            | A     | 5-0   | W      |
| 2025-01-05 | English Premier League | Man United          | H     | 2-2   | D      |
| 2025-01-14 | English Premier League | Nott'm Forest       | A     | 1-1   | D      |
| 2025-01-18 | English Premier League | Brentford           | A     | 2-0   | W      |
| 2025-01-21 | Champions League       | Lille               | H     | 2-1   | W      |
| 2025-01-25 | English Premier League | Ipswich             | H     | 4-1   | W      |
| 2025-01-29 | Champions League       | PSV Eindhoven       | A     | 2-3   | L      |
| 2025-02-01 | English Premier League | Bournemouth         | A     | 2-0   | W      |
| 2025-02-12 | English Premier League | Everton             | A     | 2-2   | D      |
| 2025-02-16 | English Premier League | Wolves              | H     | 2-1   | W      |
| 2025-02-19 | English Premier League | Aston Villa         | A     | 2-2   | D      |
| 2025-02-23 | English Premier League | Man City            | A     | 2-0   | W      |
| 2025-02-26 | English Premier League | Newcastle           | H     | 2-0   | W      |
| 2025-03-05 | Champions League       | Paris Saint-Germain | A     | 1-0   | W      |
| 2025-03-08 | English Premier League | Southampton         | H     | 3-1   | W      |
| 2025-03-11 | Champions League       | Paris Saint-Germain | H     | 0-1   | L      |
| 2025-04-02 | English Premier League | Everton             | H     | 1-0   | W      |
| 2025-04-06 | English Premier League | Fulham              | A     | 2-3   | L      |
| 2025-04-13 | English Premier League | West Ham            | H     | 2-1   | W      |
| 2025-04-20 | English Premier League | Leicester           | A     | 1-0   | W      |
| 2025-04-27 | English Premier League | Tottenham           | H     | 5-1   | W      |
| 2025-05-04 | English Premier League | Chelsea             | A     | 1-3   | L      |
| 2025-05-11 | English Premier League | Arsenal             | H     | 2-2   | D      |
| 2025-05-19 | English Premier League | Brighton            | A     | 2-3   | L      |
| 2025-05-25 | English Premier League | Crystal Palace      | H     | 1-1   | D      |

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
48 recorded matches for Liverpool in season 2024
()
```

| competition            | P   | W-D-L  | GF-GA  | GD  | pts |
| ---------------------- | --- | ------ | ------ | --- | --- |
| Champions League       | 10  | 8-0-2  | 18-6   | +12 | 24  |
| English Premier League | 38  | 25-9-4 | 86-41  | +45 | 84  |
| ALL                    | 48  | 33-9-6 | 104-47 | +57 | 108 |

| venue | P   | W-D-L  | GF-GA | GD  | pts |
| ----- | --- | ------ | ----- | --- | --- |
| Home  | 24  | 18-4-2 | 52-18 | +34 | 58  |
| Away  | 24  | 15-5-4 | 52-29 | +23 | 50  |

| date       | competition            | opponent            | venue | score | result |
| ---------- | ---------------------- | ------------------- | ----- | ----- | ------ |
| 2024-08-17 | English Premier League | Ipswich             | A     | 2-0   | W      |
| 2024-08-25 | English Premier League | Brentford           | H     | 2-0   | W      |
| 2024-09-01 | English Premier League | Man United          | A     | 3-0   | W      |
| 2024-09-14 | English Premier League | Nott'm Forest       | H     | 0-1   | L      |
| 2024-09-17 | Champions League       | AC Milan            | A     | 3-1   | W      |
| 2024-09-21 | English Premier League | Bournemouth         | H     | 3-0   | W      |
| 2024-09-28 | English Premier League | Wolves              | A     | 2-1   | W      |
| 2024-10-02 | Champions League       | Bologna             | H     | 2-0   | W      |
| 2024-10-05 | English Premier League | Crystal Palace      | A     | 1-0   | W      |
| 2024-10-20 | English Premier League | Chelsea             | H     | 2-1   | W      |
| 2024-10-23 | Champions League       | RB Leipzig          | A     | 1-0   | W      |
| 2024-10-27 | English Premier League | Arsenal             | A     | 2-2   | D      |
| 2024-11-02 | English Premier League | Brighton            | H     | 2-1   | W      |
| 2024-11-05 | Champions League       | Bayer Leverkusen    | H     | 4-0   | W      |
| 2024-11-09 | English Premier League | Aston Villa         | H     | 2-0   | W      |
| 2024-11-24 | English Premier League | Southampton         | A     | 3-2   | W      |
| 2024-11-27 | Champions League       | Real Madrid         | H     | 2-0   | W      |
| 2024-12-01 | English Premier League | Man City            | H     | 2-0   | W      |
| 2024-12-04 | English Premier League | Newcastle           | A     | 3-3   | D      |
| 2024-12-10 | Champions League       | Girona              | A     | 1-0   | W      |
| 2024-12-14 | English Premier League | Fulham              | H     | 2-2   | D      |
| 2024-12-22 | English Premier League | Tottenham           | A     | 6-3   | W      |
| 2024-12-26 | English Premier League | Leicester           | H     | 3-1   | W      |
| 2024-12-29 | English Premier League | West Ham            | A     | 5-0   | W      |
| 2025-01-05 | English Premier League | Man United          | H     | 2-2   | D      |
| 2025-01-14 | English Premier League | Nott'm Forest       | A     | 1-1   | D      |
| 2025-01-18 | English Premier League | Brentford           | A     | 2-0   | W      |
| 2025-01-21 | Champions League       | Lille               | H     | 2-1   | W      |
| 2025-01-25 | English Premier League | Ipswich             | H     | 4-1   | W      |
| 2025-01-29 | Champions League       | PSV Eindhoven       | A     | 2-3   | L      |
| 2025-02-01 | English Premier League | Bournemouth         | A     | 2-0   | W      |
| 2025-02-12 | English Premier League | Everton             | A     | 2-2   | D      |
| 2025-02-16 | English Premier League | Wolves              | H     | 2-1   | W      |
| 2025-02-19 | English Premier League | Aston Villa         | A     | 2-2   | D      |
| 2025-02-23 | English Premier League | Man City            | A     | 2-0   | W      |
| 2025-02-26 | English Premier League | Newcastle           | H     | 2-0   | W      |
| 2025-03-05 | Champions League       | Paris Saint-Germain | A     | 1-0   | W      |
| 2025-03-08 | English Premier League | Southampton         | H     | 3-1   | W      |
| 2025-03-11 | Champions League       | Paris Saint-Germain | H     | 0-1   | L      |
| 2025-04-02 | English Premier League | Everton             | H     | 1-0   | W      |
| 2025-04-06 | English Premier League | Fulham              | A     | 2-3   | L      |
| 2025-04-13 | English Premier League | West Ham            | H     | 2-1   | W      |
| 2025-04-20 | English Premier League | Leicester           | A     | 1-0   | W      |
| 2025-04-27 | English Premier League | Tottenham           | H     | 5-1   | W      |
| 2025-05-04 | English Premier League | Chelsea             | A     | 1-3   | L      |
| 2025-05-11 | English Premier League | Arsenal             | H     | 2-2   | D      |
| 2025-05-19 | English Premier League | Brighton            | A     | 2-3   | L      |
| 2025-05-25 | English Premier League | Crystal Palace      | H     | 1-1   | D      |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzYwIiBoZWlnaHQ9IjQwMCIgdmlld0JveD0iMCAwIDc2MCA0MDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3NjAiIGhlaWdodD0iNDAwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzgwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTIuOTAzMjI1ODA2NDUxNjE0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KQ3VtdWxhdGl2ZSBwb2ludHMgYWZ0ZXIgZWFjaCByZWNvcmRlZCBtYXRjaAo8L3RleHQ+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMzOSIgeDI9IjcwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijc2IiB5MT0iMzM5IiB4Mj0iNzYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iODMiIHkxPSIzMzkiIHgyPSI4MyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI5MCIgeTE9IjMzOSIgeDI9IjkwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijk3IiB5MT0iMzM5IiB4Mj0iOTciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTA0IiB5MT0iMzM5IiB4Mj0iMTA0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjExMSIgeTE9IjMzOSIgeDI9IjExMSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMTgiIHkxPSIzMzkiIHgyPSIxMTgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTI0IiB5MT0iMzM5IiB4Mj0iMTI0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEzMSIgeTE9IjMzOSIgeDI9IjEzMSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMzgiIHkxPSIzMzkiIHgyPSIxMzgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTQ1IiB5MT0iMzM5IiB4Mj0iMTQ1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE1MiIgeTE9IjMzOSIgeDI9IjE1MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNTkiIHkxPSIzMzkiIHgyPSIxNTkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTY2IiB5MT0iMzM5IiB4Mj0iMTY2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE3MiIgeTE9IjMzOSIgeDI9IjE3MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNzkiIHkxPSIzMzkiIHgyPSIxNzkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTg2IiB5MT0iMzM5IiB4Mj0iMTg2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE5MyIgeTE9IjMzOSIgeDI9IjE5MyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMDAiIHkxPSIzMzkiIHgyPSIyMDAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjA3IiB5MT0iMzM5IiB4Mj0iMjA3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIxNCIgeTE9IjMzOSIgeDI9IjIxNCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMjEiIHkxPSIzMzkiIHgyPSIyMjEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjI3IiB5MT0iMzM5IiB4Mj0iMjI3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIzNCIgeTE9IjMzOSIgeDI9IjIzNCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNDEiIHkxPSIzMzkiIHgyPSIyNDEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjQ4IiB5MT0iMzM5IiB4Mj0iMjQ4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI1NSIgeTE9IjMzOSIgeDI9IjI1NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNjIiIHkxPSIzMzkiIHgyPSIyNjIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjY5IiB5MT0iMzM5IiB4Mj0iMjY5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI3NSIgeTE9IjMzOSIgeDI9IjI3NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyODIiIHkxPSIzMzkiIHgyPSIyODIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjg5IiB5MT0iMzM5IiB4Mj0iMjg5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI5NiIgeTE9IjMzOSIgeDI9IjI5NiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMDMiIHkxPSIzMzkiIHgyPSIzMDMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzEwIiB5MT0iMzM5IiB4Mj0iMzEwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMxNyIgeTE9IjMzOSIgeDI9IjMxNyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMjMiIHkxPSIzMzkiIHgyPSIzMjMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzMwIiB5MT0iMzM5IiB4Mj0iMzMwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMzNyIgeTE9IjMzOSIgeDI9IjMzNyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNDQiIHkxPSIzMzkiIHgyPSIzNDQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzUxIiB5MT0iMzM5IiB4Mj0iMzUxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM1OCIgeTE9IjMzOSIgeDI9IjM1OCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNjUiIHkxPSIzMzkiIHgyPSIzNjUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzcyIiB5MT0iMzM5IiB4Mj0iMzcyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM3OCIgeTE9IjMzOSIgeDI9IjM3OCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzODUiIHkxPSIzMzkiIHgyPSIzODUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzkyIiB5MT0iMzM5IiB4Mj0iMzkyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM5OSIgeTE9IjMzOSIgeDI9IjM5OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MDYiIHkxPSIzMzkiIHgyPSI0MDYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDEzIiB5MT0iMzM5IiB4Mj0iNDEzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQyMCIgeTE9IjMzOSIgeDI9IjQyMCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MjYiIHkxPSIzMzkiIHgyPSI0MjYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDMzIiB5MT0iMzM5IiB4Mj0iNDMzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ0MCIgeTE9IjMzOSIgeDI9IjQ0MCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NDciIHkxPSIzMzkiIHgyPSI0NDciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDU0IiB5MT0iMzM5IiB4Mj0iNDU0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ2MSIgeTE9IjMzOSIgeDI9IjQ2MSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NjgiIHkxPSIzMzkiIHgyPSI0NjgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDc1IiB5MT0iMzM5IiB4Mj0iNDc1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ4MSIgeTE9IjMzOSIgeDI9IjQ4MSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0ODgiIHkxPSIzMzkiIHgyPSI0ODgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDk1IiB5MT0iMzM5IiB4Mj0iNDk1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwMiIgeTE9IjMzOSIgeDI9IjUwMiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MDkiIHkxPSIzMzkiIHgyPSI1MDkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTE2IiB5MT0iMzM5IiB4Mj0iNTE2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUyMyIgeTE9IjMzOSIgeDI9IjUyMyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MjkiIHkxPSIzMzkiIHgyPSI1MjkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTM2IiB5MT0iMzM5IiB4Mj0iNTM2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU0MyIgeTE9IjMzOSIgeDI9IjU0MyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NTAiIHkxPSIzMzkiIHgyPSI1NTAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTU3IiB5MT0iMzM5IiB4Mj0iNTU3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU2NCIgeTE9IjMzOSIgeDI9IjU2NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NzEiIHkxPSIzMzkiIHgyPSI1NzEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTc3IiB5MT0iMzM5IiB4Mj0iNTc3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU4NCIgeTE9IjMzOSIgeDI9IjU4NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1OTEiIHkxPSIzMzkiIHgyPSI1OTEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTk4IiB5MT0iMzM5IiB4Mj0iNTk4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYwNSIgeTE9IjMzOSIgeDI9IjYwNSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MTIiIHkxPSIzMzkiIHgyPSI2MTIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjE5IiB5MT0iMzM5IiB4Mj0iNjE5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYyNiIgeTE9IjMzOSIgeDI9IjYyNiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MzIiIHkxPSIzMzkiIHgyPSI2MzIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjM5IiB5MT0iMzM5IiB4Mj0iNjM5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY0NiIgeTE9IjMzOSIgeDI9IjY0NiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NTMiIHkxPSIzMzkiIHgyPSI2NTMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjYwIiB5MT0iMzM5IiB4Mj0iNjYwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY2NyIgeTE9IjMzOSIgeDI9IjY2NyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NzQiIHkxPSIzMzkiIHgyPSI2NzQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjgwIiB5MT0iMzM5IiB4Mj0iNjgwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY4NyIgeTE9IjMzOSIgeDI9IjY4NyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2OTQiIHkxPSIzMzkiIHgyPSI2OTQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAxIiB5MT0iMzM5IiB4Mj0iNzAxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwOCIgeTE9IjMzOSIgeDI9IjcwOCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MTUiIHkxPSIzMzkiIHgyPSI3MTUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzIyIiB5MT0iMzM5IiB4Mj0iNzIyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcyOSIgeTE9IjMzOSIgeDI9IjcyOSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMzOSIgeDI9IjcyOSIgeTI9IjMzOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMzUiIHgyPSI3MjkiIHkyPSIzMzUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzMwIiB4Mj0iNzI5IiB5Mj0iMzMwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMyNSIgeDI9IjcyOSIgeTI9IjMyNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMjAiIHgyPSI3MjkiIHkyPSIzMjAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE2IiB4Mj0iNzI5IiB5Mj0iMzE2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxMSIgeDI9IjcyOSIgeTI9IjMxMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMDYiIHgyPSI3MjkiIHkyPSIzMDYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzAxIiB4Mj0iNzI5IiB5Mj0iMzAxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI5NiIgeDI9IjcyOSIgeTI9IjI5NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTIiIHgyPSI3MjkiIHkyPSIyOTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjg3IiB4Mj0iNzI5IiB5Mj0iMjg3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI4MiIgeDI9IjcyOSIgeTI9IjI4MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzciIHgyPSI3MjkiIHkyPSIyNzciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjcyIiB4Mj0iNzI5IiB5Mj0iMjcyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2OCIgeDI9IjcyOSIgeTI9IjI2OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjMiIHgyPSI3MjkiIHkyPSIyNjMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjU4IiB4Mj0iNzI5IiB5Mj0iMjU4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI1MyIgeDI9IjcyOSIgeTI9IjI1MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNDgiIHgyPSI3MjkiIHkyPSIyNDgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQ0IiB4Mj0iNzI5IiB5Mj0iMjQ0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzOSIgeDI9IjcyOSIgeTI9IjIzOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzQiIHgyPSI3MjkiIHkyPSIyMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjI5IiB4Mj0iNzI5IiB5Mj0iMjI5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIyNSIgeDI9IjcyOSIgeTI9IjIyNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjAiIHgyPSI3MjkiIHkyPSIyMjAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjE1IiB4Mj0iNzI5IiB5Mj0iMjE1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxMCIgeDI9IjcyOSIgeTI9IjIxMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDUiIHgyPSI3MjkiIHkyPSIyMDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjAxIiB4Mj0iNzI5IiB5Mj0iMjAxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE5NiIgeDI9IjcyOSIgeTI9IjE5NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxOTEiIHgyPSI3MjkiIHkyPSIxOTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTg2IiB4Mj0iNzI5IiB5Mj0iMTg2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4MSIgeDI9IjcyOSIgeTI9IjE4MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzciIHgyPSI3MjkiIHkyPSIxNzciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTcyIiB4Mj0iNzI5IiB5Mj0iMTcyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE2NyIgeDI9IjcyOSIgeTI9IjE2NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjIiIHgyPSI3MjkiIHkyPSIxNjIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTU3IiB4Mj0iNzI5IiB5Mj0iMTU3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1MyIgeDI9IjcyOSIgeTI9IjE1MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDgiIHgyPSI3MjkiIHkyPSIxNDgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQzIiB4Mj0iNzI5IiB5Mj0iMTQzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzOCIgeDI9IjcyOSIgeTI9IjEzOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzMiIHgyPSI3MjkiIHkyPSIxMzMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTI5IiB4Mj0iNzI5IiB5Mj0iMTI5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyNCIgeDI9IjcyOSIgeTI9IjEyNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMTkiIHgyPSI3MjkiIHkyPSIxMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTE0IiB4Mj0iNzI5IiB5Mj0iMTE0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjExMCIgeDI9IjcyOSIgeTI9IjExMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDUiIHgyPSI3MjkiIHkyPSIxMDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTAwIiB4Mj0iNzI5IiB5Mj0iMTAwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijk1IiB4Mj0iNzI5IiB5Mj0iOTUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTAiIHgyPSI3MjkiIHkyPSI5MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4NiIgeDI9IjcyOSIgeTI9Ijg2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjgxIiB4Mj0iNzI5IiB5Mj0iODEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzYiIHgyPSI3MjkiIHkyPSI3NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI3MSIgeDI9IjcyOSIgeTI9IjcxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjY2IiB4Mj0iNzI5IiB5Mj0iNjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjIiIHgyPSI3MjkiIHkyPSI2MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI1NyIgeDI9IjcyOSIgeTI9IjU3Ii8+Cjx0ZXh0IHg9IjMwIiB5PSIxOTYiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHRyYW5zZm9ybT0icm90YXRlKDI3MCwgMzAsIDE5NikiPgpwb2ludHMKPC90ZXh0Pgo8dGV4dCB4PSI0MDAiIHk9IjM3MCIgZHk9Ii0wLjVleCIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+Cm1hdGNoIG51bWJlciAoY2hyb25vbG9naWNhbCkKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzYiIHkxPSIzMzkiIHgyPSI3NiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNDUiIHkxPSIzMzkiIHgyPSIxNDUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjE0IiB5MT0iMzM5IiB4Mj0iMjE0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI4MiIgeTE9IjMzOSIgeDI9IjI4MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNTEiIHkxPSIzMzkiIHgyPSIzNTEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDIwIiB5MT0iMzM5IiB4Mj0iNDIwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ4OCIgeTE9IjMzOSIgeDI9IjQ4OCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NTciIHkxPSIzMzkiIHgyPSI1NTciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjI2IiB5MT0iMzM5IiB4Mj0iNjI2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY5NCIgeTE9IjMzOSIgeDI9IjY5NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMzOSIgeDI9IjcyOSIgeTI9IjMzOSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTIiIHgyPSI3MjkiIHkyPSIyOTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQ0IiB4Mj0iNzI5IiB5Mj0iMjQ0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE5NiIgeDI9IjcyOSIgeTI9IjE5NiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDgiIHgyPSI3MjkiIHkyPSIxNDgiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTAwIiB4Mj0iNzI5IiB5Mj0iMTAwIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2OSw1MiA2OSwzMzkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIzMzkiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwzMzkgNjksMzM5ICIvPgo8dGV4dCB4PSI2MCIgeT0iMjkyIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDI5MiA2OSwyOTIgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyNDQiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjQwLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjQ0IDY5LDI0NCAiLz4KPHRleHQgeD0iNjAiIHk9IjE5NiIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KNjAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxOTYgNjksMTk2ICIvPgo8dGV4dCB4PSI2MCIgeT0iMTQ4IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgo4MC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDE0OCA2OSwxNDggIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxMDAiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEwMC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDEwMCA2OSwxMDAgIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI3MCwzNDAgNzI5LDM0MCAiLz4KPHRleHQgeD0iNzYiIHk9IjM1MCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI3NiwzNDAgNzYsMzQ1ICIvPgo8dGV4dCB4PSIxNDUiIHk9IjM1MCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjUuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIxNDUsMzQwIDE0NSwzNDUgIi8+Cjx0ZXh0IHg9IjIxNCIgeT0iMzUwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMTAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIyMTQsMzQwIDIxNCwzNDUgIi8+Cjx0ZXh0IHg9IjI4MiIgeT0iMzUwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMTUuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIyODIsMzQwIDI4MiwzNDUgIi8+Cjx0ZXh0IHg9IjM1MSIgeT0iMzUwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIzNTEsMzQwIDM1MSwzNDUgIi8+Cjx0ZXh0IHg9IjQyMCIgeT0iMzUwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjUuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0MjAsMzQwIDQyMCwzNDUgIi8+Cjx0ZXh0IHg9IjQ4OCIgeT0iMzUwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMzAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0ODgsMzQwIDQ4OCwzNDUgIi8+Cjx0ZXh0IHg9IjU1NyIgeT0iMzUwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMzUuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1NTcsMzQwIDU1NywzNDUgIi8+Cjx0ZXh0IHg9IjYyNiIgeT0iMzUwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KNDAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2MjYsMzQwIDYyNiwzNDUgIi8+Cjx0ZXh0IHg9IjY5NCIgeT0iMzUwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KNDUuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2OTQsMzQwIDY5NCwzNDUgIi8+CjxjaXJjbGUgY3g9Ijc2IiBjeT0iMzMyIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI5MCIgY3k9IjMyNSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTA0IiBjeT0iMzE4IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIxMTgiIGN5PSIzMTgiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjEzMSIgY3k9IjMxMSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTQ1IiBjeT0iMzA0IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIxNTkiIGN5PSIyOTYiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjE3MiIgY3k9IjI4OSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTg2IiBjeT0iMjgyIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyMDAiIGN5PSIyNzUiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjIxNCIgY3k9IjI2OCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMjI3IiBjeT0iMjY1IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyNDEiIGN5PSIyNTgiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjI1NSIgY3k9IjI1MSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMjY5IiBjeT0iMjQ0IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyODIiIGN5PSIyMzYiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjI5NiIgY3k9IjIyOSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMzEwIiBjeT0iMjIyIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIzMjMiIGN5PSIyMjAiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjMzNyIgY3k9IjIxMyIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMzUxIiBjeT0iMjEwIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIzNjUiIGN5PSIyMDMiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjM3OCIgY3k9IjE5NiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMzkyIiBjeT0iMTg5IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI0MDYiIGN5PSIxODYiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjQyMCIgY3k9IjE4NCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDMzIiBjeT0iMTc3IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI0NDciIGN5PSIxNjkiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjQ2MSIgY3k9IjE2MiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDc1IiBjeT0iMTYyIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI0ODgiIGN5PSIxNTUiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjUwMiIgY3k9IjE1MyIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNTE2IiBjeT0iMTQ1IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI1MjkiIGN5PSIxNDMiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjU0MyIgY3k9IjEzNiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNTU3IiBjeT0iMTI5IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI1NzEiIGN5PSIxMjEiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjU4NCIgY3k9IjExNCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNTk4IiBjeT0iMTE0IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI2MTIiIGN5PSIxMDciIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjYyNiIgY3k9IjEwNyIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNjM5IiBjeT0iMTAwIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI2NTMiIGN5PSI5MyIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNjY3IiBjeT0iODYiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjY4MCIgY3k9Ijg2IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI2OTQiIGN5PSI4MyIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNzA4IiBjeT0iODMiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjcyMiIgY3k9IjgxIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMEZGIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNzYsMzMyIDkwLDMyNSAxMDQsMzE4IDExOCwzMTggMTMxLDMxMSAxNDUsMzA0IDE1OSwyOTYgMTcyLDI4OSAxODYsMjgyIDIwMCwyNzUgMjE0LDI2OCAyMjcsMjY1IDI0MSwyNTggMjU1LDI1MSAyNjksMjQ0IDI4MiwyMzYgMjk2LDIyOSAzMTAsMjIyIDMyMywyMjAgMzM3LDIxMyAzNTEsMjEwIDM2NSwyMDMgMzc4LDE5NiAzOTIsMTg5IDQwNiwxODYgNDIwLDE4NCA0MzMsMTc3IDQ0NywxNjkgNDYxLDE2MiA0NzUsMTYyIDQ4OCwxNTUgNTAyLDE1MyA1MTYsMTQ1IDUyOSwxNDMgNTQzLDEzNiA1NTcsMTI5IDU3MSwxMjEgNTg0LDExNCA1OTgsMTE0IDYxMiwxMDcgNjI2LDEwNyA2MzksMTAwIDY1Myw5MyA2NjcsODYgNjgwLDg2IDY5NCw4MyA3MDgsODMgNzIyLDgxICIvPgo8L3N2Zz4=)

## Discussion

Liverpool's 2024–25 season ended the longest league-title wait of the club's
modern era: 35 years between championships, closed by Arne Slot in his first
season in charge. The league record — 25 wins, 9 draws, 4 defeats — was less
explosive than the 99-point season of 2019–20 but ultimately more efficient, and
the Champions League run carried the club to a semi-final before elimination.
Database coverage is strong: the full league campaign plus ten European matches.
As in 2019–20, only the short senior name is matched and the women's side is
excluded by its distinct spelling.

## Conclusion

A second drought ended, documented match by match — proof that the title need
not be won at 99 points.
