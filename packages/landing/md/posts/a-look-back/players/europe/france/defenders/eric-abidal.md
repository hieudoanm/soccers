---
title: 'A Look Back (Player): Eric Abidal'
description:
  "How good were the era's most celebrated retired defenders, and what separated
  a goalscorer from a creator, a stopper from a distributor?"
author: hieudoan
date: '2026-11-28T16:06'
tags: [football, analysis, player, defender, mars, sqlite]
---

# A Look Back (Player): Eric Abidal

## Abstract

How good were the era's most celebrated retired defenders, and what separated a
goalscorer from a creator, a stopper from a distributor? This study answers it
for **Eric Abidal** — left-back, the two-way left-back — using per-match player
statistics drawn from the Soccers football database. Every rate is expressed per
90 minutes so that longevity and cameos are not confused with quality, and each
player is benchmarked against the average defender in the same league and season
he played. All computation runs in Rust inside a `.mars` notebook (polars +
plotters — charts as inline SVG), and every table and figure is generated from
the extracted CSVs.

## Keywords

**Keywords:** football, analysis, player, defender, eric-abidal, mars, sqlite

## Table of contents

- [Abstract](#abstract)
- [Keywords](#keywords)
- [Introduction](#introduction)
- [Methods](#methods)
- [Results](#results)
  - [Coverage](#coverage)
  - [Data loading and match context](#data-loading-and-match-context)
  - [Career overview](#career-overview)
  - [Eric Abidal: season-by-season](#eric-abidal-season-by-season)
  - [Eric Abidal: competitions](#eric-abidal-competitions)
  - [Eric Abidal: clubs](#eric-abidal-clubs)
  - [Eric Abidal: goals and assists by season](#eric-abidal-goals-and-assists-by-season)
  - [Head-to-head: the retired defenders](#head-to-head-the-retired-defenders)
  - [Defensive output vs the defender average](#defensive-output-vs-the-defender-average)
  - [Benchmark comparison](#benchmark-comparison)
- [Discussion](#discussion)
- [Conclusion](#conclusion)

## Introduction

This edition of the "A Look Back (Player Edition)" series profiles 3 retired
defenders — Eric Abidal, Patrice Evra, Lilian Thuram — whose careers defined
European football across three decades.

This edition turns to **Eric Abidal** (left-back, the two-way left-back) — FC
Barcelona and France's tireless left-back, a World Cup winner in 2010 who
combined relentless defending with surprising goal threat before injuries
curtailed his career. He is profiled alongside Patrice Evra and Lilian Thuram.

Where a striker's record is measured in goals and a midfielder's in chances
created, every career is measured in what the numbers can and cannot prove. This
notebook focuses on the statistics that define the position and benchmarks each
player against the average defender from the same league and season — the
fairest comparison available when the careers span different leagues and eras.

The guiding question:

> **Across the matches the database covers, how did Eric Abidal's per-90 output
> compare with the other retired defenders and with the typical defender of his
> league and season — and did the numbers match the way he is remembered?**

## Introduction

**Eric Abidal** is FC Barcelona and France's tireless left-back, a World Cup
winner in 2010 who combined relentless defending with surprising goal threat
before injuries curtailed his career. He is one of the retired defenders
profiled in this edition of the "A Look Back (Player Edition)" series, alongside
Patrice Evra and Lilian Thuram.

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
sample it describes. For Eric Abidal in particular the recorded sample may be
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

### Eric Abidal: match-by-match

```rust

// ---- Eric Abidal: match-by-match record ----
let pname = "Eric Abidal";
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

| date       | competition | opponent               | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | ---------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2007-08-26 | La Liga     | A Racing Santander     | 0-0   | D   | 69   | 0   | 2-1       | 79.1   | 2     | 0   | CS  |
| 2007-09-02 | La Liga     | H Athletic Club        | 3-1   | W   | 90   | 0   | 0-3       | 85.5   | 3     | 0   |     |
| 2007-09-22 | La Liga     | H Sevilla              | 2-1   | W   | 90   | 1   | 1-0       | 84.2   | 4     | 0   |     |
| 2007-09-29 | La Liga     | A Levante              | 4-1   | W   | 63   | 3   | 3-1       | 86.7   | 1     | 0   |     |
| 2007-10-07 | La Liga     | H Atlético Madrid      | 3-0   | W   | 90   | 1   | 2-2       | 85.5   | 2     | 0   | CS  |
| 2007-10-20 | La Liga     | A Villarreal           | 1-3   | L   | 45   | 3   | 0-0       | 79.4   | 1     | 0   |     |
| 2007-10-28 | La Liga     | H Almeria              | 2-0   | W   | 90   | 3   | 2-1       | 83.3   | 4     | 0   | CS  |
| 2007-11-04 | La Liga     | H Real Betis           | 3-0   | W   | 90   | 0   | 3-2       | 87.0   | 3     | 0   | CS  |
| 2007-11-10 | La Liga     | A Getafe               | 0-2   | L   | 90   | 0   | 3-1       | 83.9   | 0     | 0   |     |
| 2007-11-24 | La Liga     | H Recreativo Huelva    | 3-0   | W   | 90   | 2   | 2-0       | 91.5   | 0     | 0   | CS  |
| 2007-12-01 | La Liga     | A Espanyol             | 1-1   | D   | 90   | 3   | 0-1       | 83.3   | 1     | 0   |     |
| 2007-12-15 | La Liga     | A Valencia             | 3-0   | W   | 90   | 0   | 2-3       | 82.1   | 2     | 0   | CS  |
| 2008-02-03 | La Liga     | H Osasuna              | 1-0   | W   | 90   | 0   | 4-1       | 78.2   | 4     | 0   | CS  |
| 2008-02-09 | La Liga     | A Sevilla              | 1-1   | D   | 90   | 0   | 1-1       | 92.9   | 1     | 0   |     |
| 2008-02-16 | La Liga     | A Real Zaragoza        | 2-1   | W   | 90   | 3   | 5-2       | 85.1   | 0     | 0   |     |
| 2008-03-01 | La Liga     | A Atlético Madrid      | 2-4   | L   | 90   | 1   | 0-0       | 72.5   | 4     | 0   |     |
| 2008-04-12 | La Liga     | A Recreativo Huelva    | 2-2   | D   | 90   | 2   | 1-3       | 67.3   | 3     | 0   |     |
| 2008-05-04 | La Liga     | H Valencia             | 6-0   | W   | 90   | 3   | 2-1       | 85.9   | 2     | 0   | CS  |
| 2008-05-07 | La Liga     | A Real Madrid          | 1-4   | L   | 60   | 2   | 4-1       | 81.8   | 1     | 0   |     |
| 2008-05-11 | La Liga     | H Mallorca             | 2-3   | L   | 90   | 3   | 1-1       | 83.3   | 3     | 0   |     |
| 2008-05-17 | La Liga     | A Real Murcia CF       | 5-3   | W   | 90   | 2   | 1-3       | 82.4   | 1     | 0   |     |
| 2008-08-31 | La Liga     | A CD Numancia de Soria | 0-1   | L   | 90   | 0   | 2-0       | 91.4   | 0     | 0   |     |
| 2008-09-13 | La Liga     | H Racing Santander     | 1-1   | D   | 85   | 1   | 2-0       | 83.8   | 0     | 0   |     |
| 2008-09-21 | La Liga     | A Sporting Gijón       | 6-1   | W   | 90   | 2   | 2-1       | 84.3   | 0     | 0   |     |
| 2008-09-24 | La Liga     | H Real Betis           | 3-2   | W   | 90   | 0   | 1-2       | 88.9   | 2     | 0   |     |
| 2008-09-27 | La Liga     | A Espanyol             | 2-1   | W   | 55   | 2   | 1-1       | 79.4   | 1     | 0   |     |
| 2008-10-04 | La Liga     | H Atlético Madrid      | 6-1   | W   | 90   | 3   | 2-1       | 90.4   | 2     | 0   |     |
| 2008-10-25 | La Liga     | H Almeria              | 5-0   | W   | 90   | 3   | 1-1       | 93.8   | 1     | 0   | CS  |
| 2008-12-06 | La Liga     | H Valencia             | 4-0   | W   | 90   | 1   | 3-4       | 89.7   | 1     | 0   | CS  |
| 2008-12-13 | La Liga     | H Real Madrid          | 2-0   | W   | 90   | 1   | 2-4       | 82.7   | 1     | 0   | CS  |
| 2008-12-21 | La Liga     | A Villarreal           | 2-1   | W   | 90   | 2   | 1-2       | 73.7   | 0     | 0   |     |
| 2009-01-11 | La Liga     | A Osasuna              | 3-2   | W   | 90   | 0   | 1-0       | 80.9   | 2     | 0   |     |
| 2009-01-17 | La Liga     | H La Coruna            | 5-0   | W   | 90   | 2   | 1-5       | 79.7   | 0     | 0   | CS  |
| 2009-01-24 | La Liga     | H CD Numancia de Soria | 4-1   | W   | 90   | 1   | 2-0       | 88.0   | 0     | 0   |     |
| 2009-02-01 | La Liga     | A Racing Santander     | 2-1   | W   | 90   | 1   | 3-1       | 80.6   | 0     | 0   |     |
| 2009-02-08 | La Liga     | H Sporting Gijón       | 3-1   | W   | 68   | 0   | 2-1       | 85.4   | 2     | 0   |     |
| 2009-02-14 | La Liga     | A Real Betis           | 2-2   | D   | 90   | 0   | 2-3       | 75.4   | 1     | 0   |     |
| 2009-02-21 | La Liga     | H Espanyol             | 1-2   | L   | 23   | 0   | 0-0       | 90.9   | 0     | 0   |     |
| 2009-04-25 | La Liga     | A Valencia             | 2-2   | D   | 90   | 1   | 0-2       | 71.9   | 0     | 0   |     |
| 2009-05-02 | La Liga     | A Real Madrid          | 6-2   | W   | 90   | 0   | 2-0       | 85.5   | 2     | 0   |     |
| 2009-05-10 | La Liga     | H Villarreal           | 3-3   | D   | 79   | 0   | 0-2       | 80.3   | 3     | 0   |     |
| 2009-09-12 | La Liga     | A Getafe               | 2-0   | W   | 90   | 2   | 2-1       | 80.3   | 1     | 0   | CS  |
| 2009-09-22 | La Liga     | A Racing Santander     | 4-1   | W   | 90   | 1   | 2-0       | 83.6   | 3     | 0   |     |
| 2009-09-26 | La Liga     | A Malaga               | 2-0   | W   | 90   | 0   | 2-1       | 75.9   | 0     | 0   | CS  |
| 2009-10-17 | La Liga     | A Valencia             | 0-0   | D   | 90   | 1   | 0-2       | 73.8   | 0     | 0   | CS  |
| 2009-10-31 | La Liga     | A Osasuna              | 1-1   | D   | 90   | 0   | 6-3       | 77.4   | 2     | 0   |     |
| 2009-11-07 | La Liga     | H Mallorca             | 4-2   | W   | 90   | 1   | 1-0       | 69.5   | 0     | 0   |     |
| 2009-11-29 | La Liga     | H Real Madrid          | 1-0   | W   | 90   | 1   | 4-0       | 80.6   | 0     | 0   | CS  |
| 2009-12-05 | La Liga     | A La Coruna            | 3-1   | W   | 90   | 1   | 2-0       | 89.2   | 2     | 0   |     |
| 2010-01-16 | La Liga     | H Sevilla              | 4-0   | W   | 90   | 0   | 0-3       | 85.5   | 4     | 0   | CS  |
| 2010-01-23 | La Liga     | A Real Valladolid      | 3-0   | W   | 90   | 3   | 2-0       | 82.1   | 3     | 0   | CS  |
| 2010-01-30 | La Liga     | A Sporting Gijón       | 1-0   | W   | 90   | 3   | 3-1       | 85.9   | 1     | 0   | CS  |
| 2010-02-06 | La Liga     | H Getafe               | 2-1   | W   | 90   | 4   | 2-1       | 76.9   | 1     | 0   |     |
| 2010-04-03 | La Liga     | H Athletic Club        | 4-1   | W   | 90   | 2   | 3-0       | 80.8   | 1     | 0   |     |
| 2010-05-16 | La Liga     | H Real Valladolid      | 4-0   | W   | 90   | 0   | 0-2       | 89.2   | 1     | 0   | CS  |
| 2010-08-29 | La Liga     | A Racing Santander     | 3-0   | W   | 90   | 1   | 2-1       | 86.2   | 1     | 0   | CS  |
| 2010-09-11 | La Liga     | H Hercules             | 0-2   | L   | 90   | 3   | 0-0       | 91.6   | 1     | 0   |     |
| 2010-10-03 | La Liga     | H Mallorca             | 1-1   | D   | 89   | 0   | 1-1       | 84.1   | 1     | 0   |     |
| 2010-10-23 | La Liga     | A Real Zaragoza        | 2-0   | W   | 64   | 1   | 2-1       | 91.2   | 1     | 0   | CS  |
| 2010-10-30 | La Liga     | H Sevilla              | 5-0   | W   | 66   | 1   | 3-0       | 87.9   | 2     | 0   | CS  |
| 2010-11-13 | La Liga     | H Villarreal           | 3-1   | W   | 90   | 1   | 2-1       | 89.7   | 2     | 0   |     |
| 2010-11-29 | La Liga     | H Real Madrid          | 5-0   | W   | 90   | 0   | 0-1       | 92.1   | 0     | 0   | CS  |
| 2010-12-04 | La Liga     | A Osasuna              | 3-0   | W   | 90   | 0   | 4-0       | 87.7   | 1     | 0   | CS  |
| 2010-12-12 | La Liga     | H Real Sociedad        | 5-0   | W   | 90   | 1   | 0-1       | 97.0   | 1     | 0   | CS  |
| 2010-12-18 | La Liga     | A Espanyol             | 5-1   | W   | 90   | 2   | 2-0       | 87.5   | 1     | 0   |     |
| 2011-01-08 | La Liga     | A La Coruna            | 4-0   | W   | 90   | 3   | 4-1       | 92.2   | 1     | 0   | CS  |
| 2011-01-16 | La Liga     | H Malaga               | 4-1   | W   | 90   | 1   | 0-2       | 96.5   | 2     | 0   |     |
| 2011-01-22 | La Liga     | H Racing Santander     | 3-0   | W   | 90   | 1   | 0-1       | 95.2   | 0     | 0   | CS  |
| 2011-01-29 | La Liga     | A Hercules             | 3-0   | W   | 90   | 1   | 1-1       | 90.9   | 1     | 0   | CS  |
| 2011-02-05 | La Liga     | H Atlético Madrid      | 3-0   | W   | 90   | 5   | 0-3       | 90.7   | 1     | 0   | CS  |
| 2011-02-20 | La Liga     | H Athletic Club        | 2-1   | W   | 64   | 1   | 1-1       | 84.9   | 2     | 0   |     |
| 2011-02-26 | La Liga     | A Mallorca             | 3-0   | W   | 90   | 2   | 2-1       | 91.3   | 0     | 0   | CS  |
| 2011-03-02 | La Liga     | A Valencia             | 1-0   | W   | 90   | 0   | 1-0       | 74.0   | 0     | 0   | CS  |
| 2011-03-13 | La Liga     | A Sevilla              | 1-1   | D   | 90   | 1   | 1-0       | 94.3   | 1     | 0   |     |
| 2011-05-11 | La Liga     | A Levante              | 1-1   | D   | 61   | 1   | 1-2       | 93.8   | 0     | 0   |     |
| 2011-05-28 | Europe      | H Manchester United    | 3-1   | W   | 90   | 0   | 2-1       | 85.9   | 0     | 0   |     |
| 2011-08-29 | La Liga     | H Villarreal           | 5-0   | W   | 90   | 1   | 1-0       | 94.9   | 1     | 0   | CS  |
| 2011-09-17 | La Liga     | H Osasuna              | 8-0   | W   | 45   | 2   | 0-0       | 94.5   | 0     | 0   | CS  |
| 2011-09-21 | La Liga     | A Valencia             | 2-2   | D   | 45   | 1   | 1-0       | 86.7   | 1     | 0   |     |
| 2011-09-24 | La Liga     | H Atlético Madrid      | 5-0   | W   | 80   | 1   | 2-3       | 93.3   | 0     | 0   | CS  |
| 2011-10-02 | La Liga     | A Sporting Gijón       | 1-0   | W   | 55   | 1   | 0-0       | 94.2   | 1     | 0   | CS  |
| 2011-10-15 | La Liga     | H Racing Santander     | 3-0   | W   | 8    | 2   | 1-3       | 97.6   | 1     | 0   | CS  |
| 2011-10-22 | La Liga     | H Sevilla              | 0-0   | D   | 90   | 1   | 1-1       | 94.2   | 0     | 0   | CS  |
| 2011-10-25 | La Liga     | A Granada              | 1-0   | W   | 90   | 0   | 1-0       | 95.5   | 1     | 0   | CS  |
| 2011-10-29 | La Liga     | H Mallorca             | 5-0   | W   | 45   | 0   | 0-0       | 91.3   | 0     | 0   | CS  |
| 2011-11-06 | La Liga     | A Athletic Club        | 2-2   | D   | 81   | 0   | 0-1       | 73.5   | 1     | 0   |     |
| 2011-11-26 | La Liga     | A Getafe               | 0-1   | L   | 90   | 0   | 3-0       | 91.9   | 0     | 0   |     |
| 2011-11-29 | La Liga     | H Rayo Vallecano       | 4-0   | W   | 90   | 2   | 0-1       | 85.0   | 1     | 0   | CS  |
| 2011-12-03 | La Liga     | H Levante              | 5-0   | W   | 90   | 0   | 1-1       | 92.9   | 0     | 0   | CS  |
| 2011-12-10 | La Liga     | A Real Madrid          | 3-1   | W   | 90   | 1   | 1-2       | 84.6   | 0     | 0   |     |
| 2012-01-08 | La Liga     | A Espanyol             | 1-1   | D   | 90   | 2   | 0-0       | 89.8   | 0     | 0   |     |
| 2012-01-15 | La Liga     | H Real Betis           | 4-2   | W   | 90   | 1   | 0-1       | 93.2   | 1     | 0   |     |
| 2012-01-22 | La Liga     | A Malaga               | 4-1   | W   | 90   | 1   | 0-1       | 96.9   | 3     | 0   |     |
| 2012-01-28 | La Liga     | A Villarreal           | 0-0   | D   | 59   | 0   | 1-0       | 81.4   | 0     | 0   | CS  |
| 2012-02-04 | La Liga     | H Real Sociedad        | 2-1   | W   | 75   | 0   | 0-0       | 85.7   | 0     | 0   |     |
| 2012-02-11 | La Liga     | A Osasuna              | 2-3   | L   | 70   | 0   | 1-2       | 82.2   | 0     | 0   |     |
| 2012-02-19 | La Liga     | H Valencia             | 5-1   | W   | 90   | 2   | 2-0       | 76.9   | 1     | 0   |     |
| 2012-02-26 | La Liga     | A Atlético Madrid      | 2-1   | W   | 90   | 2   | 1-6       | 89.1   | 0     | 0   |     |
| 2013-04-27 | La Liga     | A Athletic Club        | 2-2   | D   | 45   | 0   | 0-0       | 77.4   | 0     | 0   |     |

### Eric Abidal: season-by-season

```rust

// ---- Eric Abidal: season-by-season defensive record ----
let pname = "Eric Abidal";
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

| date       | competition | opponent               | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | ---------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2007-08-26 | La Liga     | A Racing Santander     | 0-0   | D   | 69   | 0   | 2-1       | 79.1   | 2     | 0   | CS  |
| 2007-09-02 | La Liga     | H Athletic Club        | 3-1   | W   | 90   | 0   | 0-3       | 85.5   | 3     | 0   |     |
| 2007-09-22 | La Liga     | H Sevilla              | 2-1   | W   | 90   | 1   | 1-0       | 84.2   | 4     | 0   |     |
| 2007-09-29 | La Liga     | A Levante              | 4-1   | W   | 63   | 3   | 3-1       | 86.7   | 1     | 0   |     |
| 2007-10-07 | La Liga     | H Atlético Madrid      | 3-0   | W   | 90   | 1   | 2-2       | 85.5   | 2     | 0   | CS  |
| 2007-10-20 | La Liga     | A Villarreal           | 1-3   | L   | 45   | 3   | 0-0       | 79.4   | 1     | 0   |     |
| 2007-10-28 | La Liga     | H Almeria              | 2-0   | W   | 90   | 3   | 2-1       | 83.3   | 4     | 0   | CS  |
| 2007-11-04 | La Liga     | H Real Betis           | 3-0   | W   | 90   | 0   | 3-2       | 87.0   | 3     | 0   | CS  |
| 2007-11-10 | La Liga     | A Getafe               | 0-2   | L   | 90   | 0   | 3-1       | 83.9   | 0     | 0   |     |
| 2007-11-24 | La Liga     | H Recreativo Huelva    | 3-0   | W   | 90   | 2   | 2-0       | 91.5   | 0     | 0   | CS  |
| 2007-12-01 | La Liga     | A Espanyol             | 1-1   | D   | 90   | 3   | 0-1       | 83.3   | 1     | 0   |     |
| 2007-12-15 | La Liga     | A Valencia             | 3-0   | W   | 90   | 0   | 2-3       | 82.1   | 2     | 0   | CS  |
| 2008-02-03 | La Liga     | H Osasuna              | 1-0   | W   | 90   | 0   | 4-1       | 78.2   | 4     | 0   | CS  |
| 2008-02-09 | La Liga     | A Sevilla              | 1-1   | D   | 90   | 0   | 1-1       | 92.9   | 1     | 0   |     |
| 2008-02-16 | La Liga     | A Real Zaragoza        | 2-1   | W   | 90   | 3   | 5-2       | 85.1   | 0     | 0   |     |
| 2008-03-01 | La Liga     | A Atlético Madrid      | 2-4   | L   | 90   | 1   | 0-0       | 72.5   | 4     | 0   |     |
| 2008-04-12 | La Liga     | A Recreativo Huelva    | 2-2   | D   | 90   | 2   | 1-3       | 67.3   | 3     | 0   |     |
| 2008-05-04 | La Liga     | H Valencia             | 6-0   | W   | 90   | 3   | 2-1       | 85.9   | 2     | 0   | CS  |
| 2008-05-07 | La Liga     | A Real Madrid          | 1-4   | L   | 60   | 2   | 4-1       | 81.8   | 1     | 0   |     |
| 2008-05-11 | La Liga     | H Mallorca             | 2-3   | L   | 90   | 3   | 1-1       | 83.3   | 3     | 0   |     |
| 2008-05-17 | La Liga     | A Real Murcia CF       | 5-3   | W   | 90   | 2   | 1-3       | 82.4   | 1     | 0   |     |
| 2008-08-31 | La Liga     | A CD Numancia de Soria | 0-1   | L   | 90   | 0   | 2-0       | 91.4   | 0     | 0   |     |
| 2008-09-13 | La Liga     | H Racing Santander     | 1-1   | D   | 85   | 1   | 2-0       | 83.8   | 0     | 0   |     |
| 2008-09-21 | La Liga     | A Sporting Gijón       | 6-1   | W   | 90   | 2   | 2-1       | 84.3   | 0     | 0   |     |
| 2008-09-24 | La Liga     | H Real Betis           | 3-2   | W   | 90   | 0   | 1-2       | 88.9   | 2     | 0   |     |
| 2008-09-27 | La Liga     | A Espanyol             | 2-1   | W   | 55   | 2   | 1-1       | 79.4   | 1     | 0   |     |
| 2008-10-04 | La Liga     | H Atlético Madrid      | 6-1   | W   | 90   | 3   | 2-1       | 90.4   | 2     | 0   |     |
| 2008-10-25 | La Liga     | H Almeria              | 5-0   | W   | 90   | 3   | 1-1       | 93.8   | 1     | 0   | CS  |
| 2008-12-06 | La Liga     | H Valencia             | 4-0   | W   | 90   | 1   | 3-4       | 89.7   | 1     | 0   | CS  |
| 2008-12-13 | La Liga     | H Real Madrid          | 2-0   | W   | 90   | 1   | 2-4       | 82.7   | 1     | 0   | CS  |
| 2008-12-21 | La Liga     | A Villarreal           | 2-1   | W   | 90   | 2   | 1-2       | 73.7   | 0     | 0   |     |
| 2009-01-11 | La Liga     | A Osasuna              | 3-2   | W   | 90   | 0   | 1-0       | 80.9   | 2     | 0   |     |
| 2009-01-17 | La Liga     | H La Coruna            | 5-0   | W   | 90   | 2   | 1-5       | 79.7   | 0     | 0   | CS  |
| 2009-01-24 | La Liga     | H CD Numancia de Soria | 4-1   | W   | 90   | 1   | 2-0       | 88.0   | 0     | 0   |     |
| 2009-02-01 | La Liga     | A Racing Santander     | 2-1   | W   | 90   | 1   | 3-1       | 80.6   | 0     | 0   |     |
| 2009-02-08 | La Liga     | H Sporting Gijón       | 3-1   | W   | 68   | 0   | 2-1       | 85.4   | 2     | 0   |     |
| 2009-02-14 | La Liga     | A Real Betis           | 2-2   | D   | 90   | 0   | 2-3       | 75.4   | 1     | 0   |     |
| 2009-02-21 | La Liga     | H Espanyol             | 1-2   | L   | 23   | 0   | 0-0       | 90.9   | 0     | 0   |     |
| 2009-04-25 | La Liga     | A Valencia             | 2-2   | D   | 90   | 1   | 0-2       | 71.9   | 0     | 0   |     |
| 2009-05-02 | La Liga     | A Real Madrid          | 6-2   | W   | 90   | 0   | 2-0       | 85.5   | 2     | 0   |     |
| 2009-05-10 | La Liga     | H Villarreal           | 3-3   | D   | 79   | 0   | 0-2       | 80.3   | 3     | 0   |     |
| 2009-09-12 | La Liga     | A Getafe               | 2-0   | W   | 90   | 2   | 2-1       | 80.3   | 1     | 0   | CS  |
| 2009-09-22 | La Liga     | A Racing Santander     | 4-1   | W   | 90   | 1   | 2-0       | 83.6   | 3     | 0   |     |
| 2009-09-26 | La Liga     | A Malaga               | 2-0   | W   | 90   | 0   | 2-1       | 75.9   | 0     | 0   | CS  |
| 2009-10-17 | La Liga     | A Valencia             | 0-0   | D   | 90   | 1   | 0-2       | 73.8   | 0     | 0   | CS  |
| 2009-10-31 | La Liga     | A Osasuna              | 1-1   | D   | 90   | 0   | 6-3       | 77.4   | 2     | 0   |     |
| 2009-11-07 | La Liga     | H Mallorca             | 4-2   | W   | 90   | 1   | 1-0       | 69.5   | 0     | 0   |     |
| 2009-11-29 | La Liga     | H Real Madrid          | 1-0   | W   | 90   | 1   | 4-0       | 80.6   | 0     | 0   | CS  |
| 2009-12-05 | La Liga     | A La Coruna            | 3-1   | W   | 90   | 1   | 2-0       | 89.2   | 2     | 0   |     |
| 2010-01-16 | La Liga     | H Sevilla              | 4-0   | W   | 90   | 0   | 0-3       | 85.5   | 4     | 0   | CS  |
| 2010-01-23 | La Liga     | A Real Valladolid      | 3-0   | W   | 90   | 3   | 2-0       | 82.1   | 3     | 0   | CS  |
| 2010-01-30 | La Liga     | A Sporting Gijón       | 1-0   | W   | 90   | 3   | 3-1       | 85.9   | 1     | 0   | CS  |
| 2010-02-06 | La Liga     | H Getafe               | 2-1   | W   | 90   | 4   | 2-1       | 76.9   | 1     | 0   |     |
| 2010-04-03 | La Liga     | H Athletic Club        | 4-1   | W   | 90   | 2   | 3-0       | 80.8   | 1     | 0   |     |
| 2010-05-16 | La Liga     | H Real Valladolid      | 4-0   | W   | 90   | 0   | 0-2       | 89.2   | 1     | 0   | CS  |
| 2010-08-29 | La Liga     | A Racing Santander     | 3-0   | W   | 90   | 1   | 2-1       | 86.2   | 1     | 0   | CS  |
| 2010-09-11 | La Liga     | H Hercules             | 0-2   | L   | 90   | 3   | 0-0       | 91.6   | 1     | 0   |     |
| 2010-10-03 | La Liga     | H Mallorca             | 1-1   | D   | 89   | 0   | 1-1       | 84.1   | 1     | 0   |     |
| 2010-10-23 | La Liga     | A Real Zaragoza        | 2-0   | W   | 64   | 1   | 2-1       | 91.2   | 1     | 0   | CS  |
| 2010-10-30 | La Liga     | H Sevilla              | 5-0   | W   | 66   | 1   | 3-0       | 87.9   | 2     | 0   | CS  |
| 2010-11-13 | La Liga     | H Villarreal           | 3-1   | W   | 90   | 1   | 2-1       | 89.7   | 2     | 0   |     |
| 2010-11-29 | La Liga     | H Real Madrid          | 5-0   | W   | 90   | 0   | 0-1       | 92.1   | 0     | 0   | CS  |
| 2010-12-04 | La Liga     | A Osasuna              | 3-0   | W   | 90   | 0   | 4-0       | 87.7   | 1     | 0   | CS  |
| 2010-12-12 | La Liga     | H Real Sociedad        | 5-0   | W   | 90   | 1   | 0-1       | 97.0   | 1     | 0   | CS  |
| 2010-12-18 | La Liga     | A Espanyol             | 5-1   | W   | 90   | 2   | 2-0       | 87.5   | 1     | 0   |     |
| 2011-01-08 | La Liga     | A La Coruna            | 4-0   | W   | 90   | 3   | 4-1       | 92.2   | 1     | 0   | CS  |
| 2011-01-16 | La Liga     | H Malaga               | 4-1   | W   | 90   | 1   | 0-2       | 96.5   | 2     | 0   |     |
| 2011-01-22 | La Liga     | H Racing Santander     | 3-0   | W   | 90   | 1   | 0-1       | 95.2   | 0     | 0   | CS  |
| 2011-01-29 | La Liga     | A Hercules             | 3-0   | W   | 90   | 1   | 1-1       | 90.9   | 1     | 0   | CS  |
| 2011-02-05 | La Liga     | H Atlético Madrid      | 3-0   | W   | 90   | 5   | 0-3       | 90.7   | 1     | 0   | CS  |
| 2011-02-20 | La Liga     | H Athletic Club        | 2-1   | W   | 64   | 1   | 1-1       | 84.9   | 2     | 0   |     |
| 2011-02-26 | La Liga     | A Mallorca             | 3-0   | W   | 90   | 2   | 2-1       | 91.3   | 0     | 0   | CS  |
| 2011-03-02 | La Liga     | A Valencia             | 1-0   | W   | 90   | 0   | 1-0       | 74.0   | 0     | 0   | CS  |
| 2011-03-13 | La Liga     | A Sevilla              | 1-1   | D   | 90   | 1   | 1-0       | 94.3   | 1     | 0   |     |
| 2011-05-11 | La Liga     | A Levante              | 1-1   | D   | 61   | 1   | 1-2       | 93.8   | 0     | 0   |     |
| 2011-05-28 | Europe      | H Manchester United    | 3-1   | W   | 90   | 0   | 2-1       | 85.9   | 0     | 0   |     |
| 2011-08-29 | La Liga     | H Villarreal           | 5-0   | W   | 90   | 1   | 1-0       | 94.9   | 1     | 0   | CS  |
| 2011-09-17 | La Liga     | H Osasuna              | 8-0   | W   | 45   | 2   | 0-0       | 94.5   | 0     | 0   | CS  |
| 2011-09-21 | La Liga     | A Valencia             | 2-2   | D   | 45   | 1   | 1-0       | 86.7   | 1     | 0   |     |
| 2011-09-24 | La Liga     | H Atlético Madrid      | 5-0   | W   | 80   | 1   | 2-3       | 93.3   | 0     | 0   | CS  |
| 2011-10-02 | La Liga     | A Sporting Gijón       | 1-0   | W   | 55   | 1   | 0-0       | 94.2   | 1     | 0   | CS  |
| 2011-10-15 | La Liga     | H Racing Santander     | 3-0   | W   | 8    | 2   | 1-3       | 97.6   | 1     | 0   | CS  |
| 2011-10-22 | La Liga     | H Sevilla              | 0-0   | D   | 90   | 1   | 1-1       | 94.2   | 0     | 0   | CS  |
| 2011-10-25 | La Liga     | A Granada              | 1-0   | W   | 90   | 0   | 1-0       | 95.5   | 1     | 0   | CS  |
| 2011-10-29 | La Liga     | H Mallorca             | 5-0   | W   | 45   | 0   | 0-0       | 91.3   | 0     | 0   | CS  |
| 2011-11-06 | La Liga     | A Athletic Club        | 2-2   | D   | 81   | 0   | 0-1       | 73.5   | 1     | 0   |     |
| 2011-11-26 | La Liga     | A Getafe               | 0-1   | L   | 90   | 0   | 3-0       | 91.9   | 0     | 0   |     |
| 2011-11-29 | La Liga     | H Rayo Vallecano       | 4-0   | W   | 90   | 2   | 0-1       | 85.0   | 1     | 0   | CS  |
| 2011-12-03 | La Liga     | H Levante              | 5-0   | W   | 90   | 0   | 1-1       | 92.9   | 0     | 0   | CS  |
| 2011-12-10 | La Liga     | A Real Madrid          | 3-1   | W   | 90   | 1   | 1-2       | 84.6   | 0     | 0   |     |
| 2012-01-08 | La Liga     | A Espanyol             | 1-1   | D   | 90   | 2   | 0-0       | 89.8   | 0     | 0   |     |
| 2012-01-15 | La Liga     | H Real Betis           | 4-2   | W   | 90   | 1   | 0-1       | 93.2   | 1     | 0   |     |
| 2012-01-22 | La Liga     | A Malaga               | 4-1   | W   | 90   | 1   | 0-1       | 96.9   | 3     | 0   |     |
| 2012-01-28 | La Liga     | A Villarreal           | 0-0   | D   | 59   | 0   | 1-0       | 81.4   | 0     | 0   | CS  |
| 2012-02-04 | La Liga     | H Real Sociedad        | 2-1   | W   | 75   | 0   | 0-0       | 85.7   | 0     | 0   |     |
| 2012-02-11 | La Liga     | A Osasuna              | 2-3   | L   | 70   | 0   | 1-2       | 82.2   | 0     | 0   |     |
| 2012-02-19 | La Liga     | H Valencia             | 5-1   | W   | 90   | 2   | 2-0       | 76.9   | 1     | 0   |     |
| 2012-02-26 | La Liga     | A Atlético Madrid      | 2-1   | W   | 90   | 2   | 1-6       | 89.1   | 0     | 0   |     |
| 2013-04-27 | La Liga     | A Athletic Club        | 2-2   | D   | 45   | 0   | 0-0       | 77.4   | 0     | 0   |     |

| season | competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2007   | La Liga     | 21   | 20  | 1.6     | 2.0           | 58.2       | 82.7       | 70.3       | 2.14      | 8   | 27  |
| 2008   | La Liga     | 20   | 18  | 1.1     | 1.6           | 50.0       | 84.1       | 72.1       | 0.98      | 4   | 24  |
| 2009   | La Liga     | 14   | 14  | 1.4     | 2.1           | 67.4       | 81.0       | 70.8       | 1.36      | 8   | 7   |
| 2010   | La Liga     | 21   | 20  | 1.3     | 1.5           | 60.4       | 90.2       | 77.2       | 0.96      | 12  | 10  |
| 2011   | La Liga     | 22   | 18  | 1.1     | 0.9           | 43.6       | 89.9       | 82.9       | 0.66      | 11  | 16  |
| 2012   | La Liga     | 1    | 0   | 0.0     | 0.0           | 0.0        | 77.4       | 62.0       | 0.00      | 0   | 2   |

### Eric Abidal: competitions

```rust

// ---- Eric Abidal: output by competition ----
let pname = "Eric Abidal";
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

| date       | competition | opponent               | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | ---------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2007-08-26 | La Liga     | A Racing Santander     | 0-0   | D   | 69   | 0   | 2-1       | 79.1   | 2     | 0   | CS  |
| 2007-09-02 | La Liga     | H Athletic Club        | 3-1   | W   | 90   | 0   | 0-3       | 85.5   | 3     | 0   |     |
| 2007-09-22 | La Liga     | H Sevilla              | 2-1   | W   | 90   | 1   | 1-0       | 84.2   | 4     | 0   |     |
| 2007-09-29 | La Liga     | A Levante              | 4-1   | W   | 63   | 3   | 3-1       | 86.7   | 1     | 0   |     |
| 2007-10-07 | La Liga     | H Atlético Madrid      | 3-0   | W   | 90   | 1   | 2-2       | 85.5   | 2     | 0   | CS  |
| 2007-10-20 | La Liga     | A Villarreal           | 1-3   | L   | 45   | 3   | 0-0       | 79.4   | 1     | 0   |     |
| 2007-10-28 | La Liga     | H Almeria              | 2-0   | W   | 90   | 3   | 2-1       | 83.3   | 4     | 0   | CS  |
| 2007-11-04 | La Liga     | H Real Betis           | 3-0   | W   | 90   | 0   | 3-2       | 87.0   | 3     | 0   | CS  |
| 2007-11-10 | La Liga     | A Getafe               | 0-2   | L   | 90   | 0   | 3-1       | 83.9   | 0     | 0   |     |
| 2007-11-24 | La Liga     | H Recreativo Huelva    | 3-0   | W   | 90   | 2   | 2-0       | 91.5   | 0     | 0   | CS  |
| 2007-12-01 | La Liga     | A Espanyol             | 1-1   | D   | 90   | 3   | 0-1       | 83.3   | 1     | 0   |     |
| 2007-12-15 | La Liga     | A Valencia             | 3-0   | W   | 90   | 0   | 2-3       | 82.1   | 2     | 0   | CS  |
| 2008-02-03 | La Liga     | H Osasuna              | 1-0   | W   | 90   | 0   | 4-1       | 78.2   | 4     | 0   | CS  |
| 2008-02-09 | La Liga     | A Sevilla              | 1-1   | D   | 90   | 0   | 1-1       | 92.9   | 1     | 0   |     |
| 2008-02-16 | La Liga     | A Real Zaragoza        | 2-1   | W   | 90   | 3   | 5-2       | 85.1   | 0     | 0   |     |
| 2008-03-01 | La Liga     | A Atlético Madrid      | 2-4   | L   | 90   | 1   | 0-0       | 72.5   | 4     | 0   |     |
| 2008-04-12 | La Liga     | A Recreativo Huelva    | 2-2   | D   | 90   | 2   | 1-3       | 67.3   | 3     | 0   |     |
| 2008-05-04 | La Liga     | H Valencia             | 6-0   | W   | 90   | 3   | 2-1       | 85.9   | 2     | 0   | CS  |
| 2008-05-07 | La Liga     | A Real Madrid          | 1-4   | L   | 60   | 2   | 4-1       | 81.8   | 1     | 0   |     |
| 2008-05-11 | La Liga     | H Mallorca             | 2-3   | L   | 90   | 3   | 1-1       | 83.3   | 3     | 0   |     |
| 2008-05-17 | La Liga     | A Real Murcia CF       | 5-3   | W   | 90   | 2   | 1-3       | 82.4   | 1     | 0   |     |
| 2008-08-31 | La Liga     | A CD Numancia de Soria | 0-1   | L   | 90   | 0   | 2-0       | 91.4   | 0     | 0   |     |
| 2008-09-13 | La Liga     | H Racing Santander     | 1-1   | D   | 85   | 1   | 2-0       | 83.8   | 0     | 0   |     |
| 2008-09-21 | La Liga     | A Sporting Gijón       | 6-1   | W   | 90   | 2   | 2-1       | 84.3   | 0     | 0   |     |
| 2008-09-24 | La Liga     | H Real Betis           | 3-2   | W   | 90   | 0   | 1-2       | 88.9   | 2     | 0   |     |
| 2008-09-27 | La Liga     | A Espanyol             | 2-1   | W   | 55   | 2   | 1-1       | 79.4   | 1     | 0   |     |
| 2008-10-04 | La Liga     | H Atlético Madrid      | 6-1   | W   | 90   | 3   | 2-1       | 90.4   | 2     | 0   |     |
| 2008-10-25 | La Liga     | H Almeria              | 5-0   | W   | 90   | 3   | 1-1       | 93.8   | 1     | 0   | CS  |
| 2008-12-06 | La Liga     | H Valencia             | 4-0   | W   | 90   | 1   | 3-4       | 89.7   | 1     | 0   | CS  |
| 2008-12-13 | La Liga     | H Real Madrid          | 2-0   | W   | 90   | 1   | 2-4       | 82.7   | 1     | 0   | CS  |
| 2008-12-21 | La Liga     | A Villarreal           | 2-1   | W   | 90   | 2   | 1-2       | 73.7   | 0     | 0   |     |
| 2009-01-11 | La Liga     | A Osasuna              | 3-2   | W   | 90   | 0   | 1-0       | 80.9   | 2     | 0   |     |
| 2009-01-17 | La Liga     | H La Coruna            | 5-0   | W   | 90   | 2   | 1-5       | 79.7   | 0     | 0   | CS  |
| 2009-01-24 | La Liga     | H CD Numancia de Soria | 4-1   | W   | 90   | 1   | 2-0       | 88.0   | 0     | 0   |     |
| 2009-02-01 | La Liga     | A Racing Santander     | 2-1   | W   | 90   | 1   | 3-1       | 80.6   | 0     | 0   |     |
| 2009-02-08 | La Liga     | H Sporting Gijón       | 3-1   | W   | 68   | 0   | 2-1       | 85.4   | 2     | 0   |     |
| 2009-02-14 | La Liga     | A Real Betis           | 2-2   | D   | 90   | 0   | 2-3       | 75.4   | 1     | 0   |     |
| 2009-02-21 | La Liga     | H Espanyol             | 1-2   | L   | 23   | 0   | 0-0       | 90.9   | 0     | 0   |     |
| 2009-04-25 | La Liga     | A Valencia             | 2-2   | D   | 90   | 1   | 0-2       | 71.9   | 0     | 0   |     |
| 2009-05-02 | La Liga     | A Real Madrid          | 6-2   | W   | 90   | 0   | 2-0       | 85.5   | 2     | 0   |     |
| 2009-05-10 | La Liga     | H Villarreal           | 3-3   | D   | 79   | 0   | 0-2       | 80.3   | 3     | 0   |     |
| 2009-09-12 | La Liga     | A Getafe               | 2-0   | W   | 90   | 2   | 2-1       | 80.3   | 1     | 0   | CS  |
| 2009-09-22 | La Liga     | A Racing Santander     | 4-1   | W   | 90   | 1   | 2-0       | 83.6   | 3     | 0   |     |
| 2009-09-26 | La Liga     | A Malaga               | 2-0   | W   | 90   | 0   | 2-1       | 75.9   | 0     | 0   | CS  |
| 2009-10-17 | La Liga     | A Valencia             | 0-0   | D   | 90   | 1   | 0-2       | 73.8   | 0     | 0   | CS  |
| 2009-10-31 | La Liga     | A Osasuna              | 1-1   | D   | 90   | 0   | 6-3       | 77.4   | 2     | 0   |     |
| 2009-11-07 | La Liga     | H Mallorca             | 4-2   | W   | 90   | 1   | 1-0       | 69.5   | 0     | 0   |     |
| 2009-11-29 | La Liga     | H Real Madrid          | 1-0   | W   | 90   | 1   | 4-0       | 80.6   | 0     | 0   | CS  |
| 2009-12-05 | La Liga     | A La Coruna            | 3-1   | W   | 90   | 1   | 2-0       | 89.2   | 2     | 0   |     |
| 2010-01-16 | La Liga     | H Sevilla              | 4-0   | W   | 90   | 0   | 0-3       | 85.5   | 4     | 0   | CS  |
| 2010-01-23 | La Liga     | A Real Valladolid      | 3-0   | W   | 90   | 3   | 2-0       | 82.1   | 3     | 0   | CS  |
| 2010-01-30 | La Liga     | A Sporting Gijón       | 1-0   | W   | 90   | 3   | 3-1       | 85.9   | 1     | 0   | CS  |
| 2010-02-06 | La Liga     | H Getafe               | 2-1   | W   | 90   | 4   | 2-1       | 76.9   | 1     | 0   |     |
| 2010-04-03 | La Liga     | H Athletic Club        | 4-1   | W   | 90   | 2   | 3-0       | 80.8   | 1     | 0   |     |
| 2010-05-16 | La Liga     | H Real Valladolid      | 4-0   | W   | 90   | 0   | 0-2       | 89.2   | 1     | 0   | CS  |
| 2010-08-29 | La Liga     | A Racing Santander     | 3-0   | W   | 90   | 1   | 2-1       | 86.2   | 1     | 0   | CS  |
| 2010-09-11 | La Liga     | H Hercules             | 0-2   | L   | 90   | 3   | 0-0       | 91.6   | 1     | 0   |     |
| 2010-10-03 | La Liga     | H Mallorca             | 1-1   | D   | 89   | 0   | 1-1       | 84.1   | 1     | 0   |     |
| 2010-10-23 | La Liga     | A Real Zaragoza        | 2-0   | W   | 64   | 1   | 2-1       | 91.2   | 1     | 0   | CS  |
| 2010-10-30 | La Liga     | H Sevilla              | 5-0   | W   | 66   | 1   | 3-0       | 87.9   | 2     | 0   | CS  |
| 2010-11-13 | La Liga     | H Villarreal           | 3-1   | W   | 90   | 1   | 2-1       | 89.7   | 2     | 0   |     |
| 2010-11-29 | La Liga     | H Real Madrid          | 5-0   | W   | 90   | 0   | 0-1       | 92.1   | 0     | 0   | CS  |
| 2010-12-04 | La Liga     | A Osasuna              | 3-0   | W   | 90   | 0   | 4-0       | 87.7   | 1     | 0   | CS  |
| 2010-12-12 | La Liga     | H Real Sociedad        | 5-0   | W   | 90   | 1   | 0-1       | 97.0   | 1     | 0   | CS  |
| 2010-12-18 | La Liga     | A Espanyol             | 5-1   | W   | 90   | 2   | 2-0       | 87.5   | 1     | 0   |     |
| 2011-01-08 | La Liga     | A La Coruna            | 4-0   | W   | 90   | 3   | 4-1       | 92.2   | 1     | 0   | CS  |
| 2011-01-16 | La Liga     | H Malaga               | 4-1   | W   | 90   | 1   | 0-2       | 96.5   | 2     | 0   |     |
| 2011-01-22 | La Liga     | H Racing Santander     | 3-0   | W   | 90   | 1   | 0-1       | 95.2   | 0     | 0   | CS  |
| 2011-01-29 | La Liga     | A Hercules             | 3-0   | W   | 90   | 1   | 1-1       | 90.9   | 1     | 0   | CS  |
| 2011-02-05 | La Liga     | H Atlético Madrid      | 3-0   | W   | 90   | 5   | 0-3       | 90.7   | 1     | 0   | CS  |
| 2011-02-20 | La Liga     | H Athletic Club        | 2-1   | W   | 64   | 1   | 1-1       | 84.9   | 2     | 0   |     |
| 2011-02-26 | La Liga     | A Mallorca             | 3-0   | W   | 90   | 2   | 2-1       | 91.3   | 0     | 0   | CS  |
| 2011-03-02 | La Liga     | A Valencia             | 1-0   | W   | 90   | 0   | 1-0       | 74.0   | 0     | 0   | CS  |
| 2011-03-13 | La Liga     | A Sevilla              | 1-1   | D   | 90   | 1   | 1-0       | 94.3   | 1     | 0   |     |
| 2011-05-11 | La Liga     | A Levante              | 1-1   | D   | 61   | 1   | 1-2       | 93.8   | 0     | 0   |     |
| 2011-05-28 | Europe      | H Manchester United    | 3-1   | W   | 90   | 0   | 2-1       | 85.9   | 0     | 0   |     |
| 2011-08-29 | La Liga     | H Villarreal           | 5-0   | W   | 90   | 1   | 1-0       | 94.9   | 1     | 0   | CS  |
| 2011-09-17 | La Liga     | H Osasuna              | 8-0   | W   | 45   | 2   | 0-0       | 94.5   | 0     | 0   | CS  |
| 2011-09-21 | La Liga     | A Valencia             | 2-2   | D   | 45   | 1   | 1-0       | 86.7   | 1     | 0   |     |
| 2011-09-24 | La Liga     | H Atlético Madrid      | 5-0   | W   | 80   | 1   | 2-3       | 93.3   | 0     | 0   | CS  |
| 2011-10-02 | La Liga     | A Sporting Gijón       | 1-0   | W   | 55   | 1   | 0-0       | 94.2   | 1     | 0   | CS  |
| 2011-10-15 | La Liga     | H Racing Santander     | 3-0   | W   | 8    | 2   | 1-3       | 97.6   | 1     | 0   | CS  |
| 2011-10-22 | La Liga     | H Sevilla              | 0-0   | D   | 90   | 1   | 1-1       | 94.2   | 0     | 0   | CS  |
| 2011-10-25 | La Liga     | A Granada              | 1-0   | W   | 90   | 0   | 1-0       | 95.5   | 1     | 0   | CS  |
| 2011-10-29 | La Liga     | H Mallorca             | 5-0   | W   | 45   | 0   | 0-0       | 91.3   | 0     | 0   | CS  |
| 2011-11-06 | La Liga     | A Athletic Club        | 2-2   | D   | 81   | 0   | 0-1       | 73.5   | 1     | 0   |     |
| 2011-11-26 | La Liga     | A Getafe               | 0-1   | L   | 90   | 0   | 3-0       | 91.9   | 0     | 0   |     |
| 2011-11-29 | La Liga     | H Rayo Vallecano       | 4-0   | W   | 90   | 2   | 0-1       | 85.0   | 1     | 0   | CS  |
| 2011-12-03 | La Liga     | H Levante              | 5-0   | W   | 90   | 0   | 1-1       | 92.9   | 0     | 0   | CS  |
| 2011-12-10 | La Liga     | A Real Madrid          | 3-1   | W   | 90   | 1   | 1-2       | 84.6   | 0     | 0   |     |
| 2012-01-08 | La Liga     | A Espanyol             | 1-1   | D   | 90   | 2   | 0-0       | 89.8   | 0     | 0   |     |
| 2012-01-15 | La Liga     | H Real Betis           | 4-2   | W   | 90   | 1   | 0-1       | 93.2   | 1     | 0   |     |
| 2012-01-22 | La Liga     | A Malaga               | 4-1   | W   | 90   | 1   | 0-1       | 96.9   | 3     | 0   |     |
| 2012-01-28 | La Liga     | A Villarreal           | 0-0   | D   | 59   | 0   | 1-0       | 81.4   | 0     | 0   | CS  |
| 2012-02-04 | La Liga     | H Real Sociedad        | 2-1   | W   | 75   | 0   | 0-0       | 85.7   | 0     | 0   |     |
| 2012-02-11 | La Liga     | A Osasuna              | 2-3   | L   | 70   | 0   | 1-2       | 82.2   | 0     | 0   |     |
| 2012-02-19 | La Liga     | H Valencia             | 5-1   | W   | 90   | 2   | 2-0       | 76.9   | 1     | 0   |     |
| 2012-02-26 | La Liga     | A Atlético Madrid      | 2-1   | W   | 90   | 2   | 1-6       | 89.1   | 0     | 0   |     |
| 2013-04-27 | La Liga     | A Athletic Club        | 2-2   | D   | 45   | 0   | 0-0       | 77.4   | 0     | 0   |     |

| season | competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2007   | La Liga     | 21   | 20  | 1.6     | 2.0           | 58.2       | 82.7       | 70.3       | 2.14      | 8   | 27  |
| 2008   | La Liga     | 20   | 18  | 1.1     | 1.6           | 50.0       | 84.1       | 72.1       | 0.98      | 4   | 24  |
| 2009   | La Liga     | 14   | 14  | 1.4     | 2.1           | 67.4       | 81.0       | 70.8       | 1.36      | 8   | 7   |
| 2010   | La Liga     | 21   | 20  | 1.3     | 1.5           | 60.4       | 90.2       | 77.2       | 0.96      | 12  | 10  |
| 2011   | La Liga     | 22   | 18  | 1.1     | 0.9           | 43.6       | 89.9       | 82.9       | 0.66      | 11  | 16  |
| 2012   | La Liga     | 1    | 0   | 0.0     | 0.0           | 0.0        | 77.4       | 62.0       | 0.00      | 0   | 2   |

| competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Europe      | 1    | 1   | 0.0     | 2.0           | 66.7       | 85.9       | 0   | 1   |
| La Liga     | 98   | 90  | 1.3     | 1.6           | 55.9       | 86.0       | 43  | 85  |

### Eric Abidal: clubs

```rust

// ---- Eric Abidal: clubs ----
let pname = "Eric Abidal";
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

| date       | competition | opponent               | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | ---------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2007-08-26 | La Liga     | A Racing Santander     | 0-0   | D   | 69   | 0   | 2-1       | 79.1   | 2     | 0   | CS  |
| 2007-09-02 | La Liga     | H Athletic Club        | 3-1   | W   | 90   | 0   | 0-3       | 85.5   | 3     | 0   |     |
| 2007-09-22 | La Liga     | H Sevilla              | 2-1   | W   | 90   | 1   | 1-0       | 84.2   | 4     | 0   |     |
| 2007-09-29 | La Liga     | A Levante              | 4-1   | W   | 63   | 3   | 3-1       | 86.7   | 1     | 0   |     |
| 2007-10-07 | La Liga     | H Atlético Madrid      | 3-0   | W   | 90   | 1   | 2-2       | 85.5   | 2     | 0   | CS  |
| 2007-10-20 | La Liga     | A Villarreal           | 1-3   | L   | 45   | 3   | 0-0       | 79.4   | 1     | 0   |     |
| 2007-10-28 | La Liga     | H Almeria              | 2-0   | W   | 90   | 3   | 2-1       | 83.3   | 4     | 0   | CS  |
| 2007-11-04 | La Liga     | H Real Betis           | 3-0   | W   | 90   | 0   | 3-2       | 87.0   | 3     | 0   | CS  |
| 2007-11-10 | La Liga     | A Getafe               | 0-2   | L   | 90   | 0   | 3-1       | 83.9   | 0     | 0   |     |
| 2007-11-24 | La Liga     | H Recreativo Huelva    | 3-0   | W   | 90   | 2   | 2-0       | 91.5   | 0     | 0   | CS  |
| 2007-12-01 | La Liga     | A Espanyol             | 1-1   | D   | 90   | 3   | 0-1       | 83.3   | 1     | 0   |     |
| 2007-12-15 | La Liga     | A Valencia             | 3-0   | W   | 90   | 0   | 2-3       | 82.1   | 2     | 0   | CS  |
| 2008-02-03 | La Liga     | H Osasuna              | 1-0   | W   | 90   | 0   | 4-1       | 78.2   | 4     | 0   | CS  |
| 2008-02-09 | La Liga     | A Sevilla              | 1-1   | D   | 90   | 0   | 1-1       | 92.9   | 1     | 0   |     |
| 2008-02-16 | La Liga     | A Real Zaragoza        | 2-1   | W   | 90   | 3   | 5-2       | 85.1   | 0     | 0   |     |
| 2008-03-01 | La Liga     | A Atlético Madrid      | 2-4   | L   | 90   | 1   | 0-0       | 72.5   | 4     | 0   |     |
| 2008-04-12 | La Liga     | A Recreativo Huelva    | 2-2   | D   | 90   | 2   | 1-3       | 67.3   | 3     | 0   |     |
| 2008-05-04 | La Liga     | H Valencia             | 6-0   | W   | 90   | 3   | 2-1       | 85.9   | 2     | 0   | CS  |
| 2008-05-07 | La Liga     | A Real Madrid          | 1-4   | L   | 60   | 2   | 4-1       | 81.8   | 1     | 0   |     |
| 2008-05-11 | La Liga     | H Mallorca             | 2-3   | L   | 90   | 3   | 1-1       | 83.3   | 3     | 0   |     |
| 2008-05-17 | La Liga     | A Real Murcia CF       | 5-3   | W   | 90   | 2   | 1-3       | 82.4   | 1     | 0   |     |
| 2008-08-31 | La Liga     | A CD Numancia de Soria | 0-1   | L   | 90   | 0   | 2-0       | 91.4   | 0     | 0   |     |
| 2008-09-13 | La Liga     | H Racing Santander     | 1-1   | D   | 85   | 1   | 2-0       | 83.8   | 0     | 0   |     |
| 2008-09-21 | La Liga     | A Sporting Gijón       | 6-1   | W   | 90   | 2   | 2-1       | 84.3   | 0     | 0   |     |
| 2008-09-24 | La Liga     | H Real Betis           | 3-2   | W   | 90   | 0   | 1-2       | 88.9   | 2     | 0   |     |
| 2008-09-27 | La Liga     | A Espanyol             | 2-1   | W   | 55   | 2   | 1-1       | 79.4   | 1     | 0   |     |
| 2008-10-04 | La Liga     | H Atlético Madrid      | 6-1   | W   | 90   | 3   | 2-1       | 90.4   | 2     | 0   |     |
| 2008-10-25 | La Liga     | H Almeria              | 5-0   | W   | 90   | 3   | 1-1       | 93.8   | 1     | 0   | CS  |
| 2008-12-06 | La Liga     | H Valencia             | 4-0   | W   | 90   | 1   | 3-4       | 89.7   | 1     | 0   | CS  |
| 2008-12-13 | La Liga     | H Real Madrid          | 2-0   | W   | 90   | 1   | 2-4       | 82.7   | 1     | 0   | CS  |
| 2008-12-21 | La Liga     | A Villarreal           | 2-1   | W   | 90   | 2   | 1-2       | 73.7   | 0     | 0   |     |
| 2009-01-11 | La Liga     | A Osasuna              | 3-2   | W   | 90   | 0   | 1-0       | 80.9   | 2     | 0   |     |
| 2009-01-17 | La Liga     | H La Coruna            | 5-0   | W   | 90   | 2   | 1-5       | 79.7   | 0     | 0   | CS  |
| 2009-01-24 | La Liga     | H CD Numancia de Soria | 4-1   | W   | 90   | 1   | 2-0       | 88.0   | 0     | 0   |     |
| 2009-02-01 | La Liga     | A Racing Santander     | 2-1   | W   | 90   | 1   | 3-1       | 80.6   | 0     | 0   |     |
| 2009-02-08 | La Liga     | H Sporting Gijón       | 3-1   | W   | 68   | 0   | 2-1       | 85.4   | 2     | 0   |     |
| 2009-02-14 | La Liga     | A Real Betis           | 2-2   | D   | 90   | 0   | 2-3       | 75.4   | 1     | 0   |     |
| 2009-02-21 | La Liga     | H Espanyol             | 1-2   | L   | 23   | 0   | 0-0       | 90.9   | 0     | 0   |     |
| 2009-04-25 | La Liga     | A Valencia             | 2-2   | D   | 90   | 1   | 0-2       | 71.9   | 0     | 0   |     |
| 2009-05-02 | La Liga     | A Real Madrid          | 6-2   | W   | 90   | 0   | 2-0       | 85.5   | 2     | 0   |     |
| 2009-05-10 | La Liga     | H Villarreal           | 3-3   | D   | 79   | 0   | 0-2       | 80.3   | 3     | 0   |     |
| 2009-09-12 | La Liga     | A Getafe               | 2-0   | W   | 90   | 2   | 2-1       | 80.3   | 1     | 0   | CS  |
| 2009-09-22 | La Liga     | A Racing Santander     | 4-1   | W   | 90   | 1   | 2-0       | 83.6   | 3     | 0   |     |
| 2009-09-26 | La Liga     | A Malaga               | 2-0   | W   | 90   | 0   | 2-1       | 75.9   | 0     | 0   | CS  |
| 2009-10-17 | La Liga     | A Valencia             | 0-0   | D   | 90   | 1   | 0-2       | 73.8   | 0     | 0   | CS  |
| 2009-10-31 | La Liga     | A Osasuna              | 1-1   | D   | 90   | 0   | 6-3       | 77.4   | 2     | 0   |     |
| 2009-11-07 | La Liga     | H Mallorca             | 4-2   | W   | 90   | 1   | 1-0       | 69.5   | 0     | 0   |     |
| 2009-11-29 | La Liga     | H Real Madrid          | 1-0   | W   | 90   | 1   | 4-0       | 80.6   | 0     | 0   | CS  |
| 2009-12-05 | La Liga     | A La Coruna            | 3-1   | W   | 90   | 1   | 2-0       | 89.2   | 2     | 0   |     |
| 2010-01-16 | La Liga     | H Sevilla              | 4-0   | W   | 90   | 0   | 0-3       | 85.5   | 4     | 0   | CS  |
| 2010-01-23 | La Liga     | A Real Valladolid      | 3-0   | W   | 90   | 3   | 2-0       | 82.1   | 3     | 0   | CS  |
| 2010-01-30 | La Liga     | A Sporting Gijón       | 1-0   | W   | 90   | 3   | 3-1       | 85.9   | 1     | 0   | CS  |
| 2010-02-06 | La Liga     | H Getafe               | 2-1   | W   | 90   | 4   | 2-1       | 76.9   | 1     | 0   |     |
| 2010-04-03 | La Liga     | H Athletic Club        | 4-1   | W   | 90   | 2   | 3-0       | 80.8   | 1     | 0   |     |
| 2010-05-16 | La Liga     | H Real Valladolid      | 4-0   | W   | 90   | 0   | 0-2       | 89.2   | 1     | 0   | CS  |
| 2010-08-29 | La Liga     | A Racing Santander     | 3-0   | W   | 90   | 1   | 2-1       | 86.2   | 1     | 0   | CS  |
| 2010-09-11 | La Liga     | H Hercules             | 0-2   | L   | 90   | 3   | 0-0       | 91.6   | 1     | 0   |     |
| 2010-10-03 | La Liga     | H Mallorca             | 1-1   | D   | 89   | 0   | 1-1       | 84.1   | 1     | 0   |     |
| 2010-10-23 | La Liga     | A Real Zaragoza        | 2-0   | W   | 64   | 1   | 2-1       | 91.2   | 1     | 0   | CS  |
| 2010-10-30 | La Liga     | H Sevilla              | 5-0   | W   | 66   | 1   | 3-0       | 87.9   | 2     | 0   | CS  |
| 2010-11-13 | La Liga     | H Villarreal           | 3-1   | W   | 90   | 1   | 2-1       | 89.7   | 2     | 0   |     |
| 2010-11-29 | La Liga     | H Real Madrid          | 5-0   | W   | 90   | 0   | 0-1       | 92.1   | 0     | 0   | CS  |
| 2010-12-04 | La Liga     | A Osasuna              | 3-0   | W   | 90   | 0   | 4-0       | 87.7   | 1     | 0   | CS  |
| 2010-12-12 | La Liga     | H Real Sociedad        | 5-0   | W   | 90   | 1   | 0-1       | 97.0   | 1     | 0   | CS  |
| 2010-12-18 | La Liga     | A Espanyol             | 5-1   | W   | 90   | 2   | 2-0       | 87.5   | 1     | 0   |     |
| 2011-01-08 | La Liga     | A La Coruna            | 4-0   | W   | 90   | 3   | 4-1       | 92.2   | 1     | 0   | CS  |
| 2011-01-16 | La Liga     | H Malaga               | 4-1   | W   | 90   | 1   | 0-2       | 96.5   | 2     | 0   |     |
| 2011-01-22 | La Liga     | H Racing Santander     | 3-0   | W   | 90   | 1   | 0-1       | 95.2   | 0     | 0   | CS  |
| 2011-01-29 | La Liga     | A Hercules             | 3-0   | W   | 90   | 1   | 1-1       | 90.9   | 1     | 0   | CS  |
| 2011-02-05 | La Liga     | H Atlético Madrid      | 3-0   | W   | 90   | 5   | 0-3       | 90.7   | 1     | 0   | CS  |
| 2011-02-20 | La Liga     | H Athletic Club        | 2-1   | W   | 64   | 1   | 1-1       | 84.9   | 2     | 0   |     |
| 2011-02-26 | La Liga     | A Mallorca             | 3-0   | W   | 90   | 2   | 2-1       | 91.3   | 0     | 0   | CS  |
| 2011-03-02 | La Liga     | A Valencia             | 1-0   | W   | 90   | 0   | 1-0       | 74.0   | 0     | 0   | CS  |
| 2011-03-13 | La Liga     | A Sevilla              | 1-1   | D   | 90   | 1   | 1-0       | 94.3   | 1     | 0   |     |
| 2011-05-11 | La Liga     | A Levante              | 1-1   | D   | 61   | 1   | 1-2       | 93.8   | 0     | 0   |     |
| 2011-05-28 | Europe      | H Manchester United    | 3-1   | W   | 90   | 0   | 2-1       | 85.9   | 0     | 0   |     |
| 2011-08-29 | La Liga     | H Villarreal           | 5-0   | W   | 90   | 1   | 1-0       | 94.9   | 1     | 0   | CS  |
| 2011-09-17 | La Liga     | H Osasuna              | 8-0   | W   | 45   | 2   | 0-0       | 94.5   | 0     | 0   | CS  |
| 2011-09-21 | La Liga     | A Valencia             | 2-2   | D   | 45   | 1   | 1-0       | 86.7   | 1     | 0   |     |
| 2011-09-24 | La Liga     | H Atlético Madrid      | 5-0   | W   | 80   | 1   | 2-3       | 93.3   | 0     | 0   | CS  |
| 2011-10-02 | La Liga     | A Sporting Gijón       | 1-0   | W   | 55   | 1   | 0-0       | 94.2   | 1     | 0   | CS  |
| 2011-10-15 | La Liga     | H Racing Santander     | 3-0   | W   | 8    | 2   | 1-3       | 97.6   | 1     | 0   | CS  |
| 2011-10-22 | La Liga     | H Sevilla              | 0-0   | D   | 90   | 1   | 1-1       | 94.2   | 0     | 0   | CS  |
| 2011-10-25 | La Liga     | A Granada              | 1-0   | W   | 90   | 0   | 1-0       | 95.5   | 1     | 0   | CS  |
| 2011-10-29 | La Liga     | H Mallorca             | 5-0   | W   | 45   | 0   | 0-0       | 91.3   | 0     | 0   | CS  |
| 2011-11-06 | La Liga     | A Athletic Club        | 2-2   | D   | 81   | 0   | 0-1       | 73.5   | 1     | 0   |     |
| 2011-11-26 | La Liga     | A Getafe               | 0-1   | L   | 90   | 0   | 3-0       | 91.9   | 0     | 0   |     |
| 2011-11-29 | La Liga     | H Rayo Vallecano       | 4-0   | W   | 90   | 2   | 0-1       | 85.0   | 1     | 0   | CS  |
| 2011-12-03 | La Liga     | H Levante              | 5-0   | W   | 90   | 0   | 1-1       | 92.9   | 0     | 0   | CS  |
| 2011-12-10 | La Liga     | A Real Madrid          | 3-1   | W   | 90   | 1   | 1-2       | 84.6   | 0     | 0   |     |
| 2012-01-08 | La Liga     | A Espanyol             | 1-1   | D   | 90   | 2   | 0-0       | 89.8   | 0     | 0   |     |
| 2012-01-15 | La Liga     | H Real Betis           | 4-2   | W   | 90   | 1   | 0-1       | 93.2   | 1     | 0   |     |
| 2012-01-22 | La Liga     | A Malaga               | 4-1   | W   | 90   | 1   | 0-1       | 96.9   | 3     | 0   |     |
| 2012-01-28 | La Liga     | A Villarreal           | 0-0   | D   | 59   | 0   | 1-0       | 81.4   | 0     | 0   | CS  |
| 2012-02-04 | La Liga     | H Real Sociedad        | 2-1   | W   | 75   | 0   | 0-0       | 85.7   | 0     | 0   |     |
| 2012-02-11 | La Liga     | A Osasuna              | 2-3   | L   | 70   | 0   | 1-2       | 82.2   | 0     | 0   |     |
| 2012-02-19 | La Liga     | H Valencia             | 5-1   | W   | 90   | 2   | 2-0       | 76.9   | 1     | 0   |     |
| 2012-02-26 | La Liga     | A Atlético Madrid      | 2-1   | W   | 90   | 2   | 1-6       | 89.1   | 0     | 0   |     |
| 2013-04-27 | La Liga     | A Athletic Club        | 2-2   | D   | 45   | 0   | 0-0       | 77.4   | 0     | 0   |     |

| season | competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2007   | La Liga     | 21   | 20  | 1.6     | 2.0           | 58.2       | 82.7       | 70.3       | 2.14      | 8   | 27  |
| 2008   | La Liga     | 20   | 18  | 1.1     | 1.6           | 50.0       | 84.1       | 72.1       | 0.98      | 4   | 24  |
| 2009   | La Liga     | 14   | 14  | 1.4     | 2.1           | 67.4       | 81.0       | 70.8       | 1.36      | 8   | 7   |
| 2010   | La Liga     | 21   | 20  | 1.3     | 1.5           | 60.4       | 90.2       | 77.2       | 0.96      | 12  | 10  |
| 2011   | La Liga     | 22   | 18  | 1.1     | 0.9           | 43.6       | 89.9       | 82.9       | 0.66      | 11  | 16  |
| 2012   | La Liga     | 1    | 0   | 0.0     | 0.0           | 0.0        | 77.4       | 62.0       | 0.00      | 0   | 2   |

| competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Europe      | 1    | 1   | 0.0     | 2.0           | 66.7       | 85.9       | 0   | 1   |
| La Liga     | 98   | 90  | 1.3     | 1.6           | 55.9       | 86.0       | 43  | 85  |

| club      | apps | 90s | INT /90 | duels won /90 | pass acc % | CS  |
| --------- | ---- | --- | ------- | ------------- | ---------- | --- |
| Barcelona | 99   | 91  | 1.3     | 1.6           | 86.0       | 43  |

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

| date       | competition | opponent               | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | ---------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2007-08-26 | La Liga     | A Racing Santander     | 0-0   | D   | 69   | 0   | 2-1       | 79.1   | 2     | 0   | CS  |
| 2007-09-02 | La Liga     | H Athletic Club        | 3-1   | W   | 90   | 0   | 0-3       | 85.5   | 3     | 0   |     |
| 2007-09-22 | La Liga     | H Sevilla              | 2-1   | W   | 90   | 1   | 1-0       | 84.2   | 4     | 0   |     |
| 2007-09-29 | La Liga     | A Levante              | 4-1   | W   | 63   | 3   | 3-1       | 86.7   | 1     | 0   |     |
| 2007-10-07 | La Liga     | H Atlético Madrid      | 3-0   | W   | 90   | 1   | 2-2       | 85.5   | 2     | 0   | CS  |
| 2007-10-20 | La Liga     | A Villarreal           | 1-3   | L   | 45   | 3   | 0-0       | 79.4   | 1     | 0   |     |
| 2007-10-28 | La Liga     | H Almeria              | 2-0   | W   | 90   | 3   | 2-1       | 83.3   | 4     | 0   | CS  |
| 2007-11-04 | La Liga     | H Real Betis           | 3-0   | W   | 90   | 0   | 3-2       | 87.0   | 3     | 0   | CS  |
| 2007-11-10 | La Liga     | A Getafe               | 0-2   | L   | 90   | 0   | 3-1       | 83.9   | 0     | 0   |     |
| 2007-11-24 | La Liga     | H Recreativo Huelva    | 3-0   | W   | 90   | 2   | 2-0       | 91.5   | 0     | 0   | CS  |
| 2007-12-01 | La Liga     | A Espanyol             | 1-1   | D   | 90   | 3   | 0-1       | 83.3   | 1     | 0   |     |
| 2007-12-15 | La Liga     | A Valencia             | 3-0   | W   | 90   | 0   | 2-3       | 82.1   | 2     | 0   | CS  |
| 2008-02-03 | La Liga     | H Osasuna              | 1-0   | W   | 90   | 0   | 4-1       | 78.2   | 4     | 0   | CS  |
| 2008-02-09 | La Liga     | A Sevilla              | 1-1   | D   | 90   | 0   | 1-1       | 92.9   | 1     | 0   |     |
| 2008-02-16 | La Liga     | A Real Zaragoza        | 2-1   | W   | 90   | 3   | 5-2       | 85.1   | 0     | 0   |     |
| 2008-03-01 | La Liga     | A Atlético Madrid      | 2-4   | L   | 90   | 1   | 0-0       | 72.5   | 4     | 0   |     |
| 2008-04-12 | La Liga     | A Recreativo Huelva    | 2-2   | D   | 90   | 2   | 1-3       | 67.3   | 3     | 0   |     |
| 2008-05-04 | La Liga     | H Valencia             | 6-0   | W   | 90   | 3   | 2-1       | 85.9   | 2     | 0   | CS  |
| 2008-05-07 | La Liga     | A Real Madrid          | 1-4   | L   | 60   | 2   | 4-1       | 81.8   | 1     | 0   |     |
| 2008-05-11 | La Liga     | H Mallorca             | 2-3   | L   | 90   | 3   | 1-1       | 83.3   | 3     | 0   |     |
| 2008-05-17 | La Liga     | A Real Murcia CF       | 5-3   | W   | 90   | 2   | 1-3       | 82.4   | 1     | 0   |     |
| 2008-08-31 | La Liga     | A CD Numancia de Soria | 0-1   | L   | 90   | 0   | 2-0       | 91.4   | 0     | 0   |     |
| 2008-09-13 | La Liga     | H Racing Santander     | 1-1   | D   | 85   | 1   | 2-0       | 83.8   | 0     | 0   |     |
| 2008-09-21 | La Liga     | A Sporting Gijón       | 6-1   | W   | 90   | 2   | 2-1       | 84.3   | 0     | 0   |     |
| 2008-09-24 | La Liga     | H Real Betis           | 3-2   | W   | 90   | 0   | 1-2       | 88.9   | 2     | 0   |     |
| 2008-09-27 | La Liga     | A Espanyol             | 2-1   | W   | 55   | 2   | 1-1       | 79.4   | 1     | 0   |     |
| 2008-10-04 | La Liga     | H Atlético Madrid      | 6-1   | W   | 90   | 3   | 2-1       | 90.4   | 2     | 0   |     |
| 2008-10-25 | La Liga     | H Almeria              | 5-0   | W   | 90   | 3   | 1-1       | 93.8   | 1     | 0   | CS  |
| 2008-12-06 | La Liga     | H Valencia             | 4-0   | W   | 90   | 1   | 3-4       | 89.7   | 1     | 0   | CS  |
| 2008-12-13 | La Liga     | H Real Madrid          | 2-0   | W   | 90   | 1   | 2-4       | 82.7   | 1     | 0   | CS  |
| 2008-12-21 | La Liga     | A Villarreal           | 2-1   | W   | 90   | 2   | 1-2       | 73.7   | 0     | 0   |     |
| 2009-01-11 | La Liga     | A Osasuna              | 3-2   | W   | 90   | 0   | 1-0       | 80.9   | 2     | 0   |     |
| 2009-01-17 | La Liga     | H La Coruna            | 5-0   | W   | 90   | 2   | 1-5       | 79.7   | 0     | 0   | CS  |
| 2009-01-24 | La Liga     | H CD Numancia de Soria | 4-1   | W   | 90   | 1   | 2-0       | 88.0   | 0     | 0   |     |
| 2009-02-01 | La Liga     | A Racing Santander     | 2-1   | W   | 90   | 1   | 3-1       | 80.6   | 0     | 0   |     |
| 2009-02-08 | La Liga     | H Sporting Gijón       | 3-1   | W   | 68   | 0   | 2-1       | 85.4   | 2     | 0   |     |
| 2009-02-14 | La Liga     | A Real Betis           | 2-2   | D   | 90   | 0   | 2-3       | 75.4   | 1     | 0   |     |
| 2009-02-21 | La Liga     | H Espanyol             | 1-2   | L   | 23   | 0   | 0-0       | 90.9   | 0     | 0   |     |
| 2009-04-25 | La Liga     | A Valencia             | 2-2   | D   | 90   | 1   | 0-2       | 71.9   | 0     | 0   |     |
| 2009-05-02 | La Liga     | A Real Madrid          | 6-2   | W   | 90   | 0   | 2-0       | 85.5   | 2     | 0   |     |
| 2009-05-10 | La Liga     | H Villarreal           | 3-3   | D   | 79   | 0   | 0-2       | 80.3   | 3     | 0   |     |
| 2009-09-12 | La Liga     | A Getafe               | 2-0   | W   | 90   | 2   | 2-1       | 80.3   | 1     | 0   | CS  |
| 2009-09-22 | La Liga     | A Racing Santander     | 4-1   | W   | 90   | 1   | 2-0       | 83.6   | 3     | 0   |     |
| 2009-09-26 | La Liga     | A Malaga               | 2-0   | W   | 90   | 0   | 2-1       | 75.9   | 0     | 0   | CS  |
| 2009-10-17 | La Liga     | A Valencia             | 0-0   | D   | 90   | 1   | 0-2       | 73.8   | 0     | 0   | CS  |
| 2009-10-31 | La Liga     | A Osasuna              | 1-1   | D   | 90   | 0   | 6-3       | 77.4   | 2     | 0   |     |
| 2009-11-07 | La Liga     | H Mallorca             | 4-2   | W   | 90   | 1   | 1-0       | 69.5   | 0     | 0   |     |
| 2009-11-29 | La Liga     | H Real Madrid          | 1-0   | W   | 90   | 1   | 4-0       | 80.6   | 0     | 0   | CS  |
| 2009-12-05 | La Liga     | A La Coruna            | 3-1   | W   | 90   | 1   | 2-0       | 89.2   | 2     | 0   |     |
| 2010-01-16 | La Liga     | H Sevilla              | 4-0   | W   | 90   | 0   | 0-3       | 85.5   | 4     | 0   | CS  |
| 2010-01-23 | La Liga     | A Real Valladolid      | 3-0   | W   | 90   | 3   | 2-0       | 82.1   | 3     | 0   | CS  |
| 2010-01-30 | La Liga     | A Sporting Gijón       | 1-0   | W   | 90   | 3   | 3-1       | 85.9   | 1     | 0   | CS  |
| 2010-02-06 | La Liga     | H Getafe               | 2-1   | W   | 90   | 4   | 2-1       | 76.9   | 1     | 0   |     |
| 2010-04-03 | La Liga     | H Athletic Club        | 4-1   | W   | 90   | 2   | 3-0       | 80.8   | 1     | 0   |     |
| 2010-05-16 | La Liga     | H Real Valladolid      | 4-0   | W   | 90   | 0   | 0-2       | 89.2   | 1     | 0   | CS  |
| 2010-08-29 | La Liga     | A Racing Santander     | 3-0   | W   | 90   | 1   | 2-1       | 86.2   | 1     | 0   | CS  |
| 2010-09-11 | La Liga     | H Hercules             | 0-2   | L   | 90   | 3   | 0-0       | 91.6   | 1     | 0   |     |
| 2010-10-03 | La Liga     | H Mallorca             | 1-1   | D   | 89   | 0   | 1-1       | 84.1   | 1     | 0   |     |
| 2010-10-23 | La Liga     | A Real Zaragoza        | 2-0   | W   | 64   | 1   | 2-1       | 91.2   | 1     | 0   | CS  |
| 2010-10-30 | La Liga     | H Sevilla              | 5-0   | W   | 66   | 1   | 3-0       | 87.9   | 2     | 0   | CS  |
| 2010-11-13 | La Liga     | H Villarreal           | 3-1   | W   | 90   | 1   | 2-1       | 89.7   | 2     | 0   |     |
| 2010-11-29 | La Liga     | H Real Madrid          | 5-0   | W   | 90   | 0   | 0-1       | 92.1   | 0     | 0   | CS  |
| 2010-12-04 | La Liga     | A Osasuna              | 3-0   | W   | 90   | 0   | 4-0       | 87.7   | 1     | 0   | CS  |
| 2010-12-12 | La Liga     | H Real Sociedad        | 5-0   | W   | 90   | 1   | 0-1       | 97.0   | 1     | 0   | CS  |
| 2010-12-18 | La Liga     | A Espanyol             | 5-1   | W   | 90   | 2   | 2-0       | 87.5   | 1     | 0   |     |
| 2011-01-08 | La Liga     | A La Coruna            | 4-0   | W   | 90   | 3   | 4-1       | 92.2   | 1     | 0   | CS  |
| 2011-01-16 | La Liga     | H Malaga               | 4-1   | W   | 90   | 1   | 0-2       | 96.5   | 2     | 0   |     |
| 2011-01-22 | La Liga     | H Racing Santander     | 3-0   | W   | 90   | 1   | 0-1       | 95.2   | 0     | 0   | CS  |
| 2011-01-29 | La Liga     | A Hercules             | 3-0   | W   | 90   | 1   | 1-1       | 90.9   | 1     | 0   | CS  |
| 2011-02-05 | La Liga     | H Atlético Madrid      | 3-0   | W   | 90   | 5   | 0-3       | 90.7   | 1     | 0   | CS  |
| 2011-02-20 | La Liga     | H Athletic Club        | 2-1   | W   | 64   | 1   | 1-1       | 84.9   | 2     | 0   |     |
| 2011-02-26 | La Liga     | A Mallorca             | 3-0   | W   | 90   | 2   | 2-1       | 91.3   | 0     | 0   | CS  |
| 2011-03-02 | La Liga     | A Valencia             | 1-0   | W   | 90   | 0   | 1-0       | 74.0   | 0     | 0   | CS  |
| 2011-03-13 | La Liga     | A Sevilla              | 1-1   | D   | 90   | 1   | 1-0       | 94.3   | 1     | 0   |     |
| 2011-05-11 | La Liga     | A Levante              | 1-1   | D   | 61   | 1   | 1-2       | 93.8   | 0     | 0   |     |
| 2011-05-28 | Europe      | H Manchester United    | 3-1   | W   | 90   | 0   | 2-1       | 85.9   | 0     | 0   |     |
| 2011-08-29 | La Liga     | H Villarreal           | 5-0   | W   | 90   | 1   | 1-0       | 94.9   | 1     | 0   | CS  |
| 2011-09-17 | La Liga     | H Osasuna              | 8-0   | W   | 45   | 2   | 0-0       | 94.5   | 0     | 0   | CS  |
| 2011-09-21 | La Liga     | A Valencia             | 2-2   | D   | 45   | 1   | 1-0       | 86.7   | 1     | 0   |     |
| 2011-09-24 | La Liga     | H Atlético Madrid      | 5-0   | W   | 80   | 1   | 2-3       | 93.3   | 0     | 0   | CS  |
| 2011-10-02 | La Liga     | A Sporting Gijón       | 1-0   | W   | 55   | 1   | 0-0       | 94.2   | 1     | 0   | CS  |
| 2011-10-15 | La Liga     | H Racing Santander     | 3-0   | W   | 8    | 2   | 1-3       | 97.6   | 1     | 0   | CS  |
| 2011-10-22 | La Liga     | H Sevilla              | 0-0   | D   | 90   | 1   | 1-1       | 94.2   | 0     | 0   | CS  |
| 2011-10-25 | La Liga     | A Granada              | 1-0   | W   | 90   | 0   | 1-0       | 95.5   | 1     | 0   | CS  |
| 2011-10-29 | La Liga     | H Mallorca             | 5-0   | W   | 45   | 0   | 0-0       | 91.3   | 0     | 0   | CS  |
| 2011-11-06 | La Liga     | A Athletic Club        | 2-2   | D   | 81   | 0   | 0-1       | 73.5   | 1     | 0   |     |
| 2011-11-26 | La Liga     | A Getafe               | 0-1   | L   | 90   | 0   | 3-0       | 91.9   | 0     | 0   |     |
| 2011-11-29 | La Liga     | H Rayo Vallecano       | 4-0   | W   | 90   | 2   | 0-1       | 85.0   | 1     | 0   | CS  |
| 2011-12-03 | La Liga     | H Levante              | 5-0   | W   | 90   | 0   | 1-1       | 92.9   | 0     | 0   | CS  |
| 2011-12-10 | La Liga     | A Real Madrid          | 3-1   | W   | 90   | 1   | 1-2       | 84.6   | 0     | 0   |     |
| 2012-01-08 | La Liga     | A Espanyol             | 1-1   | D   | 90   | 2   | 0-0       | 89.8   | 0     | 0   |     |
| 2012-01-15 | La Liga     | H Real Betis           | 4-2   | W   | 90   | 1   | 0-1       | 93.2   | 1     | 0   |     |
| 2012-01-22 | La Liga     | A Malaga               | 4-1   | W   | 90   | 1   | 0-1       | 96.9   | 3     | 0   |     |
| 2012-01-28 | La Liga     | A Villarreal           | 0-0   | D   | 59   | 0   | 1-0       | 81.4   | 0     | 0   | CS  |
| 2012-02-04 | La Liga     | H Real Sociedad        | 2-1   | W   | 75   | 0   | 0-0       | 85.7   | 0     | 0   |     |
| 2012-02-11 | La Liga     | A Osasuna              | 2-3   | L   | 70   | 0   | 1-2       | 82.2   | 0     | 0   |     |
| 2012-02-19 | La Liga     | H Valencia             | 5-1   | W   | 90   | 2   | 2-0       | 76.9   | 1     | 0   |     |
| 2012-02-26 | La Liga     | A Atlético Madrid      | 2-1   | W   | 90   | 2   | 1-6       | 89.1   | 0     | 0   |     |
| 2013-04-27 | La Liga     | A Athletic Club        | 2-2   | D   | 45   | 0   | 0-0       | 77.4   | 0     | 0   |     |

| season | competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2007   | La Liga     | 21   | 20  | 1.6     | 2.0           | 58.2       | 82.7       | 70.3       | 2.14      | 8   | 27  |
| 2008   | La Liga     | 20   | 18  | 1.1     | 1.6           | 50.0       | 84.1       | 72.1       | 0.98      | 4   | 24  |
| 2009   | La Liga     | 14   | 14  | 1.4     | 2.1           | 67.4       | 81.0       | 70.8       | 1.36      | 8   | 7   |
| 2010   | La Liga     | 21   | 20  | 1.3     | 1.5           | 60.4       | 90.2       | 77.2       | 0.96      | 12  | 10  |
| 2011   | La Liga     | 22   | 18  | 1.1     | 0.9           | 43.6       | 89.9       | 82.9       | 0.66      | 11  | 16  |
| 2012   | La Liga     | 1    | 0   | 0.0     | 0.0           | 0.0        | 77.4       | 62.0       | 0.00      | 0   | 2   |

| competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Europe      | 1    | 1   | 0.0     | 2.0           | 66.7       | 85.9       | 0   | 1   |
| La Liga     | 98   | 90  | 1.3     | 1.6           | 55.9       | 86.0       | 43  | 85  |

| club      | apps | 90s | INT /90 | duels won /90 | pass acc % | CS  |
| --------- | ---- | --- | ------- | ------------- | ---------- | --- |
| Barcelona | 99   | 91  | 1.3     | 1.6           | 86.0       | 43  |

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

| date       | competition | opponent               | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | ---------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2007-08-26 | La Liga     | A Racing Santander     | 0-0   | D   | 69   | 0   | 2-1       | 79.1   | 2     | 0   | CS  |
| 2007-09-02 | La Liga     | H Athletic Club        | 3-1   | W   | 90   | 0   | 0-3       | 85.5   | 3     | 0   |     |
| 2007-09-22 | La Liga     | H Sevilla              | 2-1   | W   | 90   | 1   | 1-0       | 84.2   | 4     | 0   |     |
| 2007-09-29 | La Liga     | A Levante              | 4-1   | W   | 63   | 3   | 3-1       | 86.7   | 1     | 0   |     |
| 2007-10-07 | La Liga     | H Atlético Madrid      | 3-0   | W   | 90   | 1   | 2-2       | 85.5   | 2     | 0   | CS  |
| 2007-10-20 | La Liga     | A Villarreal           | 1-3   | L   | 45   | 3   | 0-0       | 79.4   | 1     | 0   |     |
| 2007-10-28 | La Liga     | H Almeria              | 2-0   | W   | 90   | 3   | 2-1       | 83.3   | 4     | 0   | CS  |
| 2007-11-04 | La Liga     | H Real Betis           | 3-0   | W   | 90   | 0   | 3-2       | 87.0   | 3     | 0   | CS  |
| 2007-11-10 | La Liga     | A Getafe               | 0-2   | L   | 90   | 0   | 3-1       | 83.9   | 0     | 0   |     |
| 2007-11-24 | La Liga     | H Recreativo Huelva    | 3-0   | W   | 90   | 2   | 2-0       | 91.5   | 0     | 0   | CS  |
| 2007-12-01 | La Liga     | A Espanyol             | 1-1   | D   | 90   | 3   | 0-1       | 83.3   | 1     | 0   |     |
| 2007-12-15 | La Liga     | A Valencia             | 3-0   | W   | 90   | 0   | 2-3       | 82.1   | 2     | 0   | CS  |
| 2008-02-03 | La Liga     | H Osasuna              | 1-0   | W   | 90   | 0   | 4-1       | 78.2   | 4     | 0   | CS  |
| 2008-02-09 | La Liga     | A Sevilla              | 1-1   | D   | 90   | 0   | 1-1       | 92.9   | 1     | 0   |     |
| 2008-02-16 | La Liga     | A Real Zaragoza        | 2-1   | W   | 90   | 3   | 5-2       | 85.1   | 0     | 0   |     |
| 2008-03-01 | La Liga     | A Atlético Madrid      | 2-4   | L   | 90   | 1   | 0-0       | 72.5   | 4     | 0   |     |
| 2008-04-12 | La Liga     | A Recreativo Huelva    | 2-2   | D   | 90   | 2   | 1-3       | 67.3   | 3     | 0   |     |
| 2008-05-04 | La Liga     | H Valencia             | 6-0   | W   | 90   | 3   | 2-1       | 85.9   | 2     | 0   | CS  |
| 2008-05-07 | La Liga     | A Real Madrid          | 1-4   | L   | 60   | 2   | 4-1       | 81.8   | 1     | 0   |     |
| 2008-05-11 | La Liga     | H Mallorca             | 2-3   | L   | 90   | 3   | 1-1       | 83.3   | 3     | 0   |     |
| 2008-05-17 | La Liga     | A Real Murcia CF       | 5-3   | W   | 90   | 2   | 1-3       | 82.4   | 1     | 0   |     |
| 2008-08-31 | La Liga     | A CD Numancia de Soria | 0-1   | L   | 90   | 0   | 2-0       | 91.4   | 0     | 0   |     |
| 2008-09-13 | La Liga     | H Racing Santander     | 1-1   | D   | 85   | 1   | 2-0       | 83.8   | 0     | 0   |     |
| 2008-09-21 | La Liga     | A Sporting Gijón       | 6-1   | W   | 90   | 2   | 2-1       | 84.3   | 0     | 0   |     |
| 2008-09-24 | La Liga     | H Real Betis           | 3-2   | W   | 90   | 0   | 1-2       | 88.9   | 2     | 0   |     |
| 2008-09-27 | La Liga     | A Espanyol             | 2-1   | W   | 55   | 2   | 1-1       | 79.4   | 1     | 0   |     |
| 2008-10-04 | La Liga     | H Atlético Madrid      | 6-1   | W   | 90   | 3   | 2-1       | 90.4   | 2     | 0   |     |
| 2008-10-25 | La Liga     | H Almeria              | 5-0   | W   | 90   | 3   | 1-1       | 93.8   | 1     | 0   | CS  |
| 2008-12-06 | La Liga     | H Valencia             | 4-0   | W   | 90   | 1   | 3-4       | 89.7   | 1     | 0   | CS  |
| 2008-12-13 | La Liga     | H Real Madrid          | 2-0   | W   | 90   | 1   | 2-4       | 82.7   | 1     | 0   | CS  |
| 2008-12-21 | La Liga     | A Villarreal           | 2-1   | W   | 90   | 2   | 1-2       | 73.7   | 0     | 0   |     |
| 2009-01-11 | La Liga     | A Osasuna              | 3-2   | W   | 90   | 0   | 1-0       | 80.9   | 2     | 0   |     |
| 2009-01-17 | La Liga     | H La Coruna            | 5-0   | W   | 90   | 2   | 1-5       | 79.7   | 0     | 0   | CS  |
| 2009-01-24 | La Liga     | H CD Numancia de Soria | 4-1   | W   | 90   | 1   | 2-0       | 88.0   | 0     | 0   |     |
| 2009-02-01 | La Liga     | A Racing Santander     | 2-1   | W   | 90   | 1   | 3-1       | 80.6   | 0     | 0   |     |
| 2009-02-08 | La Liga     | H Sporting Gijón       | 3-1   | W   | 68   | 0   | 2-1       | 85.4   | 2     | 0   |     |
| 2009-02-14 | La Liga     | A Real Betis           | 2-2   | D   | 90   | 0   | 2-3       | 75.4   | 1     | 0   |     |
| 2009-02-21 | La Liga     | H Espanyol             | 1-2   | L   | 23   | 0   | 0-0       | 90.9   | 0     | 0   |     |
| 2009-04-25 | La Liga     | A Valencia             | 2-2   | D   | 90   | 1   | 0-2       | 71.9   | 0     | 0   |     |
| 2009-05-02 | La Liga     | A Real Madrid          | 6-2   | W   | 90   | 0   | 2-0       | 85.5   | 2     | 0   |     |
| 2009-05-10 | La Liga     | H Villarreal           | 3-3   | D   | 79   | 0   | 0-2       | 80.3   | 3     | 0   |     |
| 2009-09-12 | La Liga     | A Getafe               | 2-0   | W   | 90   | 2   | 2-1       | 80.3   | 1     | 0   | CS  |
| 2009-09-22 | La Liga     | A Racing Santander     | 4-1   | W   | 90   | 1   | 2-0       | 83.6   | 3     | 0   |     |
| 2009-09-26 | La Liga     | A Malaga               | 2-0   | W   | 90   | 0   | 2-1       | 75.9   | 0     | 0   | CS  |
| 2009-10-17 | La Liga     | A Valencia             | 0-0   | D   | 90   | 1   | 0-2       | 73.8   | 0     | 0   | CS  |
| 2009-10-31 | La Liga     | A Osasuna              | 1-1   | D   | 90   | 0   | 6-3       | 77.4   | 2     | 0   |     |
| 2009-11-07 | La Liga     | H Mallorca             | 4-2   | W   | 90   | 1   | 1-0       | 69.5   | 0     | 0   |     |
| 2009-11-29 | La Liga     | H Real Madrid          | 1-0   | W   | 90   | 1   | 4-0       | 80.6   | 0     | 0   | CS  |
| 2009-12-05 | La Liga     | A La Coruna            | 3-1   | W   | 90   | 1   | 2-0       | 89.2   | 2     | 0   |     |
| 2010-01-16 | La Liga     | H Sevilla              | 4-0   | W   | 90   | 0   | 0-3       | 85.5   | 4     | 0   | CS  |
| 2010-01-23 | La Liga     | A Real Valladolid      | 3-0   | W   | 90   | 3   | 2-0       | 82.1   | 3     | 0   | CS  |
| 2010-01-30 | La Liga     | A Sporting Gijón       | 1-0   | W   | 90   | 3   | 3-1       | 85.9   | 1     | 0   | CS  |
| 2010-02-06 | La Liga     | H Getafe               | 2-1   | W   | 90   | 4   | 2-1       | 76.9   | 1     | 0   |     |
| 2010-04-03 | La Liga     | H Athletic Club        | 4-1   | W   | 90   | 2   | 3-0       | 80.8   | 1     | 0   |     |
| 2010-05-16 | La Liga     | H Real Valladolid      | 4-0   | W   | 90   | 0   | 0-2       | 89.2   | 1     | 0   | CS  |
| 2010-08-29 | La Liga     | A Racing Santander     | 3-0   | W   | 90   | 1   | 2-1       | 86.2   | 1     | 0   | CS  |
| 2010-09-11 | La Liga     | H Hercules             | 0-2   | L   | 90   | 3   | 0-0       | 91.6   | 1     | 0   |     |
| 2010-10-03 | La Liga     | H Mallorca             | 1-1   | D   | 89   | 0   | 1-1       | 84.1   | 1     | 0   |     |
| 2010-10-23 | La Liga     | A Real Zaragoza        | 2-0   | W   | 64   | 1   | 2-1       | 91.2   | 1     | 0   | CS  |
| 2010-10-30 | La Liga     | H Sevilla              | 5-0   | W   | 66   | 1   | 3-0       | 87.9   | 2     | 0   | CS  |
| 2010-11-13 | La Liga     | H Villarreal           | 3-1   | W   | 90   | 1   | 2-1       | 89.7   | 2     | 0   |     |
| 2010-11-29 | La Liga     | H Real Madrid          | 5-0   | W   | 90   | 0   | 0-1       | 92.1   | 0     | 0   | CS  |
| 2010-12-04 | La Liga     | A Osasuna              | 3-0   | W   | 90   | 0   | 4-0       | 87.7   | 1     | 0   | CS  |
| 2010-12-12 | La Liga     | H Real Sociedad        | 5-0   | W   | 90   | 1   | 0-1       | 97.0   | 1     | 0   | CS  |
| 2010-12-18 | La Liga     | A Espanyol             | 5-1   | W   | 90   | 2   | 2-0       | 87.5   | 1     | 0   |     |
| 2011-01-08 | La Liga     | A La Coruna            | 4-0   | W   | 90   | 3   | 4-1       | 92.2   | 1     | 0   | CS  |
| 2011-01-16 | La Liga     | H Malaga               | 4-1   | W   | 90   | 1   | 0-2       | 96.5   | 2     | 0   |     |
| 2011-01-22 | La Liga     | H Racing Santander     | 3-0   | W   | 90   | 1   | 0-1       | 95.2   | 0     | 0   | CS  |
| 2011-01-29 | La Liga     | A Hercules             | 3-0   | W   | 90   | 1   | 1-1       | 90.9   | 1     | 0   | CS  |
| 2011-02-05 | La Liga     | H Atlético Madrid      | 3-0   | W   | 90   | 5   | 0-3       | 90.7   | 1     | 0   | CS  |
| 2011-02-20 | La Liga     | H Athletic Club        | 2-1   | W   | 64   | 1   | 1-1       | 84.9   | 2     | 0   |     |
| 2011-02-26 | La Liga     | A Mallorca             | 3-0   | W   | 90   | 2   | 2-1       | 91.3   | 0     | 0   | CS  |
| 2011-03-02 | La Liga     | A Valencia             | 1-0   | W   | 90   | 0   | 1-0       | 74.0   | 0     | 0   | CS  |
| 2011-03-13 | La Liga     | A Sevilla              | 1-1   | D   | 90   | 1   | 1-0       | 94.3   | 1     | 0   |     |
| 2011-05-11 | La Liga     | A Levante              | 1-1   | D   | 61   | 1   | 1-2       | 93.8   | 0     | 0   |     |
| 2011-05-28 | Europe      | H Manchester United    | 3-1   | W   | 90   | 0   | 2-1       | 85.9   | 0     | 0   |     |
| 2011-08-29 | La Liga     | H Villarreal           | 5-0   | W   | 90   | 1   | 1-0       | 94.9   | 1     | 0   | CS  |
| 2011-09-17 | La Liga     | H Osasuna              | 8-0   | W   | 45   | 2   | 0-0       | 94.5   | 0     | 0   | CS  |
| 2011-09-21 | La Liga     | A Valencia             | 2-2   | D   | 45   | 1   | 1-0       | 86.7   | 1     | 0   |     |
| 2011-09-24 | La Liga     | H Atlético Madrid      | 5-0   | W   | 80   | 1   | 2-3       | 93.3   | 0     | 0   | CS  |
| 2011-10-02 | La Liga     | A Sporting Gijón       | 1-0   | W   | 55   | 1   | 0-0       | 94.2   | 1     | 0   | CS  |
| 2011-10-15 | La Liga     | H Racing Santander     | 3-0   | W   | 8    | 2   | 1-3       | 97.6   | 1     | 0   | CS  |
| 2011-10-22 | La Liga     | H Sevilla              | 0-0   | D   | 90   | 1   | 1-1       | 94.2   | 0     | 0   | CS  |
| 2011-10-25 | La Liga     | A Granada              | 1-0   | W   | 90   | 0   | 1-0       | 95.5   | 1     | 0   | CS  |
| 2011-10-29 | La Liga     | H Mallorca             | 5-0   | W   | 45   | 0   | 0-0       | 91.3   | 0     | 0   | CS  |
| 2011-11-06 | La Liga     | A Athletic Club        | 2-2   | D   | 81   | 0   | 0-1       | 73.5   | 1     | 0   |     |
| 2011-11-26 | La Liga     | A Getafe               | 0-1   | L   | 90   | 0   | 3-0       | 91.9   | 0     | 0   |     |
| 2011-11-29 | La Liga     | H Rayo Vallecano       | 4-0   | W   | 90   | 2   | 0-1       | 85.0   | 1     | 0   | CS  |
| 2011-12-03 | La Liga     | H Levante              | 5-0   | W   | 90   | 0   | 1-1       | 92.9   | 0     | 0   | CS  |
| 2011-12-10 | La Liga     | A Real Madrid          | 3-1   | W   | 90   | 1   | 1-2       | 84.6   | 0     | 0   |     |
| 2012-01-08 | La Liga     | A Espanyol             | 1-1   | D   | 90   | 2   | 0-0       | 89.8   | 0     | 0   |     |
| 2012-01-15 | La Liga     | H Real Betis           | 4-2   | W   | 90   | 1   | 0-1       | 93.2   | 1     | 0   |     |
| 2012-01-22 | La Liga     | A Malaga               | 4-1   | W   | 90   | 1   | 0-1       | 96.9   | 3     | 0   |     |
| 2012-01-28 | La Liga     | A Villarreal           | 0-0   | D   | 59   | 0   | 1-0       | 81.4   | 0     | 0   | CS  |
| 2012-02-04 | La Liga     | H Real Sociedad        | 2-1   | W   | 75   | 0   | 0-0       | 85.7   | 0     | 0   |     |
| 2012-02-11 | La Liga     | A Osasuna              | 2-3   | L   | 70   | 0   | 1-2       | 82.2   | 0     | 0   |     |
| 2012-02-19 | La Liga     | H Valencia             | 5-1   | W   | 90   | 2   | 2-0       | 76.9   | 1     | 0   |     |
| 2012-02-26 | La Liga     | A Atlético Madrid      | 2-1   | W   | 90   | 2   | 1-6       | 89.1   | 0     | 0   |     |
| 2013-04-27 | La Liga     | A Athletic Club        | 2-2   | D   | 45   | 0   | 0-0       | 77.4   | 0     | 0   |     |

| season | competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2007   | La Liga     | 21   | 20  | 1.6     | 2.0           | 58.2       | 82.7       | 70.3       | 2.14      | 8   | 27  |
| 2008   | La Liga     | 20   | 18  | 1.1     | 1.6           | 50.0       | 84.1       | 72.1       | 0.98      | 4   | 24  |
| 2009   | La Liga     | 14   | 14  | 1.4     | 2.1           | 67.4       | 81.0       | 70.8       | 1.36      | 8   | 7   |
| 2010   | La Liga     | 21   | 20  | 1.3     | 1.5           | 60.4       | 90.2       | 77.2       | 0.96      | 12  | 10  |
| 2011   | La Liga     | 22   | 18  | 1.1     | 0.9           | 43.6       | 89.9       | 82.9       | 0.66      | 11  | 16  |
| 2012   | La Liga     | 1    | 0   | 0.0     | 0.0           | 0.0        | 77.4       | 62.0       | 0.00      | 0   | 2   |

| competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Europe      | 1    | 1   | 0.0     | 2.0           | 66.7       | 85.9       | 0   | 1   |
| La Liga     | 98   | 90  | 1.3     | 1.6           | 55.9       | 86.0       | 43  | 85  |

| club      | apps | 90s | INT /90 | duels won /90 | pass acc % | CS  |
| --------- | ---- | --- | ------- | ------------- | ---------- | --- |
| Barcelona | 99   | 91  | 1.3     | 1.6           | 86.0       | 43  |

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

| date       | competition | opponent               | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | ---------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2007-08-26 | La Liga     | A Racing Santander     | 0-0   | D   | 69   | 0   | 2-1       | 79.1   | 2     | 0   | CS  |
| 2007-09-02 | La Liga     | H Athletic Club        | 3-1   | W   | 90   | 0   | 0-3       | 85.5   | 3     | 0   |     |
| 2007-09-22 | La Liga     | H Sevilla              | 2-1   | W   | 90   | 1   | 1-0       | 84.2   | 4     | 0   |     |
| 2007-09-29 | La Liga     | A Levante              | 4-1   | W   | 63   | 3   | 3-1       | 86.7   | 1     | 0   |     |
| 2007-10-07 | La Liga     | H Atlético Madrid      | 3-0   | W   | 90   | 1   | 2-2       | 85.5   | 2     | 0   | CS  |
| 2007-10-20 | La Liga     | A Villarreal           | 1-3   | L   | 45   | 3   | 0-0       | 79.4   | 1     | 0   |     |
| 2007-10-28 | La Liga     | H Almeria              | 2-0   | W   | 90   | 3   | 2-1       | 83.3   | 4     | 0   | CS  |
| 2007-11-04 | La Liga     | H Real Betis           | 3-0   | W   | 90   | 0   | 3-2       | 87.0   | 3     | 0   | CS  |
| 2007-11-10 | La Liga     | A Getafe               | 0-2   | L   | 90   | 0   | 3-1       | 83.9   | 0     | 0   |     |
| 2007-11-24 | La Liga     | H Recreativo Huelva    | 3-0   | W   | 90   | 2   | 2-0       | 91.5   | 0     | 0   | CS  |
| 2007-12-01 | La Liga     | A Espanyol             | 1-1   | D   | 90   | 3   | 0-1       | 83.3   | 1     | 0   |     |
| 2007-12-15 | La Liga     | A Valencia             | 3-0   | W   | 90   | 0   | 2-3       | 82.1   | 2     | 0   | CS  |
| 2008-02-03 | La Liga     | H Osasuna              | 1-0   | W   | 90   | 0   | 4-1       | 78.2   | 4     | 0   | CS  |
| 2008-02-09 | La Liga     | A Sevilla              | 1-1   | D   | 90   | 0   | 1-1       | 92.9   | 1     | 0   |     |
| 2008-02-16 | La Liga     | A Real Zaragoza        | 2-1   | W   | 90   | 3   | 5-2       | 85.1   | 0     | 0   |     |
| 2008-03-01 | La Liga     | A Atlético Madrid      | 2-4   | L   | 90   | 1   | 0-0       | 72.5   | 4     | 0   |     |
| 2008-04-12 | La Liga     | A Recreativo Huelva    | 2-2   | D   | 90   | 2   | 1-3       | 67.3   | 3     | 0   |     |
| 2008-05-04 | La Liga     | H Valencia             | 6-0   | W   | 90   | 3   | 2-1       | 85.9   | 2     | 0   | CS  |
| 2008-05-07 | La Liga     | A Real Madrid          | 1-4   | L   | 60   | 2   | 4-1       | 81.8   | 1     | 0   |     |
| 2008-05-11 | La Liga     | H Mallorca             | 2-3   | L   | 90   | 3   | 1-1       | 83.3   | 3     | 0   |     |
| 2008-05-17 | La Liga     | A Real Murcia CF       | 5-3   | W   | 90   | 2   | 1-3       | 82.4   | 1     | 0   |     |
| 2008-08-31 | La Liga     | A CD Numancia de Soria | 0-1   | L   | 90   | 0   | 2-0       | 91.4   | 0     | 0   |     |
| 2008-09-13 | La Liga     | H Racing Santander     | 1-1   | D   | 85   | 1   | 2-0       | 83.8   | 0     | 0   |     |
| 2008-09-21 | La Liga     | A Sporting Gijón       | 6-1   | W   | 90   | 2   | 2-1       | 84.3   | 0     | 0   |     |
| 2008-09-24 | La Liga     | H Real Betis           | 3-2   | W   | 90   | 0   | 1-2       | 88.9   | 2     | 0   |     |
| 2008-09-27 | La Liga     | A Espanyol             | 2-1   | W   | 55   | 2   | 1-1       | 79.4   | 1     | 0   |     |
| 2008-10-04 | La Liga     | H Atlético Madrid      | 6-1   | W   | 90   | 3   | 2-1       | 90.4   | 2     | 0   |     |
| 2008-10-25 | La Liga     | H Almeria              | 5-0   | W   | 90   | 3   | 1-1       | 93.8   | 1     | 0   | CS  |
| 2008-12-06 | La Liga     | H Valencia             | 4-0   | W   | 90   | 1   | 3-4       | 89.7   | 1     | 0   | CS  |
| 2008-12-13 | La Liga     | H Real Madrid          | 2-0   | W   | 90   | 1   | 2-4       | 82.7   | 1     | 0   | CS  |
| 2008-12-21 | La Liga     | A Villarreal           | 2-1   | W   | 90   | 2   | 1-2       | 73.7   | 0     | 0   |     |
| 2009-01-11 | La Liga     | A Osasuna              | 3-2   | W   | 90   | 0   | 1-0       | 80.9   | 2     | 0   |     |
| 2009-01-17 | La Liga     | H La Coruna            | 5-0   | W   | 90   | 2   | 1-5       | 79.7   | 0     | 0   | CS  |
| 2009-01-24 | La Liga     | H CD Numancia de Soria | 4-1   | W   | 90   | 1   | 2-0       | 88.0   | 0     | 0   |     |
| 2009-02-01 | La Liga     | A Racing Santander     | 2-1   | W   | 90   | 1   | 3-1       | 80.6   | 0     | 0   |     |
| 2009-02-08 | La Liga     | H Sporting Gijón       | 3-1   | W   | 68   | 0   | 2-1       | 85.4   | 2     | 0   |     |
| 2009-02-14 | La Liga     | A Real Betis           | 2-2   | D   | 90   | 0   | 2-3       | 75.4   | 1     | 0   |     |
| 2009-02-21 | La Liga     | H Espanyol             | 1-2   | L   | 23   | 0   | 0-0       | 90.9   | 0     | 0   |     |
| 2009-04-25 | La Liga     | A Valencia             | 2-2   | D   | 90   | 1   | 0-2       | 71.9   | 0     | 0   |     |
| 2009-05-02 | La Liga     | A Real Madrid          | 6-2   | W   | 90   | 0   | 2-0       | 85.5   | 2     | 0   |     |
| 2009-05-10 | La Liga     | H Villarreal           | 3-3   | D   | 79   | 0   | 0-2       | 80.3   | 3     | 0   |     |
| 2009-09-12 | La Liga     | A Getafe               | 2-0   | W   | 90   | 2   | 2-1       | 80.3   | 1     | 0   | CS  |
| 2009-09-22 | La Liga     | A Racing Santander     | 4-1   | W   | 90   | 1   | 2-0       | 83.6   | 3     | 0   |     |
| 2009-09-26 | La Liga     | A Malaga               | 2-0   | W   | 90   | 0   | 2-1       | 75.9   | 0     | 0   | CS  |
| 2009-10-17 | La Liga     | A Valencia             | 0-0   | D   | 90   | 1   | 0-2       | 73.8   | 0     | 0   | CS  |
| 2009-10-31 | La Liga     | A Osasuna              | 1-1   | D   | 90   | 0   | 6-3       | 77.4   | 2     | 0   |     |
| 2009-11-07 | La Liga     | H Mallorca             | 4-2   | W   | 90   | 1   | 1-0       | 69.5   | 0     | 0   |     |
| 2009-11-29 | La Liga     | H Real Madrid          | 1-0   | W   | 90   | 1   | 4-0       | 80.6   | 0     | 0   | CS  |
| 2009-12-05 | La Liga     | A La Coruna            | 3-1   | W   | 90   | 1   | 2-0       | 89.2   | 2     | 0   |     |
| 2010-01-16 | La Liga     | H Sevilla              | 4-0   | W   | 90   | 0   | 0-3       | 85.5   | 4     | 0   | CS  |
| 2010-01-23 | La Liga     | A Real Valladolid      | 3-0   | W   | 90   | 3   | 2-0       | 82.1   | 3     | 0   | CS  |
| 2010-01-30 | La Liga     | A Sporting Gijón       | 1-0   | W   | 90   | 3   | 3-1       | 85.9   | 1     | 0   | CS  |
| 2010-02-06 | La Liga     | H Getafe               | 2-1   | W   | 90   | 4   | 2-1       | 76.9   | 1     | 0   |     |
| 2010-04-03 | La Liga     | H Athletic Club        | 4-1   | W   | 90   | 2   | 3-0       | 80.8   | 1     | 0   |     |
| 2010-05-16 | La Liga     | H Real Valladolid      | 4-0   | W   | 90   | 0   | 0-2       | 89.2   | 1     | 0   | CS  |
| 2010-08-29 | La Liga     | A Racing Santander     | 3-0   | W   | 90   | 1   | 2-1       | 86.2   | 1     | 0   | CS  |
| 2010-09-11 | La Liga     | H Hercules             | 0-2   | L   | 90   | 3   | 0-0       | 91.6   | 1     | 0   |     |
| 2010-10-03 | La Liga     | H Mallorca             | 1-1   | D   | 89   | 0   | 1-1       | 84.1   | 1     | 0   |     |
| 2010-10-23 | La Liga     | A Real Zaragoza        | 2-0   | W   | 64   | 1   | 2-1       | 91.2   | 1     | 0   | CS  |
| 2010-10-30 | La Liga     | H Sevilla              | 5-0   | W   | 66   | 1   | 3-0       | 87.9   | 2     | 0   | CS  |
| 2010-11-13 | La Liga     | H Villarreal           | 3-1   | W   | 90   | 1   | 2-1       | 89.7   | 2     | 0   |     |
| 2010-11-29 | La Liga     | H Real Madrid          | 5-0   | W   | 90   | 0   | 0-1       | 92.1   | 0     | 0   | CS  |
| 2010-12-04 | La Liga     | A Osasuna              | 3-0   | W   | 90   | 0   | 4-0       | 87.7   | 1     | 0   | CS  |
| 2010-12-12 | La Liga     | H Real Sociedad        | 5-0   | W   | 90   | 1   | 0-1       | 97.0   | 1     | 0   | CS  |
| 2010-12-18 | La Liga     | A Espanyol             | 5-1   | W   | 90   | 2   | 2-0       | 87.5   | 1     | 0   |     |
| 2011-01-08 | La Liga     | A La Coruna            | 4-0   | W   | 90   | 3   | 4-1       | 92.2   | 1     | 0   | CS  |
| 2011-01-16 | La Liga     | H Malaga               | 4-1   | W   | 90   | 1   | 0-2       | 96.5   | 2     | 0   |     |
| 2011-01-22 | La Liga     | H Racing Santander     | 3-0   | W   | 90   | 1   | 0-1       | 95.2   | 0     | 0   | CS  |
| 2011-01-29 | La Liga     | A Hercules             | 3-0   | W   | 90   | 1   | 1-1       | 90.9   | 1     | 0   | CS  |
| 2011-02-05 | La Liga     | H Atlético Madrid      | 3-0   | W   | 90   | 5   | 0-3       | 90.7   | 1     | 0   | CS  |
| 2011-02-20 | La Liga     | H Athletic Club        | 2-1   | W   | 64   | 1   | 1-1       | 84.9   | 2     | 0   |     |
| 2011-02-26 | La Liga     | A Mallorca             | 3-0   | W   | 90   | 2   | 2-1       | 91.3   | 0     | 0   | CS  |
| 2011-03-02 | La Liga     | A Valencia             | 1-0   | W   | 90   | 0   | 1-0       | 74.0   | 0     | 0   | CS  |
| 2011-03-13 | La Liga     | A Sevilla              | 1-1   | D   | 90   | 1   | 1-0       | 94.3   | 1     | 0   |     |
| 2011-05-11 | La Liga     | A Levante              | 1-1   | D   | 61   | 1   | 1-2       | 93.8   | 0     | 0   |     |
| 2011-05-28 | Europe      | H Manchester United    | 3-1   | W   | 90   | 0   | 2-1       | 85.9   | 0     | 0   |     |
| 2011-08-29 | La Liga     | H Villarreal           | 5-0   | W   | 90   | 1   | 1-0       | 94.9   | 1     | 0   | CS  |
| 2011-09-17 | La Liga     | H Osasuna              | 8-0   | W   | 45   | 2   | 0-0       | 94.5   | 0     | 0   | CS  |
| 2011-09-21 | La Liga     | A Valencia             | 2-2   | D   | 45   | 1   | 1-0       | 86.7   | 1     | 0   |     |
| 2011-09-24 | La Liga     | H Atlético Madrid      | 5-0   | W   | 80   | 1   | 2-3       | 93.3   | 0     | 0   | CS  |
| 2011-10-02 | La Liga     | A Sporting Gijón       | 1-0   | W   | 55   | 1   | 0-0       | 94.2   | 1     | 0   | CS  |
| 2011-10-15 | La Liga     | H Racing Santander     | 3-0   | W   | 8    | 2   | 1-3       | 97.6   | 1     | 0   | CS  |
| 2011-10-22 | La Liga     | H Sevilla              | 0-0   | D   | 90   | 1   | 1-1       | 94.2   | 0     | 0   | CS  |
| 2011-10-25 | La Liga     | A Granada              | 1-0   | W   | 90   | 0   | 1-0       | 95.5   | 1     | 0   | CS  |
| 2011-10-29 | La Liga     | H Mallorca             | 5-0   | W   | 45   | 0   | 0-0       | 91.3   | 0     | 0   | CS  |
| 2011-11-06 | La Liga     | A Athletic Club        | 2-2   | D   | 81   | 0   | 0-1       | 73.5   | 1     | 0   |     |
| 2011-11-26 | La Liga     | A Getafe               | 0-1   | L   | 90   | 0   | 3-0       | 91.9   | 0     | 0   |     |
| 2011-11-29 | La Liga     | H Rayo Vallecano       | 4-0   | W   | 90   | 2   | 0-1       | 85.0   | 1     | 0   | CS  |
| 2011-12-03 | La Liga     | H Levante              | 5-0   | W   | 90   | 0   | 1-1       | 92.9   | 0     | 0   | CS  |
| 2011-12-10 | La Liga     | A Real Madrid          | 3-1   | W   | 90   | 1   | 1-2       | 84.6   | 0     | 0   |     |
| 2012-01-08 | La Liga     | A Espanyol             | 1-1   | D   | 90   | 2   | 0-0       | 89.8   | 0     | 0   |     |
| 2012-01-15 | La Liga     | H Real Betis           | 4-2   | W   | 90   | 1   | 0-1       | 93.2   | 1     | 0   |     |
| 2012-01-22 | La Liga     | A Malaga               | 4-1   | W   | 90   | 1   | 0-1       | 96.9   | 3     | 0   |     |
| 2012-01-28 | La Liga     | A Villarreal           | 0-0   | D   | 59   | 0   | 1-0       | 81.4   | 0     | 0   | CS  |
| 2012-02-04 | La Liga     | H Real Sociedad        | 2-1   | W   | 75   | 0   | 0-0       | 85.7   | 0     | 0   |     |
| 2012-02-11 | La Liga     | A Osasuna              | 2-3   | L   | 70   | 0   | 1-2       | 82.2   | 0     | 0   |     |
| 2012-02-19 | La Liga     | H Valencia             | 5-1   | W   | 90   | 2   | 2-0       | 76.9   | 1     | 0   |     |
| 2012-02-26 | La Liga     | A Atlético Madrid      | 2-1   | W   | 90   | 2   | 1-6       | 89.1   | 0     | 0   |     |
| 2013-04-27 | La Liga     | A Athletic Club        | 2-2   | D   | 45   | 0   | 0-0       | 77.4   | 0     | 0   |     |

| season | competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2007   | La Liga     | 21   | 20  | 1.6     | 2.0           | 58.2       | 82.7       | 70.3       | 2.14      | 8   | 27  |
| 2008   | La Liga     | 20   | 18  | 1.1     | 1.6           | 50.0       | 84.1       | 72.1       | 0.98      | 4   | 24  |
| 2009   | La Liga     | 14   | 14  | 1.4     | 2.1           | 67.4       | 81.0       | 70.8       | 1.36      | 8   | 7   |
| 2010   | La Liga     | 21   | 20  | 1.3     | 1.5           | 60.4       | 90.2       | 77.2       | 0.96      | 12  | 10  |
| 2011   | La Liga     | 22   | 18  | 1.1     | 0.9           | 43.6       | 89.9       | 82.9       | 0.66      | 11  | 16  |
| 2012   | La Liga     | 1    | 0   | 0.0     | 0.0           | 0.0        | 77.4       | 62.0       | 0.00      | 0   | 2   |

| competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Europe      | 1    | 1   | 0.0     | 2.0           | 66.7       | 85.9       | 0   | 1   |
| La Liga     | 98   | 90  | 1.3     | 1.6           | 55.9       | 86.0       | 43  | 85  |

| club      | apps | 90s | INT /90 | duels won /90 | pass acc % | CS  |
| --------- | ---- | --- | ------- | ------------- | ---------- | --- |
| Barcelona | 99   | 91  | 1.3     | 1.6           | 86.0       | 43  |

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

### Eric Abidal: defensive output by season

```rust

// ---- Eric Abidal: defensive actions per 90 by season ----
use plotters::prelude::*;

let pname = "Eric Abidal";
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
        .caption("Eric Abidal: interceptions + duels won per 90 by season", ("sans-serif", 18))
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

| date       | competition | opponent               | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | ---------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2007-08-26 | La Liga     | A Racing Santander     | 0-0   | D   | 69   | 0   | 2-1       | 79.1   | 2     | 0   | CS  |
| 2007-09-02 | La Liga     | H Athletic Club        | 3-1   | W   | 90   | 0   | 0-3       | 85.5   | 3     | 0   |     |
| 2007-09-22 | La Liga     | H Sevilla              | 2-1   | W   | 90   | 1   | 1-0       | 84.2   | 4     | 0   |     |
| 2007-09-29 | La Liga     | A Levante              | 4-1   | W   | 63   | 3   | 3-1       | 86.7   | 1     | 0   |     |
| 2007-10-07 | La Liga     | H Atlético Madrid      | 3-0   | W   | 90   | 1   | 2-2       | 85.5   | 2     | 0   | CS  |
| 2007-10-20 | La Liga     | A Villarreal           | 1-3   | L   | 45   | 3   | 0-0       | 79.4   | 1     | 0   |     |
| 2007-10-28 | La Liga     | H Almeria              | 2-0   | W   | 90   | 3   | 2-1       | 83.3   | 4     | 0   | CS  |
| 2007-11-04 | La Liga     | H Real Betis           | 3-0   | W   | 90   | 0   | 3-2       | 87.0   | 3     | 0   | CS  |
| 2007-11-10 | La Liga     | A Getafe               | 0-2   | L   | 90   | 0   | 3-1       | 83.9   | 0     | 0   |     |
| 2007-11-24 | La Liga     | H Recreativo Huelva    | 3-0   | W   | 90   | 2   | 2-0       | 91.5   | 0     | 0   | CS  |
| 2007-12-01 | La Liga     | A Espanyol             | 1-1   | D   | 90   | 3   | 0-1       | 83.3   | 1     | 0   |     |
| 2007-12-15 | La Liga     | A Valencia             | 3-0   | W   | 90   | 0   | 2-3       | 82.1   | 2     | 0   | CS  |
| 2008-02-03 | La Liga     | H Osasuna              | 1-0   | W   | 90   | 0   | 4-1       | 78.2   | 4     | 0   | CS  |
| 2008-02-09 | La Liga     | A Sevilla              | 1-1   | D   | 90   | 0   | 1-1       | 92.9   | 1     | 0   |     |
| 2008-02-16 | La Liga     | A Real Zaragoza        | 2-1   | W   | 90   | 3   | 5-2       | 85.1   | 0     | 0   |     |
| 2008-03-01 | La Liga     | A Atlético Madrid      | 2-4   | L   | 90   | 1   | 0-0       | 72.5   | 4     | 0   |     |
| 2008-04-12 | La Liga     | A Recreativo Huelva    | 2-2   | D   | 90   | 2   | 1-3       | 67.3   | 3     | 0   |     |
| 2008-05-04 | La Liga     | H Valencia             | 6-0   | W   | 90   | 3   | 2-1       | 85.9   | 2     | 0   | CS  |
| 2008-05-07 | La Liga     | A Real Madrid          | 1-4   | L   | 60   | 2   | 4-1       | 81.8   | 1     | 0   |     |
| 2008-05-11 | La Liga     | H Mallorca             | 2-3   | L   | 90   | 3   | 1-1       | 83.3   | 3     | 0   |     |
| 2008-05-17 | La Liga     | A Real Murcia CF       | 5-3   | W   | 90   | 2   | 1-3       | 82.4   | 1     | 0   |     |
| 2008-08-31 | La Liga     | A CD Numancia de Soria | 0-1   | L   | 90   | 0   | 2-0       | 91.4   | 0     | 0   |     |
| 2008-09-13 | La Liga     | H Racing Santander     | 1-1   | D   | 85   | 1   | 2-0       | 83.8   | 0     | 0   |     |
| 2008-09-21 | La Liga     | A Sporting Gijón       | 6-1   | W   | 90   | 2   | 2-1       | 84.3   | 0     | 0   |     |
| 2008-09-24 | La Liga     | H Real Betis           | 3-2   | W   | 90   | 0   | 1-2       | 88.9   | 2     | 0   |     |
| 2008-09-27 | La Liga     | A Espanyol             | 2-1   | W   | 55   | 2   | 1-1       | 79.4   | 1     | 0   |     |
| 2008-10-04 | La Liga     | H Atlético Madrid      | 6-1   | W   | 90   | 3   | 2-1       | 90.4   | 2     | 0   |     |
| 2008-10-25 | La Liga     | H Almeria              | 5-0   | W   | 90   | 3   | 1-1       | 93.8   | 1     | 0   | CS  |
| 2008-12-06 | La Liga     | H Valencia             | 4-0   | W   | 90   | 1   | 3-4       | 89.7   | 1     | 0   | CS  |
| 2008-12-13 | La Liga     | H Real Madrid          | 2-0   | W   | 90   | 1   | 2-4       | 82.7   | 1     | 0   | CS  |
| 2008-12-21 | La Liga     | A Villarreal           | 2-1   | W   | 90   | 2   | 1-2       | 73.7   | 0     | 0   |     |
| 2009-01-11 | La Liga     | A Osasuna              | 3-2   | W   | 90   | 0   | 1-0       | 80.9   | 2     | 0   |     |
| 2009-01-17 | La Liga     | H La Coruna            | 5-0   | W   | 90   | 2   | 1-5       | 79.7   | 0     | 0   | CS  |
| 2009-01-24 | La Liga     | H CD Numancia de Soria | 4-1   | W   | 90   | 1   | 2-0       | 88.0   | 0     | 0   |     |
| 2009-02-01 | La Liga     | A Racing Santander     | 2-1   | W   | 90   | 1   | 3-1       | 80.6   | 0     | 0   |     |
| 2009-02-08 | La Liga     | H Sporting Gijón       | 3-1   | W   | 68   | 0   | 2-1       | 85.4   | 2     | 0   |     |
| 2009-02-14 | La Liga     | A Real Betis           | 2-2   | D   | 90   | 0   | 2-3       | 75.4   | 1     | 0   |     |
| 2009-02-21 | La Liga     | H Espanyol             | 1-2   | L   | 23   | 0   | 0-0       | 90.9   | 0     | 0   |     |
| 2009-04-25 | La Liga     | A Valencia             | 2-2   | D   | 90   | 1   | 0-2       | 71.9   | 0     | 0   |     |
| 2009-05-02 | La Liga     | A Real Madrid          | 6-2   | W   | 90   | 0   | 2-0       | 85.5   | 2     | 0   |     |
| 2009-05-10 | La Liga     | H Villarreal           | 3-3   | D   | 79   | 0   | 0-2       | 80.3   | 3     | 0   |     |
| 2009-09-12 | La Liga     | A Getafe               | 2-0   | W   | 90   | 2   | 2-1       | 80.3   | 1     | 0   | CS  |
| 2009-09-22 | La Liga     | A Racing Santander     | 4-1   | W   | 90   | 1   | 2-0       | 83.6   | 3     | 0   |     |
| 2009-09-26 | La Liga     | A Malaga               | 2-0   | W   | 90   | 0   | 2-1       | 75.9   | 0     | 0   | CS  |
| 2009-10-17 | La Liga     | A Valencia             | 0-0   | D   | 90   | 1   | 0-2       | 73.8   | 0     | 0   | CS  |
| 2009-10-31 | La Liga     | A Osasuna              | 1-1   | D   | 90   | 0   | 6-3       | 77.4   | 2     | 0   |     |
| 2009-11-07 | La Liga     | H Mallorca             | 4-2   | W   | 90   | 1   | 1-0       | 69.5   | 0     | 0   |     |
| 2009-11-29 | La Liga     | H Real Madrid          | 1-0   | W   | 90   | 1   | 4-0       | 80.6   | 0     | 0   | CS  |
| 2009-12-05 | La Liga     | A La Coruna            | 3-1   | W   | 90   | 1   | 2-0       | 89.2   | 2     | 0   |     |
| 2010-01-16 | La Liga     | H Sevilla              | 4-0   | W   | 90   | 0   | 0-3       | 85.5   | 4     | 0   | CS  |
| 2010-01-23 | La Liga     | A Real Valladolid      | 3-0   | W   | 90   | 3   | 2-0       | 82.1   | 3     | 0   | CS  |
| 2010-01-30 | La Liga     | A Sporting Gijón       | 1-0   | W   | 90   | 3   | 3-1       | 85.9   | 1     | 0   | CS  |
| 2010-02-06 | La Liga     | H Getafe               | 2-1   | W   | 90   | 4   | 2-1       | 76.9   | 1     | 0   |     |
| 2010-04-03 | La Liga     | H Athletic Club        | 4-1   | W   | 90   | 2   | 3-0       | 80.8   | 1     | 0   |     |
| 2010-05-16 | La Liga     | H Real Valladolid      | 4-0   | W   | 90   | 0   | 0-2       | 89.2   | 1     | 0   | CS  |
| 2010-08-29 | La Liga     | A Racing Santander     | 3-0   | W   | 90   | 1   | 2-1       | 86.2   | 1     | 0   | CS  |
| 2010-09-11 | La Liga     | H Hercules             | 0-2   | L   | 90   | 3   | 0-0       | 91.6   | 1     | 0   |     |
| 2010-10-03 | La Liga     | H Mallorca             | 1-1   | D   | 89   | 0   | 1-1       | 84.1   | 1     | 0   |     |
| 2010-10-23 | La Liga     | A Real Zaragoza        | 2-0   | W   | 64   | 1   | 2-1       | 91.2   | 1     | 0   | CS  |
| 2010-10-30 | La Liga     | H Sevilla              | 5-0   | W   | 66   | 1   | 3-0       | 87.9   | 2     | 0   | CS  |
| 2010-11-13 | La Liga     | H Villarreal           | 3-1   | W   | 90   | 1   | 2-1       | 89.7   | 2     | 0   |     |
| 2010-11-29 | La Liga     | H Real Madrid          | 5-0   | W   | 90   | 0   | 0-1       | 92.1   | 0     | 0   | CS  |
| 2010-12-04 | La Liga     | A Osasuna              | 3-0   | W   | 90   | 0   | 4-0       | 87.7   | 1     | 0   | CS  |
| 2010-12-12 | La Liga     | H Real Sociedad        | 5-0   | W   | 90   | 1   | 0-1       | 97.0   | 1     | 0   | CS  |
| 2010-12-18 | La Liga     | A Espanyol             | 5-1   | W   | 90   | 2   | 2-0       | 87.5   | 1     | 0   |     |
| 2011-01-08 | La Liga     | A La Coruna            | 4-0   | W   | 90   | 3   | 4-1       | 92.2   | 1     | 0   | CS  |
| 2011-01-16 | La Liga     | H Malaga               | 4-1   | W   | 90   | 1   | 0-2       | 96.5   | 2     | 0   |     |
| 2011-01-22 | La Liga     | H Racing Santander     | 3-0   | W   | 90   | 1   | 0-1       | 95.2   | 0     | 0   | CS  |
| 2011-01-29 | La Liga     | A Hercules             | 3-0   | W   | 90   | 1   | 1-1       | 90.9   | 1     | 0   | CS  |
| 2011-02-05 | La Liga     | H Atlético Madrid      | 3-0   | W   | 90   | 5   | 0-3       | 90.7   | 1     | 0   | CS  |
| 2011-02-20 | La Liga     | H Athletic Club        | 2-1   | W   | 64   | 1   | 1-1       | 84.9   | 2     | 0   |     |
| 2011-02-26 | La Liga     | A Mallorca             | 3-0   | W   | 90   | 2   | 2-1       | 91.3   | 0     | 0   | CS  |
| 2011-03-02 | La Liga     | A Valencia             | 1-0   | W   | 90   | 0   | 1-0       | 74.0   | 0     | 0   | CS  |
| 2011-03-13 | La Liga     | A Sevilla              | 1-1   | D   | 90   | 1   | 1-0       | 94.3   | 1     | 0   |     |
| 2011-05-11 | La Liga     | A Levante              | 1-1   | D   | 61   | 1   | 1-2       | 93.8   | 0     | 0   |     |
| 2011-05-28 | Europe      | H Manchester United    | 3-1   | W   | 90   | 0   | 2-1       | 85.9   | 0     | 0   |     |
| 2011-08-29 | La Liga     | H Villarreal           | 5-0   | W   | 90   | 1   | 1-0       | 94.9   | 1     | 0   | CS  |
| 2011-09-17 | La Liga     | H Osasuna              | 8-0   | W   | 45   | 2   | 0-0       | 94.5   | 0     | 0   | CS  |
| 2011-09-21 | La Liga     | A Valencia             | 2-2   | D   | 45   | 1   | 1-0       | 86.7   | 1     | 0   |     |
| 2011-09-24 | La Liga     | H Atlético Madrid      | 5-0   | W   | 80   | 1   | 2-3       | 93.3   | 0     | 0   | CS  |
| 2011-10-02 | La Liga     | A Sporting Gijón       | 1-0   | W   | 55   | 1   | 0-0       | 94.2   | 1     | 0   | CS  |
| 2011-10-15 | La Liga     | H Racing Santander     | 3-0   | W   | 8    | 2   | 1-3       | 97.6   | 1     | 0   | CS  |
| 2011-10-22 | La Liga     | H Sevilla              | 0-0   | D   | 90   | 1   | 1-1       | 94.2   | 0     | 0   | CS  |
| 2011-10-25 | La Liga     | A Granada              | 1-0   | W   | 90   | 0   | 1-0       | 95.5   | 1     | 0   | CS  |
| 2011-10-29 | La Liga     | H Mallorca             | 5-0   | W   | 45   | 0   | 0-0       | 91.3   | 0     | 0   | CS  |
| 2011-11-06 | La Liga     | A Athletic Club        | 2-2   | D   | 81   | 0   | 0-1       | 73.5   | 1     | 0   |     |
| 2011-11-26 | La Liga     | A Getafe               | 0-1   | L   | 90   | 0   | 3-0       | 91.9   | 0     | 0   |     |
| 2011-11-29 | La Liga     | H Rayo Vallecano       | 4-0   | W   | 90   | 2   | 0-1       | 85.0   | 1     | 0   | CS  |
| 2011-12-03 | La Liga     | H Levante              | 5-0   | W   | 90   | 0   | 1-1       | 92.9   | 0     | 0   | CS  |
| 2011-12-10 | La Liga     | A Real Madrid          | 3-1   | W   | 90   | 1   | 1-2       | 84.6   | 0     | 0   |     |
| 2012-01-08 | La Liga     | A Espanyol             | 1-1   | D   | 90   | 2   | 0-0       | 89.8   | 0     | 0   |     |
| 2012-01-15 | La Liga     | H Real Betis           | 4-2   | W   | 90   | 1   | 0-1       | 93.2   | 1     | 0   |     |
| 2012-01-22 | La Liga     | A Malaga               | 4-1   | W   | 90   | 1   | 0-1       | 96.9   | 3     | 0   |     |
| 2012-01-28 | La Liga     | A Villarreal           | 0-0   | D   | 59   | 0   | 1-0       | 81.4   | 0     | 0   | CS  |
| 2012-02-04 | La Liga     | H Real Sociedad        | 2-1   | W   | 75   | 0   | 0-0       | 85.7   | 0     | 0   |     |
| 2012-02-11 | La Liga     | A Osasuna              | 2-3   | L   | 70   | 0   | 1-2       | 82.2   | 0     | 0   |     |
| 2012-02-19 | La Liga     | H Valencia             | 5-1   | W   | 90   | 2   | 2-0       | 76.9   | 1     | 0   |     |
| 2012-02-26 | La Liga     | A Atlético Madrid      | 2-1   | W   | 90   | 2   | 1-6       | 89.1   | 0     | 0   |     |
| 2013-04-27 | La Liga     | A Athletic Club        | 2-2   | D   | 45   | 0   | 0-0       | 77.4   | 0     | 0   |     |

| season | competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2007   | La Liga     | 21   | 20  | 1.6     | 2.0           | 58.2       | 82.7       | 70.3       | 2.14      | 8   | 27  |
| 2008   | La Liga     | 20   | 18  | 1.1     | 1.6           | 50.0       | 84.1       | 72.1       | 0.98      | 4   | 24  |
| 2009   | La Liga     | 14   | 14  | 1.4     | 2.1           | 67.4       | 81.0       | 70.8       | 1.36      | 8   | 7   |
| 2010   | La Liga     | 21   | 20  | 1.3     | 1.5           | 60.4       | 90.2       | 77.2       | 0.96      | 12  | 10  |
| 2011   | La Liga     | 22   | 18  | 1.1     | 0.9           | 43.6       | 89.9       | 82.9       | 0.66      | 11  | 16  |
| 2012   | La Liga     | 1    | 0   | 0.0     | 0.0           | 0.0        | 77.4       | 62.0       | 0.00      | 0   | 2   |

| competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Europe      | 1    | 1   | 0.0     | 2.0           | 66.7       | 85.9       | 0   | 1   |
| La Liga     | 98   | 90  | 1.3     | 1.6           | 55.9       | 86.0       | 43  | 85  |

| club      | apps | 90s | INT /90 | duels won /90 | pass acc % | CS  |
| --------- | ---- | --- | ------- | ------------- | ---------- | --- |
| Barcelona | 99   | 91  | 1.3     | 1.6           | 86.0       | 43  |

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

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KRXJpYyBBYmlkYWw6IGludGVyY2VwdGlvbnMgKyBkdWVscyB3b24gcGVyIDkwIGJ5IHNlYXNvbgo8L3RleHQ+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI4MCIgeTE9IjMxOSIgeDI9IjgwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEwMCIgeTE9IjMxOSIgeDI9IjEwMCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMjEiIHkxPSIzMTkiIHgyPSIxMjEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTQyIiB5MT0iMzE5IiB4Mj0iMTQyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE2MiIgeTE9IjMxOSIgeDI9IjE2MiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxODMiIHkxPSIzMTkiIHgyPSIxODMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjA0IiB5MT0iMzE5IiB4Mj0iMjA0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIyNCIgeTE9IjMxOSIgeDI9IjIyNCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNDUiIHkxPSIzMTkiIHgyPSIyNDUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjY2IiB5MT0iMzE5IiB4Mj0iMjY2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI4NiIgeTE9IjMxOSIgeDI9IjI4NiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMDciIHkxPSIzMTkiIHgyPSIzMDciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzI3IiB5MT0iMzE5IiB4Mj0iMzI3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM0OCIgeTE9IjMxOSIgeDI9IjM0OCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNjkiIHkxPSIzMTkiIHgyPSIzNjkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzg5IiB5MT0iMzE5IiB4Mj0iMzg5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQxMCIgeTE9IjMxOSIgeDI9IjQxMCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MzEiIHkxPSIzMTkiIHgyPSI0MzEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDUxIiB5MT0iMzE5IiB4Mj0iNDUxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ3MiIgeTE9IjMxOSIgeDI9IjQ3MiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0OTIiIHkxPSIzMTkiIHgyPSI0OTIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTEzIiB5MT0iMzE5IiB4Mj0iNTEzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzNCIgeTE9IjMxOSIgeDI9IjUzNCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NTQiIHkxPSIzMTkiIHgyPSI1NTQiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTc1IiB5MT0iMzE5IiB4Mj0iNTc1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU5NiIgeTE9IjMxOSIgeDI9IjU5NiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MTYiIHkxPSIzMTkiIHgyPSI2MTYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjM3IiB5MT0iMzE5IiB4Mj0iNjM3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1OCIgeTE9IjMxOSIgeDI9IjY1OCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxOSIgeDI9IjY4OSIgeTI9IjMxOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTYiIHgyPSI2ODkiIHkyPSIzMTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzEzIiB4Mj0iNjg5IiB5Mj0iMzEzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxMCIgeDI9IjY4OSIgeTI9IjMxMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMDciIHgyPSI2ODkiIHkyPSIzMDciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzA0IiB4Mj0iNjg5IiB5Mj0iMzA0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwMCIgeDI9IjY4OSIgeTI9IjMwMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTciIHgyPSI2ODkiIHkyPSIyOTciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjk0IiB4Mj0iNjg5IiB5Mj0iMjk0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI5MSIgeDI9IjY4OSIgeTI9IjI5MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODgiIHgyPSI2ODkiIHkyPSIyODgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjg0IiB4Mj0iNjg5IiB5Mj0iMjg0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI4MSIgeDI9IjY4OSIgeTI9IjI4MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzgiIHgyPSI2ODkiIHkyPSIyNzgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjc1IiB4Mj0iNjg5IiB5Mj0iMjc1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3MiIgeDI9IjY4OSIgeTI9IjI3MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjkiIHgyPSI2ODkiIHkyPSIyNjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjY1IiB4Mj0iNjg5IiB5Mj0iMjY1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2MiIgeDI9IjY4OSIgeTI9IjI2MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNTkiIHgyPSI2ODkiIHkyPSIyNTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjU2IiB4Mj0iNjg5IiB5Mj0iMjU2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI1MyIgeDI9IjY4OSIgeTI9IjI1MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNDkiIHgyPSI2ODkiIHkyPSIyNDkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQ2IiB4Mj0iNjg5IiB5Mj0iMjQ2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0MyIgeDI9IjY4OSIgeTI9IjI0MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNDAiIHgyPSI2ODkiIHkyPSIyNDAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjM3IiB4Mj0iNjg5IiB5Mj0iMjM3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzMyIgeDI9IjY4OSIgeTI9IjIzMyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzAiIHgyPSI2ODkiIHkyPSIyMzAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjI3IiB4Mj0iNjg5IiB5Mj0iMjI3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIyNCIgeDI9IjY4OSIgeTI9IjIyNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjEiIHgyPSI2ODkiIHkyPSIyMjEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjE4IiB4Mj0iNjg5IiB5Mj0iMjE4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxNCIgeDI9IjY4OSIgeTI9IjIxNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTEiIHgyPSI2ODkiIHkyPSIyMTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjA4IiB4Mj0iNjg5IiB5Mj0iMjA4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwNSIgeDI9IjY4OSIgeTI9IjIwNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDIiIHgyPSI2ODkiIHkyPSIyMDIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTk4IiB4Mj0iNjg5IiB5Mj0iMTk4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE5NSIgeDI9IjY4OSIgeTI9IjE5NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxOTIiIHgyPSI2ODkiIHkyPSIxOTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTg5IiB4Mj0iNjg5IiB5Mj0iMTg5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4NiIgeDI9IjY4OSIgeTI9IjE4NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxODIiIHgyPSI2ODkiIHkyPSIxODIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTc5IiB4Mj0iNjg5IiB5Mj0iMTc5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE3NiIgeDI9IjY4OSIgeTI9IjE3NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzMiIHgyPSI2ODkiIHkyPSIxNzMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTcwIiB4Mj0iNjg5IiB5Mj0iMTcwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE2NyIgeDI9IjY4OSIgeTI9IjE2NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjMiIHgyPSI2ODkiIHkyPSIxNjMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTYwIiB4Mj0iNjg5IiB5Mj0iMTYwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1NyIgeDI9IjY4OSIgeTI9IjE1NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTQiIHgyPSI2ODkiIHkyPSIxNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTUxIiB4Mj0iNjg5IiB5Mj0iMTUxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0NyIgeDI9IjY4OSIgeTI9IjE0NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDQiIHgyPSI2ODkiIHkyPSIxNDQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQxIiB4Mj0iNjg5IiB5Mj0iMTQxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzOCIgeDI9IjY4OSIgeTI9IjEzOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzUiIHgyPSI2ODkiIHkyPSIxMzUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTMyIiB4Mj0iNjg5IiB5Mj0iMTMyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyOCIgeDI9IjY4OSIgeTI9IjEyOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMjUiIHgyPSI2ODkiIHkyPSIxMjUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTIyIiB4Mj0iNjg5IiB5Mj0iMTIyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjExOSIgeDI9IjY4OSIgeTI9IjExOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMTYiIHgyPSI2ODkiIHkyPSIxMTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTEyIiB4Mj0iNjg5IiB5Mj0iMTEyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEwOSIgeDI9IjY4OSIgeTI9IjEwOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDYiIHgyPSI2ODkiIHkyPSIxMDYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTAzIiB4Mj0iNjg5IiB5Mj0iMTAzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEwMCIgeDI9IjY4OSIgeTI9IjEwMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI5NiIgeDI9IjY4OSIgeTI9Ijk2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjkzIiB4Mj0iNjg5IiB5Mj0iOTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTAiIHgyPSI2ODkiIHkyPSI5MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4NyIgeDI9IjY4OSIgeTI9Ijg3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijg0IiB4Mj0iNjg5IiB5Mj0iODQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODEiIHgyPSI2ODkiIHkyPSI4MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI3NyIgeDI9IjY4OSIgeTI9Ijc3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijc0IiB4Mj0iNjg5IiB5Mj0iNzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzEiIHgyPSI2ODkiIHkyPSI3MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2OCIgeDI9IjY4OSIgeTI9IjY4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjY1IiB4Mj0iNjg5IiB5Mj0iNjUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjEiIHgyPSI2ODkiIHkyPSI2MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI1OCIgeDI9IjY4OSIgeTI9IjU4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjU1IiB4Mj0iNjg5IiB5Mj0iNTUiLz4KPHRleHQgeD0iMzAiIHk9IjE4NyIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgdHJhbnNmb3JtPSJyb3RhdGUoMjcwLCAzMCwgMTg3KSI+CnBlciA5MAo8L3RleHQ+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMjEiIHkxPSIzMTkiIHgyPSIxMjEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjI0IiB5MT0iMzE5IiB4Mj0iMjI0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMyNyIgeTE9IjMxOSIgeDI9IjMyNyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MzEiIHkxPSIzMTkiIHgyPSI0MzEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTM0IiB5MT0iMzE5IiB4Mj0iNTM0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYzNyIgeTE9IjMxOSIgeDI9IjYzNyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxOSIgeDI9IjY4OSIgeTI9IjMxOSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODgiIHgyPSI2ODkiIHkyPSIyODgiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjU2IiB4Mj0iNjg5IiB5Mj0iMjU2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIyNCIgeDI9IjY4OSIgeTI9IjIyNCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxOTIiIHgyPSI2ODkiIHkyPSIxOTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTYwIiB4Mj0iNjg5IiB5Mj0iMTYwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyOCIgeDI9IjY4OSIgeTI9IjEyOCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI5NiIgeDI9IjY4OSIgeTI9Ijk2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjY1IiB4Mj0iNjg5IiB5Mj0iNjUiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY5LDU0IDY5LDMxOSAiLz4KPHRleHQgeD0iNjAiIHk9IjMxOSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDMxOSA2OSwzMTkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyODgiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwyODggNjksMjg4ICIvPgo8dGV4dCB4PSI2MCIgeT0iMjU2IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoxLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjU2IDY5LDI1NiAiLz4KPHRleHQgeD0iNjAiIHk9IjIyNCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMS41CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDIyNCA2OSwyMjQgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxOTIiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxOTIgNjksMTkyICIvPgo8dGV4dCB4PSI2MCIgeT0iMTYwIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyLjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMTYwIDY5LDE2MCAiLz4KPHRleHQgeD0iNjAiIHk9IjEyOCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMy4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDEyOCA2OSwxMjggIi8+Cjx0ZXh0IHg9IjYwIiB5PSI5NiIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMy41CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDk2IDY5LDk2ICIvPgo8dGV4dCB4PSI2MCIgeT0iNjUiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjQuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCw2NSA2OSw2NSAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjcwLDMyMCA2ODksMzIwICIvPgo8dGV4dCB4PSIxMjEiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMDcKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTIxLDMyMCAxMjEsMzI1ICIvPgo8dGV4dCB4PSIyMjQiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMDgKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMjI0LDMyMCAyMjQsMzI1ICIvPgo8dGV4dCB4PSIzMjciIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMDkKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMzI3LDMyMCAzMjcsMzI1ICIvPgo8dGV4dCB4PSI0MzEiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDMxLDMyMCA0MzEsMzI1ICIvPgo8dGV4dCB4PSI1MzQiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTEKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTM0LDMyMCA1MzQsMzI1ICIvPgo8dGV4dCB4PSI2MzciIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTIKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjM3LDMyMCA2MzcsMzI1ICIvPgo8cmVjdCB4PSI4NSIgeT0iODkiIHdpZHRoPSI3MiIgaGVpZ2h0PSIyMzAiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIxODgiIHk9IjE0NyIgd2lkdGg9IjcyIiBoZWlnaHQ9IjE3MiIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjI5MSIgeT0iMTAxIiB3aWR0aD0iNzMiIGhlaWdodD0iMjE4IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMzk0IiB5PSIxNDMiIHdpZHRoPSI3MyIgaGVpZ2h0PSIxNzYiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI0OTgiIHk9IjE5MCIgd2lkdGg9IjcyIiBoZWlnaHQ9IjEyOSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjYwMSIgeT0iMzE5IiB3aWR0aD0iNzIiIGhlaWdodD0iMCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+Cjwvc3ZnPg==)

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

This study asked how Eric Abidal's per-90 output compared with the other retired
defenders and with the average defender of the same league and season — and
whether the numbers matched his reputation. The per-90 rates, head-to-head
table, benchmark ranking and season charts in the Results section answer that
question directly, within the limits of the coverage the database provides.

The analysis is fully reproducible: every table and figure is generated from the
extracted CSVs by the Rust cells in this notebook, and the same pipeline can be
applied unchanged to any other player in the "A Look Back (Player Edition)"
series.
