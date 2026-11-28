---
title: 'A Look Back (Player): Patrice Evra'
description:
  "How good were the era's most celebrated retired defenders, and what separated
  a goalscorer from a creator, a stopper from a distributor?"
author: hieudoan
date: '2026-11-28T16:06'
tags: [football, analysis, player, defender, mars, sqlite]
---

# A Look Back (Player): Patrice Evra

## Abstract

How good were the era's most celebrated retired defenders, and what separated a
goalscorer from a creator, a stopper from a distributor? This study answers it
for **Patrice Evra** — left-back, the relentless — using per-match player
statistics drawn from the Soccers football database. Every rate is expressed per
90 minutes so that longevity and cameos are not confused with quality, and each
player is benchmarked against the average defender in the same league and season
he played. All computation runs in Rust inside a `.mars` notebook (polars +
plotters — charts as inline SVG), and every table and figure is generated from
the extracted CSVs.

## Keywords

**Keywords:** football, analysis, player, defender, patrice-evra, mars, sqlite

## Table of contents

- [Abstract](#abstract)
- [Keywords](#keywords)
- [Introduction](#introduction)
- [Methods](#methods)
- [Results](#results)
  - [Coverage](#coverage)
  - [Data loading and match context](#data-loading-and-match-context)
  - [Career overview](#career-overview)
  - [Patrice Evra: season-by-season](#patrice-evra-season-by-season)
  - [Patrice Evra: competitions](#patrice-evra-competitions)
  - [Patrice Evra: clubs](#patrice-evra-clubs)
  - [Patrice Evra: goals and assists by season](#patrice-evra-goals-and-assists-by-season)
  - [Head-to-head: the retired defenders](#head-to-head-the-retired-defenders)
  - [Defensive output vs the defender average](#defensive-output-vs-the-defender-average)
  - [Benchmark comparison](#benchmark-comparison)
- [Discussion](#discussion)
- [Conclusion](#conclusion)

## Introduction

This edition of the "A Look Back (Player Edition)" series profiles 3 retired
defenders — Eric Abidal, Patrice Evra, Lilian Thuram — whose careers defined
European football across three decades.

This edition turns to **Patrice Evra** (left-back, the relentless) — Manchester
United, Inter and France's indefatigable left-back, a Champions League winner
and France's most capped full-back whose engine and delivery defined a decorated
career. He is profiled alongside Eric Abidal and Lilian Thuram.

Where a striker's record is measured in goals and a midfielder's in chances
created, every career is measured in what the numbers can and cannot prove. This
notebook focuses on the statistics that define the position and benchmarks each
player against the average defender from the same league and season — the
fairest comparison available when the careers span different leagues and eras.

The guiding question:

> **Across the matches the database covers, how did Patrice Evra's per-90 output
> compare with the other retired defenders and with the typical defender of his
> league and season — and did the numbers match the way he is remembered?**

## Introduction

**Patrice Evra** is Manchester United, Inter and France's indefatigable
left-back, a Champions League winner and France's most capped full-back whose
engine and delivery defined a decorated career. He is one of the retired
defenders profiled in this edition of the "A Look Back (Player Edition)" series,
alongside Eric Abidal and Lilian Thuram.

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
CSVs and filters the 3 players' rows; plain Rust joins match context by fixture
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
sample it describes. For Patrice Evra in particular the recorded sample may be
only a handful of matches; treat thin samples as illustrations of the recorded
games, not career measures.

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
let wanted = ["Eric-Sylvain Bilal Abidal", "Patrice Evra", "Lilian Thuram"];
let short = ["Eric Abidal", "Patrice Evra", "Lilian Thuram"];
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
Eric-Sylvain Bilal Abidal -> player_id 12448
Patrice Evra -> player_id 14664
Lilian Thuram -> player_id 13573
player-match rows for the three players: 181
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 158 | bench-listed rows skipped: 23 | unresolved matches: 0
  Eric-Sylvain Bilal Abidal: 0 appearances
  Patrice Evra: 30 appearances
  Lilian Thuram: 29 appearances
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
Eric-Sylvain Bilal Abidal -> player_id 12448
Patrice Evra -> player_id 14664
Lilian Thuram -> player_id 13573
player-match rows for the three players: 181
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 158 | bench-listed rows skipped: 23 | unresolved matches: 0
  Eric-Sylvain Bilal Abidal: 0 appearances
  Patrice Evra: 30 appearances
  Lilian Thuram: 29 appearances
```

| player        | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| ------------- | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Eric Abidal   | 99   | 91  | 0     | 7       | 0.08    | 1.3               | 1.6           | 56.0       | 86.0       | 74.7       | 1.21      | 0.0         | 43           | 86  |
| Lilian Thuram | 29   | 25  | 0     | 1       | 0.04    | 0.6               | 0.7           | 65.4       | 91.2       | 66.7       | 1.37      | 0.0         | 12           | 27  |
| Patrice Evra  | 30   | 27  | 2     | 3       | 0.19    | 1.1               | 1.6           | 56.0       | 82.2       | 56.1       | 1.32      | 0.0         | 15           | 25  |

### Patrice Evra: match-by-match

```rust

// ---- Patrice Evra: match-by-match record ----
let pname = "Patrice Evra";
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
Eric-Sylvain Bilal Abidal -> player_id 12448
Patrice Evra -> player_id 14664
Lilian Thuram -> player_id 13573
player-match rows for the three players: 181
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 158 | bench-listed rows skipped: 23 | unresolved matches: 0
  Eric-Sylvain Bilal Abidal: 0 appearances
  Patrice Evra: 30 appearances
  Lilian Thuram: 29 appearances
```

| player        | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| ------------- | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Eric Abidal   | 99   | 91  | 0     | 7       | 0.08    | 1.3               | 1.6           | 56.0       | 86.0       | 74.7       | 1.21      | 0.0         | 43           | 86  |
| Lilian Thuram | 29   | 25  | 0     | 1       | 0.04    | 0.6               | 0.7           | 65.4       | 91.2       | 66.7       | 1.37      | 0.0         | 12           | 27  |
| Patrice Evra  | 30   | 27  | 2     | 3       | 0.19    | 1.1               | 1.6           | 56.0       | 82.2       | 56.1       | 1.32      | 0.0         | 15           | 25  |

| date       | competition | opponent      | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | ------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2004-05-26 | Europe      | H Porto       | 0-3   | L   | 90   | 1   | 1-4       | 75.0   | 1     | 0   |     |
| 2009-05-27 | Europe      | A Barcelona   | 0-2   | L   | 90   | 0   | 3-0       | 85.4   | 2     | 0   |     |
| 2011-05-28 | Europe      | A Barcelona   | 1-3   | L   | 90   | 4   | 3-2       | 81.3   | 0     | 0   |     |
| 2015-06-06 | Europe      | H Barcelona   | 1-3   | L   | 88   | 0   | 1-3       | 78.6   | 4     | 0   |     |
| 2015-08-23 | Serie A     | H Udinese     | 0-1   | L   | 90   | 0   | 1-1       | 76.5   | 1     | 0   |     |
| 2015-08-30 | Serie A     | A Roma        | 1-2   | L   | 79   | 0   | 0-2       | 59.0   | 3     | 0   |     |
| 2015-09-20 | Serie A     | A Genoa       | 2-0   | W   | 90   | 2   | 1-3       | 86.2   | 2     | 0   | CS  |
| 2015-09-26 | Serie A     | A Napoli      | 1-2   | L   | 90   | 2   | 1-0       | 85.2   | 3     | 0   |     |
| 2015-10-04 | Serie A     | H Bologna     | 3-1   | W   | 17   | 2   | 1-1       | 90.2   | 0     | 0   |     |
| 2015-10-18 | Serie A     | A Inter Milan | 0-0   | D   | 90   | 2   | 1-1       | 76.9   | 1     | 0   | CS  |
| 2015-10-25 | Serie A     | H Atalanta    | 2-0   | W   | 90   | 0   | 2-3       | 79.7   | 0     | 0   | CS  |
| 2015-10-31 | Serie A     | H Torino      | 2-1   | W   | 90   | 0   | 0-1       | 91.2   | 2     | 0   |     |
| 2015-11-08 | Serie A     | A Empoli      | 3-1   | W   | 68   | 0   | 1-0       | 90.3   | 2     | 0   |     |
| 2015-11-21 | Serie A     | H Milan       | 1-0   | W   | 27   | 1   | 0-0       | 82.4   | 1     | 0   | CS  |
| 2015-11-29 | Serie A     | A Palermo     | 3-0   | W   | 90   | 1   | 3-0       | 75.7   | 0     | 0   | CS  |
| 2015-12-04 | Serie A     | A Lazio       | 2-0   | W   | 70   | 0   | 0-2       | 75.0   | 1     | 0   | CS  |
| 2015-12-13 | Serie A     | H Fiorentina  | 3-1   | W   | 76   | 0   | 1-1       | 73.3   | 1     | 0   |     |
| 2015-12-20 | Serie A     | A Carpi       | 3-2   | W   | 90   | 0   | 0-1       | 82.7   | 0     | 0   |     |
| 2016-01-10 | Serie A     | A Sampdoria   | 2-1   | W   | 90   | 1   | 3-0       | 84.3   | 1     | 0   |     |
| 2016-01-24 | Serie A     | H Roma        | 1-0   | W   | 90   | 0   | 3-1       | 90.6   | 2     | 0   | CS  |
| 2016-02-03 | Serie A     | H Genoa       | 1-0   | W   | 40   | 0   | 0-1       | 80.0   | 0     | 0   | CS  |
| 2016-02-13 | Serie A     | H Napoli      | 1-0   | W   | 90   | 1   | 1-2       | 87.0   | 2     | 0   | CS  |
| 2016-02-19 | Serie A     | A Bologna     | 0-0   | D   | 90   | 1   | 2-1       | 80.7   | 1     | 0   | CS  |
| 2016-03-06 | Serie A     | A Atalanta    | 2-0   | W   | 90   | 3   | 1-1       | 74.2   | 1     | 0   | CS  |
| 2016-04-02 | Serie A     | H Empoli      | 1-0   | W   | 53   | 1   | 2-0       | 71.1   | 1     | 0   | CS  |
| 2016-04-09 | Serie A     | A Milan       | 2-1   | W   | 84   | 0   | 1-0       | 62.5   | 0     | 0   |     |
| 2016-04-17 | Serie A     | H Palermo     | 4-0   | W   | 76   | 2   | 5-0       | 85.7   | 3     | 0   | CS  |
| 2016-04-24 | Serie A     | A Fiorentina  | 2-1   | W   | 90   | 0   | 1-2       | 73.9   | 0     | 0   |     |
| 2016-05-01 | Serie A     | H Carpi       | 2-0   | W   | 90   | 1   | 3-0       | 95.6   | 0     | 0   | CS  |
| 2016-05-14 | Serie A     | H Sampdoria   | 5-0   | W   | 90   | 3   | 0-0       | 87.7   | 0     | 0   | CS  |

### Patrice Evra: season-by-season

```rust

// ---- Patrice Evra: season-by-season defensive record ----
let pname = "Patrice Evra";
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
Eric-Sylvain Bilal Abidal -> player_id 12448
Patrice Evra -> player_id 14664
Lilian Thuram -> player_id 13573
player-match rows for the three players: 181
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 158 | bench-listed rows skipped: 23 | unresolved matches: 0
  Eric-Sylvain Bilal Abidal: 0 appearances
  Patrice Evra: 30 appearances
  Lilian Thuram: 29 appearances
```

| player        | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| ------------- | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Eric Abidal   | 99   | 91  | 0     | 7       | 0.08    | 1.3               | 1.6           | 56.0       | 86.0       | 74.7       | 1.21      | 0.0         | 43           | 86  |
| Lilian Thuram | 29   | 25  | 0     | 1       | 0.04    | 0.6               | 0.7           | 65.4       | 91.2       | 66.7       | 1.37      | 0.0         | 12           | 27  |
| Patrice Evra  | 30   | 27  | 2     | 3       | 0.19    | 1.1               | 1.6           | 56.0       | 82.2       | 56.1       | 1.32      | 0.0         | 15           | 25  |

| date       | competition | opponent      | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | ------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2004-05-26 | Europe      | H Porto       | 0-3   | L   | 90   | 1   | 1-4       | 75.0   | 1     | 0   |     |
| 2009-05-27 | Europe      | A Barcelona   | 0-2   | L   | 90   | 0   | 3-0       | 85.4   | 2     | 0   |     |
| 2011-05-28 | Europe      | A Barcelona   | 1-3   | L   | 90   | 4   | 3-2       | 81.3   | 0     | 0   |     |
| 2015-06-06 | Europe      | H Barcelona   | 1-3   | L   | 88   | 0   | 1-3       | 78.6   | 4     | 0   |     |
| 2015-08-23 | Serie A     | H Udinese     | 0-1   | L   | 90   | 0   | 1-1       | 76.5   | 1     | 0   |     |
| 2015-08-30 | Serie A     | A Roma        | 1-2   | L   | 79   | 0   | 0-2       | 59.0   | 3     | 0   |     |
| 2015-09-20 | Serie A     | A Genoa       | 2-0   | W   | 90   | 2   | 1-3       | 86.2   | 2     | 0   | CS  |
| 2015-09-26 | Serie A     | A Napoli      | 1-2   | L   | 90   | 2   | 1-0       | 85.2   | 3     | 0   |     |
| 2015-10-04 | Serie A     | H Bologna     | 3-1   | W   | 17   | 2   | 1-1       | 90.2   | 0     | 0   |     |
| 2015-10-18 | Serie A     | A Inter Milan | 0-0   | D   | 90   | 2   | 1-1       | 76.9   | 1     | 0   | CS  |
| 2015-10-25 | Serie A     | H Atalanta    | 2-0   | W   | 90   | 0   | 2-3       | 79.7   | 0     | 0   | CS  |
| 2015-10-31 | Serie A     | H Torino      | 2-1   | W   | 90   | 0   | 0-1       | 91.2   | 2     | 0   |     |
| 2015-11-08 | Serie A     | A Empoli      | 3-1   | W   | 68   | 0   | 1-0       | 90.3   | 2     | 0   |     |
| 2015-11-21 | Serie A     | H Milan       | 1-0   | W   | 27   | 1   | 0-0       | 82.4   | 1     | 0   | CS  |
| 2015-11-29 | Serie A     | A Palermo     | 3-0   | W   | 90   | 1   | 3-0       | 75.7   | 0     | 0   | CS  |
| 2015-12-04 | Serie A     | A Lazio       | 2-0   | W   | 70   | 0   | 0-2       | 75.0   | 1     | 0   | CS  |
| 2015-12-13 | Serie A     | H Fiorentina  | 3-1   | W   | 76   | 0   | 1-1       | 73.3   | 1     | 0   |     |
| 2015-12-20 | Serie A     | A Carpi       | 3-2   | W   | 90   | 0   | 0-1       | 82.7   | 0     | 0   |     |
| 2016-01-10 | Serie A     | A Sampdoria   | 2-1   | W   | 90   | 1   | 3-0       | 84.3   | 1     | 0   |     |
| 2016-01-24 | Serie A     | H Roma        | 1-0   | W   | 90   | 0   | 3-1       | 90.6   | 2     | 0   | CS  |
| 2016-02-03 | Serie A     | H Genoa       | 1-0   | W   | 40   | 0   | 0-1       | 80.0   | 0     | 0   | CS  |
| 2016-02-13 | Serie A     | H Napoli      | 1-0   | W   | 90   | 1   | 1-2       | 87.0   | 2     | 0   | CS  |
| 2016-02-19 | Serie A     | A Bologna     | 0-0   | D   | 90   | 1   | 2-1       | 80.7   | 1     | 0   | CS  |
| 2016-03-06 | Serie A     | A Atalanta    | 2-0   | W   | 90   | 3   | 1-1       | 74.2   | 1     | 0   | CS  |
| 2016-04-02 | Serie A     | H Empoli      | 1-0   | W   | 53   | 1   | 2-0       | 71.1   | 1     | 0   | CS  |
| 2016-04-09 | Serie A     | A Milan       | 2-1   | W   | 84   | 0   | 1-0       | 62.5   | 0     | 0   |     |
| 2016-04-17 | Serie A     | H Palermo     | 4-0   | W   | 76   | 2   | 5-0       | 85.7   | 3     | 0   | CS  |
| 2016-04-24 | Serie A     | A Fiorentina  | 2-1   | W   | 90   | 0   | 1-2       | 73.9   | 0     | 0   |     |
| 2016-05-01 | Serie A     | H Carpi       | 2-0   | W   | 90   | 1   | 3-0       | 95.6   | 0     | 0   | CS  |
| 2016-05-14 | Serie A     | H Sampdoria   | 5-0   | W   | 90   | 3   | 0-0       | 87.7   | 0     | 0   | CS  |

| season | competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2003   | Europe      | 1    | 1   | 1.0     | 1.0           | 20.0       | 75.0       | 64.0       | 1.00      | 0   | 3   |
| 2008   | Europe      | 1    | 1   | 0.0     | 3.0           | 100.0      | 85.4       | 41.0       | 2.00      | 0   | 2   |
| 2010   | Europe      | 1    | 1   | 4.0     | 3.0           | 60.0       | 81.3       | 32.0       | 0.00      | 0   | 3   |
| 2014   | Europe      | 1    | 1   | 0.0     | 1.0           | 25.0       | 78.6       | 28.6       | 4.09      | 0   | 3   |
| 2015   | Serie A     | 26   | 23  | 1.0     | 1.5           | 58.6       | 82.6       | 58.7       | 1.24      | 15  | 14  |

### Patrice Evra: competitions

```rust

// ---- Patrice Evra: output by competition ----
let pname = "Patrice Evra";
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
Eric-Sylvain Bilal Abidal -> player_id 12448
Patrice Evra -> player_id 14664
Lilian Thuram -> player_id 13573
player-match rows for the three players: 181
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 158 | bench-listed rows skipped: 23 | unresolved matches: 0
  Eric-Sylvain Bilal Abidal: 0 appearances
  Patrice Evra: 30 appearances
  Lilian Thuram: 29 appearances
```

| player        | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| ------------- | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Eric Abidal   | 99   | 91  | 0     | 7       | 0.08    | 1.3               | 1.6           | 56.0       | 86.0       | 74.7       | 1.21      | 0.0         | 43           | 86  |
| Lilian Thuram | 29   | 25  | 0     | 1       | 0.04    | 0.6               | 0.7           | 65.4       | 91.2       | 66.7       | 1.37      | 0.0         | 12           | 27  |
| Patrice Evra  | 30   | 27  | 2     | 3       | 0.19    | 1.1               | 1.6           | 56.0       | 82.2       | 56.1       | 1.32      | 0.0         | 15           | 25  |

| date       | competition | opponent      | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | ------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2004-05-26 | Europe      | H Porto       | 0-3   | L   | 90   | 1   | 1-4       | 75.0   | 1     | 0   |     |
| 2009-05-27 | Europe      | A Barcelona   | 0-2   | L   | 90   | 0   | 3-0       | 85.4   | 2     | 0   |     |
| 2011-05-28 | Europe      | A Barcelona   | 1-3   | L   | 90   | 4   | 3-2       | 81.3   | 0     | 0   |     |
| 2015-06-06 | Europe      | H Barcelona   | 1-3   | L   | 88   | 0   | 1-3       | 78.6   | 4     | 0   |     |
| 2015-08-23 | Serie A     | H Udinese     | 0-1   | L   | 90   | 0   | 1-1       | 76.5   | 1     | 0   |     |
| 2015-08-30 | Serie A     | A Roma        | 1-2   | L   | 79   | 0   | 0-2       | 59.0   | 3     | 0   |     |
| 2015-09-20 | Serie A     | A Genoa       | 2-0   | W   | 90   | 2   | 1-3       | 86.2   | 2     | 0   | CS  |
| 2015-09-26 | Serie A     | A Napoli      | 1-2   | L   | 90   | 2   | 1-0       | 85.2   | 3     | 0   |     |
| 2015-10-04 | Serie A     | H Bologna     | 3-1   | W   | 17   | 2   | 1-1       | 90.2   | 0     | 0   |     |
| 2015-10-18 | Serie A     | A Inter Milan | 0-0   | D   | 90   | 2   | 1-1       | 76.9   | 1     | 0   | CS  |
| 2015-10-25 | Serie A     | H Atalanta    | 2-0   | W   | 90   | 0   | 2-3       | 79.7   | 0     | 0   | CS  |
| 2015-10-31 | Serie A     | H Torino      | 2-1   | W   | 90   | 0   | 0-1       | 91.2   | 2     | 0   |     |
| 2015-11-08 | Serie A     | A Empoli      | 3-1   | W   | 68   | 0   | 1-0       | 90.3   | 2     | 0   |     |
| 2015-11-21 | Serie A     | H Milan       | 1-0   | W   | 27   | 1   | 0-0       | 82.4   | 1     | 0   | CS  |
| 2015-11-29 | Serie A     | A Palermo     | 3-0   | W   | 90   | 1   | 3-0       | 75.7   | 0     | 0   | CS  |
| 2015-12-04 | Serie A     | A Lazio       | 2-0   | W   | 70   | 0   | 0-2       | 75.0   | 1     | 0   | CS  |
| 2015-12-13 | Serie A     | H Fiorentina  | 3-1   | W   | 76   | 0   | 1-1       | 73.3   | 1     | 0   |     |
| 2015-12-20 | Serie A     | A Carpi       | 3-2   | W   | 90   | 0   | 0-1       | 82.7   | 0     | 0   |     |
| 2016-01-10 | Serie A     | A Sampdoria   | 2-1   | W   | 90   | 1   | 3-0       | 84.3   | 1     | 0   |     |
| 2016-01-24 | Serie A     | H Roma        | 1-0   | W   | 90   | 0   | 3-1       | 90.6   | 2     | 0   | CS  |
| 2016-02-03 | Serie A     | H Genoa       | 1-0   | W   | 40   | 0   | 0-1       | 80.0   | 0     | 0   | CS  |
| 2016-02-13 | Serie A     | H Napoli      | 1-0   | W   | 90   | 1   | 1-2       | 87.0   | 2     | 0   | CS  |
| 2016-02-19 | Serie A     | A Bologna     | 0-0   | D   | 90   | 1   | 2-1       | 80.7   | 1     | 0   | CS  |
| 2016-03-06 | Serie A     | A Atalanta    | 2-0   | W   | 90   | 3   | 1-1       | 74.2   | 1     | 0   | CS  |
| 2016-04-02 | Serie A     | H Empoli      | 1-0   | W   | 53   | 1   | 2-0       | 71.1   | 1     | 0   | CS  |
| 2016-04-09 | Serie A     | A Milan       | 2-1   | W   | 84   | 0   | 1-0       | 62.5   | 0     | 0   |     |
| 2016-04-17 | Serie A     | H Palermo     | 4-0   | W   | 76   | 2   | 5-0       | 85.7   | 3     | 0   | CS  |
| 2016-04-24 | Serie A     | A Fiorentina  | 2-1   | W   | 90   | 0   | 1-2       | 73.9   | 0     | 0   |     |
| 2016-05-01 | Serie A     | H Carpi       | 2-0   | W   | 90   | 1   | 3-0       | 95.6   | 0     | 0   | CS  |
| 2016-05-14 | Serie A     | H Sampdoria   | 5-0   | W   | 90   | 3   | 0-0       | 87.7   | 0     | 0   | CS  |

| season | competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2003   | Europe      | 1    | 1   | 1.0     | 1.0           | 20.0       | 75.0       | 64.0       | 1.00      | 0   | 3   |
| 2008   | Europe      | 1    | 1   | 0.0     | 3.0           | 100.0      | 85.4       | 41.0       | 2.00      | 0   | 2   |
| 2010   | Europe      | 1    | 1   | 4.0     | 3.0           | 60.0       | 81.3       | 32.0       | 0.00      | 0   | 3   |
| 2014   | Europe      | 1    | 1   | 0.0     | 1.0           | 25.0       | 78.6       | 28.6       | 4.09      | 0   | 3   |
| 2015   | Serie A     | 26   | 23  | 1.0     | 1.5           | 58.6       | 82.6       | 58.7       | 1.24      | 15  | 14  |

| competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Europe      | 4    | 4   | 1.3     | 2.0           | 47.1       | 79.4       | 0   | 11  |
| Serie A     | 26   | 23  | 1.0     | 1.5           | 58.6       | 82.6       | 15  | 14  |

### Patrice Evra: clubs

```rust

// ---- Patrice Evra: clubs ----
let pname = "Patrice Evra";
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
Eric-Sylvain Bilal Abidal -> player_id 12448
Patrice Evra -> player_id 14664
Lilian Thuram -> player_id 13573
player-match rows for the three players: 181
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 158 | bench-listed rows skipped: 23 | unresolved matches: 0
  Eric-Sylvain Bilal Abidal: 0 appearances
  Patrice Evra: 30 appearances
  Lilian Thuram: 29 appearances
```

| player        | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| ------------- | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Eric Abidal   | 99   | 91  | 0     | 7       | 0.08    | 1.3               | 1.6           | 56.0       | 86.0       | 74.7       | 1.21      | 0.0         | 43           | 86  |
| Lilian Thuram | 29   | 25  | 0     | 1       | 0.04    | 0.6               | 0.7           | 65.4       | 91.2       | 66.7       | 1.37      | 0.0         | 12           | 27  |
| Patrice Evra  | 30   | 27  | 2     | 3       | 0.19    | 1.1               | 1.6           | 56.0       | 82.2       | 56.1       | 1.32      | 0.0         | 15           | 25  |

| date       | competition | opponent      | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | ------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2004-05-26 | Europe      | H Porto       | 0-3   | L   | 90   | 1   | 1-4       | 75.0   | 1     | 0   |     |
| 2009-05-27 | Europe      | A Barcelona   | 0-2   | L   | 90   | 0   | 3-0       | 85.4   | 2     | 0   |     |
| 2011-05-28 | Europe      | A Barcelona   | 1-3   | L   | 90   | 4   | 3-2       | 81.3   | 0     | 0   |     |
| 2015-06-06 | Europe      | H Barcelona   | 1-3   | L   | 88   | 0   | 1-3       | 78.6   | 4     | 0   |     |
| 2015-08-23 | Serie A     | H Udinese     | 0-1   | L   | 90   | 0   | 1-1       | 76.5   | 1     | 0   |     |
| 2015-08-30 | Serie A     | A Roma        | 1-2   | L   | 79   | 0   | 0-2       | 59.0   | 3     | 0   |     |
| 2015-09-20 | Serie A     | A Genoa       | 2-0   | W   | 90   | 2   | 1-3       | 86.2   | 2     | 0   | CS  |
| 2015-09-26 | Serie A     | A Napoli      | 1-2   | L   | 90   | 2   | 1-0       | 85.2   | 3     | 0   |     |
| 2015-10-04 | Serie A     | H Bologna     | 3-1   | W   | 17   | 2   | 1-1       | 90.2   | 0     | 0   |     |
| 2015-10-18 | Serie A     | A Inter Milan | 0-0   | D   | 90   | 2   | 1-1       | 76.9   | 1     | 0   | CS  |
| 2015-10-25 | Serie A     | H Atalanta    | 2-0   | W   | 90   | 0   | 2-3       | 79.7   | 0     | 0   | CS  |
| 2015-10-31 | Serie A     | H Torino      | 2-1   | W   | 90   | 0   | 0-1       | 91.2   | 2     | 0   |     |
| 2015-11-08 | Serie A     | A Empoli      | 3-1   | W   | 68   | 0   | 1-0       | 90.3   | 2     | 0   |     |
| 2015-11-21 | Serie A     | H Milan       | 1-0   | W   | 27   | 1   | 0-0       | 82.4   | 1     | 0   | CS  |
| 2015-11-29 | Serie A     | A Palermo     | 3-0   | W   | 90   | 1   | 3-0       | 75.7   | 0     | 0   | CS  |
| 2015-12-04 | Serie A     | A Lazio       | 2-0   | W   | 70   | 0   | 0-2       | 75.0   | 1     | 0   | CS  |
| 2015-12-13 | Serie A     | H Fiorentina  | 3-1   | W   | 76   | 0   | 1-1       | 73.3   | 1     | 0   |     |
| 2015-12-20 | Serie A     | A Carpi       | 3-2   | W   | 90   | 0   | 0-1       | 82.7   | 0     | 0   |     |
| 2016-01-10 | Serie A     | A Sampdoria   | 2-1   | W   | 90   | 1   | 3-0       | 84.3   | 1     | 0   |     |
| 2016-01-24 | Serie A     | H Roma        | 1-0   | W   | 90   | 0   | 3-1       | 90.6   | 2     | 0   | CS  |
| 2016-02-03 | Serie A     | H Genoa       | 1-0   | W   | 40   | 0   | 0-1       | 80.0   | 0     | 0   | CS  |
| 2016-02-13 | Serie A     | H Napoli      | 1-0   | W   | 90   | 1   | 1-2       | 87.0   | 2     | 0   | CS  |
| 2016-02-19 | Serie A     | A Bologna     | 0-0   | D   | 90   | 1   | 2-1       | 80.7   | 1     | 0   | CS  |
| 2016-03-06 | Serie A     | A Atalanta    | 2-0   | W   | 90   | 3   | 1-1       | 74.2   | 1     | 0   | CS  |
| 2016-04-02 | Serie A     | H Empoli      | 1-0   | W   | 53   | 1   | 2-0       | 71.1   | 1     | 0   | CS  |
| 2016-04-09 | Serie A     | A Milan       | 2-1   | W   | 84   | 0   | 1-0       | 62.5   | 0     | 0   |     |
| 2016-04-17 | Serie A     | H Palermo     | 4-0   | W   | 76   | 2   | 5-0       | 85.7   | 3     | 0   | CS  |
| 2016-04-24 | Serie A     | A Fiorentina  | 2-1   | W   | 90   | 0   | 1-2       | 73.9   | 0     | 0   |     |
| 2016-05-01 | Serie A     | H Carpi       | 2-0   | W   | 90   | 1   | 3-0       | 95.6   | 0     | 0   | CS  |
| 2016-05-14 | Serie A     | H Sampdoria   | 5-0   | W   | 90   | 3   | 0-0       | 87.7   | 0     | 0   | CS  |

| season | competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2003   | Europe      | 1    | 1   | 1.0     | 1.0           | 20.0       | 75.0       | 64.0       | 1.00      | 0   | 3   |
| 2008   | Europe      | 1    | 1   | 0.0     | 3.0           | 100.0      | 85.4       | 41.0       | 2.00      | 0   | 2   |
| 2010   | Europe      | 1    | 1   | 4.0     | 3.0           | 60.0       | 81.3       | 32.0       | 0.00      | 0   | 3   |
| 2014   | Europe      | 1    | 1   | 0.0     | 1.0           | 25.0       | 78.6       | 28.6       | 4.09      | 0   | 3   |
| 2015   | Serie A     | 26   | 23  | 1.0     | 1.5           | 58.6       | 82.6       | 58.7       | 1.24      | 15  | 14  |

| competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Europe      | 4    | 4   | 1.3     | 2.0           | 47.1       | 79.4       | 0   | 11  |
| Serie A     | 26   | 23  | 1.0     | 1.5           | 58.6       | 82.6       | 15  | 14  |

| club     | apps | 90s | INT /90 | duels won /90 | pass acc % | CS  |
| -------- | ---- | --- | ------- | ------------- | ---------- | --- |
| Juventus | 27   | 24  | 1.0     | 1.5           | 82.5       | 15  |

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
Eric-Sylvain Bilal Abidal -> player_id 12448
Patrice Evra -> player_id 14664
Lilian Thuram -> player_id 13573
player-match rows for the three players: 181
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 158 | bench-listed rows skipped: 23 | unresolved matches: 0
  Eric-Sylvain Bilal Abidal: 0 appearances
  Patrice Evra: 30 appearances
  Lilian Thuram: 29 appearances
```

| player        | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| ------------- | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Eric Abidal   | 99   | 91  | 0     | 7       | 0.08    | 1.3               | 1.6           | 56.0       | 86.0       | 74.7       | 1.21      | 0.0         | 43           | 86  |
| Lilian Thuram | 29   | 25  | 0     | 1       | 0.04    | 0.6               | 0.7           | 65.4       | 91.2       | 66.7       | 1.37      | 0.0         | 12           | 27  |
| Patrice Evra  | 30   | 27  | 2     | 3       | 0.19    | 1.1               | 1.6           | 56.0       | 82.2       | 56.1       | 1.32      | 0.0         | 15           | 25  |

| date       | competition | opponent      | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | ------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2004-05-26 | Europe      | H Porto       | 0-3   | L   | 90   | 1   | 1-4       | 75.0   | 1     | 0   |     |
| 2009-05-27 | Europe      | A Barcelona   | 0-2   | L   | 90   | 0   | 3-0       | 85.4   | 2     | 0   |     |
| 2011-05-28 | Europe      | A Barcelona   | 1-3   | L   | 90   | 4   | 3-2       | 81.3   | 0     | 0   |     |
| 2015-06-06 | Europe      | H Barcelona   | 1-3   | L   | 88   | 0   | 1-3       | 78.6   | 4     | 0   |     |
| 2015-08-23 | Serie A     | H Udinese     | 0-1   | L   | 90   | 0   | 1-1       | 76.5   | 1     | 0   |     |
| 2015-08-30 | Serie A     | A Roma        | 1-2   | L   | 79   | 0   | 0-2       | 59.0   | 3     | 0   |     |
| 2015-09-20 | Serie A     | A Genoa       | 2-0   | W   | 90   | 2   | 1-3       | 86.2   | 2     | 0   | CS  |
| 2015-09-26 | Serie A     | A Napoli      | 1-2   | L   | 90   | 2   | 1-0       | 85.2   | 3     | 0   |     |
| 2015-10-04 | Serie A     | H Bologna     | 3-1   | W   | 17   | 2   | 1-1       | 90.2   | 0     | 0   |     |
| 2015-10-18 | Serie A     | A Inter Milan | 0-0   | D   | 90   | 2   | 1-1       | 76.9   | 1     | 0   | CS  |
| 2015-10-25 | Serie A     | H Atalanta    | 2-0   | W   | 90   | 0   | 2-3       | 79.7   | 0     | 0   | CS  |
| 2015-10-31 | Serie A     | H Torino      | 2-1   | W   | 90   | 0   | 0-1       | 91.2   | 2     | 0   |     |
| 2015-11-08 | Serie A     | A Empoli      | 3-1   | W   | 68   | 0   | 1-0       | 90.3   | 2     | 0   |     |
| 2015-11-21 | Serie A     | H Milan       | 1-0   | W   | 27   | 1   | 0-0       | 82.4   | 1     | 0   | CS  |
| 2015-11-29 | Serie A     | A Palermo     | 3-0   | W   | 90   | 1   | 3-0       | 75.7   | 0     | 0   | CS  |
| 2015-12-04 | Serie A     | A Lazio       | 2-0   | W   | 70   | 0   | 0-2       | 75.0   | 1     | 0   | CS  |
| 2015-12-13 | Serie A     | H Fiorentina  | 3-1   | W   | 76   | 0   | 1-1       | 73.3   | 1     | 0   |     |
| 2015-12-20 | Serie A     | A Carpi       | 3-2   | W   | 90   | 0   | 0-1       | 82.7   | 0     | 0   |     |
| 2016-01-10 | Serie A     | A Sampdoria   | 2-1   | W   | 90   | 1   | 3-0       | 84.3   | 1     | 0   |     |
| 2016-01-24 | Serie A     | H Roma        | 1-0   | W   | 90   | 0   | 3-1       | 90.6   | 2     | 0   | CS  |
| 2016-02-03 | Serie A     | H Genoa       | 1-0   | W   | 40   | 0   | 0-1       | 80.0   | 0     | 0   | CS  |
| 2016-02-13 | Serie A     | H Napoli      | 1-0   | W   | 90   | 1   | 1-2       | 87.0   | 2     | 0   | CS  |
| 2016-02-19 | Serie A     | A Bologna     | 0-0   | D   | 90   | 1   | 2-1       | 80.7   | 1     | 0   | CS  |
| 2016-03-06 | Serie A     | A Atalanta    | 2-0   | W   | 90   | 3   | 1-1       | 74.2   | 1     | 0   | CS  |
| 2016-04-02 | Serie A     | H Empoli      | 1-0   | W   | 53   | 1   | 2-0       | 71.1   | 1     | 0   | CS  |
| 2016-04-09 | Serie A     | A Milan       | 2-1   | W   | 84   | 0   | 1-0       | 62.5   | 0     | 0   |     |
| 2016-04-17 | Serie A     | H Palermo     | 4-0   | W   | 76   | 2   | 5-0       | 85.7   | 3     | 0   | CS  |
| 2016-04-24 | Serie A     | A Fiorentina  | 2-1   | W   | 90   | 0   | 1-2       | 73.9   | 0     | 0   |     |
| 2016-05-01 | Serie A     | H Carpi       | 2-0   | W   | 90   | 1   | 3-0       | 95.6   | 0     | 0   | CS  |
| 2016-05-14 | Serie A     | H Sampdoria   | 5-0   | W   | 90   | 3   | 0-0       | 87.7   | 0     | 0   | CS  |

| season | competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2003   | Europe      | 1    | 1   | 1.0     | 1.0           | 20.0       | 75.0       | 64.0       | 1.00      | 0   | 3   |
| 2008   | Europe      | 1    | 1   | 0.0     | 3.0           | 100.0      | 85.4       | 41.0       | 2.00      | 0   | 2   |
| 2010   | Europe      | 1    | 1   | 4.0     | 3.0           | 60.0       | 81.3       | 32.0       | 0.00      | 0   | 3   |
| 2014   | Europe      | 1    | 1   | 0.0     | 1.0           | 25.0       | 78.6       | 28.6       | 4.09      | 0   | 3   |
| 2015   | Serie A     | 26   | 23  | 1.0     | 1.5           | 58.6       | 82.6       | 58.7       | 1.24      | 15  | 14  |

| competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Europe      | 4    | 4   | 1.3     | 2.0           | 47.1       | 79.4       | 0   | 11  |
| Serie A     | 26   | 23  | 1.0     | 1.5           | 58.6       | 82.6       | 15  | 14  |

| club     | apps | 90s | INT /90 | duels won /90 | pass acc % | CS  |
| -------- | ---- | --- | ------- | ------------- | ---------- | --- |
| Juventus | 27   | 24  | 1.0     | 1.5           | 82.5       | 15  |

| player        | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | CS  | GA  |
| ------------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | --- | --- |
| Eric Abidal   | 99   | 91  | 1.3     | 1.6           | 56.0       | 86.0       | 74.7       | 1.21      | 0.0         | 43  | 86  |
| Lilian Thuram | 29   | 25  | 0.6     | 0.7           | 65.4       | 91.2       | 66.7       | 1.37      | 0.0         | 12  | 27  |
| Patrice Evra  | 30   | 27  | 1.1     | 1.6           | 56.0       | 82.2       | 56.1       | 1.32      | 0.0         | 15  | 25  |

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
Eric-Sylvain Bilal Abidal -> player_id 12448
Patrice Evra -> player_id 14664
Lilian Thuram -> player_id 13573
player-match rows for the three players: 181
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 158 | bench-listed rows skipped: 23 | unresolved matches: 0
  Eric-Sylvain Bilal Abidal: 0 appearances
  Patrice Evra: 30 appearances
  Lilian Thuram: 29 appearances
defender-position players in master table: 2892
league-season defender pools: 80
```

| player        | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| ------------- | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Eric Abidal   | 99   | 91  | 0     | 7       | 0.08    | 1.3               | 1.6           | 56.0       | 86.0       | 74.7       | 1.21      | 0.0         | 43           | 86  |
| Lilian Thuram | 29   | 25  | 0     | 1       | 0.04    | 0.6               | 0.7           | 65.4       | 91.2       | 66.7       | 1.37      | 0.0         | 12           | 27  |
| Patrice Evra  | 30   | 27  | 2     | 3       | 0.19    | 1.1               | 1.6           | 56.0       | 82.2       | 56.1       | 1.32      | 0.0         | 15           | 25  |

| date       | competition | opponent      | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | ------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2004-05-26 | Europe      | H Porto       | 0-3   | L   | 90   | 1   | 1-4       | 75.0   | 1     | 0   |     |
| 2009-05-27 | Europe      | A Barcelona   | 0-2   | L   | 90   | 0   | 3-0       | 85.4   | 2     | 0   |     |
| 2011-05-28 | Europe      | A Barcelona   | 1-3   | L   | 90   | 4   | 3-2       | 81.3   | 0     | 0   |     |
| 2015-06-06 | Europe      | H Barcelona   | 1-3   | L   | 88   | 0   | 1-3       | 78.6   | 4     | 0   |     |
| 2015-08-23 | Serie A     | H Udinese     | 0-1   | L   | 90   | 0   | 1-1       | 76.5   | 1     | 0   |     |
| 2015-08-30 | Serie A     | A Roma        | 1-2   | L   | 79   | 0   | 0-2       | 59.0   | 3     | 0   |     |
| 2015-09-20 | Serie A     | A Genoa       | 2-0   | W   | 90   | 2   | 1-3       | 86.2   | 2     | 0   | CS  |
| 2015-09-26 | Serie A     | A Napoli      | 1-2   | L   | 90   | 2   | 1-0       | 85.2   | 3     | 0   |     |
| 2015-10-04 | Serie A     | H Bologna     | 3-1   | W   | 17   | 2   | 1-1       | 90.2   | 0     | 0   |     |
| 2015-10-18 | Serie A     | A Inter Milan | 0-0   | D   | 90   | 2   | 1-1       | 76.9   | 1     | 0   | CS  |
| 2015-10-25 | Serie A     | H Atalanta    | 2-0   | W   | 90   | 0   | 2-3       | 79.7   | 0     | 0   | CS  |
| 2015-10-31 | Serie A     | H Torino      | 2-1   | W   | 90   | 0   | 0-1       | 91.2   | 2     | 0   |     |
| 2015-11-08 | Serie A     | A Empoli      | 3-1   | W   | 68   | 0   | 1-0       | 90.3   | 2     | 0   |     |
| 2015-11-21 | Serie A     | H Milan       | 1-0   | W   | 27   | 1   | 0-0       | 82.4   | 1     | 0   | CS  |
| 2015-11-29 | Serie A     | A Palermo     | 3-0   | W   | 90   | 1   | 3-0       | 75.7   | 0     | 0   | CS  |
| 2015-12-04 | Serie A     | A Lazio       | 2-0   | W   | 70   | 0   | 0-2       | 75.0   | 1     | 0   | CS  |
| 2015-12-13 | Serie A     | H Fiorentina  | 3-1   | W   | 76   | 0   | 1-1       | 73.3   | 1     | 0   |     |
| 2015-12-20 | Serie A     | A Carpi       | 3-2   | W   | 90   | 0   | 0-1       | 82.7   | 0     | 0   |     |
| 2016-01-10 | Serie A     | A Sampdoria   | 2-1   | W   | 90   | 1   | 3-0       | 84.3   | 1     | 0   |     |
| 2016-01-24 | Serie A     | H Roma        | 1-0   | W   | 90   | 0   | 3-1       | 90.6   | 2     | 0   | CS  |
| 2016-02-03 | Serie A     | H Genoa       | 1-0   | W   | 40   | 0   | 0-1       | 80.0   | 0     | 0   | CS  |
| 2016-02-13 | Serie A     | H Napoli      | 1-0   | W   | 90   | 1   | 1-2       | 87.0   | 2     | 0   | CS  |
| 2016-02-19 | Serie A     | A Bologna     | 0-0   | D   | 90   | 1   | 2-1       | 80.7   | 1     | 0   | CS  |
| 2016-03-06 | Serie A     | A Atalanta    | 2-0   | W   | 90   | 3   | 1-1       | 74.2   | 1     | 0   | CS  |
| 2016-04-02 | Serie A     | H Empoli      | 1-0   | W   | 53   | 1   | 2-0       | 71.1   | 1     | 0   | CS  |
| 2016-04-09 | Serie A     | A Milan       | 2-1   | W   | 84   | 0   | 1-0       | 62.5   | 0     | 0   |     |
| 2016-04-17 | Serie A     | H Palermo     | 4-0   | W   | 76   | 2   | 5-0       | 85.7   | 3     | 0   | CS  |
| 2016-04-24 | Serie A     | A Fiorentina  | 2-1   | W   | 90   | 0   | 1-2       | 73.9   | 0     | 0   |     |
| 2016-05-01 | Serie A     | H Carpi       | 2-0   | W   | 90   | 1   | 3-0       | 95.6   | 0     | 0   | CS  |
| 2016-05-14 | Serie A     | H Sampdoria   | 5-0   | W   | 90   | 3   | 0-0       | 87.7   | 0     | 0   | CS  |

| season | competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2003   | Europe      | 1    | 1   | 1.0     | 1.0           | 20.0       | 75.0       | 64.0       | 1.00      | 0   | 3   |
| 2008   | Europe      | 1    | 1   | 0.0     | 3.0           | 100.0      | 85.4       | 41.0       | 2.00      | 0   | 2   |
| 2010   | Europe      | 1    | 1   | 4.0     | 3.0           | 60.0       | 81.3       | 32.0       | 0.00      | 0   | 3   |
| 2014   | Europe      | 1    | 1   | 0.0     | 1.0           | 25.0       | 78.6       | 28.6       | 4.09      | 0   | 3   |
| 2015   | Serie A     | 26   | 23  | 1.0     | 1.5           | 58.6       | 82.6       | 58.7       | 1.24      | 15  | 14  |

| competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Europe      | 4    | 4   | 1.3     | 2.0           | 47.1       | 79.4       | 0   | 11  |
| Serie A     | 26   | 23  | 1.0     | 1.5           | 58.6       | 82.6       | 15  | 14  |

| club     | apps | 90s | INT /90 | duels won /90 | pass acc % | CS  |
| -------- | ---- | --- | ------- | ------------- | ---------- | --- |
| Juventus | 27   | 24  | 1.0     | 1.5           | 82.5       | 15  |

| player        | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | CS  | GA  |
| ------------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | --- | --- |
| Eric Abidal   | 99   | 91  | 1.3     | 1.6           | 56.0       | 86.0       | 74.7       | 1.21      | 0.0         | 43  | 86  |
| Lilian Thuram | 29   | 25  | 0.6     | 0.7           | 65.4       | 91.2       | 66.7       | 1.37      | 0.0         | 12  | 27  |
| Patrice Evra  | 30   | 27  | 1.1     | 1.6           | 56.0       | 82.2       | 56.1       | 1.32      | 0.0         | 15  | 25  |

| player        | apps | INT + duels won /90 | defender avg /90 | diff  |
| ------------- | ---- | ------------------- | ---------------- | ----- |
| Eric Abidal   | 99   | 2.88                | 2.78             | +0.10 |
| Lilian Thuram | 29   | 1.33                | 2.84             | -1.51 |
| Patrice Evra  | 30   | 2.64                | 2.26             | +0.38 |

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
Eric-Sylvain Bilal Abidal -> player_id 12448
Patrice Evra -> player_id 14664
Lilian Thuram -> player_id 13573
player-match rows for the three players: 181
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 158 | bench-listed rows skipped: 23 | unresolved matches: 0
  Eric-Sylvain Bilal Abidal: 0 appearances
  Patrice Evra: 30 appearances
  Lilian Thuram: 29 appearances
defender-position players in master table: 2892
league-season defender pools: 80
```

| player        | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| ------------- | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Eric Abidal   | 99   | 91  | 0     | 7       | 0.08    | 1.3               | 1.6           | 56.0       | 86.0       | 74.7       | 1.21      | 0.0         | 43           | 86  |
| Lilian Thuram | 29   | 25  | 0     | 1       | 0.04    | 0.6               | 0.7           | 65.4       | 91.2       | 66.7       | 1.37      | 0.0         | 12           | 27  |
| Patrice Evra  | 30   | 27  | 2     | 3       | 0.19    | 1.1               | 1.6           | 56.0       | 82.2       | 56.1       | 1.32      | 0.0         | 15           | 25  |

| date       | competition | opponent      | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | ------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2004-05-26 | Europe      | H Porto       | 0-3   | L   | 90   | 1   | 1-4       | 75.0   | 1     | 0   |     |
| 2009-05-27 | Europe      | A Barcelona   | 0-2   | L   | 90   | 0   | 3-0       | 85.4   | 2     | 0   |     |
| 2011-05-28 | Europe      | A Barcelona   | 1-3   | L   | 90   | 4   | 3-2       | 81.3   | 0     | 0   |     |
| 2015-06-06 | Europe      | H Barcelona   | 1-3   | L   | 88   | 0   | 1-3       | 78.6   | 4     | 0   |     |
| 2015-08-23 | Serie A     | H Udinese     | 0-1   | L   | 90   | 0   | 1-1       | 76.5   | 1     | 0   |     |
| 2015-08-30 | Serie A     | A Roma        | 1-2   | L   | 79   | 0   | 0-2       | 59.0   | 3     | 0   |     |
| 2015-09-20 | Serie A     | A Genoa       | 2-0   | W   | 90   | 2   | 1-3       | 86.2   | 2     | 0   | CS  |
| 2015-09-26 | Serie A     | A Napoli      | 1-2   | L   | 90   | 2   | 1-0       | 85.2   | 3     | 0   |     |
| 2015-10-04 | Serie A     | H Bologna     | 3-1   | W   | 17   | 2   | 1-1       | 90.2   | 0     | 0   |     |
| 2015-10-18 | Serie A     | A Inter Milan | 0-0   | D   | 90   | 2   | 1-1       | 76.9   | 1     | 0   | CS  |
| 2015-10-25 | Serie A     | H Atalanta    | 2-0   | W   | 90   | 0   | 2-3       | 79.7   | 0     | 0   | CS  |
| 2015-10-31 | Serie A     | H Torino      | 2-1   | W   | 90   | 0   | 0-1       | 91.2   | 2     | 0   |     |
| 2015-11-08 | Serie A     | A Empoli      | 3-1   | W   | 68   | 0   | 1-0       | 90.3   | 2     | 0   |     |
| 2015-11-21 | Serie A     | H Milan       | 1-0   | W   | 27   | 1   | 0-0       | 82.4   | 1     | 0   | CS  |
| 2015-11-29 | Serie A     | A Palermo     | 3-0   | W   | 90   | 1   | 3-0       | 75.7   | 0     | 0   | CS  |
| 2015-12-04 | Serie A     | A Lazio       | 2-0   | W   | 70   | 0   | 0-2       | 75.0   | 1     | 0   | CS  |
| 2015-12-13 | Serie A     | H Fiorentina  | 3-1   | W   | 76   | 0   | 1-1       | 73.3   | 1     | 0   |     |
| 2015-12-20 | Serie A     | A Carpi       | 3-2   | W   | 90   | 0   | 0-1       | 82.7   | 0     | 0   |     |
| 2016-01-10 | Serie A     | A Sampdoria   | 2-1   | W   | 90   | 1   | 3-0       | 84.3   | 1     | 0   |     |
| 2016-01-24 | Serie A     | H Roma        | 1-0   | W   | 90   | 0   | 3-1       | 90.6   | 2     | 0   | CS  |
| 2016-02-03 | Serie A     | H Genoa       | 1-0   | W   | 40   | 0   | 0-1       | 80.0   | 0     | 0   | CS  |
| 2016-02-13 | Serie A     | H Napoli      | 1-0   | W   | 90   | 1   | 1-2       | 87.0   | 2     | 0   | CS  |
| 2016-02-19 | Serie A     | A Bologna     | 0-0   | D   | 90   | 1   | 2-1       | 80.7   | 1     | 0   | CS  |
| 2016-03-06 | Serie A     | A Atalanta    | 2-0   | W   | 90   | 3   | 1-1       | 74.2   | 1     | 0   | CS  |
| 2016-04-02 | Serie A     | H Empoli      | 1-0   | W   | 53   | 1   | 2-0       | 71.1   | 1     | 0   | CS  |
| 2016-04-09 | Serie A     | A Milan       | 2-1   | W   | 84   | 0   | 1-0       | 62.5   | 0     | 0   |     |
| 2016-04-17 | Serie A     | H Palermo     | 4-0   | W   | 76   | 2   | 5-0       | 85.7   | 3     | 0   | CS  |
| 2016-04-24 | Serie A     | A Fiorentina  | 2-1   | W   | 90   | 0   | 1-2       | 73.9   | 0     | 0   |     |
| 2016-05-01 | Serie A     | H Carpi       | 2-0   | W   | 90   | 1   | 3-0       | 95.6   | 0     | 0   | CS  |
| 2016-05-14 | Serie A     | H Sampdoria   | 5-0   | W   | 90   | 3   | 0-0       | 87.7   | 0     | 0   | CS  |

| season | competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2003   | Europe      | 1    | 1   | 1.0     | 1.0           | 20.0       | 75.0       | 64.0       | 1.00      | 0   | 3   |
| 2008   | Europe      | 1    | 1   | 0.0     | 3.0           | 100.0      | 85.4       | 41.0       | 2.00      | 0   | 2   |
| 2010   | Europe      | 1    | 1   | 4.0     | 3.0           | 60.0       | 81.3       | 32.0       | 0.00      | 0   | 3   |
| 2014   | Europe      | 1    | 1   | 0.0     | 1.0           | 25.0       | 78.6       | 28.6       | 4.09      | 0   | 3   |
| 2015   | Serie A     | 26   | 23  | 1.0     | 1.5           | 58.6       | 82.6       | 58.7       | 1.24      | 15  | 14  |

| competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Europe      | 4    | 4   | 1.3     | 2.0           | 47.1       | 79.4       | 0   | 11  |
| Serie A     | 26   | 23  | 1.0     | 1.5           | 58.6       | 82.6       | 15  | 14  |

| club     | apps | 90s | INT /90 | duels won /90 | pass acc % | CS  |
| -------- | ---- | --- | ------- | ------------- | ---------- | --- |
| Juventus | 27   | 24  | 1.0     | 1.5           | 82.5       | 15  |

| player        | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | CS  | GA  |
| ------------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | --- | --- |
| Eric Abidal   | 99   | 91  | 1.3     | 1.6           | 56.0       | 86.0       | 74.7       | 1.21      | 0.0         | 43  | 86  |
| Lilian Thuram | 29   | 25  | 0.6     | 0.7           | 65.4       | 91.2       | 66.7       | 1.37      | 0.0         | 12  | 27  |
| Patrice Evra  | 30   | 27  | 1.1     | 1.6           | 56.0       | 82.2       | 56.1       | 1.32      | 0.0         | 15  | 25  |

| player        | apps | INT + duels won /90 | defender avg /90 | diff  |
| ------------- | ---- | ------------------- | ---------------- | ----- |
| Eric Abidal   | 99   | 2.88                | 2.78             | +0.10 |
| Lilian Thuram | 29   | 1.33                | 2.84             | -1.51 |
| Patrice Evra  | 30   | 2.64                | 2.26             | +0.38 |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTIuOTAzMjI1ODA2NDUxNjE0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KRGVmZW5zaXZlIGFjdGlvbnMgcGVyIDkwOiBwbGF5ZXIgdnMgc2FtZSBsZWFndWUtc2Vhc29uIGRlZmVuZGVyIGF2ZXJhZ2UKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iOTAiIHkxPSIzMTkiIHgyPSI5MCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMzEiIHkxPSIzMTkiIHgyPSIxMzEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTczIiB5MT0iMzE5IiB4Mj0iMTczIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIxNCIgeTE9IjMxOSIgeDI9IjIxNCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNTUiIHkxPSIzMTkiIHgyPSIyNTUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjk2IiB5MT0iMzE5IiB4Mj0iMjk2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMzOCIgeTE9IjMxOSIgeDI9IjMzOCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNzkiIHkxPSIzMTkiIHgyPSIzNzkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDIwIiB5MT0iMzE5IiB4Mj0iNDIwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ2MiIgeTE9IjMxOSIgeDI9IjQ2MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MDMiIHkxPSIzMTkiIHgyPSI1MDMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTQ0IiB5MT0iMzE5IiB4Mj0iNTQ0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU4NSIgeTE9IjMxOSIgeDI9IjU4NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MjciIHkxPSIzMTkiIHgyPSI2MjciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjY4IiB5MT0iMzE5IiB4Mj0iNjY4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxNSIgeDI9IjY4OSIgeTI9IjMxNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTEiIHgyPSI2ODkiIHkyPSIzMTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzA3IiB4Mj0iNjg5IiB5Mj0iMzA3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwMyIgeDI9IjY4OSIgeTI9IjMwMyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTkiIHgyPSI2ODkiIHkyPSIyOTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjk1IiB4Mj0iNjg5IiB5Mj0iMjk1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI5MSIgeDI9IjY4OSIgeTI9IjI5MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODciIHgyPSI2ODkiIHkyPSIyODciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjgzIiB4Mj0iNjg5IiB5Mj0iMjgzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3OSIgeDI9IjY4OSIgeTI9IjI3OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzUiIHgyPSI2ODkiIHkyPSIyNzUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjcxIiB4Mj0iNjg5IiB5Mj0iMjcxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2NyIgeDI9IjY4OSIgeTI9IjI2NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjMiIHgyPSI2ODkiIHkyPSIyNjMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjU5IiB4Mj0iNjg5IiB5Mj0iMjU5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI1NSIgeDI9IjY4OSIgeTI9IjI1NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNTEiIHgyPSI2ODkiIHkyPSIyNTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQ3IiB4Mj0iNjg5IiB5Mj0iMjQ3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0MyIgeDI9IjY4OSIgeTI9IjI0MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzkiIHgyPSI2ODkiIHkyPSIyMzkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjM1IiB4Mj0iNjg5IiB5Mj0iMjM1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzMSIgeDI9IjY4OSIgeTI9IjIzMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjciIHgyPSI2ODkiIHkyPSIyMjciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjIzIiB4Mj0iNjg5IiB5Mj0iMjIzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxOSIgeDI9IjY4OSIgeTI9IjIxOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTUiIHgyPSI2ODkiIHkyPSIyMTUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjExIiB4Mj0iNjg5IiB5Mj0iMjExIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwNyIgeDI9IjY4OSIgeTI9IjIwNyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDMiIHgyPSI2ODkiIHkyPSIyMDMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTk5IiB4Mj0iNjg5IiB5Mj0iMTk5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE5NSIgeDI9IjY4OSIgeTI9IjE5NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxOTAiIHgyPSI2ODkiIHkyPSIxOTAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTg2IiB4Mj0iNjg5IiB5Mj0iMTg2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4MiIgeDI9IjY4OSIgeTI9IjE4MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzgiIHgyPSI2ODkiIHkyPSIxNzgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTc0IiB4Mj0iNjg5IiB5Mj0iMTc0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE3MCIgeDI9IjY4OSIgeTI9IjE3MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjYiIHgyPSI2ODkiIHkyPSIxNjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTYyIiB4Mj0iNjg5IiB5Mj0iMTYyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1OCIgeDI9IjY4OSIgeTI9IjE1OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTQiIHgyPSI2ODkiIHkyPSIxNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTUwIiB4Mj0iNjg5IiB5Mj0iMTUwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0NiIgeDI9IjY4OSIgeTI9IjE0NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDIiIHgyPSI2ODkiIHkyPSIxNDIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTM4IiB4Mj0iNjg5IiB5Mj0iMTM4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzNCIgeDI9IjY4OSIgeTI9IjEzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzAiIHgyPSI2ODkiIHkyPSIxMzAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTI2IiB4Mj0iNjg5IiB5Mj0iMTI2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyMiIgeDI9IjY4OSIgeTI9IjEyMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMTgiIHgyPSI2ODkiIHkyPSIxMTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTE0IiB4Mj0iNjg5IiB5Mj0iMTE0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjExMCIgeDI9IjY4OSIgeTI9IjExMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDYiIHgyPSI2ODkiIHkyPSIxMDYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTAyIiB4Mj0iNjg5IiB5Mj0iMTAyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijk4IiB4Mj0iNjg5IiB5Mj0iOTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTQiIHgyPSI2ODkiIHkyPSI5NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI5MCIgeDI9IjY4OSIgeTI9IjkwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijg2IiB4Mj0iNjg5IiB5Mj0iODYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODIiIHgyPSI2ODkiIHkyPSI4MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI3OCIgeDI9IjY4OSIgeTI9Ijc4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijc0IiB4Mj0iNjg5IiB5Mj0iNzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzAiIHgyPSI2ODkiIHkyPSI3MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2NSIgeDI9IjY4OSIgeTI9IjY1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjYxIiB4Mj0iNjg5IiB5Mj0iNjEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNTciIHgyPSI2ODkiIHkyPSI1NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI1MyIgeDI9IjY4OSIgeTI9IjUzIi8+Cjx0ZXh0IHg9IjMwIiB5PSIxODYiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHRyYW5zZm9ybT0icm90YXRlKDI3MCwgMzAsIDE4NikiPgpJTlQgKyBkdWVscyB3b24gcGVyIDkwCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE3MyIgeTE9IjMxOSIgeDI9IjE3MyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNzkiIHkxPSIzMTkiIHgyPSIzNzkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTg1IiB5MT0iMzE5IiB4Mj0iNTg1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3OSIgeDI9IjY4OSIgeTI9IjI3OSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzkiIHgyPSI2ODkiIHkyPSIyMzkiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTk5IiB4Mj0iNjg5IiB5Mj0iMTk5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1OCIgeDI9IjY4OSIgeTI9IjE1OCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMTgiIHgyPSI2ODkiIHkyPSIxMTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzgiIHgyPSI2ODkiIHkyPSI3OCIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjksNTIgNjksMzE5ICIvPgo8dGV4dCB4PSI2MCIgeT0iMzE5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMzE5IDY5LDMxOSAiLz4KPHRleHQgeD0iNjAiIHk9IjI3OSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC41CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDI3OSA2OSwyNzkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyMzkiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwyMzkgNjksMjM5ICIvPgo8dGV4dCB4PSI2MCIgeT0iMTk5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoxLjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMTk5IDY5LDE5OSAiLz4KPHRleHQgeD0iNjAiIHk9IjE1OCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMi4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDE1OCA2OSwxNTggIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxMTgiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxMTggNjksMTE4ICIvPgo8dGV4dCB4PSI2MCIgeT0iNzgiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjMuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCw3OCA2OSw3OCAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjcwLDMyMCA2ODksMzIwICIvPgo8dGV4dCB4PSIxNzMiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkVyaWMgQWJpZGFsCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjE3MywzMjAgMTczLDMyNSAiLz4KPHRleHQgeD0iMzc5IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpMaWxpYW4gVGh1cmFtCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM3OSwzMjAgMzc5LDMyNSAiLz4KPHRleHQgeD0iNTg1IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpQYXRyaWNlIEV2cmEKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTg1LDMyMCA1ODUsMzI1ICIvPgo8cmVjdCB4PSIxMTEiIHk9Ijg3IiB3aWR0aD0iNTgiIGhlaWdodD0iMjMyIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMTc3IiB5PSI5NiIgd2lkdGg9IjU4IiBoZWlnaHQ9IjIyMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjMxNyIgeT0iMjEyIiB3aWR0aD0iNTgiIGhlaWdodD0iMTA3IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMzgzIiB5PSI5MCIgd2lkdGg9IjU4IiBoZWlnaHQ9IjIyOSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjUyMyIgeT0iMTA3IiB3aWR0aD0iNTgiIGhlaWdodD0iMjEyIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNTg5IiB5PSIxMzciIHdpZHRoPSI1OCIgaGVpZ2h0PSIxODIiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8L3N2Zz4=)

### Patrice Evra: defensive output by season

```rust

// ---- Patrice Evra: defensive actions per 90 by season ----
use plotters::prelude::*;

let pname = "Patrice Evra";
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
        .caption("Patrice Evra: interceptions + duels won per 90 by season", ("sans-serif", 18))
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
Eric-Sylvain Bilal Abidal -> player_id 12448
Patrice Evra -> player_id 14664
Lilian Thuram -> player_id 13573
player-match rows for the three players: 181
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 158 | bench-listed rows skipped: 23 | unresolved matches: 0
  Eric-Sylvain Bilal Abidal: 0 appearances
  Patrice Evra: 30 appearances
  Lilian Thuram: 29 appearances
defender-position players in master table: 2892
league-season defender pools: 80
```

| player        | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| ------------- | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Eric Abidal   | 99   | 91  | 0     | 7       | 0.08    | 1.3               | 1.6           | 56.0       | 86.0       | 74.7       | 1.21      | 0.0         | 43           | 86  |
| Lilian Thuram | 29   | 25  | 0     | 1       | 0.04    | 0.6               | 0.7           | 65.4       | 91.2       | 66.7       | 1.37      | 0.0         | 12           | 27  |
| Patrice Evra  | 30   | 27  | 2     | 3       | 0.19    | 1.1               | 1.6           | 56.0       | 82.2       | 56.1       | 1.32      | 0.0         | 15           | 25  |

| date       | competition | opponent      | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | ------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2004-05-26 | Europe      | H Porto       | 0-3   | L   | 90   | 1   | 1-4       | 75.0   | 1     | 0   |     |
| 2009-05-27 | Europe      | A Barcelona   | 0-2   | L   | 90   | 0   | 3-0       | 85.4   | 2     | 0   |     |
| 2011-05-28 | Europe      | A Barcelona   | 1-3   | L   | 90   | 4   | 3-2       | 81.3   | 0     | 0   |     |
| 2015-06-06 | Europe      | H Barcelona   | 1-3   | L   | 88   | 0   | 1-3       | 78.6   | 4     | 0   |     |
| 2015-08-23 | Serie A     | H Udinese     | 0-1   | L   | 90   | 0   | 1-1       | 76.5   | 1     | 0   |     |
| 2015-08-30 | Serie A     | A Roma        | 1-2   | L   | 79   | 0   | 0-2       | 59.0   | 3     | 0   |     |
| 2015-09-20 | Serie A     | A Genoa       | 2-0   | W   | 90   | 2   | 1-3       | 86.2   | 2     | 0   | CS  |
| 2015-09-26 | Serie A     | A Napoli      | 1-2   | L   | 90   | 2   | 1-0       | 85.2   | 3     | 0   |     |
| 2015-10-04 | Serie A     | H Bologna     | 3-1   | W   | 17   | 2   | 1-1       | 90.2   | 0     | 0   |     |
| 2015-10-18 | Serie A     | A Inter Milan | 0-0   | D   | 90   | 2   | 1-1       | 76.9   | 1     | 0   | CS  |
| 2015-10-25 | Serie A     | H Atalanta    | 2-0   | W   | 90   | 0   | 2-3       | 79.7   | 0     | 0   | CS  |
| 2015-10-31 | Serie A     | H Torino      | 2-1   | W   | 90   | 0   | 0-1       | 91.2   | 2     | 0   |     |
| 2015-11-08 | Serie A     | A Empoli      | 3-1   | W   | 68   | 0   | 1-0       | 90.3   | 2     | 0   |     |
| 2015-11-21 | Serie A     | H Milan       | 1-0   | W   | 27   | 1   | 0-0       | 82.4   | 1     | 0   | CS  |
| 2015-11-29 | Serie A     | A Palermo     | 3-0   | W   | 90   | 1   | 3-0       | 75.7   | 0     | 0   | CS  |
| 2015-12-04 | Serie A     | A Lazio       | 2-0   | W   | 70   | 0   | 0-2       | 75.0   | 1     | 0   | CS  |
| 2015-12-13 | Serie A     | H Fiorentina  | 3-1   | W   | 76   | 0   | 1-1       | 73.3   | 1     | 0   |     |
| 2015-12-20 | Serie A     | A Carpi       | 3-2   | W   | 90   | 0   | 0-1       | 82.7   | 0     | 0   |     |
| 2016-01-10 | Serie A     | A Sampdoria   | 2-1   | W   | 90   | 1   | 3-0       | 84.3   | 1     | 0   |     |
| 2016-01-24 | Serie A     | H Roma        | 1-0   | W   | 90   | 0   | 3-1       | 90.6   | 2     | 0   | CS  |
| 2016-02-03 | Serie A     | H Genoa       | 1-0   | W   | 40   | 0   | 0-1       | 80.0   | 0     | 0   | CS  |
| 2016-02-13 | Serie A     | H Napoli      | 1-0   | W   | 90   | 1   | 1-2       | 87.0   | 2     | 0   | CS  |
| 2016-02-19 | Serie A     | A Bologna     | 0-0   | D   | 90   | 1   | 2-1       | 80.7   | 1     | 0   | CS  |
| 2016-03-06 | Serie A     | A Atalanta    | 2-0   | W   | 90   | 3   | 1-1       | 74.2   | 1     | 0   | CS  |
| 2016-04-02 | Serie A     | H Empoli      | 1-0   | W   | 53   | 1   | 2-0       | 71.1   | 1     | 0   | CS  |
| 2016-04-09 | Serie A     | A Milan       | 2-1   | W   | 84   | 0   | 1-0       | 62.5   | 0     | 0   |     |
| 2016-04-17 | Serie A     | H Palermo     | 4-0   | W   | 76   | 2   | 5-0       | 85.7   | 3     | 0   | CS  |
| 2016-04-24 | Serie A     | A Fiorentina  | 2-1   | W   | 90   | 0   | 1-2       | 73.9   | 0     | 0   |     |
| 2016-05-01 | Serie A     | H Carpi       | 2-0   | W   | 90   | 1   | 3-0       | 95.6   | 0     | 0   | CS  |
| 2016-05-14 | Serie A     | H Sampdoria   | 5-0   | W   | 90   | 3   | 0-0       | 87.7   | 0     | 0   | CS  |

| season | competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2003   | Europe      | 1    | 1   | 1.0     | 1.0           | 20.0       | 75.0       | 64.0       | 1.00      | 0   | 3   |
| 2008   | Europe      | 1    | 1   | 0.0     | 3.0           | 100.0      | 85.4       | 41.0       | 2.00      | 0   | 2   |
| 2010   | Europe      | 1    | 1   | 4.0     | 3.0           | 60.0       | 81.3       | 32.0       | 0.00      | 0   | 3   |
| 2014   | Europe      | 1    | 1   | 0.0     | 1.0           | 25.0       | 78.6       | 28.6       | 4.09      | 0   | 3   |
| 2015   | Serie A     | 26   | 23  | 1.0     | 1.5           | 58.6       | 82.6       | 58.7       | 1.24      | 15  | 14  |

| competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Europe      | 4    | 4   | 1.3     | 2.0           | 47.1       | 79.4       | 0   | 11  |
| Serie A     | 26   | 23  | 1.0     | 1.5           | 58.6       | 82.6       | 15  | 14  |

| club     | apps | 90s | INT /90 | duels won /90 | pass acc % | CS  |
| -------- | ---- | --- | ------- | ------------- | ---------- | --- |
| Juventus | 27   | 24  | 1.0     | 1.5           | 82.5       | 15  |

| player        | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | CS  | GA  |
| ------------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | --- | --- |
| Eric Abidal   | 99   | 91  | 1.3     | 1.6           | 56.0       | 86.0       | 74.7       | 1.21      | 0.0         | 43  | 86  |
| Lilian Thuram | 29   | 25  | 0.6     | 0.7           | 65.4       | 91.2       | 66.7       | 1.37      | 0.0         | 12  | 27  |
| Patrice Evra  | 30   | 27  | 1.1     | 1.6           | 56.0       | 82.2       | 56.1       | 1.32      | 0.0         | 15  | 25  |

| player        | apps | INT + duels won /90 | defender avg /90 | diff  |
| ------------- | ---- | ------------------- | ---------------- | ----- |
| Eric Abidal   | 99   | 2.88                | 2.78             | +0.10 |
| Lilian Thuram | 29   | 1.33                | 2.84             | -1.51 |
| Patrice Evra  | 30   | 2.64                | 2.26             | +0.38 |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTIuOTAzMjI1ODA2NDUxNjE0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KRGVmZW5zaXZlIGFjdGlvbnMgcGVyIDkwOiBwbGF5ZXIgdnMgc2FtZSBsZWFndWUtc2Vhc29uIGRlZmVuZGVyIGF2ZXJhZ2UKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iOTAiIHkxPSIzMTkiIHgyPSI5MCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMzEiIHkxPSIzMTkiIHgyPSIxMzEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTczIiB5MT0iMzE5IiB4Mj0iMTczIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIxNCIgeTE9IjMxOSIgeDI9IjIxNCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNTUiIHkxPSIzMTkiIHgyPSIyNTUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjk2IiB5MT0iMzE5IiB4Mj0iMjk2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMzOCIgeTE9IjMxOSIgeDI9IjMzOCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNzkiIHkxPSIzMTkiIHgyPSIzNzkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDIwIiB5MT0iMzE5IiB4Mj0iNDIwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ2MiIgeTE9IjMxOSIgeDI9IjQ2MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MDMiIHkxPSIzMTkiIHgyPSI1MDMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTQ0IiB5MT0iMzE5IiB4Mj0iNTQ0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU4NSIgeTE9IjMxOSIgeDI9IjU4NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MjciIHkxPSIzMTkiIHgyPSI2MjciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjY4IiB5MT0iMzE5IiB4Mj0iNjY4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxNSIgeDI9IjY4OSIgeTI9IjMxNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTEiIHgyPSI2ODkiIHkyPSIzMTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzA3IiB4Mj0iNjg5IiB5Mj0iMzA3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwMyIgeDI9IjY4OSIgeTI9IjMwMyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTkiIHgyPSI2ODkiIHkyPSIyOTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjk1IiB4Mj0iNjg5IiB5Mj0iMjk1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI5MSIgeDI9IjY4OSIgeTI9IjI5MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODciIHgyPSI2ODkiIHkyPSIyODciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjgzIiB4Mj0iNjg5IiB5Mj0iMjgzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3OSIgeDI9IjY4OSIgeTI9IjI3OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzUiIHgyPSI2ODkiIHkyPSIyNzUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjcxIiB4Mj0iNjg5IiB5Mj0iMjcxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2NyIgeDI9IjY4OSIgeTI9IjI2NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjMiIHgyPSI2ODkiIHkyPSIyNjMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjU5IiB4Mj0iNjg5IiB5Mj0iMjU5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI1NSIgeDI9IjY4OSIgeTI9IjI1NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNTEiIHgyPSI2ODkiIHkyPSIyNTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQ3IiB4Mj0iNjg5IiB5Mj0iMjQ3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0MyIgeDI9IjY4OSIgeTI9IjI0MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzkiIHgyPSI2ODkiIHkyPSIyMzkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjM1IiB4Mj0iNjg5IiB5Mj0iMjM1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzMSIgeDI9IjY4OSIgeTI9IjIzMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjciIHgyPSI2ODkiIHkyPSIyMjciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjIzIiB4Mj0iNjg5IiB5Mj0iMjIzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxOSIgeDI9IjY4OSIgeTI9IjIxOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTUiIHgyPSI2ODkiIHkyPSIyMTUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjExIiB4Mj0iNjg5IiB5Mj0iMjExIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwNyIgeDI9IjY4OSIgeTI9IjIwNyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDMiIHgyPSI2ODkiIHkyPSIyMDMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTk5IiB4Mj0iNjg5IiB5Mj0iMTk5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE5NSIgeDI9IjY4OSIgeTI9IjE5NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxOTAiIHgyPSI2ODkiIHkyPSIxOTAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTg2IiB4Mj0iNjg5IiB5Mj0iMTg2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4MiIgeDI9IjY4OSIgeTI9IjE4MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzgiIHgyPSI2ODkiIHkyPSIxNzgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTc0IiB4Mj0iNjg5IiB5Mj0iMTc0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE3MCIgeDI9IjY4OSIgeTI9IjE3MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjYiIHgyPSI2ODkiIHkyPSIxNjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTYyIiB4Mj0iNjg5IiB5Mj0iMTYyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1OCIgeDI9IjY4OSIgeTI9IjE1OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTQiIHgyPSI2ODkiIHkyPSIxNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTUwIiB4Mj0iNjg5IiB5Mj0iMTUwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0NiIgeDI9IjY4OSIgeTI9IjE0NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDIiIHgyPSI2ODkiIHkyPSIxNDIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTM4IiB4Mj0iNjg5IiB5Mj0iMTM4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzNCIgeDI9IjY4OSIgeTI9IjEzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzAiIHgyPSI2ODkiIHkyPSIxMzAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTI2IiB4Mj0iNjg5IiB5Mj0iMTI2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyMiIgeDI9IjY4OSIgeTI9IjEyMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMTgiIHgyPSI2ODkiIHkyPSIxMTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTE0IiB4Mj0iNjg5IiB5Mj0iMTE0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjExMCIgeDI9IjY4OSIgeTI9IjExMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDYiIHgyPSI2ODkiIHkyPSIxMDYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTAyIiB4Mj0iNjg5IiB5Mj0iMTAyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijk4IiB4Mj0iNjg5IiB5Mj0iOTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTQiIHgyPSI2ODkiIHkyPSI5NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI5MCIgeDI9IjY4OSIgeTI9IjkwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijg2IiB4Mj0iNjg5IiB5Mj0iODYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODIiIHgyPSI2ODkiIHkyPSI4MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI3OCIgeDI9IjY4OSIgeTI9Ijc4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijc0IiB4Mj0iNjg5IiB5Mj0iNzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzAiIHgyPSI2ODkiIHkyPSI3MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2NSIgeDI9IjY4OSIgeTI9IjY1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjYxIiB4Mj0iNjg5IiB5Mj0iNjEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNTciIHgyPSI2ODkiIHkyPSI1NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI1MyIgeDI9IjY4OSIgeTI9IjUzIi8+Cjx0ZXh0IHg9IjMwIiB5PSIxODYiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHRyYW5zZm9ybT0icm90YXRlKDI3MCwgMzAsIDE4NikiPgpJTlQgKyBkdWVscyB3b24gcGVyIDkwCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE3MyIgeTE9IjMxOSIgeDI9IjE3MyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNzkiIHkxPSIzMTkiIHgyPSIzNzkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTg1IiB5MT0iMzE5IiB4Mj0iNTg1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3OSIgeDI9IjY4OSIgeTI9IjI3OSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzkiIHgyPSI2ODkiIHkyPSIyMzkiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTk5IiB4Mj0iNjg5IiB5Mj0iMTk5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1OCIgeDI9IjY4OSIgeTI9IjE1OCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMTgiIHgyPSI2ODkiIHkyPSIxMTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzgiIHgyPSI2ODkiIHkyPSI3OCIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjksNTIgNjksMzE5ICIvPgo8dGV4dCB4PSI2MCIgeT0iMzE5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMzE5IDY5LDMxOSAiLz4KPHRleHQgeD0iNjAiIHk9IjI3OSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC41CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDI3OSA2OSwyNzkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyMzkiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwyMzkgNjksMjM5ICIvPgo8dGV4dCB4PSI2MCIgeT0iMTk5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoxLjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMTk5IDY5LDE5OSAiLz4KPHRleHQgeD0iNjAiIHk9IjE1OCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMi4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDE1OCA2OSwxNTggIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxMTgiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxMTggNjksMTE4ICIvPgo8dGV4dCB4PSI2MCIgeT0iNzgiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjMuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCw3OCA2OSw3OCAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjcwLDMyMCA2ODksMzIwICIvPgo8dGV4dCB4PSIxNzMiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkVyaWMgQWJpZGFsCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjE3MywzMjAgMTczLDMyNSAiLz4KPHRleHQgeD0iMzc5IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpMaWxpYW4gVGh1cmFtCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM3OSwzMjAgMzc5LDMyNSAiLz4KPHRleHQgeD0iNTg1IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpQYXRyaWNlIEV2cmEKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTg1LDMyMCA1ODUsMzI1ICIvPgo8cmVjdCB4PSIxMTEiIHk9Ijg3IiB3aWR0aD0iNTgiIGhlaWdodD0iMjMyIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMTc3IiB5PSI5NiIgd2lkdGg9IjU4IiBoZWlnaHQ9IjIyMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjMxNyIgeT0iMjEyIiB3aWR0aD0iNTgiIGhlaWdodD0iMTA3IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMzgzIiB5PSI5MCIgd2lkdGg9IjU4IiBoZWlnaHQ9IjIyOSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjUyMyIgeT0iMTA3IiB3aWR0aD0iNTgiIGhlaWdodD0iMjEyIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNTg5IiB5PSIxMzciIHdpZHRoPSI1OCIgaGVpZ2h0PSIxODIiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8L3N2Zz4=)

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KUGF0cmljZSBFdnJhOiBpbnRlcmNlcHRpb25zICsgZHVlbHMgd29uIHBlciA5MCBieSBzZWFzb24KPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iODIiIHkxPSIzMTkiIHgyPSI4MiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMDciIHkxPSIzMTkiIHgyPSIxMDciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTMxIiB5MT0iMzE5IiB4Mj0iMTMxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE1NiIgeTE9IjMxOSIgeDI9IjE1NiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxODEiIHkxPSIzMTkiIHgyPSIxODEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjA2IiB5MT0iMzE5IiB4Mj0iMjA2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIzMCIgeTE9IjMxOSIgeDI9IjIzMCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNTUiIHkxPSIzMTkiIHgyPSIyNTUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjgwIiB5MT0iMzE5IiB4Mj0iMjgwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMwNSIgeTE9IjMxOSIgeDI9IjMwNSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMjkiIHkxPSIzMTkiIHgyPSIzMjkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzU0IiB5MT0iMzE5IiB4Mj0iMzU0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM3OSIgeTE9IjMxOSIgeDI9IjM3OSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MDQiIHkxPSIzMTkiIHgyPSI0MDQiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDI5IiB5MT0iMzE5IiB4Mj0iNDI5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ1MyIgeTE9IjMxOSIgeDI9IjQ1MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NzgiIHkxPSIzMTkiIHgyPSI0NzgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTAzIiB5MT0iMzE5IiB4Mj0iNTAzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUyOCIgeTE9IjMxOSIgeDI9IjUyOCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NTIiIHkxPSIzMTkiIHgyPSI1NTIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTc3IiB5MT0iMzE5IiB4Mj0iNTc3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYwMiIgeTE9IjMxOSIgeDI9IjYwMiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MjciIHkxPSIzMTkiIHgyPSI2MjciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUxIiB5MT0iMzE5IiB4Mj0iNjUxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxNiIgeDI9IjY4OSIgeTI9IjMxNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTMiIHgyPSI2ODkiIHkyPSIzMTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzEwIiB4Mj0iNjg5IiB5Mj0iMzEwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwNiIgeDI9IjY4OSIgeTI9IjMwNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMDMiIHgyPSI2ODkiIHkyPSIzMDMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzAwIiB4Mj0iNjg5IiB5Mj0iMzAwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI5NiIgeDI9IjY4OSIgeTI9IjI5NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTMiIHgyPSI2ODkiIHkyPSIyOTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjkwIiB4Mj0iNjg5IiB5Mj0iMjkwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI4NyIgeDI9IjY4OSIgeTI9IjI4NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODMiIHgyPSI2ODkiIHkyPSIyODMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjgwIiB4Mj0iNjg5IiB5Mj0iMjgwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3NyIgeDI9IjY4OSIgeTI9IjI3NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzMiIHgyPSI2ODkiIHkyPSIyNzMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjcwIiB4Mj0iNjg5IiB5Mj0iMjcwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2NyIgeDI9IjY4OSIgeTI9IjI2NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjQiIHgyPSI2ODkiIHkyPSIyNjQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjYwIiB4Mj0iNjg5IiB5Mj0iMjYwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI1NyIgeDI9IjY4OSIgeTI9IjI1NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNTQiIHgyPSI2ODkiIHkyPSIyNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjUwIiB4Mj0iNjg5IiB5Mj0iMjUwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0NyIgeDI9IjY4OSIgeTI9IjI0NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNDQiIHgyPSI2ODkiIHkyPSIyNDQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQwIiB4Mj0iNjg5IiB5Mj0iMjQwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzNyIgeDI9IjY4OSIgeTI9IjIzNyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzQiIHgyPSI2ODkiIHkyPSIyMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjMxIiB4Mj0iNjg5IiB5Mj0iMjMxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIyNyIgeDI9IjY4OSIgeTI9IjIyNyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjQiIHgyPSI2ODkiIHkyPSIyMjQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjIxIiB4Mj0iNjg5IiB5Mj0iMjIxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxNyIgeDI9IjY4OSIgeTI9IjIxNyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTQiIHgyPSI2ODkiIHkyPSIyMTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjExIiB4Mj0iNjg5IiB5Mj0iMjExIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwOCIgeDI9IjY4OSIgeTI9IjIwOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDQiIHgyPSI2ODkiIHkyPSIyMDQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjAxIiB4Mj0iNjg5IiB5Mj0iMjAxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE5OCIgeDI9IjY4OSIgeTI9IjE5OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxOTQiIHgyPSI2ODkiIHkyPSIxOTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTkxIiB4Mj0iNjg5IiB5Mj0iMTkxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4OCIgeDI9IjY4OSIgeTI9IjE4OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxODUiIHgyPSI2ODkiIHkyPSIxODUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTgxIiB4Mj0iNjg5IiB5Mj0iMTgxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE3OCIgeDI9IjY4OSIgeTI9IjE3OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzUiIHgyPSI2ODkiIHkyPSIxNzUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTcxIiB4Mj0iNjg5IiB5Mj0iMTcxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE2OCIgeDI9IjY4OSIgeTI9IjE2OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjUiIHgyPSI2ODkiIHkyPSIxNjUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTYxIiB4Mj0iNjg5IiB5Mj0iMTYxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1OCIgeDI9IjY4OSIgeTI9IjE1OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTUiIHgyPSI2ODkiIHkyPSIxNTUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTUyIiB4Mj0iNjg5IiB5Mj0iMTUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0OCIgeDI9IjY4OSIgeTI9IjE0OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDUiIHgyPSI2ODkiIHkyPSIxNDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQyIiB4Mj0iNjg5IiB5Mj0iMTQyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzOCIgeDI9IjY4OSIgeTI9IjEzOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzUiIHgyPSI2ODkiIHkyPSIxMzUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTMyIiB4Mj0iNjg5IiB5Mj0iMTMyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyOSIgeDI9IjY4OSIgeTI9IjEyOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMjUiIHgyPSI2ODkiIHkyPSIxMjUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTIyIiB4Mj0iNjg5IiB5Mj0iMTIyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjExOSIgeDI9IjY4OSIgeTI9IjExOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMTUiIHgyPSI2ODkiIHkyPSIxMTUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTEyIiB4Mj0iNjg5IiB5Mj0iMTEyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEwOSIgeDI9IjY4OSIgeTI9IjEwOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDYiIHgyPSI2ODkiIHkyPSIxMDYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTAyIiB4Mj0iNjg5IiB5Mj0iMTAyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijk5IiB4Mj0iNjg5IiB5Mj0iOTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTYiIHgyPSI2ODkiIHkyPSI5NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI5MiIgeDI9IjY4OSIgeTI9IjkyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijg5IiB4Mj0iNjg5IiB5Mj0iODkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODYiIHgyPSI2ODkiIHkyPSI4NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4MiIgeDI9IjY4OSIgeTI9IjgyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijc5IiB4Mj0iNjg5IiB5Mj0iNzkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzYiIHgyPSI2ODkiIHkyPSI3NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI3MyIgeDI9IjY4OSIgeTI9IjczIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjY5IiB4Mj0iNjg5IiB5Mj0iNjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjYiIHgyPSI2ODkiIHkyPSI2NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2MyIgeDI9IjY4OSIgeTI9IjYzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjU5IiB4Mj0iNjg5IiB5Mj0iNTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNTYiIHgyPSI2ODkiIHkyPSI1NiIvPgo8dGV4dCB4PSIzMCIgeT0iMTg3IiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiB0cmFuc2Zvcm09InJvdGF0ZSgyNzAsIDMwLCAxODcpIj4KcGVyIDkwCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEzMSIgeTE9IjMxOSIgeDI9IjEzMSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNTUiIHkxPSIzMTkiIHgyPSIyNTUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzc5IiB5MT0iMzE5IiB4Mj0iMzc5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwMyIgeTE9IjMxOSIgeDI9IjUwMyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MjciIHkxPSIzMTkiIHgyPSI2MjciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTkiIHgyPSI2ODkiIHkyPSIzMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjg3IiB4Mj0iNjg5IiB5Mj0iMjg3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI1NCIgeDI9IjY4OSIgeTI9IjI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjEiIHgyPSI2ODkiIHkyPSIyMjEiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTg4IiB4Mj0iNjg5IiB5Mj0iMTg4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1NSIgeDI9IjY4OSIgeTI9IjE1NSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMjIiIHgyPSI2ODkiIHkyPSIxMjIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODkiIHgyPSI2ODkiIHkyPSI4OSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI1NiIgeDI9IjY4OSIgeTI9IjU2Ii8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2OSw1NCA2OSwzMTkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIzMTkiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwzMTkgNjksMzE5ICIvPgo8dGV4dCB4PSI2MCIgeT0iMjg3IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoxLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjg3IDY5LDI4NyAiLz4KPHRleHQgeD0iNjAiIHk9IjI1NCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMi4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDI1NCA2OSwyNTQgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyMjEiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjMuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwyMjEgNjksMjIxICIvPgo8dGV4dCB4PSI2MCIgeT0iMTg4IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgo0LjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMTg4IDY5LDE4OCAiLz4KPHRleHQgeD0iNjAiIHk9IjE1NSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KNS4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDE1NSA2OSwxNTUgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxMjIiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjYuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxMjIgNjksMTIyICIvPgo8dGV4dCB4PSI2MCIgeT0iODkiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjcuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCw4OSA2OSw4OSAiLz4KPHRleHQgeD0iNjAiIHk9IjU2IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgo4LjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsNTYgNjksNTYgIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI3MCwzMjAgNjg5LDMyMCAiLz4KPHRleHQgeD0iMTMxIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDAzCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjEzMSwzMjAgMTMxLDMyNSAiLz4KPHRleHQgeD0iMjU1IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDA4CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjI1NSwzMjAgMjU1LDMyNSAiLz4KPHRleHQgeD0iMzc5IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDEwCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM3OSwzMjAgMzc5LDMyNSAiLz4KPHRleHQgeD0iNTAzIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDE0CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjUwMywzMjAgNTAzLDMyNSAiLz4KPHRleHQgeD0iNjI3IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDE1CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjYyNywzMjAgNjI3LDMyNSAiLz4KPHJlY3QgeD0iODgiIHk9IjI1NCIgd2lkdGg9Ijg3IiBoZWlnaHQ9IjY1IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMjEyIiB5PSIyMjEiIHdpZHRoPSI4NyIgaGVpZ2h0PSI5OCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjMzNiIgeT0iODkiIHdpZHRoPSI4NiIgaGVpZ2h0PSIyMzAiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI0NTkiIHk9IjI4NiIgd2lkdGg9Ijg3IiBoZWlnaHQ9IjMzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNTgzIiB5PSIyMzYiIHdpZHRoPSI4NyIgaGVpZ2h0PSI4MyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+Cjwvc3ZnPg==)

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

This study asked how Patrice Evra's per-90 output compared with the other
retired defenders and with the average defender of the same league and season —
and whether the numbers matched his reputation. The per-90 rates, head-to-head
table, benchmark ranking and season charts in the Results section answer that
question directly, within the limits of the coverage the database provides.

The analysis is fully reproducible: every table and figure is generated from the
extracted CSVs by the Rust cells in this notebook, and the same pipeline can be
applied unchanged to any other player in the "A Look Back (Player Edition)"
series.
