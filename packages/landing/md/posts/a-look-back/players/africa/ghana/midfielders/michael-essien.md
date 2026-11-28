---
title: 'A Look Back (Player): Michael Essien'
description:
  "How good were the era's most celebrated retired midfielders, and what
  separated a goalscorer from a creator, a stopper from a distributor?"
author: hieudoan
date: '2026-11-28T21:24'
tags: [football, analysis, player, midfielder, mars, sqlite]
---

# A Look Back (Player): Michael Essien

## Abstract

How good were the era's most celebrated retired midfielders, and what separated
a goalscorer from a creator, a stopper from a distributor? This study answers it
for **Michael Essien** — central midfielder, the bulldozer — using per-match
player statistics drawn from the Soccers football database. Every rate is
expressed per 90 minutes so that longevity and cameos are not confused with
quality, and each player is benchmarked against the average midfielder in the
same league and season he played. All computation runs in Rust inside a `.mars`
notebook (polars + plotters — charts as inline SVG), and every table and figure
is generated from the extracted CSVs.

## Keywords

**Keywords:** football, analysis, player, midfielder, michael-essien, mars,
sqlite

## Table of contents

- [Abstract](#abstract)
- [Keywords](#keywords)
- [Introduction](#introduction)
- [Methods](#methods)
- [Results](#results)
  - [Coverage](#coverage)
  - [Data loading and match context](#data-loading-and-match-context)
  - [Career overview](#career-overview)
  - [Michael Essien: season-by-season](#michael-essien-season-by-season)
  - [Michael Essien: competitions](#michael-essien-competitions)
  - [Michael Essien: clubs](#michael-essien-clubs)
  - [Michael Essien: goals and assists by season](#michael-essien-goals-and-assists-by-season)
  - [Head-to-head: the retired midfielders](#head-to-head-the-retired-midfielders)
  - [Attacking output vs the midfielder average](#attacking-output-vs-the-midfielder-average)
  - [Benchmark comparison](#benchmark-comparison)
- [Discussion](#discussion)
- [Conclusion](#conclusion)

## Introduction

This edition of the "A Look Back (Player Edition)" series profiles 23 retired
midfielders — Daniele De Rossi, Patrick Vieira, Andrea Pirlo, Clarence Seedorf,
Wesley Sneijder, Toni Kroos, Mesut Özil, Ivan Rakitić, James Milner, Michael
Carrick, Gareth Barry, Yaya Touré, Zinedine Zidane, Bastian Schweinsteiger, Xavi
Hernández, Andrés Iniesta, Xabi Alonso, Sergio Busquets, Cesc Fàbregas, Juan
Mata, Jack Wilshere, Michael Essien, Claude Makélélé — whose careers defined
European football across three decades.

This edition turns to **Michael Essien** (central midfielder, the bulldozer) —
Liberty Professionals, Lyon, Chelsea, Real Madrid, AC Milan and Ghana's powerful
midfielder, a bulldozer of a runner whose relentless driving and ball-winning
defined the modern box-to-box role before retiring in 2018. He is profiled
alongside Daniele De Rossi, Patrick Vieira, Andrea Pirlo, Clarence Seedorf,
Wesley Sneijder, Toni Kroos, Mesut Özil, Ivan Rakitić, James Milner, Michael
Carrick, Gareth Barry, Yaya Touré, Zinedine Zidane, Bastian Schweinsteiger, Xavi
Hernández, Andrés Iniesta, Xabi Alonso, Sergio Busquets, Cesc Fàbregas, Juan
Mata, Jack Wilshere and Claude Makélélé.

Where a striker's record is measured in goals and a midfielder's in chances
created, every career is measured in what the numbers can and cannot prove. This
notebook focuses on the statistics that define the position and benchmarks each
player against the average midfielder from the same league and season — the
fairest comparison available when the careers span different leagues and eras.

The guiding question:

> **Across the matches the database covers, how did Michael Essien's per-90
> output compare with the other retired midfielders and with the typical
> midfielder of his league and season — and did the numbers match the way he is
> remembered?**

## Methods

Data were extracted from the Soccers football database (`packages/data`) as CSV
snapshots: `player` (identities and positions), `player_match_stat` (one row per
player per match), `matches` (fixture context: date, season, league, home/away,
score, team ids) and `team` (club names).

The analysis runs entirely in Rust inside the notebook: **polars** loads the
CSVs and filters the 23 players' rows; plain Rust joins match context by fixture
id, derives results and clean sheets, and aggregates per player, season,
competition and club; **plotters** renders figures as inline SVG; `mars_table`
renders result tables.

**Sample.** The unit of analysis is one _appearance_ — a `player_match_stat` row
with `minutes_played > 0` for one of the named players. Squad-listing rows with
zero minutes are excluded. An appearance contributes its counting statistics
plus the match context needed to derive the team result.

**Variables and formulas.**

- _Minutes_ `M` = Σ `minutes_played`; _appearances_ `A` = number of rows.
- Every rate is per 90 minutes: `rate(x) = Σx × 90 / M`, so careers of different
  lengths compare on equal terms.
- _Pass accuracy_ is weighted by pass volume:
  `Σ(pass_accuracy × passes) / Σ passes`.
- _Midfielder benchmark_: for each (league, season) pool, every player whose
  `position` matches the midfielder profile contributes goals + assists (or
  defensive actions) and minutes; each player's benchmark is the
  minutes-weighted average of the pools in which he played — so a La Liga career
  is compared with La Liga players, a Serie A career with Serie A players.

**Coverage caveats.** The `tackles`, `rating` and `goals_conceded` columns of
`player_match_stat` are unpopulated in this extract and are not used.
Player-level coverage is densest for recent seasons; the earlier years in which
these midfielders played most of their football are patchy, and international
matches are largely absent.

Each code cell produces one output — a table, a chart, or a short text summary —
so results can be read top to bottom.

## Results

All figures and tables below are computed directly from the extracted data. Each
code cell produces one output — a table, a chart, or a short text summary.

### Coverage

Before any comparison, it is worth stating what the data actually contain.
Player-level match statistics in the Soccers database come mainly from
StatsBomb-sourced coverage, which is densest for recent seasons and much
patchier for the earlier years in which these midfielders played most of their
football — and the international matches that made them famous are largely
absent. The coverage cell below reports, for each player, the appearances and
minutes actually recorded, so that every later table can be read against the
sample it describes. For Michael Essien in particular the recorded sample may be
only a handful of matches; treat thin samples as illustrations of the recorded
games, not career measures.

### Data loading and season context

```rust

use polars::prelude::*;
use std::collections::BTreeMap;

// ---- player identities from the player master table ----
let players = LazyCsvReader::new("data/player.csv")
    .finish()
    .expect("failed to open data/player.csv")
    .with_column(col("id").cast(DataType::String))
    .collect()
    .expect("collect player.csv failed");
let wanted = ["Daniele De Rossi", "Patrick Vieira", "Andrea Pirlo", "Clarence Seedorf", "Wesley Sneijder", "Toni Kroos", "Mesut Özil", "Ivan Rakitić", "James Philip Milner", "Michael Carrick", "Gareth Barry", "Gnégnéri Yaya Touré", "Zinédine Zidane", "Bastian Schweinsteiger", "Xavier Hernández Creus", "Andrés Iniesta Luján", "Xabier Alonso Olano", "Sergio Busquets i Burgos", "Francesc Fàbregas i Soler", "Juan Manuel Mata García", "Jack Wilshere", "Michael Essien", "Claude Makélélé"];
let short = ["Daniele De Rossi", "Patrick Vieira", "Andrea Pirlo", "Clarence Seedorf", "Wesley Sneijder", "Toni Kroos", "Mesut Özil", "Ivan Rakitić", "James Milner", "Michael Carrick", "Gareth Barry", "Yaya Touré", "Zinedine Zidane", "Bastian Schweinsteiger", "Xavi Hernández", "Andrés Iniesta", "Xabi Alonso", "Sergio Busquets", "Cesc Fàbregas", "Juan Mata", "Jack Wilshere", "Michael Essien", "Claude Makélélé"];
let pid_of = |name: &str| -> Option<String> {
    let names = players.column("name").unwrap().str().unwrap();
    let ids = players.column("id").unwrap().str().unwrap();
    (0..players.height()).find_map(|i| {
        let n = names.get(i)?;
        (n == name).then(|| ids.get(i).unwrap_or_default().to_string())
    })
};
let ids: Vec<String> = wanted.iter().map(|n| pid_of(n).unwrap_or_default()).collect();
for (n, id) in wanted.iter().zip(ids.iter()) {
    println!("{} -> player_id {}", n, if id.is_empty() { "NOT FOUND" } else { id });
}

// ---- per-match player statistics joined to match context ----
let stats = LazyCsvReader::new("data/player_match_stat.csv")
    .finish()
    .expect("failed to open data/player_match_stat.csv")
    .collect()
    .expect("collect player_match_stat.csv failed");
let matches = LazyCsvReader::new("data/matches.csv")
    .finish()
    .expect("failed to open data/matches.csv")
    .collect()
    .expect("collect matches.csv failed");

let numeric = [
    "goals", "assists", "minutes_played", "passes", "key_passes", "shots",
    "shots_on_target", "duels_won", "duels_lost", "tackles", "interceptions",
    "fouls_committed", "fouls_drawn", "yellow_cards", "red_cards",
];
let mut st = stats.lazy();
for c in numeric {
    st = st.with_column(col(c).cast(DataType::Int64));
}
for c in ["player_id", "match_id", "team_id"] {
    st = st.with_column(col(c).cast(DataType::String));
}
let wanted_lf = DataFrame::new(vec![Series::new("player_id".into(), ids.clone()).into()])
    .expect("wanted ids frame")
    .lazy();
let st = st
    .join(wanted_lf, [col("player_id")], [col("player_id")], JoinArgs::new(JoinType::Inner))
    .select([
        col("player_id"), col("match_id"), col("minutes_played"), col("goals"),
        col("assists"), col("passes"), col("key_passes"), col("shots"),
        col("shots_on_target"), col("duels_won"), col("duels_lost"),
        col("tackles"), col("interceptions"), col("fouls_committed"),
        col("fouls_drawn"), col("yellow_cards"), col("red_cards"),
        col("team_id"),
    ])
    .collect()
    .expect("filter player stats failed");
println!("player-match rows for the three players: {}", st.height());

let mut mt = matches.clone().lazy();
for c in ["id", "date", "season", "league", "country", "home", "away", "hid", "aid"] {
    mt = mt.with_column(col(c).cast(DataType::String));
}
let mt = mt
    .select([col("id"), col("date"), col("season"), col("league"), col("country")])
    .collect()
    .expect("select matches failed");

// ---- one row per (player, match) with season and league attached ----
let mut app = st
    .lazy()
    .join(
        mt.lazy(),
        vec![col("match_id")],
        vec![col("id")],
        JoinArgs::new(JoinType::Left),
    )
    .with_column(col("player_id").cast(DataType::String))
    .with_column(col("minutes_played").fill_null(lit(0i64)))
    .with_column(col("goals").fill_null(lit(0i64)))
    .with_column(col("assists").fill_null(lit(0i64)))
    .with_column(col("passes").fill_null(lit(0i64)))
    .with_column(col("key_passes").fill_null(lit(0i64)))
    .with_column(col("shots").fill_null(lit(0i64)))
    .with_column(col("shots_on_target").fill_null(lit(0i64)))
    .with_column(col("duels_won").fill_null(lit(0i64)))
    .with_column(col("duels_lost").fill_null(lit(0i64)))
    .with_column(col("tackles").fill_null(lit(0i64)))
    .with_column(col("interceptions").fill_null(lit(0i64)))
    .with_column(col("fouls_committed").fill_null(lit(0i64)))
    .with_column(col("fouls_drawn").fill_null(lit(0i64)))
    .with_column(col("yellow_cards").fill_null(lit(0i64)))
    .with_column(col("red_cards").fill_null(lit(0i64)))
    .collect()
    .expect("join failed");

// season label -> (start_year, end_year) parsed from "YYYY/YY"
fn season_range(s: &str) -> Option<(i32, i32)> {
    let s = s.trim();
    if let Some((a, b)) = s.split_once('/') {
        let start: i32 = a.trim().parse().ok()?;
        let end: i32 = format!("20{}", b.trim()).parse().ok()?;
        return Some((start, end));
    }
    if let Some((a, b)) = s.split_once('-') {
        let start: i32 = a.trim().parse().ok()?;
        let end: i32 = b.trim().parse().ok()?;
        return Some((start, end));
    }
    let y: i32 = s.parse().ok()?;
    Some((y, y + 1))
}

// team name for each appearance: the side the player turned out for
let teams = LazyCsvReader::new("data/team.csv")
    .finish()
    .expect("failed to open data/team.csv")
    .with_column(col("id").cast(DataType::String))
    .collect()
    .expect("collect team.csv failed");
let tname = |tid: &str| -> String {
    let ids = teams.column("id").unwrap().str().unwrap();
    let names = teams.column("name").unwrap().str().unwrap();
    (0..teams.height())
        .find_map(|i| {
            let id = ids.get(i)?;
            (id == tid).then(|| names.get(i).unwrap_or_default().to_string())
        })
        .unwrap_or_else(|| tid.to_string())
};
let tid_col = app.column("team_id").unwrap().str().unwrap();
let mut team_v: Vec<String> = Vec::with_capacity(app.height());
for i in 0..app.height() {
    let tid = tid_col.get(i).unwrap_or_default();
    team_v.push(if tid.is_empty() { String::new() } else { tname(tid) });
}
app.with_column(Series::new("team".into(), team_v)).expect("add team column");

// ---- flatten to plain Rust rows for transparent aggregation ----
#[derive(Clone)]
struct AppRow {
    player: String,
    team: String,
    season: String,
    league: String,
    minutes: i64,
    goals: i64,
    assists: i64,
    passes: i64,
    key_passes: i64,
    shots: i64,
    shots_on_target: i64,
    duels_won: i64,
    duels_lost: i64,
    tackles: i64,
    interceptions: i64,
    fouls_committed: i64,
    fouls_drawn: i64,
    yellow: i64,
    red: i64,
}

let pcol = app.column("player_id").unwrap().str().unwrap();
let tcol = app.column("team").unwrap().str().unwrap();
let scol = app.column("season").unwrap().str().unwrap();
let lcol = app.column("league").unwrap().str().unwrap();
let icol = |name: &str| -> Vec<i64> {
    let c = app.column(name).unwrap().clone();
    c.i64().unwrap().iter().map(|o| o.unwrap_or(0)).collect()
};
let v = |name: &str| -> Vec<i64> { icol(name) };
let minutes = v("minutes_played");
let goals = v("goals");
let assists = v("assists");
let passes = v("passes");
let key_passes = v("key_passes");
let shots = v("shots");
let shots_on_target = v("shots_on_target");
let duels_won = v("duels_won");
let duels_lost = v("duels_lost");
let tackles = v("tackles");
let interceptions = v("interceptions");
let fouls_committed = v("fouls_committed");
let fouls_drawn = v("fouls_drawn");
let yellow = v("yellow_cards");
let red = v("red_cards");

let name_of = |pid: &str| -> String {
    ids.iter()
        .position(|id| id == pid)
        .map(|i| short[i].to_string())
        .unwrap_or_else(|| pid.to_string())
};

let mut rows: Vec<AppRow> = Vec::with_capacity(app.height());
for i in 0..app.height() {
    rows.push(AppRow {
        player: name_of(pcol.get(i).unwrap_or_default()),
        team: tcol.get(i).unwrap_or_default().to_string(),
        season: scol.get(i).unwrap_or_default().to_string(),
        league: lcol.get(i).unwrap_or_default().to_string(),
        minutes: minutes[i],
        goals: goals[i],
        assists: assists[i],
        passes: passes[i],
        key_passes: key_passes[i],
        shots: shots[i],
        shots_on_target: shots_on_target[i],
        duels_won: duels_won[i],
        duels_lost: duels_lost[i],
        tackles: tackles[i],
        interceptions: interceptions[i],
        fouls_committed: fouls_committed[i],
        fouls_drawn: fouls_drawn[i],
        yellow: yellow[i],
        red: red[i],
    });
}
println!("appearance rows: {}", rows.len());

// season ordering helper: earlier seasons first
fn season_key(s: &str) -> (i32, i32) {
    season_range(s).unwrap_or((0, 0))
}

// league grouping used throughout: English leagues only are kept for the
// "domestic" view, everything else is labelled "Other".
fn league_group(l: &str) -> &'static str {
    match l {
        "English Premier League" => "Premier League",
        "English Championship" => "Championship",
        "English League One" => "League One",
        "English League Two" => "League Two",
        "Italian Serie A" => "Serie A",
        "Spanish La Liga" => "La Liga",
        "French Ligue 1" => "Ligue 1",
        "Champions League" => "Champions League",
        "UEFA Europa League" => "Europa League",
        _ => "Other",
    }
}
```

```text
Daniele De Rossi -> player_id 14406
Patrick Vieira -> player_id 17608
Andrea Pirlo -> player_id 16500
Clarence Seedorf -> player_id 16548
Wesley Sneijder -> player_id 13858
Toni Kroos -> player_id 11852
Mesut Özil -> player_id 12762
Ivan Rakitić -> player_id 11833
James Philip Milner -> player_id 16401
Michael Carrick -> player_id 16444
Gareth Barry -> player_id 17359
Gnégnéri Yaya Touré -> player_id 12438
Zinédine Zidane -> player_id 13557
Bastian Schweinsteiger -> player_id 16420
Xavier Hernández Creus -> player_id 12418
Andrés Iniesta Luján -> player_id 11806
Xabier Alonso Olano -> player_id 12586
Sergio Busquets i Burgos -> player_id 11809
Francesc Fàbregas i Soler -> player_id 12861
Juan Manuel Mata García -> player_id 12637
Jack Wilshere -> player_id 17333
Michael Essien -> player_id 12999
Claude Makélélé -> player_id 17770
player-match rows for the three players: 1839
appearance rows: 1839
```

### Career overview

```rust

// ---- career overview: totals and per-90 rates ----
#[derive(Default, Clone)]
struct Tot {
    apps: i64,
    minutes: i64,
    goals: i64,
    assists: i64,
    passes: i64,
    key_passes: i64,
    shots: i64,
    shots_on_target: i64,
    duels_won: i64,
    duels_lost: i64,
    tackles: i64,
    interceptions: i64,
    fouls_committed: i64,
    fouls_drawn: i64,
    yellow: i64,
    red: i64,
}

fn add(t: &mut Tot, r: &AppRow) {
    t.apps += 1;
    t.minutes += r.minutes;
    t.goals += r.goals;
    t.assists += r.assists;
    t.passes += r.passes;
    t.key_passes += r.key_passes;
    t.shots += r.shots;
    t.shots_on_target += r.shots_on_target;
    t.duels_won += r.duels_won;
    t.duels_lost += r.duels_lost;
    t.tackles += r.tackles;
    t.interceptions += r.interceptions;
    t.fouls_committed += r.fouls_committed;
    t.fouls_drawn += r.fouls_drawn;
    t.yellow += r.yellow;
    t.red += r.red;
}

let per90 = |x: i64, mins: i64| -> f64 {
    if mins > 0 { x as f64 * 90.0 / mins as f64 } else { 0.0 }
};

let mut career: BTreeMap<String, Tot> = BTreeMap::new();
for r in &rows {
    add(career.entry(r.player.clone()).or_default(), r);
}

let mut overview: Vec<Vec<String>> = Vec::new();
for (name, t) in &career {
    let mins = t.minutes;
    overview.push(vec![
        name.clone(),
        t.apps.to_string(),
        format!("{:.0}", mins as f64 / 90.0),
        t.goals.to_string(),
        t.assists.to_string(),
        format!("{:.2}", per90(t.goals + t.assists, mins)),
        format!("{:.2}", per90(t.key_passes, mins)),
        format!("{:.1}", per90(t.passes, mins)),
        format!("{:.1}", per90(t.duels_won as i64, mins)),
        format!("{:.1}", per90(t.tackles, mins)),
        format!("{:.1}", per90(t.interceptions, mins)),
        format!("{:.2}", per90(t.fouls_committed, mins)),
        format!("{}.{}", t.yellow, t.red),
    ]);
}
let headers = [
    "player", "apps", "90s", "goals", "assists", "G+A /90", "key passes /90",
    "passes /90", "duels won /90", "tackles /90", "interceptions /90",
    "fouls /90", "cards (Y.R)",
];
mars_table(&headers, &overview);
```

```text
Daniele De Rossi -> player_id 14406
Patrick Vieira -> player_id 17608
Andrea Pirlo -> player_id 16500
Clarence Seedorf -> player_id 16548
Wesley Sneijder -> player_id 13858
Toni Kroos -> player_id 11852
Mesut Özil -> player_id 12762
Ivan Rakitić -> player_id 11833
James Philip Milner -> player_id 16401
Michael Carrick -> player_id 16444
Gareth Barry -> player_id 17359
Gnégnéri Yaya Touré -> player_id 12438
Zinédine Zidane -> player_id 13557
Bastian Schweinsteiger -> player_id 16420
Xavier Hernández Creus -> player_id 12418
Andrés Iniesta Luján -> player_id 11806
Xabier Alonso Olano -> player_id 12586
Sergio Busquets i Burgos -> player_id 11809
Francesc Fàbregas i Soler -> player_id 12861
Juan Manuel Mata García -> player_id 12637
Jack Wilshere -> player_id 17333
Michael Essien -> player_id 12999
Claude Makélélé -> player_id 17770
player-match rows for the three players: 1839
appearance rows: 1839
```

| player                 | apps | 90s | goals | assists | G+A /90 | key passes /90 | passes /90 | duels won /90 | tackles /90 | interceptions /90 | fouls /90 | cards (Y.R) |
| ---------------------- | ---- | --- | ----- | ------- | ------- | -------------- | ---------- | ------------- | ----------- | ----------------- | --------- | ----------- |
| Andrea Pirlo           | 3    | 3   | 0     | 1       | 0.33    | 2.00           | 83.7       | 0.7           | 0.0         | 0.3               | 0.67      | 0.0         |
| Andrés Iniesta         | 360  | 255 | 25    | 59      | 0.33    | 1.55           | 79.9       | 1.3           | 0.0         | 0.7               | 1.15      | 2.0         |
| Bastian Schweinsteiger | 21   | 16  | 1     | 0       | 0.06    | 1.13           | 86.8       | 1.6           | 0.0         | 0.8               | 1.83      | 0.0         |
| Cesc Fàbregas          | 121  | 89  | 25    | 34      | 0.66    | 2.13           | 93.3       | 1.5           | 0.0         | 0.8               | 1.55      | 10.0        |
| Clarence Seedorf       | 2    | 2   | 0     | 0       | 0.00    | 1.53           | 41.4       | 2.0           | 0.0         | 0.0               | 1.53      | 0.0         |
| Claude Makélélé        | 2    | 2   | 0     | 0       | 0.00    | 2.00           | 56.5       | 1.0           | 0.0         | 1.5               | 2.00      | 0.0         |
| Daniele De Rossi       | 30   | 20  | 1     | 2       | 0.15    | 0.80           | 73.4       | 0.9           | 0.0         | 1.3               | 1.31      | 1.0         |
| Gareth Barry           | 35   | 33  | 0     | 0       | 0.00    | 1.08           | 65.2       | 2.1           | 0.0         | 1.2               | 2.00      | 0.0         |
| Ivan Rakitić           | 217  | 151 | 29    | 27      | 0.37    | 1.19           | 82.0       | 1.2           | 0.0         | 1.2               | 1.46      | 2.0         |
| Jack Wilshere          | 4    | 1   | 0     | 0       | 0.00    | 0.00           | 74.5       | 1.0           | 0.0         | 0.0               | 1.94      | 0.0         |
| James Milner           | 33   | 27  | 5     | 11      | 0.59    | 2.34           | 62.7       | 1.2           | 0.0         | 1.0               | 2.16      | 0.0         |
| Juan Mata              | 46   | 37  | 6     | 7       | 0.35    | 1.61           | 59.0       | 0.5           | 0.0         | 0.6               | 0.85      | 1.0         |
| Mesut Özil             | 43   | 38  | 6     | 21      | 0.70    | 4.16           | 73.2       | 0.6           | 0.0         | 0.7               | 0.81      | 3.0         |
| Michael Carrick        | 33   | 21  | 0     | 0       | 0.00    | 0.54           | 80.9       | 1.3           | 0.0         | 2.1               | 0.88      | 0.0         |
| Michael Essien         | 3    | 1   | 0     | 0       | 0.00    | 0.00           | 47.0       | 2.0           | 0.0         | 0.0               | 1.00      | 0.0         |
| Patrick Vieira         | 29   | 26  | 3     | 4       | 0.27    | 1.33           | 75.4       | 2.4           | 0.0         | 0.9               | 4.10      | 2.1         |
| Sergio Busquets        | 420  | 342 | 8     | 31      | 0.11    | 0.69           | 84.2       | 1.9           | 0.0         | 1.3               | 1.72      | 18.0        |
| Toni Kroos             | 61   | 53  | 3     | 12      | 0.28    | 2.14           | 90.2       | 1.7           | 0.0         | 1.6               | 1.53      | 0.0         |
| Wesley Sneijder        | 3    | 2   | 0     | 2       | 0.83    | 3.75           | 52.9       | 1.2           | 0.0         | 0.0               | 1.67      | 0.0         |
| Xabi Alonso            | 12   | 12  | 1     | 0       | 0.09    | 0.51           | 55.1       | 2.1           | 0.0         | 1.6               | 4.28      | 2.0         |
| Xavi Hernández         | 266  | 215 | 36    | 68      | 0.48    | 2.70           | 108.5      | 0.9           | 0.0         | 0.7               | 0.59      | 12.0        |
| Yaya Touré             | 94   | 70  | 9     | 8       | 0.24    | 1.03           | 73.2       | 1.5           | 0.0         | 0.7               | 1.98      | 5.0         |
| Zinedine Zidane        | 1    | 1   | 0     | 0       | 0.00    | 1.00           | 59.0       | 2.0           | 0.0         | 0.0               | 9.00      | 0.0         |

### Michael Essien: season-by-season

```rust

// ---- Michael Essien: season-by-season breakdown ----
let pname = "Michael Essien";
let mut by_season: BTreeMap<String, Tot> = BTreeMap::new();
let mut season_league: BTreeMap<String, String> = BTreeMap::new();
for r in rows.iter().filter(|r| r.player == pname) {
    add(by_season.entry(r.season.clone()).or_default(), r);
    season_league.entry(r.season.clone()).or_insert_with(|| r.league.clone());
}
let mut seasons: Vec<String> = by_season.keys().cloned().collect();
seasons.sort_by_key(|s| season_key(s));
let mut srows: Vec<Vec<String>> = Vec::new();
for s in &seasons {
    let t = &by_season[s];
    let mins = t.minutes;
    let lg = season_league.get(s).cloned().unwrap_or_default();
    srows.push(vec![
        s.clone(),
        league_group(&lg).to_string(),
        t.apps.to_string(),
        format!("{:.0}", mins as f64 / 90.0),
        t.goals.to_string(),
        t.assists.to_string(),
        format!("{:.2}", per90(t.goals + t.assists, mins)),
        format!("{:.1}", per90(t.key_passes, mins)),
        format!("{:.1}", per90(t.passes, mins)),
        format!("{:.1}", per90(t.tackles, mins)),
        format!("{:.1}", per90(t.interceptions, mins)),
    ]);
}
let sheaders = [
    "season", "league", "apps", "90s", "goals", "assists", "G+A /90",
    "key passes /90", "passes /90", "tackles /90", "interceptions /90",
];
mars_table(&sheaders, &srows);
```

```text
Daniele De Rossi -> player_id 14406
Patrick Vieira -> player_id 17608
Andrea Pirlo -> player_id 16500
Clarence Seedorf -> player_id 16548
Wesley Sneijder -> player_id 13858
Toni Kroos -> player_id 11852
Mesut Özil -> player_id 12762
Ivan Rakitić -> player_id 11833
James Philip Milner -> player_id 16401
Michael Carrick -> player_id 16444
Gareth Barry -> player_id 17359
Gnégnéri Yaya Touré -> player_id 12438
Zinédine Zidane -> player_id 13557
Bastian Schweinsteiger -> player_id 16420
Xavier Hernández Creus -> player_id 12418
Andrés Iniesta Luján -> player_id 11806
Xabier Alonso Olano -> player_id 12586
Sergio Busquets i Burgos -> player_id 11809
Francesc Fàbregas i Soler -> player_id 12861
Juan Manuel Mata García -> player_id 12637
Jack Wilshere -> player_id 17333
Michael Essien -> player_id 12999
Claude Makélélé -> player_id 17770
player-match rows for the three players: 1839
appearance rows: 1839
```

| player                 | apps | 90s | goals | assists | G+A /90 | key passes /90 | passes /90 | duels won /90 | tackles /90 | interceptions /90 | fouls /90 | cards (Y.R) |
| ---------------------- | ---- | --- | ----- | ------- | ------- | -------------- | ---------- | ------------- | ----------- | ----------------- | --------- | ----------- |
| Andrea Pirlo           | 3    | 3   | 0     | 1       | 0.33    | 2.00           | 83.7       | 0.7           | 0.0         | 0.3               | 0.67      | 0.0         |
| Andrés Iniesta         | 360  | 255 | 25    | 59      | 0.33    | 1.55           | 79.9       | 1.3           | 0.0         | 0.7               | 1.15      | 2.0         |
| Bastian Schweinsteiger | 21   | 16  | 1     | 0       | 0.06    | 1.13           | 86.8       | 1.6           | 0.0         | 0.8               | 1.83      | 0.0         |
| Cesc Fàbregas          | 121  | 89  | 25    | 34      | 0.66    | 2.13           | 93.3       | 1.5           | 0.0         | 0.8               | 1.55      | 10.0        |
| Clarence Seedorf       | 2    | 2   | 0     | 0       | 0.00    | 1.53           | 41.4       | 2.0           | 0.0         | 0.0               | 1.53      | 0.0         |
| Claude Makélélé        | 2    | 2   | 0     | 0       | 0.00    | 2.00           | 56.5       | 1.0           | 0.0         | 1.5               | 2.00      | 0.0         |
| Daniele De Rossi       | 30   | 20  | 1     | 2       | 0.15    | 0.80           | 73.4       | 0.9           | 0.0         | 1.3               | 1.31      | 1.0         |
| Gareth Barry           | 35   | 33  | 0     | 0       | 0.00    | 1.08           | 65.2       | 2.1           | 0.0         | 1.2               | 2.00      | 0.0         |
| Ivan Rakitić           | 217  | 151 | 29    | 27      | 0.37    | 1.19           | 82.0       | 1.2           | 0.0         | 1.2               | 1.46      | 2.0         |
| Jack Wilshere          | 4    | 1   | 0     | 0       | 0.00    | 0.00           | 74.5       | 1.0           | 0.0         | 0.0               | 1.94      | 0.0         |
| James Milner           | 33   | 27  | 5     | 11      | 0.59    | 2.34           | 62.7       | 1.2           | 0.0         | 1.0               | 2.16      | 0.0         |
| Juan Mata              | 46   | 37  | 6     | 7       | 0.35    | 1.61           | 59.0       | 0.5           | 0.0         | 0.6               | 0.85      | 1.0         |
| Mesut Özil             | 43   | 38  | 6     | 21      | 0.70    | 4.16           | 73.2       | 0.6           | 0.0         | 0.7               | 0.81      | 3.0         |
| Michael Carrick        | 33   | 21  | 0     | 0       | 0.00    | 0.54           | 80.9       | 1.3           | 0.0         | 2.1               | 0.88      | 0.0         |
| Michael Essien         | 3    | 1   | 0     | 0       | 0.00    | 0.00           | 47.0       | 2.0           | 0.0         | 0.0               | 1.00      | 0.0         |
| Patrick Vieira         | 29   | 26  | 3     | 4       | 0.27    | 1.33           | 75.4       | 2.4           | 0.0         | 0.9               | 4.10      | 2.1         |
| Sergio Busquets        | 420  | 342 | 8     | 31      | 0.11    | 0.69           | 84.2       | 1.9           | 0.0         | 1.3               | 1.72      | 18.0        |
| Toni Kroos             | 61   | 53  | 3     | 12      | 0.28    | 2.14           | 90.2       | 1.7           | 0.0         | 1.6               | 1.53      | 0.0         |
| Wesley Sneijder        | 3    | 2   | 0     | 2       | 0.83    | 3.75           | 52.9       | 1.2           | 0.0         | 0.0               | 1.67      | 0.0         |
| Xabi Alonso            | 12   | 12  | 1     | 0       | 0.09    | 0.51           | 55.1       | 2.1           | 0.0         | 1.6               | 4.28      | 2.0         |
| Xavi Hernández         | 266  | 215 | 36    | 68      | 0.48    | 2.70           | 108.5      | 0.9           | 0.0         | 0.7               | 0.59      | 12.0        |
| Yaya Touré             | 94   | 70  | 9     | 8       | 0.24    | 1.03           | 73.2       | 1.5           | 0.0         | 0.7               | 1.98      | 5.0         |
| Zinedine Zidane        | 1    | 1   | 0     | 0       | 0.00    | 1.00           | 59.0       | 2.0           | 0.0         | 0.0               | 9.00      | 0.0         |

| season | league           | apps | 90s | goals | assists | G+A /90 | key passes /90 | passes /90 | tackles /90 | interceptions /90 |
| ------ | ---------------- | ---- | --- | ----- | ------- | ------- | -------------- | ---------- | ----------- | ----------------- |
| 2011   | Champions League | 1    | 0   | 0     | 0       | 0.00    | 0.0            | 0.0        | 0.0         | 0.0               |
| 2012   | La Liga          | 2    | 1   | 0     | 0       | 0.00    | 0.0            | 47.0       | 0.0         | 0.0               |

### Michael Essien: competitions

```rust

// ---- Michael Essien: output by competition ----
let pname = "Michael Essien";
let mut by_league: BTreeMap<String, Tot> = BTreeMap::new();
for r in rows.iter().filter(|r| r.player == pname) {
    add(by_league.entry(league_group(&r.league).to_string()).or_default(), r);
}
let mut lrows: Vec<Vec<String>> = Vec::new();
for (lg, t) in &by_league {
    let mins = t.minutes;
    lrows.push(vec![
        lg.clone(),
        t.apps.to_string(),
        t.goals.to_string(),
        t.assists.to_string(),
        format!("{:.2}", per90(t.goals + t.assists, mins)),
        format!("{:.1}", per90(t.key_passes, mins)),
        format!("{:.1}", per90(t.passes, mins)),
        format!("{:.1}", per90(t.duels_won as i64, mins)),
        format!("{:.1}", per90(t.tackles, mins)),
        format!("{:.1}", per90(t.interceptions, mins)),
    ]);
}
let lheaders = [
    "competition", "apps", "goals", "assists", "G+A /90", "key passes /90",
    "passes /90", "duels won /90", "tackles /90", "interceptions /90",
];
mars_table(&lheaders, &lrows);
```

```text
Daniele De Rossi -> player_id 14406
Patrick Vieira -> player_id 17608
Andrea Pirlo -> player_id 16500
Clarence Seedorf -> player_id 16548
Wesley Sneijder -> player_id 13858
Toni Kroos -> player_id 11852
Mesut Özil -> player_id 12762
Ivan Rakitić -> player_id 11833
James Philip Milner -> player_id 16401
Michael Carrick -> player_id 16444
Gareth Barry -> player_id 17359
Gnégnéri Yaya Touré -> player_id 12438
Zinédine Zidane -> player_id 13557
Bastian Schweinsteiger -> player_id 16420
Xavier Hernández Creus -> player_id 12418
Andrés Iniesta Luján -> player_id 11806
Xabier Alonso Olano -> player_id 12586
Sergio Busquets i Burgos -> player_id 11809
Francesc Fàbregas i Soler -> player_id 12861
Juan Manuel Mata García -> player_id 12637
Jack Wilshere -> player_id 17333
Michael Essien -> player_id 12999
Claude Makélélé -> player_id 17770
player-match rows for the three players: 1839
appearance rows: 1839
```

| player                 | apps | 90s | goals | assists | G+A /90 | key passes /90 | passes /90 | duels won /90 | tackles /90 | interceptions /90 | fouls /90 | cards (Y.R) |
| ---------------------- | ---- | --- | ----- | ------- | ------- | -------------- | ---------- | ------------- | ----------- | ----------------- | --------- | ----------- |
| Andrea Pirlo           | 3    | 3   | 0     | 1       | 0.33    | 2.00           | 83.7       | 0.7           | 0.0         | 0.3               | 0.67      | 0.0         |
| Andrés Iniesta         | 360  | 255 | 25    | 59      | 0.33    | 1.55           | 79.9       | 1.3           | 0.0         | 0.7               | 1.15      | 2.0         |
| Bastian Schweinsteiger | 21   | 16  | 1     | 0       | 0.06    | 1.13           | 86.8       | 1.6           | 0.0         | 0.8               | 1.83      | 0.0         |
| Cesc Fàbregas          | 121  | 89  | 25    | 34      | 0.66    | 2.13           | 93.3       | 1.5           | 0.0         | 0.8               | 1.55      | 10.0        |
| Clarence Seedorf       | 2    | 2   | 0     | 0       | 0.00    | 1.53           | 41.4       | 2.0           | 0.0         | 0.0               | 1.53      | 0.0         |
| Claude Makélélé        | 2    | 2   | 0     | 0       | 0.00    | 2.00           | 56.5       | 1.0           | 0.0         | 1.5               | 2.00      | 0.0         |
| Daniele De Rossi       | 30   | 20  | 1     | 2       | 0.15    | 0.80           | 73.4       | 0.9           | 0.0         | 1.3               | 1.31      | 1.0         |
| Gareth Barry           | 35   | 33  | 0     | 0       | 0.00    | 1.08           | 65.2       | 2.1           | 0.0         | 1.2               | 2.00      | 0.0         |
| Ivan Rakitić           | 217  | 151 | 29    | 27      | 0.37    | 1.19           | 82.0       | 1.2           | 0.0         | 1.2               | 1.46      | 2.0         |
| Jack Wilshere          | 4    | 1   | 0     | 0       | 0.00    | 0.00           | 74.5       | 1.0           | 0.0         | 0.0               | 1.94      | 0.0         |
| James Milner           | 33   | 27  | 5     | 11      | 0.59    | 2.34           | 62.7       | 1.2           | 0.0         | 1.0               | 2.16      | 0.0         |
| Juan Mata              | 46   | 37  | 6     | 7       | 0.35    | 1.61           | 59.0       | 0.5           | 0.0         | 0.6               | 0.85      | 1.0         |
| Mesut Özil             | 43   | 38  | 6     | 21      | 0.70    | 4.16           | 73.2       | 0.6           | 0.0         | 0.7               | 0.81      | 3.0         |
| Michael Carrick        | 33   | 21  | 0     | 0       | 0.00    | 0.54           | 80.9       | 1.3           | 0.0         | 2.1               | 0.88      | 0.0         |
| Michael Essien         | 3    | 1   | 0     | 0       | 0.00    | 0.00           | 47.0       | 2.0           | 0.0         | 0.0               | 1.00      | 0.0         |
| Patrick Vieira         | 29   | 26  | 3     | 4       | 0.27    | 1.33           | 75.4       | 2.4           | 0.0         | 0.9               | 4.10      | 2.1         |
| Sergio Busquets        | 420  | 342 | 8     | 31      | 0.11    | 0.69           | 84.2       | 1.9           | 0.0         | 1.3               | 1.72      | 18.0        |
| Toni Kroos             | 61   | 53  | 3     | 12      | 0.28    | 2.14           | 90.2       | 1.7           | 0.0         | 1.6               | 1.53      | 0.0         |
| Wesley Sneijder        | 3    | 2   | 0     | 2       | 0.83    | 3.75           | 52.9       | 1.2           | 0.0         | 0.0               | 1.67      | 0.0         |
| Xabi Alonso            | 12   | 12  | 1     | 0       | 0.09    | 0.51           | 55.1       | 2.1           | 0.0         | 1.6               | 4.28      | 2.0         |
| Xavi Hernández         | 266  | 215 | 36    | 68      | 0.48    | 2.70           | 108.5      | 0.9           | 0.0         | 0.7               | 0.59      | 12.0        |
| Yaya Touré             | 94   | 70  | 9     | 8       | 0.24    | 1.03           | 73.2       | 1.5           | 0.0         | 0.7               | 1.98      | 5.0         |
| Zinedine Zidane        | 1    | 1   | 0     | 0       | 0.00    | 1.00           | 59.0       | 2.0           | 0.0         | 0.0               | 9.00      | 0.0         |

| season | league           | apps | 90s | goals | assists | G+A /90 | key passes /90 | passes /90 | tackles /90 | interceptions /90 |
| ------ | ---------------- | ---- | --- | ----- | ------- | ------- | -------------- | ---------- | ----------- | ----------------- |
| 2011   | Champions League | 1    | 0   | 0     | 0       | 0.00    | 0.0            | 0.0        | 0.0         | 0.0               |
| 2012   | La Liga          | 2    | 1   | 0     | 0       | 0.00    | 0.0            | 47.0       | 0.0         | 0.0               |

| competition      | apps | goals | assists | G+A /90 | key passes /90 | passes /90 | duels won /90 | tackles /90 | interceptions /90 |
| ---------------- | ---- | ----- | ------- | ------- | -------------- | ---------- | ------------- | ----------- | ----------------- |
| Champions League | 1    | 0     | 0       | 0.00    | 0.0            | 0.0        | 0.0           | 0.0         | 0.0               |
| La Liga          | 2    | 0     | 0       | 0.00    | 0.0            | 47.0       | 2.0           | 0.0         | 0.0               |

### Michael Essien: clubs

```rust

// ---- Michael Essien: clubs ----
let pname = "Michael Essien";
let mut by_team: BTreeMap<String, Tot> = BTreeMap::new();
for r in rows.iter().filter(|r| r.player == pname && !r.team.is_empty()) {
    add(by_team.entry(r.team.clone()).or_default(), r);
}
let mut trows: Vec<(String, Tot)> = by_team.into_iter().collect();
// keep only clubs with a meaningful run of appearances, most apps first
let apps_total: i64 = trows.iter().map(|(_, t)| t.apps).sum();
let mut clubs: Vec<(String, Tot)> = trows
    .drain(..)
    .filter(|(_, t)| t.apps * 10 >= apps_total) // at least ~10% of career apps
    .collect();
clubs.sort_by(|a, b| b.1.apps.cmp(&a.1.apps).then(a.0.cmp(&b.0)));
let mut crows: Vec<Vec<String>> = Vec::new();
for (team, t) in &clubs {
    let mins = t.minutes;
    crows.push(vec![
        team.clone(),
        t.apps.to_string(),
        format!("{:.0}", mins as f64 / 90.0),
        t.goals.to_string(),
        t.assists.to_string(),
        format!("{:.2}", per90(t.goals + t.assists, mins)),
        format!("{:.1}", per90(t.key_passes, mins)),
        format!("{:.1}", per90(t.passes, mins)),
    ]);
}
let cheaders = [
    "club", "apps", "90s", "goals", "assists", "G+A /90", "key passes /90", "passes /90",
];
mars_table(&cheaders, &crows);
```

```text
Daniele De Rossi -> player_id 14406
Patrick Vieira -> player_id 17608
Andrea Pirlo -> player_id 16500
Clarence Seedorf -> player_id 16548
Wesley Sneijder -> player_id 13858
Toni Kroos -> player_id 11852
Mesut Özil -> player_id 12762
Ivan Rakitić -> player_id 11833
James Philip Milner -> player_id 16401
Michael Carrick -> player_id 16444
Gareth Barry -> player_id 17359
Gnégnéri Yaya Touré -> player_id 12438
Zinédine Zidane -> player_id 13557
Bastian Schweinsteiger -> player_id 16420
Xavier Hernández Creus -> player_id 12418
Andrés Iniesta Luján -> player_id 11806
Xabier Alonso Olano -> player_id 12586
Sergio Busquets i Burgos -> player_id 11809
Francesc Fàbregas i Soler -> player_id 12861
Juan Manuel Mata García -> player_id 12637
Jack Wilshere -> player_id 17333
Michael Essien -> player_id 12999
Claude Makélélé -> player_id 17770
player-match rows for the three players: 1839
appearance rows: 1839
```

| player                 | apps | 90s | goals | assists | G+A /90 | key passes /90 | passes /90 | duels won /90 | tackles /90 | interceptions /90 | fouls /90 | cards (Y.R) |
| ---------------------- | ---- | --- | ----- | ------- | ------- | -------------- | ---------- | ------------- | ----------- | ----------------- | --------- | ----------- |
| Andrea Pirlo           | 3    | 3   | 0     | 1       | 0.33    | 2.00           | 83.7       | 0.7           | 0.0         | 0.3               | 0.67      | 0.0         |
| Andrés Iniesta         | 360  | 255 | 25    | 59      | 0.33    | 1.55           | 79.9       | 1.3           | 0.0         | 0.7               | 1.15      | 2.0         |
| Bastian Schweinsteiger | 21   | 16  | 1     | 0       | 0.06    | 1.13           | 86.8       | 1.6           | 0.0         | 0.8               | 1.83      | 0.0         |
| Cesc Fàbregas          | 121  | 89  | 25    | 34      | 0.66    | 2.13           | 93.3       | 1.5           | 0.0         | 0.8               | 1.55      | 10.0        |
| Clarence Seedorf       | 2    | 2   | 0     | 0       | 0.00    | 1.53           | 41.4       | 2.0           | 0.0         | 0.0               | 1.53      | 0.0         |
| Claude Makélélé        | 2    | 2   | 0     | 0       | 0.00    | 2.00           | 56.5       | 1.0           | 0.0         | 1.5               | 2.00      | 0.0         |
| Daniele De Rossi       | 30   | 20  | 1     | 2       | 0.15    | 0.80           | 73.4       | 0.9           | 0.0         | 1.3               | 1.31      | 1.0         |
| Gareth Barry           | 35   | 33  | 0     | 0       | 0.00    | 1.08           | 65.2       | 2.1           | 0.0         | 1.2               | 2.00      | 0.0         |
| Ivan Rakitić           | 217  | 151 | 29    | 27      | 0.37    | 1.19           | 82.0       | 1.2           | 0.0         | 1.2               | 1.46      | 2.0         |
| Jack Wilshere          | 4    | 1   | 0     | 0       | 0.00    | 0.00           | 74.5       | 1.0           | 0.0         | 0.0               | 1.94      | 0.0         |
| James Milner           | 33   | 27  | 5     | 11      | 0.59    | 2.34           | 62.7       | 1.2           | 0.0         | 1.0               | 2.16      | 0.0         |
| Juan Mata              | 46   | 37  | 6     | 7       | 0.35    | 1.61           | 59.0       | 0.5           | 0.0         | 0.6               | 0.85      | 1.0         |
| Mesut Özil             | 43   | 38  | 6     | 21      | 0.70    | 4.16           | 73.2       | 0.6           | 0.0         | 0.7               | 0.81      | 3.0         |
| Michael Carrick        | 33   | 21  | 0     | 0       | 0.00    | 0.54           | 80.9       | 1.3           | 0.0         | 2.1               | 0.88      | 0.0         |
| Michael Essien         | 3    | 1   | 0     | 0       | 0.00    | 0.00           | 47.0       | 2.0           | 0.0         | 0.0               | 1.00      | 0.0         |
| Patrick Vieira         | 29   | 26  | 3     | 4       | 0.27    | 1.33           | 75.4       | 2.4           | 0.0         | 0.9               | 4.10      | 2.1         |
| Sergio Busquets        | 420  | 342 | 8     | 31      | 0.11    | 0.69           | 84.2       | 1.9           | 0.0         | 1.3               | 1.72      | 18.0        |
| Toni Kroos             | 61   | 53  | 3     | 12      | 0.28    | 2.14           | 90.2       | 1.7           | 0.0         | 1.6               | 1.53      | 0.0         |
| Wesley Sneijder        | 3    | 2   | 0     | 2       | 0.83    | 3.75           | 52.9       | 1.2           | 0.0         | 0.0               | 1.67      | 0.0         |
| Xabi Alonso            | 12   | 12  | 1     | 0       | 0.09    | 0.51           | 55.1       | 2.1           | 0.0         | 1.6               | 4.28      | 2.0         |
| Xavi Hernández         | 266  | 215 | 36    | 68      | 0.48    | 2.70           | 108.5      | 0.9           | 0.0         | 0.7               | 0.59      | 12.0        |
| Yaya Touré             | 94   | 70  | 9     | 8       | 0.24    | 1.03           | 73.2       | 1.5           | 0.0         | 0.7               | 1.98      | 5.0         |
| Zinedine Zidane        | 1    | 1   | 0     | 0       | 0.00    | 1.00           | 59.0       | 2.0           | 0.0         | 0.0               | 9.00      | 0.0         |

| season | league           | apps | 90s | goals | assists | G+A /90 | key passes /90 | passes /90 | tackles /90 | interceptions /90 |
| ------ | ---------------- | ---- | --- | ----- | ------- | ------- | -------------- | ---------- | ----------- | ----------------- |
| 2011   | Champions League | 1    | 0   | 0     | 0       | 0.00    | 0.0            | 0.0        | 0.0         | 0.0               |
| 2012   | La Liga          | 2    | 1   | 0     | 0       | 0.00    | 0.0            | 47.0       | 0.0         | 0.0               |

| competition      | apps | goals | assists | G+A /90 | key passes /90 | passes /90 | duels won /90 | tackles /90 | interceptions /90 |
| ---------------- | ---- | ----- | ------- | ------- | -------------- | ---------- | ------------- | ----------- | ----------------- |
| Champions League | 1    | 0     | 0       | 0.00    | 0.0            | 0.0        | 0.0           | 0.0         | 0.0               |
| La Liga          | 2    | 0     | 0       | 0.00    | 0.0            | 47.0       | 2.0           | 0.0         | 0.0               |

| club        | apps | 90s | goals | assists | G+A /90 | key passes /90 | passes /90 |
| ----------- | ---- | --- | ----- | ------- | ------- | -------------- | ---------- |
| Real Madrid | 2    | 1   | 0     | 0       | 0.00    | 0.0            | 47.0       |
| Chelsea     | 1    | 0   | 0     | 0       | 0.00    | 0.0            | 0.0        |

### Michael Essien: goals and assists by season

```rust

// ---- Michael Essien: goals and assists by season ----
use plotters::prelude::*;

let pname = "Michael Essien";
let mut by_season: BTreeMap<String, Tot> = BTreeMap::new();
for r in rows.iter().filter(|r| r.player == pname) {
    add(by_season.entry(r.season.clone()).or_default(), r);
}
let mut seasons: Vec<String> = by_season.keys().cloned().collect();
seasons.sort_by_key(|s| season_key(s));
let labels: Vec<String> = seasons.iter().map(|s| s.chars().take(7).collect()).collect();
let goals_v: Vec<i64> = seasons.iter().map(|s| by_season[s].goals).collect();
let assists_v: Vec<i64> = seasons.iter().map(|s| by_season[s].assists).collect();
let ymax = (goals_v.iter().chain(assists_v.iter()).max().cloned().unwrap_or(0) + 2) as i32;
let n = seasons.len() as i32;
let label_step = ((n / 10).max(1)) as usize;

let figure = plotters::evcxr::evcxr_figure((720, 380), |root| {
    root.fill(&WHITE)?;
    let mut chart = ChartBuilder::on(&root)
        .caption("Michael Essien: goals and assists by season", ("sans-serif", 18))
        .margin(30)
        .x_label_area_size(30)
        .y_label_area_size(35)
        .build_cartesian_2d(-0.5..(n as f64 - 0.5), 0..ymax)?;
    chart.configure_mesh()
        .y_desc("goals / assists")
        .x_labels(n as usize)
        .x_label_formatter(&|x| {
            let i = (*x).round() as usize;
            labels.get(i).cloned().unwrap_or_default()
        })
        .draw()?;
    chart.draw_series(
        (0..n).map(|i| {
            let x = i as f64 - 0.2;
            Rectangle::new([(x, 0), (x + 0.4, goals_v[i as usize] as i32)], RED)
        })
    )?;
    chart.draw_series(
        (0..n).map(|i| {
            let x = i as f64 + 0.05;
            Rectangle::new([(x, 0), (x + 0.4, assists_v[i as usize] as i32)], BLUE.mix(0.7))
        })
    )?;
    Ok(())
});
figure.evcxr_display();
```

```text
Daniele De Rossi -> player_id 14406
Patrick Vieira -> player_id 17608
Andrea Pirlo -> player_id 16500
Clarence Seedorf -> player_id 16548
Wesley Sneijder -> player_id 13858
Toni Kroos -> player_id 11852
Mesut Özil -> player_id 12762
Ivan Rakitić -> player_id 11833
James Philip Milner -> player_id 16401
Michael Carrick -> player_id 16444
Gareth Barry -> player_id 17359
Gnégnéri Yaya Touré -> player_id 12438
Zinédine Zidane -> player_id 13557
Bastian Schweinsteiger -> player_id 16420
Xavier Hernández Creus -> player_id 12418
Andrés Iniesta Luján -> player_id 11806
Xabier Alonso Olano -> player_id 12586
Sergio Busquets i Burgos -> player_id 11809
Francesc Fàbregas i Soler -> player_id 12861
Juan Manuel Mata García -> player_id 12637
Jack Wilshere -> player_id 17333
Michael Essien -> player_id 12999
Claude Makélélé -> player_id 17770
player-match rows for the three players: 1839
appearance rows: 1839
```

| player                 | apps | 90s | goals | assists | G+A /90 | key passes /90 | passes /90 | duels won /90 | tackles /90 | interceptions /90 | fouls /90 | cards (Y.R) |
| ---------------------- | ---- | --- | ----- | ------- | ------- | -------------- | ---------- | ------------- | ----------- | ----------------- | --------- | ----------- |
| Andrea Pirlo           | 3    | 3   | 0     | 1       | 0.33    | 2.00           | 83.7       | 0.7           | 0.0         | 0.3               | 0.67      | 0.0         |
| Andrés Iniesta         | 360  | 255 | 25    | 59      | 0.33    | 1.55           | 79.9       | 1.3           | 0.0         | 0.7               | 1.15      | 2.0         |
| Bastian Schweinsteiger | 21   | 16  | 1     | 0       | 0.06    | 1.13           | 86.8       | 1.6           | 0.0         | 0.8               | 1.83      | 0.0         |
| Cesc Fàbregas          | 121  | 89  | 25    | 34      | 0.66    | 2.13           | 93.3       | 1.5           | 0.0         | 0.8               | 1.55      | 10.0        |
| Clarence Seedorf       | 2    | 2   | 0     | 0       | 0.00    | 1.53           | 41.4       | 2.0           | 0.0         | 0.0               | 1.53      | 0.0         |
| Claude Makélélé        | 2    | 2   | 0     | 0       | 0.00    | 2.00           | 56.5       | 1.0           | 0.0         | 1.5               | 2.00      | 0.0         |
| Daniele De Rossi       | 30   | 20  | 1     | 2       | 0.15    | 0.80           | 73.4       | 0.9           | 0.0         | 1.3               | 1.31      | 1.0         |
| Gareth Barry           | 35   | 33  | 0     | 0       | 0.00    | 1.08           | 65.2       | 2.1           | 0.0         | 1.2               | 2.00      | 0.0         |
| Ivan Rakitić           | 217  | 151 | 29    | 27      | 0.37    | 1.19           | 82.0       | 1.2           | 0.0         | 1.2               | 1.46      | 2.0         |
| Jack Wilshere          | 4    | 1   | 0     | 0       | 0.00    | 0.00           | 74.5       | 1.0           | 0.0         | 0.0               | 1.94      | 0.0         |
| James Milner           | 33   | 27  | 5     | 11      | 0.59    | 2.34           | 62.7       | 1.2           | 0.0         | 1.0               | 2.16      | 0.0         |
| Juan Mata              | 46   | 37  | 6     | 7       | 0.35    | 1.61           | 59.0       | 0.5           | 0.0         | 0.6               | 0.85      | 1.0         |
| Mesut Özil             | 43   | 38  | 6     | 21      | 0.70    | 4.16           | 73.2       | 0.6           | 0.0         | 0.7               | 0.81      | 3.0         |
| Michael Carrick        | 33   | 21  | 0     | 0       | 0.00    | 0.54           | 80.9       | 1.3           | 0.0         | 2.1               | 0.88      | 0.0         |
| Michael Essien         | 3    | 1   | 0     | 0       | 0.00    | 0.00           | 47.0       | 2.0           | 0.0         | 0.0               | 1.00      | 0.0         |
| Patrick Vieira         | 29   | 26  | 3     | 4       | 0.27    | 1.33           | 75.4       | 2.4           | 0.0         | 0.9               | 4.10      | 2.1         |
| Sergio Busquets        | 420  | 342 | 8     | 31      | 0.11    | 0.69           | 84.2       | 1.9           | 0.0         | 1.3               | 1.72      | 18.0        |
| Toni Kroos             | 61   | 53  | 3     | 12      | 0.28    | 2.14           | 90.2       | 1.7           | 0.0         | 1.6               | 1.53      | 0.0         |
| Wesley Sneijder        | 3    | 2   | 0     | 2       | 0.83    | 3.75           | 52.9       | 1.2           | 0.0         | 0.0               | 1.67      | 0.0         |
| Xabi Alonso            | 12   | 12  | 1     | 0       | 0.09    | 0.51           | 55.1       | 2.1           | 0.0         | 1.6               | 4.28      | 2.0         |
| Xavi Hernández         | 266  | 215 | 36    | 68      | 0.48    | 2.70           | 108.5      | 0.9           | 0.0         | 0.7               | 0.59      | 12.0        |
| Yaya Touré             | 94   | 70  | 9     | 8       | 0.24    | 1.03           | 73.2       | 1.5           | 0.0         | 0.7               | 1.98      | 5.0         |
| Zinedine Zidane        | 1    | 1   | 0     | 0       | 0.00    | 1.00           | 59.0       | 2.0           | 0.0         | 0.0               | 9.00      | 0.0         |

| season | league           | apps | 90s | goals | assists | G+A /90 | key passes /90 | passes /90 | tackles /90 | interceptions /90 |
| ------ | ---------------- | ---- | --- | ----- | ------- | ------- | -------------- | ---------- | ----------- | ----------------- |
| 2011   | Champions League | 1    | 0   | 0     | 0       | 0.00    | 0.0            | 0.0        | 0.0         | 0.0               |
| 2012   | La Liga          | 2    | 1   | 0     | 0       | 0.00    | 0.0            | 47.0       | 0.0         | 0.0               |

| competition      | apps | goals | assists | G+A /90 | key passes /90 | passes /90 | duels won /90 | tackles /90 | interceptions /90 |
| ---------------- | ---- | ----- | ------- | ------- | -------------- | ---------- | ------------- | ----------- | ----------------- |
| Champions League | 1    | 0     | 0       | 0.00    | 0.0            | 0.0        | 0.0           | 0.0         | 0.0               |
| La Liga          | 2    | 0     | 0       | 0.00    | 0.0            | 47.0       | 2.0           | 0.0         | 0.0               |

| club        | apps | 90s | goals | assists | G+A /90 | key passes /90 | passes /90 |
| ----------- | ---- | --- | ----- | ------- | ------- | -------------- | ---------- |
| Real Madrid | 2    | 1   | 0     | 0       | 0.00    | 0.0            | 47.0       |
| Chelsea     | 1    | 0   | 0     | 0       | 0.00    | 0.0            | 0.0        |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KTWljaGFlbCBFc3NpZW46IGdvYWxzIGFuZCBhc3Npc3RzIGJ5IHNlYXNvbgo8L3RleHQ+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI5NiIgeTE9IjMxOSIgeDI9Ijk2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE1OCIgeTE9IjMxOSIgeDI9IjE1OCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMjEiIHkxPSIzMTkiIHgyPSIyMjEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjgzIiB5MT0iMzE5IiB4Mj0iMjgzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM0NSIgeTE9IjMxOSIgeDI9IjM0NSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MDgiIHkxPSIzMTkiIHgyPSI0MDgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDcwIiB5MT0iMzE5IiB4Mj0iNDcwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzMyIgeTE9IjMxOSIgeDI9IjUzMyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1OTUiIHkxPSIzMTkiIHgyPSI1OTUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjU3IiB5MT0iMzE5IiB4Mj0iNjU3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjE4NyIgeDI9IjY4OSIgeTI9IjE4NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSI1NCIgeDI9IjY4OSIgeTI9IjU0Ii8+Cjx0ZXh0IHg9IjMwIiB5PSIxODciIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHRyYW5zZm9ybT0icm90YXRlKDI3MCwgMzAsIDE4NykiPgpnb2FscyAvIGFzc2lzdHMKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjIxIiB5MT0iMzE5IiB4Mj0iMjIxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzMyIgeTE9IjMxOSIgeDI9IjUzMyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjMxOSIgeDI9IjY4OSIgeTI9IjMxOSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxODciIHgyPSI2ODkiIHkyPSIxODciLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iNTQiIHgyPSI2ODkiIHkyPSI1NCIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsNTQgNjQsMzE5ICIvPgo8dGV4dCB4PSI1NSIgeT0iMzE5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU5LDMxOSA2NCwzMTkgIi8+Cjx0ZXh0IHg9IjU1IiB5PSIxODciIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTksMTg3IDY0LDE4NyAiLz4KPHRleHQgeD0iNTUiIHk9IjU0IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU5LDU0IDY0LDU0ICIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjUsMzIwIDY4OSwzMjAgIi8+Cjx0ZXh0IHg9IjIyMSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAxMQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIyMjEsMzIwIDIyMSwzMjUgIi8+Cjx0ZXh0IHg9IjUzMyIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAxMgo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1MzMsMzIwIDUzMywzMjUgIi8+CjxyZWN0IHg9IjE1OCIgeT0iMzE5IiB3aWR0aD0iMTI1IiBoZWlnaHQ9IjAiIG9wYWNpdHk9IjEiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI0ZGMDAwMCIvPgo8cmVjdCB4PSI0NzAiIHk9IjMxOSIgd2lkdGg9IjEyNSIgaGVpZ2h0PSIwIiBvcGFjaXR5PSIxIiBmaWxsPSJub25lIiBzdHJva2U9IiNGRjAwMDAiLz4KPHJlY3QgeD0iMjM2IiB5PSIzMTkiIHdpZHRoPSIxMjUiIGhlaWdodD0iMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPHJlY3QgeD0iNTQ4IiB5PSIzMTkiIHdpZHRoPSIxMjUiIGhlaWdodD0iMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPC9zdmc+)

### Head-to-head: the retired midfielders

```rust

// ---- head-to-head: the three midfielders, per 90 ----
let mut comp: Vec<Vec<String>> = Vec::new();
for (name, t) in &career {
    let mins = t.minutes;
    comp.push(vec![
        name.clone(),
        t.apps.to_string(),
        format!("{:.2}", per90(t.goals, mins)),
        format!("{:.2}", per90(t.assists, mins)),
        format!("{:.2}", per90(t.goals + t.assists, mins)),
        format!("{:.2}", per90(t.key_passes, mins)),
        format!("{:.1}", per90(t.passes, mins)),
        format!("{:.1}", per90(t.duels_won as i64, mins)),
        format!("{:.1}", per90(t.tackles, mins)),
        format!("{:.1}", per90(t.interceptions, mins)),
        format!("{:.2}", per90(t.fouls_committed, mins)),
        format!("{:.2}", per90(t.shots, mins)),
        format!("{:.2}", per90(t.shots_on_target, mins)),
    ]);
}
let comp_headers = [
    "player", "apps", "goals /90", "assists /90", "G+A /90", "key passes /90",
    "passes /90", "duels won /90", "tackles /90",
    "interceptions /90", "fouls /90", "shots /90", "SoT /90",
];
mars_table(&comp_headers, &comp);
```

```text
Daniele De Rossi -> player_id 14406
Patrick Vieira -> player_id 17608
Andrea Pirlo -> player_id 16500
Clarence Seedorf -> player_id 16548
Wesley Sneijder -> player_id 13858
Toni Kroos -> player_id 11852
Mesut Özil -> player_id 12762
Ivan Rakitić -> player_id 11833
James Philip Milner -> player_id 16401
Michael Carrick -> player_id 16444
Gareth Barry -> player_id 17359
Gnégnéri Yaya Touré -> player_id 12438
Zinédine Zidane -> player_id 13557
Bastian Schweinsteiger -> player_id 16420
Xavier Hernández Creus -> player_id 12418
Andrés Iniesta Luján -> player_id 11806
Xabier Alonso Olano -> player_id 12586
Sergio Busquets i Burgos -> player_id 11809
Francesc Fàbregas i Soler -> player_id 12861
Juan Manuel Mata García -> player_id 12637
Jack Wilshere -> player_id 17333
Michael Essien -> player_id 12999
Claude Makélélé -> player_id 17770
player-match rows for the three players: 1839
appearance rows: 1839
```

| player                 | apps | 90s | goals | assists | G+A /90 | key passes /90 | passes /90 | duels won /90 | tackles /90 | interceptions /90 | fouls /90 | cards (Y.R) |
| ---------------------- | ---- | --- | ----- | ------- | ------- | -------------- | ---------- | ------------- | ----------- | ----------------- | --------- | ----------- |
| Andrea Pirlo           | 3    | 3   | 0     | 1       | 0.33    | 2.00           | 83.7       | 0.7           | 0.0         | 0.3               | 0.67      | 0.0         |
| Andrés Iniesta         | 360  | 255 | 25    | 59      | 0.33    | 1.55           | 79.9       | 1.3           | 0.0         | 0.7               | 1.15      | 2.0         |
| Bastian Schweinsteiger | 21   | 16  | 1     | 0       | 0.06    | 1.13           | 86.8       | 1.6           | 0.0         | 0.8               | 1.83      | 0.0         |
| Cesc Fàbregas          | 121  | 89  | 25    | 34      | 0.66    | 2.13           | 93.3       | 1.5           | 0.0         | 0.8               | 1.55      | 10.0        |
| Clarence Seedorf       | 2    | 2   | 0     | 0       | 0.00    | 1.53           | 41.4       | 2.0           | 0.0         | 0.0               | 1.53      | 0.0         |
| Claude Makélélé        | 2    | 2   | 0     | 0       | 0.00    | 2.00           | 56.5       | 1.0           | 0.0         | 1.5               | 2.00      | 0.0         |
| Daniele De Rossi       | 30   | 20  | 1     | 2       | 0.15    | 0.80           | 73.4       | 0.9           | 0.0         | 1.3               | 1.31      | 1.0         |
| Gareth Barry           | 35   | 33  | 0     | 0       | 0.00    | 1.08           | 65.2       | 2.1           | 0.0         | 1.2               | 2.00      | 0.0         |
| Ivan Rakitić           | 217  | 151 | 29    | 27      | 0.37    | 1.19           | 82.0       | 1.2           | 0.0         | 1.2               | 1.46      | 2.0         |
| Jack Wilshere          | 4    | 1   | 0     | 0       | 0.00    | 0.00           | 74.5       | 1.0           | 0.0         | 0.0               | 1.94      | 0.0         |
| James Milner           | 33   | 27  | 5     | 11      | 0.59    | 2.34           | 62.7       | 1.2           | 0.0         | 1.0               | 2.16      | 0.0         |
| Juan Mata              | 46   | 37  | 6     | 7       | 0.35    | 1.61           | 59.0       | 0.5           | 0.0         | 0.6               | 0.85      | 1.0         |
| Mesut Özil             | 43   | 38  | 6     | 21      | 0.70    | 4.16           | 73.2       | 0.6           | 0.0         | 0.7               | 0.81      | 3.0         |
| Michael Carrick        | 33   | 21  | 0     | 0       | 0.00    | 0.54           | 80.9       | 1.3           | 0.0         | 2.1               | 0.88      | 0.0         |
| Michael Essien         | 3    | 1   | 0     | 0       | 0.00    | 0.00           | 47.0       | 2.0           | 0.0         | 0.0               | 1.00      | 0.0         |
| Patrick Vieira         | 29   | 26  | 3     | 4       | 0.27    | 1.33           | 75.4       | 2.4           | 0.0         | 0.9               | 4.10      | 2.1         |
| Sergio Busquets        | 420  | 342 | 8     | 31      | 0.11    | 0.69           | 84.2       | 1.9           | 0.0         | 1.3               | 1.72      | 18.0        |
| Toni Kroos             | 61   | 53  | 3     | 12      | 0.28    | 2.14           | 90.2       | 1.7           | 0.0         | 1.6               | 1.53      | 0.0         |
| Wesley Sneijder        | 3    | 2   | 0     | 2       | 0.83    | 3.75           | 52.9       | 1.2           | 0.0         | 0.0               | 1.67      | 0.0         |
| Xabi Alonso            | 12   | 12  | 1     | 0       | 0.09    | 0.51           | 55.1       | 2.1           | 0.0         | 1.6               | 4.28      | 2.0         |
| Xavi Hernández         | 266  | 215 | 36    | 68      | 0.48    | 2.70           | 108.5      | 0.9           | 0.0         | 0.7               | 0.59      | 12.0        |
| Yaya Touré             | 94   | 70  | 9     | 8       | 0.24    | 1.03           | 73.2       | 1.5           | 0.0         | 0.7               | 1.98      | 5.0         |
| Zinedine Zidane        | 1    | 1   | 0     | 0       | 0.00    | 1.00           | 59.0       | 2.0           | 0.0         | 0.0               | 9.00      | 0.0         |

| season | league           | apps | 90s | goals | assists | G+A /90 | key passes /90 | passes /90 | tackles /90 | interceptions /90 |
| ------ | ---------------- | ---- | --- | ----- | ------- | ------- | -------------- | ---------- | ----------- | ----------------- |
| 2011   | Champions League | 1    | 0   | 0     | 0       | 0.00    | 0.0            | 0.0        | 0.0         | 0.0               |
| 2012   | La Liga          | 2    | 1   | 0     | 0       | 0.00    | 0.0            | 47.0       | 0.0         | 0.0               |

| competition      | apps | goals | assists | G+A /90 | key passes /90 | passes /90 | duels won /90 | tackles /90 | interceptions /90 |
| ---------------- | ---- | ----- | ------- | ------- | -------------- | ---------- | ------------- | ----------- | ----------------- |
| Champions League | 1    | 0     | 0       | 0.00    | 0.0            | 0.0        | 0.0           | 0.0         | 0.0               |
| La Liga          | 2    | 0     | 0       | 0.00    | 0.0            | 47.0       | 2.0           | 0.0         | 0.0               |

| club        | apps | 90s | goals | assists | G+A /90 | key passes /90 | passes /90 |
| ----------- | ---- | --- | ----- | ------- | ------- | -------------- | ---------- |
| Real Madrid | 2    | 1   | 0     | 0       | 0.00    | 0.0            | 47.0       |
| Chelsea     | 1    | 0   | 0     | 0       | 0.00    | 0.0            | 0.0        |

| player                 | apps | goals /90 | assists /90 | G+A /90 | key passes /90 | passes /90 | duels won /90 | tackles /90 | interceptions /90 | fouls /90 | shots /90 | SoT /90 |
| ---------------------- | ---- | --------- | ----------- | ------- | -------------- | ---------- | ------------- | ----------- | ----------------- | --------- | --------- | ------- |
| Andrea Pirlo           | 3    | 0.00      | 0.33        | 0.33    | 2.00           | 83.7       | 0.7           | 0.0         | 0.3               | 0.67      | 1.67      | 0.33    |
| Andrés Iniesta         | 360  | 0.10      | 0.23        | 0.33    | 1.55           | 79.9       | 1.3           | 0.0         | 0.7               | 1.15      | 1.45      | 0.54    |
| Bastian Schweinsteiger | 21   | 0.06      | 0.00        | 0.06    | 1.13           | 86.8       | 1.6           | 0.0         | 0.8               | 1.83      | 1.13      | 0.32    |
| Cesc Fàbregas          | 121  | 0.28      | 0.38        | 0.66    | 2.13           | 93.3       | 1.5           | 0.0         | 0.8               | 1.55      | 1.81      | 0.82    |
| Clarence Seedorf       | 2    | 0.00      | 0.00        | 0.00    | 1.53           | 41.4       | 2.0           | 0.0         | 0.0               | 1.53      | 1.02      | 0.00    |
| Claude Makélélé        | 2    | 0.00      | 0.00        | 0.00    | 2.00           | 56.5       | 1.0           | 0.0         | 1.5               | 2.00      | 1.00      | 0.00    |
| Daniele De Rossi       | 30   | 0.05      | 0.10        | 0.15    | 0.80           | 73.4       | 0.9           | 0.0         | 1.3               | 1.31      | 0.55      | 0.10    |
| Gareth Barry           | 35   | 0.00      | 0.00        | 0.00    | 1.08           | 65.2       | 2.1           | 0.0         | 1.2               | 2.00      | 0.54      | 0.12    |
| Ivan Rakitić           | 217  | 0.19      | 0.18        | 0.37    | 1.19           | 82.0       | 1.2           | 0.0         | 1.2               | 1.46      | 1.51      | 0.53    |
| Jack Wilshere          | 4    | 0.00      | 0.00        | 0.00    | 0.00           | 74.5       | 1.0           | 0.0         | 0.0               | 1.94      | 0.97      | 0.00    |
| James Milner           | 33   | 0.18      | 0.40        | 0.59    | 2.34           | 62.7       | 1.2           | 0.0         | 1.0               | 2.16      | 1.50      | 0.44    |
| Juan Mata              | 46   | 0.16      | 0.19        | 0.35    | 1.61           | 59.0       | 0.5           | 0.0         | 0.6               | 0.85      | 1.80      | 0.65    |
| Mesut Özil             | 43   | 0.16      | 0.55        | 0.70    | 4.16           | 73.2       | 0.6           | 0.0         | 0.7               | 0.81      | 1.35      | 0.55    |
| Michael Carrick        | 33   | 0.00      | 0.00        | 0.00    | 0.54           | 80.9       | 1.3           | 0.0         | 2.1               | 0.88      | 0.34      | 0.05    |
| Michael Essien         | 3    | 0.00      | 0.00        | 0.00    | 0.00           | 47.0       | 2.0           | 0.0         | 0.0               | 1.00      | 0.00      | 0.00    |
| Patrick Vieira         | 29   | 0.12      | 0.16        | 0.27    | 1.33           | 75.4       | 2.4           | 0.0         | 0.9               | 4.10      | 0.78      | 0.20    |
| Sergio Busquets        | 420  | 0.02      | 0.09        | 0.11    | 0.69           | 84.2       | 1.9           | 0.0         | 1.3               | 1.72      | 0.27      | 0.08    |
| Toni Kroos             | 61   | 0.06      | 0.23        | 0.28    | 2.14           | 90.2       | 1.7           | 0.0         | 1.6               | 1.53      | 1.23      | 0.30    |
| Wesley Sneijder        | 3    | 0.00      | 0.83        | 0.83    | 3.75           | 52.9       | 1.2           | 0.0         | 0.0               | 1.67      | 4.17      | 2.08    |
| Xabi Alonso            | 12   | 0.09      | 0.00        | 0.09    | 0.51           | 55.1       | 2.1           | 0.0         | 1.6               | 4.28      | 0.77      | 0.17    |
| Xavi Hernández         | 266  | 0.17      | 0.32        | 0.48    | 2.70           | 108.5      | 0.9           | 0.0         | 0.7               | 0.59      | 1.47      | 0.54    |
| Yaya Touré             | 94   | 0.13      | 0.11        | 0.24    | 1.03           | 73.2       | 1.5           | 0.0         | 0.7               | 1.98      | 1.60      | 0.46    |
| Zinedine Zidane        | 1    | 0.00      | 0.00        | 0.00    | 1.00           | 59.0       | 2.0           | 0.0         | 0.0               | 9.00      | 0.00      | 0.00    |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KTWljaGFlbCBFc3NpZW46IGdvYWxzIGFuZCBhc3Npc3RzIGJ5IHNlYXNvbgo8L3RleHQ+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI5NiIgeTE9IjMxOSIgeDI9Ijk2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE1OCIgeTE9IjMxOSIgeDI9IjE1OCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMjEiIHkxPSIzMTkiIHgyPSIyMjEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjgzIiB5MT0iMzE5IiB4Mj0iMjgzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM0NSIgeTE9IjMxOSIgeDI9IjM0NSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MDgiIHkxPSIzMTkiIHgyPSI0MDgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDcwIiB5MT0iMzE5IiB4Mj0iNDcwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzMyIgeTE9IjMxOSIgeDI9IjUzMyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1OTUiIHkxPSIzMTkiIHgyPSI1OTUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjU3IiB5MT0iMzE5IiB4Mj0iNjU3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjE4NyIgeDI9IjY4OSIgeTI9IjE4NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSI1NCIgeDI9IjY4OSIgeTI9IjU0Ii8+Cjx0ZXh0IHg9IjMwIiB5PSIxODciIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHRyYW5zZm9ybT0icm90YXRlKDI3MCwgMzAsIDE4NykiPgpnb2FscyAvIGFzc2lzdHMKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjIxIiB5MT0iMzE5IiB4Mj0iMjIxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzMyIgeTE9IjMxOSIgeDI9IjUzMyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjMxOSIgeDI9IjY4OSIgeTI9IjMxOSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxODciIHgyPSI2ODkiIHkyPSIxODciLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iNTQiIHgyPSI2ODkiIHkyPSI1NCIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsNTQgNjQsMzE5ICIvPgo8dGV4dCB4PSI1NSIgeT0iMzE5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU5LDMxOSA2NCwzMTkgIi8+Cjx0ZXh0IHg9IjU1IiB5PSIxODciIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTksMTg3IDY0LDE4NyAiLz4KPHRleHQgeD0iNTUiIHk9IjU0IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU5LDU0IDY0LDU0ICIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjUsMzIwIDY4OSwzMjAgIi8+Cjx0ZXh0IHg9IjIyMSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAxMQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIyMjEsMzIwIDIyMSwzMjUgIi8+Cjx0ZXh0IHg9IjUzMyIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAxMgo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1MzMsMzIwIDUzMywzMjUgIi8+CjxyZWN0IHg9IjE1OCIgeT0iMzE5IiB3aWR0aD0iMTI1IiBoZWlnaHQ9IjAiIG9wYWNpdHk9IjEiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI0ZGMDAwMCIvPgo8cmVjdCB4PSI0NzAiIHk9IjMxOSIgd2lkdGg9IjEyNSIgaGVpZ2h0PSIwIiBvcGFjaXR5PSIxIiBmaWxsPSJub25lIiBzdHJva2U9IiNGRjAwMDAiLz4KPHJlY3QgeD0iMjM2IiB5PSIzMTkiIHdpZHRoPSIxMjUiIGhlaWdodD0iMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPHJlY3QgeD0iNTQ4IiB5PSIzMTkiIHdpZHRoPSIxMjUiIGhlaWdodD0iMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPC9zdmc+)

### Attacking output vs the same league-season midfielder average

```rust

// ---- goals + assists per 90 vs same league-season midfielder average ----
use polars::prelude::*;
use std::collections::HashMap;

let players = LazyCsvReader::new("data/player.csv")
    .finish()
    .expect("failed to open data/player.csv")
    .select([col("id"), col("position")])
    .with_column(col("id").cast(DataType::String))
    .collect()
    .expect("collect player.csv failed");
let pids = players.column("id").unwrap().str().unwrap();
let ppos = players.column("position").unwrap().str().unwrap();
let pool_ids: Vec<String> = (0..players.height())
    .filter(|i| ppos.get(*i).map(|p| p.contains("MIDFIELD")).unwrap_or(false))
    .filter_map(|i| pids.get(i).map(|s| s.to_string()))
    .collect();
println!("midfielder pool: {} players", pool_ids.len());
let pool_lf = DataFrame::new(vec![Series::new("player_id".into(), pool_ids.clone()).into()])
    .expect("pool ids frame")
    .lazy();

let stats = LazyCsvReader::new("data/player_match_stat.csv")
    .finish()
    .expect("failed to open data/player_match_stat.csv")
    .select([
        col("player_id"), col("match_id"), col("minutes_played"),
        col("goals"), col("assists"),
    ])
    .with_column(col("player_id").cast(DataType::String))
    .with_column(col("match_id").cast(DataType::String))
    .with_column(col("minutes_played").cast(DataType::Int64))
    .with_column(col("goals").cast(DataType::Int64))
    .with_column(col("assists").cast(DataType::Int64))
    .join(pool_lf, [col("player_id")], [col("player_id")], JoinArgs::new(JoinType::Inner))
    .collect()
    .expect("pool stats filter failed");

let matches = LazyCsvReader::new("data/matches.csv")
    .finish()
    .expect("failed to open data/matches.csv")
    .select([col("id"), col("league"), col("season")])
    .with_column(col("id").cast(DataType::String))
    .with_column(col("season").cast(DataType::String))
    .collect()
    .expect("collect matches.csv failed");

let mid = matches.column("id").unwrap().str().unwrap();
let mlg = matches.column("league").unwrap().str().unwrap();
let msn = matches.column("season").unwrap().str().unwrap();
let mut mmap: HashMap<String, (String, String)> = HashMap::new();
for i in 0..matches.height() {
    mmap.insert(
        mid.get(i).unwrap_or_default().to_string(),
        (
            mlg.get(i).unwrap_or_default().to_string(),
            msn.get(i).unwrap_or_default().to_string(),
        ),
    );
}

let spid = stats.column("player_id").unwrap().str().unwrap();
let smid = stats.column("match_id").unwrap().str().unwrap();
let smin = stats.column("minutes_played").unwrap().clone();
let sg = stats.column("goals").unwrap().clone();
let sa = stats.column("assists").unwrap().clone();
let smin_v: Vec<i64> = smin.i64().unwrap().iter().map(|o| o.unwrap_or(0)).collect();
let sg_v: Vec<i64> = sg.i64().unwrap().iter().map(|o| o.unwrap_or(0)).collect();
let sa_v: Vec<i64> = sa.i64().unwrap().iter().map(|o| o.unwrap_or(0)).collect();

// pool goals+assists per 90 for every (league, season)
let mut pool: HashMap<(String, String), (i64, i64)> = HashMap::new();
for i in 0..stats.height() {
    if smin_v[i] <= 0 {
        continue;
    }
    let Some((lg, sn)) = mmap.get(smid.get(i).unwrap_or_default()) else {
        continue;
    };
    let e = pool.entry((lg.clone(), sn.clone())).or_insert((0, 0));
    e.0 += sg_v[i] + sa_v[i];
    e.1 += smin_v[i];
}
println!("league-season pools: {}", pool.len());

// each player's benchmark: minutes-weighted average of the pools he played in
let mut bench: BTreeMap<String, (f64, i64)> = BTreeMap::new();
for r in &rows {
    let key = (r.league.clone(), r.season.clone());
    if let Some(&(ga, m)) = pool.get(&key) {
        if m > 0 {
            let rate = ga as f64 * 90.0 / m as f64;
            let e = bench.entry(r.player.clone()).or_insert((0.0, 0));
            e.0 += rate * r.minutes as f64;
            e.1 += r.minutes;
        }
    }
}

let mut bench_rows_data: Vec<(String, f64, f64)> = Vec::new();
let mut brows: Vec<Vec<String>> = Vec::new();
for (name, t) in &career {
    let mins = t.minutes;
    let own = (t.goals + t.assists) as f64 * 90.0 / mins.max(1) as f64;
    let avg = match bench.get(name) {
        Some(&(wsum, wmin)) if wmin > 0 => wsum / wmin as f64,
        _ => 0.0,
    };
    bench_rows_data.push((name.clone(), own, avg));
    brows.push(vec![
        name.clone(),
        t.apps.to_string(),
        format!("{:.2}", own),
        format!("{:.2}", avg),
        format!("{:+.2}", own - avg),
    ]);
}
let bheaders = [
    "player", "apps", "G+A /90", "midfielder avg /90", "diff",
];
mars_table(&bheaders, &brows);
```

```text
Daniele De Rossi -> player_id 14406
Patrick Vieira -> player_id 17608
Andrea Pirlo -> player_id 16500
Clarence Seedorf -> player_id 16548
Wesley Sneijder -> player_id 13858
Toni Kroos -> player_id 11852
Mesut Özil -> player_id 12762
Ivan Rakitić -> player_id 11833
James Philip Milner -> player_id 16401
Michael Carrick -> player_id 16444
Gareth Barry -> player_id 17359
Gnégnéri Yaya Touré -> player_id 12438
Zinédine Zidane -> player_id 13557
Bastian Schweinsteiger -> player_id 16420
Xavier Hernández Creus -> player_id 12418
Andrés Iniesta Luján -> player_id 11806
Xabier Alonso Olano -> player_id 12586
Sergio Busquets i Burgos -> player_id 11809
Francesc Fàbregas i Soler -> player_id 12861
Juan Manuel Mata García -> player_id 12637
Jack Wilshere -> player_id 17333
Michael Essien -> player_id 12999
Claude Makélélé -> player_id 17770
player-match rows for the three players: 1839
appearance rows: 1839
midfielder pool: 3443 players
league-season pools: 80
```

| player                 | apps | 90s | goals | assists | G+A /90 | key passes /90 | passes /90 | duels won /90 | tackles /90 | interceptions /90 | fouls /90 | cards (Y.R) |
| ---------------------- | ---- | --- | ----- | ------- | ------- | -------------- | ---------- | ------------- | ----------- | ----------------- | --------- | ----------- |
| Andrea Pirlo           | 3    | 3   | 0     | 1       | 0.33    | 2.00           | 83.7       | 0.7           | 0.0         | 0.3               | 0.67      | 0.0         |
| Andrés Iniesta         | 360  | 255 | 25    | 59      | 0.33    | 1.55           | 79.9       | 1.3           | 0.0         | 0.7               | 1.15      | 2.0         |
| Bastian Schweinsteiger | 21   | 16  | 1     | 0       | 0.06    | 1.13           | 86.8       | 1.6           | 0.0         | 0.8               | 1.83      | 0.0         |
| Cesc Fàbregas          | 121  | 89  | 25    | 34      | 0.66    | 2.13           | 93.3       | 1.5           | 0.0         | 0.8               | 1.55      | 10.0        |
| Clarence Seedorf       | 2    | 2   | 0     | 0       | 0.00    | 1.53           | 41.4       | 2.0           | 0.0         | 0.0               | 1.53      | 0.0         |
| Claude Makélélé        | 2    | 2   | 0     | 0       | 0.00    | 2.00           | 56.5       | 1.0           | 0.0         | 1.5               | 2.00      | 0.0         |
| Daniele De Rossi       | 30   | 20  | 1     | 2       | 0.15    | 0.80           | 73.4       | 0.9           | 0.0         | 1.3               | 1.31      | 1.0         |
| Gareth Barry           | 35   | 33  | 0     | 0       | 0.00    | 1.08           | 65.2       | 2.1           | 0.0         | 1.2               | 2.00      | 0.0         |
| Ivan Rakitić           | 217  | 151 | 29    | 27      | 0.37    | 1.19           | 82.0       | 1.2           | 0.0         | 1.2               | 1.46      | 2.0         |
| Jack Wilshere          | 4    | 1   | 0     | 0       | 0.00    | 0.00           | 74.5       | 1.0           | 0.0         | 0.0               | 1.94      | 0.0         |
| James Milner           | 33   | 27  | 5     | 11      | 0.59    | 2.34           | 62.7       | 1.2           | 0.0         | 1.0               | 2.16      | 0.0         |
| Juan Mata              | 46   | 37  | 6     | 7       | 0.35    | 1.61           | 59.0       | 0.5           | 0.0         | 0.6               | 0.85      | 1.0         |
| Mesut Özil             | 43   | 38  | 6     | 21      | 0.70    | 4.16           | 73.2       | 0.6           | 0.0         | 0.7               | 0.81      | 3.0         |
| Michael Carrick        | 33   | 21  | 0     | 0       | 0.00    | 0.54           | 80.9       | 1.3           | 0.0         | 2.1               | 0.88      | 0.0         |
| Michael Essien         | 3    | 1   | 0     | 0       | 0.00    | 0.00           | 47.0       | 2.0           | 0.0         | 0.0               | 1.00      | 0.0         |
| Patrick Vieira         | 29   | 26  | 3     | 4       | 0.27    | 1.33           | 75.4       | 2.4           | 0.0         | 0.9               | 4.10      | 2.1         |
| Sergio Busquets        | 420  | 342 | 8     | 31      | 0.11    | 0.69           | 84.2       | 1.9           | 0.0         | 1.3               | 1.72      | 18.0        |
| Toni Kroos             | 61   | 53  | 3     | 12      | 0.28    | 2.14           | 90.2       | 1.7           | 0.0         | 1.6               | 1.53      | 0.0         |
| Wesley Sneijder        | 3    | 2   | 0     | 2       | 0.83    | 3.75           | 52.9       | 1.2           | 0.0         | 0.0               | 1.67      | 0.0         |
| Xabi Alonso            | 12   | 12  | 1     | 0       | 0.09    | 0.51           | 55.1       | 2.1           | 0.0         | 1.6               | 4.28      | 2.0         |
| Xavi Hernández         | 266  | 215 | 36    | 68      | 0.48    | 2.70           | 108.5      | 0.9           | 0.0         | 0.7               | 0.59      | 12.0        |
| Yaya Touré             | 94   | 70  | 9     | 8       | 0.24    | 1.03           | 73.2       | 1.5           | 0.0         | 0.7               | 1.98      | 5.0         |
| Zinedine Zidane        | 1    | 1   | 0     | 0       | 0.00    | 1.00           | 59.0       | 2.0           | 0.0         | 0.0               | 9.00      | 0.0         |

| season | league           | apps | 90s | goals | assists | G+A /90 | key passes /90 | passes /90 | tackles /90 | interceptions /90 |
| ------ | ---------------- | ---- | --- | ----- | ------- | ------- | -------------- | ---------- | ----------- | ----------------- |
| 2011   | Champions League | 1    | 0   | 0     | 0       | 0.00    | 0.0            | 0.0        | 0.0         | 0.0               |
| 2012   | La Liga          | 2    | 1   | 0     | 0       | 0.00    | 0.0            | 47.0       | 0.0         | 0.0               |

| competition      | apps | goals | assists | G+A /90 | key passes /90 | passes /90 | duels won /90 | tackles /90 | interceptions /90 |
| ---------------- | ---- | ----- | ------- | ------- | -------------- | ---------- | ------------- | ----------- | ----------------- |
| Champions League | 1    | 0     | 0       | 0.00    | 0.0            | 0.0        | 0.0           | 0.0         | 0.0               |
| La Liga          | 2    | 0     | 0       | 0.00    | 0.0            | 47.0       | 2.0           | 0.0         | 0.0               |

| club        | apps | 90s | goals | assists | G+A /90 | key passes /90 | passes /90 |
| ----------- | ---- | --- | ----- | ------- | ------- | -------------- | ---------- |
| Real Madrid | 2    | 1   | 0     | 0       | 0.00    | 0.0            | 47.0       |
| Chelsea     | 1    | 0   | 0     | 0       | 0.00    | 0.0            | 0.0        |

| player                 | apps | goals /90 | assists /90 | G+A /90 | key passes /90 | passes /90 | duels won /90 | tackles /90 | interceptions /90 | fouls /90 | shots /90 | SoT /90 |
| ---------------------- | ---- | --------- | ----------- | ------- | -------------- | ---------- | ------------- | ----------- | ----------------- | --------- | --------- | ------- |
| Andrea Pirlo           | 3    | 0.00      | 0.33        | 0.33    | 2.00           | 83.7       | 0.7           | 0.0         | 0.3               | 0.67      | 1.67      | 0.33    |
| Andrés Iniesta         | 360  | 0.10      | 0.23        | 0.33    | 1.55           | 79.9       | 1.3           | 0.0         | 0.7               | 1.15      | 1.45      | 0.54    |
| Bastian Schweinsteiger | 21   | 0.06      | 0.00        | 0.06    | 1.13           | 86.8       | 1.6           | 0.0         | 0.8               | 1.83      | 1.13      | 0.32    |
| Cesc Fàbregas          | 121  | 0.28      | 0.38        | 0.66    | 2.13           | 93.3       | 1.5           | 0.0         | 0.8               | 1.55      | 1.81      | 0.82    |
| Clarence Seedorf       | 2    | 0.00      | 0.00        | 0.00    | 1.53           | 41.4       | 2.0           | 0.0         | 0.0               | 1.53      | 1.02      | 0.00    |
| Claude Makélélé        | 2    | 0.00      | 0.00        | 0.00    | 2.00           | 56.5       | 1.0           | 0.0         | 1.5               | 2.00      | 1.00      | 0.00    |
| Daniele De Rossi       | 30   | 0.05      | 0.10        | 0.15    | 0.80           | 73.4       | 0.9           | 0.0         | 1.3               | 1.31      | 0.55      | 0.10    |
| Gareth Barry           | 35   | 0.00      | 0.00        | 0.00    | 1.08           | 65.2       | 2.1           | 0.0         | 1.2               | 2.00      | 0.54      | 0.12    |
| Ivan Rakitić           | 217  | 0.19      | 0.18        | 0.37    | 1.19           | 82.0       | 1.2           | 0.0         | 1.2               | 1.46      | 1.51      | 0.53    |
| Jack Wilshere          | 4    | 0.00      | 0.00        | 0.00    | 0.00           | 74.5       | 1.0           | 0.0         | 0.0               | 1.94      | 0.97      | 0.00    |
| James Milner           | 33   | 0.18      | 0.40        | 0.59    | 2.34           | 62.7       | 1.2           | 0.0         | 1.0               | 2.16      | 1.50      | 0.44    |
| Juan Mata              | 46   | 0.16      | 0.19        | 0.35    | 1.61           | 59.0       | 0.5           | 0.0         | 0.6               | 0.85      | 1.80      | 0.65    |
| Mesut Özil             | 43   | 0.16      | 0.55        | 0.70    | 4.16           | 73.2       | 0.6           | 0.0         | 0.7               | 0.81      | 1.35      | 0.55    |
| Michael Carrick        | 33   | 0.00      | 0.00        | 0.00    | 0.54           | 80.9       | 1.3           | 0.0         | 2.1               | 0.88      | 0.34      | 0.05    |
| Michael Essien         | 3    | 0.00      | 0.00        | 0.00    | 0.00           | 47.0       | 2.0           | 0.0         | 0.0               | 1.00      | 0.00      | 0.00    |
| Patrick Vieira         | 29   | 0.12      | 0.16        | 0.27    | 1.33           | 75.4       | 2.4           | 0.0         | 0.9               | 4.10      | 0.78      | 0.20    |
| Sergio Busquets        | 420  | 0.02      | 0.09        | 0.11    | 0.69           | 84.2       | 1.9           | 0.0         | 1.3               | 1.72      | 0.27      | 0.08    |
| Toni Kroos             | 61   | 0.06      | 0.23        | 0.28    | 2.14           | 90.2       | 1.7           | 0.0         | 1.6               | 1.53      | 1.23      | 0.30    |
| Wesley Sneijder        | 3    | 0.00      | 0.83        | 0.83    | 3.75           | 52.9       | 1.2           | 0.0         | 0.0               | 1.67      | 4.17      | 2.08    |
| Xabi Alonso            | 12   | 0.09      | 0.00        | 0.09    | 0.51           | 55.1       | 2.1           | 0.0         | 1.6               | 4.28      | 0.77      | 0.17    |
| Xavi Hernández         | 266  | 0.17      | 0.32        | 0.48    | 2.70           | 108.5      | 0.9           | 0.0         | 0.7               | 0.59      | 1.47      | 0.54    |
| Yaya Touré             | 94   | 0.13      | 0.11        | 0.24    | 1.03           | 73.2       | 1.5           | 0.0         | 0.7               | 1.98      | 1.60      | 0.46    |
| Zinedine Zidane        | 1    | 0.00      | 0.00        | 0.00    | 1.00           | 59.0       | 2.0           | 0.0         | 0.0               | 9.00      | 0.00      | 0.00    |

| player                 | apps | G+A /90 | midfielder avg /90 | diff  |
| ---------------------- | ---- | ------- | ------------------ | ----- |
| Andrea Pirlo           | 3    | 0.33    | 0.45               | -0.12 |
| Andrés Iniesta         | 360  | 0.33    | 0.23               | +0.10 |
| Bastian Schweinsteiger | 21   | 0.06    | 0.26               | -0.19 |
| Cesc Fàbregas          | 121  | 0.66    | 0.26               | +0.41 |
| Clarence Seedorf       | 2    | 0.00    | 0.54               | -0.54 |
| Claude Makélélé        | 2    | 0.00    | 0.21               | -0.21 |
| Daniele De Rossi       | 30   | 0.15    | 0.20               | -0.05 |
| Gareth Barry           | 35   | 0.00    | 0.22               | -0.22 |
| Ivan Rakitić           | 217  | 0.37    | 0.19               | +0.18 |
| Jack Wilshere          | 4    | 0.00    | 0.22               | -0.22 |
| James Milner           | 33   | 0.59    | 0.20               | +0.38 |
| Juan Mata              | 46   | 0.35    | 0.24               | +0.12 |
| Mesut Özil             | 43   | 0.70    | 0.22               | +0.48 |
| Michael Carrick        | 33   | 0.00    | 0.25               | -0.25 |
| Michael Essien         | 3    | 0.00    | 0.33               | -0.33 |
| Patrick Vieira         | 29   | 0.27    | 0.21               | +0.06 |
| Sergio Busquets        | 420  | 0.11    | 0.21               | -0.10 |
| Toni Kroos             | 61   | 0.28    | 0.20               | +0.08 |
| Wesley Sneijder        | 3    | 0.83    | 0.34               | +0.50 |
| Xabi Alonso            | 12   | 0.09    | 0.29               | -0.20 |
| Xavi Hernández         | 266  | 0.48    | 0.24               | +0.25 |
| Yaya Touré             | 94   | 0.24    | 0.25               | -0.01 |
| Zinedine Zidane        | 1    | 0.00    | 0.18               | -0.18 |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KTWljaGFlbCBFc3NpZW46IGdvYWxzIGFuZCBhc3Npc3RzIGJ5IHNlYXNvbgo8L3RleHQ+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI5NiIgeTE9IjMxOSIgeDI9Ijk2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE1OCIgeTE9IjMxOSIgeDI9IjE1OCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMjEiIHkxPSIzMTkiIHgyPSIyMjEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjgzIiB5MT0iMzE5IiB4Mj0iMjgzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM0NSIgeTE9IjMxOSIgeDI9IjM0NSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MDgiIHkxPSIzMTkiIHgyPSI0MDgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDcwIiB5MT0iMzE5IiB4Mj0iNDcwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzMyIgeTE9IjMxOSIgeDI9IjUzMyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1OTUiIHkxPSIzMTkiIHgyPSI1OTUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjU3IiB5MT0iMzE5IiB4Mj0iNjU3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjE4NyIgeDI9IjY4OSIgeTI9IjE4NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSI1NCIgeDI9IjY4OSIgeTI9IjU0Ii8+Cjx0ZXh0IHg9IjMwIiB5PSIxODciIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHRyYW5zZm9ybT0icm90YXRlKDI3MCwgMzAsIDE4NykiPgpnb2FscyAvIGFzc2lzdHMKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjIxIiB5MT0iMzE5IiB4Mj0iMjIxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzMyIgeTE9IjMxOSIgeDI9IjUzMyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjMxOSIgeDI9IjY4OSIgeTI9IjMxOSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxODciIHgyPSI2ODkiIHkyPSIxODciLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iNTQiIHgyPSI2ODkiIHkyPSI1NCIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsNTQgNjQsMzE5ICIvPgo8dGV4dCB4PSI1NSIgeT0iMzE5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU5LDMxOSA2NCwzMTkgIi8+Cjx0ZXh0IHg9IjU1IiB5PSIxODciIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTksMTg3IDY0LDE4NyAiLz4KPHRleHQgeD0iNTUiIHk9IjU0IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU5LDU0IDY0LDU0ICIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjUsMzIwIDY4OSwzMjAgIi8+Cjx0ZXh0IHg9IjIyMSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAxMQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIyMjEsMzIwIDIyMSwzMjUgIi8+Cjx0ZXh0IHg9IjUzMyIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAxMgo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1MzMsMzIwIDUzMywzMjUgIi8+CjxyZWN0IHg9IjE1OCIgeT0iMzE5IiB3aWR0aD0iMTI1IiBoZWlnaHQ9IjAiIG9wYWNpdHk9IjEiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI0ZGMDAwMCIvPgo8cmVjdCB4PSI0NzAiIHk9IjMxOSIgd2lkdGg9IjEyNSIgaGVpZ2h0PSIwIiBvcGFjaXR5PSIxIiBmaWxsPSJub25lIiBzdHJva2U9IiNGRjAwMDAiLz4KPHJlY3QgeD0iMjM2IiB5PSIzMTkiIHdpZHRoPSIxMjUiIGhlaWdodD0iMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPHJlY3QgeD0iNTQ4IiB5PSIzMTkiIHdpZHRoPSIxMjUiIGhlaWdodD0iMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPC9zdmc+)

### Benchmark comparison

```rust

// ---- goals + assists per 90: player vs same league-season average ----
use plotters::prelude::*;

let n = bench_rows_data.len();
let ymax = bench_rows_data
    .iter()
    .flat_map(|(_, o, a)| [*o, *a])
    .fold(0.0_f64, f64::max)
    * 1.15
    + 1e-9;
let labels: Vec<String> = bench_rows_data
    .iter()
    .map(|(n_, _, _)| n_.clone())
    .collect();

let figure = plotters::evcxr::evcxr_figure((720, 380), |root| {
    root.fill(&WHITE)?;
    let mut chart = ChartBuilder::on(&root)
        .caption("Goals + assists per 90: player vs same league-season midfielder average", ("sans-serif", 16))
        .margin(30)
        .x_label_area_size(30)
        .y_label_area_size(40)
        .build_cartesian_2d(-0.5..(n as f64 - 0.5), 0.0..ymax)?;
    chart.configure_mesh()
        .y_desc("G+A per 90")
        .x_labels(n)
        .x_label_formatter(&|x: &f64| {
            labels.get(*x as usize).cloned().unwrap_or_default()
        })
        .draw()?;
    chart.draw_series(bench_rows_data.iter().enumerate().flat_map(|(i, (_, own, avg))| {
        let x = i as f64;
        [
            Rectangle::new([(x - 0.30, 0.0), (x - 0.02, *own)], BLUE.filled()),
            Rectangle::new([(x + 0.02, 0.0), (x + 0.30, *avg)], BLACK.filled()),
        ]
    }))?;
    Ok(())
});
figure.evcxr_display();
```

```text
Daniele De Rossi -> player_id 14406
Patrick Vieira -> player_id 17608
Andrea Pirlo -> player_id 16500
Clarence Seedorf -> player_id 16548
Wesley Sneijder -> player_id 13858
Toni Kroos -> player_id 11852
Mesut Özil -> player_id 12762
Ivan Rakitić -> player_id 11833
James Philip Milner -> player_id 16401
Michael Carrick -> player_id 16444
Gareth Barry -> player_id 17359
Gnégnéri Yaya Touré -> player_id 12438
Zinédine Zidane -> player_id 13557
Bastian Schweinsteiger -> player_id 16420
Xavier Hernández Creus -> player_id 12418
Andrés Iniesta Luján -> player_id 11806
Xabier Alonso Olano -> player_id 12586
Sergio Busquets i Burgos -> player_id 11809
Francesc Fàbregas i Soler -> player_id 12861
Juan Manuel Mata García -> player_id 12637
Jack Wilshere -> player_id 17333
Michael Essien -> player_id 12999
Claude Makélélé -> player_id 17770
player-match rows for the three players: 1839
appearance rows: 1839
midfielder pool: 3443 players
league-season pools: 80
```

| player                 | apps | 90s | goals | assists | G+A /90 | key passes /90 | passes /90 | duels won /90 | tackles /90 | interceptions /90 | fouls /90 | cards (Y.R) |
| ---------------------- | ---- | --- | ----- | ------- | ------- | -------------- | ---------- | ------------- | ----------- | ----------------- | --------- | ----------- |
| Andrea Pirlo           | 3    | 3   | 0     | 1       | 0.33    | 2.00           | 83.7       | 0.7           | 0.0         | 0.3               | 0.67      | 0.0         |
| Andrés Iniesta         | 360  | 255 | 25    | 59      | 0.33    | 1.55           | 79.9       | 1.3           | 0.0         | 0.7               | 1.15      | 2.0         |
| Bastian Schweinsteiger | 21   | 16  | 1     | 0       | 0.06    | 1.13           | 86.8       | 1.6           | 0.0         | 0.8               | 1.83      | 0.0         |
| Cesc Fàbregas          | 121  | 89  | 25    | 34      | 0.66    | 2.13           | 93.3       | 1.5           | 0.0         | 0.8               | 1.55      | 10.0        |
| Clarence Seedorf       | 2    | 2   | 0     | 0       | 0.00    | 1.53           | 41.4       | 2.0           | 0.0         | 0.0               | 1.53      | 0.0         |
| Claude Makélélé        | 2    | 2   | 0     | 0       | 0.00    | 2.00           | 56.5       | 1.0           | 0.0         | 1.5               | 2.00      | 0.0         |
| Daniele De Rossi       | 30   | 20  | 1     | 2       | 0.15    | 0.80           | 73.4       | 0.9           | 0.0         | 1.3               | 1.31      | 1.0         |
| Gareth Barry           | 35   | 33  | 0     | 0       | 0.00    | 1.08           | 65.2       | 2.1           | 0.0         | 1.2               | 2.00      | 0.0         |
| Ivan Rakitić           | 217  | 151 | 29    | 27      | 0.37    | 1.19           | 82.0       | 1.2           | 0.0         | 1.2               | 1.46      | 2.0         |
| Jack Wilshere          | 4    | 1   | 0     | 0       | 0.00    | 0.00           | 74.5       | 1.0           | 0.0         | 0.0               | 1.94      | 0.0         |
| James Milner           | 33   | 27  | 5     | 11      | 0.59    | 2.34           | 62.7       | 1.2           | 0.0         | 1.0               | 2.16      | 0.0         |
| Juan Mata              | 46   | 37  | 6     | 7       | 0.35    | 1.61           | 59.0       | 0.5           | 0.0         | 0.6               | 0.85      | 1.0         |
| Mesut Özil             | 43   | 38  | 6     | 21      | 0.70    | 4.16           | 73.2       | 0.6           | 0.0         | 0.7               | 0.81      | 3.0         |
| Michael Carrick        | 33   | 21  | 0     | 0       | 0.00    | 0.54           | 80.9       | 1.3           | 0.0         | 2.1               | 0.88      | 0.0         |
| Michael Essien         | 3    | 1   | 0     | 0       | 0.00    | 0.00           | 47.0       | 2.0           | 0.0         | 0.0               | 1.00      | 0.0         |
| Patrick Vieira         | 29   | 26  | 3     | 4       | 0.27    | 1.33           | 75.4       | 2.4           | 0.0         | 0.9               | 4.10      | 2.1         |
| Sergio Busquets        | 420  | 342 | 8     | 31      | 0.11    | 0.69           | 84.2       | 1.9           | 0.0         | 1.3               | 1.72      | 18.0        |
| Toni Kroos             | 61   | 53  | 3     | 12      | 0.28    | 2.14           | 90.2       | 1.7           | 0.0         | 1.6               | 1.53      | 0.0         |
| Wesley Sneijder        | 3    | 2   | 0     | 2       | 0.83    | 3.75           | 52.9       | 1.2           | 0.0         | 0.0               | 1.67      | 0.0         |
| Xabi Alonso            | 12   | 12  | 1     | 0       | 0.09    | 0.51           | 55.1       | 2.1           | 0.0         | 1.6               | 4.28      | 2.0         |
| Xavi Hernández         | 266  | 215 | 36    | 68      | 0.48    | 2.70           | 108.5      | 0.9           | 0.0         | 0.7               | 0.59      | 12.0        |
| Yaya Touré             | 94   | 70  | 9     | 8       | 0.24    | 1.03           | 73.2       | 1.5           | 0.0         | 0.7               | 1.98      | 5.0         |
| Zinedine Zidane        | 1    | 1   | 0     | 0       | 0.00    | 1.00           | 59.0       | 2.0           | 0.0         | 0.0               | 9.00      | 0.0         |

| season | league           | apps | 90s | goals | assists | G+A /90 | key passes /90 | passes /90 | tackles /90 | interceptions /90 |
| ------ | ---------------- | ---- | --- | ----- | ------- | ------- | -------------- | ---------- | ----------- | ----------------- |
| 2011   | Champions League | 1    | 0   | 0     | 0       | 0.00    | 0.0            | 0.0        | 0.0         | 0.0               |
| 2012   | La Liga          | 2    | 1   | 0     | 0       | 0.00    | 0.0            | 47.0       | 0.0         | 0.0               |

| competition      | apps | goals | assists | G+A /90 | key passes /90 | passes /90 | duels won /90 | tackles /90 | interceptions /90 |
| ---------------- | ---- | ----- | ------- | ------- | -------------- | ---------- | ------------- | ----------- | ----------------- |
| Champions League | 1    | 0     | 0       | 0.00    | 0.0            | 0.0        | 0.0           | 0.0         | 0.0               |
| La Liga          | 2    | 0     | 0       | 0.00    | 0.0            | 47.0       | 2.0           | 0.0         | 0.0               |

| club        | apps | 90s | goals | assists | G+A /90 | key passes /90 | passes /90 |
| ----------- | ---- | --- | ----- | ------- | ------- | -------------- | ---------- |
| Real Madrid | 2    | 1   | 0     | 0       | 0.00    | 0.0            | 47.0       |
| Chelsea     | 1    | 0   | 0     | 0       | 0.00    | 0.0            | 0.0        |

| player                 | apps | goals /90 | assists /90 | G+A /90 | key passes /90 | passes /90 | duels won /90 | tackles /90 | interceptions /90 | fouls /90 | shots /90 | SoT /90 |
| ---------------------- | ---- | --------- | ----------- | ------- | -------------- | ---------- | ------------- | ----------- | ----------------- | --------- | --------- | ------- |
| Andrea Pirlo           | 3    | 0.00      | 0.33        | 0.33    | 2.00           | 83.7       | 0.7           | 0.0         | 0.3               | 0.67      | 1.67      | 0.33    |
| Andrés Iniesta         | 360  | 0.10      | 0.23        | 0.33    | 1.55           | 79.9       | 1.3           | 0.0         | 0.7               | 1.15      | 1.45      | 0.54    |
| Bastian Schweinsteiger | 21   | 0.06      | 0.00        | 0.06    | 1.13           | 86.8       | 1.6           | 0.0         | 0.8               | 1.83      | 1.13      | 0.32    |
| Cesc Fàbregas          | 121  | 0.28      | 0.38        | 0.66    | 2.13           | 93.3       | 1.5           | 0.0         | 0.8               | 1.55      | 1.81      | 0.82    |
| Clarence Seedorf       | 2    | 0.00      | 0.00        | 0.00    | 1.53           | 41.4       | 2.0           | 0.0         | 0.0               | 1.53      | 1.02      | 0.00    |
| Claude Makélélé        | 2    | 0.00      | 0.00        | 0.00    | 2.00           | 56.5       | 1.0           | 0.0         | 1.5               | 2.00      | 1.00      | 0.00    |
| Daniele De Rossi       | 30   | 0.05      | 0.10        | 0.15    | 0.80           | 73.4       | 0.9           | 0.0         | 1.3               | 1.31      | 0.55      | 0.10    |
| Gareth Barry           | 35   | 0.00      | 0.00        | 0.00    | 1.08           | 65.2       | 2.1           | 0.0         | 1.2               | 2.00      | 0.54      | 0.12    |
| Ivan Rakitić           | 217  | 0.19      | 0.18        | 0.37    | 1.19           | 82.0       | 1.2           | 0.0         | 1.2               | 1.46      | 1.51      | 0.53    |
| Jack Wilshere          | 4    | 0.00      | 0.00        | 0.00    | 0.00           | 74.5       | 1.0           | 0.0         | 0.0               | 1.94      | 0.97      | 0.00    |
| James Milner           | 33   | 0.18      | 0.40        | 0.59    | 2.34           | 62.7       | 1.2           | 0.0         | 1.0               | 2.16      | 1.50      | 0.44    |
| Juan Mata              | 46   | 0.16      | 0.19        | 0.35    | 1.61           | 59.0       | 0.5           | 0.0         | 0.6               | 0.85      | 1.80      | 0.65    |
| Mesut Özil             | 43   | 0.16      | 0.55        | 0.70    | 4.16           | 73.2       | 0.6           | 0.0         | 0.7               | 0.81      | 1.35      | 0.55    |
| Michael Carrick        | 33   | 0.00      | 0.00        | 0.00    | 0.54           | 80.9       | 1.3           | 0.0         | 2.1               | 0.88      | 0.34      | 0.05    |
| Michael Essien         | 3    | 0.00      | 0.00        | 0.00    | 0.00           | 47.0       | 2.0           | 0.0         | 0.0               | 1.00      | 0.00      | 0.00    |
| Patrick Vieira         | 29   | 0.12      | 0.16        | 0.27    | 1.33           | 75.4       | 2.4           | 0.0         | 0.9               | 4.10      | 0.78      | 0.20    |
| Sergio Busquets        | 420  | 0.02      | 0.09        | 0.11    | 0.69           | 84.2       | 1.9           | 0.0         | 1.3               | 1.72      | 0.27      | 0.08    |
| Toni Kroos             | 61   | 0.06      | 0.23        | 0.28    | 2.14           | 90.2       | 1.7           | 0.0         | 1.6               | 1.53      | 1.23      | 0.30    |
| Wesley Sneijder        | 3    | 0.00      | 0.83        | 0.83    | 3.75           | 52.9       | 1.2           | 0.0         | 0.0               | 1.67      | 4.17      | 2.08    |
| Xabi Alonso            | 12   | 0.09      | 0.00        | 0.09    | 0.51           | 55.1       | 2.1           | 0.0         | 1.6               | 4.28      | 0.77      | 0.17    |
| Xavi Hernández         | 266  | 0.17      | 0.32        | 0.48    | 2.70           | 108.5      | 0.9           | 0.0         | 0.7               | 0.59      | 1.47      | 0.54    |
| Yaya Touré             | 94   | 0.13      | 0.11        | 0.24    | 1.03           | 73.2       | 1.5           | 0.0         | 0.7               | 1.98      | 1.60      | 0.46    |
| Zinedine Zidane        | 1    | 0.00      | 0.00        | 0.00    | 1.00           | 59.0       | 2.0           | 0.0         | 0.0               | 9.00      | 0.00      | 0.00    |

| player                 | apps | G+A /90 | midfielder avg /90 | diff  |
| ---------------------- | ---- | ------- | ------------------ | ----- |
| Andrea Pirlo           | 3    | 0.33    | 0.45               | -0.12 |
| Andrés Iniesta         | 360  | 0.33    | 0.23               | +0.10 |
| Bastian Schweinsteiger | 21   | 0.06    | 0.26               | -0.19 |
| Cesc Fàbregas          | 121  | 0.66    | 0.26               | +0.41 |
| Clarence Seedorf       | 2    | 0.00    | 0.54               | -0.54 |
| Claude Makélélé        | 2    | 0.00    | 0.21               | -0.21 |
| Daniele De Rossi       | 30   | 0.15    | 0.20               | -0.05 |
| Gareth Barry           | 35   | 0.00    | 0.22               | -0.22 |
| Ivan Rakitić           | 217  | 0.37    | 0.19               | +0.18 |
| Jack Wilshere          | 4    | 0.00    | 0.22               | -0.22 |
| James Milner           | 33   | 0.59    | 0.20               | +0.38 |
| Juan Mata              | 46   | 0.35    | 0.24               | +0.12 |
| Mesut Özil             | 43   | 0.70    | 0.22               | +0.48 |
| Michael Carrick        | 33   | 0.00    | 0.25               | -0.25 |
| Michael Essien         | 3    | 0.00    | 0.33               | -0.33 |
| Patrick Vieira         | 29   | 0.27    | 0.21               | +0.06 |
| Sergio Busquets        | 420  | 0.11    | 0.21               | -0.10 |
| Toni Kroos             | 61   | 0.28    | 0.20               | +0.08 |
| Wesley Sneijder        | 3    | 0.83    | 0.34               | +0.50 |
| Xabi Alonso            | 12   | 0.09    | 0.29               | -0.20 |
| Xavi Hernández         | 266  | 0.48    | 0.24               | +0.25 |
| Yaya Touré             | 94   | 0.24    | 0.25               | -0.01 |
| Zinedine Zidane        | 1    | 0.00    | 0.18               | -0.18 |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KTWljaGFlbCBFc3NpZW46IGdvYWxzIGFuZCBhc3Npc3RzIGJ5IHNlYXNvbgo8L3RleHQ+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI5NiIgeTE9IjMxOSIgeDI9Ijk2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE1OCIgeTE9IjMxOSIgeDI9IjE1OCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMjEiIHkxPSIzMTkiIHgyPSIyMjEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjgzIiB5MT0iMzE5IiB4Mj0iMjgzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM0NSIgeTE9IjMxOSIgeDI9IjM0NSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MDgiIHkxPSIzMTkiIHgyPSI0MDgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDcwIiB5MT0iMzE5IiB4Mj0iNDcwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzMyIgeTE9IjMxOSIgeDI9IjUzMyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1OTUiIHkxPSIzMTkiIHgyPSI1OTUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjU3IiB5MT0iMzE5IiB4Mj0iNjU3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjE4NyIgeDI9IjY4OSIgeTI9IjE4NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSI1NCIgeDI9IjY4OSIgeTI9IjU0Ii8+Cjx0ZXh0IHg9IjMwIiB5PSIxODciIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHRyYW5zZm9ybT0icm90YXRlKDI3MCwgMzAsIDE4NykiPgpnb2FscyAvIGFzc2lzdHMKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjIxIiB5MT0iMzE5IiB4Mj0iMjIxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzMyIgeTE9IjMxOSIgeDI9IjUzMyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjMxOSIgeDI9IjY4OSIgeTI9IjMxOSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxODciIHgyPSI2ODkiIHkyPSIxODciLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iNTQiIHgyPSI2ODkiIHkyPSI1NCIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsNTQgNjQsMzE5ICIvPgo8dGV4dCB4PSI1NSIgeT0iMzE5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU5LDMxOSA2NCwzMTkgIi8+Cjx0ZXh0IHg9IjU1IiB5PSIxODciIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTksMTg3IDY0LDE4NyAiLz4KPHRleHQgeD0iNTUiIHk9IjU0IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU5LDU0IDY0LDU0ICIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjUsMzIwIDY4OSwzMjAgIi8+Cjx0ZXh0IHg9IjIyMSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAxMQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIyMjEsMzIwIDIyMSwzMjUgIi8+Cjx0ZXh0IHg9IjUzMyIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAxMgo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1MzMsMzIwIDUzMywzMjUgIi8+CjxyZWN0IHg9IjE1OCIgeT0iMzE5IiB3aWR0aD0iMTI1IiBoZWlnaHQ9IjAiIG9wYWNpdHk9IjEiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI0ZGMDAwMCIvPgo8cmVjdCB4PSI0NzAiIHk9IjMxOSIgd2lkdGg9IjEyNSIgaGVpZ2h0PSIwIiBvcGFjaXR5PSIxIiBmaWxsPSJub25lIiBzdHJva2U9IiNGRjAwMDAiLz4KPHJlY3QgeD0iMjM2IiB5PSIzMTkiIHdpZHRoPSIxMjUiIGhlaWdodD0iMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPHJlY3QgeD0iNTQ4IiB5PSIzMTkiIHdpZHRoPSIxMjUiIGhlaWdodD0iMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPC9zdmc+)

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTIuOTAzMjI1ODA2NDUxNjE0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KR29hbHMgKyBhc3Npc3RzIHBlciA5MDogcGxheWVyIHZzIHNhbWUgbGVhZ3VlLXNlYXNvbiBtaWRmaWVsZGVyIGF2ZXJhZ2UKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzIiIHkxPSIzMTkiIHgyPSI3MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3OCIgeTE9IjMxOSIgeDI9Ijc4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjgzIiB5MT0iMzE5IiB4Mj0iODMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iODgiIHkxPSIzMTkiIHgyPSI4OCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI5NCIgeTE9IjMxOSIgeDI9Ijk0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijk5IiB5MT0iMzE5IiB4Mj0iOTkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTA0IiB5MT0iMzE5IiB4Mj0iMTA0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjExMCIgeTE9IjMxOSIgeDI9IjExMCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMTUiIHkxPSIzMTkiIHgyPSIxMTUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTIxIiB5MT0iMzE5IiB4Mj0iMTIxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEyNiIgeTE9IjMxOSIgeDI9IjEyNiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMzEiIHkxPSIzMTkiIHgyPSIxMzEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTM3IiB5MT0iMzE5IiB4Mj0iMTM3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE0MiIgeTE9IjMxOSIgeDI9IjE0MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNDgiIHkxPSIzMTkiIHgyPSIxNDgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTUzIiB5MT0iMzE5IiB4Mj0iMTUzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE1OCIgeTE9IjMxOSIgeDI9IjE1OCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNjQiIHkxPSIzMTkiIHgyPSIxNjQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTY5IiB5MT0iMzE5IiB4Mj0iMTY5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE3NCIgeTE9IjMxOSIgeDI9IjE3NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxODAiIHkxPSIzMTkiIHgyPSIxODAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTg1IiB5MT0iMzE5IiB4Mj0iMTg1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE5MSIgeTE9IjMxOSIgeDI9IjE5MSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxOTYiIHkxPSIzMTkiIHgyPSIxOTYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjAxIiB5MT0iMzE5IiB4Mj0iMjAxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIwNyIgeTE9IjMxOSIgeDI9IjIwNyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMTIiIHkxPSIzMTkiIHgyPSIyMTIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjE4IiB5MT0iMzE5IiB4Mj0iMjE4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIyMyIgeTE9IjMxOSIgeDI9IjIyMyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMjgiIHkxPSIzMTkiIHgyPSIyMjgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjM0IiB5MT0iMzE5IiB4Mj0iMjM0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIzOSIgeTE9IjMxOSIgeDI9IjIzOSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNDQiIHkxPSIzMTkiIHgyPSIyNDQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjUwIiB5MT0iMzE5IiB4Mj0iMjUwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI1NSIgeTE9IjMxOSIgeDI9IjI1NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNjEiIHkxPSIzMTkiIHgyPSIyNjEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjY2IiB5MT0iMzE5IiB4Mj0iMjY2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI3MSIgeTE9IjMxOSIgeDI9IjI3MSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNzciIHkxPSIzMTkiIHgyPSIyNzciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjgyIiB5MT0iMzE5IiB4Mj0iMjgyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI4NyIgeTE9IjMxOSIgeDI9IjI4NyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyOTMiIHkxPSIzMTkiIHgyPSIyOTMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjk4IiB5MT0iMzE5IiB4Mj0iMjk4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMwNCIgeTE9IjMxOSIgeDI9IjMwNCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMDkiIHkxPSIzMTkiIHgyPSIzMDkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzE0IiB5MT0iMzE5IiB4Mj0iMzE0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMyMCIgeTE9IjMxOSIgeDI9IjMyMCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMjUiIHkxPSIzMTkiIHgyPSIzMjUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzMxIiB5MT0iMzE5IiB4Mj0iMzMxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMzNiIgeTE9IjMxOSIgeDI9IjMzNiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNDEiIHkxPSIzMTkiIHgyPSIzNDEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzQ3IiB5MT0iMzE5IiB4Mj0iMzQ3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM1MiIgeTE9IjMxOSIgeDI9IjM1MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNTciIHkxPSIzMTkiIHgyPSIzNTciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzYzIiB5MT0iMzE5IiB4Mj0iMzYzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM2OCIgeTE9IjMxOSIgeDI9IjM2OCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNzQiIHkxPSIzMTkiIHgyPSIzNzQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzc5IiB5MT0iMzE5IiB4Mj0iMzc5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM4NCIgeTE9IjMxOSIgeDI9IjM4NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzOTAiIHkxPSIzMTkiIHgyPSIzOTAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzk1IiB5MT0iMzE5IiB4Mj0iMzk1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQwMSIgeTE9IjMxOSIgeDI9IjQwMSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MDYiIHkxPSIzMTkiIHgyPSI0MDYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDExIiB5MT0iMzE5IiB4Mj0iNDExIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQxNyIgeTE9IjMxOSIgeDI9IjQxNyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MjIiIHkxPSIzMTkiIHgyPSI0MjIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDI3IiB5MT0iMzE5IiB4Mj0iNDI3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQzMyIgeTE9IjMxOSIgeDI9IjQzMyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MzgiIHkxPSIzMTkiIHgyPSI0MzgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDQ0IiB5MT0iMzE5IiB4Mj0iNDQ0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ0OSIgeTE9IjMxOSIgeDI9IjQ0OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NTQiIHkxPSIzMTkiIHgyPSI0NTQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDYwIiB5MT0iMzE5IiB4Mj0iNDYwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ2NSIgeTE9IjMxOSIgeDI9IjQ2NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NzEiIHkxPSIzMTkiIHgyPSI0NzEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDc2IiB5MT0iMzE5IiB4Mj0iNDc2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ4MSIgeTE9IjMxOSIgeDI9IjQ4MSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0ODciIHkxPSIzMTkiIHgyPSI0ODciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDkyIiB5MT0iMzE5IiB4Mj0iNDkyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ5NyIgeTE9IjMxOSIgeDI9IjQ5NyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MDMiIHkxPSIzMTkiIHgyPSI1MDMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTA4IiB5MT0iMzE5IiB4Mj0iNTA4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUxNCIgeTE9IjMxOSIgeDI9IjUxNCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MTkiIHkxPSIzMTkiIHgyPSI1MTkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTI0IiB5MT0iMzE5IiB4Mj0iNTI0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzMCIgeTE9IjMxOSIgeDI9IjUzMCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MzUiIHkxPSIzMTkiIHgyPSI1MzUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTQwIiB5MT0iMzE5IiB4Mj0iNTQwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU0NiIgeTE9IjMxOSIgeDI9IjU0NiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NTEiIHkxPSIzMTkiIHgyPSI1NTEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTU3IiB5MT0iMzE5IiB4Mj0iNTU3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU2MiIgeTE9IjMxOSIgeDI9IjU2MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NjciIHkxPSIzMTkiIHgyPSI1NjciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTczIiB5MT0iMzE5IiB4Mj0iNTczIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU3OCIgeTE9IjMxOSIgeDI9IjU3OCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1ODQiIHkxPSIzMTkiIHgyPSI1ODQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTg5IiB5MT0iMzE5IiB4Mj0iNTg5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU5NCIgeTE9IjMxOSIgeDI9IjU5NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MDAiIHkxPSIzMTkiIHgyPSI2MDAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjA1IiB5MT0iMzE5IiB4Mj0iNjA1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYxMCIgeTE9IjMxOSIgeDI9IjYxMCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MTYiIHkxPSIzMTkiIHgyPSI2MTYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjIxIiB5MT0iMzE5IiB4Mj0iNjIxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYyNyIgeTE9IjMxOSIgeDI9IjYyNyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MzIiIHkxPSIzMTkiIHgyPSI2MzIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjM3IiB5MT0iMzE5IiB4Mj0iNjM3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY0MyIgeTE9IjMxOSIgeDI9IjY0MyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NDgiIHkxPSIzMTkiIHgyPSI2NDgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjU0IiB5MT0iMzE5IiB4Mj0iNjU0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1OSIgeTE9IjMxOSIgeDI9IjY1OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NjQiIHkxPSIzMTkiIHgyPSI2NjQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjcwIiB5MT0iMzE5IiB4Mj0iNjcwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY3NSIgeTE9IjMxOSIgeDI9IjY3NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2ODAiIHkxPSIzMTkiIHgyPSI2ODAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjg2IiB5MT0iMzE5IiB4Mj0iNjg2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxNyIgeDI9IjY4OSIgeTI9IjMxNyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTQiIHgyPSI2ODkiIHkyPSIzMTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzExIiB4Mj0iNjg5IiB5Mj0iMzExIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwOCIgeDI9IjY4OSIgeTI9IjMwOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMDYiIHgyPSI2ODkiIHkyPSIzMDYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzAzIiB4Mj0iNjg5IiB5Mj0iMzAzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwMCIgeDI9IjY4OSIgeTI9IjMwMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTciIHgyPSI2ODkiIHkyPSIyOTciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjk0IiB4Mj0iNjg5IiB5Mj0iMjk0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI5MiIgeDI9IjY4OSIgeTI9IjI5MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODkiIHgyPSI2ODkiIHkyPSIyODkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjg2IiB4Mj0iNjg5IiB5Mj0iMjg2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI4MyIgeDI9IjY4OSIgeTI9IjI4MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODAiIHgyPSI2ODkiIHkyPSIyODAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjc4IiB4Mj0iNjg5IiB5Mj0iMjc4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3NSIgeDI9IjY4OSIgeTI9IjI3NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzIiIHgyPSI2ODkiIHkyPSIyNzIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjY5IiB4Mj0iNjg5IiB5Mj0iMjY5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2NyIgeDI9IjY4OSIgeTI9IjI2NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjQiIHgyPSI2ODkiIHkyPSIyNjQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjYxIiB4Mj0iNjg5IiB5Mj0iMjYxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI1OCIgeDI9IjY4OSIgeTI9IjI1OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNTUiIHgyPSI2ODkiIHkyPSIyNTUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjUzIiB4Mj0iNjg5IiB5Mj0iMjUzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI1MCIgeDI9IjY4OSIgeTI9IjI1MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNDciIHgyPSI2ODkiIHkyPSIyNDciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQ0IiB4Mj0iNjg5IiB5Mj0iMjQ0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0MSIgeDI9IjY4OSIgeTI9IjI0MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzkiIHgyPSI2ODkiIHkyPSIyMzkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjM2IiB4Mj0iNjg5IiB5Mj0iMjM2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzMyIgeDI9IjY4OSIgeTI9IjIzMyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzAiIHgyPSI2ODkiIHkyPSIyMzAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjI4IiB4Mj0iNjg5IiB5Mj0iMjI4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIyNSIgeDI9IjY4OSIgeTI9IjIyNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjIiIHgyPSI2ODkiIHkyPSIyMjIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjE5IiB4Mj0iNjg5IiB5Mj0iMjE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxNiIgeDI9IjY4OSIgeTI9IjIxNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTQiIHgyPSI2ODkiIHkyPSIyMTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjExIiB4Mj0iNjg5IiB5Mj0iMjExIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwOCIgeDI9IjY4OSIgeTI9IjIwOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDUiIHgyPSI2ODkiIHkyPSIyMDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjAyIiB4Mj0iNjg5IiB5Mj0iMjAyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwMCIgeDI9IjY4OSIgeTI9IjIwMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxOTciIHgyPSI2ODkiIHkyPSIxOTciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTk0IiB4Mj0iNjg5IiB5Mj0iMTk0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE5MSIgeDI9IjY4OSIgeTI9IjE5MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxODkiIHgyPSI2ODkiIHkyPSIxODkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTg2IiB4Mj0iNjg5IiB5Mj0iMTg2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4MyIgeDI9IjY4OSIgeTI9IjE4MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxODAiIHgyPSI2ODkiIHkyPSIxODAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTc3IiB4Mj0iNjg5IiB5Mj0iMTc3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE3NSIgeDI9IjY4OSIgeTI9IjE3NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzIiIHgyPSI2ODkiIHkyPSIxNzIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTY5IiB4Mj0iNjg5IiB5Mj0iMTY5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE2NiIgeDI9IjY4OSIgeTI9IjE2NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjMiIHgyPSI2ODkiIHkyPSIxNjMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTYxIiB4Mj0iNjg5IiB5Mj0iMTYxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1OCIgeDI9IjY4OSIgeTI9IjE1OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTUiIHgyPSI2ODkiIHkyPSIxNTUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTUyIiB4Mj0iNjg5IiB5Mj0iMTUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1MCIgeDI9IjY4OSIgeTI9IjE1MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDciIHgyPSI2ODkiIHkyPSIxNDciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQ0IiB4Mj0iNjg5IiB5Mj0iMTQ0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0MSIgeDI9IjY4OSIgeTI9IjE0MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzgiIHgyPSI2ODkiIHkyPSIxMzgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTM2IiB4Mj0iNjg5IiB5Mj0iMTM2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzMyIgeDI9IjY4OSIgeTI9IjEzMyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzAiIHgyPSI2ODkiIHkyPSIxMzAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTI3IiB4Mj0iNjg5IiB5Mj0iMTI3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyNCIgeDI9IjY4OSIgeTI9IjEyNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMjIiIHgyPSI2ODkiIHkyPSIxMjIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTE5IiB4Mj0iNjg5IiB5Mj0iMTE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjExNiIgeDI9IjY4OSIgeTI9IjExNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMTMiIHgyPSI2ODkiIHkyPSIxMTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTExIiB4Mj0iNjg5IiB5Mj0iMTExIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEwOCIgeDI9IjY4OSIgeTI9IjEwOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDUiIHgyPSI2ODkiIHkyPSIxMDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTAyIiB4Mj0iNjg5IiB5Mj0iMTAyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijk5IiB4Mj0iNjg5IiB5Mj0iOTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTciIHgyPSI2ODkiIHkyPSI5NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI5NCIgeDI9IjY4OSIgeTI9Ijk0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjkxIiB4Mj0iNjg5IiB5Mj0iOTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODgiIHgyPSI2ODkiIHkyPSI4OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4NSIgeDI9IjY4OSIgeTI9Ijg1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjgzIiB4Mj0iNjg5IiB5Mj0iODMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODAiIHgyPSI2ODkiIHkyPSI4MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI3NyIgeDI9IjY4OSIgeTI9Ijc3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijc0IiB4Mj0iNjg5IiB5Mj0iNzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzIiIHgyPSI2ODkiIHkyPSI3MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2OSIgeDI9IjY4OSIgeTI9IjY5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjY2IiB4Mj0iNjg5IiB5Mj0iNjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjMiIHgyPSI2ODkiIHkyPSI2MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2MCIgeDI9IjY4OSIgeTI9IjYwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjU4IiB4Mj0iNjg5IiB5Mj0iNTgiLz4KPHRleHQgeD0iMzAiIHk9IjE4NiIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgdHJhbnNmb3JtPSJyb3RhdGUoMjcwLCAzMCwgMTg2KSI+CkcrQSBwZXIgOTAKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iODMiIHkxPSIzMTkiIHgyPSI4MyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMTAiIHkxPSIzMTkiIHgyPSIxMTAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTM3IiB5MT0iMzE5IiB4Mj0iMTM3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE2NCIgeTE9IjMxOSIgeDI9IjE2NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxOTEiIHkxPSIzMTkiIHgyPSIxOTEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjE4IiB5MT0iMzE5IiB4Mj0iMjE4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI0NCIgeTE9IjMxOSIgeDI9IjI0NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNzEiIHkxPSIzMTkiIHgyPSIyNzEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjk4IiB5MT0iMzE5IiB4Mj0iMjk4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMyNSIgeTE9IjMxOSIgeDI9IjMyNSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNTIiIHkxPSIzMTkiIHgyPSIzNTIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzc5IiB5MT0iMzE5IiB4Mj0iMzc5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQwNiIgeTE9IjMxOSIgeDI9IjQwNiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MzMiIHkxPSIzMTkiIHgyPSI0MzMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDYwIiB5MT0iMzE5IiB4Mj0iNDYwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ4NyIgeTE9IjMxOSIgeDI9IjQ4NyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MTQiIHkxPSIzMTkiIHgyPSI1MTQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTQwIiB5MT0iMzE5IiB4Mj0iNTQwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU2NyIgeTE9IjMxOSIgeDI9IjU2NyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1OTQiIHkxPSIzMTkiIHgyPSI1OTQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjIxIiB5MT0iMzE5IiB4Mj0iNjIxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY0OCIgeTE9IjMxOSIgeDI9IjY0OCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NzUiIHkxPSIzMTkiIHgyPSI2NzUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTkiIHgyPSI2ODkiIHkyPSIzMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjkyIiB4Mj0iNjg5IiB5Mj0iMjkyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2NCIgeDI9IjY4OSIgeTI9IjI2NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzYiIHgyPSI2ODkiIHkyPSIyMzYiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjA4IiB4Mj0iNjg5IiB5Mj0iMjA4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4MCIgeDI9IjY4OSIgeTI9IjE4MCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTIiIHgyPSI2ODkiIHkyPSIxNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTI0IiB4Mj0iNjg5IiB5Mj0iMTI0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijk3IiB4Mj0iNjg5IiB5Mj0iOTciLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjkiIHgyPSI2ODkiIHkyPSI2OSIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjksNTIgNjksMzE5ICIvPgo8dGV4dCB4PSI2MCIgeT0iMzE5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMzE5IDY5LDMxOSAiLz4KPHRleHQgeD0iNjAiIHk9IjI5MiIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC4xCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDI5MiA2OSwyOTIgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyNjQiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuMgo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwyNjQgNjksMjY0ICIvPgo8dGV4dCB4PSI2MCIgeT0iMjM2IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowLjMKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjM2IDY5LDIzNiAiLz4KPHRleHQgeD0iNjAiIHk9IjIwOCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC40CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDIwOCA2OSwyMDggIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxODAiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxODAgNjksMTgwICIvPgo8dGV4dCB4PSI2MCIgeT0iMTUyIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowLjYKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMTUyIDY5LDE1MiAiLz4KPHRleHQgeD0iNjAiIHk9IjEyNCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC43CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDEyNCA2OSwxMjQgIi8+Cjx0ZXh0IHg9IjYwIiB5PSI5NyIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC44CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDk3IDY5LDk3ICIvPgo8dGV4dCB4PSI2MCIgeT0iNjkiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuOQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCw2OSA2OSw2OSAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjcwLDMyMCA2ODksMzIwICIvPgo8dGV4dCB4PSI4MyIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KQW5kcmVhIFBpcmxvCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjgzLDMyMCA4MywzMjUgIi8+Cjx0ZXh0IHg9IjExMCIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KQW5kcsOpcyBJbmllc3RhCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjExMCwzMjAgMTEwLDMyNSAiLz4KPHRleHQgeD0iMTM3IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpCYXN0aWFuIFNjaHdlaW5zdGVpZ2VyCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjEzNywzMjAgMTM3LDMyNSAiLz4KPHRleHQgeD0iMTY0IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpDZXNjIEbDoGJyZWdhcwo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIxNjQsMzIwIDE2NCwzMjUgIi8+Cjx0ZXh0IHg9IjE5MSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KQ2xhcmVuY2UgU2VlZG9yZgo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIxOTEsMzIwIDE5MSwzMjUgIi8+Cjx0ZXh0IHg9IjIxOCIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KQ2xhdWRlIE1ha8OpbMOpbMOpCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjIxOCwzMjAgMjE4LDMyNSAiLz4KPHRleHQgeD0iMjQ0IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpEYW5pZWxlIERlIFJvc3NpCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjI0NCwzMjAgMjQ0LDMyNSAiLz4KPHRleHQgeD0iMjcxIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpHYXJldGggQmFycnkKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMjcxLDMyMCAyNzEsMzI1ICIvPgo8dGV4dCB4PSIyOTgiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+Ckl2YW4gUmFraXRpxIcKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMjk4LDMyMCAyOTgsMzI1ICIvPgo8dGV4dCB4PSIzMjUiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkphY2sgV2lsc2hlcmUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMzI1LDMyMCAzMjUsMzI1ICIvPgo8dGV4dCB4PSIzNTIiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkphbWVzIE1pbG5lcgo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIzNTIsMzIwIDM1MiwzMjUgIi8+Cjx0ZXh0IHg9IjM3OSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KSnVhbiBNYXRhCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM3OSwzMjAgMzc5LDMyNSAiLz4KPHRleHQgeD0iNDA2IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpNZXN1dCDDlnppbAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0MDYsMzIwIDQwNiwzMjUgIi8+Cjx0ZXh0IHg9IjQzMyIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KTWljaGFlbCBDYXJyaWNrCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjQzMywzMjAgNDMzLDMyNSAiLz4KPHRleHQgeD0iNDYwIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpNaWNoYWVsIEVzc2llbgo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0NjAsMzIwIDQ2MCwzMjUgIi8+Cjx0ZXh0IHg9IjQ4NyIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KUGF0cmljayBWaWVpcmEKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDg3LDMyMCA0ODcsMzI1ICIvPgo8dGV4dCB4PSI1MTQiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+ClNlcmdpbyBCdXNxdWV0cwo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1MTQsMzIwIDUxNCwzMjUgIi8+Cjx0ZXh0IHg9IjU0MCIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KVG9uaSBLcm9vcwo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1NDAsMzIwIDU0MCwzMjUgIi8+Cjx0ZXh0IHg9IjU2NyIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KV2VzbGV5IFNuZWlqZGVyCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU2NywzMjAgNTY3LDMyNSAiLz4KPHRleHQgeD0iNTk0IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpYYWJpIEFsb25zbwo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1OTQsMzIwIDU5NCwzMjUgIi8+Cjx0ZXh0IHg9IjYyMSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KWGF2aSBIZXJuw6FuZGV6CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjYyMSwzMjAgNjIxLDMyNSAiLz4KPHRleHQgeD0iNjQ4IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpZYXlhIFRvdXLDqQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NDgsMzIwIDY0OCwzMjUgIi8+Cjx0ZXh0IHg9IjY3NSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KWmluZWRpbmUgWmlkYW5lCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY3NSwzMjAgNjc1LDMyNSAiLz4KPHJlY3QgeD0iNzUiIHk9IjIyNyIgd2lkdGg9IjciIGhlaWdodD0iOTIiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI4MyIgeT0iMTkzIiB3aWR0aD0iOCIgaGVpZ2h0PSIxMjYiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIxMDIiIHk9IjIyOCIgd2lkdGg9IjciIGhlaWdodD0iOTEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIxMTAiIHk9IjI1NiIgd2lkdGg9IjgiIGhlaWdodD0iNjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIxMjkiIHk9IjMwMiIgd2lkdGg9IjciIGhlaWdodD0iMTciIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIxMzciIHk9IjI0OCIgd2lkdGg9IjgiIGhlaWdodD0iNzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIxNTYiIHk9IjEzNSIgd2lkdGg9IjciIGhlaWdodD0iMTg0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMTY0IiB5PSIyNDgiIHdpZHRoPSI4IiBoZWlnaHQ9IjcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMTgzIiB5PSIzMTkiIHdpZHRoPSI3IiBoZWlnaHQ9IjAiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIxOTEiIHk9IjE3MCIgd2lkdGg9IjgiIGhlaWdodD0iMTQ5IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMjA5IiB5PSIzMTkiIHdpZHRoPSI4IiBoZWlnaHQ9IjAiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIyMTgiIHk9IjI2MSIgd2lkdGg9IjgiIGhlaWdodD0iNTgiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIyMzYiIHk9IjI3OCIgd2lkdGg9IjgiIGhlaWdodD0iNDEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIyNDUiIHk9IjI2MyIgd2lkdGg9IjgiIGhlaWdodD0iNTYiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIyNjMiIHk9IjMxOSIgd2lkdGg9IjgiIGhlaWdodD0iMCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjI3MiIgeT0iMjU4IiB3aWR0aD0iNyIgaGVpZ2h0PSI2MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjI5MCIgeT0iMjE3IiB3aWR0aD0iOCIgaGVpZ2h0PSIxMDIiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIyOTkiIHk9IjI2NSIgd2lkdGg9IjciIGhlaWdodD0iNTQiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIzMTciIHk9IjMxOSIgd2lkdGg9IjgiIGhlaWdodD0iMCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjMyNiIgeT0iMjU4IiB3aWR0aD0iNyIgaGVpZ2h0PSI2MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjM0NCIgeT0iMTU2IiB3aWR0aD0iOCIgaGVpZ2h0PSIxNjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIzNTMiIHk9IjI2MyIgd2lkdGg9IjciIGhlaWdodD0iNTYiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIzNzEiIHk9IjIyMSIgd2lkdGg9IjciIGhlaWdodD0iOTgiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIzODAiIHk9IjI1NCIgd2lkdGg9IjciIGhlaWdodD0iNjUiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIzOTgiIHk9IjEyNCIgd2lkdGg9IjciIGhlaWdodD0iMTk1IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNDA2IiB5PSIyNTgiIHdpZHRoPSI4IiBoZWlnaHQ9IjYxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNDI1IiB5PSIzMTkiIHdpZHRoPSI3IiBoZWlnaHQ9IjAiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI0MzMiIHk9IjI1MCIgd2lkdGg9IjgiIGhlaWdodD0iNjkiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI0NTIiIHk9IjMxOSIgd2lkdGg9IjciIGhlaWdodD0iMCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjQ2MCIgeT0iMjI2IiB3aWR0aD0iOCIgaGVpZ2h0PSI5MyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjQ3OSIgeT0iMjQzIiB3aWR0aD0iNyIgaGVpZ2h0PSI3NiIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjQ4NyIgeT0iMjYxIiB3aWR0aD0iOCIgaGVpZ2h0PSI1OCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjUwNSIgeT0iMjg4IiB3aWR0aD0iOCIgaGVpZ2h0PSIzMSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjUxNCIgeT0iMjYwIiB3aWR0aD0iOCIgaGVpZ2h0PSI1OSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjUzMiIgeT0iMjQwIiB3aWR0aD0iOCIgaGVpZ2h0PSI3OSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjU0MSIgeT0iMjY0IiB3aWR0aD0iOCIgaGVpZ2h0PSI1NSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjU1OSIgeT0iODciIHdpZHRoPSI4IiBoZWlnaHQ9IjIzMiIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjU2OCIgeT0iMjI1IiB3aWR0aD0iNyIgaGVpZ2h0PSI5NCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjU4NiIgeT0iMjk2IiB3aWR0aD0iOCIgaGVpZ2h0PSIyMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjU5NSIgeT0iMjQwIiB3aWR0aD0iNyIgaGVpZ2h0PSI3OSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjYxMyIgeT0iMTg1IiB3aWR0aD0iOCIgaGVpZ2h0PSIxMzQiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI2MjIiIHk9IjI1MyIgd2lkdGg9IjciIGhlaWdodD0iNjYiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI2NDAiIHk9IjI1MiIgd2lkdGg9IjgiIGhlaWdodD0iNjciIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI2NDkiIHk9IjI1MCIgd2lkdGg9IjciIGhlaWdodD0iNjkiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI2NjciIHk9IjMxOSIgd2lkdGg9IjgiIGhlaWdodD0iMCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjY3NiIgeT0iMjcwIiB3aWR0aD0iNyIgaGVpZ2h0PSI0OSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+Cjwvc3ZnPg==)

### Defensive output by season

```rust

// ---- tackles and interceptions per 90 by season ----
use plotters::prelude::*;

let mut by_season_player: BTreeMap<(String, String), Tot> = BTreeMap::new();
for r in &rows {
    add(by_season_player.entry((r.player.clone(), r.season.clone())).or_default(), r);
}
let mut seasons: Vec<String> = by_season_player.keys().map(|(_, s)| s.clone()).collect();
seasons.sort_by_key(|s| season_key(s));
seasons.dedup();
let n = seasons.len() as i32;
let label_step = ((n / 10).max(1)) as usize;
let labels: Vec<String> = seasons.iter().map(|s| s.chars().take(7).collect()).collect();

let palette = [RED, GREEN, BLUE];
let player_names: Vec<String> = ids.iter().map(|id| name_of(id)).collect();

let figure = plotters::evcxr::evcxr_figure((720, 380), |root| {
    root.fill(&WHITE)?;
    let mut chart = ChartBuilder::on(&root)
        .caption("Defensive output: tackles and interceptions per 90 by season", ("sans-serif", 18))
        .margin(30)
        .x_label_area_size(30)
        .y_label_area_size(40)
        .build_cartesian_2d(-0.5..(n as f64 - 0.5), 0.0..6.0_f64)?;
    chart.configure_mesh()
        .y_desc("per 90")
        .x_labels(n as usize)
        .x_label_formatter(&|x| {
            let i = (*x).round() as usize;
            labels.get(i).cloned().unwrap_or_default()
        })
        .draw()?;
    for (pi, pname) in player_names.iter().enumerate() {
        let color = palette[pi % palette.len()];
        let pts: Vec<(f64, f64)> = seasons
            .iter()
            .enumerate()
            .filter_map(|(i, s)| {
                let t = by_season_player.get(&(pname.clone(), s.clone()))?;
                let mins = t.minutes;
                if mins <= 0 {
                    return None;
                }
                let per90 = (t.tackles + t.interceptions) as f64 * 90.0 / mins as f64;
                Some((i as f64, per90))
            })
            .collect();
        chart.draw_series(LineSeries::new(pts.clone(), color))?;
        chart.draw_series(pts.iter().map(|p| Circle::new(*p, 3, color.filled())))?;
    }
    Ok(())
});
figure.evcxr_display();
```

```text
Daniele De Rossi -> player_id 14406
Patrick Vieira -> player_id 17608
Andrea Pirlo -> player_id 16500
Clarence Seedorf -> player_id 16548
Wesley Sneijder -> player_id 13858
Toni Kroos -> player_id 11852
Mesut Özil -> player_id 12762
Ivan Rakitić -> player_id 11833
James Philip Milner -> player_id 16401
Michael Carrick -> player_id 16444
Gareth Barry -> player_id 17359
Gnégnéri Yaya Touré -> player_id 12438
Zinédine Zidane -> player_id 13557
Bastian Schweinsteiger -> player_id 16420
Xavier Hernández Creus -> player_id 12418
Andrés Iniesta Luján -> player_id 11806
Xabier Alonso Olano -> player_id 12586
Sergio Busquets i Burgos -> player_id 11809
Francesc Fàbregas i Soler -> player_id 12861
Juan Manuel Mata García -> player_id 12637
Jack Wilshere -> player_id 17333
Michael Essien -> player_id 12999
Claude Makélélé -> player_id 17770
player-match rows for the three players: 1839
appearance rows: 1839
midfielder pool: 3443 players
league-season pools: 80
```

| player                 | apps | 90s | goals | assists | G+A /90 | key passes /90 | passes /90 | duels won /90 | tackles /90 | interceptions /90 | fouls /90 | cards (Y.R) |
| ---------------------- | ---- | --- | ----- | ------- | ------- | -------------- | ---------- | ------------- | ----------- | ----------------- | --------- | ----------- |
| Andrea Pirlo           | 3    | 3   | 0     | 1       | 0.33    | 2.00           | 83.7       | 0.7           | 0.0         | 0.3               | 0.67      | 0.0         |
| Andrés Iniesta         | 360  | 255 | 25    | 59      | 0.33    | 1.55           | 79.9       | 1.3           | 0.0         | 0.7               | 1.15      | 2.0         |
| Bastian Schweinsteiger | 21   | 16  | 1     | 0       | 0.06    | 1.13           | 86.8       | 1.6           | 0.0         | 0.8               | 1.83      | 0.0         |
| Cesc Fàbregas          | 121  | 89  | 25    | 34      | 0.66    | 2.13           | 93.3       | 1.5           | 0.0         | 0.8               | 1.55      | 10.0        |
| Clarence Seedorf       | 2    | 2   | 0     | 0       | 0.00    | 1.53           | 41.4       | 2.0           | 0.0         | 0.0               | 1.53      | 0.0         |
| Claude Makélélé        | 2    | 2   | 0     | 0       | 0.00    | 2.00           | 56.5       | 1.0           | 0.0         | 1.5               | 2.00      | 0.0         |
| Daniele De Rossi       | 30   | 20  | 1     | 2       | 0.15    | 0.80           | 73.4       | 0.9           | 0.0         | 1.3               | 1.31      | 1.0         |
| Gareth Barry           | 35   | 33  | 0     | 0       | 0.00    | 1.08           | 65.2       | 2.1           | 0.0         | 1.2               | 2.00      | 0.0         |
| Ivan Rakitić           | 217  | 151 | 29    | 27      | 0.37    | 1.19           | 82.0       | 1.2           | 0.0         | 1.2               | 1.46      | 2.0         |
| Jack Wilshere          | 4    | 1   | 0     | 0       | 0.00    | 0.00           | 74.5       | 1.0           | 0.0         | 0.0               | 1.94      | 0.0         |
| James Milner           | 33   | 27  | 5     | 11      | 0.59    | 2.34           | 62.7       | 1.2           | 0.0         | 1.0               | 2.16      | 0.0         |
| Juan Mata              | 46   | 37  | 6     | 7       | 0.35    | 1.61           | 59.0       | 0.5           | 0.0         | 0.6               | 0.85      | 1.0         |
| Mesut Özil             | 43   | 38  | 6     | 21      | 0.70    | 4.16           | 73.2       | 0.6           | 0.0         | 0.7               | 0.81      | 3.0         |
| Michael Carrick        | 33   | 21  | 0     | 0       | 0.00    | 0.54           | 80.9       | 1.3           | 0.0         | 2.1               | 0.88      | 0.0         |
| Michael Essien         | 3    | 1   | 0     | 0       | 0.00    | 0.00           | 47.0       | 2.0           | 0.0         | 0.0               | 1.00      | 0.0         |
| Patrick Vieira         | 29   | 26  | 3     | 4       | 0.27    | 1.33           | 75.4       | 2.4           | 0.0         | 0.9               | 4.10      | 2.1         |
| Sergio Busquets        | 420  | 342 | 8     | 31      | 0.11    | 0.69           | 84.2       | 1.9           | 0.0         | 1.3               | 1.72      | 18.0        |
| Toni Kroos             | 61   | 53  | 3     | 12      | 0.28    | 2.14           | 90.2       | 1.7           | 0.0         | 1.6               | 1.53      | 0.0         |
| Wesley Sneijder        | 3    | 2   | 0     | 2       | 0.83    | 3.75           | 52.9       | 1.2           | 0.0         | 0.0               | 1.67      | 0.0         |
| Xabi Alonso            | 12   | 12  | 1     | 0       | 0.09    | 0.51           | 55.1       | 2.1           | 0.0         | 1.6               | 4.28      | 2.0         |
| Xavi Hernández         | 266  | 215 | 36    | 68      | 0.48    | 2.70           | 108.5      | 0.9           | 0.0         | 0.7               | 0.59      | 12.0        |
| Yaya Touré             | 94   | 70  | 9     | 8       | 0.24    | 1.03           | 73.2       | 1.5           | 0.0         | 0.7               | 1.98      | 5.0         |
| Zinedine Zidane        | 1    | 1   | 0     | 0       | 0.00    | 1.00           | 59.0       | 2.0           | 0.0         | 0.0               | 9.00      | 0.0         |

| season | league           | apps | 90s | goals | assists | G+A /90 | key passes /90 | passes /90 | tackles /90 | interceptions /90 |
| ------ | ---------------- | ---- | --- | ----- | ------- | ------- | -------------- | ---------- | ----------- | ----------------- |
| 2011   | Champions League | 1    | 0   | 0     | 0       | 0.00    | 0.0            | 0.0        | 0.0         | 0.0               |
| 2012   | La Liga          | 2    | 1   | 0     | 0       | 0.00    | 0.0            | 47.0       | 0.0         | 0.0               |

| competition      | apps | goals | assists | G+A /90 | key passes /90 | passes /90 | duels won /90 | tackles /90 | interceptions /90 |
| ---------------- | ---- | ----- | ------- | ------- | -------------- | ---------- | ------------- | ----------- | ----------------- |
| Champions League | 1    | 0     | 0       | 0.00    | 0.0            | 0.0        | 0.0           | 0.0         | 0.0               |
| La Liga          | 2    | 0     | 0       | 0.00    | 0.0            | 47.0       | 2.0           | 0.0         | 0.0               |

| club        | apps | 90s | goals | assists | G+A /90 | key passes /90 | passes /90 |
| ----------- | ---- | --- | ----- | ------- | ------- | -------------- | ---------- |
| Real Madrid | 2    | 1   | 0     | 0       | 0.00    | 0.0            | 47.0       |
| Chelsea     | 1    | 0   | 0     | 0       | 0.00    | 0.0            | 0.0        |

| player                 | apps | goals /90 | assists /90 | G+A /90 | key passes /90 | passes /90 | duels won /90 | tackles /90 | interceptions /90 | fouls /90 | shots /90 | SoT /90 |
| ---------------------- | ---- | --------- | ----------- | ------- | -------------- | ---------- | ------------- | ----------- | ----------------- | --------- | --------- | ------- |
| Andrea Pirlo           | 3    | 0.00      | 0.33        | 0.33    | 2.00           | 83.7       | 0.7           | 0.0         | 0.3               | 0.67      | 1.67      | 0.33    |
| Andrés Iniesta         | 360  | 0.10      | 0.23        | 0.33    | 1.55           | 79.9       | 1.3           | 0.0         | 0.7               | 1.15      | 1.45      | 0.54    |
| Bastian Schweinsteiger | 21   | 0.06      | 0.00        | 0.06    | 1.13           | 86.8       | 1.6           | 0.0         | 0.8               | 1.83      | 1.13      | 0.32    |
| Cesc Fàbregas          | 121  | 0.28      | 0.38        | 0.66    | 2.13           | 93.3       | 1.5           | 0.0         | 0.8               | 1.55      | 1.81      | 0.82    |
| Clarence Seedorf       | 2    | 0.00      | 0.00        | 0.00    | 1.53           | 41.4       | 2.0           | 0.0         | 0.0               | 1.53      | 1.02      | 0.00    |
| Claude Makélélé        | 2    | 0.00      | 0.00        | 0.00    | 2.00           | 56.5       | 1.0           | 0.0         | 1.5               | 2.00      | 1.00      | 0.00    |
| Daniele De Rossi       | 30   | 0.05      | 0.10        | 0.15    | 0.80           | 73.4       | 0.9           | 0.0         | 1.3               | 1.31      | 0.55      | 0.10    |
| Gareth Barry           | 35   | 0.00      | 0.00        | 0.00    | 1.08           | 65.2       | 2.1           | 0.0         | 1.2               | 2.00      | 0.54      | 0.12    |
| Ivan Rakitić           | 217  | 0.19      | 0.18        | 0.37    | 1.19           | 82.0       | 1.2           | 0.0         | 1.2               | 1.46      | 1.51      | 0.53    |
| Jack Wilshere          | 4    | 0.00      | 0.00        | 0.00    | 0.00           | 74.5       | 1.0           | 0.0         | 0.0               | 1.94      | 0.97      | 0.00    |
| James Milner           | 33   | 0.18      | 0.40        | 0.59    | 2.34           | 62.7       | 1.2           | 0.0         | 1.0               | 2.16      | 1.50      | 0.44    |
| Juan Mata              | 46   | 0.16      | 0.19        | 0.35    | 1.61           | 59.0       | 0.5           | 0.0         | 0.6               | 0.85      | 1.80      | 0.65    |
| Mesut Özil             | 43   | 0.16      | 0.55        | 0.70    | 4.16           | 73.2       | 0.6           | 0.0         | 0.7               | 0.81      | 1.35      | 0.55    |
| Michael Carrick        | 33   | 0.00      | 0.00        | 0.00    | 0.54           | 80.9       | 1.3           | 0.0         | 2.1               | 0.88      | 0.34      | 0.05    |
| Michael Essien         | 3    | 0.00      | 0.00        | 0.00    | 0.00           | 47.0       | 2.0           | 0.0         | 0.0               | 1.00      | 0.00      | 0.00    |
| Patrick Vieira         | 29   | 0.12      | 0.16        | 0.27    | 1.33           | 75.4       | 2.4           | 0.0         | 0.9               | 4.10      | 0.78      | 0.20    |
| Sergio Busquets        | 420  | 0.02      | 0.09        | 0.11    | 0.69           | 84.2       | 1.9           | 0.0         | 1.3               | 1.72      | 0.27      | 0.08    |
| Toni Kroos             | 61   | 0.06      | 0.23        | 0.28    | 2.14           | 90.2       | 1.7           | 0.0         | 1.6               | 1.53      | 1.23      | 0.30    |
| Wesley Sneijder        | 3    | 0.00      | 0.83        | 0.83    | 3.75           | 52.9       | 1.2           | 0.0         | 0.0               | 1.67      | 4.17      | 2.08    |
| Xabi Alonso            | 12   | 0.09      | 0.00        | 0.09    | 0.51           | 55.1       | 2.1           | 0.0         | 1.6               | 4.28      | 0.77      | 0.17    |
| Xavi Hernández         | 266  | 0.17      | 0.32        | 0.48    | 2.70           | 108.5      | 0.9           | 0.0         | 0.7               | 0.59      | 1.47      | 0.54    |
| Yaya Touré             | 94   | 0.13      | 0.11        | 0.24    | 1.03           | 73.2       | 1.5           | 0.0         | 0.7               | 1.98      | 1.60      | 0.46    |
| Zinedine Zidane        | 1    | 0.00      | 0.00        | 0.00    | 1.00           | 59.0       | 2.0           | 0.0         | 0.0               | 9.00      | 0.00      | 0.00    |

| player                 | apps | G+A /90 | midfielder avg /90 | diff  |
| ---------------------- | ---- | ------- | ------------------ | ----- |
| Andrea Pirlo           | 3    | 0.33    | 0.45               | -0.12 |
| Andrés Iniesta         | 360  | 0.33    | 0.23               | +0.10 |
| Bastian Schweinsteiger | 21   | 0.06    | 0.26               | -0.19 |
| Cesc Fàbregas          | 121  | 0.66    | 0.26               | +0.41 |
| Clarence Seedorf       | 2    | 0.00    | 0.54               | -0.54 |
| Claude Makélélé        | 2    | 0.00    | 0.21               | -0.21 |
| Daniele De Rossi       | 30   | 0.15    | 0.20               | -0.05 |
| Gareth Barry           | 35   | 0.00    | 0.22               | -0.22 |
| Ivan Rakitić           | 217  | 0.37    | 0.19               | +0.18 |
| Jack Wilshere          | 4    | 0.00    | 0.22               | -0.22 |
| James Milner           | 33   | 0.59    | 0.20               | +0.38 |
| Juan Mata              | 46   | 0.35    | 0.24               | +0.12 |
| Mesut Özil             | 43   | 0.70    | 0.22               | +0.48 |
| Michael Carrick        | 33   | 0.00    | 0.25               | -0.25 |
| Michael Essien         | 3    | 0.00    | 0.33               | -0.33 |
| Patrick Vieira         | 29   | 0.27    | 0.21               | +0.06 |
| Sergio Busquets        | 420  | 0.11    | 0.21               | -0.10 |
| Toni Kroos             | 61   | 0.28    | 0.20               | +0.08 |
| Wesley Sneijder        | 3    | 0.83    | 0.34               | +0.50 |
| Xabi Alonso            | 12   | 0.09    | 0.29               | -0.20 |
| Xavi Hernández         | 266  | 0.48    | 0.24               | +0.25 |
| Yaya Touré             | 94   | 0.24    | 0.25               | -0.01 |
| Zinedine Zidane        | 1    | 0.00    | 0.18               | -0.18 |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KTWljaGFlbCBFc3NpZW46IGdvYWxzIGFuZCBhc3Npc3RzIGJ5IHNlYXNvbgo8L3RleHQ+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI5NiIgeTE9IjMxOSIgeDI9Ijk2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE1OCIgeTE9IjMxOSIgeDI9IjE1OCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMjEiIHkxPSIzMTkiIHgyPSIyMjEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjgzIiB5MT0iMzE5IiB4Mj0iMjgzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM0NSIgeTE9IjMxOSIgeDI9IjM0NSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MDgiIHkxPSIzMTkiIHgyPSI0MDgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDcwIiB5MT0iMzE5IiB4Mj0iNDcwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzMyIgeTE9IjMxOSIgeDI9IjUzMyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1OTUiIHkxPSIzMTkiIHgyPSI1OTUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjU3IiB5MT0iMzE5IiB4Mj0iNjU3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjE4NyIgeDI9IjY4OSIgeTI9IjE4NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSI1NCIgeDI9IjY4OSIgeTI9IjU0Ii8+Cjx0ZXh0IHg9IjMwIiB5PSIxODciIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHRyYW5zZm9ybT0icm90YXRlKDI3MCwgMzAsIDE4NykiPgpnb2FscyAvIGFzc2lzdHMKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjIxIiB5MT0iMzE5IiB4Mj0iMjIxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzMyIgeTE9IjMxOSIgeDI9IjUzMyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjMxOSIgeDI9IjY4OSIgeTI9IjMxOSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxODciIHgyPSI2ODkiIHkyPSIxODciLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iNTQiIHgyPSI2ODkiIHkyPSI1NCIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsNTQgNjQsMzE5ICIvPgo8dGV4dCB4PSI1NSIgeT0iMzE5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU5LDMxOSA2NCwzMTkgIi8+Cjx0ZXh0IHg9IjU1IiB5PSIxODciIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTksMTg3IDY0LDE4NyAiLz4KPHRleHQgeD0iNTUiIHk9IjU0IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU5LDU0IDY0LDU0ICIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjUsMzIwIDY4OSwzMjAgIi8+Cjx0ZXh0IHg9IjIyMSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAxMQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIyMjEsMzIwIDIyMSwzMjUgIi8+Cjx0ZXh0IHg9IjUzMyIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAxMgo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1MzMsMzIwIDUzMywzMjUgIi8+CjxyZWN0IHg9IjE1OCIgeT0iMzE5IiB3aWR0aD0iMTI1IiBoZWlnaHQ9IjAiIG9wYWNpdHk9IjEiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI0ZGMDAwMCIvPgo8cmVjdCB4PSI0NzAiIHk9IjMxOSIgd2lkdGg9IjEyNSIgaGVpZ2h0PSIwIiBvcGFjaXR5PSIxIiBmaWxsPSJub25lIiBzdHJva2U9IiNGRjAwMDAiLz4KPHJlY3QgeD0iMjM2IiB5PSIzMTkiIHdpZHRoPSIxMjUiIGhlaWdodD0iMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPHJlY3QgeD0iNTQ4IiB5PSIzMTkiIHdpZHRoPSIxMjUiIGhlaWdodD0iMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPC9zdmc+)

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTIuOTAzMjI1ODA2NDUxNjE0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KR29hbHMgKyBhc3Npc3RzIHBlciA5MDogcGxheWVyIHZzIHNhbWUgbGVhZ3VlLXNlYXNvbiBtaWRmaWVsZGVyIGF2ZXJhZ2UKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzIiIHkxPSIzMTkiIHgyPSI3MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3OCIgeTE9IjMxOSIgeDI9Ijc4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjgzIiB5MT0iMzE5IiB4Mj0iODMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iODgiIHkxPSIzMTkiIHgyPSI4OCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI5NCIgeTE9IjMxOSIgeDI9Ijk0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijk5IiB5MT0iMzE5IiB4Mj0iOTkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTA0IiB5MT0iMzE5IiB4Mj0iMTA0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjExMCIgeTE9IjMxOSIgeDI9IjExMCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMTUiIHkxPSIzMTkiIHgyPSIxMTUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTIxIiB5MT0iMzE5IiB4Mj0iMTIxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEyNiIgeTE9IjMxOSIgeDI9IjEyNiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMzEiIHkxPSIzMTkiIHgyPSIxMzEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTM3IiB5MT0iMzE5IiB4Mj0iMTM3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE0MiIgeTE9IjMxOSIgeDI9IjE0MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNDgiIHkxPSIzMTkiIHgyPSIxNDgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTUzIiB5MT0iMzE5IiB4Mj0iMTUzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE1OCIgeTE9IjMxOSIgeDI9IjE1OCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNjQiIHkxPSIzMTkiIHgyPSIxNjQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTY5IiB5MT0iMzE5IiB4Mj0iMTY5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE3NCIgeTE9IjMxOSIgeDI9IjE3NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxODAiIHkxPSIzMTkiIHgyPSIxODAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTg1IiB5MT0iMzE5IiB4Mj0iMTg1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE5MSIgeTE9IjMxOSIgeDI9IjE5MSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxOTYiIHkxPSIzMTkiIHgyPSIxOTYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjAxIiB5MT0iMzE5IiB4Mj0iMjAxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIwNyIgeTE9IjMxOSIgeDI9IjIwNyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMTIiIHkxPSIzMTkiIHgyPSIyMTIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjE4IiB5MT0iMzE5IiB4Mj0iMjE4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIyMyIgeTE9IjMxOSIgeDI9IjIyMyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMjgiIHkxPSIzMTkiIHgyPSIyMjgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjM0IiB5MT0iMzE5IiB4Mj0iMjM0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIzOSIgeTE9IjMxOSIgeDI9IjIzOSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNDQiIHkxPSIzMTkiIHgyPSIyNDQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjUwIiB5MT0iMzE5IiB4Mj0iMjUwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI1NSIgeTE9IjMxOSIgeDI9IjI1NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNjEiIHkxPSIzMTkiIHgyPSIyNjEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjY2IiB5MT0iMzE5IiB4Mj0iMjY2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI3MSIgeTE9IjMxOSIgeDI9IjI3MSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNzciIHkxPSIzMTkiIHgyPSIyNzciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjgyIiB5MT0iMzE5IiB4Mj0iMjgyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI4NyIgeTE9IjMxOSIgeDI9IjI4NyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyOTMiIHkxPSIzMTkiIHgyPSIyOTMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjk4IiB5MT0iMzE5IiB4Mj0iMjk4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMwNCIgeTE9IjMxOSIgeDI9IjMwNCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMDkiIHkxPSIzMTkiIHgyPSIzMDkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzE0IiB5MT0iMzE5IiB4Mj0iMzE0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMyMCIgeTE9IjMxOSIgeDI9IjMyMCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMjUiIHkxPSIzMTkiIHgyPSIzMjUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzMxIiB5MT0iMzE5IiB4Mj0iMzMxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMzNiIgeTE9IjMxOSIgeDI9IjMzNiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNDEiIHkxPSIzMTkiIHgyPSIzNDEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzQ3IiB5MT0iMzE5IiB4Mj0iMzQ3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM1MiIgeTE9IjMxOSIgeDI9IjM1MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNTciIHkxPSIzMTkiIHgyPSIzNTciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzYzIiB5MT0iMzE5IiB4Mj0iMzYzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM2OCIgeTE9IjMxOSIgeDI9IjM2OCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNzQiIHkxPSIzMTkiIHgyPSIzNzQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzc5IiB5MT0iMzE5IiB4Mj0iMzc5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM4NCIgeTE9IjMxOSIgeDI9IjM4NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzOTAiIHkxPSIzMTkiIHgyPSIzOTAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzk1IiB5MT0iMzE5IiB4Mj0iMzk1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQwMSIgeTE9IjMxOSIgeDI9IjQwMSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MDYiIHkxPSIzMTkiIHgyPSI0MDYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDExIiB5MT0iMzE5IiB4Mj0iNDExIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQxNyIgeTE9IjMxOSIgeDI9IjQxNyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MjIiIHkxPSIzMTkiIHgyPSI0MjIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDI3IiB5MT0iMzE5IiB4Mj0iNDI3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQzMyIgeTE9IjMxOSIgeDI9IjQzMyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MzgiIHkxPSIzMTkiIHgyPSI0MzgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDQ0IiB5MT0iMzE5IiB4Mj0iNDQ0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ0OSIgeTE9IjMxOSIgeDI9IjQ0OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NTQiIHkxPSIzMTkiIHgyPSI0NTQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDYwIiB5MT0iMzE5IiB4Mj0iNDYwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ2NSIgeTE9IjMxOSIgeDI9IjQ2NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NzEiIHkxPSIzMTkiIHgyPSI0NzEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDc2IiB5MT0iMzE5IiB4Mj0iNDc2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ4MSIgeTE9IjMxOSIgeDI9IjQ4MSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0ODciIHkxPSIzMTkiIHgyPSI0ODciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDkyIiB5MT0iMzE5IiB4Mj0iNDkyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ5NyIgeTE9IjMxOSIgeDI9IjQ5NyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MDMiIHkxPSIzMTkiIHgyPSI1MDMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTA4IiB5MT0iMzE5IiB4Mj0iNTA4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUxNCIgeTE9IjMxOSIgeDI9IjUxNCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MTkiIHkxPSIzMTkiIHgyPSI1MTkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTI0IiB5MT0iMzE5IiB4Mj0iNTI0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzMCIgeTE9IjMxOSIgeDI9IjUzMCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MzUiIHkxPSIzMTkiIHgyPSI1MzUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTQwIiB5MT0iMzE5IiB4Mj0iNTQwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU0NiIgeTE9IjMxOSIgeDI9IjU0NiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NTEiIHkxPSIzMTkiIHgyPSI1NTEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTU3IiB5MT0iMzE5IiB4Mj0iNTU3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU2MiIgeTE9IjMxOSIgeDI9IjU2MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NjciIHkxPSIzMTkiIHgyPSI1NjciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTczIiB5MT0iMzE5IiB4Mj0iNTczIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU3OCIgeTE9IjMxOSIgeDI9IjU3OCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1ODQiIHkxPSIzMTkiIHgyPSI1ODQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTg5IiB5MT0iMzE5IiB4Mj0iNTg5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU5NCIgeTE9IjMxOSIgeDI9IjU5NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MDAiIHkxPSIzMTkiIHgyPSI2MDAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjA1IiB5MT0iMzE5IiB4Mj0iNjA1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYxMCIgeTE9IjMxOSIgeDI9IjYxMCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MTYiIHkxPSIzMTkiIHgyPSI2MTYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjIxIiB5MT0iMzE5IiB4Mj0iNjIxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYyNyIgeTE9IjMxOSIgeDI9IjYyNyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MzIiIHkxPSIzMTkiIHgyPSI2MzIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjM3IiB5MT0iMzE5IiB4Mj0iNjM3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY0MyIgeTE9IjMxOSIgeDI9IjY0MyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NDgiIHkxPSIzMTkiIHgyPSI2NDgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjU0IiB5MT0iMzE5IiB4Mj0iNjU0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1OSIgeTE9IjMxOSIgeDI9IjY1OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NjQiIHkxPSIzMTkiIHgyPSI2NjQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjcwIiB5MT0iMzE5IiB4Mj0iNjcwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY3NSIgeTE9IjMxOSIgeDI9IjY3NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2ODAiIHkxPSIzMTkiIHgyPSI2ODAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjg2IiB5MT0iMzE5IiB4Mj0iNjg2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxNyIgeDI9IjY4OSIgeTI9IjMxNyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTQiIHgyPSI2ODkiIHkyPSIzMTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzExIiB4Mj0iNjg5IiB5Mj0iMzExIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwOCIgeDI9IjY4OSIgeTI9IjMwOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMDYiIHgyPSI2ODkiIHkyPSIzMDYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzAzIiB4Mj0iNjg5IiB5Mj0iMzAzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwMCIgeDI9IjY4OSIgeTI9IjMwMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTciIHgyPSI2ODkiIHkyPSIyOTciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjk0IiB4Mj0iNjg5IiB5Mj0iMjk0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI5MiIgeDI9IjY4OSIgeTI9IjI5MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODkiIHgyPSI2ODkiIHkyPSIyODkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjg2IiB4Mj0iNjg5IiB5Mj0iMjg2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI4MyIgeDI9IjY4OSIgeTI9IjI4MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODAiIHgyPSI2ODkiIHkyPSIyODAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjc4IiB4Mj0iNjg5IiB5Mj0iMjc4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3NSIgeDI9IjY4OSIgeTI9IjI3NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzIiIHgyPSI2ODkiIHkyPSIyNzIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjY5IiB4Mj0iNjg5IiB5Mj0iMjY5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2NyIgeDI9IjY4OSIgeTI9IjI2NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjQiIHgyPSI2ODkiIHkyPSIyNjQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjYxIiB4Mj0iNjg5IiB5Mj0iMjYxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI1OCIgeDI9IjY4OSIgeTI9IjI1OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNTUiIHgyPSI2ODkiIHkyPSIyNTUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjUzIiB4Mj0iNjg5IiB5Mj0iMjUzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI1MCIgeDI9IjY4OSIgeTI9IjI1MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNDciIHgyPSI2ODkiIHkyPSIyNDciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQ0IiB4Mj0iNjg5IiB5Mj0iMjQ0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0MSIgeDI9IjY4OSIgeTI9IjI0MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzkiIHgyPSI2ODkiIHkyPSIyMzkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjM2IiB4Mj0iNjg5IiB5Mj0iMjM2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzMyIgeDI9IjY4OSIgeTI9IjIzMyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzAiIHgyPSI2ODkiIHkyPSIyMzAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjI4IiB4Mj0iNjg5IiB5Mj0iMjI4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIyNSIgeDI9IjY4OSIgeTI9IjIyNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjIiIHgyPSI2ODkiIHkyPSIyMjIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjE5IiB4Mj0iNjg5IiB5Mj0iMjE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxNiIgeDI9IjY4OSIgeTI9IjIxNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTQiIHgyPSI2ODkiIHkyPSIyMTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjExIiB4Mj0iNjg5IiB5Mj0iMjExIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwOCIgeDI9IjY4OSIgeTI9IjIwOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDUiIHgyPSI2ODkiIHkyPSIyMDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjAyIiB4Mj0iNjg5IiB5Mj0iMjAyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwMCIgeDI9IjY4OSIgeTI9IjIwMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxOTciIHgyPSI2ODkiIHkyPSIxOTciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTk0IiB4Mj0iNjg5IiB5Mj0iMTk0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE5MSIgeDI9IjY4OSIgeTI9IjE5MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxODkiIHgyPSI2ODkiIHkyPSIxODkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTg2IiB4Mj0iNjg5IiB5Mj0iMTg2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4MyIgeDI9IjY4OSIgeTI9IjE4MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxODAiIHgyPSI2ODkiIHkyPSIxODAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTc3IiB4Mj0iNjg5IiB5Mj0iMTc3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE3NSIgeDI9IjY4OSIgeTI9IjE3NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzIiIHgyPSI2ODkiIHkyPSIxNzIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTY5IiB4Mj0iNjg5IiB5Mj0iMTY5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE2NiIgeDI9IjY4OSIgeTI9IjE2NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjMiIHgyPSI2ODkiIHkyPSIxNjMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTYxIiB4Mj0iNjg5IiB5Mj0iMTYxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1OCIgeDI9IjY4OSIgeTI9IjE1OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTUiIHgyPSI2ODkiIHkyPSIxNTUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTUyIiB4Mj0iNjg5IiB5Mj0iMTUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1MCIgeDI9IjY4OSIgeTI9IjE1MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDciIHgyPSI2ODkiIHkyPSIxNDciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQ0IiB4Mj0iNjg5IiB5Mj0iMTQ0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0MSIgeDI9IjY4OSIgeTI9IjE0MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzgiIHgyPSI2ODkiIHkyPSIxMzgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTM2IiB4Mj0iNjg5IiB5Mj0iMTM2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzMyIgeDI9IjY4OSIgeTI9IjEzMyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzAiIHgyPSI2ODkiIHkyPSIxMzAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTI3IiB4Mj0iNjg5IiB5Mj0iMTI3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyNCIgeDI9IjY4OSIgeTI9IjEyNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMjIiIHgyPSI2ODkiIHkyPSIxMjIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTE5IiB4Mj0iNjg5IiB5Mj0iMTE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjExNiIgeDI9IjY4OSIgeTI9IjExNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMTMiIHgyPSI2ODkiIHkyPSIxMTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTExIiB4Mj0iNjg5IiB5Mj0iMTExIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEwOCIgeDI9IjY4OSIgeTI9IjEwOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDUiIHgyPSI2ODkiIHkyPSIxMDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTAyIiB4Mj0iNjg5IiB5Mj0iMTAyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijk5IiB4Mj0iNjg5IiB5Mj0iOTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTciIHgyPSI2ODkiIHkyPSI5NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI5NCIgeDI9IjY4OSIgeTI9Ijk0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjkxIiB4Mj0iNjg5IiB5Mj0iOTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODgiIHgyPSI2ODkiIHkyPSI4OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4NSIgeDI9IjY4OSIgeTI9Ijg1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjgzIiB4Mj0iNjg5IiB5Mj0iODMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODAiIHgyPSI2ODkiIHkyPSI4MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI3NyIgeDI9IjY4OSIgeTI9Ijc3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijc0IiB4Mj0iNjg5IiB5Mj0iNzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzIiIHgyPSI2ODkiIHkyPSI3MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2OSIgeDI9IjY4OSIgeTI9IjY5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjY2IiB4Mj0iNjg5IiB5Mj0iNjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjMiIHgyPSI2ODkiIHkyPSI2MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2MCIgeDI9IjY4OSIgeTI9IjYwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjU4IiB4Mj0iNjg5IiB5Mj0iNTgiLz4KPHRleHQgeD0iMzAiIHk9IjE4NiIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgdHJhbnNmb3JtPSJyb3RhdGUoMjcwLCAzMCwgMTg2KSI+CkcrQSBwZXIgOTAKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iODMiIHkxPSIzMTkiIHgyPSI4MyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMTAiIHkxPSIzMTkiIHgyPSIxMTAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTM3IiB5MT0iMzE5IiB4Mj0iMTM3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE2NCIgeTE9IjMxOSIgeDI9IjE2NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxOTEiIHkxPSIzMTkiIHgyPSIxOTEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjE4IiB5MT0iMzE5IiB4Mj0iMjE4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI0NCIgeTE9IjMxOSIgeDI9IjI0NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNzEiIHkxPSIzMTkiIHgyPSIyNzEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjk4IiB5MT0iMzE5IiB4Mj0iMjk4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMyNSIgeTE9IjMxOSIgeDI9IjMyNSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNTIiIHkxPSIzMTkiIHgyPSIzNTIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzc5IiB5MT0iMzE5IiB4Mj0iMzc5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQwNiIgeTE9IjMxOSIgeDI9IjQwNiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MzMiIHkxPSIzMTkiIHgyPSI0MzMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDYwIiB5MT0iMzE5IiB4Mj0iNDYwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ4NyIgeTE9IjMxOSIgeDI9IjQ4NyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MTQiIHkxPSIzMTkiIHgyPSI1MTQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTQwIiB5MT0iMzE5IiB4Mj0iNTQwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU2NyIgeTE9IjMxOSIgeDI9IjU2NyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1OTQiIHkxPSIzMTkiIHgyPSI1OTQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjIxIiB5MT0iMzE5IiB4Mj0iNjIxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY0OCIgeTE9IjMxOSIgeDI9IjY0OCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NzUiIHkxPSIzMTkiIHgyPSI2NzUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTkiIHgyPSI2ODkiIHkyPSIzMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjkyIiB4Mj0iNjg5IiB5Mj0iMjkyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2NCIgeDI9IjY4OSIgeTI9IjI2NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzYiIHgyPSI2ODkiIHkyPSIyMzYiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjA4IiB4Mj0iNjg5IiB5Mj0iMjA4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4MCIgeDI9IjY4OSIgeTI9IjE4MCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTIiIHgyPSI2ODkiIHkyPSIxNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTI0IiB4Mj0iNjg5IiB5Mj0iMTI0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijk3IiB4Mj0iNjg5IiB5Mj0iOTciLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjkiIHgyPSI2ODkiIHkyPSI2OSIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjksNTIgNjksMzE5ICIvPgo8dGV4dCB4PSI2MCIgeT0iMzE5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMzE5IDY5LDMxOSAiLz4KPHRleHQgeD0iNjAiIHk9IjI5MiIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC4xCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDI5MiA2OSwyOTIgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyNjQiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuMgo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwyNjQgNjksMjY0ICIvPgo8dGV4dCB4PSI2MCIgeT0iMjM2IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowLjMKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjM2IDY5LDIzNiAiLz4KPHRleHQgeD0iNjAiIHk9IjIwOCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC40CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDIwOCA2OSwyMDggIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxODAiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxODAgNjksMTgwICIvPgo8dGV4dCB4PSI2MCIgeT0iMTUyIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowLjYKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMTUyIDY5LDE1MiAiLz4KPHRleHQgeD0iNjAiIHk9IjEyNCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC43CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDEyNCA2OSwxMjQgIi8+Cjx0ZXh0IHg9IjYwIiB5PSI5NyIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC44CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDk3IDY5LDk3ICIvPgo8dGV4dCB4PSI2MCIgeT0iNjkiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuOQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCw2OSA2OSw2OSAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjcwLDMyMCA2ODksMzIwICIvPgo8dGV4dCB4PSI4MyIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KQW5kcmVhIFBpcmxvCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjgzLDMyMCA4MywzMjUgIi8+Cjx0ZXh0IHg9IjExMCIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KQW5kcsOpcyBJbmllc3RhCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjExMCwzMjAgMTEwLDMyNSAiLz4KPHRleHQgeD0iMTM3IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpCYXN0aWFuIFNjaHdlaW5zdGVpZ2VyCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjEzNywzMjAgMTM3LDMyNSAiLz4KPHRleHQgeD0iMTY0IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpDZXNjIEbDoGJyZWdhcwo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIxNjQsMzIwIDE2NCwzMjUgIi8+Cjx0ZXh0IHg9IjE5MSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KQ2xhcmVuY2UgU2VlZG9yZgo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIxOTEsMzIwIDE5MSwzMjUgIi8+Cjx0ZXh0IHg9IjIxOCIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KQ2xhdWRlIE1ha8OpbMOpbMOpCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjIxOCwzMjAgMjE4LDMyNSAiLz4KPHRleHQgeD0iMjQ0IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpEYW5pZWxlIERlIFJvc3NpCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjI0NCwzMjAgMjQ0LDMyNSAiLz4KPHRleHQgeD0iMjcxIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpHYXJldGggQmFycnkKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMjcxLDMyMCAyNzEsMzI1ICIvPgo8dGV4dCB4PSIyOTgiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+Ckl2YW4gUmFraXRpxIcKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMjk4LDMyMCAyOTgsMzI1ICIvPgo8dGV4dCB4PSIzMjUiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkphY2sgV2lsc2hlcmUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMzI1LDMyMCAzMjUsMzI1ICIvPgo8dGV4dCB4PSIzNTIiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkphbWVzIE1pbG5lcgo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIzNTIsMzIwIDM1MiwzMjUgIi8+Cjx0ZXh0IHg9IjM3OSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KSnVhbiBNYXRhCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM3OSwzMjAgMzc5LDMyNSAiLz4KPHRleHQgeD0iNDA2IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpNZXN1dCDDlnppbAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0MDYsMzIwIDQwNiwzMjUgIi8+Cjx0ZXh0IHg9IjQzMyIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KTWljaGFlbCBDYXJyaWNrCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjQzMywzMjAgNDMzLDMyNSAiLz4KPHRleHQgeD0iNDYwIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpNaWNoYWVsIEVzc2llbgo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0NjAsMzIwIDQ2MCwzMjUgIi8+Cjx0ZXh0IHg9IjQ4NyIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KUGF0cmljayBWaWVpcmEKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDg3LDMyMCA0ODcsMzI1ICIvPgo8dGV4dCB4PSI1MTQiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+ClNlcmdpbyBCdXNxdWV0cwo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1MTQsMzIwIDUxNCwzMjUgIi8+Cjx0ZXh0IHg9IjU0MCIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KVG9uaSBLcm9vcwo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1NDAsMzIwIDU0MCwzMjUgIi8+Cjx0ZXh0IHg9IjU2NyIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KV2VzbGV5IFNuZWlqZGVyCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU2NywzMjAgNTY3LDMyNSAiLz4KPHRleHQgeD0iNTk0IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpYYWJpIEFsb25zbwo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1OTQsMzIwIDU5NCwzMjUgIi8+Cjx0ZXh0IHg9IjYyMSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KWGF2aSBIZXJuw6FuZGV6CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjYyMSwzMjAgNjIxLDMyNSAiLz4KPHRleHQgeD0iNjQ4IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpZYXlhIFRvdXLDqQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NDgsMzIwIDY0OCwzMjUgIi8+Cjx0ZXh0IHg9IjY3NSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KWmluZWRpbmUgWmlkYW5lCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY3NSwzMjAgNjc1LDMyNSAiLz4KPHJlY3QgeD0iNzUiIHk9IjIyNyIgd2lkdGg9IjciIGhlaWdodD0iOTIiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI4MyIgeT0iMTkzIiB3aWR0aD0iOCIgaGVpZ2h0PSIxMjYiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIxMDIiIHk9IjIyOCIgd2lkdGg9IjciIGhlaWdodD0iOTEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIxMTAiIHk9IjI1NiIgd2lkdGg9IjgiIGhlaWdodD0iNjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIxMjkiIHk9IjMwMiIgd2lkdGg9IjciIGhlaWdodD0iMTciIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIxMzciIHk9IjI0OCIgd2lkdGg9IjgiIGhlaWdodD0iNzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIxNTYiIHk9IjEzNSIgd2lkdGg9IjciIGhlaWdodD0iMTg0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMTY0IiB5PSIyNDgiIHdpZHRoPSI4IiBoZWlnaHQ9IjcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMTgzIiB5PSIzMTkiIHdpZHRoPSI3IiBoZWlnaHQ9IjAiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIxOTEiIHk9IjE3MCIgd2lkdGg9IjgiIGhlaWdodD0iMTQ5IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMjA5IiB5PSIzMTkiIHdpZHRoPSI4IiBoZWlnaHQ9IjAiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIyMTgiIHk9IjI2MSIgd2lkdGg9IjgiIGhlaWdodD0iNTgiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIyMzYiIHk9IjI3OCIgd2lkdGg9IjgiIGhlaWdodD0iNDEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIyNDUiIHk9IjI2MyIgd2lkdGg9IjgiIGhlaWdodD0iNTYiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIyNjMiIHk9IjMxOSIgd2lkdGg9IjgiIGhlaWdodD0iMCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjI3MiIgeT0iMjU4IiB3aWR0aD0iNyIgaGVpZ2h0PSI2MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjI5MCIgeT0iMjE3IiB3aWR0aD0iOCIgaGVpZ2h0PSIxMDIiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIyOTkiIHk9IjI2NSIgd2lkdGg9IjciIGhlaWdodD0iNTQiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIzMTciIHk9IjMxOSIgd2lkdGg9IjgiIGhlaWdodD0iMCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjMyNiIgeT0iMjU4IiB3aWR0aD0iNyIgaGVpZ2h0PSI2MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjM0NCIgeT0iMTU2IiB3aWR0aD0iOCIgaGVpZ2h0PSIxNjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIzNTMiIHk9IjI2MyIgd2lkdGg9IjciIGhlaWdodD0iNTYiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIzNzEiIHk9IjIyMSIgd2lkdGg9IjciIGhlaWdodD0iOTgiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIzODAiIHk9IjI1NCIgd2lkdGg9IjciIGhlaWdodD0iNjUiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIzOTgiIHk9IjEyNCIgd2lkdGg9IjciIGhlaWdodD0iMTk1IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNDA2IiB5PSIyNTgiIHdpZHRoPSI4IiBoZWlnaHQ9IjYxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNDI1IiB5PSIzMTkiIHdpZHRoPSI3IiBoZWlnaHQ9IjAiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI0MzMiIHk9IjI1MCIgd2lkdGg9IjgiIGhlaWdodD0iNjkiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI0NTIiIHk9IjMxOSIgd2lkdGg9IjciIGhlaWdodD0iMCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjQ2MCIgeT0iMjI2IiB3aWR0aD0iOCIgaGVpZ2h0PSI5MyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjQ3OSIgeT0iMjQzIiB3aWR0aD0iNyIgaGVpZ2h0PSI3NiIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjQ4NyIgeT0iMjYxIiB3aWR0aD0iOCIgaGVpZ2h0PSI1OCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjUwNSIgeT0iMjg4IiB3aWR0aD0iOCIgaGVpZ2h0PSIzMSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjUxNCIgeT0iMjYwIiB3aWR0aD0iOCIgaGVpZ2h0PSI1OSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjUzMiIgeT0iMjQwIiB3aWR0aD0iOCIgaGVpZ2h0PSI3OSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjU0MSIgeT0iMjY0IiB3aWR0aD0iOCIgaGVpZ2h0PSI1NSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjU1OSIgeT0iODciIHdpZHRoPSI4IiBoZWlnaHQ9IjIzMiIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjU2OCIgeT0iMjI1IiB3aWR0aD0iNyIgaGVpZ2h0PSI5NCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjU4NiIgeT0iMjk2IiB3aWR0aD0iOCIgaGVpZ2h0PSIyMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjU5NSIgeT0iMjQwIiB3aWR0aD0iNyIgaGVpZ2h0PSI3OSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjYxMyIgeT0iMTg1IiB3aWR0aD0iOCIgaGVpZ2h0PSIxMzQiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI2MjIiIHk9IjI1MyIgd2lkdGg9IjciIGhlaWdodD0iNjYiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI2NDAiIHk9IjI1MiIgd2lkdGg9IjgiIGhlaWdodD0iNjciIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI2NDkiIHk9IjI1MCIgd2lkdGg9IjciIGhlaWdodD0iNjkiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI2NjciIHk9IjMxOSIgd2lkdGg9IjgiIGhlaWdodD0iMCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjY3NiIgeT0iMjcwIiB3aWR0aD0iNyIgaGVpZ2h0PSI0OSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+Cjwvc3ZnPg==)

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KRGVmZW5zaXZlIG91dHB1dDogdGFja2xlcyBhbmQgaW50ZXJjZXB0aW9ucyBwZXIgOTAgYnkgc2Vhc29uCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcyIiB5MT0iMzE5IiB4Mj0iNzIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzgiIHkxPSIzMTkiIHgyPSI3OCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI4NCIgeTE9IjMxOSIgeDI9Ijg0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjkwIiB5MT0iMzE5IiB4Mj0iOTAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iOTYiIHkxPSIzMTkiIHgyPSI5NiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMDIiIHkxPSIzMTkiIHgyPSIxMDIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTA4IiB5MT0iMzE5IiB4Mj0iMTA4IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjExNCIgeTE9IjMxOSIgeDI9IjExNCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMjAiIHkxPSIzMTkiIHgyPSIxMjAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTI2IiB5MT0iMzE5IiB4Mj0iMTI2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEzMSIgeTE9IjMxOSIgeDI9IjEzMSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMzciIHkxPSIzMTkiIHgyPSIxMzciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTQzIiB5MT0iMzE5IiB4Mj0iMTQzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE0OSIgeTE9IjMxOSIgeDI9IjE0OSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNTUiIHkxPSIzMTkiIHgyPSIxNTUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTYxIiB5MT0iMzE5IiB4Mj0iMTYxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE2NyIgeTE9IjMxOSIgeDI9IjE2NyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNzMiIHkxPSIzMTkiIHgyPSIxNzMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTc5IiB5MT0iMzE5IiB4Mj0iMTc5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE4NCIgeTE9IjMxOSIgeDI9IjE4NCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxOTAiIHkxPSIzMTkiIHgyPSIxOTAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTk2IiB5MT0iMzE5IiB4Mj0iMTk2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIwMiIgeTE9IjMxOSIgeDI9IjIwMiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMDgiIHkxPSIzMTkiIHgyPSIyMDgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjE0IiB5MT0iMzE5IiB4Mj0iMjE0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIyMCIgeTE9IjMxOSIgeDI9IjIyMCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMjYiIHkxPSIzMTkiIHgyPSIyMjYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjMyIiB5MT0iMzE5IiB4Mj0iMjMyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIzOCIgeTE9IjMxOSIgeDI9IjIzOCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNDMiIHkxPSIzMTkiIHgyPSIyNDMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjQ5IiB5MT0iMzE5IiB4Mj0iMjQ5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI1NSIgeTE9IjMxOSIgeDI9IjI1NSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNjEiIHkxPSIzMTkiIHgyPSIyNjEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjY3IiB5MT0iMzE5IiB4Mj0iMjY3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI3MyIgeTE9IjMxOSIgeDI9IjI3MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNzkiIHkxPSIzMTkiIHgyPSIyNzkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjg1IiB5MT0iMzE5IiB4Mj0iMjg1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI5MSIgeTE9IjMxOSIgeDI9IjI5MSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyOTYiIHkxPSIzMTkiIHgyPSIyOTYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzAyIiB5MT0iMzE5IiB4Mj0iMzAyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMwOCIgeTE9IjMxOSIgeDI9IjMwOCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMTQiIHkxPSIzMTkiIHgyPSIzMTQiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzIwIiB5MT0iMzE5IiB4Mj0iMzIwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMyNiIgeTE9IjMxOSIgeDI9IjMyNiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMzIiIHkxPSIzMTkiIHgyPSIzMzIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzM4IiB5MT0iMzE5IiB4Mj0iMzM4IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM0NCIgeTE9IjMxOSIgeDI9IjM0NCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNTAiIHkxPSIzMTkiIHgyPSIzNTAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzU1IiB5MT0iMzE5IiB4Mj0iMzU1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM2MSIgeTE9IjMxOSIgeDI9IjM2MSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNjciIHkxPSIzMTkiIHgyPSIzNjciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzczIiB5MT0iMzE5IiB4Mj0iMzczIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM3OSIgeTE9IjMxOSIgeDI9IjM3OSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzODUiIHkxPSIzMTkiIHgyPSIzODUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzkxIiB5MT0iMzE5IiB4Mj0iMzkxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM5NyIgeTE9IjMxOSIgeDI9IjM5NyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MDMiIHkxPSIzMTkiIHgyPSI0MDMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDA4IiB5MT0iMzE5IiB4Mj0iNDA4IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQxNCIgeTE9IjMxOSIgeDI9IjQxNCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MjAiIHkxPSIzMTkiIHgyPSI0MjAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDI2IiB5MT0iMzE5IiB4Mj0iNDI2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQzMiIgeTE9IjMxOSIgeDI9IjQzMiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MzgiIHkxPSIzMTkiIHgyPSI0MzgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDQ0IiB5MT0iMzE5IiB4Mj0iNDQ0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ1MCIgeTE9IjMxOSIgeDI9IjQ1MCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NTYiIHkxPSIzMTkiIHgyPSI0NTYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDYyIiB5MT0iMzE5IiB4Mj0iNDYyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ2NyIgeTE9IjMxOSIgeDI9IjQ2NyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NzMiIHkxPSIzMTkiIHgyPSI0NzMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDc5IiB5MT0iMzE5IiB4Mj0iNDc5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ4NSIgeTE9IjMxOSIgeDI9IjQ4NSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0OTEiIHkxPSIzMTkiIHgyPSI0OTEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDk3IiB5MT0iMzE5IiB4Mj0iNDk3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwMyIgeTE9IjMxOSIgeDI9IjUwMyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MDkiIHkxPSIzMTkiIHgyPSI1MDkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTE1IiB5MT0iMzE5IiB4Mj0iNTE1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUyMCIgeTE9IjMxOSIgeDI9IjUyMCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MjYiIHkxPSIzMTkiIHgyPSI1MjYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTMyIiB5MT0iMzE5IiB4Mj0iNTMyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzOCIgeTE9IjMxOSIgeDI9IjUzOCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NDQiIHkxPSIzMTkiIHgyPSI1NDQiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUwIiB5MT0iMzE5IiB4Mj0iNTUwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1NiIgeTE9IjMxOSIgeDI9IjU1NiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NjIiIHkxPSIzMTkiIHgyPSI1NjIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTY4IiB5MT0iMzE5IiB4Mj0iNTY4IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU3NCIgeTE9IjMxOSIgeDI9IjU3NCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NzkiIHkxPSIzMTkiIHgyPSI1NzkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTg1IiB5MT0iMzE5IiB4Mj0iNTg1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU5MSIgeTE9IjMxOSIgeDI9IjU5MSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1OTciIHkxPSIzMTkiIHgyPSI1OTciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjAzIiB5MT0iMzE5IiB4Mj0iNjAzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYwOSIgeTE9IjMxOSIgeDI9IjYwOSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MTUiIHkxPSIzMTkiIHgyPSI2MTUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjIxIiB5MT0iMzE5IiB4Mj0iNjIxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYyNyIgeTE9IjMxOSIgeDI9IjYyNyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MzIiIHkxPSIzMTkiIHgyPSI2MzIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjM4IiB5MT0iMzE5IiB4Mj0iNjM4IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY0NCIgeTE9IjMxOSIgeDI9IjY0NCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NTAiIHkxPSIzMTkiIHgyPSI2NTAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjU2IiB5MT0iMzE5IiB4Mj0iNjU2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY2MiIgeTE9IjMxOSIgeDI9IjY2MiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NjgiIHkxPSIzMTkiIHgyPSI2NjgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjc0IiB5MT0iMzE5IiB4Mj0iNjc0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY4MCIgeTE9IjMxOSIgeDI9IjY4MCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2ODYiIHkxPSIzMTkiIHgyPSI2ODYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTkiIHgyPSI2ODkiIHkyPSIzMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE1IiB4Mj0iNjg5IiB5Mj0iMzE1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxMSIgeDI9IjY4OSIgeTI9IjMxMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMDYiIHgyPSI2ODkiIHkyPSIzMDYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzAyIiB4Mj0iNjg5IiB5Mj0iMzAyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI5NyIgeDI9IjY4OSIgeTI9IjI5NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTMiIHgyPSI2ODkiIHkyPSIyOTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjg5IiB4Mj0iNjg5IiB5Mj0iMjg5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI4NCIgeDI9IjY4OSIgeTI9IjI4NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODAiIHgyPSI2ODkiIHkyPSIyODAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjc1IiB4Mj0iNjg5IiB5Mj0iMjc1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3MSIgeDI9IjY4OSIgeTI9IjI3MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjYiIHgyPSI2ODkiIHkyPSIyNjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjYyIiB4Mj0iNjg5IiB5Mj0iMjYyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI1OCIgeDI9IjY4OSIgeTI9IjI1OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNTMiIHgyPSI2ODkiIHkyPSIyNTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQ5IiB4Mj0iNjg5IiB5Mj0iMjQ5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0NCIgeDI9IjY4OSIgeTI9IjI0NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNDAiIHgyPSI2ODkiIHkyPSIyNDAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjM2IiB4Mj0iNjg5IiB5Mj0iMjM2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzMSIgeDI9IjY4OSIgeTI9IjIzMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjciIHgyPSI2ODkiIHkyPSIyMjciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjIyIiB4Mj0iNjg5IiB5Mj0iMjIyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxOCIgeDI9IjY4OSIgeTI9IjIxOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTMiIHgyPSI2ODkiIHkyPSIyMTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjA5IiB4Mj0iNjg5IiB5Mj0iMjA5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwNSIgeDI9IjY4OSIgeTI9IjIwNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDAiIHgyPSI2ODkiIHkyPSIyMDAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTk2IiB4Mj0iNjg5IiB5Mj0iMTk2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE5MSIgeDI9IjY4OSIgeTI9IjE5MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxODciIHgyPSI2ODkiIHkyPSIxODciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTgzIiB4Mj0iNjg5IiB5Mj0iMTgzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE3OCIgeDI9IjY4OSIgeTI9IjE3OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzQiIHgyPSI2ODkiIHkyPSIxNzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTY5IiB4Mj0iNjg5IiB5Mj0iMTY5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE2NSIgeDI9IjY4OSIgeTI9IjE2NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjAiIHgyPSI2ODkiIHkyPSIxNjAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTU2IiB4Mj0iNjg5IiB5Mj0iMTU2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1MiIgeDI9IjY4OSIgeTI9IjE1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDciIHgyPSI2ODkiIHkyPSIxNDciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQzIiB4Mj0iNjg5IiB5Mj0iMTQzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzOCIgeDI9IjY4OSIgeTI9IjEzOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzQiIHgyPSI2ODkiIHkyPSIxMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTMwIiB4Mj0iNjg5IiB5Mj0iMTMwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyNSIgeDI9IjY4OSIgeTI9IjEyNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMjEiIHgyPSI2ODkiIHkyPSIxMjEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTE2IiB4Mj0iNjg5IiB5Mj0iMTE2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjExMiIgeDI9IjY4OSIgeTI9IjExMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDciIHgyPSI2ODkiIHkyPSIxMDciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTAzIiB4Mj0iNjg5IiB5Mj0iMTAzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijk5IiB4Mj0iNjg5IiB5Mj0iOTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTQiIHgyPSI2ODkiIHkyPSI5NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI5MCIgeDI9IjY4OSIgeTI9IjkwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijg1IiB4Mj0iNjg5IiB5Mj0iODUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODEiIHgyPSI2ODkiIHkyPSI4MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI3NyIgeDI9IjY4OSIgeTI9Ijc3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjcyIiB4Mj0iNjg5IiB5Mj0iNzIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjgiIHgyPSI2ODkiIHkyPSI2OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2MyIgeDI9IjY4OSIgeTI9IjYzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjU5IiB4Mj0iNjg5IiB5Mj0iNTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNTQiIHgyPSI2ODkiIHkyPSI1NCIvPgo8dGV4dCB4PSIzMCIgeT0iMTg3IiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiB0cmFuc2Zvcm09InJvdGF0ZSgyNzAsIDMwLCAxODcpIj4KcGVyIDkwCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijg0IiB5MT0iMzE5IiB4Mj0iODQiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTE0IiB5MT0iMzE5IiB4Mj0iMTE0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE0MyIgeTE9IjMxOSIgeDI9IjE0MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNzMiIHkxPSIzMTkiIHgyPSIxNzMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjAyIiB5MT0iMzE5IiB4Mj0iMjAyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIzMiIgeTE9IjMxOSIgeDI9IjIzMiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNjEiIHkxPSIzMTkiIHgyPSIyNjEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjkxIiB5MT0iMzE5IiB4Mj0iMjkxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMyMCIgeTE9IjMxOSIgeDI9IjMyMCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNTAiIHkxPSIzMTkiIHgyPSIzNTAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzc5IiB5MT0iMzE5IiB4Mj0iMzc5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQwOCIgeTE9IjMxOSIgeDI9IjQwOCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MzgiIHkxPSIzMTkiIHgyPSI0MzgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDY3IiB5MT0iMzE5IiB4Mj0iNDY3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ5NyIgeTE9IjMxOSIgeDI9IjQ5NyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MjYiIHkxPSIzMTkiIHgyPSI1MjYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTU2IiB5MT0iMzE5IiB4Mj0iNTU2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU4NSIgeTE9IjMxOSIgeDI9IjU4NSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MTUiIHkxPSIzMTkiIHgyPSI2MTUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjQ0IiB5MT0iMzE5IiB4Mj0iNjQ0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY3NCIgeTE9IjMxOSIgeDI9IjY3NCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxOSIgeDI9IjY4OSIgeTI9IjMxOSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzUiIHgyPSI2ODkiIHkyPSIyNzUiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjMxIiB4Mj0iNjg5IiB5Mj0iMjMxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4NyIgeDI9IjY4OSIgeTI9IjE4NyIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDMiIHgyPSI2ODkiIHkyPSIxNDMiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTkiIHgyPSI2ODkiIHkyPSI5OSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI1NCIgeDI9IjY4OSIgeTI9IjU0Ii8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2OSw1NCA2OSwzMTkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIzMTkiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwzMTkgNjksMzE5ICIvPgo8dGV4dCB4PSI2MCIgeT0iMjc1IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoxLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjc1IDY5LDI3NSAiLz4KPHRleHQgeD0iNjAiIHk9IjIzMSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMi4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDIzMSA2OSwyMzEgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxODciIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjMuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxODcgNjksMTg3ICIvPgo8dGV4dCB4PSI2MCIgeT0iMTQzIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgo0LjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMTQzIDY5LDE0MyAiLz4KPHRleHQgeD0iNjAiIHk9Ijk5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgo1LjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsOTkgNjksOTkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSI1NCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KNi4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDU0IDY5LDU0ICIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNzAsMzIwIDY4OSwzMjAgIi8+Cjx0ZXh0IHg9Ijg0IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDAzCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9Ijg0LDMyMCA4NCwzMjUgIi8+Cjx0ZXh0IHg9IjExNCIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAwNAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIxMTQsMzIwIDExNCwzMjUgIi8+Cjx0ZXh0IHg9IjE0MyIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAwNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIxNDMsMzIwIDE0MywzMjUgIi8+Cjx0ZXh0IHg9IjE3MyIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAwNgo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIxNzMsMzIwIDE3MywzMjUgIi8+Cjx0ZXh0IHg9IjIwMiIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAwNwo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIyMDIsMzIwIDIwMiwzMjUgIi8+Cjx0ZXh0IHg9IjIzMiIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAwOAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIyMzIsMzIwIDIzMiwzMjUgIi8+Cjx0ZXh0IHg9IjI2MSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAwOQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIyNjEsMzIwIDI2MSwzMjUgIi8+Cjx0ZXh0IHg9IjI5MSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAxMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIyOTEsMzIwIDI5MSwzMjUgIi8+Cjx0ZXh0IHg9IjMyMCIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAxMQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIzMjAsMzIwIDMyMCwzMjUgIi8+Cjx0ZXh0IHg9IjM1MCIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAxMgo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIzNTAsMzIwIDM1MCwzMjUgIi8+Cjx0ZXh0IHg9IjM3OSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAxMwo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIzNzksMzIwIDM3OSwzMjUgIi8+Cjx0ZXh0IHg9IjQwOCIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAxNAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0MDgsMzIwIDQwOCwzMjUgIi8+Cjx0ZXh0IHg9IjQzOCIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAxNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0MzgsMzIwIDQzOCwzMjUgIi8+Cjx0ZXh0IHg9IjQ2NyIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAxNgo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0NjcsMzIwIDQ2NywzMjUgIi8+Cjx0ZXh0IHg9IjQ5NyIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAxNwo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0OTcsMzIwIDQ5NywzMjUgIi8+Cjx0ZXh0IHg9IjUyNiIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAxOAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1MjYsMzIwIDUyNiwzMjUgIi8+Cjx0ZXh0IHg9IjU1NiIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAxOQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1NTYsMzIwIDU1NiwzMjUgIi8+Cjx0ZXh0IHg9IjU4NSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAyMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1ODUsMzIwIDU4NSwzMjUgIi8+Cjx0ZXh0IHg9IjYxNSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAyMgo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2MTUsMzIwIDYxNSwzMjUgIi8+Cjx0ZXh0IHg9IjY0NCIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAyMwo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NDQsMzIwIDY0NCwzMjUgIi8+Cjx0ZXh0IHg9IjY3NCIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAyNAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NzQsMzIwIDY3NCwzMjUgIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiNGRjAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0MzgsMjYyICIvPgo8Y2lyY2xlIGN4PSI0MzgiIGN5PSIyNjIiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMEZGMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI4NCwyODAgIi8+CjxjaXJjbGUgY3g9Ijg0IiBjeT0iMjgwIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMEZGIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTE0LDI3NSAxNzMsMzE5IDQwOCwzMTkgIi8+CjxjaXJjbGUgY3g9IjExNCIgY3k9IjI3NSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTczIiBjeT0iMzE5IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI0MDgiIGN5PSIzMTkiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiNGRjAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIxMTQsMzE5IDE3MywzMTkgIi8+CjxjaXJjbGUgY3g9IjExNCIgY3k9IjMxOSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTczIiBjeT0iMzE5IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDBGRjAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMjAyLDMxOSAyMzIsMzE5IDI2MSwzMTkgIi8+CjxjaXJjbGUgY3g9IjIwMiIgY3k9IjMxOSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMjMyIiBjeT0iMzE5IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyNjEiIGN5PSIzMTkiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwRkYiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIzMjAsMzE5IDQwOCwyNzIgNDM4LDI0MSA0NjcsMjc0IDQ5NywzMDMgNTI2LDMwNiA1NTYsMjc1IDU4NSwyMDggNjc0LDI1NiAiLz4KPGNpcmNsZSBjeD0iMzIwIiBjeT0iMzE5IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI0MDgiIGN5PSIyNzIiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjQzOCIgY3k9IjI0MSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDY3IiBjeT0iMjc0IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI0OTciIGN5PSIzMDMiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjUyNiIgY3k9IjMwNiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNTU2IiBjeT0iMjc1IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI1ODUiIGN5PSIyMDgiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjY3NCIgY3k9IjI1NiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iI0ZGMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjI5MSwzMTkgMzIwLDE4MyAzNTAsMjIwIDQzOCwyOTQgNTI2LDI5MCAiLz4KPGNpcmNsZSBjeD0iMjkxIiBjeT0iMzE5IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIzMjAiIGN5PSIxODMiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjM1MCIgY3k9IjIyMCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDM4IiBjeT0iMjk0IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI1MjYiIGN5PSIyOTAiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMEZGMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIyOTEsODYgMzIwLDE4MCAzNTAsMjk0IDM3OSwyMjAgNDA4LDI4NiA0MzgsMjY5IDQ2NywyODUgNDk3LDIzMiA1MjYsMjQ4IDU1NiwyOTEgNTg1LDMxOSAiLz4KPGNpcmNsZSBjeD0iMjkxIiBjeT0iODYiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjMyMCIgY3k9IjE4MCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMzUwIiBjeT0iMjk0IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIzNzkiIGN5PSIyMjAiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjQwOCIgY3k9IjI4NiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDM4IiBjeT0iMjY5IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI0NjciIGN5PSIyODUiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjQ5NyIgY3k9IjIzMiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNTI2IiBjeT0iMjQ4IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI1NTYiIGN5PSIyOTEiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjU4NSIgY3k9IjMxOSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDBGRiIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9Ijg0LDMxOSA0MzgsMjczIDQ5NywzMTkgNTI2LDMxOSAiLz4KPGNpcmNsZSBjeD0iODQiIGN5PSIzMTkiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjQzOCIgY3k9IjI3MyIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDk3IiBjeT0iMzE5IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI1MjYiIGN5PSIzMTkiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiNGRjAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIyMzIsMTYwIDI5MSwxMTAgNDM4LDIzNCAiLz4KPGNpcmNsZSBjeD0iMjMyIiBjeT0iMTYwIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyOTEiIGN5PSIxMTAiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjQzOCIgY3k9IjIzNCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwRkYwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9Ijg0LDI5MiA0MzgsMjY1ICIvPgo8Y2lyY2xlIGN4PSI4NCIgY3k9IjI5MiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDM4IiBjeT0iMjY1IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMEZGIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMjAyLDI4MiAyMzIsMjc1IDI2MSwyOTggNDM4LDI5MyAiLz4KPGNpcmNsZSBjeD0iMjAyIiBjeT0iMjgyIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyMzIiIGN5PSIyNzUiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjI2MSIgY3k9IjI5OCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDM4IiBjeT0iMjkzIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjRkYwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTQzLDMxOSAiLz4KPGNpcmNsZSBjeD0iMTQzIiBjeT0iMzE5IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDBGRjAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMjYxLDMxOSAzMjAsMjMwIDM1MCwyNzUgNDM4LDI4NSAiLz4KPGNpcmNsZSBjeD0iMjYxIiBjeT0iMzE5IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIzMjAiIGN5PSIyMzAiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjM1MCIgY3k9IjI3NSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDM4IiBjeT0iMjg1IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMEZGIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTE0LDI5MCAxNDMsMjkxIDE3MywyNjIgMjAyLDI1NyAyMzIsMjk2IDI2MSwzMDEgMjkxLDMwMSAzMjAsMjg5IDM1MCwyOTQgMzc5LDMwOSA0MDgsMjg0ICIvPgo8Y2lyY2xlIGN4PSIxMTQiIGN5PSIyOTAiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjE0MyIgY3k9IjI5MSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTczIiBjeT0iMjYyIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyMDIiIGN5PSIyNTciIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjIzMiIgY3k9IjI5NiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMjYxIiBjeT0iMzAxIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyOTEiIGN5PSIzMDEiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjMyMCIgY3k9IjI4OSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMzUwIiBjeT0iMjk0IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIzNzkiIGN5PSIzMDkiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjQwOCIgY3k9IjI4NCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iI0ZGMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjExNCwyODcgMTQzLDI4MCAxNzMsMjU3IDIwMiwyOTMgMjMyLDMwMCAyNjEsMjkyIDI5MSwyODkgMzIwLDI5OCAzNTAsMzA2IDM3OSwyOTAgNDA4LDMwMiA0MzgsMjk5IDQ2NywyODQgNDk3LDI2MyA1MjYsMjg1ICIvPgo8Y2lyY2xlIGN4PSIxMTQiIGN5PSIyODciIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjE0MyIgY3k9IjI4MCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTczIiBjeT0iMjU3IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyMDIiIGN5PSIyOTMiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjIzMiIgY3k9IjMwMCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMjYxIiBjeT0iMjkyIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyOTEiIGN5PSIyODkiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjMyMCIgY3k9IjI5OCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMzUwIiBjeT0iMzA2IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIzNzkiIGN5PSIyOTAiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjQwOCIgY3k9IjMwMiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDM4IiBjeT0iMjk5IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI0NjciIGN5PSIyODQiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjQ5NyIgY3k9IjI2MyIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNTI2IiBjeT0iMjg1IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDBGRjAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTE0LDI3NSAxNzMsMjc1IDI2MSwyNTMgMjkxLDI2OCAzMjAsMTY1IDM1MCwyMzEgMzc5LDE4NyA0MzgsMzE5ICIvPgo8Y2lyY2xlIGN4PSIxMTQiIGN5PSIyNzUiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjE3MyIgY3k9IjI3NSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMjYxIiBjeT0iMjUzIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyOTEiIGN5PSIyNjgiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjMyMCIgY3k9IjE2NSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMzUwIiBjeT0iMjMxIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIzNzkiIGN5PSIxODciIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjQzOCIgY3k9IjMxOSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDBGRiIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjIzMiwyNjMgMjYxLDI1OCAyOTEsMjcxIDMyMCwyNTYgMzUwLDI4MSAzNzksMjc2IDQwOCwyNzEgNDM4LDI2NiA0NjcsMjczIDQ5NywyNDQgNTI2LDI2MSA1NTYsMjU5IDU4NSwyNTUgNjE1LDI3MiA2NDQsMjQzICIvPgo8Y2lyY2xlIGN4PSIyMzIiIGN5PSIyNjMiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjI2MSIgY3k9IjI1OCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMjkxIiBjeT0iMjcxIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIzMjAiIGN5PSIyNTYiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjM1MCIgY3k9IjI4MSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMzc5IiBjeT0iMjc2IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI0MDgiIGN5PSIyNzEiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjQzOCIgY3k9IjI2NiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDY3IiBjeT0iMjczIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI0OTciIGN5PSIyNDQiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjUyNiIgY3k9IjI2MSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNTU2IiBjeT0iMjU5IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI1ODUiIGN5PSIyNTUiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjYxNSIgY3k9IjI3MiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNjQ0IiBjeT0iMjQzIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjRkYwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMzIwLDI5MiAzNTAsMjg3IDM3OSwyOTcgNDM4LDI3NCAiLz4KPGNpcmNsZSBjeD0iMzIwIiBjeT0iMjkyIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIzNTAiIGN5PSIyODciIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjM3OSIgY3k9IjI5NyIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDM4IiBjeT0iMjc0IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDBGRjAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMjAyLDMxOSAyMzIsMzE5IDI2MSwzMTkgMjkxLDMxOSAzMjAsMzE5IDQzOCwyODcgIi8+CjxjaXJjbGUgY3g9IjIwMiIgY3k9IjMxOSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMjMyIiBjeT0iMzE5IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyNjEiIGN5PSIzMTkiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjI5MSIgY3k9IjMxOSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMzIwIiBjeT0iMzE5IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI0MzgiIGN5PSIyODciIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwRkYiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0MzgsMzE5ICIvPgo8Y2lyY2xlIGN4PSI0MzgiIGN5PSIzMTkiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiNGRjAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIzNTAsMzE5ICIvPgo8Y2lyY2xlIGN4PSIzNTAiIGN5PSIzMTkiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMEZGMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI4NCwyNTMgIi8+CjxjaXJjbGUgY3g9Ijg0IiBjeT0iMjUzIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8L3N2Zz4=)

## Discussion

The results are read against the hypotheses stated in the Introduction.

### 1. Sustained quality vs the same league-season average

The benchmark table compares each player's per-90 output with the
minutes-weighted average of the midfielder pool in the exact leagues and seasons
he played. A positive diff means the player performed above the typical
midfielder of his own competitions — the fairest test available when careers
span different leagues and eras. Players whose coverage is thin should be read
with extra caution: a handful of appearances can swing a per-90 rate sharply.

### 2. Signature trait

The head-to-head table isolates each player's defining column — defensive
actions for defenders, goal involvement and chance creation for midfielders,
shooting and conversion for attackers. If the popular memory is accurate, each
player's signature trait should rank him first or near-first on that measure
even where his overall profile is unremarkable.

### 3. Dependability and context

Minutes played separate the ever-present professionals from the match-winning
cameos, and the season-by-season, competition and club tables show where each
recorded sample sits. Because the benchmark pools are computed within the same
league and season, the comparison stays honest across very different samples —
but it also means a player with only one covered season is benchmarked against
that season alone.

### Limitations

Per-match player statistics in the Soccers database are densest for recent
seasons; earlier seasons may be underrepresented, so season-by-season charts can
show gaps that reflect coverage rather than inactivity. For players whose
recorded sample is only a few matches, per-90 rates are unstable and should not
be read as career figures. International football, where many of these
midfielders earned most of their fame, is largely absent from the extract. All
figures are archive records computed from the matches present in the database,
not official career marks.

## Conclusion

This study asked how Michael Essien's per-90 output compared with the other
retired midfielders and with the average midfielder of the same league and
season — and whether the numbers matched his reputation. The per-90 rates,
head-to-head table, benchmark ranking and season charts in the Results section
answer that question directly, within the limits of the coverage the database
provides.

The analysis is fully reproducible: every table and figure is generated from the
extracted CSVs by the Rust cells in this notebook, and the same pipeline can be
applied unchanged to any other player in the "A Look Back (Player Edition)"
series.
