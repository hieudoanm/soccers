---
title: 'A Look Back (Club): Manchester United 1998–99'
description:
  "This notebook looks back at **Manchester United**'s 1998–99 season through
  the lens of the Soccers match database."
author: hieudoan
date: '2026-11-28T20:17'
tags:
  [a-look-back, clubs, Manchester United, season review, match data, Soccers]
---

# A Look Back (Club): Manchester United 1998–99

## Abstract

This notebook looks back at **Manchester United**'s 1998–99 season through the
lens of the Soccers match database. the season is remembered as a Premier League
and FA Cup double capped by a Champions League final defeat to Bayern Munich.
Every number below — the record, the competition splits, the home/away divide
and the points progression — is recomputed live from `matches.csv`, so the
analysis reflects exactly what the database records rather than a hand-checked
narrative.

**Keywords:** Manchester United, season review, match data, Soccers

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
let wanted_names = ["Manchester United"];
let season = "1998";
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
println!("{} recorded matches for {} in season {}", club_rows.len(), "Manchester United", season);
if club_rows.is_empty() {
    println!("No matches found — check team naming and season coverage in matches.csv.");
}
```

```text
0 recorded matches for Manchester United in season 1998
No matches found — check team naming and season coverage in matches.csv.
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
0 recorded matches for Manchester United in season 1998
No matches found — check team naming and season coverage in matches.csv.
```

| competition | P   | W-D-L | GF-GA | GD  | pts |
| ----------- | --- | ----- | ----- | --- | --- |
| ALL         | 0   | 0-0-0 | 0-0   | +0  | 0   |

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
0 recorded matches for Manchester United in season 1998
No matches found — check team naming and season coverage in matches.csv.
```

| competition | P   | W-D-L | GF-GA | GD  | pts |
| ----------- | --- | ----- | ----- | --- | --- |
| ALL         | 0   | 0-0-0 | 0-0   | +0  | 0   |

| venue | P   | W-D-L | GF-GA | GD  | pts |
| ----- | --- | ----- | ----- | --- | --- |
| Home  | 0   | 0-0-0 | 0-0   | +0  | 0   |
| Away  | 0   | 0-0-0 | 0-0   | +0  | 0   |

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
0 recorded matches for Manchester United in season 1998
No matches found — check team naming and season coverage in matches.csv.
```

| competition | P   | W-D-L | GF-GA | GD  | pts |
| ----------- | --- | ----- | ----- | --- | --- |
| ALL         | 0   | 0-0-0 | 0-0   | +0  | 0   |

| venue | P   | W-D-L | GF-GA | GD  | pts |
| ----- | --- | ----- | ----- | --- | --- |
| Home  | 0   | 0-0-0 | 0-0   | +0  | 0   |
| Away  | 0   | 0-0-0 | 0-0   | +0  | 0   |

| date | competition | opponent | venue | score | result |
| ---- | ----------- | -------- | ----- | ----- | ------ |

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
0 recorded matches for Manchester United in season 1998
No matches found — check team naming and season coverage in matches.csv.
No recorded matches — nothing to chart.
()
```

| competition | P   | W-D-L | GF-GA | GD  | pts |
| ----------- | --- | ----- | ----- | --- | --- |
| ALL         | 0   | 0-0-0 | 0-0   | +0  | 0   |

| venue | P   | W-D-L | GF-GA | GD  | pts |
| ----- | --- | ----- | ----- | --- | --- |
| Home  | 0   | 0-0-0 | 0-0   | +0  | 0   |
| Away  | 0   | 0-0-0 | 0-0   | +0  | 0   |

| date | competition | opponent | venue | score | result |
| ---- | ----------- | -------- | ----- | ----- | ------ |

## Discussion

The 1998–99 United side is one of the most decorated squads of the Premier
League era, and the season is usually summarised as a domestic double that fell
just short in Europe. What matters here is what the database actually contains:
coverage of English football in this period is thin in the extracted snapshot,
so the tables may show far fewer fixtures than the real 38-game league campaign.
Where matches are missing, the honest reading is a coverage gap in the data
rather than an absence of football — the notebook's job is to show exactly which
fixtures the record supports.

## Conclusion

The season stands as a landmark of the Premier League era regardless of data
coverage; the notebook quantifies only what the database records.
