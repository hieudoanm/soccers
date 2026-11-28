---
title: 'A Look Back (Player): Giovanni van Bronckhorst'
description:
  "How good were the era's most celebrated retired defenders, and what separated
  a goalscorer from a creator, a stopper from a distributor?"
author: hieudoan
date: '2026-11-28T16:06'
tags: [football, analysis, player, defender, mars, sqlite]
---

# A Look Back (Player): Giovanni van Bronckhorst

## Abstract

How good were the era's most celebrated retired defenders, and what separated a
goalscorer from a creator, a stopper from a distributor? This study answers it
for **Giovanni van Bronckhorst** — left-back, the elegant left-back — using
per-match player statistics drawn from the Soccers football database. Every rate
is expressed per 90 minutes so that longevity and cameos are not confused with
quality, and each player is benchmarked against the average defender in the same
league and season he played. All computation runs in Rust inside a `.mars`
notebook (polars + plotters — charts as inline SVG), and every table and figure
is generated from the extracted CSVs.

## Keywords

**Keywords:** football, analysis, player, defender, giovanni-van-bronckhorst,
mars, sqlite

## Table of contents

- [Abstract](#abstract)
- [Keywords](#keywords)
- [Introduction](#introduction)
- [Methods](#methods)
- [Results](#results)
  - [Coverage](#coverage)
  - [Data loading and match context](#data-loading-and-match-context)
  - [Career overview](#career-overview)
  - [Giovanni van Bronckhorst: season-by-season](#giovanni-van-bronckhorst-season-by-season)
  - [Giovanni van Bronckhorst: competitions](#giovanni-van-bronckhorst-competitions)
  - [Giovanni van Bronckhorst: clubs](#giovanni-van-bronckhorst-clubs)
  - [Giovanni van Bronckhorst: goals and assists by season](#giovanni-van-bronckhorst-goals-and-assists-by-season)
  - [Head-to-head: the retired defenders](#head-to-head-the-retired-defenders)
  - [Defensive output vs the defender average](#defensive-output-vs-the-defender-average)
  - [Benchmark comparison](#benchmark-comparison)
- [Discussion](#discussion)
- [Conclusion](#conclusion)

## Introduction

This edition of the "A Look Back (Player Edition)" series profiles 4 retired
defenders — Giovanni van Bronckhorst, Daryl Janmaat, Gregory van der Wiel,
Wesley Hoedt — whose careers defined European football across three decades.

This edition turns to **Giovanni van Bronckhorst** (left-back, the elegant
left-back) — PSV Eindhoven, Arsenal and Feyenoord's elegant left-back, a World
Cup winner in 2010 whose technique, delivery and intelligence made him one of
the Netherlands' finest full-backs. He is profiled alongside Daryl Janmaat,
Gregory van der Wiel and Wesley Hoedt.

Where a striker's record is measured in goals and a midfielder's in chances
created, every career is measured in what the numbers can and cannot prove. This
notebook focuses on the statistics that define the position and benchmarks each
player against the average defender from the same league and season — the
fairest comparison available when the careers span different leagues and eras.

The guiding question:

> **Across the matches the database covers, how did Giovanni van Bronckhorst's
> per-90 output compare with the other retired defenders and with the typical
> defender of his league and season — and did the numbers match the way he is
> remembered?**

## Introduction

**Giovanni van Bronckhorst** is PSV Eindhoven, Arsenal and Feyenoord's elegant
left-back, a World Cup winner in 2010 whose technique, delivery and intelligence
made him one of the Netherlands' finest full-backs. He is one of the retired
defenders profiled in this edition of the "A Look Back (Player Edition)" series,
alongside Daryl Janmaat, Gregory van der Wiel and Wesley Hoedt.

Career totals alone are misleading for a long career, so every rate is expressed
**per 90 minutes** and every player is benchmarked against the average defender
from the same league and season. Three hypotheses follow from the popular
narratives:

1. **Sustained quality** — the most complete player should rate above the
   defender average in the leagues and seasons he actually played, not just in
   counting stats.
2. **Signature trait** — each player's defining reputation (defensive dominance,
   passing range, goal volume, chance creation) should show up as an outlier in
   the relevant per-90 column of the head-to-head table.
3. **Dependability** — minutes played should separate the ever-present
   professionals from the match-winning cameos.

## Methods

Data were extracted from the Soccers football database (`packages/data`) as CSV
snapshots: `player` (identities and positions), `player_match_stat` (one row per
player per match), `matches` (fixture context: date, season, league, home/away,
score, team ids) and `team` (club names).

The analysis runs entirely in Rust inside the notebook: **polars** loads the
CSVs and filters the 4 players' rows; plain Rust joins match context by fixture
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
- _Defender benchmark_: for each (league, season) pool, every player whose
  `position` matches the defender profile contributes goals + assists (or
  defensive actions) and minutes; each player's benchmark is the
  minutes-weighted average of the pools in which he played — so a La Liga career
  is compared with La Liga players, a Serie A career with Serie A players.

**Coverage caveats.** The `tackles`, `rating` and `goals_conceded` columns of
`player_match_stat` are unpopulated in this extract and are not used.
Player-level coverage is densest for recent seasons; the earlier years in which
these defenders played most of their football are patchy, and international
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
patchier for the earlier years in which these defenders played most of their
football — and the international matches that made them famous are largely
absent. The coverage cell below reports, for each player, the appearances and
minutes actually recorded, so that every later table can be read against the
sample it describes. For Giovanni van Bronckhorst in particular the recorded
sample may be only a handful of matches; treat thin samples as illustrations of
the recorded games, not career measures.

### Data loading and match context

```rust

use polars::prelude::*;
use std::collections::{BTreeMap, HashMap};

// ---- column helpers: every accessor casts, nulls become zero values ----
fn col_str(df: &DataFrame, name: &str) -> Vec<String> {
    let c = df.column(name).unwrap().clone().cast(&DataType::String).unwrap();
    c.str().unwrap().iter().map(|o| o.unwrap_or("").to_string()).collect()
}
fn col_i64(df: &DataFrame, name: &str) -> Vec<i64> {
    let c = df.column(name).unwrap().clone().cast(&DataType::Int64).unwrap();
    c.i64().unwrap().iter().map(|o| o.unwrap_or(0)).collect()
}
fn col_f64(df: &DataFrame, name: &str) -> Vec<f64> {
    let c = df.column(name).unwrap().clone().cast(&DataType::Float64).unwrap();
    c.f64().unwrap().iter().map(|o| o.unwrap_or(0.0)).collect()
}

// ---- player identities from the player master table ----
let players = LazyCsvReader::new("data/player.csv")
    .finish()
    .expect("failed to open data/player.csv")
    .select([col("id"), col("name"), col("position")])
    .collect()
    .expect("collect player.csv failed");
let wanted = ["Giovanni van Bronckhorst", "Daryl Janmaat", "Gregory van der Wiel", "Wesley Hoedt"];
let short = ["Giovanni van Bronckhorst", "Daryl Janmaat", "Gregory van der Wiel", "Wesley Hoedt"];
let p_ids = col_str(&players, "id");
let p_names = col_str(&players, "name");
let pid_of = |name: &str| -> Option<String> {
    (0..players.height()).find_map(|i| (p_names[i] == name).then(|| p_ids[i].clone()))
};
let ids: Vec<String> = wanted.iter().map(|n| pid_of(n).unwrap_or_default()).collect();
for (n, id) in wanted.iter().zip(ids.iter()) {
    println!("{} -> player_id {}", n, if id.is_empty() { "NOT FOUND" } else { id });
}

// ---- per-match player statistics for the three players ----
let wanted_lf = DataFrame::new(vec![Series::new("player_id".into(), ids.clone()).into()])
    .expect("wanted ids frame")
    .lazy();
let stats = LazyCsvReader::new("data/player_match_stat.csv")
    .finish()
    .expect("failed to open data/player_match_stat.csv")
    .select([
        col("player_id"), col("match_id"), col("team_id"), col("minutes_played"),
        col("goals"), col("assists"), col("passes"), col("pass_accuracy"),
        col("interceptions"), col("duels_won"), col("duels_lost"),
        col("fouls_committed"), col("fouls_drawn"), col("yellow_cards"), col("red_cards"),
    ])
    .with_column(col("player_id").cast(DataType::String))
    .join(wanted_lf, [col("player_id")], [col("player_id")], JoinArgs::new(JoinType::Inner))
    .collect()
    .expect("filter player stats failed");
println!("player-match rows for the three players: {}", stats.height());

// ---- match context: date, season, league, score and team ids ----
let matches = LazyCsvReader::new("data/matches.csv")
    .finish()
    .expect("failed to open data/matches.csv")
    .select([
        col("id"), col("date"), col("season"), col("league"), col("country"),
        col("home"), col("away"), col("hg"), col("ag"), col("hid"), col("aid"),
    ])
    .collect()
    .expect("collect matches.csv failed");

struct MCtx {
    date: String,
    season: String,
    league: String,
    home: String,
    away: String,
    hg: i64,
    ag: i64,
    hid: String,
    aid: String,
}
let m_id = col_str(&matches, "id");
let m_date = col_str(&matches, "date");
let m_season = col_str(&matches, "season");
let m_league = col_str(&matches, "league");
let m_home = col_str(&matches, "home");
let m_away = col_str(&matches, "away");
let m_hg = col_i64(&matches, "hg");
let m_ag = col_i64(&matches, "ag");
let m_hid = col_str(&matches, "hid");
let m_aid = col_str(&matches, "aid");
let mut mmap: HashMap<String, MCtx> = HashMap::new();
for i in 0..matches.height() {
    mmap.insert(m_id[i].clone(), MCtx {
        date: m_date[i].clone(),
        season: m_season[i].clone(),
        league: m_league[i].clone(),
        home: m_home[i].clone(),
        away: m_away[i].clone(),
        hg: m_hg[i],
        ag: m_ag[i],
        hid: m_hid[i].clone(),
        aid: m_aid[i].clone(),
    });
}
println!("match context loaded: {} fixtures", mmap.len());

// ---- club names for team_id ----
let teams = LazyCsvReader::new("data/team.csv")
    .finish()
    .expect("failed to open data/team.csv")
    .select([col("id"), col("name")])
    .collect()
    .expect("collect team.csv failed");
let t_ids = col_str(&teams, "id");
let t_names = col_str(&teams, "name");
let mut tmap: HashMap<String, String> = HashMap::new();
for i in 0..teams.height() {
    tmap.insert(t_ids[i].clone(), t_names[i].clone());
}
let tname = |tid: &str| -> String {
    tmap.get(tid).cloned().unwrap_or_else(|| tid.to_string())
};

// ---- flatten to plain Rust rows; an appearance requires minutes > 0 ----
#[derive(Clone)]
struct AppRow {
    player: String,
    team: String,
    date: String,
    season: String,
    league: String,
    opponent: String,
    venue: String,
    gf: i64,
    ga: i64,
    result: String,
    minutes: i64,
    goals: i64,
    assists: i64,
    passes: i64,
    pa_wsum: f64,
    interceptions: i64,
    duels_won: i64,
    duels_lost: i64,
    fouls_committed: i64,
    fouls_drawn: i64,
    yellow: i64,
    red: i64,
}

let spid = col_str(&stats, "player_id");
let smid = col_str(&stats, "match_id");
let stid = col_str(&stats, "team_id");
let smin = col_i64(&stats, "minutes_played");
let sgoals = col_i64(&stats, "goals");
let sasts = col_i64(&stats, "assists");
let spass = col_i64(&stats, "passes");
let spa = col_f64(&stats, "pass_accuracy");
let sint = col_i64(&stats, "interceptions");
let sdw = col_i64(&stats, "duels_won");
let sdl = col_i64(&stats, "duels_lost");
let sfc = col_i64(&stats, "fouls_committed");
let sfd = col_i64(&stats, "fouls_drawn");
let syc = col_i64(&stats, "yellow_cards");
let src = col_i64(&stats, "red_cards");

let name_of = |pid: &str| -> String {
    ids.iter()
        .position(|id| id == pid)
        .map(|i| short[i].to_string())
        .unwrap_or_else(|| pid.to_string())
};

let mut rows: Vec<AppRow> = Vec::new();
let mut n_bench = 0usize;
let mut n_unresolved = 0usize;
for i in 0..stats.height() {
    if smin[i] <= 0 {
        n_bench += 1;
        continue;
    }
    let Some(ctx) = mmap.get(&smid[i]) else {
        n_unresolved += 1;
        continue;
    };
    let tid = &stid[i];
    let is_home = tid == &ctx.hid;
    let is_away = tid == &ctx.aid;
    let (gf, ga) = if is_home {
        (ctx.hg, ctx.ag)
    } else if is_away {
        (ctx.ag, ctx.hg)
    } else {
        (-1, -1)
    };
    let (opponent, venue) = if is_home {
        (ctx.away.clone(), "H".to_string())
    } else if is_away {
        (ctx.home.clone(), "A".to_string())
    } else {
        (String::new(), "?".to_string())
    };
    let result = if gf < 0 {
        String::new()
    } else if gf > ga {
        "W".to_string()
    } else if gf == ga {
        "D".to_string()
    } else {
        "L".to_string()
    };
    rows.push(AppRow {
        player: name_of(&spid[i]),
        team: tname(tid),
        date: ctx.date.clone(),
        season: ctx.season.clone(),
        league: ctx.league.clone(),
        opponent,
        venue,
        gf,
        ga,
        result,
        minutes: smin[i],
        goals: sgoals[i],
        assists: sasts[i],
        passes: spass[i],
        pa_wsum: spa[i] * spass[i] as f64,
        interceptions: sint[i],
        duels_won: sdw[i],
        duels_lost: sdl[i],
        fouls_committed: sfc[i],
        fouls_drawn: sfd[i],
        yellow: syc[i],
        red: src[i],
    });
}
rows.sort_by(|a, b| a.date.cmp(&b.date).then(a.player.cmp(&b.player)));
println!(
    "appearance rows (minutes > 0): {} | bench-listed rows skipped: {} | unresolved matches: {}",
    rows.len(), n_bench, n_unresolved
);
for n in wanted {
    let c = rows.iter().filter(|r| r.player == *n).count();
    println!("  {}: {} appearances", n, c);
}

// season ordering helper: earlier seasons first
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
fn season_key(s: &str) -> (i32, i32) {
    season_range(s).unwrap_or((0, 0))
}

// competition grouping: English divisions, European cups, everything else
fn league_group(l: &str) -> &'static str {
    match l {
        "English Premier League" => "Premier League",
        "English Championship" => "Championship",
        "English League One" => "League One",
        "English League Two" => "League Two",
        "Champions League" | "UEFA Europa League" | "UEFA Conference League" => "Europe",
        "Italian Serie A" => "Serie A",
        "Spanish La Liga" => "La Liga",
        "French Ligue 1" => "Ligue 1",
        "Champions League" => "Champions League",
        "UEFA Europa League" => "Europa League",
        _ => "Other",
    }
}

fn per90(x: i64, mins: i64) -> f64 {
    if mins > 0 {
        x as f64 * 90.0 / mins as f64
    } else {
        0.0
    }
}

// ---- defender totals per player / season / club ----
#[derive(Default, Clone)]
struct Tot {
    apps: i64,
    minutes: i64,
    goals: i64,
    assists: i64,
    passes: i64,
    pa_wsum: f64,
    interceptions: i64,
    duels_won: i64,
    duels_lost: i64,
    fouls_committed: i64,
    fouls_drawn: i64,
    yellow: i64,
    red: i64,
    clean_sheets: i64,
    conceded: i64,
}

fn add(t: &mut Tot, r: &AppRow) {
    t.apps += 1;
    t.minutes += r.minutes;
    t.goals += r.goals;
    t.assists += r.assists;
    t.passes += r.passes;
    t.pa_wsum += r.pa_wsum;
    t.interceptions += r.interceptions;
    t.duels_won += r.duels_won;
    t.duels_lost += r.duels_lost;
    t.fouls_committed += r.fouls_committed;
    t.fouls_drawn += r.fouls_drawn;
    t.yellow += r.yellow;
    t.red += r.red;
    if r.ga >= 0 {
        t.conceded += r.ga;
        if r.ga == 0 {
            t.clean_sheets += 1;
        }
    }
}

fn pass_acc(t: &Tot) -> f64 {
    if t.passes > 0 {
        t.pa_wsum / t.passes as f64
    } else {
        0.0
    }
}

fn duel_pct(t: &Tot) -> f64 {
    let d = t.duels_won + t.duels_lost;
    if d > 0 {
        t.duels_won as f64 * 100.0 / d as f64
    } else {
        0.0
    }
}
```

```text
Giovanni van Bronckhorst -> player_id 13384
Daryl Janmaat -> player_id 17270
Gregory van der Wiel -> player_id 22168
Wesley Hoedt -> player_id 14280
player-match rows for the three players: 127
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 103 | bench-listed rows skipped: 24 | unresolved matches: 0
  Giovanni van Bronckhorst: 29 appearances
  Daryl Janmaat: 32 appearances
  Gregory van der Wiel: 17 appearances
  Wesley Hoedt: 25 appearances
```

### Defensive overview

```rust

// ---- career overview: defensive totals and per-90 rates ----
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
        format!("{:.1}", per90(t.interceptions, mins)),
        format!("{:.1}", per90(t.duels_won, mins)),
        format!("{:.1}", duel_pct(t)),
        format!("{:.1}", pass_acc(t)),
        format!("{:.1}", per90(t.passes, mins)),
        format!("{:.2}", per90(t.fouls_committed, mins)),
        format!("{}.{}", t.yellow, t.red),
        t.clean_sheets.to_string(),
        t.conceded.to_string(),
    ]);
}
let headers = [
    "player", "apps", "90s", "goals", "assists", "G+A /90",
    "interceptions /90", "duels won /90", "duel win %",
    "pass acc %", "passes /90", "fouls /90", "cards (Y.R)",
    "clean sheets", "GA",
];
mars_table(&headers, &overview);
```

```text
Giovanni van Bronckhorst -> player_id 13384
Daryl Janmaat -> player_id 17270
Gregory van der Wiel -> player_id 22168
Wesley Hoedt -> player_id 14280
player-match rows for the three players: 127
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 103 | bench-listed rows skipped: 24 | unresolved matches: 0
  Giovanni van Bronckhorst: 29 appearances
  Daryl Janmaat: 32 appearances
  Gregory van der Wiel: 17 appearances
  Wesley Hoedt: 25 appearances
```

| player                   | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| ------------------------ | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Daryl Janmaat            | 32   | 29  | 2     | 4       | 0.20    | 1.1               | 1.4           | 49.4       | 73.0       | 58.8       | 1.15      | 1.0         | 4            | 62  |
| Giovanni van Bronckhorst | 29   | 27  | 0     | 1       | 0.04    | 1.0               | 1.5           | 63.5       | 77.2       | 53.6       | 2.65      | 0.0         | 13           | 20  |
| Gregory van der Wiel     | 17   | 16  | 2     | 3       | 0.32    | 1.9               | 1.1           | 45.9       | 86.4       | 71.1       | 1.15      | 0.0         | 10           | 8   |
| Wesley Hoedt             | 25   | 23  | 0     | 0       | 0.00    | 1.3               | 0.8           | 52.8       | 83.4       | 46.6       | 1.16      | 0.0         | 8            | 31  |

### Giovanni van Bronckhorst: match-by-match

```rust

// ---- Giovanni van Bronckhorst: match-by-match record ----
let pname = "Giovanni van Bronckhorst";
let mut mrows: Vec<Vec<String>> = rows
    .iter()
    .filter(|r| r.player == pname)
    .map(|r| {
        let pa = if r.passes > 0 { r.pa_wsum / r.passes as f64 } else { 0.0 };
        vec![
            r.date.clone(),
            league_group(&r.league).to_string(),
            format!("{} {}", r.venue, r.opponent),
            format!("{}-{}", r.gf, r.ga),
            r.result.clone(),
            r.minutes.to_string(),
            r.interceptions.to_string(),
            format!("{}-{}", r.duels_won, r.duels_lost),
            format!("{:.1}", pa),
            r.fouls_committed.to_string(),
            r.yellow.to_string(),
            if r.ga == 0 { "CS".to_string() } else { String::new() },
        ]
    })
    .collect();
mrows.sort_by(|a, b| a[0].cmp(&b[0]));
let headers = [
    "date", "competition", "opponent", "score", "res", "mins",
    "INT", "duels W-L", "pass %", "fouls", "Y", "CS",
];
mars_table(&headers, &mrows);
```

```text
Giovanni van Bronckhorst -> player_id 13384
Daryl Janmaat -> player_id 17270
Gregory van der Wiel -> player_id 22168
Wesley Hoedt -> player_id 14280
player-match rows for the three players: 127
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 103 | bench-listed rows skipped: 24 | unresolved matches: 0
  Giovanni van Bronckhorst: 29 appearances
  Daryl Janmaat: 32 appearances
  Gregory van der Wiel: 17 appearances
  Wesley Hoedt: 25 appearances
```

| player                   | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| ------------------------ | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Daryl Janmaat            | 32   | 29  | 2     | 4       | 0.20    | 1.1               | 1.4           | 49.4       | 73.0       | 58.8       | 1.15      | 1.0         | 4            | 62  |
| Giovanni van Bronckhorst | 29   | 27  | 0     | 1       | 0.04    | 1.0               | 1.5           | 63.5       | 77.2       | 53.6       | 2.65      | 0.0         | 13           | 20  |
| Gregory van der Wiel     | 17   | 16  | 2     | 3       | 0.32    | 1.9               | 1.1           | 45.9       | 86.4       | 71.1       | 1.15      | 0.0         | 10           | 8   |
| Wesley Hoedt             | 25   | 23  | 0     | 0       | 0.00    | 1.3               | 0.8           | 52.8       | 83.4       | 46.6       | 1.16      | 0.0         | 8            | 31  |

| date       | competition | opponent              | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | --------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2004-10-16 | La Liga     | A Espanyol            | 1-0   | W   | 90   | 0   | 1-1       | 66.0   | 3     | 0   | CS  |
| 2004-10-24 | La Liga     | H Osasuna             | 3-0   | W   | 90   | 1   | 1-1       | 63.2   | 2     | 0   | CS  |
| 2004-12-04 | La Liga     | H Malaga              | 4-0   | W   | 74   | 1   | 0-0       | 77.8   | 0     | 0   | CS  |
| 2004-12-11 | La Liga     | A Albacete            | 2-1   | W   | 90   | 1   | 1-0       | 62.7   | 4     | 0   |     |
| 2004-12-21 | La Liga     | H Levante             | 2-1   | W   | 90   | 0   | 0-2       | 71.4   | 4     | 0   |     |
| 2005-04-17 | La Liga     | H Getafe              | 2-0   | W   | 90   | 2   | 3-1       | 76.8   | 1     | 0   | CS  |
| 2005-05-01 | La Liga     | H Albacete            | 2-0   | W   | 90   | 2   | 2-0       | 86.7   | 1     | 0   | CS  |
| 2005-10-01 | La Liga     | H Real Zaragoza       | 2-2   | D   | 90   | 1   | 4-2       | 71.8   | 4     | 0   |     |
| 2005-11-19 | La Liga     | A Real Madrid         | 3-0   | W   | 90   | 3   | 1-1       | 71.2   | 1     | 0   | CS  |
| 2005-12-17 | La Liga     | A Cadiz               | 3-1   | W   | 90   | 1   | 2-2       | 57.1   | 7     | 0   |     |
| 2006-01-07 | La Liga     | A Espanyol            | 2-1   | W   | 90   | 1   | 3-2       | 70.0   | 3     | 0   |     |
| 2006-01-15 | La Liga     | H Athletic Club       | 2-1   | W   | 90   | 1   | 1-1       | 60.3   | 3     | 0   |     |
| 2006-08-28 | La Liga     | A Celta Vigo          | 3-2   | W   | 90   | 1   | 0-0       | 88.0   | 2     | 0   |     |
| 2006-09-24 | La Liga     | H Valencia            | 1-1   | D   | 90   | 0   | 2-0       | 84.9   | 1     | 0   |     |
| 2006-09-30 | La Liga     | A Athletic Club       | 3-1   | W   | 90   | 1   | 3-1       | 91.1   | 2     | 0   |     |
| 2006-11-04 | La Liga     | A La Coruna           | 1-1   | D   | 82   | 0   | 1-3       | 81.1   | 3     | 0   |     |
| 2007-02-25 | La Liga     | H Athletic Club       | 3-0   | W   | 90   | 0   | 1-0       | 84.8   | 1     | 0   | CS  |
| 2007-03-03 | La Liga     | A Sevilla             | 1-2   | L   | 45   | 0   | 2-1       | 89.4   | 1     | 0   |     |
| 2007-03-17 | La Liga     | A Recreativo Huelva   | 4-0   | W   | 87   | 0   | 0-0       | 95.0   | 0     | 0   | CS  |
| 2007-03-31 | La Liga     | H La Coruna           | 2-1   | W   | 91   | 0   | 4-1       | 82.8   | 2     | 0   |     |
| 2007-04-07 | La Liga     | A Real Zaragoza       | 0-1   | L   | 71   | 2   | 1-0       | 66.7   | 0     | 0   |     |
| 2007-04-15 | La Liga     | H Mallorca            | 1-0   | W   | 90   | 2   | 2-1       | 90.3   | 3     | 0   | CS  |
| 2007-04-29 | La Liga     | H Levante             | 1-0   | W   | 61   | 1   | 0-0       | 65.7   | 2     | 0   | CS  |
| 2007-05-05 | La Liga     | A Real Sociedad       | 2-0   | W   | 90   | 2   | 2-0       | 73.2   | 4     | 0   | CS  |
| 2007-05-13 | La Liga     | H Real Betis          | 1-1   | D   | 90   | 0   | 0-0       | 67.9   | 6     | 0   |     |
| 2007-05-20 | La Liga     | A Atlético Madrid     | 6-0   | W   | 90   | 2   | 1-1       | 84.7   | 3     | 0   | CS  |
| 2007-05-26 | La Liga     | H Getafe              | 1-0   | W   | 90   | 3   | 1-1       | 78.0   | 1     | 0   | CS  |
| 2007-06-09 | La Liga     | H Espanyol            | 2-2   | D   | 45   | 0   | 0-0       | 58.3   | 6     | 0   |     |
| 2007-06-17 | La Liga     | A Gimnàstic Tarragona | 5-1   | W   | 90   | 0   | 1-1       | 88.0   | 2     | 0   |     |

### Giovanni van Bronckhorst: season-by-season

```rust

// ---- Giovanni van Bronckhorst: season-by-season defensive record ----
let pname = "Giovanni van Bronckhorst";
let mut by_season: BTreeMap<String, Tot> = BTreeMap::new();
let mut season_comp: BTreeMap<String, String> = BTreeMap::new();
for r in rows.iter().filter(|r| r.player == pname) {
    add(by_season.entry(r.season.clone()).or_default(), r);
    season_comp
        .entry(r.season.clone())
        .or_insert_with(|| league_group(&r.league).to_string());
}
let mut seasons: Vec<String> = by_season.keys().cloned().collect();
seasons.sort_by_key(|s| season_key(s));
let mut srows: Vec<Vec<String>> = Vec::new();
for s in &seasons {
    let t = &by_season[s];
    let mins = t.minutes;
    let comp = season_comp.get(s).cloned().unwrap_or_default();
    srows.push(vec![
        s.clone(),
        comp,
        t.apps.to_string(),
        format!("{:.0}", mins as f64 / 90.0),
        format!("{:.1}", per90(t.interceptions, mins)),
        format!("{:.1}", per90(t.duels_won, mins)),
        format!("{:.1}", duel_pct(t)),
        format!("{:.1}", pass_acc(t)),
        format!("{:.1}", per90(t.passes, mins)),
        format!("{:.2}", per90(t.fouls_committed, mins)),
        t.clean_sheets.to_string(),
        t.conceded.to_string(),
    ]);
}
let sheaders = [
    "season", "competition", "apps", "90s", "INT /90", "duels won /90",
    "duel win %", "pass acc %", "passes /90", "fouls /90", "CS", "GA",
];
mars_table(&sheaders, &srows);
```

```text
Giovanni van Bronckhorst -> player_id 13384
Daryl Janmaat -> player_id 17270
Gregory van der Wiel -> player_id 22168
Wesley Hoedt -> player_id 14280
player-match rows for the three players: 127
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 103 | bench-listed rows skipped: 24 | unresolved matches: 0
  Giovanni van Bronckhorst: 29 appearances
  Daryl Janmaat: 32 appearances
  Gregory van der Wiel: 17 appearances
  Wesley Hoedt: 25 appearances
```

| player                   | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| ------------------------ | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Daryl Janmaat            | 32   | 29  | 2     | 4       | 0.20    | 1.1               | 1.4           | 49.4       | 73.0       | 58.8       | 1.15      | 1.0         | 4            | 62  |
| Giovanni van Bronckhorst | 29   | 27  | 0     | 1       | 0.04    | 1.0               | 1.5           | 63.5       | 77.2       | 53.6       | 2.65      | 0.0         | 13           | 20  |
| Gregory van der Wiel     | 17   | 16  | 2     | 3       | 0.32    | 1.9               | 1.1           | 45.9       | 86.4       | 71.1       | 1.15      | 0.0         | 10           | 8   |
| Wesley Hoedt             | 25   | 23  | 0     | 0       | 0.00    | 1.3               | 0.8           | 52.8       | 83.4       | 46.6       | 1.16      | 0.0         | 8            | 31  |

| date       | competition | opponent              | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | --------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2004-10-16 | La Liga     | A Espanyol            | 1-0   | W   | 90   | 0   | 1-1       | 66.0   | 3     | 0   | CS  |
| 2004-10-24 | La Liga     | H Osasuna             | 3-0   | W   | 90   | 1   | 1-1       | 63.2   | 2     | 0   | CS  |
| 2004-12-04 | La Liga     | H Malaga              | 4-0   | W   | 74   | 1   | 0-0       | 77.8   | 0     | 0   | CS  |
| 2004-12-11 | La Liga     | A Albacete            | 2-1   | W   | 90   | 1   | 1-0       | 62.7   | 4     | 0   |     |
| 2004-12-21 | La Liga     | H Levante             | 2-1   | W   | 90   | 0   | 0-2       | 71.4   | 4     | 0   |     |
| 2005-04-17 | La Liga     | H Getafe              | 2-0   | W   | 90   | 2   | 3-1       | 76.8   | 1     | 0   | CS  |
| 2005-05-01 | La Liga     | H Albacete            | 2-0   | W   | 90   | 2   | 2-0       | 86.7   | 1     | 0   | CS  |
| 2005-10-01 | La Liga     | H Real Zaragoza       | 2-2   | D   | 90   | 1   | 4-2       | 71.8   | 4     | 0   |     |
| 2005-11-19 | La Liga     | A Real Madrid         | 3-0   | W   | 90   | 3   | 1-1       | 71.2   | 1     | 0   | CS  |
| 2005-12-17 | La Liga     | A Cadiz               | 3-1   | W   | 90   | 1   | 2-2       | 57.1   | 7     | 0   |     |
| 2006-01-07 | La Liga     | A Espanyol            | 2-1   | W   | 90   | 1   | 3-2       | 70.0   | 3     | 0   |     |
| 2006-01-15 | La Liga     | H Athletic Club       | 2-1   | W   | 90   | 1   | 1-1       | 60.3   | 3     | 0   |     |
| 2006-08-28 | La Liga     | A Celta Vigo          | 3-2   | W   | 90   | 1   | 0-0       | 88.0   | 2     | 0   |     |
| 2006-09-24 | La Liga     | H Valencia            | 1-1   | D   | 90   | 0   | 2-0       | 84.9   | 1     | 0   |     |
| 2006-09-30 | La Liga     | A Athletic Club       | 3-1   | W   | 90   | 1   | 3-1       | 91.1   | 2     | 0   |     |
| 2006-11-04 | La Liga     | A La Coruna           | 1-1   | D   | 82   | 0   | 1-3       | 81.1   | 3     | 0   |     |
| 2007-02-25 | La Liga     | H Athletic Club       | 3-0   | W   | 90   | 0   | 1-0       | 84.8   | 1     | 0   | CS  |
| 2007-03-03 | La Liga     | A Sevilla             | 1-2   | L   | 45   | 0   | 2-1       | 89.4   | 1     | 0   |     |
| 2007-03-17 | La Liga     | A Recreativo Huelva   | 4-0   | W   | 87   | 0   | 0-0       | 95.0   | 0     | 0   | CS  |
| 2007-03-31 | La Liga     | H La Coruna           | 2-1   | W   | 91   | 0   | 4-1       | 82.8   | 2     | 0   |     |
| 2007-04-07 | La Liga     | A Real Zaragoza       | 0-1   | L   | 71   | 2   | 1-0       | 66.7   | 0     | 0   |     |
| 2007-04-15 | La Liga     | H Mallorca            | 1-0   | W   | 90   | 2   | 2-1       | 90.3   | 3     | 0   | CS  |
| 2007-04-29 | La Liga     | H Levante             | 1-0   | W   | 61   | 1   | 0-0       | 65.7   | 2     | 0   | CS  |
| 2007-05-05 | La Liga     | A Real Sociedad       | 2-0   | W   | 90   | 2   | 2-0       | 73.2   | 4     | 0   | CS  |
| 2007-05-13 | La Liga     | H Real Betis          | 1-1   | D   | 90   | 0   | 0-0       | 67.9   | 6     | 0   |     |
| 2007-05-20 | La Liga     | A Atlético Madrid     | 6-0   | W   | 90   | 2   | 1-1       | 84.7   | 3     | 0   | CS  |
| 2007-05-26 | La Liga     | H Getafe              | 1-0   | W   | 90   | 3   | 1-1       | 78.0   | 1     | 0   | CS  |
| 2007-06-09 | La Liga     | H Espanyol            | 2-2   | D   | 45   | 0   | 0-0       | 58.3   | 6     | 0   |     |
| 2007-06-17 | La Liga     | A Gimnàstic Tarragona | 5-1   | W   | 90   | 0   | 1-1       | 88.0   | 2     | 0   |     |

| season | competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2004   | La Liga     | 7    | 7   | 1.0     | 1.2           | 61.5       | 71.7       | 50.3       | 2.20      | 5   | 2   |
| 2005   | La Liga     | 5    | 5   | 1.4     | 2.2           | 57.9       | 66.0       | 48.2       | 3.60      | 1   | 5   |
| 2006   | La Liga     | 17   | 15  | 0.9     | 1.4           | 67.7       | 82.4       | 56.9       | 2.54      | 7   | 13  |

### Giovanni van Bronckhorst: competitions

```rust

// ---- Giovanni van Bronckhorst: output by competition ----
let pname = "Giovanni van Bronckhorst";
let mut by_comp: BTreeMap<String, Tot> = BTreeMap::new();
for r in rows.iter().filter(|r| r.player == pname) {
    add(by_comp.entry(league_group(&r.league).to_string()).or_default(), r);
}
let mut lrows: Vec<Vec<String>> = Vec::new();
for (comp, t) in &by_comp {
    let mins = t.minutes;
    lrows.push(vec![
        comp.clone(),
        t.apps.to_string(),
        format!("{:.0}", mins as f64 / 90.0),
        format!("{:.1}", per90(t.interceptions, mins)),
        format!("{:.1}", per90(t.duels_won, mins)),
        format!("{:.1}", duel_pct(t)),
        format!("{:.1}", pass_acc(t)),
        t.clean_sheets.to_string(),
        t.conceded.to_string(),
    ]);
}
let lheaders = [
    "competition", "apps", "90s", "INT /90", "duels won /90",
    "duel win %", "pass acc %", "CS", "GA",
];
mars_table(&lheaders, &lrows);
```

```text
Giovanni van Bronckhorst -> player_id 13384
Daryl Janmaat -> player_id 17270
Gregory van der Wiel -> player_id 22168
Wesley Hoedt -> player_id 14280
player-match rows for the three players: 127
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 103 | bench-listed rows skipped: 24 | unresolved matches: 0
  Giovanni van Bronckhorst: 29 appearances
  Daryl Janmaat: 32 appearances
  Gregory van der Wiel: 17 appearances
  Wesley Hoedt: 25 appearances
```

| player                   | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| ------------------------ | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Daryl Janmaat            | 32   | 29  | 2     | 4       | 0.20    | 1.1               | 1.4           | 49.4       | 73.0       | 58.8       | 1.15      | 1.0         | 4            | 62  |
| Giovanni van Bronckhorst | 29   | 27  | 0     | 1       | 0.04    | 1.0               | 1.5           | 63.5       | 77.2       | 53.6       | 2.65      | 0.0         | 13           | 20  |
| Gregory van der Wiel     | 17   | 16  | 2     | 3       | 0.32    | 1.9               | 1.1           | 45.9       | 86.4       | 71.1       | 1.15      | 0.0         | 10           | 8   |
| Wesley Hoedt             | 25   | 23  | 0     | 0       | 0.00    | 1.3               | 0.8           | 52.8       | 83.4       | 46.6       | 1.16      | 0.0         | 8            | 31  |

| date       | competition | opponent              | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | --------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2004-10-16 | La Liga     | A Espanyol            | 1-0   | W   | 90   | 0   | 1-1       | 66.0   | 3     | 0   | CS  |
| 2004-10-24 | La Liga     | H Osasuna             | 3-0   | W   | 90   | 1   | 1-1       | 63.2   | 2     | 0   | CS  |
| 2004-12-04 | La Liga     | H Malaga              | 4-0   | W   | 74   | 1   | 0-0       | 77.8   | 0     | 0   | CS  |
| 2004-12-11 | La Liga     | A Albacete            | 2-1   | W   | 90   | 1   | 1-0       | 62.7   | 4     | 0   |     |
| 2004-12-21 | La Liga     | H Levante             | 2-1   | W   | 90   | 0   | 0-2       | 71.4   | 4     | 0   |     |
| 2005-04-17 | La Liga     | H Getafe              | 2-0   | W   | 90   | 2   | 3-1       | 76.8   | 1     | 0   | CS  |
| 2005-05-01 | La Liga     | H Albacete            | 2-0   | W   | 90   | 2   | 2-0       | 86.7   | 1     | 0   | CS  |
| 2005-10-01 | La Liga     | H Real Zaragoza       | 2-2   | D   | 90   | 1   | 4-2       | 71.8   | 4     | 0   |     |
| 2005-11-19 | La Liga     | A Real Madrid         | 3-0   | W   | 90   | 3   | 1-1       | 71.2   | 1     | 0   | CS  |
| 2005-12-17 | La Liga     | A Cadiz               | 3-1   | W   | 90   | 1   | 2-2       | 57.1   | 7     | 0   |     |
| 2006-01-07 | La Liga     | A Espanyol            | 2-1   | W   | 90   | 1   | 3-2       | 70.0   | 3     | 0   |     |
| 2006-01-15 | La Liga     | H Athletic Club       | 2-1   | W   | 90   | 1   | 1-1       | 60.3   | 3     | 0   |     |
| 2006-08-28 | La Liga     | A Celta Vigo          | 3-2   | W   | 90   | 1   | 0-0       | 88.0   | 2     | 0   |     |
| 2006-09-24 | La Liga     | H Valencia            | 1-1   | D   | 90   | 0   | 2-0       | 84.9   | 1     | 0   |     |
| 2006-09-30 | La Liga     | A Athletic Club       | 3-1   | W   | 90   | 1   | 3-1       | 91.1   | 2     | 0   |     |
| 2006-11-04 | La Liga     | A La Coruna           | 1-1   | D   | 82   | 0   | 1-3       | 81.1   | 3     | 0   |     |
| 2007-02-25 | La Liga     | H Athletic Club       | 3-0   | W   | 90   | 0   | 1-0       | 84.8   | 1     | 0   | CS  |
| 2007-03-03 | La Liga     | A Sevilla             | 1-2   | L   | 45   | 0   | 2-1       | 89.4   | 1     | 0   |     |
| 2007-03-17 | La Liga     | A Recreativo Huelva   | 4-0   | W   | 87   | 0   | 0-0       | 95.0   | 0     | 0   | CS  |
| 2007-03-31 | La Liga     | H La Coruna           | 2-1   | W   | 91   | 0   | 4-1       | 82.8   | 2     | 0   |     |
| 2007-04-07 | La Liga     | A Real Zaragoza       | 0-1   | L   | 71   | 2   | 1-0       | 66.7   | 0     | 0   |     |
| 2007-04-15 | La Liga     | H Mallorca            | 1-0   | W   | 90   | 2   | 2-1       | 90.3   | 3     | 0   | CS  |
| 2007-04-29 | La Liga     | H Levante             | 1-0   | W   | 61   | 1   | 0-0       | 65.7   | 2     | 0   | CS  |
| 2007-05-05 | La Liga     | A Real Sociedad       | 2-0   | W   | 90   | 2   | 2-0       | 73.2   | 4     | 0   | CS  |
| 2007-05-13 | La Liga     | H Real Betis          | 1-1   | D   | 90   | 0   | 0-0       | 67.9   | 6     | 0   |     |
| 2007-05-20 | La Liga     | A Atlético Madrid     | 6-0   | W   | 90   | 2   | 1-1       | 84.7   | 3     | 0   | CS  |
| 2007-05-26 | La Liga     | H Getafe              | 1-0   | W   | 90   | 3   | 1-1       | 78.0   | 1     | 0   | CS  |
| 2007-06-09 | La Liga     | H Espanyol            | 2-2   | D   | 45   | 0   | 0-0       | 58.3   | 6     | 0   |     |
| 2007-06-17 | La Liga     | A Gimnàstic Tarragona | 5-1   | W   | 90   | 0   | 1-1       | 88.0   | 2     | 0   |     |

| season | competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2004   | La Liga     | 7    | 7   | 1.0     | 1.2           | 61.5       | 71.7       | 50.3       | 2.20      | 5   | 2   |
| 2005   | La Liga     | 5    | 5   | 1.4     | 2.2           | 57.9       | 66.0       | 48.2       | 3.60      | 1   | 5   |
| 2006   | La Liga     | 17   | 15  | 0.9     | 1.4           | 67.7       | 82.4       | 56.9       | 2.54      | 7   | 13  |

| competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| La Liga     | 29   | 27  | 1.0     | 1.5           | 63.5       | 77.2       | 13  | 20  |

### Giovanni van Bronckhorst: clubs

```rust

// ---- Giovanni van Bronckhorst: clubs ----
let pname = "Giovanni van Bronckhorst";
let mut by_team: BTreeMap<String, Tot> = BTreeMap::new();
for r in rows.iter().filter(|r| r.player == pname && !r.team.is_empty()) {
    add(by_team.entry(r.team.clone()).or_default(), r);
}
let apps_total: i64 = by_team.values().map(|t| t.apps).sum();
let mut clubs: Vec<(String, Tot)> = by_team
    .into_iter()
    .filter(|(_, t)| t.apps * 10 >= apps_total)
    .collect();
clubs.sort_by(|a, b| b.1.apps.cmp(&a.1.apps).then(a.0.cmp(&b.0)));
let mut crows: Vec<Vec<String>> = Vec::new();
for (team, t) in &clubs {
    let mins = t.minutes;
    crows.push(vec![
        team.clone(),
        t.apps.to_string(),
        format!("{:.0}", mins as f64 / 90.0),
        format!("{:.1}", per90(t.interceptions, mins)),
        format!("{:.1}", per90(t.duels_won, mins)),
        format!("{:.1}", pass_acc(t)),
        t.clean_sheets.to_string(),
    ]);
}
let cheaders = [
    "club", "apps", "90s", "INT /90", "duels won /90", "pass acc %", "CS",
];
mars_table(&cheaders, &crows);
```

```text
Giovanni van Bronckhorst -> player_id 13384
Daryl Janmaat -> player_id 17270
Gregory van der Wiel -> player_id 22168
Wesley Hoedt -> player_id 14280
player-match rows for the three players: 127
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 103 | bench-listed rows skipped: 24 | unresolved matches: 0
  Giovanni van Bronckhorst: 29 appearances
  Daryl Janmaat: 32 appearances
  Gregory van der Wiel: 17 appearances
  Wesley Hoedt: 25 appearances
```

| player                   | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| ------------------------ | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Daryl Janmaat            | 32   | 29  | 2     | 4       | 0.20    | 1.1               | 1.4           | 49.4       | 73.0       | 58.8       | 1.15      | 1.0         | 4            | 62  |
| Giovanni van Bronckhorst | 29   | 27  | 0     | 1       | 0.04    | 1.0               | 1.5           | 63.5       | 77.2       | 53.6       | 2.65      | 0.0         | 13           | 20  |
| Gregory van der Wiel     | 17   | 16  | 2     | 3       | 0.32    | 1.9               | 1.1           | 45.9       | 86.4       | 71.1       | 1.15      | 0.0         | 10           | 8   |
| Wesley Hoedt             | 25   | 23  | 0     | 0       | 0.00    | 1.3               | 0.8           | 52.8       | 83.4       | 46.6       | 1.16      | 0.0         | 8            | 31  |

| date       | competition | opponent              | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | --------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2004-10-16 | La Liga     | A Espanyol            | 1-0   | W   | 90   | 0   | 1-1       | 66.0   | 3     | 0   | CS  |
| 2004-10-24 | La Liga     | H Osasuna             | 3-0   | W   | 90   | 1   | 1-1       | 63.2   | 2     | 0   | CS  |
| 2004-12-04 | La Liga     | H Malaga              | 4-0   | W   | 74   | 1   | 0-0       | 77.8   | 0     | 0   | CS  |
| 2004-12-11 | La Liga     | A Albacete            | 2-1   | W   | 90   | 1   | 1-0       | 62.7   | 4     | 0   |     |
| 2004-12-21 | La Liga     | H Levante             | 2-1   | W   | 90   | 0   | 0-2       | 71.4   | 4     | 0   |     |
| 2005-04-17 | La Liga     | H Getafe              | 2-0   | W   | 90   | 2   | 3-1       | 76.8   | 1     | 0   | CS  |
| 2005-05-01 | La Liga     | H Albacete            | 2-0   | W   | 90   | 2   | 2-0       | 86.7   | 1     | 0   | CS  |
| 2005-10-01 | La Liga     | H Real Zaragoza       | 2-2   | D   | 90   | 1   | 4-2       | 71.8   | 4     | 0   |     |
| 2005-11-19 | La Liga     | A Real Madrid         | 3-0   | W   | 90   | 3   | 1-1       | 71.2   | 1     | 0   | CS  |
| 2005-12-17 | La Liga     | A Cadiz               | 3-1   | W   | 90   | 1   | 2-2       | 57.1   | 7     | 0   |     |
| 2006-01-07 | La Liga     | A Espanyol            | 2-1   | W   | 90   | 1   | 3-2       | 70.0   | 3     | 0   |     |
| 2006-01-15 | La Liga     | H Athletic Club       | 2-1   | W   | 90   | 1   | 1-1       | 60.3   | 3     | 0   |     |
| 2006-08-28 | La Liga     | A Celta Vigo          | 3-2   | W   | 90   | 1   | 0-0       | 88.0   | 2     | 0   |     |
| 2006-09-24 | La Liga     | H Valencia            | 1-1   | D   | 90   | 0   | 2-0       | 84.9   | 1     | 0   |     |
| 2006-09-30 | La Liga     | A Athletic Club       | 3-1   | W   | 90   | 1   | 3-1       | 91.1   | 2     | 0   |     |
| 2006-11-04 | La Liga     | A La Coruna           | 1-1   | D   | 82   | 0   | 1-3       | 81.1   | 3     | 0   |     |
| 2007-02-25 | La Liga     | H Athletic Club       | 3-0   | W   | 90   | 0   | 1-0       | 84.8   | 1     | 0   | CS  |
| 2007-03-03 | La Liga     | A Sevilla             | 1-2   | L   | 45   | 0   | 2-1       | 89.4   | 1     | 0   |     |
| 2007-03-17 | La Liga     | A Recreativo Huelva   | 4-0   | W   | 87   | 0   | 0-0       | 95.0   | 0     | 0   | CS  |
| 2007-03-31 | La Liga     | H La Coruna           | 2-1   | W   | 91   | 0   | 4-1       | 82.8   | 2     | 0   |     |
| 2007-04-07 | La Liga     | A Real Zaragoza       | 0-1   | L   | 71   | 2   | 1-0       | 66.7   | 0     | 0   |     |
| 2007-04-15 | La Liga     | H Mallorca            | 1-0   | W   | 90   | 2   | 2-1       | 90.3   | 3     | 0   | CS  |
| 2007-04-29 | La Liga     | H Levante             | 1-0   | W   | 61   | 1   | 0-0       | 65.7   | 2     | 0   | CS  |
| 2007-05-05 | La Liga     | A Real Sociedad       | 2-0   | W   | 90   | 2   | 2-0       | 73.2   | 4     | 0   | CS  |
| 2007-05-13 | La Liga     | H Real Betis          | 1-1   | D   | 90   | 0   | 0-0       | 67.9   | 6     | 0   |     |
| 2007-05-20 | La Liga     | A Atlético Madrid     | 6-0   | W   | 90   | 2   | 1-1       | 84.7   | 3     | 0   | CS  |
| 2007-05-26 | La Liga     | H Getafe              | 1-0   | W   | 90   | 3   | 1-1       | 78.0   | 1     | 0   | CS  |
| 2007-06-09 | La Liga     | H Espanyol            | 2-2   | D   | 45   | 0   | 0-0       | 58.3   | 6     | 0   |     |
| 2007-06-17 | La Liga     | A Gimnàstic Tarragona | 5-1   | W   | 90   | 0   | 1-1       | 88.0   | 2     | 0   |     |

| season | competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2004   | La Liga     | 7    | 7   | 1.0     | 1.2           | 61.5       | 71.7       | 50.3       | 2.20      | 5   | 2   |
| 2005   | La Liga     | 5    | 5   | 1.4     | 2.2           | 57.9       | 66.0       | 48.2       | 3.60      | 1   | 5   |
| 2006   | La Liga     | 17   | 15  | 0.9     | 1.4           | 67.7       | 82.4       | 56.9       | 2.54      | 7   | 13  |

| competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| La Liga     | 29   | 27  | 1.0     | 1.5           | 63.5       | 77.2       | 13  | 20  |

| club      | apps | 90s | INT /90 | duels won /90 | pass acc % | CS  |
| --------- | ---- | --- | ------- | ------------- | ---------- | --- |
| Barcelona | 29   | 27  | 1.0     | 1.5           | 77.2       | 13  |

### Head-to-head: the retired defenders

```rust

// ---- head-to-head: the three defenders, per 90 ----
let mut comp: Vec<Vec<String>> = Vec::new();
for (name, t) in &career {
    let mins = t.minutes;
    comp.push(vec![
        name.clone(),
        t.apps.to_string(),
        format!("{:.0}", mins as f64 / 90.0),
        format!("{:.1}", per90(t.interceptions, mins)),
        format!("{:.1}", per90(t.duels_won, mins)),
        format!("{:.1}", duel_pct(t)),
        format!("{:.1}", pass_acc(t)),
        format!("{:.1}", per90(t.passes, mins)),
        format!("{:.2}", per90(t.fouls_committed, mins)),
        format!("{}.{}", t.yellow, t.red),
        t.clean_sheets.to_string(),
        t.conceded.to_string(),
    ]);
}
let comp_headers = [
    "player", "apps", "90s", "INT /90", "duels won /90", "duel win %",
    "pass acc %", "passes /90", "fouls /90", "cards (Y.R)", "CS", "GA",
];
mars_table(&comp_headers, &comp);
```

```text
Giovanni van Bronckhorst -> player_id 13384
Daryl Janmaat -> player_id 17270
Gregory van der Wiel -> player_id 22168
Wesley Hoedt -> player_id 14280
player-match rows for the three players: 127
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 103 | bench-listed rows skipped: 24 | unresolved matches: 0
  Giovanni van Bronckhorst: 29 appearances
  Daryl Janmaat: 32 appearances
  Gregory van der Wiel: 17 appearances
  Wesley Hoedt: 25 appearances
```

| player                   | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| ------------------------ | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Daryl Janmaat            | 32   | 29  | 2     | 4       | 0.20    | 1.1               | 1.4           | 49.4       | 73.0       | 58.8       | 1.15      | 1.0         | 4            | 62  |
| Giovanni van Bronckhorst | 29   | 27  | 0     | 1       | 0.04    | 1.0               | 1.5           | 63.5       | 77.2       | 53.6       | 2.65      | 0.0         | 13           | 20  |
| Gregory van der Wiel     | 17   | 16  | 2     | 3       | 0.32    | 1.9               | 1.1           | 45.9       | 86.4       | 71.1       | 1.15      | 0.0         | 10           | 8   |
| Wesley Hoedt             | 25   | 23  | 0     | 0       | 0.00    | 1.3               | 0.8           | 52.8       | 83.4       | 46.6       | 1.16      | 0.0         | 8            | 31  |

| date       | competition | opponent              | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | --------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2004-10-16 | La Liga     | A Espanyol            | 1-0   | W   | 90   | 0   | 1-1       | 66.0   | 3     | 0   | CS  |
| 2004-10-24 | La Liga     | H Osasuna             | 3-0   | W   | 90   | 1   | 1-1       | 63.2   | 2     | 0   | CS  |
| 2004-12-04 | La Liga     | H Malaga              | 4-0   | W   | 74   | 1   | 0-0       | 77.8   | 0     | 0   | CS  |
| 2004-12-11 | La Liga     | A Albacete            | 2-1   | W   | 90   | 1   | 1-0       | 62.7   | 4     | 0   |     |
| 2004-12-21 | La Liga     | H Levante             | 2-1   | W   | 90   | 0   | 0-2       | 71.4   | 4     | 0   |     |
| 2005-04-17 | La Liga     | H Getafe              | 2-0   | W   | 90   | 2   | 3-1       | 76.8   | 1     | 0   | CS  |
| 2005-05-01 | La Liga     | H Albacete            | 2-0   | W   | 90   | 2   | 2-0       | 86.7   | 1     | 0   | CS  |
| 2005-10-01 | La Liga     | H Real Zaragoza       | 2-2   | D   | 90   | 1   | 4-2       | 71.8   | 4     | 0   |     |
| 2005-11-19 | La Liga     | A Real Madrid         | 3-0   | W   | 90   | 3   | 1-1       | 71.2   | 1     | 0   | CS  |
| 2005-12-17 | La Liga     | A Cadiz               | 3-1   | W   | 90   | 1   | 2-2       | 57.1   | 7     | 0   |     |
| 2006-01-07 | La Liga     | A Espanyol            | 2-1   | W   | 90   | 1   | 3-2       | 70.0   | 3     | 0   |     |
| 2006-01-15 | La Liga     | H Athletic Club       | 2-1   | W   | 90   | 1   | 1-1       | 60.3   | 3     | 0   |     |
| 2006-08-28 | La Liga     | A Celta Vigo          | 3-2   | W   | 90   | 1   | 0-0       | 88.0   | 2     | 0   |     |
| 2006-09-24 | La Liga     | H Valencia            | 1-1   | D   | 90   | 0   | 2-0       | 84.9   | 1     | 0   |     |
| 2006-09-30 | La Liga     | A Athletic Club       | 3-1   | W   | 90   | 1   | 3-1       | 91.1   | 2     | 0   |     |
| 2006-11-04 | La Liga     | A La Coruna           | 1-1   | D   | 82   | 0   | 1-3       | 81.1   | 3     | 0   |     |
| 2007-02-25 | La Liga     | H Athletic Club       | 3-0   | W   | 90   | 0   | 1-0       | 84.8   | 1     | 0   | CS  |
| 2007-03-03 | La Liga     | A Sevilla             | 1-2   | L   | 45   | 0   | 2-1       | 89.4   | 1     | 0   |     |
| 2007-03-17 | La Liga     | A Recreativo Huelva   | 4-0   | W   | 87   | 0   | 0-0       | 95.0   | 0     | 0   | CS  |
| 2007-03-31 | La Liga     | H La Coruna           | 2-1   | W   | 91   | 0   | 4-1       | 82.8   | 2     | 0   |     |
| 2007-04-07 | La Liga     | A Real Zaragoza       | 0-1   | L   | 71   | 2   | 1-0       | 66.7   | 0     | 0   |     |
| 2007-04-15 | La Liga     | H Mallorca            | 1-0   | W   | 90   | 2   | 2-1       | 90.3   | 3     | 0   | CS  |
| 2007-04-29 | La Liga     | H Levante             | 1-0   | W   | 61   | 1   | 0-0       | 65.7   | 2     | 0   | CS  |
| 2007-05-05 | La Liga     | A Real Sociedad       | 2-0   | W   | 90   | 2   | 2-0       | 73.2   | 4     | 0   | CS  |
| 2007-05-13 | La Liga     | H Real Betis          | 1-1   | D   | 90   | 0   | 0-0       | 67.9   | 6     | 0   |     |
| 2007-05-20 | La Liga     | A Atlético Madrid     | 6-0   | W   | 90   | 2   | 1-1       | 84.7   | 3     | 0   | CS  |
| 2007-05-26 | La Liga     | H Getafe              | 1-0   | W   | 90   | 3   | 1-1       | 78.0   | 1     | 0   | CS  |
| 2007-06-09 | La Liga     | H Espanyol            | 2-2   | D   | 45   | 0   | 0-0       | 58.3   | 6     | 0   |     |
| 2007-06-17 | La Liga     | A Gimnàstic Tarragona | 5-1   | W   | 90   | 0   | 1-1       | 88.0   | 2     | 0   |     |

| season | competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2004   | La Liga     | 7    | 7   | 1.0     | 1.2           | 61.5       | 71.7       | 50.3       | 2.20      | 5   | 2   |
| 2005   | La Liga     | 5    | 5   | 1.4     | 2.2           | 57.9       | 66.0       | 48.2       | 3.60      | 1   | 5   |
| 2006   | La Liga     | 17   | 15  | 0.9     | 1.4           | 67.7       | 82.4       | 56.9       | 2.54      | 7   | 13  |

| competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| La Liga     | 29   | 27  | 1.0     | 1.5           | 63.5       | 77.2       | 13  | 20  |

| club      | apps | 90s | INT /90 | duels won /90 | pass acc % | CS  |
| --------- | ---- | --- | ------- | ------------- | ---------- | --- |
| Barcelona | 29   | 27  | 1.0     | 1.5           | 77.2       | 13  |

| player                   | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | CS  | GA  |
| ------------------------ | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | --- | --- |
| Daryl Janmaat            | 32   | 29  | 1.1     | 1.4           | 49.4       | 73.0       | 58.8       | 1.15      | 1.0         | 4   | 62  |
| Giovanni van Bronckhorst | 29   | 27  | 1.0     | 1.5           | 63.5       | 77.2       | 53.6       | 2.65      | 0.0         | 13  | 20  |
| Gregory van der Wiel     | 17   | 16  | 1.9     | 1.1           | 45.9       | 86.4       | 71.1       | 1.15      | 0.0         | 10  | 8   |
| Wesley Hoedt             | 25   | 23  | 1.3     | 0.8           | 52.8       | 83.4       | 46.6       | 1.16      | 0.0         | 8   | 31  |

### Defensive output vs the defender average

```rust

// ---- defensive output vs the same league-season defender average ----
// benchmark pool: every player whose position contains "BACK"
let players = LazyCsvReader::new("data/player.csv")
    .finish()
    .expect("failed to open data/player.csv")
    .select([col("id"), col("position")])
    .collect()
    .expect("collect player.csv failed");
let b_ids = col_str(&players, "id");
let b_pos = col_str(&players, "position");
let back_ids: Vec<String> = (0..players.height())
    .filter(|i| b_pos[*i].contains("BACK"))
    .map(|i| b_ids[i].clone())
    .collect();
println!("defender-position players in master table: {}", back_ids.len());

let backs_lf = DataFrame::new(vec![Series::new("player_id".into(), back_ids.clone()).into()])
    .expect("backs ids frame")
    .lazy();
let stats = LazyCsvReader::new("data/player_match_stat.csv")
    .finish()
    .expect("failed to open data/player_match_stat.csv")
    .select([
        col("player_id"), col("match_id"), col("minutes_played"),
        col("interceptions"), col("duels_won"),
    ])
    .with_column(col("player_id").cast(DataType::String))
    .join(backs_lf, [col("player_id")], [col("player_id")], JoinArgs::new(JoinType::Inner))
    .collect()
    .expect("defender stats filter failed");

let matches = LazyCsvReader::new("data/matches.csv")
    .finish()
    .expect("failed to open data/matches.csv")
    .select([col("id"), col("league"), col("season")])
    .collect()
    .expect("collect matches.csv failed");
let l_id = col_str(&matches, "id");
let l_lg = col_str(&matches, "league");
let l_sn = col_str(&matches, "season");
let mut lmap: HashMap<String, (String, String)> = HashMap::new();
for i in 0..matches.height() {
    lmap.insert(l_id[i].clone(), (l_lg[i].clone(), l_sn[i].clone()));
}

// pool defensive actions per (league, season) across all defenders
let b_mid = col_str(&stats, "match_id");
let b_min = col_i64(&stats, "minutes_played");
let b_int = col_i64(&stats, "interceptions");
let b_dw = col_i64(&stats, "duels_won");
let mut pool: HashMap<(String, String), (i64, i64)> = HashMap::new();
for i in 0..stats.height() {
    if b_min[i] <= 0 {
        continue;
    }
    let Some((lg, sn)) = lmap.get(&b_mid[i]) else {
        continue;
    };
    let e = pool.entry((lg.clone(), sn.clone())).or_insert((0, 0));
    e.0 += b_int[i] + b_dw[i];
    e.1 += b_min[i];
}
println!("league-season defender pools: {}", pool.len());

// each player's rate vs the minutes-weighted average of the pools he played in
let mut bench: BTreeMap<String, (f64, i64)> = BTreeMap::new(); // (weighted rate sum, weight)
for r in &rows {
    let key = (r.league.clone(), r.season.clone());
    if let Some(&(a, m)) = pool.get(&key) {
        if m > 0 {
            let rate = a as f64 * 90.0 / m as f64;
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
    let own = (t.interceptions + t.duels_won) as f64 * 90.0 / mins.max(1) as f64;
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
    "player", "apps", "INT + duels won /90", "defender avg /90", "diff",
];
mars_table(&bheaders, &brows);
```

```text
Giovanni van Bronckhorst -> player_id 13384
Daryl Janmaat -> player_id 17270
Gregory van der Wiel -> player_id 22168
Wesley Hoedt -> player_id 14280
player-match rows for the three players: 127
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 103 | bench-listed rows skipped: 24 | unresolved matches: 0
  Giovanni van Bronckhorst: 29 appearances
  Daryl Janmaat: 32 appearances
  Gregory van der Wiel: 17 appearances
  Wesley Hoedt: 25 appearances
defender-position players in master table: 2892
league-season defender pools: 80
```

| player                   | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| ------------------------ | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Daryl Janmaat            | 32   | 29  | 2     | 4       | 0.20    | 1.1               | 1.4           | 49.4       | 73.0       | 58.8       | 1.15      | 1.0         | 4            | 62  |
| Giovanni van Bronckhorst | 29   | 27  | 0     | 1       | 0.04    | 1.0               | 1.5           | 63.5       | 77.2       | 53.6       | 2.65      | 0.0         | 13           | 20  |
| Gregory van der Wiel     | 17   | 16  | 2     | 3       | 0.32    | 1.9               | 1.1           | 45.9       | 86.4       | 71.1       | 1.15      | 0.0         | 10           | 8   |
| Wesley Hoedt             | 25   | 23  | 0     | 0       | 0.00    | 1.3               | 0.8           | 52.8       | 83.4       | 46.6       | 1.16      | 0.0         | 8            | 31  |

| date       | competition | opponent              | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | --------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2004-10-16 | La Liga     | A Espanyol            | 1-0   | W   | 90   | 0   | 1-1       | 66.0   | 3     | 0   | CS  |
| 2004-10-24 | La Liga     | H Osasuna             | 3-0   | W   | 90   | 1   | 1-1       | 63.2   | 2     | 0   | CS  |
| 2004-12-04 | La Liga     | H Malaga              | 4-0   | W   | 74   | 1   | 0-0       | 77.8   | 0     | 0   | CS  |
| 2004-12-11 | La Liga     | A Albacete            | 2-1   | W   | 90   | 1   | 1-0       | 62.7   | 4     | 0   |     |
| 2004-12-21 | La Liga     | H Levante             | 2-1   | W   | 90   | 0   | 0-2       | 71.4   | 4     | 0   |     |
| 2005-04-17 | La Liga     | H Getafe              | 2-0   | W   | 90   | 2   | 3-1       | 76.8   | 1     | 0   | CS  |
| 2005-05-01 | La Liga     | H Albacete            | 2-0   | W   | 90   | 2   | 2-0       | 86.7   | 1     | 0   | CS  |
| 2005-10-01 | La Liga     | H Real Zaragoza       | 2-2   | D   | 90   | 1   | 4-2       | 71.8   | 4     | 0   |     |
| 2005-11-19 | La Liga     | A Real Madrid         | 3-0   | W   | 90   | 3   | 1-1       | 71.2   | 1     | 0   | CS  |
| 2005-12-17 | La Liga     | A Cadiz               | 3-1   | W   | 90   | 1   | 2-2       | 57.1   | 7     | 0   |     |
| 2006-01-07 | La Liga     | A Espanyol            | 2-1   | W   | 90   | 1   | 3-2       | 70.0   | 3     | 0   |     |
| 2006-01-15 | La Liga     | H Athletic Club       | 2-1   | W   | 90   | 1   | 1-1       | 60.3   | 3     | 0   |     |
| 2006-08-28 | La Liga     | A Celta Vigo          | 3-2   | W   | 90   | 1   | 0-0       | 88.0   | 2     | 0   |     |
| 2006-09-24 | La Liga     | H Valencia            | 1-1   | D   | 90   | 0   | 2-0       | 84.9   | 1     | 0   |     |
| 2006-09-30 | La Liga     | A Athletic Club       | 3-1   | W   | 90   | 1   | 3-1       | 91.1   | 2     | 0   |     |
| 2006-11-04 | La Liga     | A La Coruna           | 1-1   | D   | 82   | 0   | 1-3       | 81.1   | 3     | 0   |     |
| 2007-02-25 | La Liga     | H Athletic Club       | 3-0   | W   | 90   | 0   | 1-0       | 84.8   | 1     | 0   | CS  |
| 2007-03-03 | La Liga     | A Sevilla             | 1-2   | L   | 45   | 0   | 2-1       | 89.4   | 1     | 0   |     |
| 2007-03-17 | La Liga     | A Recreativo Huelva   | 4-0   | W   | 87   | 0   | 0-0       | 95.0   | 0     | 0   | CS  |
| 2007-03-31 | La Liga     | H La Coruna           | 2-1   | W   | 91   | 0   | 4-1       | 82.8   | 2     | 0   |     |
| 2007-04-07 | La Liga     | A Real Zaragoza       | 0-1   | L   | 71   | 2   | 1-0       | 66.7   | 0     | 0   |     |
| 2007-04-15 | La Liga     | H Mallorca            | 1-0   | W   | 90   | 2   | 2-1       | 90.3   | 3     | 0   | CS  |
| 2007-04-29 | La Liga     | H Levante             | 1-0   | W   | 61   | 1   | 0-0       | 65.7   | 2     | 0   | CS  |
| 2007-05-05 | La Liga     | A Real Sociedad       | 2-0   | W   | 90   | 2   | 2-0       | 73.2   | 4     | 0   | CS  |
| 2007-05-13 | La Liga     | H Real Betis          | 1-1   | D   | 90   | 0   | 0-0       | 67.9   | 6     | 0   |     |
| 2007-05-20 | La Liga     | A Atlético Madrid     | 6-0   | W   | 90   | 2   | 1-1       | 84.7   | 3     | 0   | CS  |
| 2007-05-26 | La Liga     | H Getafe              | 1-0   | W   | 90   | 3   | 1-1       | 78.0   | 1     | 0   | CS  |
| 2007-06-09 | La Liga     | H Espanyol            | 2-2   | D   | 45   | 0   | 0-0       | 58.3   | 6     | 0   |     |
| 2007-06-17 | La Liga     | A Gimnàstic Tarragona | 5-1   | W   | 90   | 0   | 1-1       | 88.0   | 2     | 0   |     |

| season | competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2004   | La Liga     | 7    | 7   | 1.0     | 1.2           | 61.5       | 71.7       | 50.3       | 2.20      | 5   | 2   |
| 2005   | La Liga     | 5    | 5   | 1.4     | 2.2           | 57.9       | 66.0       | 48.2       | 3.60      | 1   | 5   |
| 2006   | La Liga     | 17   | 15  | 0.9     | 1.4           | 67.7       | 82.4       | 56.9       | 2.54      | 7   | 13  |

| competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| La Liga     | 29   | 27  | 1.0     | 1.5           | 63.5       | 77.2       | 13  | 20  |

| club      | apps | 90s | INT /90 | duels won /90 | pass acc % | CS  |
| --------- | ---- | --- | ------- | ------------- | ---------- | --- |
| Barcelona | 29   | 27  | 1.0     | 1.5           | 77.2       | 13  |

| player                   | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | CS  | GA  |
| ------------------------ | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | --- | --- |
| Daryl Janmaat            | 32   | 29  | 1.1     | 1.4           | 49.4       | 73.0       | 58.8       | 1.15      | 1.0         | 4   | 62  |
| Giovanni van Bronckhorst | 29   | 27  | 1.0     | 1.5           | 63.5       | 77.2       | 53.6       | 2.65      | 0.0         | 13  | 20  |
| Gregory van der Wiel     | 17   | 16  | 1.9     | 1.1           | 45.9       | 86.4       | 71.1       | 1.15      | 0.0         | 10  | 8   |
| Wesley Hoedt             | 25   | 23  | 1.3     | 0.8           | 52.8       | 83.4       | 46.6       | 1.16      | 0.0         | 8   | 31  |

| player                   | apps | INT + duels won /90 | defender avg /90 | diff  |
| ------------------------ | ---- | ------------------- | ---------------- | ----- |
| Daryl Janmaat            | 32   | 2.48                | 2.54             | -0.06 |
| Giovanni van Bronckhorst | 29   | 2.50                | 2.78             | -0.27 |
| Gregory van der Wiel     | 17   | 3.00                | 2.74             | +0.26 |
| Wesley Hoedt             | 25   | 2.07                | 2.32             | -0.25 |

### Benchmark comparison

```rust

// ---- player vs defender-average defensive actions per 90 ----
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
        .caption("Defensive actions per 90: player vs same league-season defender average", ("sans-serif", 16))
        .margin(30)
        .x_label_area_size(30)
        .y_label_area_size(40)
        .build_cartesian_2d(-0.5..(n as f64 - 0.5), 0.0..ymax)?;
    chart.configure_mesh()
        .y_desc("INT + duels won per 90")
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
Giovanni van Bronckhorst -> player_id 13384
Daryl Janmaat -> player_id 17270
Gregory van der Wiel -> player_id 22168
Wesley Hoedt -> player_id 14280
player-match rows for the three players: 127
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 103 | bench-listed rows skipped: 24 | unresolved matches: 0
  Giovanni van Bronckhorst: 29 appearances
  Daryl Janmaat: 32 appearances
  Gregory van der Wiel: 17 appearances
  Wesley Hoedt: 25 appearances
defender-position players in master table: 2892
league-season defender pools: 80
```

| player                   | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| ------------------------ | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Daryl Janmaat            | 32   | 29  | 2     | 4       | 0.20    | 1.1               | 1.4           | 49.4       | 73.0       | 58.8       | 1.15      | 1.0         | 4            | 62  |
| Giovanni van Bronckhorst | 29   | 27  | 0     | 1       | 0.04    | 1.0               | 1.5           | 63.5       | 77.2       | 53.6       | 2.65      | 0.0         | 13           | 20  |
| Gregory van der Wiel     | 17   | 16  | 2     | 3       | 0.32    | 1.9               | 1.1           | 45.9       | 86.4       | 71.1       | 1.15      | 0.0         | 10           | 8   |
| Wesley Hoedt             | 25   | 23  | 0     | 0       | 0.00    | 1.3               | 0.8           | 52.8       | 83.4       | 46.6       | 1.16      | 0.0         | 8            | 31  |

| date       | competition | opponent              | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | --------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2004-10-16 | La Liga     | A Espanyol            | 1-0   | W   | 90   | 0   | 1-1       | 66.0   | 3     | 0   | CS  |
| 2004-10-24 | La Liga     | H Osasuna             | 3-0   | W   | 90   | 1   | 1-1       | 63.2   | 2     | 0   | CS  |
| 2004-12-04 | La Liga     | H Malaga              | 4-0   | W   | 74   | 1   | 0-0       | 77.8   | 0     | 0   | CS  |
| 2004-12-11 | La Liga     | A Albacete            | 2-1   | W   | 90   | 1   | 1-0       | 62.7   | 4     | 0   |     |
| 2004-12-21 | La Liga     | H Levante             | 2-1   | W   | 90   | 0   | 0-2       | 71.4   | 4     | 0   |     |
| 2005-04-17 | La Liga     | H Getafe              | 2-0   | W   | 90   | 2   | 3-1       | 76.8   | 1     | 0   | CS  |
| 2005-05-01 | La Liga     | H Albacete            | 2-0   | W   | 90   | 2   | 2-0       | 86.7   | 1     | 0   | CS  |
| 2005-10-01 | La Liga     | H Real Zaragoza       | 2-2   | D   | 90   | 1   | 4-2       | 71.8   | 4     | 0   |     |
| 2005-11-19 | La Liga     | A Real Madrid         | 3-0   | W   | 90   | 3   | 1-1       | 71.2   | 1     | 0   | CS  |
| 2005-12-17 | La Liga     | A Cadiz               | 3-1   | W   | 90   | 1   | 2-2       | 57.1   | 7     | 0   |     |
| 2006-01-07 | La Liga     | A Espanyol            | 2-1   | W   | 90   | 1   | 3-2       | 70.0   | 3     | 0   |     |
| 2006-01-15 | La Liga     | H Athletic Club       | 2-1   | W   | 90   | 1   | 1-1       | 60.3   | 3     | 0   |     |
| 2006-08-28 | La Liga     | A Celta Vigo          | 3-2   | W   | 90   | 1   | 0-0       | 88.0   | 2     | 0   |     |
| 2006-09-24 | La Liga     | H Valencia            | 1-1   | D   | 90   | 0   | 2-0       | 84.9   | 1     | 0   |     |
| 2006-09-30 | La Liga     | A Athletic Club       | 3-1   | W   | 90   | 1   | 3-1       | 91.1   | 2     | 0   |     |
| 2006-11-04 | La Liga     | A La Coruna           | 1-1   | D   | 82   | 0   | 1-3       | 81.1   | 3     | 0   |     |
| 2007-02-25 | La Liga     | H Athletic Club       | 3-0   | W   | 90   | 0   | 1-0       | 84.8   | 1     | 0   | CS  |
| 2007-03-03 | La Liga     | A Sevilla             | 1-2   | L   | 45   | 0   | 2-1       | 89.4   | 1     | 0   |     |
| 2007-03-17 | La Liga     | A Recreativo Huelva   | 4-0   | W   | 87   | 0   | 0-0       | 95.0   | 0     | 0   | CS  |
| 2007-03-31 | La Liga     | H La Coruna           | 2-1   | W   | 91   | 0   | 4-1       | 82.8   | 2     | 0   |     |
| 2007-04-07 | La Liga     | A Real Zaragoza       | 0-1   | L   | 71   | 2   | 1-0       | 66.7   | 0     | 0   |     |
| 2007-04-15 | La Liga     | H Mallorca            | 1-0   | W   | 90   | 2   | 2-1       | 90.3   | 3     | 0   | CS  |
| 2007-04-29 | La Liga     | H Levante             | 1-0   | W   | 61   | 1   | 0-0       | 65.7   | 2     | 0   | CS  |
| 2007-05-05 | La Liga     | A Real Sociedad       | 2-0   | W   | 90   | 2   | 2-0       | 73.2   | 4     | 0   | CS  |
| 2007-05-13 | La Liga     | H Real Betis          | 1-1   | D   | 90   | 0   | 0-0       | 67.9   | 6     | 0   |     |
| 2007-05-20 | La Liga     | A Atlético Madrid     | 6-0   | W   | 90   | 2   | 1-1       | 84.7   | 3     | 0   | CS  |
| 2007-05-26 | La Liga     | H Getafe              | 1-0   | W   | 90   | 3   | 1-1       | 78.0   | 1     | 0   | CS  |
| 2007-06-09 | La Liga     | H Espanyol            | 2-2   | D   | 45   | 0   | 0-0       | 58.3   | 6     | 0   |     |
| 2007-06-17 | La Liga     | A Gimnàstic Tarragona | 5-1   | W   | 90   | 0   | 1-1       | 88.0   | 2     | 0   |     |

| season | competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2004   | La Liga     | 7    | 7   | 1.0     | 1.2           | 61.5       | 71.7       | 50.3       | 2.20      | 5   | 2   |
| 2005   | La Liga     | 5    | 5   | 1.4     | 2.2           | 57.9       | 66.0       | 48.2       | 3.60      | 1   | 5   |
| 2006   | La Liga     | 17   | 15  | 0.9     | 1.4           | 67.7       | 82.4       | 56.9       | 2.54      | 7   | 13  |

| competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| La Liga     | 29   | 27  | 1.0     | 1.5           | 63.5       | 77.2       | 13  | 20  |

| club      | apps | 90s | INT /90 | duels won /90 | pass acc % | CS  |
| --------- | ---- | --- | ------- | ------------- | ---------- | --- |
| Barcelona | 29   | 27  | 1.0     | 1.5           | 77.2       | 13  |

| player                   | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | CS  | GA  |
| ------------------------ | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | --- | --- |
| Daryl Janmaat            | 32   | 29  | 1.1     | 1.4           | 49.4       | 73.0       | 58.8       | 1.15      | 1.0         | 4   | 62  |
| Giovanni van Bronckhorst | 29   | 27  | 1.0     | 1.5           | 63.5       | 77.2       | 53.6       | 2.65      | 0.0         | 13  | 20  |
| Gregory van der Wiel     | 17   | 16  | 1.9     | 1.1           | 45.9       | 86.4       | 71.1       | 1.15      | 0.0         | 10  | 8   |
| Wesley Hoedt             | 25   | 23  | 1.3     | 0.8           | 52.8       | 83.4       | 46.6       | 1.16      | 0.0         | 8   | 31  |

| player                   | apps | INT + duels won /90 | defender avg /90 | diff  |
| ------------------------ | ---- | ------------------- | ---------------- | ----- |
| Daryl Janmaat            | 32   | 2.48                | 2.54             | -0.06 |
| Giovanni van Bronckhorst | 29   | 2.50                | 2.78             | -0.27 |
| Gregory van der Wiel     | 17   | 3.00                | 2.74             | +0.26 |
| Wesley Hoedt             | 25   | 2.07                | 2.32             | -0.25 |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTIuOTAzMjI1ODA2NDUxNjE0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KRGVmZW5zaXZlIGFjdGlvbnMgcGVyIDkwOiBwbGF5ZXIgdnMgc2FtZSBsZWFndWUtc2Vhc29uIGRlZmVuZGVyIGF2ZXJhZ2UKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iODUiIHkxPSIzMTkiIHgyPSI4NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMTYiIHkxPSIzMTkiIHgyPSIxMTYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTQ3IiB5MT0iMzE5IiB4Mj0iMTQ3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE3OCIgeTE9IjMxOSIgeDI9IjE3OCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMDkiIHkxPSIzMTkiIHgyPSIyMDkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjQwIiB5MT0iMzE5IiB4Mj0iMjQwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI3MSIgeTE9IjMxOSIgeDI9IjI3MSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMDIiIHkxPSIzMTkiIHgyPSIzMDIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzMzIiB5MT0iMzE5IiB4Mj0iMzMzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM2NCIgeTE9IjMxOSIgeDI9IjM2NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzOTQiIHkxPSIzMTkiIHgyPSIzOTQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDI1IiB5MT0iMzE5IiB4Mj0iNDI1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ1NiIgeTE9IjMxOSIgeDI9IjQ1NiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0ODciIHkxPSIzMTkiIHgyPSI0ODciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTE4IiB5MT0iMzE5IiB4Mj0iNTE4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU0OSIgeTE9IjMxOSIgeDI9IjU0OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1ODAiIHkxPSIzMTkiIHgyPSI1ODAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjExIiB5MT0iMzE5IiB4Mj0iNjExIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY0MiIgeTE9IjMxOSIgeDI9IjY0MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxOSIgeDI9IjY4OSIgeTI9IjMxOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTYiIHgyPSI2ODkiIHkyPSIzMTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzEyIiB4Mj0iNjg5IiB5Mj0iMzEyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwOCIgeDI9IjY4OSIgeTI9IjMwOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMDQiIHgyPSI2ODkiIHkyPSIzMDQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzAwIiB4Mj0iNjg5IiB5Mj0iMzAwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI5NiIgeDI9IjY4OSIgeTI9IjI5NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTIiIHgyPSI2ODkiIHkyPSIyOTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjg5IiB4Mj0iNjg5IiB5Mj0iMjg5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI4NSIgeDI9IjY4OSIgeTI9IjI4NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODEiIHgyPSI2ODkiIHkyPSIyODEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjc3IiB4Mj0iNjg5IiB5Mj0iMjc3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3MyIgeDI9IjY4OSIgeTI9IjI3MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjkiIHgyPSI2ODkiIHkyPSIyNjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjY1IiB4Mj0iNjg5IiB5Mj0iMjY1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2MiIgeDI9IjY4OSIgeTI9IjI2MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNTgiIHgyPSI2ODkiIHkyPSIyNTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjU0IiB4Mj0iNjg5IiB5Mj0iMjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI1MCIgeDI9IjY4OSIgeTI9IjI1MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNDYiIHgyPSI2ODkiIHkyPSIyNDYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQyIiB4Mj0iNjg5IiB5Mj0iMjQyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzOCIgeDI9IjY4OSIgeTI9IjIzOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzQiIHgyPSI2ODkiIHkyPSIyMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjMxIiB4Mj0iNjg5IiB5Mj0iMjMxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIyNyIgeDI9IjY4OSIgeTI9IjIyNyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjMiIHgyPSI2ODkiIHkyPSIyMjMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjE5IiB4Mj0iNjg5IiB5Mj0iMjE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxNSIgeDI9IjY4OSIgeTI9IjIxNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTEiIHgyPSI2ODkiIHkyPSIyMTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjA3IiB4Mj0iNjg5IiB5Mj0iMjA3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwNCIgeDI9IjY4OSIgeTI9IjIwNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDAiIHgyPSI2ODkiIHkyPSIyMDAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTk2IiB4Mj0iNjg5IiB5Mj0iMTk2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE5MiIgeDI9IjY4OSIgeTI9IjE5MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxODgiIHgyPSI2ODkiIHkyPSIxODgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTg0IiB4Mj0iNjg5IiB5Mj0iMTg0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4MCIgeDI9IjY4OSIgeTI9IjE4MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzciIHgyPSI2ODkiIHkyPSIxNzciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTczIiB4Mj0iNjg5IiB5Mj0iMTczIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE2OSIgeDI9IjY4OSIgeTI9IjE2OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjUiIHgyPSI2ODkiIHkyPSIxNjUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTYxIiB4Mj0iNjg5IiB5Mj0iMTYxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1NyIgeDI9IjY4OSIgeTI9IjE1NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTMiIHgyPSI2ODkiIHkyPSIxNTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQ5IiB4Mj0iNjg5IiB5Mj0iMTQ5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0NiIgeDI9IjY4OSIgeTI9IjE0NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDIiIHgyPSI2ODkiIHkyPSIxNDIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTM4IiB4Mj0iNjg5IiB5Mj0iMTM4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzNCIgeDI9IjY4OSIgeTI9IjEzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzAiIHgyPSI2ODkiIHkyPSIxMzAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTI2IiB4Mj0iNjg5IiB5Mj0iMTI2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyMiIgeDI9IjY4OSIgeTI9IjEyMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMTkiIHgyPSI2ODkiIHkyPSIxMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTE1IiB4Mj0iNjg5IiB5Mj0iMTE1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjExMSIgeDI9IjY4OSIgeTI9IjExMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDciIHgyPSI2ODkiIHkyPSIxMDciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTAzIiB4Mj0iNjg5IiB5Mj0iMTAzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijk5IiB4Mj0iNjg5IiB5Mj0iOTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTUiIHgyPSI2ODkiIHkyPSI5NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI5MiIgeDI9IjY4OSIgeTI9IjkyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijg4IiB4Mj0iNjg5IiB5Mj0iODgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODQiIHgyPSI2ODkiIHkyPSI4NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4MCIgeDI9IjY4OSIgeTI9IjgwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijc2IiB4Mj0iNjg5IiB5Mj0iNzYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzIiIHgyPSI2ODkiIHkyPSI3MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2OCIgeDI9IjY4OSIgeTI9IjY4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjY0IiB4Mj0iNjg5IiB5Mj0iNjQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjEiIHgyPSI2ODkiIHkyPSI2MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI1NyIgeDI9IjY4OSIgeTI9IjU3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjUzIiB4Mj0iNjg5IiB5Mj0iNTMiLz4KPHRleHQgeD0iMzAiIHk9IjE4NiIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgdHJhbnNmb3JtPSJyb3RhdGUoMjcwLCAzMCwgMTg2KSI+CklOVCArIGR1ZWxzIHdvbiBwZXIgOTAKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTQ3IiB5MT0iMzE5IiB4Mj0iMTQ3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMwMiIgeTE9IjMxOSIgeDI9IjMwMiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NTYiIHkxPSIzMTkiIHgyPSI0NTYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjExIiB5MT0iMzE5IiB4Mj0iNjExIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI4MSIgeDI9IjY4OSIgeTI9IjI4MSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNDIiIHgyPSI2ODkiIHkyPSIyNDIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjA0IiB4Mj0iNjg5IiB5Mj0iMjA0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE2NSIgeDI9IjY4OSIgeTI9IjE2NSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMjYiIHgyPSI2ODkiIHkyPSIxMjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODgiIHgyPSI2ODkiIHkyPSI4OCIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjksNTIgNjksMzE5ICIvPgo8dGV4dCB4PSI2MCIgeT0iMzE5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMzE5IDY5LDMxOSAiLz4KPHRleHQgeD0iNjAiIHk9IjI4MSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC41CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDI4MSA2OSwyODEgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyNDIiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwyNDIgNjksMjQyICIvPgo8dGV4dCB4PSI2MCIgeT0iMjA0IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoxLjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjA0IDY5LDIwNCAiLz4KPHRleHQgeD0iNjAiIHk9IjE2NSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMi4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDE2NSA2OSwxNjUgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxMjYiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxMjYgNjksMTI2ICIvPgo8dGV4dCB4PSI2MCIgeT0iODgiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjMuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCw4OCA2OSw4OCAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjcwLDMyMCA2ODksMzIwICIvPgo8dGV4dCB4PSIxNDciIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkRhcnlsIEphbm1hYXQKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTQ3LDMyMCAxNDcsMzI1ICIvPgo8dGV4dCB4PSIzMDIiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+Ckdpb3Zhbm5pIHZhbiBCcm9uY2tob3JzdAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIzMDIsMzIwIDMwMiwzMjUgIi8+Cjx0ZXh0IHg9IjQ1NiIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KR3JlZ29yeSB2YW4gZGVyIFdpZWwKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDU2LDMyMCA0NTYsMzI1ICIvPgo8dGV4dCB4PSI2MTEiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+Cldlc2xleSBIb2VkdAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2MTEsMzIwIDYxMSwzMjUgIi8+CjxyZWN0IHg9IjEwMCIgeT0iMTI4IiB3aWR0aD0iNDQiIGhlaWdodD0iMTkxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMTUwIiB5PSIxMjMiIHdpZHRoPSI0MyIgaGVpZ2h0PSIxOTYiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIyNTUiIHk9IjEyNiIgd2lkdGg9IjQ0IiBoZWlnaHQ9IjE5MyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjMwNSIgeT0iMTA1IiB3aWR0aD0iNDMiIGhlaWdodD0iMjE0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNDEwIiB5PSI4NyIgd2lkdGg9IjQzIiBoZWlnaHQ9IjIzMiIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjQ1OSIgeT0iMTA4IiB3aWR0aD0iNDQiIGhlaWdodD0iMjExIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNTY1IiB5PSIxNjAiIHdpZHRoPSI0MyIgaGVpZ2h0PSIxNTkiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI2MTQiIHk9IjE0MSIgd2lkdGg9IjQ0IiBoZWlnaHQ9IjE3OCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+Cjwvc3ZnPg==)

### Giovanni van Bronckhorst: defensive output by season

```rust

// ---- Giovanni van Bronckhorst: defensive actions per 90 by season ----
use plotters::prelude::*;

let pname = "Giovanni van Bronckhorst";
let mut by_season: BTreeMap<String, Tot> = BTreeMap::new();
for r in rows.iter().filter(|r| r.player == pname) {
    add(by_season.entry(r.season.clone()).or_default(), r);
}
let mut seasons: Vec<String> = by_season.keys().cloned().collect();
seasons.sort_by_key(|s| season_key(s));
let labels: Vec<String> = seasons.iter().map(|s| s.chars().take(7).collect()).collect();
let vals: Vec<f64> = seasons
    .iter()
    .map(|s| {
        let t = &by_season[s];
        (t.interceptions + t.duels_won) as f64 * 90.0 / t.minutes.max(1) as f64
    })
    .collect();
let ymax = vals.iter().cloned().fold(0.0_f64, f64::max) * 1.15 + 1e-9;
let n = seasons.len();

let figure = plotters::evcxr::evcxr_figure((720, 380), |root| {
    root.fill(&WHITE)?;
    let mut chart = ChartBuilder::on(&root)
        .caption("Giovanni van Bronckhorst: interceptions + duels won per 90 by season", ("sans-serif", 18))
        .margin(30)
        .x_label_area_size(30)
        .y_label_area_size(40)
        .build_cartesian_2d(-0.5..(n as f64 - 0.5), 0.0..ymax)?;
    chart.configure_mesh()
        .y_desc("per 90")
        .x_labels(n)
        .x_label_formatter(&|x| {
            let i = (*x).round() as usize;
            labels.get(i).cloned().unwrap_or_default()
        })
        .draw()?;
    chart.draw_series((0..n).map(|i| {
        let x = i as f64;
        Rectangle::new([(x - 0.35, 0.0), (x + 0.35, vals[i as usize])], BLUE.filled())
    }))?;
    Ok(())
});
figure.evcxr_display();
```

```text
Giovanni van Bronckhorst -> player_id 13384
Daryl Janmaat -> player_id 17270
Gregory van der Wiel -> player_id 22168
Wesley Hoedt -> player_id 14280
player-match rows for the three players: 127
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 103 | bench-listed rows skipped: 24 | unresolved matches: 0
  Giovanni van Bronckhorst: 29 appearances
  Daryl Janmaat: 32 appearances
  Gregory van der Wiel: 17 appearances
  Wesley Hoedt: 25 appearances
defender-position players in master table: 2892
league-season defender pools: 80
```

| player                   | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| ------------------------ | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Daryl Janmaat            | 32   | 29  | 2     | 4       | 0.20    | 1.1               | 1.4           | 49.4       | 73.0       | 58.8       | 1.15      | 1.0         | 4            | 62  |
| Giovanni van Bronckhorst | 29   | 27  | 0     | 1       | 0.04    | 1.0               | 1.5           | 63.5       | 77.2       | 53.6       | 2.65      | 0.0         | 13           | 20  |
| Gregory van der Wiel     | 17   | 16  | 2     | 3       | 0.32    | 1.9               | 1.1           | 45.9       | 86.4       | 71.1       | 1.15      | 0.0         | 10           | 8   |
| Wesley Hoedt             | 25   | 23  | 0     | 0       | 0.00    | 1.3               | 0.8           | 52.8       | 83.4       | 46.6       | 1.16      | 0.0         | 8            | 31  |

| date       | competition | opponent              | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | --------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2004-10-16 | La Liga     | A Espanyol            | 1-0   | W   | 90   | 0   | 1-1       | 66.0   | 3     | 0   | CS  |
| 2004-10-24 | La Liga     | H Osasuna             | 3-0   | W   | 90   | 1   | 1-1       | 63.2   | 2     | 0   | CS  |
| 2004-12-04 | La Liga     | H Malaga              | 4-0   | W   | 74   | 1   | 0-0       | 77.8   | 0     | 0   | CS  |
| 2004-12-11 | La Liga     | A Albacete            | 2-1   | W   | 90   | 1   | 1-0       | 62.7   | 4     | 0   |     |
| 2004-12-21 | La Liga     | H Levante             | 2-1   | W   | 90   | 0   | 0-2       | 71.4   | 4     | 0   |     |
| 2005-04-17 | La Liga     | H Getafe              | 2-0   | W   | 90   | 2   | 3-1       | 76.8   | 1     | 0   | CS  |
| 2005-05-01 | La Liga     | H Albacete            | 2-0   | W   | 90   | 2   | 2-0       | 86.7   | 1     | 0   | CS  |
| 2005-10-01 | La Liga     | H Real Zaragoza       | 2-2   | D   | 90   | 1   | 4-2       | 71.8   | 4     | 0   |     |
| 2005-11-19 | La Liga     | A Real Madrid         | 3-0   | W   | 90   | 3   | 1-1       | 71.2   | 1     | 0   | CS  |
| 2005-12-17 | La Liga     | A Cadiz               | 3-1   | W   | 90   | 1   | 2-2       | 57.1   | 7     | 0   |     |
| 2006-01-07 | La Liga     | A Espanyol            | 2-1   | W   | 90   | 1   | 3-2       | 70.0   | 3     | 0   |     |
| 2006-01-15 | La Liga     | H Athletic Club       | 2-1   | W   | 90   | 1   | 1-1       | 60.3   | 3     | 0   |     |
| 2006-08-28 | La Liga     | A Celta Vigo          | 3-2   | W   | 90   | 1   | 0-0       | 88.0   | 2     | 0   |     |
| 2006-09-24 | La Liga     | H Valencia            | 1-1   | D   | 90   | 0   | 2-0       | 84.9   | 1     | 0   |     |
| 2006-09-30 | La Liga     | A Athletic Club       | 3-1   | W   | 90   | 1   | 3-1       | 91.1   | 2     | 0   |     |
| 2006-11-04 | La Liga     | A La Coruna           | 1-1   | D   | 82   | 0   | 1-3       | 81.1   | 3     | 0   |     |
| 2007-02-25 | La Liga     | H Athletic Club       | 3-0   | W   | 90   | 0   | 1-0       | 84.8   | 1     | 0   | CS  |
| 2007-03-03 | La Liga     | A Sevilla             | 1-2   | L   | 45   | 0   | 2-1       | 89.4   | 1     | 0   |     |
| 2007-03-17 | La Liga     | A Recreativo Huelva   | 4-0   | W   | 87   | 0   | 0-0       | 95.0   | 0     | 0   | CS  |
| 2007-03-31 | La Liga     | H La Coruna           | 2-1   | W   | 91   | 0   | 4-1       | 82.8   | 2     | 0   |     |
| 2007-04-07 | La Liga     | A Real Zaragoza       | 0-1   | L   | 71   | 2   | 1-0       | 66.7   | 0     | 0   |     |
| 2007-04-15 | La Liga     | H Mallorca            | 1-0   | W   | 90   | 2   | 2-1       | 90.3   | 3     | 0   | CS  |
| 2007-04-29 | La Liga     | H Levante             | 1-0   | W   | 61   | 1   | 0-0       | 65.7   | 2     | 0   | CS  |
| 2007-05-05 | La Liga     | A Real Sociedad       | 2-0   | W   | 90   | 2   | 2-0       | 73.2   | 4     | 0   | CS  |
| 2007-05-13 | La Liga     | H Real Betis          | 1-1   | D   | 90   | 0   | 0-0       | 67.9   | 6     | 0   |     |
| 2007-05-20 | La Liga     | A Atlético Madrid     | 6-0   | W   | 90   | 2   | 1-1       | 84.7   | 3     | 0   | CS  |
| 2007-05-26 | La Liga     | H Getafe              | 1-0   | W   | 90   | 3   | 1-1       | 78.0   | 1     | 0   | CS  |
| 2007-06-09 | La Liga     | H Espanyol            | 2-2   | D   | 45   | 0   | 0-0       | 58.3   | 6     | 0   |     |
| 2007-06-17 | La Liga     | A Gimnàstic Tarragona | 5-1   | W   | 90   | 0   | 1-1       | 88.0   | 2     | 0   |     |

| season | competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2004   | La Liga     | 7    | 7   | 1.0     | 1.2           | 61.5       | 71.7       | 50.3       | 2.20      | 5   | 2   |
| 2005   | La Liga     | 5    | 5   | 1.4     | 2.2           | 57.9       | 66.0       | 48.2       | 3.60      | 1   | 5   |
| 2006   | La Liga     | 17   | 15  | 0.9     | 1.4           | 67.7       | 82.4       | 56.9       | 2.54      | 7   | 13  |

| competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| La Liga     | 29   | 27  | 1.0     | 1.5           | 63.5       | 77.2       | 13  | 20  |

| club      | apps | 90s | INT /90 | duels won /90 | pass acc % | CS  |
| --------- | ---- | --- | ------- | ------------- | ---------- | --- |
| Barcelona | 29   | 27  | 1.0     | 1.5           | 77.2       | 13  |

| player                   | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | CS  | GA  |
| ------------------------ | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | --- | --- |
| Daryl Janmaat            | 32   | 29  | 1.1     | 1.4           | 49.4       | 73.0       | 58.8       | 1.15      | 1.0         | 4   | 62  |
| Giovanni van Bronckhorst | 29   | 27  | 1.0     | 1.5           | 63.5       | 77.2       | 53.6       | 2.65      | 0.0         | 13  | 20  |
| Gregory van der Wiel     | 17   | 16  | 1.9     | 1.1           | 45.9       | 86.4       | 71.1       | 1.15      | 0.0         | 10  | 8   |
| Wesley Hoedt             | 25   | 23  | 1.3     | 0.8           | 52.8       | 83.4       | 46.6       | 1.16      | 0.0         | 8   | 31  |

| player                   | apps | INT + duels won /90 | defender avg /90 | diff  |
| ------------------------ | ---- | ------------------- | ---------------- | ----- |
| Daryl Janmaat            | 32   | 2.48                | 2.54             | -0.06 |
| Giovanni van Bronckhorst | 29   | 2.50                | 2.78             | -0.27 |
| Gregory van der Wiel     | 17   | 3.00                | 2.74             | +0.26 |
| Wesley Hoedt             | 25   | 2.07                | 2.32             | -0.25 |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTIuOTAzMjI1ODA2NDUxNjE0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KRGVmZW5zaXZlIGFjdGlvbnMgcGVyIDkwOiBwbGF5ZXIgdnMgc2FtZSBsZWFndWUtc2Vhc29uIGRlZmVuZGVyIGF2ZXJhZ2UKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iODUiIHkxPSIzMTkiIHgyPSI4NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMTYiIHkxPSIzMTkiIHgyPSIxMTYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTQ3IiB5MT0iMzE5IiB4Mj0iMTQ3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE3OCIgeTE9IjMxOSIgeDI9IjE3OCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMDkiIHkxPSIzMTkiIHgyPSIyMDkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjQwIiB5MT0iMzE5IiB4Mj0iMjQwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI3MSIgeTE9IjMxOSIgeDI9IjI3MSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMDIiIHkxPSIzMTkiIHgyPSIzMDIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzMzIiB5MT0iMzE5IiB4Mj0iMzMzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM2NCIgeTE9IjMxOSIgeDI9IjM2NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzOTQiIHkxPSIzMTkiIHgyPSIzOTQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDI1IiB5MT0iMzE5IiB4Mj0iNDI1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ1NiIgeTE9IjMxOSIgeDI9IjQ1NiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0ODciIHkxPSIzMTkiIHgyPSI0ODciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTE4IiB5MT0iMzE5IiB4Mj0iNTE4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU0OSIgeTE9IjMxOSIgeDI9IjU0OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1ODAiIHkxPSIzMTkiIHgyPSI1ODAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjExIiB5MT0iMzE5IiB4Mj0iNjExIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY0MiIgeTE9IjMxOSIgeDI9IjY0MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxOSIgeDI9IjY4OSIgeTI9IjMxOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTYiIHgyPSI2ODkiIHkyPSIzMTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzEyIiB4Mj0iNjg5IiB5Mj0iMzEyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwOCIgeDI9IjY4OSIgeTI9IjMwOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMDQiIHgyPSI2ODkiIHkyPSIzMDQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzAwIiB4Mj0iNjg5IiB5Mj0iMzAwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI5NiIgeDI9IjY4OSIgeTI9IjI5NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTIiIHgyPSI2ODkiIHkyPSIyOTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjg5IiB4Mj0iNjg5IiB5Mj0iMjg5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI4NSIgeDI9IjY4OSIgeTI9IjI4NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODEiIHgyPSI2ODkiIHkyPSIyODEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjc3IiB4Mj0iNjg5IiB5Mj0iMjc3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3MyIgeDI9IjY4OSIgeTI9IjI3MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjkiIHgyPSI2ODkiIHkyPSIyNjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjY1IiB4Mj0iNjg5IiB5Mj0iMjY1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2MiIgeDI9IjY4OSIgeTI9IjI2MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNTgiIHgyPSI2ODkiIHkyPSIyNTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjU0IiB4Mj0iNjg5IiB5Mj0iMjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI1MCIgeDI9IjY4OSIgeTI9IjI1MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNDYiIHgyPSI2ODkiIHkyPSIyNDYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQyIiB4Mj0iNjg5IiB5Mj0iMjQyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzOCIgeDI9IjY4OSIgeTI9IjIzOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzQiIHgyPSI2ODkiIHkyPSIyMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjMxIiB4Mj0iNjg5IiB5Mj0iMjMxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIyNyIgeDI9IjY4OSIgeTI9IjIyNyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjMiIHgyPSI2ODkiIHkyPSIyMjMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjE5IiB4Mj0iNjg5IiB5Mj0iMjE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxNSIgeDI9IjY4OSIgeTI9IjIxNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTEiIHgyPSI2ODkiIHkyPSIyMTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjA3IiB4Mj0iNjg5IiB5Mj0iMjA3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwNCIgeDI9IjY4OSIgeTI9IjIwNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDAiIHgyPSI2ODkiIHkyPSIyMDAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTk2IiB4Mj0iNjg5IiB5Mj0iMTk2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE5MiIgeDI9IjY4OSIgeTI9IjE5MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxODgiIHgyPSI2ODkiIHkyPSIxODgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTg0IiB4Mj0iNjg5IiB5Mj0iMTg0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4MCIgeDI9IjY4OSIgeTI9IjE4MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzciIHgyPSI2ODkiIHkyPSIxNzciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTczIiB4Mj0iNjg5IiB5Mj0iMTczIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE2OSIgeDI9IjY4OSIgeTI9IjE2OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjUiIHgyPSI2ODkiIHkyPSIxNjUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTYxIiB4Mj0iNjg5IiB5Mj0iMTYxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1NyIgeDI9IjY4OSIgeTI9IjE1NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTMiIHgyPSI2ODkiIHkyPSIxNTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQ5IiB4Mj0iNjg5IiB5Mj0iMTQ5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0NiIgeDI9IjY4OSIgeTI9IjE0NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDIiIHgyPSI2ODkiIHkyPSIxNDIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTM4IiB4Mj0iNjg5IiB5Mj0iMTM4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzNCIgeDI9IjY4OSIgeTI9IjEzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzAiIHgyPSI2ODkiIHkyPSIxMzAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTI2IiB4Mj0iNjg5IiB5Mj0iMTI2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyMiIgeDI9IjY4OSIgeTI9IjEyMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMTkiIHgyPSI2ODkiIHkyPSIxMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTE1IiB4Mj0iNjg5IiB5Mj0iMTE1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjExMSIgeDI9IjY4OSIgeTI9IjExMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDciIHgyPSI2ODkiIHkyPSIxMDciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTAzIiB4Mj0iNjg5IiB5Mj0iMTAzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijk5IiB4Mj0iNjg5IiB5Mj0iOTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTUiIHgyPSI2ODkiIHkyPSI5NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI5MiIgeDI9IjY4OSIgeTI9IjkyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijg4IiB4Mj0iNjg5IiB5Mj0iODgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODQiIHgyPSI2ODkiIHkyPSI4NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4MCIgeDI9IjY4OSIgeTI9IjgwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijc2IiB4Mj0iNjg5IiB5Mj0iNzYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzIiIHgyPSI2ODkiIHkyPSI3MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2OCIgeDI9IjY4OSIgeTI9IjY4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjY0IiB4Mj0iNjg5IiB5Mj0iNjQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjEiIHgyPSI2ODkiIHkyPSI2MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI1NyIgeDI9IjY4OSIgeTI9IjU3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjUzIiB4Mj0iNjg5IiB5Mj0iNTMiLz4KPHRleHQgeD0iMzAiIHk9IjE4NiIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgdHJhbnNmb3JtPSJyb3RhdGUoMjcwLCAzMCwgMTg2KSI+CklOVCArIGR1ZWxzIHdvbiBwZXIgOTAKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTQ3IiB5MT0iMzE5IiB4Mj0iMTQ3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMwMiIgeTE9IjMxOSIgeDI9IjMwMiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NTYiIHkxPSIzMTkiIHgyPSI0NTYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjExIiB5MT0iMzE5IiB4Mj0iNjExIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI4MSIgeDI9IjY4OSIgeTI9IjI4MSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNDIiIHgyPSI2ODkiIHkyPSIyNDIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjA0IiB4Mj0iNjg5IiB5Mj0iMjA0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE2NSIgeDI9IjY4OSIgeTI9IjE2NSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMjYiIHgyPSI2ODkiIHkyPSIxMjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODgiIHgyPSI2ODkiIHkyPSI4OCIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjksNTIgNjksMzE5ICIvPgo8dGV4dCB4PSI2MCIgeT0iMzE5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMzE5IDY5LDMxOSAiLz4KPHRleHQgeD0iNjAiIHk9IjI4MSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC41CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDI4MSA2OSwyODEgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyNDIiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwyNDIgNjksMjQyICIvPgo8dGV4dCB4PSI2MCIgeT0iMjA0IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoxLjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjA0IDY5LDIwNCAiLz4KPHRleHQgeD0iNjAiIHk9IjE2NSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMi4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDE2NSA2OSwxNjUgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxMjYiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxMjYgNjksMTI2ICIvPgo8dGV4dCB4PSI2MCIgeT0iODgiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjMuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCw4OCA2OSw4OCAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjcwLDMyMCA2ODksMzIwICIvPgo8dGV4dCB4PSIxNDciIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkRhcnlsIEphbm1hYXQKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTQ3LDMyMCAxNDcsMzI1ICIvPgo8dGV4dCB4PSIzMDIiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+Ckdpb3Zhbm5pIHZhbiBCcm9uY2tob3JzdAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIzMDIsMzIwIDMwMiwzMjUgIi8+Cjx0ZXh0IHg9IjQ1NiIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KR3JlZ29yeSB2YW4gZGVyIFdpZWwKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDU2LDMyMCA0NTYsMzI1ICIvPgo8dGV4dCB4PSI2MTEiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+Cldlc2xleSBIb2VkdAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2MTEsMzIwIDYxMSwzMjUgIi8+CjxyZWN0IHg9IjEwMCIgeT0iMTI4IiB3aWR0aD0iNDQiIGhlaWdodD0iMTkxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMTUwIiB5PSIxMjMiIHdpZHRoPSI0MyIgaGVpZ2h0PSIxOTYiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIyNTUiIHk9IjEyNiIgd2lkdGg9IjQ0IiBoZWlnaHQ9IjE5MyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjMwNSIgeT0iMTA1IiB3aWR0aD0iNDMiIGhlaWdodD0iMjE0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNDEwIiB5PSI4NyIgd2lkdGg9IjQzIiBoZWlnaHQ9IjIzMiIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjQ1OSIgeT0iMTA4IiB3aWR0aD0iNDQiIGhlaWdodD0iMjExIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNTY1IiB5PSIxNjAiIHdpZHRoPSI0MyIgaGVpZ2h0PSIxNTkiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI2MTQiIHk9IjE0MSIgd2lkdGg9IjQ0IiBoZWlnaHQ9IjE3OCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+Cjwvc3ZnPg==)

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KR2lvdmFubmkgdmFuIEJyb25ja2hvcnN0OiBpbnRlcmNlcHRpb25zICsgZHVlbHMgd29uIHBlciA5MCBieSBzZWFzb24KPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iOTAiIHkxPSIzMTkiIHgyPSI5MCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMzEiIHkxPSIzMTkiIHgyPSIxMzEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTczIiB5MT0iMzE5IiB4Mj0iMTczIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIxNCIgeTE9IjMxOSIgeDI9IjIxNCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNTUiIHkxPSIzMTkiIHgyPSIyNTUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjk2IiB5MT0iMzE5IiB4Mj0iMjk2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMzOCIgeTE9IjMxOSIgeDI9IjMzOCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNzkiIHkxPSIzMTkiIHgyPSIzNzkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDIwIiB5MT0iMzE5IiB4Mj0iNDIwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ2MiIgeTE9IjMxOSIgeDI9IjQ2MiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MDMiIHkxPSIzMTkiIHgyPSI1MDMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTQ0IiB5MT0iMzE5IiB4Mj0iNTQ0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU4NSIgeTE9IjMxOSIgeDI9IjU4NSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MjciIHkxPSIzMTkiIHgyPSI2MjciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjY4IiB5MT0iMzE5IiB4Mj0iNjY4IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxNiIgeDI9IjY4OSIgeTI9IjMxNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTMiIHgyPSI2ODkiIHkyPSIzMTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzEwIiB4Mj0iNjg5IiB5Mj0iMzEwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwNyIgeDI9IjY4OSIgeTI9IjMwNyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMDMiIHgyPSI2ODkiIHkyPSIzMDMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzAwIiB4Mj0iNjg5IiB5Mj0iMzAwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI5NyIgeDI9IjY4OSIgeTI9IjI5NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTQiIHgyPSI2ODkiIHkyPSIyOTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjkxIiB4Mj0iNjg5IiB5Mj0iMjkxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI4NyIgeDI9IjY4OSIgeTI9IjI4NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODQiIHgyPSI2ODkiIHkyPSIyODQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjgxIiB4Mj0iNjg5IiB5Mj0iMjgxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3OCIgeDI9IjY4OSIgeTI9IjI3OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzUiIHgyPSI2ODkiIHkyPSIyNzUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjcxIiB4Mj0iNjg5IiB5Mj0iMjcxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2OCIgeDI9IjY4OSIgeTI9IjI2OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjUiIHgyPSI2ODkiIHkyPSIyNjUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjYyIiB4Mj0iNjg5IiB5Mj0iMjYyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI1OSIgeDI9IjY4OSIgeTI9IjI1OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNTUiIHgyPSI2ODkiIHkyPSIyNTUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjUyIiB4Mj0iNjg5IiB5Mj0iMjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0OSIgeDI9IjY4OSIgeTI9IjI0OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNDYiIHgyPSI2ODkiIHkyPSIyNDYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQzIiB4Mj0iNjg5IiB5Mj0iMjQzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzOSIgeDI9IjY4OSIgeTI9IjIzOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzYiIHgyPSI2ODkiIHkyPSIyMzYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjMzIiB4Mj0iNjg5IiB5Mj0iMjMzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzMCIgeDI9IjY4OSIgeTI9IjIzMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjciIHgyPSI2ODkiIHkyPSIyMjciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjIzIiB4Mj0iNjg5IiB5Mj0iMjIzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIyMCIgeDI9IjY4OSIgeTI9IjIyMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTciIHgyPSI2ODkiIHkyPSIyMTciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjE0IiB4Mj0iNjg5IiB5Mj0iMjE0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxMSIgeDI9IjY4OSIgeTI9IjIxMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDciIHgyPSI2ODkiIHkyPSIyMDciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjA0IiB4Mj0iNjg5IiB5Mj0iMjA0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwMSIgeDI9IjY4OSIgeTI9IjIwMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxOTgiIHgyPSI2ODkiIHkyPSIxOTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTk1IiB4Mj0iNjg5IiB5Mj0iMTk1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE5MSIgeDI9IjY4OSIgeTI9IjE5MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxODgiIHgyPSI2ODkiIHkyPSIxODgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTg1IiB4Mj0iNjg5IiB5Mj0iMTg1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4MiIgeDI9IjY4OSIgeTI9IjE4MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzkiIHgyPSI2ODkiIHkyPSIxNzkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTc1IiB4Mj0iNjg5IiB5Mj0iMTc1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE3MiIgeDI9IjY4OSIgeTI9IjE3MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjkiIHgyPSI2ODkiIHkyPSIxNjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTY2IiB4Mj0iNjg5IiB5Mj0iMTY2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE2MyIgeDI9IjY4OSIgeTI9IjE2MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTkiIHgyPSI2ODkiIHkyPSIxNTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTU2IiB4Mj0iNjg5IiB5Mj0iMTU2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1MyIgeDI9IjY4OSIgeTI9IjE1MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTAiIHgyPSI2ODkiIHkyPSIxNTAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQ3IiB4Mj0iNjg5IiB5Mj0iMTQ3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0MyIgeDI9IjY4OSIgeTI9IjE0MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDAiIHgyPSI2ODkiIHkyPSIxNDAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTM3IiB4Mj0iNjg5IiB5Mj0iMTM3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzNCIgeDI9IjY4OSIgeTI9IjEzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzEiIHgyPSI2ODkiIHkyPSIxMzEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTI3IiB4Mj0iNjg5IiB5Mj0iMTI3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyNCIgeDI9IjY4OSIgeTI9IjEyNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMjEiIHgyPSI2ODkiIHkyPSIxMjEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTE4IiB4Mj0iNjg5IiB5Mj0iMTE4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjExNSIgeDI9IjY4OSIgeTI9IjExNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMTEiIHgyPSI2ODkiIHkyPSIxMTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTA4IiB4Mj0iNjg5IiB5Mj0iMTA4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEwNSIgeDI9IjY4OSIgeTI9IjEwNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDIiIHgyPSI2ODkiIHkyPSIxMDIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTkiIHgyPSI2ODkiIHkyPSI5OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI5NSIgeDI9IjY4OSIgeTI9Ijk1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjkyIiB4Mj0iNjg5IiB5Mj0iOTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODkiIHgyPSI2ODkiIHkyPSI4OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4NiIgeDI9IjY4OSIgeTI9Ijg2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjgzIiB4Mj0iNjg5IiB5Mj0iODMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzkiIHgyPSI2ODkiIHkyPSI3OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI3NiIgeDI9IjY4OSIgeTI9Ijc2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjczIiB4Mj0iNjg5IiB5Mj0iNzMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzAiIHgyPSI2ODkiIHkyPSI3MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2NyIgeDI9IjY4OSIgeTI9IjY3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjYzIiB4Mj0iNjg5IiB5Mj0iNjMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjAiIHgyPSI2ODkiIHkyPSI2MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI1NyIgeDI9IjY4OSIgeTI9IjU3Ii8+Cjx0ZXh0IHg9IjMwIiB5PSIxODciIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHRyYW5zZm9ybT0icm90YXRlKDI3MCwgMzAsIDE4NykiPgpwZXIgOTAKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTczIiB5MT0iMzE5IiB4Mj0iMTczIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM3OSIgeTE9IjMxOSIgeDI9IjM3OSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1ODUiIHkxPSIzMTkiIHgyPSI1ODUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTkiIHgyPSI2ODkiIHkyPSIzMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjg3IiB4Mj0iNjg5IiB5Mj0iMjg3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI1NSIgeDI9IjY4OSIgeTI9IjI1NSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjMiIHgyPSI2ODkiIHkyPSIyMjMiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTkxIiB4Mj0iNjg5IiB5Mj0iMTkxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1OSIgeDI9IjY4OSIgeTI9IjE1OSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMjciIHgyPSI2ODkiIHkyPSIxMjciLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTUiIHgyPSI2ODkiIHkyPSI5NSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2MyIgeDI9IjY4OSIgeTI9IjYzIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2OSw1NCA2OSwzMTkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIzMTkiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwzMTkgNjksMzE5ICIvPgo8dGV4dCB4PSI2MCIgeT0iMjg3IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowLjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjg3IDY5LDI4NyAiLz4KPHRleHQgeD0iNjAiIHk9IjI1NSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMS4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDI1NSA2OSwyNTUgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyMjMiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwyMjMgNjksMjIzICIvPgo8dGV4dCB4PSI2MCIgeT0iMTkxIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMTkxIDY5LDE5MSAiLz4KPHRleHQgeD0iNjAiIHk9IjE1OSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMi41CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDE1OSA2OSwxNTkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxMjciIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjMuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxMjcgNjksMTI3ICIvPgo8dGV4dCB4PSI2MCIgeT0iOTUiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjMuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCw5NSA2OSw5NSAiLz4KPHRleHQgeD0iNjAiIHk9IjYzIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgo0LjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsNjMgNjksNjMgIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI3MCwzMjAgNjg5LDMyMCAiLz4KPHRleHQgeD0iMTczIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDA0CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjE3MywzMjAgMTczLDMyNSAiLz4KPHRleHQgeD0iMzc5IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDA1CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM3OSwzMjAgMzc5LDMyNSAiLz4KPHRleHQgeD0iNTg1IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDA2CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU4NSwzMjAgNTg1LDMyNSAiLz4KPHJlY3QgeD0iMTAwIiB5PSIxNzkiIHdpZHRoPSIxNDUiIGhlaWdodD0iMTQwIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMzA3IiB5PSI4OSIgd2lkdGg9IjE0NCIgaGVpZ2h0PSIyMzAiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI1MTMiIHk9IjE3NCIgd2lkdGg9IjE0NSIgaGVpZ2h0PSIxNDUiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8L3N2Zz4=)

## Discussion

The results are read against the hypotheses stated in the Introduction.

### 1. Sustained quality vs the same league-season average

The benchmark table compares each player's per-90 output with the
minutes-weighted average of the defender pool in the exact leagues and seasons
he played. A positive diff means the player performed above the typical defender
of his own competitions — the fairest test available when careers span different
leagues and eras. Players whose coverage is thin should be read with extra
caution: a handful of appearances can swing a per-90 rate sharply.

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
be read as career figures. International football, where many of these defenders
earned most of their fame, is largely absent from the extract. All figures are
archive records computed from the matches present in the database, not official
career marks.

## Conclusion

This study asked how Giovanni van Bronckhorst's per-90 output compared with the
other retired defenders and with the average defender of the same league and
season — and whether the numbers matched his reputation. The per-90 rates,
head-to-head table, benchmark ranking and season charts in the Results section
answer that question directly, within the limits of the coverage the database
provides.

The analysis is fully reproducible: every table and figure is generated from the
extracted CSVs by the Rust cells in this notebook, and the same pipeline can be
applied unchanged to any other player in the "A Look Back (Player Edition)"
series.
