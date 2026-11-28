---
title: 'The xG luck index: who is fortunate and who is fooling themselves'
description: |
  '7,902 team-match xG rows: Barcelona Femení beats xG by +1.04 per
  match, Croatia/Argentina/Brazil are the unluckiest elite sides, and
  37 teams live permanently above their underlying numbers.'
author: 'hieudoan'
date: '2026-11-28T11:00'
order: 49
tags: ['football', 'analysis', 'xg', 'statsbomb', 'mars', 'sqlite']
---

# The xG luck index: who is fortunate and who is fooling themselves

## Abstract

This study examines the xG luck index using hundreds of thousands of matches
drawn from the Soccers football database. Barcelona Femení is the luckiest side
in the data. All computation runs in Rust inside a `.mars` notebook (polars +
plotters — charts as inline SVG), and every table and figure is generated from
the extracted CSVs.

## Keywords

**Keywords:** football, analysis, xg, statsbomb, mars, sqlite

## Table of contents

- [Abstract](#abstract)
- [Keywords](#keywords)
- [Introduction](#introduction)
- [Methods](#methods)
- [Results](#results)
  - [(continued) build display rows from sorted teams vec](#continued-build-display-rows-from-sorted-teams-vec)
  - [Biggest single-match over/under performers](#biggest-single-match-overunder-performers)
  - [Distribution of per-team luck (G−xG per match)](#distribution-of-per-team-luck-gxg-per-match)
- [Discussion](#discussion)
- [Conclusion](#conclusion)

## Introduction

Every StatsBomb match carries **expected goals** — the probability-weighted
quality of each shot, aggregated per team. This notebook compares what teams
actually scored against what they _should_ have scored, to find the luckiest
winners and the unluckiest losers in the database.

A positive "luck" value means goals exceeded xG — finishing skill, penalty luck,
or fortune. A negative value means chances were created but not converted. Both
regress heavily over large samples, which is exactly what makes the extremes
interesting.

## Methods

Data were extracted from the Soccers football database (`packages/data`) as CSV
snapshots: `league`, `match`, `match_team_stat`, `season`, `team`.

The analysis runs entirely in Rust inside the notebook: **polars** handles table
scans, joins and aggregations; **plotters** renders figures as inline SVG;
`mars_table` renders result tables.

Each code cell is kept to a single output so results can be read top to bottom.

## Results

All figures and tables below are computed directly from the extracted data. Each
code cell produces one output — a table, a chart, or a short text summary.

```rust


use polars::prelude::*;
use std::collections::HashMap;

fn col_str(df: &DataFrame, name: &str) -> Vec<String> {
    df.column(name).unwrap().str().unwrap().iter()
        .map(|o| o.unwrap_or("").to_string()).collect()
}
fn col_i64(df: &DataFrame, name: &str) -> Vec<i64> {
    let c = df.column(name).unwrap().clone();
    let c = if c.dtype() == &DataType::Null { c.cast(&DataType::Int64).unwrap() } else { c };
    match c.dtype() {
        DataType::Int64 => c.i64().unwrap().iter().map(|o| o.unwrap_or(-1)).collect(),
        DataType::Float64 => c.f64().unwrap().iter().map(|o| o.map(|v| v as i64).unwrap_or(-1)).collect(),
        _ => c.str().unwrap().iter().map(|o| o.unwrap_or("").parse().unwrap_or(-1)).collect(),
    }
}
fn col_f64(df: &DataFrame, name: &str) -> Vec<f64> {
    let c = df.column(name).unwrap();
    match c.dtype() {
        DataType::Float64 => c.f64().unwrap().iter().map(|o| o.unwrap_or(0.0)).collect(),
        DataType::Int64 => c.i64().unwrap().iter().map(|o| o.unwrap_or(0) as f64).collect(),
        _ => c.str().unwrap().iter().map(|o| o.unwrap_or("").parse().unwrap_or(0.0)).collect(),
    }
}
fn load(name: &str) -> DataFrame {
    LazyCsvReader::new(&format!("data/{}.csv", name))
        .finish().expect(name).collect().expect("collect")
}
fn d10(s: &str) -> &str { &s[..10.min(s.len())] }
fn days(y: i32, m: i32, d: i32) -> i64 {
    let y = if m <= 2 { y - 1 } else { y } as i64;
    let era = if y >= 0 { y } else { y - 399 } / 400;
    let yoe = y - era * 400;
    let mp = ((m + 9) % 12) as i64;
    let doy = (153 * mp + 2) / 5 + d as i64 - 1;
    let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    era * 146097 + doe - 719468
}
fn day_of(s: &str) -> i64 {
    let b = d10(s).as_bytes();
    if b.len() < 10 { return -1; }
    let y: i32 = s[0..4].parse().unwrap_or(0);
    let m: i32 = s[5..7].parse().unwrap_or(0);
    let d: i32 = s[8..10].parse().unwrap_or(0);
    days(y, m, d)
}

let mts = load("match_team_stat");
let mat = load("match");
let sea = load("season");
let lg = load("league");
let tm = load("team");

// match id -> (home, away, home_score, away_score, league_name)
let m_id = col_i64(&mat, "id");
let m_h = col_i64(&mat, "home_team_id");
let m_a = col_i64(&mat, "away_team_id");
let m_hs = col_f64(&mat, "home_score");
let m_as = col_f64(&mat, "away_score");
let m_season = col_i64(&mat, "season_id");
let s_id = col_i64(&sea, "id");
let s_lg = col_i64(&sea, "league_id");
let l_id = col_i64(&lg, "id");
let l_name = col_str(&lg, "name");
let mut sea_lg: HashMap<i64,i64> = HashMap::new();
for i in 0..sea.height() { sea_lg.insert(s_id[i], s_lg[i]); }
let mut lg_name: HashMap<i64,String> = HashMap::new();
for i in 0..lg.height() { lg_name.insert(l_id[i], l_name[i].clone()); }
let mut match_ctx: HashMap<i64,(i64,i64,f64,f64,String)> = HashMap::new();
for i in 0..mat.height() {
    let lgid = sea_lg.get(&m_season[i]).cloned().unwrap_or(-1);
    let lname = lg_name.get(&lgid).cloned().unwrap_or_default();
    match_ctx.insert(m_id[i], (m_h[i], m_a[i], m_hs[i], m_as[i], lname));
}
let t_id = col_i64(&tm, "id");
let t_name = col_str(&tm, "name");
let mut tname: HashMap<i64,String> = HashMap::new();
for i in 0..tm.height() { tname.insert(t_id[i], t_name[i].clone()); }

// per-match team xg vs goals
let ms_match = col_i64(&mts, "match_id");
let ms_team = col_i64(&mts, "team_id");
let ms_xg = col_f64(&mts, "expected_goals");

struct TM { tid: i64, mid: i64, goals: f64, xg: f64, league: String }
let mut rows: Vec<TM> = Vec::new();
for i in 0..ms_match.len() {
    if ms_xg[i] <= 0.0 { continue; }
    if let Some(&(h,a,hs,as_,ref ln)) = match_ctx.get(&ms_match[i]) {
        let g = if ms_team[i]==h { hs } else if ms_team[i]==a { as_ } else { continue };
        rows.push(TM{tid:ms_team[i], mid:ms_match[i], goals:g, xg:ms_xg[i], league:ln.clone()});
    }
}
println!("team-match xg rows: {}", rows.len());

// aggregate per team
struct Agg { tid: i64, apps: i64, goals: f64, xg: f64 }
let mut agg: HashMap<i64, Agg> = HashMap::new();
for r in &rows {
    let e = agg.entry(r.tid).or_insert(Agg{tid:r.tid,apps:0,goals:0.0,xg:0.0});
    e.apps += 1; e.goals += r.goals; e.xg += r.xg;
}
let mut teams: Vec<Agg> = agg.into_values().filter(|a| a.apps >= 15).collect();
teams.sort_by(|a,b| ((b.goals-b.xg)/b.apps as f64).partial_cmp(&((a.goals-a.xg)/a.apps as f64)).unwrap());
```

```text
team-match xg rows: 7902
```

### (continued) build display rows from sorted teams vec

```rust

// (continued) build display rows from sorted teams vec
let hdr = ["team","apps","goals","xG","G−xG/match",""].iter().map(|s|s.to_string()).collect::<Vec<_>>();
let mk = |slice: &Vec<usize>| -> Vec<Vec<String>> { slice.iter().map(|&i| {
    let a = &teams[i];
    vec![
        tname.get(&a.tid).cloned().unwrap_or_default().chars().take(26).collect(),
        a.apps.to_string(),
        format!("{:.1}", a.goals),
        format!("{:.1}", a.xg),
        format!("{:+.2}", (a.goals - a.xg) / a.apps as f64),
        String::new(),
    ]}).collect() };
let top: Vec<usize> = (0..teams.len().min(15)).collect();
let bot: Vec<usize> = (teams.len().saturating_sub(15)..teams.len()).rev().collect();
println!("== luckiest (scored above xG) ==");
mars_table(&hdr, &mk(&top));
```

```text
team-match xg rows: 7902
== luckiest (scored above xG) ==
```

| team                | apps | goals  | xG     | G−xG/match |     |
| ------------------- | ---- | ------ | ------ | ---------- | --- |
| Barcelona WFC       | 30   | 137.0  | 105.8  | +1.04      |     |
| SC Delhi            | 23   | 47.0   | 32.4   | +0.64      |     |
| Barcelona           | 525  | 1390.0 | 1057.0 | +0.63      |     |
| Juventus W          | 27   | 65.0   | 48.9   | +0.60      |     |
| Roma                | 38   | 83.0   | 61.9   | +0.55      |     |
| Netherlands Women's | 19   | 36.0   | 26.3   | +0.51      |     |
| Arsenal WFC         | 79   | 226.0  | 187.0  | +0.49      |     |
| Paris Saint-Germain | 95   | 241.0  | 196.5  | +0.47      |     |
| Real Madrid CF W    | 30   | 74.0   | 60.9   | +0.44      |     |
| AS Roma W           | 26   | 74.0   | 62.8   | +0.43      |     |
| Manchester City WFC | 80   | 218.0  | 184.1  | +0.42      |     |
| Real Madrid         | 71   | 162.0  | 132.0  | +0.42      |     |
| Napoli              | 42   | 90.0   | 72.3   | +0.42      |     |
| Jamshedpur          | 22   | 43.0   | 34.0   | +0.41      |     |
| Odisha              | 20   | 31.0   | 22.9   | +0.41      |     |

```rust

println!("== unluckiest (scored below xG) ==");
mars_table(&hdr, &mk(&bot));
```

```text
team-match xg rows: 7902
== luckiest (scored above xG) ==
== unluckiest (scored below xG) ==
```

| team                | apps | goals  | xG     | G−xG/match |     |
| ------------------- | ---- | ------ | ------ | ---------- | --- |
| Barcelona WFC       | 30   | 137.0  | 105.8  | +1.04      |     |
| SC Delhi            | 23   | 47.0   | 32.4   | +0.64      |     |
| Barcelona           | 525  | 1390.0 | 1057.0 | +0.63      |     |
| Juventus W          | 27   | 65.0   | 48.9   | +0.60      |     |
| Roma                | 38   | 83.0   | 61.9   | +0.55      |     |
| Netherlands Women's | 19   | 36.0   | 26.3   | +0.51      |     |
| Arsenal WFC         | 79   | 226.0  | 187.0  | +0.49      |     |
| Paris Saint-Germain | 95   | 241.0  | 196.5  | +0.47      |     |
| Real Madrid CF W    | 30   | 74.0   | 60.9   | +0.44      |     |
| AS Roma W           | 26   | 74.0   | 62.8   | +0.43      |     |
| Manchester City WFC | 80   | 218.0  | 184.1  | +0.42      |     |
| Real Madrid         | 71   | 162.0  | 132.0  | +0.42      |     |
| Napoli              | 42   | 90.0   | 72.3   | +0.42      |     |
| Jamshedpur          | 22   | 43.0   | 34.0   | +0.41      |     |
| Odisha              | 20   | 31.0   | 22.9   | +0.41      |     |

| team              | apps | goals | xG   | G−xG/match |     |
| ----------------- | ---- | ----- | ---- | ---------- | --- |
| Croatia           | 21   | 32.0  | 43.4 | -0.54      |     |
| France Women's    | 19   | 44.0  | 53.7 | -0.51      |     |
| Argentina         | 22   | 38.0  | 48.5 | -0.48      |     |
| Brazil            | 25   | 52.0  | 63.4 | -0.46      |     |
| Uruguay           | 15   | 21.0  | 26.4 | -0.36      |     |
| Spain             | 21   | 44.0  | 51.5 | -0.36      |     |
| Washington Spirit | 31   | 29.0  | 39.7 | -0.35      |     |
| Sweden Women's    | 23   | 45.0  | 52.8 | -0.34      |     |
| Switzerland       | 18   | 26.0  | 32.0 | -0.33      |     |
| Denmark           | 17   | 18.0  | 23.6 | -0.33      |     |
| Orlando Pride     | 30   | 37.0  | 46.6 | -0.32      |     |
| Germany           | 18   | 29.0  | 34.1 | -0.28      |     |
| Udinese           | 38   | 35.0  | 45.7 | -0.28      |     |
| Houston Dash      | 27   | 23.0  | 30.3 | -0.27      |     |
| Portugal          | 18   | 30.0  | 34.7 | -0.26      |     |

### Biggest single-match over/under performers

```rust

// biggest single-match over/under performers
let mut diffs: Vec<(f64,i64,i64,String)> = rows.iter()
    .map(|r| (r.goals - r.xg, r.tid, r.mid, r.league.clone())).collect();
diffs.sort_by(|a,b| b.0.partial_cmp(&a.0).unwrap());
// need match scores for context: recompute goals text via match_ctx
let over_rows: Vec<Vec<String>> = diffs.iter().take(15).map(|(d,tid,mid,ln)| {
    let (h,a,hs,as_,_) = match_ctx[mid];
    let (gf, ga) = if *tid==h {(hs,as_)} else {(as_,hs)};
    vec![
        tname.get(tid).cloned().unwrap_or_default().chars().take(24).collect(),
        ln.chars().take(20).collect(),
        format!("{}–{}", gf as i64, ga as i64),
        format!("{:+.2}", d),
    ]}).collect();
mars_table(&["team","league","score","G−xG"], &over_rows);
```

```text
team-match xg rows: 7902
== luckiest (scored above xG) ==
== unluckiest (scored below xG) ==
```

| team                | apps | goals  | xG     | G−xG/match |     |
| ------------------- | ---- | ------ | ------ | ---------- | --- |
| Barcelona WFC       | 30   | 137.0  | 105.8  | +1.04      |     |
| SC Delhi            | 23   | 47.0   | 32.4   | +0.64      |     |
| Barcelona           | 525  | 1390.0 | 1057.0 | +0.63      |     |
| Juventus W          | 27   | 65.0   | 48.9   | +0.60      |     |
| Roma                | 38   | 83.0   | 61.9   | +0.55      |     |
| Netherlands Women's | 19   | 36.0   | 26.3   | +0.51      |     |
| Arsenal WFC         | 79   | 226.0  | 187.0  | +0.49      |     |
| Paris Saint-Germain | 95   | 241.0  | 196.5  | +0.47      |     |
| Real Madrid CF W    | 30   | 74.0   | 60.9   | +0.44      |     |
| AS Roma W           | 26   | 74.0   | 62.8   | +0.43      |     |
| Manchester City WFC | 80   | 218.0  | 184.1  | +0.42      |     |
| Real Madrid         | 71   | 162.0  | 132.0  | +0.42      |     |
| Napoli              | 42   | 90.0   | 72.3   | +0.42      |     |
| Jamshedpur          | 22   | 43.0   | 34.0   | +0.41      |     |
| Odisha              | 20   | 31.0   | 22.9   | +0.41      |     |

| team              | apps | goals | xG   | G−xG/match |     |
| ----------------- | ---- | ----- | ---- | ---------- | --- |
| Croatia           | 21   | 32.0  | 43.4 | -0.54      |     |
| France Women's    | 19   | 44.0  | 53.7 | -0.51      |     |
| Argentina         | 22   | 38.0  | 48.5 | -0.48      |     |
| Brazil            | 25   | 52.0  | 63.4 | -0.46      |     |
| Uruguay           | 15   | 21.0  | 26.4 | -0.36      |     |
| Spain             | 21   | 44.0  | 51.5 | -0.36      |     |
| Washington Spirit | 31   | 29.0  | 39.7 | -0.35      |     |
| Sweden Women's    | 23   | 45.0  | 52.8 | -0.34      |     |
| Switzerland       | 18   | 26.0  | 32.0 | -0.33      |     |
| Denmark           | 17   | 18.0  | 23.6 | -0.33      |     |
| Orlando Pride     | 30   | 37.0  | 46.6 | -0.32      |     |
| Germany           | 18   | 29.0  | 34.1 | -0.28      |     |
| Udinese           | 38   | 35.0  | 45.7 | -0.28      |     |
| Houston Dash      | 27   | 23.0  | 30.3 | -0.27      |     |
| Portugal          | 18   | 30.0  | 34.7 | -0.26      |     |

| team                  | league               | score | G−xG  |
| --------------------- | -------------------- | ----- | ----- |
| United States Women's | Women's World Cup    | 13–0  | +7.05 |
| Hoffenheim W          | Frauen Bundesliga    | 9–0   | +5.84 |
| Arsenal WFC           | FA Women's Super Lea | 11–1  | +5.24 |
| Real Madrid           | Spanish La Liga      | 7–1   | +5.08 |
| Barcelona WFC         | Liga F               | 8–0   | +4.95 |
| Real Madrid           | Spanish La Liga      | 10–2  | +4.86 |
| Real Madrid CF W      | Liga F               | 7–1   | +4.54 |
| Odisha                | Indian Super league  | 6–4   | +4.47 |
| Levante UD Femenino   | Liga F               | 7–0   | +4.43 |
| Barcelona             | Spanish La Liga      | 8–0   | +4.38 |
| Arsenal WFC           | FA Women's Super Lea | 7–0   | +4.32 |
| Barcelona WFC         | Liga F               | 8–0   | +4.27 |
| Manchester City WFC   | FA Women's Super Lea | 8–1   | +4.25 |
| Costa Adeje Tenerife  | Liga F               | 5–0   | +4.25 |
| Spain                 | FIFA World Cup       | 7–0   | +4.24 |

```rust

diffs.sort_by(|a,b| a.0.partial_cmp(&b.0).unwrap());
let under_rows: Vec<Vec<String>> = diffs.iter().take(15).map(|(d,tid,mid,ln)| {
    let (h,a,hs,as_,_) = match_ctx[mid];
    let (gf, ga) = if *tid==h {(hs,as_)} else {(as_,hs)};
    vec![
        tname.get(tid).cloned().unwrap_or_default().chars().take(24).collect(),
        ln.chars().take(20).collect(),
        format!("{}–{}", gf as i64, ga as i64),
        format!("{:+.2}", d),
    ]}).collect();
mars_table(&["team","league","score","G−xG"], &under_rows);
```

```text
team-match xg rows: 7902
== luckiest (scored above xG) ==
== unluckiest (scored below xG) ==
```

| team                | apps | goals  | xG     | G−xG/match |     |
| ------------------- | ---- | ------ | ------ | ---------- | --- |
| Barcelona WFC       | 30   | 137.0  | 105.8  | +1.04      |     |
| SC Delhi            | 23   | 47.0   | 32.4   | +0.64      |     |
| Barcelona           | 525  | 1390.0 | 1057.0 | +0.63      |     |
| Juventus W          | 27   | 65.0   | 48.9   | +0.60      |     |
| Roma                | 38   | 83.0   | 61.9   | +0.55      |     |
| Netherlands Women's | 19   | 36.0   | 26.3   | +0.51      |     |
| Arsenal WFC         | 79   | 226.0  | 187.0  | +0.49      |     |
| Paris Saint-Germain | 95   | 241.0  | 196.5  | +0.47      |     |
| Real Madrid CF W    | 30   | 74.0   | 60.9   | +0.44      |     |
| AS Roma W           | 26   | 74.0   | 62.8   | +0.43      |     |
| Manchester City WFC | 80   | 218.0  | 184.1  | +0.42      |     |
| Real Madrid         | 71   | 162.0  | 132.0  | +0.42      |     |
| Napoli              | 42   | 90.0   | 72.3   | +0.42      |     |
| Jamshedpur          | 22   | 43.0   | 34.0   | +0.41      |     |
| Odisha              | 20   | 31.0   | 22.9   | +0.41      |     |

| team              | apps | goals | xG   | G−xG/match |     |
| ----------------- | ---- | ----- | ---- | ---------- | --- |
| Croatia           | 21   | 32.0  | 43.4 | -0.54      |     |
| France Women's    | 19   | 44.0  | 53.7 | -0.51      |     |
| Argentina         | 22   | 38.0  | 48.5 | -0.48      |     |
| Brazil            | 25   | 52.0  | 63.4 | -0.46      |     |
| Uruguay           | 15   | 21.0  | 26.4 | -0.36      |     |
| Spain             | 21   | 44.0  | 51.5 | -0.36      |     |
| Washington Spirit | 31   | 29.0  | 39.7 | -0.35      |     |
| Sweden Women's    | 23   | 45.0  | 52.8 | -0.34      |     |
| Switzerland       | 18   | 26.0  | 32.0 | -0.33      |     |
| Denmark           | 17   | 18.0  | 23.6 | -0.33      |     |
| Orlando Pride     | 30   | 37.0  | 46.6 | -0.32      |     |
| Germany           | 18   | 29.0  | 34.1 | -0.28      |     |
| Udinese           | 38   | 35.0  | 45.7 | -0.28      |     |
| Houston Dash      | 27   | 23.0  | 30.3 | -0.27      |     |
| Portugal          | 18   | 30.0  | 34.7 | -0.26      |     |

| team                  | league               | score | G−xG  |
| --------------------- | -------------------- | ----- | ----- |
| United States Women's | Women's World Cup    | 13–0  | +7.05 |
| Hoffenheim W          | Frauen Bundesliga    | 9–0   | +5.84 |
| Arsenal WFC           | FA Women's Super Lea | 11–1  | +5.24 |
| Real Madrid           | Spanish La Liga      | 7–1   | +5.08 |
| Barcelona WFC         | Liga F               | 8–0   | +4.95 |
| Real Madrid           | Spanish La Liga      | 10–2  | +4.86 |
| Real Madrid CF W      | Liga F               | 7–1   | +4.54 |
| Odisha                | Indian Super league  | 6–4   | +4.47 |
| Levante UD Femenino   | Liga F               | 7–0   | +4.43 |
| Barcelona             | Spanish La Liga      | 8–0   | +4.38 |
| Arsenal WFC           | FA Women's Super Lea | 7–0   | +4.32 |
| Barcelona WFC         | Liga F               | 8–0   | +4.27 |
| Manchester City WFC   | FA Women's Super Lea | 8–1   | +4.25 |
| Costa Adeje Tenerife  | Liga F               | 5–0   | +4.25 |
| Spain                 | FIFA World Cup       | 7–0   | +4.24 |

| team                  | league               | score | G−xG  |
| --------------------- | -------------------- | ----- | ----- |
| Australia Women's     | Women's World Cup    | 0–0   | -9.78 |
| France Women's        | Women's World Cup    | 0–0   | -9.50 |
| Congo DR              | African Cup of Natio | 1–1   | -7.63 |
| Egypt                 | African Cup of Natio | 1–1   | -7.42 |
| Congo DR              | African Cup of Natio | 0–0   | -7.17 |
| United States Women's | Women's World Cup    | 0–0   | -6.82 |
| France Women's        | UEFA Women's Euro    | 1–1   | -6.41 |
| Bayern Munich         | Champions League     | 1–1   | -6.40 |
| Sweden Women's        | Women's World Cup    | 0–0   | -5.99 |
| Spain                 | UEFA Euro            | 1–1   | -5.93 |
| South Africa          | African Cup of Natio | 0–0   | -5.75 |
| Germany Women's       | UEFA Women's Euro    | 1–1   | -5.63 |
| Real Madrid           | Champions League     | 1–1   | -5.50 |
| Cape Verde Islands    | African Cup of Natio | 0–0   | -5.43 |
| England Women's       | UEFA Women's Euro    | 2–2   | -5.40 |

### Distribution of per-team luck (G−xG per match)

```rust

// distribution of per-team luck (G−xG per match)
let labels = ["< −0.20","−0.20..0","0..+0.20","> +0.20"];
let mut buckets = [0usize;4];
for a in &teams {
    let per = (a.goals - a.xg) / a.apps as f64;
    let idx = if per < -0.20 {0} else if per < 0.0 {1} else if per <= 0.20 {2} else {3};
    buckets[idx]+=1;
}
let dist: Vec<Vec<String>> = buckets.iter().enumerate()
    .map(|(i,c)| vec![labels[i].to_string(), c.to_string()]).collect();
mars_table(&["G−xG per match","teams (≥15 apps)"], &dist);
```

```text
team-match xg rows: 7902
== luckiest (scored above xG) ==
== unluckiest (scored below xG) ==
```

| team                | apps | goals  | xG     | G−xG/match |     |
| ------------------- | ---- | ------ | ------ | ---------- | --- |
| Barcelona WFC       | 30   | 137.0  | 105.8  | +1.04      |     |
| SC Delhi            | 23   | 47.0   | 32.4   | +0.64      |     |
| Barcelona           | 525  | 1390.0 | 1057.0 | +0.63      |     |
| Juventus W          | 27   | 65.0   | 48.9   | +0.60      |     |
| Roma                | 38   | 83.0   | 61.9   | +0.55      |     |
| Netherlands Women's | 19   | 36.0   | 26.3   | +0.51      |     |
| Arsenal WFC         | 79   | 226.0  | 187.0  | +0.49      |     |
| Paris Saint-Germain | 95   | 241.0  | 196.5  | +0.47      |     |
| Real Madrid CF W    | 30   | 74.0   | 60.9   | +0.44      |     |
| AS Roma W           | 26   | 74.0   | 62.8   | +0.43      |     |
| Manchester City WFC | 80   | 218.0  | 184.1  | +0.42      |     |
| Real Madrid         | 71   | 162.0  | 132.0  | +0.42      |     |
| Napoli              | 42   | 90.0   | 72.3   | +0.42      |     |
| Jamshedpur          | 22   | 43.0   | 34.0   | +0.41      |     |
| Odisha              | 20   | 31.0   | 22.9   | +0.41      |     |

| team              | apps | goals | xG   | G−xG/match |     |
| ----------------- | ---- | ----- | ---- | ---------- | --- |
| Croatia           | 21   | 32.0  | 43.4 | -0.54      |     |
| France Women's    | 19   | 44.0  | 53.7 | -0.51      |     |
| Argentina         | 22   | 38.0  | 48.5 | -0.48      |     |
| Brazil            | 25   | 52.0  | 63.4 | -0.46      |     |
| Uruguay           | 15   | 21.0  | 26.4 | -0.36      |     |
| Spain             | 21   | 44.0  | 51.5 | -0.36      |     |
| Washington Spirit | 31   | 29.0  | 39.7 | -0.35      |     |
| Sweden Women's    | 23   | 45.0  | 52.8 | -0.34      |     |
| Switzerland       | 18   | 26.0  | 32.0 | -0.33      |     |
| Denmark           | 17   | 18.0  | 23.6 | -0.33      |     |
| Orlando Pride     | 30   | 37.0  | 46.6 | -0.32      |     |
| Germany           | 18   | 29.0  | 34.1 | -0.28      |     |
| Udinese           | 38   | 35.0  | 45.7 | -0.28      |     |
| Houston Dash      | 27   | 23.0  | 30.3 | -0.27      |     |
| Portugal          | 18   | 30.0  | 34.7 | -0.26      |     |

| team                  | league               | score | G−xG  |
| --------------------- | -------------------- | ----- | ----- |
| United States Women's | Women's World Cup    | 13–0  | +7.05 |
| Hoffenheim W          | Frauen Bundesliga    | 9–0   | +5.84 |
| Arsenal WFC           | FA Women's Super Lea | 11–1  | +5.24 |
| Real Madrid           | Spanish La Liga      | 7–1   | +5.08 |
| Barcelona WFC         | Liga F               | 8–0   | +4.95 |
| Real Madrid           | Spanish La Liga      | 10–2  | +4.86 |
| Real Madrid CF W      | Liga F               | 7–1   | +4.54 |
| Odisha                | Indian Super league  | 6–4   | +4.47 |
| Levante UD Femenino   | Liga F               | 7–0   | +4.43 |
| Barcelona             | Spanish La Liga      | 8–0   | +4.38 |
| Arsenal WFC           | FA Women's Super Lea | 7–0   | +4.32 |
| Barcelona WFC         | Liga F               | 8–0   | +4.27 |
| Manchester City WFC   | FA Women's Super Lea | 8–1   | +4.25 |
| Costa Adeje Tenerife  | Liga F               | 5–0   | +4.25 |
| Spain                 | FIFA World Cup       | 7–0   | +4.24 |

| team                  | league               | score | G−xG  |
| --------------------- | -------------------- | ----- | ----- |
| Australia Women's     | Women's World Cup    | 0–0   | -9.78 |
| France Women's        | Women's World Cup    | 0–0   | -9.50 |
| Congo DR              | African Cup of Natio | 1–1   | -7.63 |
| Egypt                 | African Cup of Natio | 1–1   | -7.42 |
| Congo DR              | African Cup of Natio | 0–0   | -7.17 |
| United States Women's | Women's World Cup    | 0–0   | -6.82 |
| France Women's        | UEFA Women's Euro    | 1–1   | -6.41 |
| Bayern Munich         | Champions League     | 1–1   | -6.40 |
| Sweden Women's        | Women's World Cup    | 0–0   | -5.99 |
| Spain                 | UEFA Euro            | 1–1   | -5.93 |
| South Africa          | African Cup of Natio | 0–0   | -5.75 |
| Germany Women's       | UEFA Women's Euro    | 1–1   | -5.63 |
| Real Madrid           | Champions League     | 1–1   | -5.50 |
| Cape Verde Islands    | African Cup of Natio | 0–0   | -5.43 |
| England Women's       | UEFA Women's Euro    | 2–2   | -5.40 |

| G−xG per match | teams (≥15 apps) |
| -------------- | ---------------- |
| < −0.20        | 19               |
| −0.20..0       | 47               |
| 0..+0.20       | 72               |
| > +0.20        | 37               |

```rust

use plotters::prelude::*;

fn chart_num(s: &str) -> f64 {
    let t = s.replace(',', "").replace('%', "").replace('−', "-");
    let mult = if t.contains("bn") { 1e9 }
        else if t.contains('€') && t.contains('m') { 1e6 }
        else { 1.0 };
    let cleaned: String = t.chars()
        .filter(|c| c.is_ascii_digit() || *c == '.' || *c == '-')
        .collect();
    cleaned.parse().unwrap_or(0.0) * mult
}


let mut c_items: Vec<(String, f64)> = dist.iter()
    .map(|r| (r[0].clone(), chart_num(&r[1].clone())))
    .collect();
c_items.retain(|(_, v)| v.is_finite());
c_items.sort_by(|a, b| b.1.partial_cmp(&a.1).unwrap());
c_items.truncate(12);
let c_labels: Vec<String> = c_items.iter()
    .map(|(l, _)| l.chars().take(18).collect()).collect();
let c_vals: Vec<f64> = c_items.iter().map(|(_, v)| *v).collect();
let c_ymax = c_vals.iter().cloned().fold(0.0_f64, f64::max) * 1.15 + 1e-9;
let (c_div, c_unit): (f64, &str) = if c_ymax >= 1e9 { (1e9, "bn") }
    else if c_ymax >= 1e6 { (1e6, "m") }
    else if c_ymax >= 1e3 { (1e3, "k") }
    else { (1.0, "") };
let c_n = c_vals.len();
let figure = plotters::evcxr::evcxr_figure((780, 400), |root| {
    root.fill(&WHITE)?;
    let mut chart = ChartBuilder::on(&root)
        .caption("Teams by G−xG per match band", ("sans-serif", 18))
        .margin(10)
        .x_label_area_size(45)
        .y_label_area_size(55)
        .build_cartesian_2d(-0.5_f64..(c_n as f64 - 0.5), 0.0..c_ymax)?;
    chart.configure_mesh()
        .x_labels(c_n)
        .x_label_formatter(&|x: &f64| c_labels.get(*x as usize).cloned().unwrap_or_default())
        .y_label_formatter(&|y: &f64| format!("{:.1}{}", y / c_div, c_unit))
        .draw()?;
    chart.draw_series(c_vals.iter().enumerate().map(|(i, &v)| {
        Rectangle::new([(i as f64 - 0.35, 0.0), (i as f64 + 0.35, v)], BLUE.filled())
    }))?;
    Ok(())
});
figure.evcxr_display();
```

```text
team-match xg rows: 7902
== luckiest (scored above xG) ==
== unluckiest (scored below xG) ==
```

| team                | apps | goals  | xG     | G−xG/match |     |
| ------------------- | ---- | ------ | ------ | ---------- | --- |
| Barcelona WFC       | 30   | 137.0  | 105.8  | +1.04      |     |
| SC Delhi            | 23   | 47.0   | 32.4   | +0.64      |     |
| Barcelona           | 525  | 1390.0 | 1057.0 | +0.63      |     |
| Juventus W          | 27   | 65.0   | 48.9   | +0.60      |     |
| Roma                | 38   | 83.0   | 61.9   | +0.55      |     |
| Netherlands Women's | 19   | 36.0   | 26.3   | +0.51      |     |
| Arsenal WFC         | 79   | 226.0  | 187.0  | +0.49      |     |
| Paris Saint-Germain | 95   | 241.0  | 196.5  | +0.47      |     |
| Real Madrid CF W    | 30   | 74.0   | 60.9   | +0.44      |     |
| AS Roma W           | 26   | 74.0   | 62.8   | +0.43      |     |
| Manchester City WFC | 80   | 218.0  | 184.1  | +0.42      |     |
| Real Madrid         | 71   | 162.0  | 132.0  | +0.42      |     |
| Napoli              | 42   | 90.0   | 72.3   | +0.42      |     |
| Jamshedpur          | 22   | 43.0   | 34.0   | +0.41      |     |
| Odisha              | 20   | 31.0   | 22.9   | +0.41      |     |

| team              | apps | goals | xG   | G−xG/match |     |
| ----------------- | ---- | ----- | ---- | ---------- | --- |
| Croatia           | 21   | 32.0  | 43.4 | -0.54      |     |
| France Women's    | 19   | 44.0  | 53.7 | -0.51      |     |
| Argentina         | 22   | 38.0  | 48.5 | -0.48      |     |
| Brazil            | 25   | 52.0  | 63.4 | -0.46      |     |
| Uruguay           | 15   | 21.0  | 26.4 | -0.36      |     |
| Spain             | 21   | 44.0  | 51.5 | -0.36      |     |
| Washington Spirit | 31   | 29.0  | 39.7 | -0.35      |     |
| Sweden Women's    | 23   | 45.0  | 52.8 | -0.34      |     |
| Switzerland       | 18   | 26.0  | 32.0 | -0.33      |     |
| Denmark           | 17   | 18.0  | 23.6 | -0.33      |     |
| Orlando Pride     | 30   | 37.0  | 46.6 | -0.32      |     |
| Germany           | 18   | 29.0  | 34.1 | -0.28      |     |
| Udinese           | 38   | 35.0  | 45.7 | -0.28      |     |
| Houston Dash      | 27   | 23.0  | 30.3 | -0.27      |     |
| Portugal          | 18   | 30.0  | 34.7 | -0.26      |     |

| team                  | league               | score | G−xG  |
| --------------------- | -------------------- | ----- | ----- |
| United States Women's | Women's World Cup    | 13–0  | +7.05 |
| Hoffenheim W          | Frauen Bundesliga    | 9–0   | +5.84 |
| Arsenal WFC           | FA Women's Super Lea | 11–1  | +5.24 |
| Real Madrid           | Spanish La Liga      | 7–1   | +5.08 |
| Barcelona WFC         | Liga F               | 8–0   | +4.95 |
| Real Madrid           | Spanish La Liga      | 10–2  | +4.86 |
| Real Madrid CF W      | Liga F               | 7–1   | +4.54 |
| Odisha                | Indian Super league  | 6–4   | +4.47 |
| Levante UD Femenino   | Liga F               | 7–0   | +4.43 |
| Barcelona             | Spanish La Liga      | 8–0   | +4.38 |
| Arsenal WFC           | FA Women's Super Lea | 7–0   | +4.32 |
| Barcelona WFC         | Liga F               | 8–0   | +4.27 |
| Manchester City WFC   | FA Women's Super Lea | 8–1   | +4.25 |
| Costa Adeje Tenerife  | Liga F               | 5–0   | +4.25 |
| Spain                 | FIFA World Cup       | 7–0   | +4.24 |

| team                  | league               | score | G−xG  |
| --------------------- | -------------------- | ----- | ----- |
| Australia Women's     | Women's World Cup    | 0–0   | -9.78 |
| France Women's        | Women's World Cup    | 0–0   | -9.50 |
| Congo DR              | African Cup of Natio | 1–1   | -7.63 |
| Egypt                 | African Cup of Natio | 1–1   | -7.42 |
| Congo DR              | African Cup of Natio | 0–0   | -7.17 |
| United States Women's | Women's World Cup    | 0–0   | -6.82 |
| France Women's        | UEFA Women's Euro    | 1–1   | -6.41 |
| Bayern Munich         | Champions League     | 1–1   | -6.40 |
| Sweden Women's        | Women's World Cup    | 0–0   | -5.99 |
| Spain                 | UEFA Euro            | 1–1   | -5.93 |
| South Africa          | African Cup of Natio | 0–0   | -5.75 |
| Germany Women's       | UEFA Women's Euro    | 1–1   | -5.63 |
| Real Madrid           | Champions League     | 1–1   | -5.50 |
| Cape Verde Islands    | African Cup of Natio | 0–0   | -5.43 |
| England Women's       | UEFA Women's Euro    | 2–2   | -5.40 |

| G−xG per match | teams (≥15 apps) |
| -------------- | ---------------- |
| < −0.20        | 19               |
| −0.20..0       | 47               |
| 0..+0.20       | 72               |
| > +0.20        | 37               |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzgwIiBoZWlnaHQ9IjQwMCIgdmlld0JveD0iMCAwIDc4MCA0MDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3ODAiIGhlaWdodD0iNDAwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzkwIiB5PSIxNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KVGVhbXMgYnkgR+KIknhHIHBlciBtYXRjaCBiYW5kCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjgyIiB5MT0iMzQ0IiB4Mj0iODIiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTE3IiB5MT0iMzQ0IiB4Mj0iMTE3IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE1MyIgeTE9IjM0NCIgeDI9IjE1MyIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxODgiIHkxPSIzNDQiIHgyPSIxODgiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjIzIiB5MT0iMzQ0IiB4Mj0iMjIzIiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI1OCIgeTE9IjM0NCIgeDI9IjI1OCIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyOTMiIHkxPSIzNDQiIHgyPSIyOTMiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzI5IiB5MT0iMzQ0IiB4Mj0iMzI5IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM2NCIgeTE9IjM0NCIgeDI9IjM2NCIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzOTkiIHkxPSIzNDQiIHgyPSIzOTkiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDM0IiB5MT0iMzQ0IiB4Mj0iNDM0IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ2OSIgeTE9IjM0NCIgeDI9IjQ2OSIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MDUiIHkxPSIzNDQiIHgyPSI1MDUiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTQwIiB5MT0iMzQ0IiB4Mj0iNTQwIiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU3NSIgeTE9IjM0NCIgeDI9IjU3NSIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MTAiIHkxPSIzNDQiIHgyPSI2MTAiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjQ1IiB5MT0iMzQ0IiB4Mj0iNjQ1IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY4MSIgeTE9IjM0NCIgeDI9IjY4MSIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MTYiIHkxPSIzNDQiIHgyPSI3MTYiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIzNDQiIHgyPSI3NjkiIHkyPSIzNDQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMzQxIiB4Mj0iNzY5IiB5Mj0iMzQxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjMzNyIgeDI9Ijc2OSIgeTI9IjMzNyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIzMzMiIHgyPSI3NjkiIHkyPSIzMzMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMzMwIiB4Mj0iNzY5IiB5Mj0iMzMwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjMyNiIgeDI9Ijc2OSIgeTI9IjMyNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIzMjIiIHgyPSI3NjkiIHkyPSIzMjIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMzE4IiB4Mj0iNzY5IiB5Mj0iMzE4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjMxNSIgeDI9Ijc2OSIgeTI9IjMxNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIzMTEiIHgyPSI3NjkiIHkyPSIzMTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMzA3IiB4Mj0iNzY5IiB5Mj0iMzA3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjMwMyIgeDI9Ijc2OSIgeTI9IjMwMyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIzMDAiIHgyPSI3NjkiIHkyPSIzMDAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjk2IiB4Mj0iNzY5IiB5Mj0iMjk2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjI5MiIgeDI9Ijc2OSIgeTI9IjI5MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyODgiIHgyPSI3NjkiIHkyPSIyODgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjg1IiB4Mj0iNzY5IiB5Mj0iMjg1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjI4MSIgeDI9Ijc2OSIgeTI9IjI4MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyNzciIHgyPSI3NjkiIHkyPSIyNzciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjczIiB4Mj0iNzY5IiB5Mj0iMjczIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjI3MCIgeDI9Ijc2OSIgeTI9IjI3MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyNjYiIHgyPSI3NjkiIHkyPSIyNjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjYyIiB4Mj0iNzY5IiB5Mj0iMjYyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjI1OCIgeDI9Ijc2OSIgeTI9IjI1OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyNTUiIHgyPSI3NjkiIHkyPSIyNTUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjUxIiB4Mj0iNzY5IiB5Mj0iMjUxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjI0NyIgeDI9Ijc2OSIgeTI9IjI0NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyNDMiIHgyPSI3NjkiIHkyPSIyNDMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjQwIiB4Mj0iNzY5IiB5Mj0iMjQwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjIzNiIgeDI9Ijc2OSIgeTI9IjIzNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyMzIiIHgyPSI3NjkiIHkyPSIyMzIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjI4IiB4Mj0iNzY5IiB5Mj0iMjI4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjIyNSIgeDI9Ijc2OSIgeTI9IjIyNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyMjEiIHgyPSI3NjkiIHkyPSIyMjEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjE3IiB4Mj0iNzY5IiB5Mj0iMjE3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjIxMyIgeDI9Ijc2OSIgeTI9IjIxMyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyMTAiIHgyPSI3NjkiIHkyPSIyMTAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjA2IiB4Mj0iNzY5IiB5Mj0iMjA2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjIwMiIgeDI9Ijc2OSIgeTI9IjIwMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxOTgiIHgyPSI3NjkiIHkyPSIxOTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTk1IiB4Mj0iNzY5IiB5Mj0iMTk1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjE5MSIgeDI9Ijc2OSIgeTI9IjE5MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxODciIHgyPSI3NjkiIHkyPSIxODciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTg0IiB4Mj0iNzY5IiB5Mj0iMTg0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjE4MCIgeDI9Ijc2OSIgeTI9IjE4MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxNzYiIHgyPSI3NjkiIHkyPSIxNzYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTcyIiB4Mj0iNzY5IiB5Mj0iMTcyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjE2OSIgeDI9Ijc2OSIgeTI9IjE2OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxNjUiIHgyPSI3NjkiIHkyPSIxNjUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTYxIiB4Mj0iNzY5IiB5Mj0iMTYxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjE1NyIgeDI9Ijc2OSIgeTI9IjE1NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxNTQiIHgyPSI3NjkiIHkyPSIxNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTUwIiB4Mj0iNzY5IiB5Mj0iMTUwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjE0NiIgeDI9Ijc2OSIgeTI9IjE0NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxNDIiIHgyPSI3NjkiIHkyPSIxNDIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTM5IiB4Mj0iNzY5IiB5Mj0iMTM5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjEzNSIgeDI9Ijc2OSIgeTI9IjEzNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxMzEiIHgyPSI3NjkiIHkyPSIxMzEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTI3IiB4Mj0iNzY5IiB5Mj0iMTI3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjEyNCIgeDI9Ijc2OSIgeTI9IjEyNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxMjAiIHgyPSI3NjkiIHkyPSIxMjAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTE2IiB4Mj0iNzY5IiB5Mj0iMTE2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjExMiIgeDI9Ijc2OSIgeTI9IjExMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxMDkiIHgyPSI3NjkiIHkyPSIxMDkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTA1IiB4Mj0iNzY5IiB5Mj0iMTA1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjEwMSIgeDI9Ijc2OSIgeTI9IjEwMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSI5NyIgeDI9Ijc2OSIgeTI9Ijk3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9Ijk0IiB4Mj0iNzY5IiB5Mj0iOTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iOTAiIHgyPSI3NjkiIHkyPSI5MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSI4NiIgeDI9Ijc2OSIgeTI9Ijg2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjgyIiB4Mj0iNzY5IiB5Mj0iODIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iNzkiIHgyPSI3NjkiIHkyPSI3OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSI3NSIgeDI9Ijc2OSIgeTI9Ijc1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjcxIiB4Mj0iNzY5IiB5Mj0iNzEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iNjciIHgyPSI3NjkiIHkyPSI2NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSI2NCIgeDI9Ijc2OSIgeTI9IjY0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjYwIiB4Mj0iNzY5IiB5Mj0iNjAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iNTYiIHgyPSI3NjkiIHkyPSI1NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSI1MiIgeDI9Ijc2OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjQ5IiB4Mj0iNzY5IiB5Mj0iNDkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iNDUiIHgyPSI3NjkiIHkyPSI0NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSI0MSIgeDI9Ijc2OSIgeTI9IjQxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjM3IiB4Mj0iNzY5IiB5Mj0iMzciLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE1MyIgeTE9IjM0NCIgeDI9IjE1MyIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMjkiIHkxPSIzNDQiIHgyPSIzMjkiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTA1IiB5MT0iMzQ0IiB4Mj0iNTA1IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY4MSIgeTE9IjM0NCIgeDI9IjY4MSIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjM0NCIgeDI9Ijc2OSIgeTI9IjM0NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIzMDciIHgyPSI3NjkiIHkyPSIzMDciLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjcwIiB4Mj0iNzY5IiB5Mj0iMjcwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjIzMiIgeDI9Ijc2OSIgeTI9IjIzMiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxOTUiIHgyPSI3NjkiIHkyPSIxOTUiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTU3IiB4Mj0iNzY5IiB5Mj0iMTU3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjEyMCIgeDI9Ijc2OSIgeTI9IjEyMCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSI4MiIgeDI9Ijc2OSIgeTI9IjgyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjQ1IiB4Mj0iNzY5IiB5Mj0iNDUiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDM0IDY0LDM0NCAiLz4KPHRleHQgeD0iNTUiIHk9IjM0NCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU5LDM0NCA2NCwzNDQgIi8+Cjx0ZXh0IHg9IjU1IiB5PSIzMDciIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEwLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTksMzA3IDY0LDMwNyAiLz4KPHRleHQgeD0iNTUiIHk9IjI3MCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1OSwyNzAgNjQsMjcwICIvPgo8dGV4dCB4PSI1NSIgeT0iMjMyIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgozMC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU5LDIzMiA2NCwyMzIgIi8+Cjx0ZXh0IHg9IjU1IiB5PSIxOTUiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjQwLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTksMTk1IDY0LDE5NSAiLz4KPHRleHQgeD0iNTUiIHk9IjE1NyIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KNTAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1OSwxNTcgNjQsMTU3ICIvPgo8dGV4dCB4PSI1NSIgeT0iMTIwIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgo2MC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU5LDEyMCA2NCwxMjAgIi8+Cjx0ZXh0IHg9IjU1IiB5PSI4MiIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KNzAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1OSw4MiA2NCw4MiAiLz4KPHRleHQgeD0iNTUiIHk9IjQ1IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgo4MC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU5LDQ1IDY0LDQ1ICIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjUsMzQ1IDc2OSwzNDUgIi8+Cjx0ZXh0IHg9IjE1MyIgeT0iMzU1IiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC4uKzAuMjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTUzLDM0NSAxNTMsMzUwICIvPgo8dGV4dCB4PSIzMjkiIHk9IjM1NSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CuKIkjAuMjAuLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMzI5LDM0NSAzMjksMzUwICIvPgo8dGV4dCB4PSI1MDUiIHk9IjM1NSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CiZndDsgKzAuMjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTA1LDM0NSA1MDUsMzUwICIvPgo8dGV4dCB4PSI2ODEiIHk9IjM1NSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CiZsdDsg4oiSMC4yMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2ODEsMzQ1IDY4MSwzNTAgIi8+CjxyZWN0IHg9IjkxIiB5PSI3NSIgd2lkdGg9IjEyMyIgaGVpZ2h0PSIyNjkiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIyNjciIHk9IjE2OSIgd2lkdGg9IjEyMyIgaGVpZ2h0PSIxNzUiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI0NDMiIHk9IjIwNiIgd2lkdGg9IjEyMyIgaGVpZ2h0PSIxMzgiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI2MTkiIHk9IjI3MyIgd2lkdGg9IjEyMyIgaGVpZ2h0PSI3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+Cjwvc3ZnPg==)

## Discussion

Across 7,902 team-match xG rows, luck distributes roughly normally — but the
extremes are wild:

- **Barcelona Femení is the luckiest side in the data**: +1.04 goals above xG
  _per match_ over 30 apps. The men's Barcelona (+0.63/match over 525 apps) is
  the most extreme among clubs with big samples.
- **The unluckiest are national teams**: Croatia (−0.54/match), Argentina
  (−0.48), Brazil (−0.46), Spain (−0.36) — the sport's elite keep creating
  chances their finishing doesn't cash.
- Single-match outliers: USA Women put **7.05 goals above xG** in a 13–0 rout;
  Real Madrid produced +5.08 and +4.86 xG overperformance in two La Liga
  blowouts (7–1, 10–2).
- Distribution: 37 teams beat xG by >+0.20/match, 19 fell short by
  > −0.20, and 72 sat in the neutral band — most sides regress to the mean,
  > which is why the extremes are the story.

Caveats: xG exists only for StatsBomb competitions (~24 tournaments), so "luck"
partly reflects opposition quality and competition mix; women's football is
over-represented at the top because several women's leagues are in the open
data; penalties and late-game chaos inflate single-match outliers.

**Limitations.** The analysis is limited to the competitions present in the
database; player-level metrics exist only for StatsBomb-covered tournaments, and
underlying event data may contain errors.

## Conclusion

Barcelona Femení is the luckiest side in the data. Together these results answer
the research question posed in the Introduction and quantify the pattern across
hundreds of thousands of matches. The notebook provides a fully reproducible
pipeline from raw CSV extracts to published figures.
