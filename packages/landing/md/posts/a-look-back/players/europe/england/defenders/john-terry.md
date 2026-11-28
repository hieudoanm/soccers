---
title: 'A Look Back (Player): John Terry'
description:
  "How good were England's greatest defenders, and what separated a dominant
  stopper from a ball-playing one?"
author: hieudoan
date: '2026-11-28T20:17'
tags: [a-look-back, defender, england, terry]
---

# A Look Back (Player): John Terry

## Abstract

How good were England's greatest defenders, and what separated a dominant
stopper from a ball-playing one? This study answers it for **John Terry** —
centre-back, the captain — using per-match player statistics drawn from the
Soccers football database. Every rate is expressed per 90 minutes so that
longevity and cameos are not confused with quality, and each player is
benchmarked against the average defender in the same league and season. All
computation runs in Rust inside a `.mars` notebook (polars + plotters — charts
as inline SVG), and every table and figure is generated from the extracted CSVs.

## Keywords

**Keywords:** football, analysis, player, defender, england, terry, mars, sqlite

## Table of contents

- [Abstract](#abstract)
- [Keywords](#keywords)
- [Introduction](#introduction)
- [Methods](#methods)
- [Results](#results)
  - [Coverage](#coverage)
  - [Data loading and match context](#data-loading-and-match-context)
  - [Defensive overview](#defensive-overview)
  - [John Terry: match-by-match](#john-terry-match-by-match)
  - [John Terry: season-by-season](#john-terry-season-by-season)
  - [John Terry: competitions](#john-terry-competitions)
  - [John Terry: clubs](#john-terry-clubs)
  - [Head-to-head: the three defenders](#head-to-head-the-three-defenders)
  - [Defensive output vs the defender average](#defensive-output-vs-the-defender-average)
  - [John Terry: defensive output by season](#john-terry-defensive-output-by-season)
- [Discussion](#discussion)
- [Conclusion](#conclusion)

## Introduction

The "A Look Back (Player Edition)" series profiles English footballers whose
careers defined an era of the Premier League. This edition turns to the back
line, featuring three centre-backs who patrolled it together for England and
against each other for club: **John Terry** (centre-back, the captain), Jamie
Carragher, Rio Ferdinand.

## Introduction

**John Terry** is Chelsea's long-serving captain and one of the most decorated
English defenders of his generation — a dominant aerial presence who led
title-winning defences for more than a decade. He is one of the three English
defenders profiled in the "A Look Back (Player Edition)" series, alongside Jamie
Carragher and Rio Ferdinand.

Where a striker's record is measured in goals and a midfielder's in chances
created, a defender's career is measured in what does _not_ happen:
interceptions, won duels, clean sheets and the discipline to survive a career
without being beaten for pace. This notebook focuses on the statistics that
capture those demands:

- **Defensive actions** — interceptions and duels won per 90, with the duel win
  rate separating winners from participants.
- **Distribution** — passes and pass accuracy per 90; the modern centre-back's
  second job is to start the attack.
- **Dependability** — minutes played, fouls and cards per 90, and clean sheets:
  the team-level proof that the defender was on the pitch when it mattered.
- **Goal threat** — goals and assists per 90, mostly from set pieces but part of
  the modern defender's game.

Career totals alone are misleading for a long career, so every rate is expressed
**per 90 minutes** and every player is benchmarked against the average defender
from the same league and season.

Three hypotheses follow from the popular narratives:

1. **Aerial and ground dominance** — duels won per 90 and duel win rate should
   be elite relative to the defender average; that is the hallmark of a dominant
   centre-back.
2. **Distribution from the back** — passes per 90 and pass accuracy should sit
   well above the defender average; whichever player is remembered as the
   ball-player should rank highest here.
3. **Discipline and dependability** — fouls and cards per 90 should be modest
   for the minutes played, and clean-sheet involvement should track the
   defensive records of the teams each defender served.

## Methods

Data were extracted from the Soccers football database (`packages/data`) as CSV
snapshots: `player` (identities and positions), `player_match_stat` (one row per
player per match), `matches` (fixture context: date, season, league, home/away,
score, team ids) and `team` (club names).

The analysis runs entirely in Rust inside the notebook: **polars** loads the
CSVs and filters the three players' rows; plain Rust joins match context by
fixture id, derives results and clean sheets, and aggregates per player, season,
competition and club; **plotters** renders figures as inline SVG; `mars_table`
renders result tables.

**Sample.** The unit of analysis is one _appearance_ — a `player_match_stat` row
with `minutes_played > 0` for one of the three named players. Squad-listing rows
with zero minutes are excluded. An appearance contributes its counting
statistics plus the match context needed to derive the team result and whether
the team kept a clean sheet.

**Variables and formulas.**

- _Minutes_ `M` = Σ `minutes_played`; _appearances_ `A` = number of rows.
- Every rate is per 90 minutes: `rate(x) = Σx × 90 / M`, so careers of different
  lengths compare on equal terms.
- _Defensive actions_ = interceptions + duels won; _duel win %_ = duels won /
  (won + lost) × 100.
- _Pass accuracy_ is weighted by pass volume:
  `Σ(pass_accuracy × passes) / Σ passes`.
- _Clean sheets_ and _goals conceded (GA)_ come from the match record: the
  player's `team_id` is matched to the fixture's home/away team id, and the
  opponent's score gives goals conceded. A clean sheet is credited to every
  appearance in a match where the team conceded zero.
- _Defender benchmark_: for each (league, season) pool, every player whose
  `position` contains `BACK` contributes interceptions + duels won and minutes;
  the benchmark rate is the pooled per-90 figure. Each player's benchmark is the
  minutes-weighted average of the pools in which he played.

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
patchier for the earlier years in which these three defenders played most of
their football — and the international matches that made them famous are largely
absent. The coverage cell below reports, for each player, the appearances and
minutes actually recorded, so that every later table can be read against the
sample it describes. For Jamie Carragher and Rio Ferdinand that sample is only a
handful of matches; treat their numbers as illustrations of the recorded games,
not career measures.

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
let wanted = ["John Terry", "Jamie Carragher", "Rio Ferdinand"];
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
    wanted
        .iter()
        .zip(ids.iter())
        .find(|(_, id)| id.as_str() == pid)
        .map(|(n, _)| n.to_string())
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
John Terry -> player_id 17125
Jamie Carragher -> player_id 16552
Rio Ferdinand -> player_id 16446
player-match rows for the three players: 33
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 31 | bench-listed rows skipped: 2 | unresolved matches: 0
  John Terry: 25 appearances
  Jamie Carragher: 3 appearances
  Rio Ferdinand: 3 appearances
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
John Terry -> player_id 17125
Jamie Carragher -> player_id 16552
Rio Ferdinand -> player_id 16446
player-match rows for the three players: 33
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 31 | bench-listed rows skipped: 2 | unresolved matches: 0
  John Terry: 25 appearances
  Jamie Carragher: 3 appearances
  Rio Ferdinand: 3 appearances
```

| player          | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| --------------- | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Jamie Carragher | 3    | 3   | 0     | 0       | 0.00    | 0.3               | 0.9           | 37.5       | 75.7       | 43.3       | 1.86      | 0.0         | 0            | 9   |
| John Terry      | 25   | 23  | 1     | 0       | 0.04    | 1.2               | 0.8           | 63.3       | 91.2       | 42.6       | 0.57      | 3.0         | 6            | 40  |
| Rio Ferdinand   | 3    | 3   | 0     | 0       | 0.00    | 0.7               | 1.0           | 100.0      | 86.2       | 50.7       | 0.00      | 0.0         | 1            | 5   |

### John Terry: match-by-match

```rust

// ---- John Terry: match-by-match record ----
let pname = "John Terry";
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
John Terry -> player_id 17125
Jamie Carragher -> player_id 16552
Rio Ferdinand -> player_id 16446
player-match rows for the three players: 33
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 31 | bench-listed rows skipped: 2 | unresolved matches: 0
  John Terry: 25 appearances
  Jamie Carragher: 3 appearances
  Rio Ferdinand: 3 appearances
```

| player          | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| --------------- | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Jamie Carragher | 3    | 3   | 0     | 0       | 0.00    | 0.3               | 0.9           | 37.5       | 75.7       | 43.3       | 1.86      | 0.0         | 0            | 9   |
| John Terry      | 25   | 23  | 1     | 0       | 0.04    | 1.2               | 0.8           | 63.3       | 91.2       | 42.6       | 0.57      | 3.0         | 6            | 40  |
| Rio Ferdinand   | 3    | 3   | 0     | 0       | 0.00    | 0.7               | 1.0           | 100.0      | 86.2       | 50.7       | 0.00      | 0.0         | 1            | 5   |

| date       | competition    | opponent               | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | -------------- | ---------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2004-02-21 | Premier League | H Arsenal              | 1-2   | L   | 90   | 0   | 2-0       | 87.2   | 3     | 0   |     |
| 2015-08-08 | Premier League | H Swansea City         | 2-2   | D   | 90   | 0   | 1-1       | 94.4   | 1     | 1   |     |
| 2015-08-16 | Premier League | A Manchester City      | 0-3   | L   | 45   | 0   | 0-0       | 100.0  | 0     | 0   |     |
| 2015-08-23 | Premier League | A West Bromwich Albion | 3-2   | W   | 60   | 0   | 1-0       | 90.0   | 1     | 0   |     |
| 2015-09-12 | Premier League | A Everton              | 1-3   | L   | 90   | 2   | 0-0       | 93.4   | 0     | 0   |     |
| 2015-10-03 | Premier League | H Southampton          | 1-3   | L   | 90   | 3   | 0-1       | 80.4   | 0     | 0   |     |
| 2015-10-17 | Premier League | H Aston Villa          | 2-0   | W   | 90   | 0   | 1-0       | 91.9   | 0     | 0   | CS  |
| 2015-10-24 | Premier League | A West Ham United      | 1-2   | L   | 90   | 1   | 1-2       | 87.0   | 0     | 1   |     |
| 2015-10-31 | Premier League | H Liverpool            | 1-3   | L   | 90   | 0   | 0-1       | 94.7   | 0     | 0   |     |
| 2015-11-07 | Premier League | A Stoke City           | 0-1   | L   | 76   | 1   | 0-1       | 95.2   | 0     | 0   |     |
| 2015-11-21 | Premier League | H Norwich City         | 1-0   | W   | 90   | 1   | 1-0       | 80.0   | 0     | 0   | CS  |
| 2015-12-14 | Premier League | A Leicester City       | 1-2   | L   | 52   | 1   | 0-0       | 86.7   | 1     | 0   |     |
| 2015-12-19 | Premier League | H Sunderland           | 3-1   | W   | 90   | 1   | 0-1       | 93.6   | 0     | 0   |     |
| 2015-12-26 | Premier League | H Watford              | 2-2   | D   | 90   | 0   | 2-0       | 91.7   | 0     | 0   |     |
| 2015-12-28 | Premier League | A Manchester United    | 0-0   | D   | 90   | 1   | 2-0       | 93.3   | 0     | 0   | CS  |
| 2016-01-03 | Premier League | A Crystal Palace       | 3-0   | W   | 90   | 1   | 1-0       | 93.0   | 1     | 0   | CS  |
| 2016-01-13 | Premier League | H West Bromwich Albion | 2-2   | D   | 90   | 1   | 0-0       | 94.1   | 0     | 0   |     |
| 2016-01-16 | Premier League | H Everton              | 3-3   | D   | 90   | 4   | 1-1       | 95.0   | 0     | 1   |     |
| 2016-01-24 | Premier League | A Arsenal              | 1-0   | W   | 90   | 1   | 1-0       | 93.8   | 0     | 0   | CS  |
| 2016-02-03 | Premier League | A Watford              | 0-0   | D   | 90   | 4   | 2-2       | 96.3   | 1     | 0   | CS  |
| 2016-02-07 | Premier League | H Manchester United    | 1-1   | D   | 90   | 1   | 1-0       | 85.7   | 0     | 0   |     |
| 2016-02-13 | Premier League | H Newcastle United     | 5-1   | W   | 37   | 0   | 0-0       | 100.0  | 0     | 0   |     |
| 2016-03-19 | Premier League | H West Ham United      | 2-2   | D   | 90   | 0   | 1-1       | 90.9   | 3     | 0   |     |
| 2016-05-02 | Premier League | H Tottenham Hotspur    | 2-2   | D   | 90   | 1   | 0-0       | 94.4   | 0     | 0   |     |
| 2016-05-07 | Premier League | A Sunderland           | 2-3   | L   | 90   | 3   | 1-0       | 91.4   | 2     | 0   |     |

### John Terry: season-by-season

```rust

// ---- John Terry: season-by-season defensive record ----
let pname = "John Terry";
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
John Terry -> player_id 17125
Jamie Carragher -> player_id 16552
Rio Ferdinand -> player_id 16446
player-match rows for the three players: 33
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 31 | bench-listed rows skipped: 2 | unresolved matches: 0
  John Terry: 25 appearances
  Jamie Carragher: 3 appearances
  Rio Ferdinand: 3 appearances
```

| player          | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| --------------- | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Jamie Carragher | 3    | 3   | 0     | 0       | 0.00    | 0.3               | 0.9           | 37.5       | 75.7       | 43.3       | 1.86      | 0.0         | 0            | 9   |
| John Terry      | 25   | 23  | 1     | 0       | 0.04    | 1.2               | 0.8           | 63.3       | 91.2       | 42.6       | 0.57      | 3.0         | 6            | 40  |
| Rio Ferdinand   | 3    | 3   | 0     | 0       | 0.00    | 0.7               | 1.0           | 100.0      | 86.2       | 50.7       | 0.00      | 0.0         | 1            | 5   |

| date       | competition    | opponent               | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | -------------- | ---------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2004-02-21 | Premier League | H Arsenal              | 1-2   | L   | 90   | 0   | 2-0       | 87.2   | 3     | 0   |     |
| 2015-08-08 | Premier League | H Swansea City         | 2-2   | D   | 90   | 0   | 1-1       | 94.4   | 1     | 1   |     |
| 2015-08-16 | Premier League | A Manchester City      | 0-3   | L   | 45   | 0   | 0-0       | 100.0  | 0     | 0   |     |
| 2015-08-23 | Premier League | A West Bromwich Albion | 3-2   | W   | 60   | 0   | 1-0       | 90.0   | 1     | 0   |     |
| 2015-09-12 | Premier League | A Everton              | 1-3   | L   | 90   | 2   | 0-0       | 93.4   | 0     | 0   |     |
| 2015-10-03 | Premier League | H Southampton          | 1-3   | L   | 90   | 3   | 0-1       | 80.4   | 0     | 0   |     |
| 2015-10-17 | Premier League | H Aston Villa          | 2-0   | W   | 90   | 0   | 1-0       | 91.9   | 0     | 0   | CS  |
| 2015-10-24 | Premier League | A West Ham United      | 1-2   | L   | 90   | 1   | 1-2       | 87.0   | 0     | 1   |     |
| 2015-10-31 | Premier League | H Liverpool            | 1-3   | L   | 90   | 0   | 0-1       | 94.7   | 0     | 0   |     |
| 2015-11-07 | Premier League | A Stoke City           | 0-1   | L   | 76   | 1   | 0-1       | 95.2   | 0     | 0   |     |
| 2015-11-21 | Premier League | H Norwich City         | 1-0   | W   | 90   | 1   | 1-0       | 80.0   | 0     | 0   | CS  |
| 2015-12-14 | Premier League | A Leicester City       | 1-2   | L   | 52   | 1   | 0-0       | 86.7   | 1     | 0   |     |
| 2015-12-19 | Premier League | H Sunderland           | 3-1   | W   | 90   | 1   | 0-1       | 93.6   | 0     | 0   |     |
| 2015-12-26 | Premier League | H Watford              | 2-2   | D   | 90   | 0   | 2-0       | 91.7   | 0     | 0   |     |
| 2015-12-28 | Premier League | A Manchester United    | 0-0   | D   | 90   | 1   | 2-0       | 93.3   | 0     | 0   | CS  |
| 2016-01-03 | Premier League | A Crystal Palace       | 3-0   | W   | 90   | 1   | 1-0       | 93.0   | 1     | 0   | CS  |
| 2016-01-13 | Premier League | H West Bromwich Albion | 2-2   | D   | 90   | 1   | 0-0       | 94.1   | 0     | 0   |     |
| 2016-01-16 | Premier League | H Everton              | 3-3   | D   | 90   | 4   | 1-1       | 95.0   | 0     | 1   |     |
| 2016-01-24 | Premier League | A Arsenal              | 1-0   | W   | 90   | 1   | 1-0       | 93.8   | 0     | 0   | CS  |
| 2016-02-03 | Premier League | A Watford              | 0-0   | D   | 90   | 4   | 2-2       | 96.3   | 1     | 0   | CS  |
| 2016-02-07 | Premier League | H Manchester United    | 1-1   | D   | 90   | 1   | 1-0       | 85.7   | 0     | 0   |     |
| 2016-02-13 | Premier League | H Newcastle United     | 5-1   | W   | 37   | 0   | 0-0       | 100.0  | 0     | 0   |     |
| 2016-03-19 | Premier League | H West Ham United      | 2-2   | D   | 90   | 0   | 1-1       | 90.9   | 3     | 0   |     |
| 2016-05-02 | Premier League | H Tottenham Hotspur    | 2-2   | D   | 90   | 1   | 0-0       | 94.4   | 0     | 0   |     |
| 2016-05-07 | Premier League | A Sunderland           | 2-3   | L   | 90   | 3   | 1-0       | 91.4   | 2     | 0   |     |

| season | competition    | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | -------------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2003   | Premier League | 1    | 1   | 0.0     | 2.0           | 100.0      | 87.2       | 47.0       | 3.00      | 0   | 2   |
| 2015   | Premier League | 24   | 22  | 1.2     | 0.8           | 60.7       | 91.4       | 42.4       | 0.45      | 6   | 38  |

### John Terry: competitions

```rust

// ---- John Terry: output by competition ----
let pname = "John Terry";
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
John Terry -> player_id 17125
Jamie Carragher -> player_id 16552
Rio Ferdinand -> player_id 16446
player-match rows for the three players: 33
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 31 | bench-listed rows skipped: 2 | unresolved matches: 0
  John Terry: 25 appearances
  Jamie Carragher: 3 appearances
  Rio Ferdinand: 3 appearances
```

| player          | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| --------------- | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Jamie Carragher | 3    | 3   | 0     | 0       | 0.00    | 0.3               | 0.9           | 37.5       | 75.7       | 43.3       | 1.86      | 0.0         | 0            | 9   |
| John Terry      | 25   | 23  | 1     | 0       | 0.04    | 1.2               | 0.8           | 63.3       | 91.2       | 42.6       | 0.57      | 3.0         | 6            | 40  |
| Rio Ferdinand   | 3    | 3   | 0     | 0       | 0.00    | 0.7               | 1.0           | 100.0      | 86.2       | 50.7       | 0.00      | 0.0         | 1            | 5   |

| date       | competition    | opponent               | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | -------------- | ---------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2004-02-21 | Premier League | H Arsenal              | 1-2   | L   | 90   | 0   | 2-0       | 87.2   | 3     | 0   |     |
| 2015-08-08 | Premier League | H Swansea City         | 2-2   | D   | 90   | 0   | 1-1       | 94.4   | 1     | 1   |     |
| 2015-08-16 | Premier League | A Manchester City      | 0-3   | L   | 45   | 0   | 0-0       | 100.0  | 0     | 0   |     |
| 2015-08-23 | Premier League | A West Bromwich Albion | 3-2   | W   | 60   | 0   | 1-0       | 90.0   | 1     | 0   |     |
| 2015-09-12 | Premier League | A Everton              | 1-3   | L   | 90   | 2   | 0-0       | 93.4   | 0     | 0   |     |
| 2015-10-03 | Premier League | H Southampton          | 1-3   | L   | 90   | 3   | 0-1       | 80.4   | 0     | 0   |     |
| 2015-10-17 | Premier League | H Aston Villa          | 2-0   | W   | 90   | 0   | 1-0       | 91.9   | 0     | 0   | CS  |
| 2015-10-24 | Premier League | A West Ham United      | 1-2   | L   | 90   | 1   | 1-2       | 87.0   | 0     | 1   |     |
| 2015-10-31 | Premier League | H Liverpool            | 1-3   | L   | 90   | 0   | 0-1       | 94.7   | 0     | 0   |     |
| 2015-11-07 | Premier League | A Stoke City           | 0-1   | L   | 76   | 1   | 0-1       | 95.2   | 0     | 0   |     |
| 2015-11-21 | Premier League | H Norwich City         | 1-0   | W   | 90   | 1   | 1-0       | 80.0   | 0     | 0   | CS  |
| 2015-12-14 | Premier League | A Leicester City       | 1-2   | L   | 52   | 1   | 0-0       | 86.7   | 1     | 0   |     |
| 2015-12-19 | Premier League | H Sunderland           | 3-1   | W   | 90   | 1   | 0-1       | 93.6   | 0     | 0   |     |
| 2015-12-26 | Premier League | H Watford              | 2-2   | D   | 90   | 0   | 2-0       | 91.7   | 0     | 0   |     |
| 2015-12-28 | Premier League | A Manchester United    | 0-0   | D   | 90   | 1   | 2-0       | 93.3   | 0     | 0   | CS  |
| 2016-01-03 | Premier League | A Crystal Palace       | 3-0   | W   | 90   | 1   | 1-0       | 93.0   | 1     | 0   | CS  |
| 2016-01-13 | Premier League | H West Bromwich Albion | 2-2   | D   | 90   | 1   | 0-0       | 94.1   | 0     | 0   |     |
| 2016-01-16 | Premier League | H Everton              | 3-3   | D   | 90   | 4   | 1-1       | 95.0   | 0     | 1   |     |
| 2016-01-24 | Premier League | A Arsenal              | 1-0   | W   | 90   | 1   | 1-0       | 93.8   | 0     | 0   | CS  |
| 2016-02-03 | Premier League | A Watford              | 0-0   | D   | 90   | 4   | 2-2       | 96.3   | 1     | 0   | CS  |
| 2016-02-07 | Premier League | H Manchester United    | 1-1   | D   | 90   | 1   | 1-0       | 85.7   | 0     | 0   |     |
| 2016-02-13 | Premier League | H Newcastle United     | 5-1   | W   | 37   | 0   | 0-0       | 100.0  | 0     | 0   |     |
| 2016-03-19 | Premier League | H West Ham United      | 2-2   | D   | 90   | 0   | 1-1       | 90.9   | 3     | 0   |     |
| 2016-05-02 | Premier League | H Tottenham Hotspur    | 2-2   | D   | 90   | 1   | 0-0       | 94.4   | 0     | 0   |     |
| 2016-05-07 | Premier League | A Sunderland           | 2-3   | L   | 90   | 3   | 1-0       | 91.4   | 2     | 0   |     |

| season | competition    | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | -------------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2003   | Premier League | 1    | 1   | 0.0     | 2.0           | 100.0      | 87.2       | 47.0       | 3.00      | 0   | 2   |
| 2015   | Premier League | 24   | 22  | 1.2     | 0.8           | 60.7       | 91.4       | 42.4       | 0.45      | 6   | 38  |

| competition    | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| -------------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Premier League | 25   | 23  | 1.2     | 0.8           | 63.3       | 91.2       | 6   | 40  |

### John Terry: clubs

```rust

// ---- John Terry: clubs ----
let pname = "John Terry";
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
John Terry -> player_id 17125
Jamie Carragher -> player_id 16552
Rio Ferdinand -> player_id 16446
player-match rows for the three players: 33
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 31 | bench-listed rows skipped: 2 | unresolved matches: 0
  John Terry: 25 appearances
  Jamie Carragher: 3 appearances
  Rio Ferdinand: 3 appearances
```

| player          | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| --------------- | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Jamie Carragher | 3    | 3   | 0     | 0       | 0.00    | 0.3               | 0.9           | 37.5       | 75.7       | 43.3       | 1.86      | 0.0         | 0            | 9   |
| John Terry      | 25   | 23  | 1     | 0       | 0.04    | 1.2               | 0.8           | 63.3       | 91.2       | 42.6       | 0.57      | 3.0         | 6            | 40  |
| Rio Ferdinand   | 3    | 3   | 0     | 0       | 0.00    | 0.7               | 1.0           | 100.0      | 86.2       | 50.7       | 0.00      | 0.0         | 1            | 5   |

| date       | competition    | opponent               | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | -------------- | ---------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2004-02-21 | Premier League | H Arsenal              | 1-2   | L   | 90   | 0   | 2-0       | 87.2   | 3     | 0   |     |
| 2015-08-08 | Premier League | H Swansea City         | 2-2   | D   | 90   | 0   | 1-1       | 94.4   | 1     | 1   |     |
| 2015-08-16 | Premier League | A Manchester City      | 0-3   | L   | 45   | 0   | 0-0       | 100.0  | 0     | 0   |     |
| 2015-08-23 | Premier League | A West Bromwich Albion | 3-2   | W   | 60   | 0   | 1-0       | 90.0   | 1     | 0   |     |
| 2015-09-12 | Premier League | A Everton              | 1-3   | L   | 90   | 2   | 0-0       | 93.4   | 0     | 0   |     |
| 2015-10-03 | Premier League | H Southampton          | 1-3   | L   | 90   | 3   | 0-1       | 80.4   | 0     | 0   |     |
| 2015-10-17 | Premier League | H Aston Villa          | 2-0   | W   | 90   | 0   | 1-0       | 91.9   | 0     | 0   | CS  |
| 2015-10-24 | Premier League | A West Ham United      | 1-2   | L   | 90   | 1   | 1-2       | 87.0   | 0     | 1   |     |
| 2015-10-31 | Premier League | H Liverpool            | 1-3   | L   | 90   | 0   | 0-1       | 94.7   | 0     | 0   |     |
| 2015-11-07 | Premier League | A Stoke City           | 0-1   | L   | 76   | 1   | 0-1       | 95.2   | 0     | 0   |     |
| 2015-11-21 | Premier League | H Norwich City         | 1-0   | W   | 90   | 1   | 1-0       | 80.0   | 0     | 0   | CS  |
| 2015-12-14 | Premier League | A Leicester City       | 1-2   | L   | 52   | 1   | 0-0       | 86.7   | 1     | 0   |     |
| 2015-12-19 | Premier League | H Sunderland           | 3-1   | W   | 90   | 1   | 0-1       | 93.6   | 0     | 0   |     |
| 2015-12-26 | Premier League | H Watford              | 2-2   | D   | 90   | 0   | 2-0       | 91.7   | 0     | 0   |     |
| 2015-12-28 | Premier League | A Manchester United    | 0-0   | D   | 90   | 1   | 2-0       | 93.3   | 0     | 0   | CS  |
| 2016-01-03 | Premier League | A Crystal Palace       | 3-0   | W   | 90   | 1   | 1-0       | 93.0   | 1     | 0   | CS  |
| 2016-01-13 | Premier League | H West Bromwich Albion | 2-2   | D   | 90   | 1   | 0-0       | 94.1   | 0     | 0   |     |
| 2016-01-16 | Premier League | H Everton              | 3-3   | D   | 90   | 4   | 1-1       | 95.0   | 0     | 1   |     |
| 2016-01-24 | Premier League | A Arsenal              | 1-0   | W   | 90   | 1   | 1-0       | 93.8   | 0     | 0   | CS  |
| 2016-02-03 | Premier League | A Watford              | 0-0   | D   | 90   | 4   | 2-2       | 96.3   | 1     | 0   | CS  |
| 2016-02-07 | Premier League | H Manchester United    | 1-1   | D   | 90   | 1   | 1-0       | 85.7   | 0     | 0   |     |
| 2016-02-13 | Premier League | H Newcastle United     | 5-1   | W   | 37   | 0   | 0-0       | 100.0  | 0     | 0   |     |
| 2016-03-19 | Premier League | H West Ham United      | 2-2   | D   | 90   | 0   | 1-1       | 90.9   | 3     | 0   |     |
| 2016-05-02 | Premier League | H Tottenham Hotspur    | 2-2   | D   | 90   | 1   | 0-0       | 94.4   | 0     | 0   |     |
| 2016-05-07 | Premier League | A Sunderland           | 2-3   | L   | 90   | 3   | 1-0       | 91.4   | 2     | 0   |     |

| season | competition    | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | -------------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2003   | Premier League | 1    | 1   | 0.0     | 2.0           | 100.0      | 87.2       | 47.0       | 3.00      | 0   | 2   |
| 2015   | Premier League | 24   | 22  | 1.2     | 0.8           | 60.7       | 91.4       | 42.4       | 0.45      | 6   | 38  |

| competition    | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| -------------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Premier League | 25   | 23  | 1.2     | 0.8           | 63.3       | 91.2       | 6   | 40  |

| club    | apps | 90s | INT /90 | duels won /90 | pass acc % | CS  |
| ------- | ---- | --- | ------- | ------------- | ---------- | --- |
| Chelsea | 25   | 23  | 1.2     | 0.8           | 91.2       | 6   |

### Head-to-head: the three defenders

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
John Terry -> player_id 17125
Jamie Carragher -> player_id 16552
Rio Ferdinand -> player_id 16446
player-match rows for the three players: 33
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 31 | bench-listed rows skipped: 2 | unresolved matches: 0
  John Terry: 25 appearances
  Jamie Carragher: 3 appearances
  Rio Ferdinand: 3 appearances
```

| player          | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| --------------- | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Jamie Carragher | 3    | 3   | 0     | 0       | 0.00    | 0.3               | 0.9           | 37.5       | 75.7       | 43.3       | 1.86      | 0.0         | 0            | 9   |
| John Terry      | 25   | 23  | 1     | 0       | 0.04    | 1.2               | 0.8           | 63.3       | 91.2       | 42.6       | 0.57      | 3.0         | 6            | 40  |
| Rio Ferdinand   | 3    | 3   | 0     | 0       | 0.00    | 0.7               | 1.0           | 100.0      | 86.2       | 50.7       | 0.00      | 0.0         | 1            | 5   |

| date       | competition    | opponent               | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | -------------- | ---------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2004-02-21 | Premier League | H Arsenal              | 1-2   | L   | 90   | 0   | 2-0       | 87.2   | 3     | 0   |     |
| 2015-08-08 | Premier League | H Swansea City         | 2-2   | D   | 90   | 0   | 1-1       | 94.4   | 1     | 1   |     |
| 2015-08-16 | Premier League | A Manchester City      | 0-3   | L   | 45   | 0   | 0-0       | 100.0  | 0     | 0   |     |
| 2015-08-23 | Premier League | A West Bromwich Albion | 3-2   | W   | 60   | 0   | 1-0       | 90.0   | 1     | 0   |     |
| 2015-09-12 | Premier League | A Everton              | 1-3   | L   | 90   | 2   | 0-0       | 93.4   | 0     | 0   |     |
| 2015-10-03 | Premier League | H Southampton          | 1-3   | L   | 90   | 3   | 0-1       | 80.4   | 0     | 0   |     |
| 2015-10-17 | Premier League | H Aston Villa          | 2-0   | W   | 90   | 0   | 1-0       | 91.9   | 0     | 0   | CS  |
| 2015-10-24 | Premier League | A West Ham United      | 1-2   | L   | 90   | 1   | 1-2       | 87.0   | 0     | 1   |     |
| 2015-10-31 | Premier League | H Liverpool            | 1-3   | L   | 90   | 0   | 0-1       | 94.7   | 0     | 0   |     |
| 2015-11-07 | Premier League | A Stoke City           | 0-1   | L   | 76   | 1   | 0-1       | 95.2   | 0     | 0   |     |
| 2015-11-21 | Premier League | H Norwich City         | 1-0   | W   | 90   | 1   | 1-0       | 80.0   | 0     | 0   | CS  |
| 2015-12-14 | Premier League | A Leicester City       | 1-2   | L   | 52   | 1   | 0-0       | 86.7   | 1     | 0   |     |
| 2015-12-19 | Premier League | H Sunderland           | 3-1   | W   | 90   | 1   | 0-1       | 93.6   | 0     | 0   |     |
| 2015-12-26 | Premier League | H Watford              | 2-2   | D   | 90   | 0   | 2-0       | 91.7   | 0     | 0   |     |
| 2015-12-28 | Premier League | A Manchester United    | 0-0   | D   | 90   | 1   | 2-0       | 93.3   | 0     | 0   | CS  |
| 2016-01-03 | Premier League | A Crystal Palace       | 3-0   | W   | 90   | 1   | 1-0       | 93.0   | 1     | 0   | CS  |
| 2016-01-13 | Premier League | H West Bromwich Albion | 2-2   | D   | 90   | 1   | 0-0       | 94.1   | 0     | 0   |     |
| 2016-01-16 | Premier League | H Everton              | 3-3   | D   | 90   | 4   | 1-1       | 95.0   | 0     | 1   |     |
| 2016-01-24 | Premier League | A Arsenal              | 1-0   | W   | 90   | 1   | 1-0       | 93.8   | 0     | 0   | CS  |
| 2016-02-03 | Premier League | A Watford              | 0-0   | D   | 90   | 4   | 2-2       | 96.3   | 1     | 0   | CS  |
| 2016-02-07 | Premier League | H Manchester United    | 1-1   | D   | 90   | 1   | 1-0       | 85.7   | 0     | 0   |     |
| 2016-02-13 | Premier League | H Newcastle United     | 5-1   | W   | 37   | 0   | 0-0       | 100.0  | 0     | 0   |     |
| 2016-03-19 | Premier League | H West Ham United      | 2-2   | D   | 90   | 0   | 1-1       | 90.9   | 3     | 0   |     |
| 2016-05-02 | Premier League | H Tottenham Hotspur    | 2-2   | D   | 90   | 1   | 0-0       | 94.4   | 0     | 0   |     |
| 2016-05-07 | Premier League | A Sunderland           | 2-3   | L   | 90   | 3   | 1-0       | 91.4   | 2     | 0   |     |

| season | competition    | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | -------------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2003   | Premier League | 1    | 1   | 0.0     | 2.0           | 100.0      | 87.2       | 47.0       | 3.00      | 0   | 2   |
| 2015   | Premier League | 24   | 22  | 1.2     | 0.8           | 60.7       | 91.4       | 42.4       | 0.45      | 6   | 38  |

| competition    | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| -------------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Premier League | 25   | 23  | 1.2     | 0.8           | 63.3       | 91.2       | 6   | 40  |

| club    | apps | 90s | INT /90 | duels won /90 | pass acc % | CS  |
| ------- | ---- | --- | ------- | ------------- | ---------- | --- |
| Chelsea | 25   | 23  | 1.2     | 0.8           | 91.2       | 6   |

| player          | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | CS  | GA  |
| --------------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | --- | --- |
| Jamie Carragher | 3    | 3   | 0.3     | 0.9           | 37.5       | 75.7       | 43.3       | 1.86      | 0.0         | 0   | 9   |
| John Terry      | 25   | 23  | 1.2     | 0.8           | 63.3       | 91.2       | 42.6       | 0.57      | 3.0         | 6   | 40  |
| Rio Ferdinand   | 3    | 3   | 0.7     | 1.0           | 100.0      | 86.2       | 50.7       | 0.00      | 0.0         | 1   | 5   |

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
John Terry -> player_id 17125
Jamie Carragher -> player_id 16552
Rio Ferdinand -> player_id 16446
player-match rows for the three players: 33
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 31 | bench-listed rows skipped: 2 | unresolved matches: 0
  John Terry: 25 appearances
  Jamie Carragher: 3 appearances
  Rio Ferdinand: 3 appearances
defender-position players in master table: 2892
league-season defender pools: 80
```

| player          | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| --------------- | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Jamie Carragher | 3    | 3   | 0     | 0       | 0.00    | 0.3               | 0.9           | 37.5       | 75.7       | 43.3       | 1.86      | 0.0         | 0            | 9   |
| John Terry      | 25   | 23  | 1     | 0       | 0.04    | 1.2               | 0.8           | 63.3       | 91.2       | 42.6       | 0.57      | 3.0         | 6            | 40  |
| Rio Ferdinand   | 3    | 3   | 0     | 0       | 0.00    | 0.7               | 1.0           | 100.0      | 86.2       | 50.7       | 0.00      | 0.0         | 1            | 5   |

| date       | competition    | opponent               | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | -------------- | ---------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2004-02-21 | Premier League | H Arsenal              | 1-2   | L   | 90   | 0   | 2-0       | 87.2   | 3     | 0   |     |
| 2015-08-08 | Premier League | H Swansea City         | 2-2   | D   | 90   | 0   | 1-1       | 94.4   | 1     | 1   |     |
| 2015-08-16 | Premier League | A Manchester City      | 0-3   | L   | 45   | 0   | 0-0       | 100.0  | 0     | 0   |     |
| 2015-08-23 | Premier League | A West Bromwich Albion | 3-2   | W   | 60   | 0   | 1-0       | 90.0   | 1     | 0   |     |
| 2015-09-12 | Premier League | A Everton              | 1-3   | L   | 90   | 2   | 0-0       | 93.4   | 0     | 0   |     |
| 2015-10-03 | Premier League | H Southampton          | 1-3   | L   | 90   | 3   | 0-1       | 80.4   | 0     | 0   |     |
| 2015-10-17 | Premier League | H Aston Villa          | 2-0   | W   | 90   | 0   | 1-0       | 91.9   | 0     | 0   | CS  |
| 2015-10-24 | Premier League | A West Ham United      | 1-2   | L   | 90   | 1   | 1-2       | 87.0   | 0     | 1   |     |
| 2015-10-31 | Premier League | H Liverpool            | 1-3   | L   | 90   | 0   | 0-1       | 94.7   | 0     | 0   |     |
| 2015-11-07 | Premier League | A Stoke City           | 0-1   | L   | 76   | 1   | 0-1       | 95.2   | 0     | 0   |     |
| 2015-11-21 | Premier League | H Norwich City         | 1-0   | W   | 90   | 1   | 1-0       | 80.0   | 0     | 0   | CS  |
| 2015-12-14 | Premier League | A Leicester City       | 1-2   | L   | 52   | 1   | 0-0       | 86.7   | 1     | 0   |     |
| 2015-12-19 | Premier League | H Sunderland           | 3-1   | W   | 90   | 1   | 0-1       | 93.6   | 0     | 0   |     |
| 2015-12-26 | Premier League | H Watford              | 2-2   | D   | 90   | 0   | 2-0       | 91.7   | 0     | 0   |     |
| 2015-12-28 | Premier League | A Manchester United    | 0-0   | D   | 90   | 1   | 2-0       | 93.3   | 0     | 0   | CS  |
| 2016-01-03 | Premier League | A Crystal Palace       | 3-0   | W   | 90   | 1   | 1-0       | 93.0   | 1     | 0   | CS  |
| 2016-01-13 | Premier League | H West Bromwich Albion | 2-2   | D   | 90   | 1   | 0-0       | 94.1   | 0     | 0   |     |
| 2016-01-16 | Premier League | H Everton              | 3-3   | D   | 90   | 4   | 1-1       | 95.0   | 0     | 1   |     |
| 2016-01-24 | Premier League | A Arsenal              | 1-0   | W   | 90   | 1   | 1-0       | 93.8   | 0     | 0   | CS  |
| 2016-02-03 | Premier League | A Watford              | 0-0   | D   | 90   | 4   | 2-2       | 96.3   | 1     | 0   | CS  |
| 2016-02-07 | Premier League | H Manchester United    | 1-1   | D   | 90   | 1   | 1-0       | 85.7   | 0     | 0   |     |
| 2016-02-13 | Premier League | H Newcastle United     | 5-1   | W   | 37   | 0   | 0-0       | 100.0  | 0     | 0   |     |
| 2016-03-19 | Premier League | H West Ham United      | 2-2   | D   | 90   | 0   | 1-1       | 90.9   | 3     | 0   |     |
| 2016-05-02 | Premier League | H Tottenham Hotspur    | 2-2   | D   | 90   | 1   | 0-0       | 94.4   | 0     | 0   |     |
| 2016-05-07 | Premier League | A Sunderland           | 2-3   | L   | 90   | 3   | 1-0       | 91.4   | 2     | 0   |     |

| season | competition    | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | -------------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2003   | Premier League | 1    | 1   | 0.0     | 2.0           | 100.0      | 87.2       | 47.0       | 3.00      | 0   | 2   |
| 2015   | Premier League | 24   | 22  | 1.2     | 0.8           | 60.7       | 91.4       | 42.4       | 0.45      | 6   | 38  |

| competition    | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| -------------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Premier League | 25   | 23  | 1.2     | 0.8           | 63.3       | 91.2       | 6   | 40  |

| club    | apps | 90s | INT /90 | duels won /90 | pass acc % | CS  |
| ------- | ---- | --- | ------- | ------------- | ---------- | --- |
| Chelsea | 25   | 23  | 1.2     | 0.8           | 91.2       | 6   |

| player          | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | CS  | GA  |
| --------------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | --- | --- |
| Jamie Carragher | 3    | 3   | 0.3     | 0.9           | 37.5       | 75.7       | 43.3       | 1.86      | 0.0         | 0   | 9   |
| John Terry      | 25   | 23  | 1.2     | 0.8           | 63.3       | 91.2       | 42.6       | 0.57      | 3.0         | 6   | 40  |
| Rio Ferdinand   | 3    | 3   | 0.7     | 1.0           | 100.0      | 86.2       | 50.7       | 0.00      | 0.0         | 1   | 5   |

| player          | apps | INT + duels won /90 | defender avg /90 | diff  |
| --------------- | ---- | ------------------- | ---------------- | ----- |
| Jamie Carragher | 3    | 1.24                | 2.43             | -1.20 |
| John Terry      | 25   | 2.00                | 2.52             | -0.52 |
| Rio Ferdinand   | 3    | 1.67                | 2.37             | -0.70 |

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
John Terry -> player_id 17125
Jamie Carragher -> player_id 16552
Rio Ferdinand -> player_id 16446
player-match rows for the three players: 33
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 31 | bench-listed rows skipped: 2 | unresolved matches: 0
  John Terry: 25 appearances
  Jamie Carragher: 3 appearances
  Rio Ferdinand: 3 appearances
defender-position players in master table: 2892
league-season defender pools: 80
```

| player          | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| --------------- | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Jamie Carragher | 3    | 3   | 0     | 0       | 0.00    | 0.3               | 0.9           | 37.5       | 75.7       | 43.3       | 1.86      | 0.0         | 0            | 9   |
| John Terry      | 25   | 23  | 1     | 0       | 0.04    | 1.2               | 0.8           | 63.3       | 91.2       | 42.6       | 0.57      | 3.0         | 6            | 40  |
| Rio Ferdinand   | 3    | 3   | 0     | 0       | 0.00    | 0.7               | 1.0           | 100.0      | 86.2       | 50.7       | 0.00      | 0.0         | 1            | 5   |

| date       | competition    | opponent               | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | -------------- | ---------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2004-02-21 | Premier League | H Arsenal              | 1-2   | L   | 90   | 0   | 2-0       | 87.2   | 3     | 0   |     |
| 2015-08-08 | Premier League | H Swansea City         | 2-2   | D   | 90   | 0   | 1-1       | 94.4   | 1     | 1   |     |
| 2015-08-16 | Premier League | A Manchester City      | 0-3   | L   | 45   | 0   | 0-0       | 100.0  | 0     | 0   |     |
| 2015-08-23 | Premier League | A West Bromwich Albion | 3-2   | W   | 60   | 0   | 1-0       | 90.0   | 1     | 0   |     |
| 2015-09-12 | Premier League | A Everton              | 1-3   | L   | 90   | 2   | 0-0       | 93.4   | 0     | 0   |     |
| 2015-10-03 | Premier League | H Southampton          | 1-3   | L   | 90   | 3   | 0-1       | 80.4   | 0     | 0   |     |
| 2015-10-17 | Premier League | H Aston Villa          | 2-0   | W   | 90   | 0   | 1-0       | 91.9   | 0     | 0   | CS  |
| 2015-10-24 | Premier League | A West Ham United      | 1-2   | L   | 90   | 1   | 1-2       | 87.0   | 0     | 1   |     |
| 2015-10-31 | Premier League | H Liverpool            | 1-3   | L   | 90   | 0   | 0-1       | 94.7   | 0     | 0   |     |
| 2015-11-07 | Premier League | A Stoke City           | 0-1   | L   | 76   | 1   | 0-1       | 95.2   | 0     | 0   |     |
| 2015-11-21 | Premier League | H Norwich City         | 1-0   | W   | 90   | 1   | 1-0       | 80.0   | 0     | 0   | CS  |
| 2015-12-14 | Premier League | A Leicester City       | 1-2   | L   | 52   | 1   | 0-0       | 86.7   | 1     | 0   |     |
| 2015-12-19 | Premier League | H Sunderland           | 3-1   | W   | 90   | 1   | 0-1       | 93.6   | 0     | 0   |     |
| 2015-12-26 | Premier League | H Watford              | 2-2   | D   | 90   | 0   | 2-0       | 91.7   | 0     | 0   |     |
| 2015-12-28 | Premier League | A Manchester United    | 0-0   | D   | 90   | 1   | 2-0       | 93.3   | 0     | 0   | CS  |
| 2016-01-03 | Premier League | A Crystal Palace       | 3-0   | W   | 90   | 1   | 1-0       | 93.0   | 1     | 0   | CS  |
| 2016-01-13 | Premier League | H West Bromwich Albion | 2-2   | D   | 90   | 1   | 0-0       | 94.1   | 0     | 0   |     |
| 2016-01-16 | Premier League | H Everton              | 3-3   | D   | 90   | 4   | 1-1       | 95.0   | 0     | 1   |     |
| 2016-01-24 | Premier League | A Arsenal              | 1-0   | W   | 90   | 1   | 1-0       | 93.8   | 0     | 0   | CS  |
| 2016-02-03 | Premier League | A Watford              | 0-0   | D   | 90   | 4   | 2-2       | 96.3   | 1     | 0   | CS  |
| 2016-02-07 | Premier League | H Manchester United    | 1-1   | D   | 90   | 1   | 1-0       | 85.7   | 0     | 0   |     |
| 2016-02-13 | Premier League | H Newcastle United     | 5-1   | W   | 37   | 0   | 0-0       | 100.0  | 0     | 0   |     |
| 2016-03-19 | Premier League | H West Ham United      | 2-2   | D   | 90   | 0   | 1-1       | 90.9   | 3     | 0   |     |
| 2016-05-02 | Premier League | H Tottenham Hotspur    | 2-2   | D   | 90   | 1   | 0-0       | 94.4   | 0     | 0   |     |
| 2016-05-07 | Premier League | A Sunderland           | 2-3   | L   | 90   | 3   | 1-0       | 91.4   | 2     | 0   |     |

| season | competition    | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | -------------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2003   | Premier League | 1    | 1   | 0.0     | 2.0           | 100.0      | 87.2       | 47.0       | 3.00      | 0   | 2   |
| 2015   | Premier League | 24   | 22  | 1.2     | 0.8           | 60.7       | 91.4       | 42.4       | 0.45      | 6   | 38  |

| competition    | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| -------------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Premier League | 25   | 23  | 1.2     | 0.8           | 63.3       | 91.2       | 6   | 40  |

| club    | apps | 90s | INT /90 | duels won /90 | pass acc % | CS  |
| ------- | ---- | --- | ------- | ------------- | ---------- | --- |
| Chelsea | 25   | 23  | 1.2     | 0.8           | 91.2       | 6   |

| player          | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | CS  | GA  |
| --------------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | --- | --- |
| Jamie Carragher | 3    | 3   | 0.3     | 0.9           | 37.5       | 75.7       | 43.3       | 1.86      | 0.0         | 0   | 9   |
| John Terry      | 25   | 23  | 1.2     | 0.8           | 63.3       | 91.2       | 42.6       | 0.57      | 3.0         | 6   | 40  |
| Rio Ferdinand   | 3    | 3   | 0.7     | 1.0           | 100.0      | 86.2       | 50.7       | 0.00      | 0.0         | 1   | 5   |

| player          | apps | INT + duels won /90 | defender avg /90 | diff  |
| --------------- | ---- | ------------------- | ---------------- | ----- |
| Jamie Carragher | 3    | 1.24                | 2.43             | -1.20 |
| John Terry      | 25   | 2.00                | 2.52             | -0.52 |
| Rio Ferdinand   | 3    | 1.67                | 2.37             | -0.70 |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTIuOTAzMjI1ODA2NDUxNjE0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KRGVmZW5zaXZlIGFjdGlvbnMgcGVyIDkwOiBwbGF5ZXIgdnMgc2FtZSBsZWFndWUtc2Vhc29uIGRlZmVuZGVyIGF2ZXJhZ2UKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iOTAiIHkxPSIzMTkiIHgyPSI5MCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMzEiIHkxPSIzMTkiIHgyPSIxMzEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTczIiB5MT0iMzE5IiB4Mj0iMTczIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIxNCIgeTE9IjMxOSIgeDI9IjIxNCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNTUiIHkxPSIzMTkiIHgyPSIyNTUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjk2IiB5MT0iMzE5IiB4Mj0iMjk2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMzOCIgeTE9IjMxOSIgeDI9IjMzOCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNzkiIHkxPSIzMTkiIHgyPSIzNzkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDIwIiB5MT0iMzE5IiB4Mj0iNDIwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ2MiIgeTE9IjMxOSIgeDI9IjQ2MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MDMiIHkxPSIzMTkiIHgyPSI1MDMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTQ0IiB5MT0iMzE5IiB4Mj0iNTQ0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU4NSIgeTE9IjMxOSIgeDI9IjU4NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MjciIHkxPSIzMTkiIHgyPSI2MjciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjY4IiB5MT0iMzE5IiB4Mj0iNjY4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxNSIgeDI9IjY4OSIgeTI9IjMxNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTAiIHgyPSI2ODkiIHkyPSIzMTAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzA2IiB4Mj0iNjg5IiB5Mj0iMzA2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwMSIgeDI9IjY4OSIgeTI9IjMwMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTYiIHgyPSI2ODkiIHkyPSIyOTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjkyIiB4Mj0iNjg5IiB5Mj0iMjkyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI4NyIgeDI9IjY4OSIgeTI9IjI4NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODMiIHgyPSI2ODkiIHkyPSIyODMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjc4IiB4Mj0iNjg5IiB5Mj0iMjc4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3MyIgeDI9IjY4OSIgeTI9IjI3MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjkiIHgyPSI2ODkiIHkyPSIyNjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjY0IiB4Mj0iNjg5IiB5Mj0iMjY0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2MCIgeDI9IjY4OSIgeTI9IjI2MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNTUiIHgyPSI2ODkiIHkyPSIyNTUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjUwIiB4Mj0iNjg5IiB5Mj0iMjUwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0NiIgeDI9IjY4OSIgeTI9IjI0NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNDEiIHgyPSI2ODkiIHkyPSIyNDEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjM3IiB4Mj0iNjg5IiB5Mj0iMjM3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzMiIgeDI9IjY4OSIgeTI9IjIzMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjciIHgyPSI2ODkiIHkyPSIyMjciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjIzIiB4Mj0iNjg5IiB5Mj0iMjIzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxOCIgeDI9IjY4OSIgeTI9IjIxOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTQiIHgyPSI2ODkiIHkyPSIyMTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjA5IiB4Mj0iNjg5IiB5Mj0iMjA5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwNCIgeDI9IjY4OSIgeTI9IjIwNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDAiIHgyPSI2ODkiIHkyPSIyMDAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTk1IiB4Mj0iNjg5IiB5Mj0iMTk1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE5MSIgeDI9IjY4OSIgeTI9IjE5MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxODYiIHgyPSI2ODkiIHkyPSIxODYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTgxIiB4Mj0iNjg5IiB5Mj0iMTgxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE3NyIgeDI9IjY4OSIgeTI9IjE3NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzIiIHgyPSI2ODkiIHkyPSIxNzIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTY4IiB4Mj0iNjg5IiB5Mj0iMTY4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE2MyIgeDI9IjY4OSIgeTI9IjE2MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTgiIHgyPSI2ODkiIHkyPSIxNTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTU0IiB4Mj0iNjg5IiB5Mj0iMTU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0OSIgeDI9IjY4OSIgeTI9IjE0OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDUiIHgyPSI2ODkiIHkyPSIxNDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQwIiB4Mj0iNjg5IiB5Mj0iMTQwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzNSIgeDI9IjY4OSIgeTI9IjEzNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzEiIHgyPSI2ODkiIHkyPSIxMzEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTI2IiB4Mj0iNjg5IiB5Mj0iMTI2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyMiIgeDI9IjY4OSIgeTI9IjEyMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMTciIHgyPSI2ODkiIHkyPSIxMTciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTEyIiB4Mj0iNjg5IiB5Mj0iMTEyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEwOCIgeDI9IjY4OSIgeTI9IjEwOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDMiIHgyPSI2ODkiIHkyPSIxMDMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTkiIHgyPSI2ODkiIHkyPSI5OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI5NCIgeDI9IjY4OSIgeTI9Ijk0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijg5IiB4Mj0iNjg5IiB5Mj0iODkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODUiIHgyPSI2ODkiIHkyPSI4NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4MCIgeDI9IjY4OSIgeTI9IjgwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijc2IiB4Mj0iNjg5IiB5Mj0iNzYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzEiIHgyPSI2ODkiIHkyPSI3MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2NiIgeDI9IjY4OSIgeTI9IjY2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjYyIiB4Mj0iNjg5IiB5Mj0iNjIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNTciIHgyPSI2ODkiIHkyPSI1NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI1MyIgeDI9IjY4OSIgeTI9IjUzIi8+Cjx0ZXh0IHg9IjMwIiB5PSIxODYiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHRyYW5zZm9ybT0icm90YXRlKDI3MCwgMzAsIDE4NikiPgpJTlQgKyBkdWVscyB3b24gcGVyIDkwCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE3MyIgeTE9IjMxOSIgeDI9IjE3MyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNzkiIHkxPSIzMTkiIHgyPSIzNzkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTg1IiB5MT0iMzE5IiB4Mj0iNTg1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3MyIgeDI9IjY4OSIgeTI9IjI3MyIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjciIHgyPSI2ODkiIHkyPSIyMjciLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTgxIiB4Mj0iNjg5IiB5Mj0iMTgxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzNSIgeDI9IjY4OSIgeTI9IjEzNSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4OSIgeDI9IjY4OSIgeTI9Ijg5Ii8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2OSw1MiA2OSwzMTkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIzMTkiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwzMTkgNjksMzE5ICIvPgo8dGV4dCB4PSI2MCIgeT0iMjczIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowLjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjczIDY5LDI3MyAiLz4KPHRleHQgeD0iNjAiIHk9IjIyNyIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMS4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDIyNyA2OSwyMjcgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxODEiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxODEgNjksMTgxICIvPgo8dGV4dCB4PSI2MCIgeT0iMTM1IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMTM1IDY5LDEzNSAiLz4KPHRleHQgeD0iNjAiIHk9Ijg5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyLjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsODkgNjksODkgIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI3MCwzMjAgNjg5LDMyMCAiLz4KPHRleHQgeD0iMTczIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpKYW1pZSBDYXJyYWdoZXIKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTczLDMyMCAxNzMsMzI1ICIvPgo8dGV4dCB4PSIzNzkiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkpvaG4gVGVycnkKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMzc5LDMyMCAzNzksMzI1ICIvPgo8dGV4dCB4PSI1ODUiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+ClJpbyBGZXJkaW5hbmQKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTg1LDMyMCA1ODUsMzI1ICIvPgo8cmVjdCB4PSIxMTEiIHk9IjIwNiIgd2lkdGg9IjU4IiBoZWlnaHQ9IjExMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjE3NyIgeT0iOTYiIHdpZHRoPSI1OCIgaGVpZ2h0PSIyMjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIzMTciIHk9IjEzNSIgd2lkdGg9IjU4IiBoZWlnaHQ9IjE4NCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjM4MyIgeT0iODciIHdpZHRoPSI1OCIgaGVpZ2h0PSIyMzIiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI1MjMiIHk9IjE2NiIgd2lkdGg9IjU4IiBoZWlnaHQ9IjE1MyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjU4OSIgeT0iMTAyIiB3aWR0aD0iNTgiIGhlaWdodD0iMjE3IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPC9zdmc+)

### John Terry: defensive output by season

```rust

// ---- John Terry: defensive actions per 90 by season ----
use plotters::prelude::*;

let pname = "John Terry";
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
        .caption("John Terry: interceptions + duels won per 90 by season", ("sans-serif", 18))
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
John Terry -> player_id 17125
Jamie Carragher -> player_id 16552
Rio Ferdinand -> player_id 16446
player-match rows for the three players: 33
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 31 | bench-listed rows skipped: 2 | unresolved matches: 0
  John Terry: 25 appearances
  Jamie Carragher: 3 appearances
  Rio Ferdinand: 3 appearances
defender-position players in master table: 2892
league-season defender pools: 80
```

| player          | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| --------------- | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Jamie Carragher | 3    | 3   | 0     | 0       | 0.00    | 0.3               | 0.9           | 37.5       | 75.7       | 43.3       | 1.86      | 0.0         | 0            | 9   |
| John Terry      | 25   | 23  | 1     | 0       | 0.04    | 1.2               | 0.8           | 63.3       | 91.2       | 42.6       | 0.57      | 3.0         | 6            | 40  |
| Rio Ferdinand   | 3    | 3   | 0     | 0       | 0.00    | 0.7               | 1.0           | 100.0      | 86.2       | 50.7       | 0.00      | 0.0         | 1            | 5   |

| date       | competition    | opponent               | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | -------------- | ---------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2004-02-21 | Premier League | H Arsenal              | 1-2   | L   | 90   | 0   | 2-0       | 87.2   | 3     | 0   |     |
| 2015-08-08 | Premier League | H Swansea City         | 2-2   | D   | 90   | 0   | 1-1       | 94.4   | 1     | 1   |     |
| 2015-08-16 | Premier League | A Manchester City      | 0-3   | L   | 45   | 0   | 0-0       | 100.0  | 0     | 0   |     |
| 2015-08-23 | Premier League | A West Bromwich Albion | 3-2   | W   | 60   | 0   | 1-0       | 90.0   | 1     | 0   |     |
| 2015-09-12 | Premier League | A Everton              | 1-3   | L   | 90   | 2   | 0-0       | 93.4   | 0     | 0   |     |
| 2015-10-03 | Premier League | H Southampton          | 1-3   | L   | 90   | 3   | 0-1       | 80.4   | 0     | 0   |     |
| 2015-10-17 | Premier League | H Aston Villa          | 2-0   | W   | 90   | 0   | 1-0       | 91.9   | 0     | 0   | CS  |
| 2015-10-24 | Premier League | A West Ham United      | 1-2   | L   | 90   | 1   | 1-2       | 87.0   | 0     | 1   |     |
| 2015-10-31 | Premier League | H Liverpool            | 1-3   | L   | 90   | 0   | 0-1       | 94.7   | 0     | 0   |     |
| 2015-11-07 | Premier League | A Stoke City           | 0-1   | L   | 76   | 1   | 0-1       | 95.2   | 0     | 0   |     |
| 2015-11-21 | Premier League | H Norwich City         | 1-0   | W   | 90   | 1   | 1-0       | 80.0   | 0     | 0   | CS  |
| 2015-12-14 | Premier League | A Leicester City       | 1-2   | L   | 52   | 1   | 0-0       | 86.7   | 1     | 0   |     |
| 2015-12-19 | Premier League | H Sunderland           | 3-1   | W   | 90   | 1   | 0-1       | 93.6   | 0     | 0   |     |
| 2015-12-26 | Premier League | H Watford              | 2-2   | D   | 90   | 0   | 2-0       | 91.7   | 0     | 0   |     |
| 2015-12-28 | Premier League | A Manchester United    | 0-0   | D   | 90   | 1   | 2-0       | 93.3   | 0     | 0   | CS  |
| 2016-01-03 | Premier League | A Crystal Palace       | 3-0   | W   | 90   | 1   | 1-0       | 93.0   | 1     | 0   | CS  |
| 2016-01-13 | Premier League | H West Bromwich Albion | 2-2   | D   | 90   | 1   | 0-0       | 94.1   | 0     | 0   |     |
| 2016-01-16 | Premier League | H Everton              | 3-3   | D   | 90   | 4   | 1-1       | 95.0   | 0     | 1   |     |
| 2016-01-24 | Premier League | A Arsenal              | 1-0   | W   | 90   | 1   | 1-0       | 93.8   | 0     | 0   | CS  |
| 2016-02-03 | Premier League | A Watford              | 0-0   | D   | 90   | 4   | 2-2       | 96.3   | 1     | 0   | CS  |
| 2016-02-07 | Premier League | H Manchester United    | 1-1   | D   | 90   | 1   | 1-0       | 85.7   | 0     | 0   |     |
| 2016-02-13 | Premier League | H Newcastle United     | 5-1   | W   | 37   | 0   | 0-0       | 100.0  | 0     | 0   |     |
| 2016-03-19 | Premier League | H West Ham United      | 2-2   | D   | 90   | 0   | 1-1       | 90.9   | 3     | 0   |     |
| 2016-05-02 | Premier League | H Tottenham Hotspur    | 2-2   | D   | 90   | 1   | 0-0       | 94.4   | 0     | 0   |     |
| 2016-05-07 | Premier League | A Sunderland           | 2-3   | L   | 90   | 3   | 1-0       | 91.4   | 2     | 0   |     |

| season | competition    | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | -------------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2003   | Premier League | 1    | 1   | 0.0     | 2.0           | 100.0      | 87.2       | 47.0       | 3.00      | 0   | 2   |
| 2015   | Premier League | 24   | 22  | 1.2     | 0.8           | 60.7       | 91.4       | 42.4       | 0.45      | 6   | 38  |

| competition    | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| -------------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Premier League | 25   | 23  | 1.2     | 0.8           | 63.3       | 91.2       | 6   | 40  |

| club    | apps | 90s | INT /90 | duels won /90 | pass acc % | CS  |
| ------- | ---- | --- | ------- | ------------- | ---------- | --- |
| Chelsea | 25   | 23  | 1.2     | 0.8           | 91.2       | 6   |

| player          | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | CS  | GA  |
| --------------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | --- | --- |
| Jamie Carragher | 3    | 3   | 0.3     | 0.9           | 37.5       | 75.7       | 43.3       | 1.86      | 0.0         | 0   | 9   |
| John Terry      | 25   | 23  | 1.2     | 0.8           | 63.3       | 91.2       | 42.6       | 0.57      | 3.0         | 6   | 40  |
| Rio Ferdinand   | 3    | 3   | 0.7     | 1.0           | 100.0      | 86.2       | 50.7       | 0.00      | 0.0         | 1   | 5   |

| player          | apps | INT + duels won /90 | defender avg /90 | diff  |
| --------------- | ---- | ------------------- | ---------------- | ----- |
| Jamie Carragher | 3    | 1.24                | 2.43             | -1.20 |
| John Terry      | 25   | 2.00                | 2.52             | -0.52 |
| Rio Ferdinand   | 3    | 1.67                | 2.37             | -0.70 |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTIuOTAzMjI1ODA2NDUxNjE0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KRGVmZW5zaXZlIGFjdGlvbnMgcGVyIDkwOiBwbGF5ZXIgdnMgc2FtZSBsZWFndWUtc2Vhc29uIGRlZmVuZGVyIGF2ZXJhZ2UKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iOTAiIHkxPSIzMTkiIHgyPSI5MCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMzEiIHkxPSIzMTkiIHgyPSIxMzEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTczIiB5MT0iMzE5IiB4Mj0iMTczIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIxNCIgeTE9IjMxOSIgeDI9IjIxNCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNTUiIHkxPSIzMTkiIHgyPSIyNTUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjk2IiB5MT0iMzE5IiB4Mj0iMjk2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMzOCIgeTE9IjMxOSIgeDI9IjMzOCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNzkiIHkxPSIzMTkiIHgyPSIzNzkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDIwIiB5MT0iMzE5IiB4Mj0iNDIwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ2MiIgeTE9IjMxOSIgeDI9IjQ2MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MDMiIHkxPSIzMTkiIHgyPSI1MDMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTQ0IiB5MT0iMzE5IiB4Mj0iNTQ0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU4NSIgeTE9IjMxOSIgeDI9IjU4NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MjciIHkxPSIzMTkiIHgyPSI2MjciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjY4IiB5MT0iMzE5IiB4Mj0iNjY4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxNSIgeDI9IjY4OSIgeTI9IjMxNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTAiIHgyPSI2ODkiIHkyPSIzMTAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzA2IiB4Mj0iNjg5IiB5Mj0iMzA2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwMSIgeDI9IjY4OSIgeTI9IjMwMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTYiIHgyPSI2ODkiIHkyPSIyOTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjkyIiB4Mj0iNjg5IiB5Mj0iMjkyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI4NyIgeDI9IjY4OSIgeTI9IjI4NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODMiIHgyPSI2ODkiIHkyPSIyODMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjc4IiB4Mj0iNjg5IiB5Mj0iMjc4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3MyIgeDI9IjY4OSIgeTI9IjI3MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjkiIHgyPSI2ODkiIHkyPSIyNjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjY0IiB4Mj0iNjg5IiB5Mj0iMjY0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2MCIgeDI9IjY4OSIgeTI9IjI2MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNTUiIHgyPSI2ODkiIHkyPSIyNTUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjUwIiB4Mj0iNjg5IiB5Mj0iMjUwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0NiIgeDI9IjY4OSIgeTI9IjI0NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNDEiIHgyPSI2ODkiIHkyPSIyNDEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjM3IiB4Mj0iNjg5IiB5Mj0iMjM3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzMiIgeDI9IjY4OSIgeTI9IjIzMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjciIHgyPSI2ODkiIHkyPSIyMjciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjIzIiB4Mj0iNjg5IiB5Mj0iMjIzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxOCIgeDI9IjY4OSIgeTI9IjIxOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTQiIHgyPSI2ODkiIHkyPSIyMTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjA5IiB4Mj0iNjg5IiB5Mj0iMjA5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwNCIgeDI9IjY4OSIgeTI9IjIwNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDAiIHgyPSI2ODkiIHkyPSIyMDAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTk1IiB4Mj0iNjg5IiB5Mj0iMTk1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE5MSIgeDI9IjY4OSIgeTI9IjE5MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxODYiIHgyPSI2ODkiIHkyPSIxODYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTgxIiB4Mj0iNjg5IiB5Mj0iMTgxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE3NyIgeDI9IjY4OSIgeTI9IjE3NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzIiIHgyPSI2ODkiIHkyPSIxNzIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTY4IiB4Mj0iNjg5IiB5Mj0iMTY4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE2MyIgeDI9IjY4OSIgeTI9IjE2MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTgiIHgyPSI2ODkiIHkyPSIxNTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTU0IiB4Mj0iNjg5IiB5Mj0iMTU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0OSIgeDI9IjY4OSIgeTI9IjE0OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDUiIHgyPSI2ODkiIHkyPSIxNDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQwIiB4Mj0iNjg5IiB5Mj0iMTQwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzNSIgeDI9IjY4OSIgeTI9IjEzNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzEiIHgyPSI2ODkiIHkyPSIxMzEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTI2IiB4Mj0iNjg5IiB5Mj0iMTI2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyMiIgeDI9IjY4OSIgeTI9IjEyMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMTciIHgyPSI2ODkiIHkyPSIxMTciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTEyIiB4Mj0iNjg5IiB5Mj0iMTEyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEwOCIgeDI9IjY4OSIgeTI9IjEwOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDMiIHgyPSI2ODkiIHkyPSIxMDMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTkiIHgyPSI2ODkiIHkyPSI5OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI5NCIgeDI9IjY4OSIgeTI9Ijk0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijg5IiB4Mj0iNjg5IiB5Mj0iODkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODUiIHgyPSI2ODkiIHkyPSI4NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4MCIgeDI9IjY4OSIgeTI9IjgwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijc2IiB4Mj0iNjg5IiB5Mj0iNzYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzEiIHgyPSI2ODkiIHkyPSI3MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2NiIgeDI9IjY4OSIgeTI9IjY2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjYyIiB4Mj0iNjg5IiB5Mj0iNjIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNTciIHgyPSI2ODkiIHkyPSI1NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI1MyIgeDI9IjY4OSIgeTI9IjUzIi8+Cjx0ZXh0IHg9IjMwIiB5PSIxODYiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHRyYW5zZm9ybT0icm90YXRlKDI3MCwgMzAsIDE4NikiPgpJTlQgKyBkdWVscyB3b24gcGVyIDkwCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE3MyIgeTE9IjMxOSIgeDI9IjE3MyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNzkiIHkxPSIzMTkiIHgyPSIzNzkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTg1IiB5MT0iMzE5IiB4Mj0iNTg1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3MyIgeDI9IjY4OSIgeTI9IjI3MyIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjciIHgyPSI2ODkiIHkyPSIyMjciLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTgxIiB4Mj0iNjg5IiB5Mj0iMTgxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzNSIgeDI9IjY4OSIgeTI9IjEzNSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4OSIgeDI9IjY4OSIgeTI9Ijg5Ii8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2OSw1MiA2OSwzMTkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIzMTkiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwzMTkgNjksMzE5ICIvPgo8dGV4dCB4PSI2MCIgeT0iMjczIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowLjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjczIDY5LDI3MyAiLz4KPHRleHQgeD0iNjAiIHk9IjIyNyIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMS4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDIyNyA2OSwyMjcgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxODEiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxODEgNjksMTgxICIvPgo8dGV4dCB4PSI2MCIgeT0iMTM1IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMTM1IDY5LDEzNSAiLz4KPHRleHQgeD0iNjAiIHk9Ijg5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyLjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsODkgNjksODkgIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI3MCwzMjAgNjg5LDMyMCAiLz4KPHRleHQgeD0iMTczIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpKYW1pZSBDYXJyYWdoZXIKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTczLDMyMCAxNzMsMzI1ICIvPgo8dGV4dCB4PSIzNzkiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkpvaG4gVGVycnkKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMzc5LDMyMCAzNzksMzI1ICIvPgo8dGV4dCB4PSI1ODUiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+ClJpbyBGZXJkaW5hbmQKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTg1LDMyMCA1ODUsMzI1ICIvPgo8cmVjdCB4PSIxMTEiIHk9IjIwNiIgd2lkdGg9IjU4IiBoZWlnaHQ9IjExMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjE3NyIgeT0iOTYiIHdpZHRoPSI1OCIgaGVpZ2h0PSIyMjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIzMTciIHk9IjEzNSIgd2lkdGg9IjU4IiBoZWlnaHQ9IjE4NCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjM4MyIgeT0iODciIHdpZHRoPSI1OCIgaGVpZ2h0PSIyMzIiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI1MjMiIHk9IjE2NiIgd2lkdGg9IjU4IiBoZWlnaHQ9IjE1MyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjU4OSIgeT0iMTAyIiB3aWR0aD0iNTgiIGhlaWdodD0iMjE3IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPC9zdmc+)

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KSm9obiBUZXJyeTogaW50ZXJjZXB0aW9ucyArIGR1ZWxzIHdvbiBwZXIgOTAgYnkgc2Vhc29uCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEwMCIgeTE9IjMxOSIgeDI9IjEwMCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNjIiIHkxPSIzMTkiIHgyPSIxNjIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjI0IiB5MT0iMzE5IiB4Mj0iMjI0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI4NiIgeTE9IjMxOSIgeDI9IjI4NiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNDgiIHkxPSIzMTkiIHgyPSIzNDgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDEwIiB5MT0iMzE5IiB4Mj0iNDEwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ3MiIgeTE9IjMxOSIgeDI9IjQ3MiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MzQiIHkxPSIzMTkiIHgyPSI1MzQiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTk2IiB5MT0iMzE5IiB4Mj0iNTk2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1OCIgeTE9IjMxOSIgeDI9IjY1OCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxOSIgeDI9IjY4OSIgeTI9IjMxOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTQiIHgyPSI2ODkiIHkyPSIzMTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzA4IiB4Mj0iNjg5IiB5Mj0iMzA4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwMiIgeDI9IjY4OSIgeTI9IjMwMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTYiIHgyPSI2ODkiIHkyPSIyOTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjkxIiB4Mj0iNjg5IiB5Mj0iMjkxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI4NSIgeDI9IjY4OSIgeTI9IjI4NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzkiIHgyPSI2ODkiIHkyPSIyNzkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjczIiB4Mj0iNjg5IiB5Mj0iMjczIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2OCIgeDI9IjY4OSIgeTI9IjI2OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjIiIHgyPSI2ODkiIHkyPSIyNjIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjU2IiB4Mj0iNjg5IiB5Mj0iMjU2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI1MCIgeDI9IjY4OSIgeTI9IjI1MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNDUiIHgyPSI2ODkiIHkyPSIyNDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjM5IiB4Mj0iNjg5IiB5Mj0iMjM5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzMyIgeDI9IjY4OSIgeTI9IjIzMyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjciIHgyPSI2ODkiIHkyPSIyMjciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjIyIiB4Mj0iNjg5IiB5Mj0iMjIyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxNiIgeDI9IjY4OSIgeTI9IjIxNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTAiIHgyPSI2ODkiIHkyPSIyMTAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjA0IiB4Mj0iNjg5IiB5Mj0iMjA0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE5OSIgeDI9IjY4OSIgeTI9IjE5OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxOTMiIHgyPSI2ODkiIHkyPSIxOTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTg3IiB4Mj0iNjg5IiB5Mj0iMTg3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4MSIgeDI9IjY4OSIgeTI9IjE4MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzUiIHgyPSI2ODkiIHkyPSIxNzUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTcwIiB4Mj0iNjg5IiB5Mj0iMTcwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE2NCIgeDI9IjY4OSIgeTI9IjE2NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTgiIHgyPSI2ODkiIHkyPSIxNTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTUyIiB4Mj0iNjg5IiB5Mj0iMTUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0NyIgeDI9IjY4OSIgeTI9IjE0NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDEiIHgyPSI2ODkiIHkyPSIxNDEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTM1IiB4Mj0iNjg5IiB5Mj0iMTM1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyOSIgeDI9IjY4OSIgeTI9IjEyOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMjQiIHgyPSI2ODkiIHkyPSIxMjQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTE4IiB4Mj0iNjg5IiB5Mj0iMTE4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjExMiIgeDI9IjY4OSIgeTI9IjExMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDYiIHgyPSI2ODkiIHkyPSIxMDYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTAxIiB4Mj0iNjg5IiB5Mj0iMTAxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijk1IiB4Mj0iNjg5IiB5Mj0iOTUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODkiIHgyPSI2ODkiIHkyPSI4OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4MyIgeDI9IjY4OSIgeTI9IjgzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijc4IiB4Mj0iNjg5IiB5Mj0iNzgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzIiIHgyPSI2ODkiIHkyPSI3MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2NiIgeDI9IjY4OSIgeTI9IjY2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjYwIiB4Mj0iNjg5IiB5Mj0iNjAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNTQiIHgyPSI2ODkiIHkyPSI1NCIvPgo8dGV4dCB4PSIzMCIgeT0iMTg3IiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiB0cmFuc2Zvcm09InJvdGF0ZSgyNzAsIDMwLCAxODcpIj4KcGVyIDkwCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIyNCIgeTE9IjMxOSIgeDI9IjIyNCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MzQiIHkxPSIzMTkiIHgyPSI1MzQiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTkiIHgyPSI2ODkiIHkyPSIzMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjYyIiB4Mj0iNjg5IiB5Mj0iMjYyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwNCIgeDI9IjY4OSIgeTI9IjIwNCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDciIHgyPSI2ODkiIHkyPSIxNDciLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODkiIHgyPSI2ODkiIHkyPSI4OSIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjksNTQgNjksMzE5ICIvPgo8dGV4dCB4PSI2MCIgeT0iMzE5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMzE5IDY5LDMxOSAiLz4KPHRleHQgeD0iNjAiIHk9IjI2MiIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC41CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDI2MiA2OSwyNjIgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyMDQiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwyMDQgNjksMjA0ICIvPgo8dGV4dCB4PSI2MCIgeT0iMTQ3IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoxLjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMTQ3IDY5LDE0NyAiLz4KPHRleHQgeD0iNjAiIHk9Ijg5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsODkgNjksODkgIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI3MCwzMjAgNjg5LDMyMCAiLz4KPHRleHQgeD0iMjI0IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDAzCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjIyNCwzMjAgMjI0LDMyNSAiLz4KPHRleHQgeD0iNTM0IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDE1CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjUzNCwzMjAgNTM0LDMyNSAiLz4KPHJlY3QgeD0iMTE2IiB5PSI4OSIgd2lkdGg9IjIxNyIgaGVpZ2h0PSIyMzAiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI0MjUiIHk9Ijg5IiB3aWR0aD0iMjE3IiBoZWlnaHQ9IjIzMCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+Cjwvc3ZnPg==)

## Discussion

The results are read against the three hypotheses stated in the Introduction.

### 1. Aerial and ground dominance

If the popular memory is accurate, duels won per 90 and the duel win rate should
separate the most dominant defender from the other two, and all three should
rate above the defender average — these are players who built careers on winning
individual battles. The head-to-head table and the benchmark chart test this
directly: a player whose duels-won rate sits far above the benchmark played a
visibly more combative game.

### 2. Distribution from the back

Passes per 90 measure how central a defender was to build-up; pass accuracy
measures how cleanly he did it. If the two rankings diverge, one player was the
deeper distributor while another took more risks. Comparing both with the
defender average shows whether any of the three operated clearly above the
typical top-flight defender on the ball — the trait most associated with the
modern centre-back.

### 3. Discipline and dependability

Fouls and cards per 90, together with total minutes, separate "played a lot"
from "played aggressively". A high foul rate with few cards suggests controlled
aggression; a high card rate suggests a player who walked the line. Clean sheets
and goals conceded add the team-level dimension: a defender who piled up clean
sheets did so inside a strong defensive unit, which the GA column makes visible.

### 4. Club and competition context

The club and competition tables show where each recorded sample sits — the bulk
of Terry's coverage is his final Premier League season at Chelsea, while
Carragher's and Ferdinand's recorded games include major European fixtures. This
matters because the defender benchmark is computed within the same league and
season, keeping the comparison honest across very different samples.

### Limitations

Per-match player statistics in the Soccers database are densest for recent
seasons; earlier seasons may be underrepresented, so season-by-season charts can
show gaps that reflect coverage rather than inactivity. For Carragher and
Ferdinand the recorded sample is only a few matches — their per-90 rates are
unstable and should not be read as career figures. International football, where
all three earned most of their fame, is largely absent from the extract. All
figures are archive records computed from the matches present in the database,
not official career marks.

## Conclusion

This study asked how John Terry's defensive actions, distribution, discipline
and clean-sheet record compared with each other and with the average defender in
the same league and season — and whether his statistical profile matched the way
he is remembered. The per-90 rates, season-by-season charts and head-to-head
tables in the Results section answer that question directly: the numbers either
confirm the remembered archetype — dominant stopper, elegant distributor or
ever-present professional — or complicate it.

The analysis is fully reproducible: every table and figure is generated from the
extracted CSVs by the Rust cells in this notebook, and the same pipeline can be
applied unchanged to any other defender in the "A Look Back (Player Edition)"
series.
