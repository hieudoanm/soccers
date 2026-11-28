---
title: FC Barcelona 2008–09
description:
  "This notebook looks back at **FC Barcelona**'s 2008–09 season through the
  lens of the Soccers match database."
author: hieudoan
date: '2026-11-28T20:17'
tags:
  [
    'a-look-back',
    'clubs',
    'FC Barcelona',
    'season review',
    'match data',
    'Soccers',
  ]
---

# FC Barcelona 2008–09

## Abstract

This notebook looks back at **FC Barcelona**'s 2008–09 season through the lens
of the Soccers match database. the season is remembered as the 'sextuple'
campaign — La Liga, Champions League, Copa del Rey, Supercopa, Club World Cup
and UEFA Super Cup. Every number below — the record, the competition splits, the
home/away divide and the points progression — is recomputed live from
`matches.csv`, so the analysis reflects exactly what the database records rather
than a hand-checked narrative.

**Keywords:** FC Barcelona, season review, match data, Soccers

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
let wanted_names = ["Barcelona"];
let season = "2008";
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
println!("{} recorded matches for {} in season {}", club_rows.len(), "FC Barcelona", season);
if club_rows.is_empty() {
    println!("No matches found — check team naming and season coverage in matches.csv.");
}
```

```text
70 recorded matches for FC Barcelona in season 2008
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
70 recorded matches for FC Barcelona in season 2008
```

| competition      | P   | W-D-L    | GF-GA  | GD   | pts |
| ---------------- | --- | -------- | ------ | ---- | --- |
| Champions League | 15  | 8-5-2    | 36-14  | +22  | 29  |
| Spanish La Liga  | 55  | 39-8-8   | 151-53 | +98  | 125 |
| ALL              | 70  | 47-13-10 | 187-67 | +120 | 154 |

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
70 recorded matches for FC Barcelona in season 2008
```

| competition      | P   | W-D-L    | GF-GA  | GD   | pts |
| ---------------- | --- | -------- | ------ | ---- | --- |
| Champions League | 15  | 8-5-2    | 36-14  | +22  | 29  |
| Spanish La Liga  | 55  | 39-8-8   | 151-53 | +98  | 125 |
| ALL              | 70  | 47-13-10 | 187-67 | +120 | 154 |

| venue | P   | W-D-L  | GF-GA  | GD  | pts |
| ----- | --- | ------ | ------ | --- | --- |
| Home  | 36  | 26-6-4 | 110-29 | +81 | 84  |
| Away  | 34  | 21-7-6 | 77-38  | +39 | 70  |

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
70 recorded matches for FC Barcelona in season 2008
```

| competition      | P   | W-D-L    | GF-GA  | GD   | pts |
| ---------------- | --- | -------- | ------ | ---- | --- |
| Champions League | 15  | 8-5-2    | 36-14  | +22  | 29  |
| Spanish La Liga  | 55  | 39-8-8   | 151-53 | +98  | 125 |
| ALL              | 70  | 47-13-10 | 187-67 | +120 | 154 |

| venue | P   | W-D-L  | GF-GA  | GD  | pts |
| ----- | --- | ------ | ------ | --- | --- |
| Home  | 36  | 26-6-4 | 110-29 | +81 | 84  |
| Away  | 34  | 21-7-6 | 77-38  | +39 | 70  |

| date       | competition      | opponent             | venue | score | result |
| ---------- | ---------------- | -------------------- | ----- | ----- | ------ |
| 2008-08-13 | Champions League | Wisla Krakow         | H     | 4-0   | W      |
| 2008-08-26 | Champions League | Wisla Krakow         | A     | 0-1   | L      |
| 2008-08-31 | Spanish La Liga  | Numancia             | A     | 0-1   | L      |
| 2008-08-31 | Spanish La Liga  | CD Numancia de Soria | A     | 0-1   | L      |
| 2008-09-13 | Spanish La Liga  | Santander            | H     | 1-1   | D      |
| 2008-09-13 | Spanish La Liga  | Racing Santander     | H     | 1-1   | D      |
| 2008-09-16 | Champions League | Sporting CP          | H     | 3-1   | W      |
| 2008-09-21 | Spanish La Liga  | Sp Gijon             | A     | 6-1   | W      |
| 2008-09-21 | Spanish La Liga  | Sporting Gijón       | A     | 6-1   | W      |
| 2008-09-24 | Spanish La Liga  | Betis                | H     | 3-2   | W      |
| 2008-09-24 | Spanish La Liga  | Real Betis           | H     | 3-2   | W      |
| 2008-09-27 | Spanish La Liga  | Espanol              | A     | 2-1   | W      |
| 2008-09-27 | Spanish La Liga  | Espanyol             | A     | 2-1   | W      |
| 2008-10-01 | Champions League | Shakhtar Donetsk     | A     | 2-1   | W      |
| 2008-10-04 | Spanish La Liga  | Ath Madrid           | H     | 6-1   | W      |
| 2008-10-04 | Spanish La Liga  | Atlético Madrid      | H     | 6-1   | W      |
| 2008-10-19 | Spanish La Liga  | Ath Bilbao           | A     | 1-0   | W      |
| 2008-10-22 | Champions League | FC Basel             | A     | 5-0   | W      |
| 2008-10-25 | Spanish La Liga  | Almeria              | H     | 5-0   | W      |
| 2008-11-01 | Spanish La Liga  | Malaga               | A     | 4-1   | W      |
| 2008-11-04 | Champions League | FC Basel             | H     | 1-1   | D      |
| 2008-11-08 | Spanish La Liga  | Valladolid           | H     | 6-0   | W      |
| 2008-11-08 | Spanish La Liga  | Real Valladolid      | H     | 6-0   | W      |
| 2008-11-16 | Spanish La Liga  | Recreativo           | A     | 2-0   | W      |
| 2008-11-16 | Spanish La Liga  | Recreativo Huelva    | A     | 2-0   | W      |
| 2008-11-23 | Spanish La Liga  | Getafe               | H     | 1-1   | D      |
| 2008-11-26 | Champions League | Sporting CP          | A     | 5-2   | W      |
| 2008-11-29 | Spanish La Liga  | Sevilla              | A     | 3-0   | W      |
| 2008-12-06 | Spanish La Liga  | Valencia             | H     | 4-0   | W      |
| 2008-12-09 | Champions League | Shakhtar Donetsk     | H     | 2-3   | L      |
| 2008-12-13 | Spanish La Liga  | Real Madrid          | H     | 2-0   | W      |
| 2008-12-21 | Spanish La Liga  | Villarreal           | A     | 2-1   | W      |
| 2009-01-03 | Spanish La Liga  | Mallorca             | H     | 3-1   | W      |
| 2009-01-11 | Spanish La Liga  | Osasuna              | A     | 3-2   | W      |
| 2009-01-17 | Spanish La Liga  | La Coruna            | H     | 5-0   | W      |
| 2009-01-24 | Spanish La Liga  | Numancia             | H     | 4-1   | W      |
| 2009-01-24 | Spanish La Liga  | CD Numancia de Soria | H     | 4-1   | W      |
| 2009-02-01 | Spanish La Liga  | Santander            | A     | 2-1   | W      |
| 2009-02-01 | Spanish La Liga  | Racing Santander     | A     | 2-1   | W      |
| 2009-02-08 | Spanish La Liga  | Sp Gijon             | H     | 3-1   | W      |
| 2009-02-08 | Spanish La Liga  | Sporting Gijón       | H     | 3-1   | W      |
| 2009-02-14 | Spanish La Liga  | Betis                | A     | 2-2   | D      |
| 2009-02-14 | Spanish La Liga  | Real Betis           | A     | 2-2   | D      |
| 2009-02-21 | Spanish La Liga  | Espanol              | H     | 1-2   | L      |
| 2009-02-21 | Spanish La Liga  | Espanyol             | H     | 1-2   | L      |
| 2009-02-24 | Champions League | Lyon                 | A     | 1-1   | D      |
| 2009-03-01 | Spanish La Liga  | Ath Madrid           | A     | 3-4   | L      |
| 2009-03-01 | Spanish La Liga  | Atlético Madrid      | A     | 3-4   | L      |
| 2009-03-07 | Spanish La Liga  | Ath Bilbao           | H     | 2-0   | W      |
| 2009-03-07 | Spanish La Liga  | Athletic Club        | H     | 2-0   | W      |
| 2009-03-11 | Champions League | Lyon                 | H     | 5-2   | W      |
| 2009-03-15 | Spanish La Liga  | Almeria              | A     | 2-0   | W      |
| 2009-03-22 | Spanish La Liga  | Malaga               | H     | 6-0   | W      |
| 2009-04-04 | Spanish La Liga  | Valladolid           | A     | 1-0   | W      |
| 2009-04-04 | Spanish La Liga  | Real Valladolid      | A     | 1-0   | W      |
| 2009-04-08 | Champions League | Bayern Munich        | H     | 4-0   | W      |
| 2009-04-11 | Spanish La Liga  | Recreativo           | H     | 2-0   | W      |
| 2009-04-11 | Spanish La Liga  | Recreativo Huelva    | H     | 2-0   | W      |
| 2009-04-14 | Champions League | Bayern Munich        | A     | 1-1   | D      |
| 2009-04-18 | Spanish La Liga  | Getafe               | A     | 1-0   | W      |
| 2009-04-22 | Spanish La Liga  | Sevilla              | H     | 4-0   | W      |
| 2009-04-25 | Spanish La Liga  | Valencia             | A     | 2-2   | D      |
| 2009-04-28 | Champions League | Chelsea              | H     | 0-0   | D      |
| 2009-05-02 | Spanish La Liga  | Real Madrid          | A     | 6-2   | W      |
| 2009-05-06 | Champions League | Chelsea              | A     | 1-1   | D      |
| 2009-05-10 | Spanish La Liga  | Villarreal           | H     | 3-3   | D      |
| 2009-05-17 | Spanish La Liga  | Mallorca             | A     | 1-2   | L      |
| 2009-05-23 | Spanish La Liga  | Osasuna              | H     | 0-1   | L      |
| 2009-05-27 | Champions League | Manchester United    | H     | 2-0   | W      |
| 2009-05-30 | Spanish La Liga  | La Coruna            | A     | 1-1   | D      |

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
70 recorded matches for FC Barcelona in season 2008
()
```

| competition      | P   | W-D-L    | GF-GA  | GD   | pts |
| ---------------- | --- | -------- | ------ | ---- | --- |
| Champions League | 15  | 8-5-2    | 36-14  | +22  | 29  |
| Spanish La Liga  | 55  | 39-8-8   | 151-53 | +98  | 125 |
| ALL              | 70  | 47-13-10 | 187-67 | +120 | 154 |

| venue | P   | W-D-L  | GF-GA  | GD  | pts |
| ----- | --- | ------ | ------ | --- | --- |
| Home  | 36  | 26-6-4 | 110-29 | +81 | 84  |
| Away  | 34  | 21-7-6 | 77-38  | +39 | 70  |

| date       | competition      | opponent             | venue | score | result |
| ---------- | ---------------- | -------------------- | ----- | ----- | ------ |
| 2008-08-13 | Champions League | Wisla Krakow         | H     | 4-0   | W      |
| 2008-08-26 | Champions League | Wisla Krakow         | A     | 0-1   | L      |
| 2008-08-31 | Spanish La Liga  | Numancia             | A     | 0-1   | L      |
| 2008-08-31 | Spanish La Liga  | CD Numancia de Soria | A     | 0-1   | L      |
| 2008-09-13 | Spanish La Liga  | Santander            | H     | 1-1   | D      |
| 2008-09-13 | Spanish La Liga  | Racing Santander     | H     | 1-1   | D      |
| 2008-09-16 | Champions League | Sporting CP          | H     | 3-1   | W      |
| 2008-09-21 | Spanish La Liga  | Sp Gijon             | A     | 6-1   | W      |
| 2008-09-21 | Spanish La Liga  | Sporting Gijón       | A     | 6-1   | W      |
| 2008-09-24 | Spanish La Liga  | Betis                | H     | 3-2   | W      |
| 2008-09-24 | Spanish La Liga  | Real Betis           | H     | 3-2   | W      |
| 2008-09-27 | Spanish La Liga  | Espanol              | A     | 2-1   | W      |
| 2008-09-27 | Spanish La Liga  | Espanyol             | A     | 2-1   | W      |
| 2008-10-01 | Champions League | Shakhtar Donetsk     | A     | 2-1   | W      |
| 2008-10-04 | Spanish La Liga  | Ath Madrid           | H     | 6-1   | W      |
| 2008-10-04 | Spanish La Liga  | Atlético Madrid      | H     | 6-1   | W      |
| 2008-10-19 | Spanish La Liga  | Ath Bilbao           | A     | 1-0   | W      |
| 2008-10-22 | Champions League | FC Basel             | A     | 5-0   | W      |
| 2008-10-25 | Spanish La Liga  | Almeria              | H     | 5-0   | W      |
| 2008-11-01 | Spanish La Liga  | Malaga               | A     | 4-1   | W      |
| 2008-11-04 | Champions League | FC Basel             | H     | 1-1   | D      |
| 2008-11-08 | Spanish La Liga  | Valladolid           | H     | 6-0   | W      |
| 2008-11-08 | Spanish La Liga  | Real Valladolid      | H     | 6-0   | W      |
| 2008-11-16 | Spanish La Liga  | Recreativo           | A     | 2-0   | W      |
| 2008-11-16 | Spanish La Liga  | Recreativo Huelva    | A     | 2-0   | W      |
| 2008-11-23 | Spanish La Liga  | Getafe               | H     | 1-1   | D      |
| 2008-11-26 | Champions League | Sporting CP          | A     | 5-2   | W      |
| 2008-11-29 | Spanish La Liga  | Sevilla              | A     | 3-0   | W      |
| 2008-12-06 | Spanish La Liga  | Valencia             | H     | 4-0   | W      |
| 2008-12-09 | Champions League | Shakhtar Donetsk     | H     | 2-3   | L      |
| 2008-12-13 | Spanish La Liga  | Real Madrid          | H     | 2-0   | W      |
| 2008-12-21 | Spanish La Liga  | Villarreal           | A     | 2-1   | W      |
| 2009-01-03 | Spanish La Liga  | Mallorca             | H     | 3-1   | W      |
| 2009-01-11 | Spanish La Liga  | Osasuna              | A     | 3-2   | W      |
| 2009-01-17 | Spanish La Liga  | La Coruna            | H     | 5-0   | W      |
| 2009-01-24 | Spanish La Liga  | Numancia             | H     | 4-1   | W      |
| 2009-01-24 | Spanish La Liga  | CD Numancia de Soria | H     | 4-1   | W      |
| 2009-02-01 | Spanish La Liga  | Santander            | A     | 2-1   | W      |
| 2009-02-01 | Spanish La Liga  | Racing Santander     | A     | 2-1   | W      |
| 2009-02-08 | Spanish La Liga  | Sp Gijon             | H     | 3-1   | W      |
| 2009-02-08 | Spanish La Liga  | Sporting Gijón       | H     | 3-1   | W      |
| 2009-02-14 | Spanish La Liga  | Betis                | A     | 2-2   | D      |
| 2009-02-14 | Spanish La Liga  | Real Betis           | A     | 2-2   | D      |
| 2009-02-21 | Spanish La Liga  | Espanol              | H     | 1-2   | L      |
| 2009-02-21 | Spanish La Liga  | Espanyol             | H     | 1-2   | L      |
| 2009-02-24 | Champions League | Lyon                 | A     | 1-1   | D      |
| 2009-03-01 | Spanish La Liga  | Ath Madrid           | A     | 3-4   | L      |
| 2009-03-01 | Spanish La Liga  | Atlético Madrid      | A     | 3-4   | L      |
| 2009-03-07 | Spanish La Liga  | Ath Bilbao           | H     | 2-0   | W      |
| 2009-03-07 | Spanish La Liga  | Athletic Club        | H     | 2-0   | W      |
| 2009-03-11 | Champions League | Lyon                 | H     | 5-2   | W      |
| 2009-03-15 | Spanish La Liga  | Almeria              | A     | 2-0   | W      |
| 2009-03-22 | Spanish La Liga  | Malaga               | H     | 6-0   | W      |
| 2009-04-04 | Spanish La Liga  | Valladolid           | A     | 1-0   | W      |
| 2009-04-04 | Spanish La Liga  | Real Valladolid      | A     | 1-0   | W      |
| 2009-04-08 | Champions League | Bayern Munich        | H     | 4-0   | W      |
| 2009-04-11 | Spanish La Liga  | Recreativo           | H     | 2-0   | W      |
| 2009-04-11 | Spanish La Liga  | Recreativo Huelva    | H     | 2-0   | W      |
| 2009-04-14 | Champions League | Bayern Munich        | A     | 1-1   | D      |
| 2009-04-18 | Spanish La Liga  | Getafe               | A     | 1-0   | W      |
| 2009-04-22 | Spanish La Liga  | Sevilla              | H     | 4-0   | W      |
| 2009-04-25 | Spanish La Liga  | Valencia             | A     | 2-2   | D      |
| 2009-04-28 | Champions League | Chelsea              | H     | 0-0   | D      |
| 2009-05-02 | Spanish La Liga  | Real Madrid          | A     | 6-2   | W      |
| 2009-05-06 | Champions League | Chelsea              | A     | 1-1   | D      |
| 2009-05-10 | Spanish La Liga  | Villarreal           | H     | 3-3   | D      |
| 2009-05-17 | Spanish La Liga  | Mallorca             | A     | 1-2   | L      |
| 2009-05-23 | Spanish La Liga  | Osasuna              | H     | 0-1   | L      |
| 2009-05-27 | Champions League | Manchester United    | H     | 2-0   | W      |
| 2009-05-30 | Spanish La Liga  | La Coruna            | A     | 1-1   | D      |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzYwIiBoZWlnaHQ9IjQwMCIgdmlld0JveD0iMCAwIDc2MCA0MDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3NjAiIGhlaWdodD0iNDAwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzgwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTIuOTAzMjI1ODA2NDUxNjE0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KQ3VtdWxhdGl2ZSBwb2ludHMgYWZ0ZXIgZWFjaCByZWNvcmRlZCBtYXRjaAo8L3RleHQ+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3NCIgeTE9IjMzOSIgeDI9Ijc0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijg0IiB5MT0iMzM5IiB4Mj0iODQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iOTMiIHkxPSIzMzkiIHgyPSI5MyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMDIiIHkxPSIzMzkiIHgyPSIxMDIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTEyIiB5MT0iMzM5IiB4Mj0iMTEyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEyMSIgeTE9IjMzOSIgeDI9IjEyMSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMzEiIHkxPSIzMzkiIHgyPSIxMzEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTQwIiB5MT0iMzM5IiB4Mj0iMTQwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE1MCIgeTE9IjMzOSIgeDI9IjE1MCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNTkiIHkxPSIzMzkiIHgyPSIxNTkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTY4IiB5MT0iMzM5IiB4Mj0iMTY4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE3OCIgeTE9IjMzOSIgeDI9IjE3OCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxODciIHkxPSIzMzkiIHgyPSIxODciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTk3IiB5MT0iMzM5IiB4Mj0iMTk3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIwNiIgeTE9IjMzOSIgeDI9IjIwNiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMTUiIHkxPSIzMzkiIHgyPSIyMTUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjI1IiB5MT0iMzM5IiB4Mj0iMjI1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIzNCIgeTE9IjMzOSIgeDI9IjIzNCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNDQiIHkxPSIzMzkiIHgyPSIyNDQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjUzIiB5MT0iMzM5IiB4Mj0iMjUzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI2MiIgeTE9IjMzOSIgeDI9IjI2MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNzIiIHkxPSIzMzkiIHgyPSIyNzIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjgxIiB5MT0iMzM5IiB4Mj0iMjgxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI5MSIgeTE9IjMzOSIgeDI9IjI5MSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMDAiIHkxPSIzMzkiIHgyPSIzMDAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzEwIiB5MT0iMzM5IiB4Mj0iMzEwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMxOSIgeTE9IjMzOSIgeDI9IjMxOSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMjgiIHkxPSIzMzkiIHgyPSIzMjgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzM4IiB5MT0iMzM5IiB4Mj0iMzM4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM0NyIgeTE9IjMzOSIgeDI9IjM0NyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNTciIHkxPSIzMzkiIHgyPSIzNTciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzY2IiB5MT0iMzM5IiB4Mj0iMzY2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM3NSIgeTE9IjMzOSIgeDI9IjM3NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzODUiIHkxPSIzMzkiIHgyPSIzODUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzk0IiB5MT0iMzM5IiB4Mj0iMzk0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQwNCIgeTE9IjMzOSIgeDI9IjQwNCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MTMiIHkxPSIzMzkiIHgyPSI0MTMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDIzIiB5MT0iMzM5IiB4Mj0iNDIzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQzMiIgeTE9IjMzOSIgeDI9IjQzMiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NDEiIHkxPSIzMzkiIHgyPSI0NDEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDUxIiB5MT0iMzM5IiB4Mj0iNDUxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ2MCIgeTE9IjMzOSIgeDI9IjQ2MCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NzAiIHkxPSIzMzkiIHgyPSI0NzAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDc5IiB5MT0iMzM5IiB4Mj0iNDc5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ4OCIgeTE9IjMzOSIgeDI9IjQ4OCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0OTgiIHkxPSIzMzkiIHgyPSI0OTgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTA3IiB5MT0iMzM5IiB4Mj0iNTA3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUxNyIgeTE9IjMzOSIgeDI9IjUxNyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MjYiIHkxPSIzMzkiIHgyPSI1MjYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTM2IiB5MT0iMzM5IiB4Mj0iNTM2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU0NSIgeTE9IjMzOSIgeDI9IjU0NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NTQiIHkxPSIzMzkiIHgyPSI1NTQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTY0IiB5MT0iMzM5IiB4Mj0iNTY0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU3MyIgeTE9IjMzOSIgeDI9IjU3MyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1ODMiIHkxPSIzMzkiIHgyPSI1ODMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTkyIiB5MT0iMzM5IiB4Mj0iNTkyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYwMSIgeTE9IjMzOSIgeDI9IjYwMSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MTEiIHkxPSIzMzkiIHgyPSI2MTEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjIwIiB5MT0iMzM5IiB4Mj0iNjIwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYzMCIgeTE9IjMzOSIgeDI9IjYzMCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MzkiIHkxPSIzMzkiIHgyPSI2MzkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjQ4IiB5MT0iMzM5IiB4Mj0iNjQ4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1OCIgeTE9IjMzOSIgeDI9IjY1OCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NjciIHkxPSIzMzkiIHgyPSI2NjciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjc3IiB5MT0iMzM5IiB4Mj0iNjc3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY4NiIgeTE9IjMzOSIgeDI9IjY4NiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2OTYiIHkxPSIzMzkiIHgyPSI2OTYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzA1IiB5MT0iMzM5IiB4Mj0iNzA1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcxNCIgeTE9IjMzOSIgeDI9IjcxNCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MjQiIHkxPSIzMzkiIHgyPSI3MjQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMzkiIHgyPSI3MjkiIHkyPSIzMzkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzM2IiB4Mj0iNzI5IiB5Mj0iMzM2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMzMyIgeDI9IjcyOSIgeTI9IjMzMyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMjkiIHgyPSI3MjkiIHkyPSIzMjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzI2IiB4Mj0iNzI5IiB5Mj0iMzI2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMyMyIgeDI9IjcyOSIgeTI9IjMyMyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTkiIHgyPSI3MjkiIHkyPSIzMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE2IiB4Mj0iNzI5IiB5Mj0iMzE2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxMyIgeDI9IjcyOSIgeTI9IjMxMyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMDkiIHgyPSI3MjkiIHkyPSIzMDkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzA2IiB4Mj0iNzI5IiB5Mj0iMzA2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwMiIgeDI9IjcyOSIgeTI9IjMwMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTkiIHgyPSI3MjkiIHkyPSIyOTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjk2IiB4Mj0iNzI5IiB5Mj0iMjk2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI5MiIgeDI9IjcyOSIgeTI9IjI5MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODkiIHgyPSI3MjkiIHkyPSIyODkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjg2IiB4Mj0iNzI5IiB5Mj0iMjg2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI4MiIgeDI9IjcyOSIgeTI9IjI4MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzkiIHgyPSI3MjkiIHkyPSIyNzkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjc1IiB4Mj0iNzI5IiB5Mj0iMjc1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3MiIgeDI9IjcyOSIgeTI9IjI3MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjkiIHgyPSI3MjkiIHkyPSIyNjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjY1IiB4Mj0iNzI5IiB5Mj0iMjY1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2MiIgeDI9IjcyOSIgeTI9IjI2MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNTkiIHgyPSI3MjkiIHkyPSIyNTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjU1IiB4Mj0iNzI5IiB5Mj0iMjU1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI1MiIgeDI9IjcyOSIgeTI9IjI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNDkiIHgyPSI3MjkiIHkyPSIyNDkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQ1IiB4Mj0iNzI5IiB5Mj0iMjQ1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0MiIgeDI9IjcyOSIgeTI9IjI0MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzgiIHgyPSI3MjkiIHkyPSIyMzgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjM1IiB4Mj0iNzI5IiB5Mj0iMjM1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzMiIgeDI9IjcyOSIgeTI9IjIzMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjgiIHgyPSI3MjkiIHkyPSIyMjgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjI1IiB4Mj0iNzI5IiB5Mj0iMjI1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIyMiIgeDI9IjcyOSIgeTI9IjIyMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTgiIHgyPSI3MjkiIHkyPSIyMTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjE1IiB4Mj0iNzI5IiB5Mj0iMjE1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxMSIgeDI9IjcyOSIgeTI9IjIxMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDgiIHgyPSI3MjkiIHkyPSIyMDgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjA1IiB4Mj0iNzI5IiB5Mj0iMjA1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwMSIgeDI9IjcyOSIgeTI9IjIwMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxOTgiIHgyPSI3MjkiIHkyPSIxOTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTk1IiB4Mj0iNzI5IiB5Mj0iMTk1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE5MSIgeDI9IjcyOSIgeTI9IjE5MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxODgiIHgyPSI3MjkiIHkyPSIxODgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTg1IiB4Mj0iNzI5IiB5Mj0iMTg1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4MSIgeDI9IjcyOSIgeTI9IjE4MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzgiIHgyPSI3MjkiIHkyPSIxNzgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTc0IiB4Mj0iNzI5IiB5Mj0iMTc0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE3MSIgeDI9IjcyOSIgeTI9IjE3MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjgiIHgyPSI3MjkiIHkyPSIxNjgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTY0IiB4Mj0iNzI5IiB5Mj0iMTY0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE2MSIgeDI9IjcyOSIgeTI9IjE2MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTgiIHgyPSI3MjkiIHkyPSIxNTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTU0IiB4Mj0iNzI5IiB5Mj0iMTU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1MSIgeDI9IjcyOSIgeTI9IjE1MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDciIHgyPSI3MjkiIHkyPSIxNDciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQ0IiB4Mj0iNzI5IiB5Mj0iMTQ0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0MSIgeDI9IjcyOSIgeTI9IjE0MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzciIHgyPSI3MjkiIHkyPSIxMzciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTM0IiB4Mj0iNzI5IiB5Mj0iMTM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzMSIgeDI9IjcyOSIgeTI9IjEzMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMjciIHgyPSI3MjkiIHkyPSIxMjciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTI0IiB4Mj0iNzI5IiB5Mj0iMTI0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyMSIgeDI9IjcyOSIgeTI9IjEyMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMTciIHgyPSI3MjkiIHkyPSIxMTciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTE0IiB4Mj0iNzI5IiB5Mj0iMTE0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjExMCIgeDI9IjcyOSIgeTI9IjExMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDciIHgyPSI3MjkiIHkyPSIxMDciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTA0IiB4Mj0iNzI5IiB5Mj0iMTA0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEwMCIgeDI9IjcyOSIgeTI9IjEwMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI5NyIgeDI9IjcyOSIgeTI9Ijk3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijk0IiB4Mj0iNzI5IiB5Mj0iOTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTAiIHgyPSI3MjkiIHkyPSI5MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4NyIgeDI9IjcyOSIgeTI9Ijg3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjgzIiB4Mj0iNzI5IiB5Mj0iODMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODAiIHgyPSI3MjkiIHkyPSI4MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI3NyIgeDI9IjcyOSIgeTI9Ijc3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjczIiB4Mj0iNzI5IiB5Mj0iNzMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzAiIHgyPSI3MjkiIHkyPSI3MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2NyIgeDI9IjcyOSIgeTI9IjY3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjYzIiB4Mj0iNzI5IiB5Mj0iNjMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjAiIHgyPSI3MjkiIHkyPSI2MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI1NyIgeDI9IjcyOSIgeTI9IjU3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjUzIiB4Mj0iNzI5IiB5Mj0iNTMiLz4KPHRleHQgeD0iMzAiIHk9IjE5NiIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgdHJhbnNmb3JtPSJyb3RhdGUoMjcwLCAzMCwgMTk2KSI+CnBvaW50cwo8L3RleHQ+Cjx0ZXh0IHg9IjQwMCIgeT0iMzcwIiBkeT0iLTAuNWV4IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KbWF0Y2ggbnVtYmVyIChjaHJvbm9sb2dpY2FsKQo8L3RleHQ+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3NCIgeTE9IjMzOSIgeDI9Ijc0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE2OCIgeTE9IjMzOSIgeDI9IjE2OCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNjIiIHkxPSIzMzkiIHgyPSIyNjIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzU3IiB5MT0iMzM5IiB4Mj0iMzU3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ1MSIgeTE9IjMzOSIgeDI9IjQ1MSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NDUiIHkxPSIzMzkiIHgyPSI1NDUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjM5IiB5MT0iMzM5IiB4Mj0iNjM5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzM5IiB4Mj0iNzI5IiB5Mj0iMzM5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwNiIgeDI9IjcyOSIgeTI9IjMwNiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzIiIHgyPSI3MjkiIHkyPSIyNzIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjM4IiB4Mj0iNzI5IiB5Mj0iMjM4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwNSIgeDI9IjcyOSIgeTI9IjIwNSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzEiIHgyPSI3MjkiIHkyPSIxNzEiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTM3IiB4Mj0iNzI5IiB5Mj0iMTM3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEwNCIgeDI9IjcyOSIgeTI9IjEwNCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI3MCIgeDI9IjcyOSIgeTI9IjcwIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2OSw1MiA2OSwzMzkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIzMzkiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwzMzkgNjksMzM5ICIvPgo8dGV4dCB4PSI2MCIgeT0iMzA2IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDMwNiA2OSwzMDYgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyNzIiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjQwLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjcyIDY5LDI3MiAiLz4KPHRleHQgeD0iNjAiIHk9IjIzOCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KNjAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwyMzggNjksMjM4ICIvPgo8dGV4dCB4PSI2MCIgeT0iMjA1IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgo4MC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDIwNSA2OSwyMDUgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxNzEiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEwMC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDE3MSA2OSwxNzEgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxMzciIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEyMC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDEzNyA2OSwxMzcgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxMDQiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjE0MC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDEwNCA2OSwxMDQgIi8+Cjx0ZXh0IHg9IjYwIiB5PSI3MCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMTYwLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsNzAgNjksNzAgIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI3MCwzNDAgNzI5LDM0MCAiLz4KPHRleHQgeD0iNzQiIHk9IjM1MCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI3NCwzNDAgNzQsMzQ1ICIvPgo8dGV4dCB4PSIxNjgiIHk9IjM1MCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEwLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTY4LDM0MCAxNjgsMzQ1ICIvPgo8dGV4dCB4PSIyNjIiIHk9IjM1MCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMjYyLDM0MCAyNjIsMzQ1ICIvPgo8dGV4dCB4PSIzNTciIHk9IjM1MCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjMwLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMzU3LDM0MCAzNTcsMzQ1ICIvPgo8dGV4dCB4PSI0NTEiIHk9IjM1MCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjQwLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDUxLDM0MCA0NTEsMzQ1ICIvPgo8dGV4dCB4PSI1NDUiIHk9IjM1MCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjUwLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTQ1LDM0MCA1NDUsMzQ1ICIvPgo8dGV4dCB4PSI2MzkiIHk9IjM1MCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjYwLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjM5LDM0MCA2MzksMzQ1ICIvPgo8Y2lyY2xlIGN4PSI3NCIgY3k9IjMzNCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iODQiIGN5PSIzMzQiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjkzIiBjeT0iMzM0IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIxMDIiIGN5PSIzMzQiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjExMiIgY3k9IjMzMyIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTIxIiBjeT0iMzMxIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIxMzEiIGN5PSIzMjYiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjE0MCIgY3k9IjMyMSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTUwIiBjeT0iMzE2IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIxNTkiIGN5PSIzMTEiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjE2OCIgY3k9IjMwNiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTc4IiBjeT0iMzAxIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIxODciIGN5PSIyOTYiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjE5NyIgY3k9IjI5MSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMjA2IiBjeT0iMjg2IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyMTUiIGN5PSIyODEiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjIyNSIgY3k9IjI3NSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMjM0IiBjeT0iMjcwIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyNDQiIGN5PSIyNjUiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjI1MyIgY3k9IjI2MCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMjYyIiBjeT0iMjU5IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyNzIiIGN5PSIyNTQiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjI4MSIgY3k9IjI0OSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMjkxIiBjeT0iMjQzIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIzMDAiIGN5PSIyMzgiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjMxMCIgY3k9IjIzNyIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMzE5IiBjeT0iMjMyIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIzMjgiIGN5PSIyMjciIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjMzOCIgY3k9IjIyMiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMzQ3IiBjeT0iMjIyIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIzNTciIGN5PSIyMTciIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjM2NiIgY3k9IjIxMSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMzc1IiBjeT0iMjA2IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIzODUiIGN5PSIyMDEiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjM5NCIgY3k9IjE5NiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDA0IiBjeT0iMTkxIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI0MTMiIGN5PSIxODYiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjQyMyIgY3k9IjE4MSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDMyIiBjeT0iMTc2IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI0NDEiIGN5PSIxNzEiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjQ1MSIgY3k9IjE2NiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDYwIiBjeT0iMTY0IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI0NzAiIGN5PSIxNjMiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjQ3OSIgY3k9IjE2MyIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDg4IiBjeT0iMTYzIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI0OTgiIGN5PSIxNjEiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjUwNyIgY3k9IjE2MSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNTE3IiBjeT0iMTYxIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI1MjYiIGN5PSIxNTYiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjUzNiIgY3k9IjE1MSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNTQ1IiBjeT0iMTQ2IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI1NTQiIGN5PSIxNDEiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjU2NCIgY3k9IjEzNiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNTczIiBjeT0iMTMxIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI1ODMiIGN5PSIxMjYiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjU5MiIgY3k9IjEyMSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNjAxIiBjeT0iMTE1IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI2MTEiIGN5PSIxMTAiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjYyMCIgY3k9IjEwOSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNjMwIiBjeT0iMTA0IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI2MzkiIGN5PSI5OSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNjQ4IiBjeT0iOTciIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjY1OCIgY3k9Ijk1IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI2NjciIGN5PSI5MCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNjc3IiBjeT0iODkiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjY4NiIgY3k9Ijg3IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI2OTYiIGN5PSI4NyIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNzA1IiBjeT0iODciIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjcxNCIgY3k9IjgyIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI3MjQiIGN5PSI4MCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDBGRiIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9Ijc0LDMzNCA4NCwzMzQgOTMsMzM0IDEwMiwzMzQgMTEyLDMzMyAxMjEsMzMxIDEzMSwzMjYgMTQwLDMyMSAxNTAsMzE2IDE1OSwzMTEgMTY4LDMwNiAxNzgsMzAxIDE4NywyOTYgMTk3LDI5MSAyMDYsMjg2IDIxNSwyODEgMjI1LDI3NSAyMzQsMjcwIDI0NCwyNjUgMjUzLDI2MCAyNjIsMjU5IDI3MiwyNTQgMjgxLDI0OSAyOTEsMjQzIDMwMCwyMzggMzEwLDIzNyAzMTksMjMyIDMyOCwyMjcgMzM4LDIyMiAzNDcsMjIyIDM1NywyMTcgMzY2LDIxMSAzNzUsMjA2IDM4NSwyMDEgMzk0LDE5NiA0MDQsMTkxIDQxMywxODYgNDIzLDE4MSA0MzIsMTc2IDQ0MSwxNzEgNDUxLDE2NiA0NjAsMTY0IDQ3MCwxNjMgNDc5LDE2MyA0ODgsMTYzIDQ5OCwxNjEgNTA3LDE2MSA1MTcsMTYxIDUyNiwxNTYgNTM2LDE1MSA1NDUsMTQ2IDU1NCwxNDEgNTY0LDEzNiA1NzMsMTMxIDU4MywxMjYgNTkyLDEyMSA2MDEsMTE1IDYxMSwxMTAgNjIwLDEwOSA2MzAsMTA0IDYzOSw5OSA2NDgsOTcgNjU4LDk1IDY2Nyw5MCA2NzcsODkgNjg2LDg3IDY5Niw4NyA3MDUsODcgNzE0LDgyIDcyNCw4MCAiLz4KPC9zdmc+)

## Discussion

Barcelona's 2008–09 season under Pep Guardiola is widely regarded as one of the
greatest club seasons ever: a Champions League won in Rome over Manchester
United, a La Liga title, and a domestic cup treble alongside it. The database
coverage of this season is good — La Liga and Champions League fixtures dominate
the record — though the smaller super-cup competitions may be underrepresented,
which is worth remembering when reading the competition split.

## Conclusion

The tables document a season that collected trophies across every available
competition — the benchmark against which all others are measured.
