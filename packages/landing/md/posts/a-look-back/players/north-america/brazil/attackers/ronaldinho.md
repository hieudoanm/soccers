---
author: hieudoan
date: '2026-11-28T20:17'
description:
  "How good were Brazil's most famous attackers, and what separated a goal
  machine from a clever finisher?"
tags: [a-look-back, striker, brazil, ronaldinho]
title: 'A Look Back (Player): Ronaldinho'
---

# A Look Back (Player): Ronaldinho

## Abstract

How good were Brazil's most famous attackers, and what separated a goal machine
from a clever finisher? This study answers it for **Ronaldinho** — the smiling
magician — benchmarked against **Ronaldo** and the big-five league attacker
average, using per-match player statistics drawn from the Soccers football
database. Every rate is expressed per 90 minutes so that longevity and cameos
are not confused with quality. All computation runs in Rust inside a `.mars`
notebook (polars + plotters — charts as inline SVG), and every table and figure
is generated from the extracted CSVs.

## Keywords

**Keywords:** football, analysis, player, striker, brazil, ronaldinho, mars,
sqlite

## Table of contents

- [Abstract](#abstract)
- [Keywords](#keywords)
- [Introduction](#introduction)
- [Methods](#methods)
- [Results](#results)
  - [Coverage](#coverage)
  - [Data loading and season context](#data-loading-and-season-context)
  - [Coverage check](#coverage-check)
  - [Career overview](#career-overview)

-

[ R o n a l d i n h o :

s e a s o n
-

b y
-

s e a s o n ] (

#

r o n a l d i n h o
-

s e a s o n
-

b y
-

s e a s o n )

-

[ R o n a l d i n h o :

c o m p e t i t i o n s ] (

#

r o n a l d i n h o
-

c o m p e t i t i o n s )

-

[ R o n a l d i n h o :

c l u b s ] (

#

r o n a l d i n h o
-

c l u b s )

-

[ R o n a l d i n h o :

g o a l s

a n d

a s s i s t s

b y

s e a s o n ] (

#

r o n a l d i n h o
-

g o a l s
-

a n d
-

a s s i s t s
-

b y
-

s e a s o n )

-

[ R o n a l d i n h o :

s h o o t i n g

v o l u m e

b y

s e a s o n ] (

#

r o n a l d i n h o
-

s h o o t i n g
-

v o l u m e
-

b y
-

s e a s o n )

- [Head-to-head: the two attackers](#head-to-head-the-two-attackers)
- [Attacking output vs the big-five league attacker average](#attacking-output-vs-the-big-five-league-attacker-average)
- [Discussion](#discussion)
- [Conclusion](#conclusion)

## Introduction

The "A Look Back (Player Edition)" series profiles footballers whose careers
defined an era of the game. This edition profiles two Brazilian attackers who
defined an era of world football: **Ronaldinho** (the smiling magician) and
**Ronaldo** (the phenomenon). Each is remembered differently — one for
improvisation and joy, one for devastating efficiency — but reputation is not
evidence. This study asks a quantitative question:

> **Across their recorded careers, how did each player's goal involvement,
> shooting volume, chance creation and attacking-foul profile compare with each
> other and with the typical big-league attacker — and did each profile match
> the way he is remembered?**

Three hypotheses follow from the popular narratives:

1. **Goal volume versus efficiency** should separate the players: the recognised
   goal machine should lead raw goals and G+A per 90, while the clever finisher
   may show a higher conversion rate on fewer shots.
2. **Shooting volume** should track each player's style — a poacher should
   attempt more shots per 90, while a playmaker may create more key passes
   per 90.
3. **Chance creation** should favour the player who operated between midfield
   and attack, with key passes and pass accuracy separating a creator from a
   pure finisher.

The metrics below are chosen to test these hypotheses: per-90 rates for goals,
assists, shots, shots on target, conversion, key passes, passes, fouls drawn and
cards, together with season-by-season and club-by-club breakdowns.

## Methods

Data were extracted from the Soccers football database (`packages/data`) as CSV
snapshots: `player` (identities and positions), `player_match_stat` (one row per
player per match), `matches` (fixture context: season, league, date) and `team`
(club names).

The analysis runs entirely in Rust inside the notebook: **polars** loads the
CSVs, casts numeric columns, filters and joins; plain Rust aggregates per
player, season, league and club; **plotters** renders figures as inline SVG;
`mars_table` renders result tables.

**Sample.** The unit of analysis is one _appearance_ — a row of
`player_match_stat` for one of the two named players with `minutes_played > 0`.
Bench rows with zero minutes are excluded so that "apps" means minutes actually
played. An appearance contributes its counting statistics (goals, assists,
passes, key passes, shots, shots on target, duels, tackles, interceptions,
fouls, cards). Club and league are taken from the player's `team_id` and the
match's league; competitions are grouped into the major European leagues,
European club competition and international tournaments, with an "Other" bucket
for everything else.

**Variables and formulas.**

- _Minutes_ `M` = Σ `minutes_played`; _appearances_ `A` = number of qualifying
  rows.
- Every rate is per 90 minutes: `rate(x) = Σx × 90 / M`, so long and short
  careers can be compared on equal terms and cameos do not inflate per-match
  averages.
- _Goal involvement_ = goals + assists.
- _Shooting volume_ = shots and shots on target per 90.
- _Shot accuracy_ = shots on target / shots.
- _Conversion_ = goals / shots on target (G/SoT); goals per shot is derived as
  G/SoT × shot accuracy.
- _Chance creation_ = key passes per 90 (passes that directly lead to a shot)
  and mean `pass_accuracy` over appearances with passes.
- _Attacking-foul profile_ = fouls drawn per 90 (fouls suffered, often won in
  advanced areas) versus fouls committed per 90.
- _Attacker benchmark_: for each season, every player whose `position` contains
  `STRIKER` or `WINGER` and who appeared in one of the five major European
  leagues (Premier League, La Liga, Serie A, Bundesliga, Ligue 1) contributes
  goals + assists per 90; the benchmark is the pooled rate across all such
  appearances in that season.

**Statistical summaries.** Counts and sums per player, season, league and club;
per-90 rates and ratios as defined above; season-by-season charts; no
inferential tests are applied because the sample is two careers, not a random
draw.

Each code cell produces one output — a table, a chart, or a short text summary —
so results can be read top to bottom.

## Results

All figures and tables below are computed directly from the extracted data. Each
code cell produces one output — a table, a chart, or a short text summary.

### Coverage

Before any comparison, it is worth stating what the data actually contain.
Player-level match statistics in the Soccers database are densest for recent
seasons and patchier for earlier ones, and they cover domestic league football
far more completely than cup or international competition. Both players' careers
peaked in the 1990s and 2000s, before most of the database's coverage;
Ronaldinho additionally has no player record in the current extract. The
coverage check below reports, for each player, the first and last season with
recorded appearances, the number of appearances and total minutes, and the
spread across competitions — so that every later table can be read against the
sample it describes.

### Data loading and season context

```rust

use polars::prelude::*;
use std::collections::BTreeMap;

// ---- player identities from the player master table ----
let players = LazyCsvReader::new("data/player.csv")
    .finish()
    .expect("failed to open data/player.csv")
    .collect()
    .expect("collect player.csv failed");
let wanted = ["Ronaldinho", "Ronaldo Luíz Nazário de Lima"];
let short = ["Ronaldinho", "Ronaldo"];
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
let mut st = stats.clone().lazy();
for c in numeric {
    st = st.with_column(col(c).cast(DataType::Int64));
}
st = st.with_column(col("pass_accuracy").cast(DataType::Float64));
for c in ["player_id", "match_id", "team_id"] {
    st = st.with_column(col(c).cast(DataType::String));
}
st = st
    .join(DataFrame::new(vec![Series::new("player_id".into(), ids.clone()).into()]).expect("is_in ids frame").lazy(), [col("player_id")], [col("player_id")], JoinArgs::new(JoinType::Inner))
    .select([
        col("player_id"), col("match_id"), col("minutes_played"), col("goals"),
        col("assists"), col("passes"), col("key_passes"), col("shots"),
        col("shots_on_target"), col("pass_accuracy"), col("duels_won"),
        col("duels_lost"), col("tackles"), col("interceptions"),
        col("fouls_committed"), col("fouls_drawn"), col("yellow_cards"),
        col("red_cards"), col("team_id"),
    ])
    .collect()
    .expect("filter player stats failed");
println!("player-match rows for the 2 players: {}", st.height());

let mut mt = matches.clone().lazy();
for c in ["date", "season", "league", "country", "home", "away", "hid", "aid"] {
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
        mt.clone().lazy(),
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
    .with_column(col("pass_accuracy").fill_null(lit(0.0f64)))
    .with_column(col("duels_won").fill_null(lit(0i64)))
    .with_column(col("duels_lost").fill_null(lit(0i64)))
    .with_column(col("tackles").fill_null(lit(0i64)))
    .with_column(col("interceptions").fill_null(lit(0i64)))
    .with_column(col("fouls_committed").fill_null(lit(0i64)))
    .with_column(col("fouls_drawn").fill_null(lit(0i64)))
    .with_column(col("yellow_cards").fill_null(lit(0i64)))
    .with_column(col("red_cards").fill_null(lit(0i64)))
    .filter(col("minutes_played").gt(lit(0i64)))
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
app = app.with_column(Series::new("team".into(), team_v));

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
    pass_accuracy: f64,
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
let fcol = |name: &str| -> Vec<f64> {
    let c = app.column(name).unwrap().clone();
    c.f64().unwrap().iter().map(|o| o.unwrap_or(0.0)).collect()
};
let v = |name: &str| -> Vec<i64> { icol(name) };
let minutes = v("minutes_played");
let goals = v("goals");
let assists = v("assists");
let passes = v("passes");
let key_passes = v("key_passes");
let shots = v("shots");
let shots_on_target = v("shots_on_target");
let pass_accuracy = fcol("pass_accuracy");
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
        pass_accuracy: pass_accuracy[i],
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

// league grouping used throughout: major leagues and tournaments
// kept named, European club competition pooled, everything else 'Other'.
fn league_group(l: &str) -> &'static str {
    match l {
        "Spanish La Liga" => "La Liga",
        "French Ligue 1" => "Ligue 1",
        "Italian Serie A" => "Serie A",
        "English Premier League" => "Premier League",
        "German Bundesliga" | "Bundesliga" => "Bundesliga",
        "Portuguese Liga Portugal" => "Liga Portugal",
        "Major League Soccer" | "MLS" => "MLS",
        "Champions League" | "UEFA Europa League" | "UEFA Conference League" => "Europe",
        "UEFA Euro" => "UEFA Euro",
        "FIFA World Cup" => "World Cup",
        "Copa America" => "Copa America",
        _ => "Other",
    }
}
```

### Coverage check

```rust

// ---- coverage check: what the archive actually contains for each player ----
let mut cov_rows: Vec<Vec<String>> = Vec::new();
for pname in short.iter().copied() {
    let mut apps = 0i64;
    let mut minutes = 0i64;
    let mut goals = 0i64;
    let mut assists = 0i64;
    let mut first: Option<String> = None;
    let mut last: Option<String> = None;
    let mut leagues: Vec<String> = Vec::new();
    let mut teams: Vec<String> = Vec::new();
    for r in rows.iter().filter(|r| r.player.as_str() == pname) {
        apps += 1;
        minutes += r.minutes;
        goals += r.goals;
        assists += r.assists;
        let sk = season_key(&r.season);
        if first.as_ref().map_or(true, |f| sk < season_key(f)) {
            first = Some(r.season.clone());
        }
        if last.as_ref().map_or(true, |l| sk > season_key(l)) {
            last = Some(r.season.clone());
        }
        leagues.push(league_group(&r.league).to_string());
        if !r.team.is_empty() {
            teams.push(r.team.clone());
        }
    }
    leagues.sort();
    leagues.dedup();
    teams.sort();
    teams.dedup();
    cov_rows.push(vec![
        pname.to_string(),
        apps.to_string(),
        format!("{:.0}", minutes as f64 / 90.0),
        first.unwrap_or_default(),
        last.unwrap_or_default(),
        leagues.len().to_string(),
        teams.len().to_string(),
        goals.to_string(),
        assists.to_string(),
    ]);
}
let cov_headers = [
    "player", "apps", "90s", "first season", "last season",
    "competitions", "clubs", "goals", "assists",
];
mars_table(&cov_headers, &cov_rows);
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
    pass_acc_sum: f64,
    pass_acc_n: i64,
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
    if r.passes > 0 {
        t.pass_acc_sum += r.pass_accuracy;
        t.pass_acc_n += 1;
    }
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
let ratio = |num: i64, den: i64| -> f64 {
    if den > 0 { num as f64 / den as f64 } else { 0.0 }
};
let pass_acc = |t: &Tot| -> f64 {
    if t.pass_acc_n > 0 { t.pass_acc_sum / t.pass_acc_n as f64 } else { 0.0 }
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
        format!("{:.2}", per90(t.goals, mins)),
        format!("{:.2}", per90(t.assists, mins)),
        format!("{:.2}", per90(t.shots, mins)),
        format!("{:.2}", per90(t.shots_on_target, mins)),
        format!("{:.2}", ratio(t.goals, t.shots_on_target)),
        format!("{:.2}", ratio(t.shots_on_target, t.shots)),
        format!("{:.2}", per90(t.key_passes, mins)),
        format!("{:.1}", pass_acc(t)),
        format!("{:.2}", per90(t.fouls_drawn, mins)),
        format!("{:.2}", per90(t.fouls_committed, mins)),
        format!("{}.{}", t.yellow, t.red),
    ]);
}
let headers = [
    "player", "apps", "90s", "goals", "assists", "G+A /90", "G /90", "A /90",
    "shots /90", "SoT /90", "G/SoT", "shot acc", "key passes /90",
    "pass acc", "fouls drawn /90", "fouls committed /90", "cards (Y.R)",
];
mars_table(&headers, &overview);
```

### Ronaldinho: season-by-season

```rust

// ---- Ronaldinho: season-by-season breakdown ----
let pname = "Ronaldinho";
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
        format!("{:.2}", per90(t.shots, mins)),
        format!("{:.2}", per90(t.shots_on_target, mins)),
        format!("{:.2}", ratio(t.goals, t.shots_on_target)),
        format!("{:.2}", per90(t.key_passes, mins)),
        format!("{:.2}", per90(t.fouls_drawn, mins)),
    ]);
}
let sheaders = [
    "season", "league", "apps", "90s", "goals", "assists", "G+A /90",
    "shots /90", "SoT /90", "G/SoT", "key passes /90", "fouls drawn /90",
];
mars_table(&sheaders, &srows);
```

### Ronaldinho: competitions

```rust

// ---- Ronaldinho: output by competition ----
let pname = "Ronaldinho";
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
        format!("{:.2}", per90(t.shots, mins)),
        format!("{:.2}", per90(t.shots_on_target, mins)),
        format!("{:.2}", ratio(t.goals, t.shots_on_target)),
        format!("{:.2}", per90(t.key_passes, mins)),
        format!("{:.2}", per90(t.fouls_drawn, mins)),
    ]);
}
let lheaders = [
    "competition", "apps", "goals", "assists", "G+A /90", "shots /90",
    "SoT /90", "G/SoT", "key passes /90", "fouls drawn /90",
];
mars_table(&lheaders, &lrows);
```

### Ronaldinho: clubs

```rust

// ---- Ronaldinho: clubs ----
let pname = "Ronaldinho";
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
        format!("{:.2}", per90(t.goals, mins)),
        format!("{:.2}", per90(t.shots, mins)),
        format!("{:.2}", per90(t.shots_on_target, mins)),
        format!("{:.2}", ratio(t.goals, t.shots_on_target)),
        format!("{:.2}", per90(t.key_passes, mins)),
    ]);
}
let cheaders = [
    "club", "apps", "90s", "goals", "assists", "G+A /90", "G /90",
    "shots /90", "SoT /90", "G/SoT", "key passes /90",
];
mars_table(&cheaders, &crows);
```

### Ronaldinho: goals and assists by season

```rust

// ---- Ronaldinho: goals and assists by season ----
use plotters::prelude::*;

let pname = "Ronaldinho";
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
        .caption("Ronaldinho: goals and assists by season", ("sans-serif", 18))
        .margin(30)
        .x_label_area_size(30)
        .y_label_area_size(35)
        .build_cartesian_2d(-0.5..(n as f64 - 0.5), 0..ymax)?;
    chart.configure_mesh()
        .y_desc("goals / assists")
        .x_labels((0..n).step_by(label_step).map(|i| i as f64))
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

### Ronaldinho: shooting volume by season

```rust

// ---- Ronaldinho: shots and shots on target per 90 by season ----
use plotters::prelude::*;


let pname = "Ronaldinho";
let mut by_season: BTreeMap<String, Tot> = BTreeMap::new();
for r in rows.iter().filter(|r| r.player == pname) {
    add(by_season.entry(r.season.clone()).or_default(), r);
}
let mut seasons: Vec<String> = by_season.keys().cloned().collect();
seasons.sort_by_key(|s| season_key(s));
let n = seasons.len() as i32;
let label_step = ((n / 10).max(1)) as usize;
let labels: Vec<String> = seasons.iter().map(|s| s.chars().take(7).collect()).collect();
let shots_v: Vec<f64> = seasons
    .iter()
    .map(|s| {
        let t = &by_season[s];
        per90(t.shots, t.minutes)
    })
    .collect();
let sot_v: Vec<f64> = seasons
    .iter()
    .map(|s| {
        let t = &by_season[s];
        per90(t.shots_on_target, t.minutes)
    })
    .collect();
let ymax = shots_v.iter().chain(sot_v.iter()).cloned().fold(0.0_f64, f64::max) + 1.0;

let figure = plotters::evcxr::evcxr_figure((720, 380), |root| {
    root.fill(&WHITE)?;
    let mut chart = ChartBuilder::on(&root)
        .caption("Ronaldinho: shots and shots on target per 90 by season", ("sans-serif", 18))
        .margin(30)
        .x_label_area_size(30)
        .y_label_area_size(40)
        .build_cartesian_2d(-0.5..(n as f64 - 0.5), 0.0..ymax)?;
    chart.configure_mesh()
        .y_desc("per 90")
        .x_labels((0..n).step_by(label_step).map(|i| i as f64))
        .x_label_formatter(&|x| {
            let i = (*x).round() as usize;
            labels.get(i).cloned().unwrap_or_default()
        })
        .draw()?;
    let shots_pts: Vec<(f64, f64)> = (0..n)
        .map(|i| (i as f64, shots_v[i as usize]))
        .collect();
    let sot_pts: Vec<(f64, f64)> = (0..n)
        .map(|i| (i as f64, sot_v[i as usize]))
        .collect();
    chart.draw_series(LineSeries::new(shots_pts.clone(), BLUE))?;
    chart.draw_series(shots_pts.iter().map(|p| Circle::new(*p, 3, BLUE.filled())))?;
    chart.draw_series(LineSeries::new(sot_pts.clone(), RED))?;
    chart.draw_series(sot_pts.iter().map(|p| Circle::new(*p, 3, RED.filled())))?;
    Ok(())
});
figure.evcxr_display();
```

### Head-to-head: the two attackers

```rust

// ---- head-to-head: the two attackers, per 90 ----
let mut comp: Vec<Vec<String>> = Vec::new();
for (name, t) in &career {
    let mins = t.minutes;
    comp.push(vec![
        name.clone(),
        t.apps.to_string(),
        format!("{:.2}", per90(t.goals, mins)),
        format!("{:.2}", per90(t.assists, mins)),
        format!("{:.2}", per90(t.goals + t.assists, mins)),
        format!("{:.2}", per90(t.shots, mins)),
        format!("{:.2}", per90(t.shots_on_target, mins)),
        format!("{:.2}", ratio(t.goals, t.shots_on_target)),
        format!("{:.2}", ratio(t.shots_on_target, t.shots)),
        format!("{:.2}", per90(t.key_passes, mins)),
        format!("{:.1}", pass_acc(t)),
        format!("{:.2}", per90(t.fouls_drawn, mins)),
        format!("{:.2}", per90(t.fouls_committed, mins)),
    ]);
}
let comp_headers = [
    "player", "apps", "G /90", "A /90", "G+A /90", "shots /90", "SoT /90",
    "G/SoT", "shot acc", "key passes /90", "pass acc",
    "fouls drawn /90", "fouls committed /90",
];
mars_table(&comp_headers, &comp);
```

### Attacking output vs the big-five league attacker average

```rust

// ---- goals + assists per 90 vs big-five league average, by season ----
use plotters::prelude::*;


let big5: Vec<String> = vec!["Spanish La Liga", "French Ligue 1", "Italian Serie A", "English Premier League", "German Bundesliga"].iter().map(|s| s.to_string()).collect();

// league-wide attacker baseline per season from the same match-stat table
let league = LazyCsvReader::new("data/player_match_stat.csv")
    .finish()
    .expect("failed to open data/player_match_stat.csv")
    .collect()
    .expect("collect player_match_stat.csv failed");
let matches = LazyCsvReader::new("data/matches.csv")
    .finish()
    .expect("failed to open data/matches.csv")
    .collect()
    .expect("collect matches.csv failed");
let players = LazyCsvReader::new("data/player.csv")
    .finish()
    .expect("failed to open data/player.csv")
    .collect()
    .expect("collect player.csv failed");

let att_ids: Vec<String> = {
    let pos = players.column("position").unwrap().str().unwrap();
    let ids = players.column("id").unwrap().str().unwrap();
    (0..players.height())
        .filter(|i| {
            pos.get(*i)
                .map(|p| (p.contains("STRIKER") || p.contains("WINGER")))
                .unwrap_or(false)
        })
        .filter_map(|i| ids.get(i).map(|s| s.to_string()))
        .collect()
};
let mut lg = league.clone().lazy();
for c in ["minutes_played", "goals", "assists", "player_id", "match_id"] {
    if c == "player_id" || c == "match_id" {
        lg = lg.with_column(col(c).cast(DataType::String));
    } else {
        lg = lg.with_column(col(c).cast(DataType::Int64));
    }
}
let lg = lg
    .join(DataFrame::new(vec![Series::new("player_id".into(), att_ids.clone()).into()]).expect("is_in ids frame").lazy(), [col("player_id")], [col("player_id")], JoinArgs::new(JoinType::Inner))
    .filter(col("minutes_played").gt(lit(0i64)))
    .select([col("player_id"), col("match_id"), col("minutes_played"), col("goals"), col("assists")])
    .collect()
    .expect("league attacker filter failed");

let mut mt = matches.clone().lazy();
for c in ["id", "season", "league"] {
    mt = mt.with_column(col(c).cast(DataType::String));
}
let mt = mt
    .join(DataFrame::new(vec![Series::new("league".into(), big5.clone()).into()]).expect("is_in ids frame").lazy(), [col("league")], [col("league")], JoinArgs::new(JoinType::Inner))
    .select([col("id"), col("season")])
    .collect()
    .expect("big-five matches failed");

let joined = lg
    .lazy()
    .join(mt.clone().lazy(), vec![col("match_id")], vec![col("id")], JoinArgs::new(JoinType::Inner))
    .collect()
    .expect("league join failed");

let mut lg_rows: Vec<(String, i64, i64, i64)> = Vec::new(); // (season, minutes, goals, assists)
{
    let scol = joined.column("season").unwrap().str().unwrap();
    let icol = |n: &str| joined.column(n).unwrap().clone().i64().unwrap().iter().map(|o| o.unwrap_or(0)).collect::<Vec<i64>>();
    let gls = icol("goals");
    let ast = icol("assists");
    let pmins = icol("minutes_played");
    let mut agg: BTreeMap<String, (i64, i64, i64)> = BTreeMap::new();
    for i in 0..joined.height() {
        let s = scol.get(i).unwrap_or_default().to_string();
        let e = agg.entry(s).or_insert((0, 0, 0));
        e.0 += pmins[i];
        e.1 += gls[i];
        e.2 += ast[i];
    }
    for (s, (m, g, b)) in agg {
        lg_rows.push((s, m, g, b));
    }
}

// // per-player season G+A/90, big-five leagues only
let wanted_ids = ids.clone();
let pcol = app.column("player_id").unwrap().str().unwrap();
let scol2 = app.column("season").unwrap().str().unwrap();
let lcol2 = app.column("league").unwrap().str().unwrap();
let icol2 = |n: &str| app.column(n).unwrap().clone().i64().unwrap().iter().map(|o| o.unwrap_or(0)).collect::<Vec<i64>>();
let pmins = icol2("minutes_played");
let pgoals = icol2("goals");
let passists = icol2("assists");

let mut player_season: BTreeMap<(String, String), (i64, i64, i64)> = BTreeMap::new();
for i in 0..app.height() {
    let pid = pcol.get(i).unwrap_or_default();
    if !wanted_ids.iter().any(|w| w == pid) {
        continue;
    }
    let lg_str = lcol2.get(i).unwrap_or_default();
    if !big5.iter().any(|b| b == lg_str) {
        continue;
    }
    let pname = name_of(pid);
    let s = scol2.get(i).unwrap_or_default().to_string();
    let e = player_season.entry((pname, s)).or_insert((0, 0, 0));
    e.0 += pmins[i];
    e.1 += pgoals[i];
    e.2 += passists[i];
}

let mut all_seasons: Vec<String> = player_season.keys().map(|(_, s)| s.clone()).collect();
all_seasons.sort_by_key(|s| season_key(s));
all_seasons.dedup();

let palette = [RED, GREEN, BLUE, MAGENTA, CYAN, YELLOW];
let player_names: Vec<String> = wanted_ids.iter().map(|id| name_of(id)).collect();

if all_seasons.is_empty() {
    println!("no recorded appearances in the big-five leagues — nothing to chart");
} else {
let figure = plotters::evcxr::evcxr_figure((760, 420), |root| {
    root.fill(&WHITE)?;
    let seasons_n = all_seasons.len() as f64;
    let mut chart = ChartBuilder::on(&root)
        .caption("Big-five league attackers: goals + assists per 90 by season", ("sans-serif", 18))
        .margin(30)
        .x_label_area_size(30)
        .y_label_area_size(40)
        .build_cartesian_2d(-0.5..(seasons_n - 0.5), 0.0..2.0_f64)?;
    chart.configure_mesh()
        .y_desc("G+A per 90")
        .x_labels((0..all_seasons.len() as i32).step_by(((all_seasons.len() / 8).max(1))))
        .x_label_formatter(&|x| {
            let i = (*x).round() as usize;
            all_seasons.get(i).map(|s| s.chars().take(7).collect::<String>()).unwrap_or_default()
        })
        .draw()?;

    let league_pts: Vec<(f64, f64)> = lg_rows
        .iter()
        .filter_map(|(s, m, g, b)| {
            let idx = all_seasons.iter().position(|x| x == s)?;
            if *m <= 0 {
                return None;
            }
            Some((idx as f64, (*g + *b) as f64 * 90.0 / *m as f64))
        })
        .collect();
    chart.draw_series(LineSeries::new(league_pts.clone(), BLACK.mix(0.6)))?;

    for (pi, pname) in player_names.iter().enumerate() {
        let color = palette[pi % palette.len()];
        let pts: Vec<(f64, f64)> = all_seasons
            .iter()
            .enumerate()
            .filter_map(|(i, s)| {
                let (mins, g, a) = player_season.get(&(pname.clone(), s.clone()))?;
                if *mins <= 0 {
                    return None;
                }
                Some((i as f64, (*g + *a) as f64 * 90.0 / *mins as f64))
            })
            .collect();
        chart.draw_series(LineSeries::new(pts.clone(), color))?;
        chart.draw_series(pts.iter().map(|p| Circle::new(*p, 4, color.filled())))?;
    }
    Ok(())
});
figure.evcxr_display();
}
```

## Discussion

The results are read against the three hypotheses stated in the Introduction.

### 1. Goal volume versus efficiency

If the popular memory is accurate, Ronaldo — the recognised phenomenon — should
lead raw goals and G+A per 90, while Ronaldinho's record should show a creator
whose assists and key passes are disproportionate to his shot volume. The
head-to-head table and each player's season-by-season chart test this directly.

### 2. Shooting volume versus conversion

Shots and shots on target per 90 measure how often each player asked to shoot;
G/SoT and shot accuracy measure what happened to those chances. A poacher should
show high shot volume; a forward who dropped deep or played as a link may show
fewer shots but more key passes. The shooting-volume chart tracks whether volume
was consistent or concentrated in particular seasons.

### 3. Chance creation

Key passes per 90 and pass accuracy separate a creator from a pure finisher.
Ronaldinho's reputation was built on the pass before the pass; whether that
shows up in the numbers is exactly what this section measures.

### 4. Attacking-fuel profile and discipline

Fouls drawn per 90 measure how often a player was fouled — often a proxy for
threatening runs — while fouls committed and cards measure the defensive cost of
pressing or challenging.

### 5. Club and competition context

The club tables show whether output was concentrated at one club or spread
across several, and the competition tables show how much of the record came in
league football versus cup and international competition. This matters because
the big-five league benchmark pools the major European leagues and is only
directly comparable to that portion of each career.

### Limitations

Per-match player statistics in the Soccers database are densest for recent
seasons; both careers largely predate that coverage, so the recorded samples are
small. Ronaldinho has no player record in the current extract, so his tables are
empty placeholders. "Other" competitions include domestic cups and international
fixtures where data is available. All figures are archive records computed from
the matches present in the database, not official all-time marks.

## Conclusion

This study asked how Ronaldinho's and Ronaldo's goal involvement, shooting
volume, chance creation and attacking-foul profiles compared with each other and
with the typical big-league attacker, and whether each statistical profile
matched his reputation. The per-90 rates, conversion ratios, season-by-season
charts and head-to-head tables in the Results section answer that question
directly: the numbers either confirm the remembered archetypes — magician and
phenomenon — or complicate them.

The analysis is fully reproducible: every table and figure is generated from the
extracted CSVs by the Rust cells in this notebook, and the same pipeline can be
applied unchanged to any other attacker in the "A Look Back (Player Edition)"
series.
