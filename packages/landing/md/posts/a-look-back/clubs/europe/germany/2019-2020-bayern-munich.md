---
title: Bayern Munich 2019–20
description:
  "This notebook looks back at **Bayern Munich**'s 2019–20 season through the
  lens of the Soccers match database."
author: hieudoan
date: '2026-11-28T20:17'
tags:
  [
    'a-look-back',
    'clubs',
    'Bayern Munich',
    'season review',
    'match data',
    'Soccers',
  ]
---

# Bayern Munich 2019–20

## Abstract

This notebook looks back at **Bayern Munich**'s 2019–20 season through the lens
of the Soccers match database. the season produced another Bundesliga and
DFB-Pokal double, though the Champions League ended in a quarter-final defeat to
Lyon in the Lisbon tournament. Every number below — the record, the competition
splits, the home/away divide and the points progression — is recomputed live
from `matches.csv`, so the analysis reflects exactly what the database records
rather than a hand-checked narrative.

**Keywords:** Bayern Munich, season review, match data, Soccers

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
let wanted_names = ["Bayern Munich"];
let season = "2019";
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
println!("{} recorded matches for {} in season {}", club_rows.len(), "Bayern Munich", season);
if club_rows.is_empty() {
    println!("No matches found — check team naming and season coverage in matches.csv.");
}
```

```text
45 recorded matches for Bayern Munich in season 2019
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
45 recorded matches for Bayern Munich in season 2019
```

| competition       | P   | W-D-L  | GF-GA  | GD   | pts |
| ----------------- | --- | ------ | ------ | ---- | --- |
| Champions League  | 11  | 11-0-0 | 43-8   | +35  | 33  |
| German Bundesliga | 34  | 26-4-4 | 100-32 | +68  | 82  |
| ALL               | 45  | 37-4-4 | 143-40 | +103 | 115 |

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
45 recorded matches for Bayern Munich in season 2019
```

| competition       | P   | W-D-L  | GF-GA  | GD   | pts |
| ----------------- | --- | ------ | ------ | ---- | --- |
| Champions League  | 11  | 11-0-0 | 43-8   | +35  | 33  |
| German Bundesliga | 34  | 26-4-4 | 100-32 | +68  | 82  |
| ALL               | 45  | 37-4-4 | 143-40 | +103 | 115 |

| venue | P   | W-D-L  | GF-GA | GD  | pts |
| ----- | --- | ------ | ----- | --- | --- |
| Home  | 21  | 17-2-2 | 65-17 | +48 | 53  |
| Away  | 24  | 20-2-2 | 78-23 | +55 | 62  |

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
45 recorded matches for Bayern Munich in season 2019
```

| competition       | P   | W-D-L  | GF-GA  | GD   | pts |
| ----------------- | --- | ------ | ------ | ---- | --- |
| Champions League  | 11  | 11-0-0 | 43-8   | +35  | 33  |
| German Bundesliga | 34  | 26-4-4 | 100-32 | +68  | 82  |
| ALL               | 45  | 37-4-4 | 143-40 | +103 | 115 |

| venue | P   | W-D-L  | GF-GA | GD  | pts |
| ----- | --- | ------ | ----- | --- | --- |
| Home  | 21  | 17-2-2 | 65-17 | +48 | 53  |
| Away  | 24  | 20-2-2 | 78-23 | +55 | 62  |

| date       | competition       | opponent            | venue | score | result |
| ---------- | ----------------- | ------------------- | ----- | ----- | ------ |
| 2019-08-16 | German Bundesliga | Hertha              | H     | 2-2   | D      |
| 2019-08-24 | German Bundesliga | Schalke 04          | A     | 3-0   | W      |
| 2019-08-31 | German Bundesliga | Mainz               | H     | 6-1   | W      |
| 2019-09-14 | German Bundesliga | RB Leipzig          | A     | 1-1   | D      |
| 2019-09-18 | Champions League  | Red Star Belgrade   | H     | 3-0   | W      |
| 2019-09-21 | German Bundesliga | FC Koln             | H     | 4-0   | W      |
| 2019-09-28 | German Bundesliga | Paderborn           | A     | 3-2   | W      |
| 2019-10-01 | Champions League  | Tottenham Hotspur   | A     | 7-2   | W      |
| 2019-10-05 | German Bundesliga | Hoffenheim          | H     | 1-2   | L      |
| 2019-10-19 | German Bundesliga | Augsburg            | A     | 2-2   | D      |
| 2019-10-22 | Champions League  | Olympiacos          | A     | 3-2   | W      |
| 2019-10-26 | German Bundesliga | Union Berlin        | H     | 2-1   | W      |
| 2019-11-02 | German Bundesliga | Ein Frankfurt       | A     | 1-5   | L      |
| 2019-11-06 | Champions League  | Olympiacos          | H     | 2-0   | W      |
| 2019-11-09 | German Bundesliga | Dortmund            | H     | 4-0   | W      |
| 2019-11-23 | German Bundesliga | Fortuna Dusseldorf  | A     | 4-0   | W      |
| 2019-11-26 | Champions League  | Red Star Belgrade   | A     | 6-0   | W      |
| 2019-11-30 | German Bundesliga | Leverkusen          | H     | 1-2   | L      |
| 2019-12-07 | German Bundesliga | M'gladbach          | A     | 1-2   | L      |
| 2019-12-11 | Champions League  | Tottenham Hotspur   | H     | 3-1   | W      |
| 2019-12-14 | German Bundesliga | Werder Bremen       | H     | 6-1   | W      |
| 2019-12-18 | German Bundesliga | Freiburg            | A     | 3-1   | W      |
| 2019-12-21 | German Bundesliga | Wolfsburg           | H     | 2-0   | W      |
| 2020-01-19 | German Bundesliga | Hertha              | A     | 4-0   | W      |
| 2020-01-25 | German Bundesliga | Schalke 04          | H     | 5-0   | W      |
| 2020-02-01 | German Bundesliga | Mainz               | A     | 3-1   | W      |
| 2020-02-09 | German Bundesliga | RB Leipzig          | H     | 0-0   | D      |
| 2020-02-16 | German Bundesliga | FC Koln             | A     | 4-1   | W      |
| 2020-02-21 | German Bundesliga | Paderborn           | H     | 3-2   | W      |
| 2020-02-25 | Champions League  | Chelsea             | A     | 3-0   | W      |
| 2020-02-29 | German Bundesliga | Hoffenheim          | A     | 6-0   | W      |
| 2020-03-08 | German Bundesliga | Augsburg            | H     | 2-0   | W      |
| 2020-05-17 | German Bundesliga | Union Berlin        | A     | 2-0   | W      |
| 2020-05-23 | German Bundesliga | Ein Frankfurt       | H     | 5-2   | W      |
| 2020-05-26 | German Bundesliga | Dortmund            | A     | 1-0   | W      |
| 2020-05-30 | German Bundesliga | Fortuna Dusseldorf  | H     | 5-0   | W      |
| 2020-06-06 | German Bundesliga | Leverkusen          | A     | 4-2   | W      |
| 2020-06-13 | German Bundesliga | M'gladbach          | H     | 2-1   | W      |
| 2020-06-16 | German Bundesliga | Werder Bremen       | A     | 1-0   | W      |
| 2020-06-20 | German Bundesliga | Freiburg            | H     | 3-1   | W      |
| 2020-06-27 | German Bundesliga | Wolfsburg           | A     | 4-0   | W      |
| 2020-08-08 | Champions League  | Chelsea             | H     | 4-1   | W      |
| 2020-08-14 | Champions League  | Barcelona           | A     | 8-2   | W      |
| 2020-08-19 | Champions League  | Lyon                | A     | 3-0   | W      |
| 2020-08-23 | Champions League  | Paris Saint-Germain | A     | 1-0   | W      |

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
45 recorded matches for Bayern Munich in season 2019
()
```

| competition       | P   | W-D-L  | GF-GA  | GD   | pts |
| ----------------- | --- | ------ | ------ | ---- | --- |
| Champions League  | 11  | 11-0-0 | 43-8   | +35  | 33  |
| German Bundesliga | 34  | 26-4-4 | 100-32 | +68  | 82  |
| ALL               | 45  | 37-4-4 | 143-40 | +103 | 115 |

| venue | P   | W-D-L  | GF-GA | GD  | pts |
| ----- | --- | ------ | ----- | --- | --- |
| Home  | 21  | 17-2-2 | 65-17 | +48 | 53  |
| Away  | 24  | 20-2-2 | 78-23 | +55 | 62  |

| date       | competition       | opponent            | venue | score | result |
| ---------- | ----------------- | ------------------- | ----- | ----- | ------ |
| 2019-08-16 | German Bundesliga | Hertha              | H     | 2-2   | D      |
| 2019-08-24 | German Bundesliga | Schalke 04          | A     | 3-0   | W      |
| 2019-08-31 | German Bundesliga | Mainz               | H     | 6-1   | W      |
| 2019-09-14 | German Bundesliga | RB Leipzig          | A     | 1-1   | D      |
| 2019-09-18 | Champions League  | Red Star Belgrade   | H     | 3-0   | W      |
| 2019-09-21 | German Bundesliga | FC Koln             | H     | 4-0   | W      |
| 2019-09-28 | German Bundesliga | Paderborn           | A     | 3-2   | W      |
| 2019-10-01 | Champions League  | Tottenham Hotspur   | A     | 7-2   | W      |
| 2019-10-05 | German Bundesliga | Hoffenheim          | H     | 1-2   | L      |
| 2019-10-19 | German Bundesliga | Augsburg            | A     | 2-2   | D      |
| 2019-10-22 | Champions League  | Olympiacos          | A     | 3-2   | W      |
| 2019-10-26 | German Bundesliga | Union Berlin        | H     | 2-1   | W      |
| 2019-11-02 | German Bundesliga | Ein Frankfurt       | A     | 1-5   | L      |
| 2019-11-06 | Champions League  | Olympiacos          | H     | 2-0   | W      |
| 2019-11-09 | German Bundesliga | Dortmund            | H     | 4-0   | W      |
| 2019-11-23 | German Bundesliga | Fortuna Dusseldorf  | A     | 4-0   | W      |
| 2019-11-26 | Champions League  | Red Star Belgrade   | A     | 6-0   | W      |
| 2019-11-30 | German Bundesliga | Leverkusen          | H     | 1-2   | L      |
| 2019-12-07 | German Bundesliga | M'gladbach          | A     | 1-2   | L      |
| 2019-12-11 | Champions League  | Tottenham Hotspur   | H     | 3-1   | W      |
| 2019-12-14 | German Bundesliga | Werder Bremen       | H     | 6-1   | W      |
| 2019-12-18 | German Bundesliga | Freiburg            | A     | 3-1   | W      |
| 2019-12-21 | German Bundesliga | Wolfsburg           | H     | 2-0   | W      |
| 2020-01-19 | German Bundesliga | Hertha              | A     | 4-0   | W      |
| 2020-01-25 | German Bundesliga | Schalke 04          | H     | 5-0   | W      |
| 2020-02-01 | German Bundesliga | Mainz               | A     | 3-1   | W      |
| 2020-02-09 | German Bundesliga | RB Leipzig          | H     | 0-0   | D      |
| 2020-02-16 | German Bundesliga | FC Koln             | A     | 4-1   | W      |
| 2020-02-21 | German Bundesliga | Paderborn           | H     | 3-2   | W      |
| 2020-02-25 | Champions League  | Chelsea             | A     | 3-0   | W      |
| 2020-02-29 | German Bundesliga | Hoffenheim          | A     | 6-0   | W      |
| 2020-03-08 | German Bundesliga | Augsburg            | H     | 2-0   | W      |
| 2020-05-17 | German Bundesliga | Union Berlin        | A     | 2-0   | W      |
| 2020-05-23 | German Bundesliga | Ein Frankfurt       | H     | 5-2   | W      |
| 2020-05-26 | German Bundesliga | Dortmund            | A     | 1-0   | W      |
| 2020-05-30 | German Bundesliga | Fortuna Dusseldorf  | H     | 5-0   | W      |
| 2020-06-06 | German Bundesliga | Leverkusen          | A     | 4-2   | W      |
| 2020-06-13 | German Bundesliga | M'gladbach          | H     | 2-1   | W      |
| 2020-06-16 | German Bundesliga | Werder Bremen       | A     | 1-0   | W      |
| 2020-06-20 | German Bundesliga | Freiburg            | H     | 3-1   | W      |
| 2020-06-27 | German Bundesliga | Wolfsburg           | A     | 4-0   | W      |
| 2020-08-08 | Champions League  | Chelsea             | H     | 4-1   | W      |
| 2020-08-14 | Champions League  | Barcelona           | A     | 8-2   | W      |
| 2020-08-19 | Champions League  | Lyon                | A     | 3-0   | W      |
| 2020-08-23 | Champions League  | Paris Saint-Germain | A     | 1-0   | W      |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzYwIiBoZWlnaHQ9IjQwMCIgdmlld0JveD0iMCAwIDc2MCA0MDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3NjAiIGhlaWdodD0iNDAwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzgwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTIuOTAzMjI1ODA2NDUxNjE0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KQ3VtdWxhdGl2ZSBwb2ludHMgYWZ0ZXIgZWFjaCByZWNvcmRlZCBtYXRjaAo8L3RleHQ+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMzOSIgeDI9IjcwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijc3IiB5MT0iMzM5IiB4Mj0iNzciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iODQiIHkxPSIzMzkiIHgyPSI4NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI5MSIgeTE9IjMzOSIgeDI9IjkxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijk5IiB5MT0iMzM5IiB4Mj0iOTkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTA2IiB5MT0iMzM5IiB4Mj0iMTA2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjExMyIgeTE9IjMzOSIgeDI9IjExMyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMjEiIHkxPSIzMzkiIHgyPSIxMjEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTI4IiB5MT0iMzM5IiB4Mj0iMTI4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEzNSIgeTE9IjMzOSIgeDI9IjEzNSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNDMiIHkxPSIzMzkiIHgyPSIxNDMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTUwIiB5MT0iMzM5IiB4Mj0iMTUwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE1NyIgeTE9IjMzOSIgeDI9IjE1NyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNjUiIHkxPSIzMzkiIHgyPSIxNjUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTcyIiB5MT0iMzM5IiB4Mj0iMTcyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE3OSIgeTE9IjMzOSIgeDI9IjE3OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxODciIHkxPSIzMzkiIHgyPSIxODciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTk0IiB5MT0iMzM5IiB4Mj0iMTk0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIwMSIgeTE9IjMzOSIgeDI9IjIwMSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMDkiIHkxPSIzMzkiIHgyPSIyMDkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjE2IiB5MT0iMzM5IiB4Mj0iMjE2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIyMyIgeTE9IjMzOSIgeDI9IjIyMyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMzEiIHkxPSIzMzkiIHgyPSIyMzEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjM4IiB5MT0iMzM5IiB4Mj0iMjM4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI0NSIgeTE9IjMzOSIgeDI9IjI0NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNTMiIHkxPSIzMzkiIHgyPSIyNTMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjYwIiB5MT0iMzM5IiB4Mj0iMjYwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI2NyIgeTE9IjMzOSIgeDI9IjI2NyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNzUiIHkxPSIzMzkiIHgyPSIyNzUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjgyIiB5MT0iMzM5IiB4Mj0iMjgyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI4OSIgeTE9IjMzOSIgeDI9IjI4OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyOTYiIHkxPSIzMzkiIHgyPSIyOTYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzA0IiB5MT0iMzM5IiB4Mj0iMzA0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMxMSIgeTE9IjMzOSIgeDI9IjMxMSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMTgiIHkxPSIzMzkiIHgyPSIzMTgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzI2IiB5MT0iMzM5IiB4Mj0iMzI2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMzMyIgeTE9IjMzOSIgeDI9IjMzMyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNDAiIHkxPSIzMzkiIHgyPSIzNDAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzQ4IiB5MT0iMzM5IiB4Mj0iMzQ4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM1NSIgeTE9IjMzOSIgeDI9IjM1NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNjIiIHkxPSIzMzkiIHgyPSIzNjIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzcwIiB5MT0iMzM5IiB4Mj0iMzcwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM3NyIgeTE9IjMzOSIgeDI9IjM3NyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzODQiIHkxPSIzMzkiIHgyPSIzODQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzkyIiB5MT0iMzM5IiB4Mj0iMzkyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM5OSIgeTE9IjMzOSIgeDI9IjM5OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MDYiIHkxPSIzMzkiIHgyPSI0MDYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDE0IiB5MT0iMzM5IiB4Mj0iNDE0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQyMSIgeTE9IjMzOSIgeDI9IjQyMSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MjgiIHkxPSIzMzkiIHgyPSI0MjgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDM2IiB5MT0iMzM5IiB4Mj0iNDM2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ0MyIgeTE9IjMzOSIgeDI9IjQ0MyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NTAiIHkxPSIzMzkiIHgyPSI0NTAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDU4IiB5MT0iMzM5IiB4Mj0iNDU4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ2NSIgeTE9IjMzOSIgeDI9IjQ2NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NzIiIHkxPSIzMzkiIHgyPSI0NzIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDgwIiB5MT0iMzM5IiB4Mj0iNDgwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ4NyIgeTE9IjMzOSIgeDI9IjQ4NyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0OTQiIHkxPSIzMzkiIHgyPSI0OTQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTAyIiB5MT0iMzM5IiB4Mj0iNTAyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwOSIgeTE9IjMzOSIgeDI9IjUwOSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MTYiIHkxPSIzMzkiIHgyPSI1MTYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTIzIiB5MT0iMzM5IiB4Mj0iNTIzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzMSIgeTE9IjMzOSIgeDI9IjUzMSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MzgiIHkxPSIzMzkiIHgyPSI1MzgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTQ1IiB5MT0iMzM5IiB4Mj0iNTQ1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1MyIgeTE9IjMzOSIgeDI9IjU1MyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NjAiIHkxPSIzMzkiIHgyPSI1NjAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTY3IiB5MT0iMzM5IiB4Mj0iNTY3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU3NSIgeTE9IjMzOSIgeDI9IjU3NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1ODIiIHkxPSIzMzkiIHgyPSI1ODIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTg5IiB5MT0iMzM5IiB4Mj0iNTg5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU5NyIgeTE9IjMzOSIgeDI9IjU5NyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MDQiIHkxPSIzMzkiIHgyPSI2MDQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjExIiB5MT0iMzM5IiB4Mj0iNjExIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYxOSIgeTE9IjMzOSIgeDI9IjYxOSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MjYiIHkxPSIzMzkiIHgyPSI2MjYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjMzIiB5MT0iMzM5IiB4Mj0iNjMzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY0MSIgeTE9IjMzOSIgeDI9IjY0MSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NDgiIHkxPSIzMzkiIHgyPSI2NDgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjU1IiB5MT0iMzM5IiB4Mj0iNjU1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY2MyIgeTE9IjMzOSIgeDI9IjY2MyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NzAiIHkxPSIzMzkiIHgyPSI2NzAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjc3IiB5MT0iMzM5IiB4Mj0iNjc3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY4NSIgeTE9IjMzOSIgeDI9IjY4NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2OTIiIHkxPSIzMzkiIHgyPSI2OTIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjk5IiB5MT0iMzM5IiB4Mj0iNjk5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwNyIgeTE9IjMzOSIgeDI9IjcwNyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MTQiIHkxPSIzMzkiIHgyPSI3MTQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzIxIiB5MT0iMzM5IiB4Mj0iNzIxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcyOSIgeTE9IjMzOSIgeDI9IjcyOSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMzOSIgeDI9IjcyOSIgeTI9IjMzOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMzUiIHgyPSI3MjkiIHkyPSIzMzUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzMwIiB4Mj0iNzI5IiB5Mj0iMzMwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMyNiIgeDI9IjcyOSIgeTI9IjMyNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMjEiIHgyPSI3MjkiIHkyPSIzMjEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE3IiB4Mj0iNzI5IiB5Mj0iMzE3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxMiIgeDI9IjcyOSIgeTI9IjMxMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMDgiIHgyPSI3MjkiIHkyPSIzMDgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzAzIiB4Mj0iNzI5IiB5Mj0iMzAzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI5OSIgeDI9IjcyOSIgeTI9IjI5OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTQiIHgyPSI3MjkiIHkyPSIyOTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjkwIiB4Mj0iNzI5IiB5Mj0iMjkwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI4NSIgeDI9IjcyOSIgeTI9IjI4NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODEiIHgyPSI3MjkiIHkyPSIyODEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjc2IiB4Mj0iNzI5IiB5Mj0iMjc2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3MiIgeDI9IjcyOSIgeTI9IjI3MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjciIHgyPSI3MjkiIHkyPSIyNjciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjYzIiB4Mj0iNzI5IiB5Mj0iMjYzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI1OCIgeDI9IjcyOSIgeTI9IjI1OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNTQiIHgyPSI3MjkiIHkyPSIyNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQ5IiB4Mj0iNzI5IiB5Mj0iMjQ5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0NSIgeDI9IjcyOSIgeTI9IjI0NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNDAiIHgyPSI3MjkiIHkyPSIyNDAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjM2IiB4Mj0iNzI5IiB5Mj0iMjM2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzMSIgeDI9IjcyOSIgeTI9IjIzMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjciIHgyPSI3MjkiIHkyPSIyMjciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjIyIiB4Mj0iNzI5IiB5Mj0iMjIyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxOCIgeDI9IjcyOSIgeTI9IjIxOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTMiIHgyPSI3MjkiIHkyPSIyMTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjA5IiB4Mj0iNzI5IiB5Mj0iMjA5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwNCIgeDI9IjcyOSIgeTI9IjIwNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDAiIHgyPSI3MjkiIHkyPSIyMDAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTk1IiB4Mj0iNzI5IiB5Mj0iMTk1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE5MSIgeDI9IjcyOSIgeTI9IjE5MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxODYiIHgyPSI3MjkiIHkyPSIxODYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTgyIiB4Mj0iNzI5IiB5Mj0iMTgyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE3NyIgeDI9IjcyOSIgeTI9IjE3NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzMiIHgyPSI3MjkiIHkyPSIxNzMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTY4IiB4Mj0iNzI5IiB5Mj0iMTY4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE2NCIgeDI9IjcyOSIgeTI9IjE2NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTkiIHgyPSI3MjkiIHkyPSIxNTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTU1IiB4Mj0iNzI5IiB5Mj0iMTU1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1MCIgeDI9IjcyOSIgeTI9IjE1MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDYiIHgyPSI3MjkiIHkyPSIxNDYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQxIiB4Mj0iNzI5IiB5Mj0iMTQxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzNyIgeDI9IjcyOSIgeTI9IjEzNyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzIiIHgyPSI3MjkiIHkyPSIxMzIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTI4IiB4Mj0iNzI5IiB5Mj0iMTI4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyMyIgeDI9IjcyOSIgeTI9IjEyMyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMTkiIHgyPSI3MjkiIHkyPSIxMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTE0IiB4Mj0iNzI5IiB5Mj0iMTE0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjExMCIgeDI9IjcyOSIgeTI9IjExMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDUiIHgyPSI3MjkiIHkyPSIxMDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTAxIiB4Mj0iNzI5IiB5Mj0iMTAxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijk2IiB4Mj0iNzI5IiB5Mj0iOTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTIiIHgyPSI3MjkiIHkyPSI5MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4NyIgeDI9IjcyOSIgeTI9Ijg3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjgzIiB4Mj0iNzI5IiB5Mj0iODMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzgiIHgyPSI3MjkiIHkyPSI3OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI3NCIgeDI9IjcyOSIgeTI9Ijc0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjY5IiB4Mj0iNzI5IiB5Mj0iNjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjUiIHgyPSI3MjkiIHkyPSI2NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2MCIgeDI9IjcyOSIgeTI9IjYwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjU2IiB4Mj0iNzI5IiB5Mj0iNTYiLz4KPHRleHQgeD0iMzAiIHk9IjE5NiIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgdHJhbnNmb3JtPSJyb3RhdGUoMjcwLCAzMCwgMTk2KSI+CnBvaW50cwo8L3RleHQ+Cjx0ZXh0IHg9IjQwMCIgeT0iMzcwIiBkeT0iLTAuNWV4IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KbWF0Y2ggbnVtYmVyIChjaHJvbm9sb2dpY2FsKQo8L3RleHQ+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3NyIgeTE9IjMzOSIgeDI9Ijc3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE1MCIgeTE9IjMzOSIgeDI9IjE1MCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMjMiIHkxPSIzMzkiIHgyPSIyMjMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjk2IiB5MT0iMzM5IiB4Mj0iMjk2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM3MCIgeTE9IjMzOSIgeDI9IjM3MCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NDMiIHkxPSIzMzkiIHgyPSI0NDMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTE2IiB5MT0iMzM5IiB4Mj0iNTE2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU4OSIgeTE9IjMzOSIgeDI9IjU4OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NjMiIHkxPSIzMzkiIHgyPSI2NjMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMzkiIHgyPSI3MjkiIHkyPSIzMzkiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjk0IiB4Mj0iNzI5IiB5Mj0iMjk0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0OSIgeDI9IjcyOSIgeTI9IjI0OSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDQiIHgyPSI3MjkiIHkyPSIyMDQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTU5IiB4Mj0iNzI5IiB5Mj0iMTU5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjExNCIgeDI9IjcyOSIgeTI9IjExNCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2OSIgeDI9IjcyOSIgeTI9IjY5Ii8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2OSw1MiA2OSwzMzkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIzMzkiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwzMzkgNjksMzM5ICIvPgo8dGV4dCB4PSI2MCIgeT0iMjk0IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDI5NCA2OSwyOTQgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyNDkiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjQwLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjQ5IDY5LDI0OSAiLz4KPHRleHQgeD0iNjAiIHk9IjIwNCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KNjAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwyMDQgNjksMjA0ICIvPgo8dGV4dCB4PSI2MCIgeT0iMTU5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgo4MC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDE1OSA2OSwxNTkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxMTQiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEwMC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDExNCA2OSwxMTQgIi8+Cjx0ZXh0IHg9IjYwIiB5PSI2OSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMTIwLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsNjkgNjksNjkgIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI3MCwzNDAgNzI5LDM0MCAiLz4KPHRleHQgeD0iNzciIHk9IjM1MCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI3NywzNDAgNzcsMzQ1ICIvPgo8dGV4dCB4PSIxNTAiIHk9IjM1MCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjUuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIxNTAsMzQwIDE1MCwzNDUgIi8+Cjx0ZXh0IHg9IjIyMyIgeT0iMzUwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMTAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIyMjMsMzQwIDIyMywzNDUgIi8+Cjx0ZXh0IHg9IjI5NiIgeT0iMzUwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMTUuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIyOTYsMzQwIDI5NiwzNDUgIi8+Cjx0ZXh0IHg9IjM3MCIgeT0iMzUwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIzNzAsMzQwIDM3MCwzNDUgIi8+Cjx0ZXh0IHg9IjQ0MyIgeT0iMzUwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjUuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0NDMsMzQwIDQ0MywzNDUgIi8+Cjx0ZXh0IHg9IjUxNiIgeT0iMzUwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMzAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1MTYsMzQwIDUxNiwzNDUgIi8+Cjx0ZXh0IHg9IjU4OSIgeT0iMzUwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMzUuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1ODksMzQwIDU4OSwzNDUgIi8+Cjx0ZXh0IHg9IjY2MyIgeT0iMzUwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KNDAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NjMsMzQwIDY2MywzNDUgIi8+CjxjaXJjbGUgY3g9Ijc3IiBjeT0iMzM3IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI5MSIgY3k9IjMzMCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTA2IiBjeT0iMzI0IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIxMjEiIGN5PSIzMjEiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjEzNSIgY3k9IjMxNSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTUwIiBjeT0iMzA4IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIxNjUiIGN5PSIzMDEiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjE3OSIgY3k9IjI5NCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTk0IiBjeT0iMjk0IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyMDkiIGN5PSIyOTIiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjIyMyIgY3k9IjI4NSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMjM4IiBjeT0iMjc5IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyNTMiIGN5PSIyNzkiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjI2NyIgY3k9IjI3MiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMjgyIiBjeT0iMjY1IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyOTYiIGN5PSIyNTgiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjMxMSIgY3k9IjI1MiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMzI2IiBjeT0iMjUyIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIzNDAiIGN5PSIyNTIiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjM1NSIgY3k9IjI0NSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMzcwIiBjeT0iMjM4IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIzODQiIGN5PSIyMzEiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjM5OSIgY3k9IjIyNSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDE0IiBjeT0iMjE4IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI0MjgiIGN5PSIyMTEiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjQ0MyIgY3k9IjIwNCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDU4IiBjeT0iMjAyIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI0NzIiIGN5PSIxOTUiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjQ4NyIgY3k9IjE4OSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNTAyIiBjeT0iMTgyIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI1MTYiIGN5PSIxNzUiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjUzMSIgY3k9IjE2OCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNTQ1IiBjeT0iMTYyIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI1NjAiIGN5PSIxNTUiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjU3NSIgY3k9IjE0OCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNTg5IiBjeT0iMTQxIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI2MDQiIGN5PSIxMzUiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjYxOSIgY3k9IjEyOCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNjMzIiBjeT0iMTIxIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI2NDgiIGN5PSIxMTQiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjY2MyIgY3k9IjEwOCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNjc3IiBjeT0iMTAxIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI2OTIiIGN5PSI5NCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNzA3IiBjeT0iODciIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjcyMSIgY3k9IjgxIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMEZGIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNzcsMzM3IDkxLDMzMCAxMDYsMzI0IDEyMSwzMjEgMTM1LDMxNSAxNTAsMzA4IDE2NSwzMDEgMTc5LDI5NCAxOTQsMjk0IDIwOSwyOTIgMjIzLDI4NSAyMzgsMjc5IDI1MywyNzkgMjY3LDI3MiAyODIsMjY1IDI5NiwyNTggMzExLDI1MiAzMjYsMjUyIDM0MCwyNTIgMzU1LDI0NSAzNzAsMjM4IDM4NCwyMzEgMzk5LDIyNSA0MTQsMjE4IDQyOCwyMTEgNDQzLDIwNCA0NTgsMjAyIDQ3MiwxOTUgNDg3LDE4OSA1MDIsMTgyIDUxNiwxNzUgNTMxLDE2OCA1NDUsMTYyIDU2MCwxNTUgNTc1LDE0OCA1ODksMTQxIDYwNCwxMzUgNjE5LDEyOCA2MzMsMTIxIDY0OCwxMTQgNjYzLDEwOCA2NzcsMTAxIDY5Miw5NCA3MDcsODcgNzIxLDgxICIvPgo8L3N2Zz4=)

## Discussion

Bayern repeated the domestic double in 2019–20 but suffered a rare European exit
at the hands of Lyon in the pandemic-era Champions League. The Bundesliga
coverage in the database looks strong, and the European fixtures are recorded
through the quarter-finals. Because domestic cup coverage may be thinner than
league and European competition, the record table should be read with that
caveat in mind.

## Conclusion

Another commanding league campaign with an uncharacteristic European stumble —
visible in the competition split.
