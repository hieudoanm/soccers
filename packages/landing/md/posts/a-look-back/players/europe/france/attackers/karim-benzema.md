---
title: 'A Look Back (Player): Karim Benzema'
description:
  "How good were the era's most celebrated retired attackers, and what separated
  a goalscorer from a creator, a stopper from a distributor?"
author: hieudoan
date: '2026-11-28T18:24'
tags: [football, analysis, player, attacker, mars, sqlite]
---

# A Look Back (Player): Karim Benzema

## Abstract

How good were the era's most celebrated retired attackers, and what separated a
goalscorer from a creator, a stopper from a distributor? This study answers it
for **Karim Benzema** — striker, KB9 — using per-match player statistics drawn
from the Soccers football database. Every rate is expressed per 90 minutes so
that longevity and cameos are not confused with quality, and each player is
benchmarked against the average attacker in the same league and season he
played. All computation runs in Rust inside a `.mars` notebook (polars +
plotters — charts as inline SVG), and every table and figure is generated from
the extracted CSVs.

## Keywords

**Keywords:** football, analysis, player, attacker, karim-benzema, mars, sqlite

## Table of contents

- [Abstract](#abstract)
- [Keywords](#keywords)
- [Introduction](#introduction)
- [Methods](#methods)
- [Results](#results)
  - [Coverage](#coverage)
  - [Data loading and match context](#data-loading-and-match-context)
  - [Career overview](#career-overview)
  - [Karim Benzema: season-by-season](#karim-benzema-season-by-season)
  - [Karim Benzema: competitions](#karim-benzema-competitions)
  - [Karim Benzema: clubs](#karim-benzema-clubs)
  - [Karim Benzema: goals and assists by season](#karim-benzema-goals-and-assists-by-season)
  - [Head-to-head: the retired attackers](#head-to-head-the-retired-attackers)
  - [Attacking output vs the striker average](#attacking-output-vs-the-striker-average)
  - [Benchmark comparison](#benchmark-comparison)
- [Discussion](#discussion)
- [Conclusion](#conclusion)

## Introduction

This edition of the "A Look Back (Player Edition)" series profiles 19 retired
attackers — Miroslav Klose, Dennis Bergkamp, Francesco Totti, Thierry Henry,
David Villa, Raúl, Zlatan Ibrahimović, Alexis Sánchez, Gareth Bale, Samuel
Eto'o, Didier Drogba, David Beckham, Karim Benzema, Cristiano Ronaldo, Ángel Di
María, Carlos Tevez, Kun Agüero, Lionel Messi, Ronaldo — whose careers defined
European football across three decades.

This edition turns to **Karim Benzema** (striker, KB9) — Lyon, Real Madrid and
France's complete centre-forward, a technically refined striker whose link play
and big-game scoring powered Real's three consecutive Champions Leagues and
France's 2018 World Cup win before retiring in 2025. He is profiled alongside
Miroslav Klose, Dennis Bergkamp, Francesco Totti, Thierry Henry, David Villa,
Raúl, Zlatan Ibrahimović, Alexis Sánchez, Gareth Bale, Samuel Eto'o, Didier
Drogba, David Beckham, Cristiano Ronaldo, Ángel Di María, Carlos Tevez, Kun
Agüero, Lionel Messi and Ronaldo.

Where a striker's record is measured in goals and a midfielder's in chances
created, every career is measured in what the numbers can and cannot prove. This
notebook focuses on the statistics that define the position and benchmarks each
player against the average attacker from the same league and season — the
fairest comparison available when the careers span different leagues and eras.

The guiding question:

> **Across the matches the database covers, how did Karim Benzema's per-90
> output compare with the other retired attackers and with the typical attacker
> of his league and season — and did the numbers match the way he is
> remembered?**

## Methods

Data were extracted from the Soccers football database (`packages/data`) as CSV
snapshots: `player` (identities and positions), `player_match_stat` (one row per
player per match), `matches` (fixture context: date, season, league, home/away,
score, team ids) and `team` (club names).

The analysis runs entirely in Rust inside the notebook: **polars** loads the
CSVs and filters the 19 players' rows; plain Rust joins match context by fixture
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
- _Striker benchmark_: for each (league, season) pool, every player whose
  `position` matches the attacker profile contributes goals + assists (or
  defensive actions) and minutes; each player's benchmark is the
  minutes-weighted average of the pools in which he played — so a La Liga career
  is compared with La Liga players, a Serie A career with Serie A players.

**Coverage caveats.** The `tackles`, `rating` and `goals_conceded` columns of
`player_match_stat` are unpopulated in this extract and are not used.
Player-level coverage is densest for recent seasons; the earlier years in which
these attackers played most of their football are patchy, and international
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
patchier for the earlier years in which these attackers played most of their
football — and the international matches that made them famous are largely
absent. The coverage cell below reports, for each player, the appearances and
minutes actually recorded, so that every later table can be read against the
sample it describes. For Karim Benzema in particular the recorded sample may be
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
let wanted = ["Miroslav Klose", "Dennis Bergkamp", "Francesco Totti", "Thierry Henry", "David Villa Sánchez", "Raúl González Blanco", "Zlatan Ibrahimović", "Alexis Alejandro Sánchez Sánchez", "Gareth Frank Bale", "Samuel Eto''o Fils", "Didier Yves Drogba Tébily", "David Beckham", "Karim Benzema", "Cristiano Ronaldo dos Santos Aveiro", "Ángel Fabián Di María Hernández", "Carlos Alberto Tevez", "Sergio Leonel Agüero del Castillo", "Lionel Andrés Messi Cuccittini", "Ronaldo Luíz Nazário de Lima"];
let short = ["Miroslav Klose", "Dennis Bergkamp", "Francesco Totti", "Thierry Henry", "David Villa", "Raúl", "Zlatan Ibrahimović", "Alexis Sánchez", "Gareth Bale", "Samuel Eto'o", "Didier Drogba", "David Beckham", "Karim Benzema", "Cristiano Ronaldo", "Ángel Di María", "Carlos Tevez", "Kun Agüero", "Lionel Messi", "Ronaldo"];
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
st = st.with_column(col("pass_accuracy").cast(DataType::Float64));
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
        col("shots_on_target"), col("pass_accuracy"), col("duels_won"),
        col("duels_lost"), col("tackles"), col("interceptions"),
        col("fouls_committed"), col("fouls_drawn"), col("yellow_cards"),
        col("red_cards"), col("team_id"),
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
Miroslav Klose -> player_id 14557
Dennis Bergkamp -> player_id 17630
Francesco Totti -> player_id 14415
Thierry Henry -> player_id 12440
David Villa Sánchez -> player_id 12724
Raúl González Blanco -> player_id 12591
Zlatan Ibrahimović -> player_id 12417
Alexis Alejandro Sánchez Sánchez -> player_id 12865
Gareth Frank Bale -> player_id 11861
Samuel Eto''o Fils -> player_id 13382
Didier Yves Drogba Tébily -> player_id 16455
David Beckham -> player_id 13552
Karim Benzema -> player_id 11851
Cristiano Ronaldo dos Santos Aveiro -> player_id 11860
Ángel Fabián Di María Hernández -> player_id 12760
Carlos Alberto Tevez -> player_id 16499
Sergio Leonel Agüero del Castillo -> player_id 12622
Lionel Andrés Messi Cuccittini -> player_id 11814
Ronaldo Luíz Nazário de Lima -> player_id 13556
player-match rows for the three players: 1428
appearance rows: 1316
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

```text
Miroslav Klose -> player_id 14557
Dennis Bergkamp -> player_id 17630
Francesco Totti -> player_id 14415
Thierry Henry -> player_id 12440
David Villa Sánchez -> player_id 12724
Raúl González Blanco -> player_id 12591
Zlatan Ibrahimović -> player_id 12417
Alexis Alejandro Sánchez Sánchez -> player_id 12865
Gareth Frank Bale -> player_id 11861
Samuel Eto''o Fils -> player_id 13382
Didier Yves Drogba Tébily -> player_id 16455
David Beckham -> player_id 13552
Karim Benzema -> player_id 11851
Cristiano Ronaldo dos Santos Aveiro -> player_id 11860
Ángel Fabián Di María Hernández -> player_id 12760
Carlos Alberto Tevez -> player_id 16499
Sergio Leonel Agüero del Castillo -> player_id 12622
Lionel Andrés Messi Cuccittini -> player_id 11814
Ronaldo Luíz Nazário de Lima -> player_id 13556
player-match rows for the three players: 1428
appearance rows: 1316
```

| player             | apps | 90s | first season | last season | competitions | clubs | goals | assists |
| ------------------ | ---- | --- | ------------ | ----------- | ------------ | ----- | ----- | ------- |
| Miroslav Klose     | 21   | 17  | 2009         | 2015        | 2            | 2     | 7     | 4       |
| Dennis Bergkamp    | 24   | 20  | 2003         | 2003        | 1            | 1     | 4     | 6       |
| Francesco Totti    | 10   | 8   | 2015         | 2015        | 1            | 1     | 5     | 2       |
| Thierry Henry      | 98   | 84  | 2003         | 2009        | 3            | 2     | 63    | 16      |
| David Villa        | 68   | 57  | 2006         | 2013        | 2            | 3     | 32    | 9       |
| Raúl               | 7    | 6   | 2005         | 2009        | 1            | 1     | 2     | 0       |
| Zlatan Ibrahimović | 52   | 47  | 2009         | 2015        | 2            | 2     | 48    | 20      |
| Alexis Sánchez     | 101  | 86  | 2011         | 2024        | 4            | 4     | 40    | 17      |
| Gareth Bale        | 40   | 33  | 2013         | 2022        | 3            | 2     | 25    | 13      |
| Samuel Eto'o       | 77   | 70  | 2004         | 2009        | 2            | 2     | 66    | 16      |
| Didier Drogba      | 1    | 1   | 2011         | 2011        | 1            | 1     | 2     | 0       |
| David Beckham      | 2    | 2   | 1999         | 2005        | 2            | 2     | 0     | 0       |
| Karim Benzema      | 54   | 47  | 2009         | 2020        | 3            | 2     | 35    | 9       |
| Cristiano Ronaldo  | 75   | 67  | 2003         | 2024        | 4            | 3     | 59    | 14      |
| Ángel Di María     | 67   | 56  | 2010         | 2024        | 4            | 3     | 16    | 25      |
| Carlos Tevez       | 2    | 2   | 2008         | 2014        | 1            | 2     | 0     | 0       |
| Kun Agüero         | 41   | 34  | 2007         | 2018        | 3            | 3     | 31    | 3       |
| Lionel Messi       | 575  | 512 | 2004         | 2024        | 4            | 4     | 495   | 219     |
| Ronaldo            | 1    | 1   | 2005         | 2005        | 1            | 1     | 0     | 0       |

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

```text
Miroslav Klose -> player_id 14557
Dennis Bergkamp -> player_id 17630
Francesco Totti -> player_id 14415
Thierry Henry -> player_id 12440
David Villa Sánchez -> player_id 12724
Raúl González Blanco -> player_id 12591
Zlatan Ibrahimović -> player_id 12417
Alexis Alejandro Sánchez Sánchez -> player_id 12865
Gareth Frank Bale -> player_id 11861
Samuel Eto''o Fils -> player_id 13382
Didier Yves Drogba Tébily -> player_id 16455
David Beckham -> player_id 13552
Karim Benzema -> player_id 11851
Cristiano Ronaldo dos Santos Aveiro -> player_id 11860
Ángel Fabián Di María Hernández -> player_id 12760
Carlos Alberto Tevez -> player_id 16499
Sergio Leonel Agüero del Castillo -> player_id 12622
Lionel Andrés Messi Cuccittini -> player_id 11814
Ronaldo Luíz Nazário de Lima -> player_id 13556
player-match rows for the three players: 1428
appearance rows: 1316
```

| player             | apps | 90s | first season | last season | competitions | clubs | goals | assists |
| ------------------ | ---- | --- | ------------ | ----------- | ------------ | ----- | ----- | ------- |
| Miroslav Klose     | 21   | 17  | 2009         | 2015        | 2            | 2     | 7     | 4       |
| Dennis Bergkamp    | 24   | 20  | 2003         | 2003        | 1            | 1     | 4     | 6       |
| Francesco Totti    | 10   | 8   | 2015         | 2015        | 1            | 1     | 5     | 2       |
| Thierry Henry      | 98   | 84  | 2003         | 2009        | 3            | 2     | 63    | 16      |
| David Villa        | 68   | 57  | 2006         | 2013        | 2            | 3     | 32    | 9       |
| Raúl               | 7    | 6   | 2005         | 2009        | 1            | 1     | 2     | 0       |
| Zlatan Ibrahimović | 52   | 47  | 2009         | 2015        | 2            | 2     | 48    | 20      |
| Alexis Sánchez     | 101  | 86  | 2011         | 2024        | 4            | 4     | 40    | 17      |
| Gareth Bale        | 40   | 33  | 2013         | 2022        | 3            | 2     | 25    | 13      |
| Samuel Eto'o       | 77   | 70  | 2004         | 2009        | 2            | 2     | 66    | 16      |
| Didier Drogba      | 1    | 1   | 2011         | 2011        | 1            | 1     | 2     | 0       |
| David Beckham      | 2    | 2   | 1999         | 2005        | 2            | 2     | 0     | 0       |
| Karim Benzema      | 54   | 47  | 2009         | 2020        | 3            | 2     | 35    | 9       |
| Cristiano Ronaldo  | 75   | 67  | 2003         | 2024        | 4            | 3     | 59    | 14      |
| Ángel Di María     | 67   | 56  | 2010         | 2024        | 4            | 3     | 16    | 25      |
| Carlos Tevez       | 2    | 2   | 2008         | 2014        | 1            | 2     | 0     | 0       |
| Kun Agüero         | 41   | 34  | 2007         | 2018        | 3            | 3     | 31    | 3       |
| Lionel Messi       | 575  | 512 | 2004         | 2024        | 4            | 4     | 495   | 219     |
| Ronaldo            | 1    | 1   | 2005         | 2005        | 1            | 1     | 0     | 0       |

| player             | apps | 90s | goals | assists | G+A /90 | G /90 | A /90 | shots /90 | SoT /90 | G/SoT | shot acc | key passes /90 | pass acc | fouls drawn /90 | fouls committed /90 | cards (Y.R) |
| ------------------ | ---- | --- | ----- | ------- | ------- | ----- | ----- | --------- | ------- | ----- | -------- | -------------- | -------- | --------------- | ------------------- | ----------- |
| Alexis Sánchez     | 101  | 86  | 40    | 17      | 0.66    | 0.46  | 0.20  | 2.67      | 1.27    | 0.36  | 0.48     | 1.56           | 77.1     | 2.89            | 1.39                | 5.0         |
| Carlos Tevez       | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 2.18      | 1.09    | 0.00  | 0.50     | 0.55           | 89.5     | 1.09            | 1.09                | 0.0         |
| Cristiano Ronaldo  | 75   | 67  | 59    | 14      | 1.09    | 0.88  | 0.21  | 6.07      | 2.66    | 0.33  | 0.44     | 1.13           | 77.0     | 1.97            | 0.93                | 7.0         |
| David Beckham      | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 0.00      | 0.00    | 0.00  | 0.00     | 0.58           | 67.2     | 2.88            | 2.31                | 1.0         |
| David Villa        | 68   | 57  | 32    | 9       | 0.72    | 0.56  | 0.16  | 3.26      | 1.71    | 0.33  | 0.52     | 0.81           | 77.4     | 1.29            | 1.16                | 0.0         |
| Dennis Bergkamp    | 24   | 20  | 4     | 6       | 0.49    | 0.20  | 0.29  | 2.06      | 1.08    | 0.18  | 0.52     | 1.81           | 77.8     | 1.62            | 1.72                | 0.0         |
| Didier Drogba      | 1    | 1   | 2     | 0       | 2.00    | 2.00  | 0.00  | 6.00      | 3.00    | 0.67  | 0.50     | 0.00           | 45.7     | 2.00            | 4.00                | 0.0         |
| Francesco Totti    | 10   | 8   | 5     | 2       | 0.88    | 0.63  | 0.25  | 2.64      | 1.26    | 0.50  | 0.48     | 1.51           | 75.2     | 1.26            | 0.50                | 2.0         |
| Gareth Bale        | 40   | 33  | 25    | 13      | 1.15    | 0.76  | 0.39  | 3.73      | 1.55    | 0.49  | 0.41     | 2.06           | 71.1     | 1.52            | 1.27                | 1.0         |
| Karim Benzema      | 54   | 47  | 35    | 9       | 0.94    | 0.75  | 0.19  | 3.53      | 1.80    | 0.42  | 0.51     | 1.46           | 80.5     | 0.94            | 0.83                | 0.0         |
| Kun Agüero         | 41   | 34  | 31    | 3       | 0.99    | 0.90  | 0.09  | 4.15      | 1.97    | 0.46  | 0.48     | 0.90           | 81.3     | 1.86            | 0.81                | 1.0         |
| Lionel Messi       | 575  | 512 | 495   | 219     | 1.40    | 0.97  | 0.43  | 5.14      | 2.55    | 0.38  | 0.50     | 2.45           | 81.2     | 3.34            | 0.81                | 27.0        |
| Miroslav Klose     | 21   | 17  | 7     | 4       | 0.63    | 0.40  | 0.23  | 1.49      | 0.69    | 0.58  | 0.46     | 0.63           | 68.1     | 1.20            | 1.37                | 0.0         |
| Raúl               | 7    | 6   | 2     | 0       | 0.33    | 0.33  | 0.00  | 1.33      | 0.50    | 0.67  | 0.38     | 0.17           | 79.2     | 1.33            | 2.16                | 0.0         |
| Ronaldo            | 1    | 1   | 0     | 0       | 0.00    | 0.00  | 0.00  | 1.00      | 1.00    | 0.00  | 1.00     | 0.00           | 80.0     | 1.00            | 2.00                | 0.0         |
| Samuel Eto'o       | 77   | 70  | 66    | 16      | 1.18    | 0.95  | 0.23  | 4.34      | 2.19    | 0.43  | 0.50     | 1.62           | 75.4     | 2.08            | 1.24                | 7.0         |
| Thierry Henry      | 98   | 84  | 63    | 16      | 0.94    | 0.75  | 0.19  | 4.23      | 2.36    | 0.32  | 0.56     | 1.51           | 69.1     | 1.78            | 1.37                | 1.0         |
| Zlatan Ibrahimović | 52   | 47  | 48    | 20      | 1.45    | 1.02  | 0.43  | 4.86      | 2.39    | 0.43  | 0.49     | 1.64           | 76.1     | 1.43            | 1.45                | 0.0         |
| Ángel Di María     | 67   | 56  | 16    | 25      | 0.73    | 0.28  | 0.44  | 2.39      | 1.06    | 0.27  | 0.44     | 2.91           | 73.2     | 1.33            | 0.53                | 1.0         |

### Karim Benzema: season-by-season

```rust

// ---- Karim Benzema: season-by-season breakdown ----
let pname = "Karim Benzema";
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

```text
Miroslav Klose -> player_id 14557
Dennis Bergkamp -> player_id 17630
Francesco Totti -> player_id 14415
Thierry Henry -> player_id 12440
David Villa Sánchez -> player_id 12724
Raúl González Blanco -> player_id 12591
Zlatan Ibrahimović -> player_id 12417
Alexis Alejandro Sánchez Sánchez -> player_id 12865
Gareth Frank Bale -> player_id 11861
Samuel Eto''o Fils -> player_id 13382
Didier Yves Drogba Tébily -> player_id 16455
David Beckham -> player_id 13552
Karim Benzema -> player_id 11851
Cristiano Ronaldo dos Santos Aveiro -> player_id 11860
Ángel Fabián Di María Hernández -> player_id 12760
Carlos Alberto Tevez -> player_id 16499
Sergio Leonel Agüero del Castillo -> player_id 12622
Lionel Andrés Messi Cuccittini -> player_id 11814
Ronaldo Luíz Nazário de Lima -> player_id 13556
player-match rows for the three players: 1428
appearance rows: 1316
```

| player             | apps | 90s | first season | last season | competitions | clubs | goals | assists |
| ------------------ | ---- | --- | ------------ | ----------- | ------------ | ----- | ----- | ------- |
| Miroslav Klose     | 21   | 17  | 2009         | 2015        | 2            | 2     | 7     | 4       |
| Dennis Bergkamp    | 24   | 20  | 2003         | 2003        | 1            | 1     | 4     | 6       |
| Francesco Totti    | 10   | 8   | 2015         | 2015        | 1            | 1     | 5     | 2       |
| Thierry Henry      | 98   | 84  | 2003         | 2009        | 3            | 2     | 63    | 16      |
| David Villa        | 68   | 57  | 2006         | 2013        | 2            | 3     | 32    | 9       |
| Raúl               | 7    | 6   | 2005         | 2009        | 1            | 1     | 2     | 0       |
| Zlatan Ibrahimović | 52   | 47  | 2009         | 2015        | 2            | 2     | 48    | 20      |
| Alexis Sánchez     | 101  | 86  | 2011         | 2024        | 4            | 4     | 40    | 17      |
| Gareth Bale        | 40   | 33  | 2013         | 2022        | 3            | 2     | 25    | 13      |
| Samuel Eto'o       | 77   | 70  | 2004         | 2009        | 2            | 2     | 66    | 16      |
| Didier Drogba      | 1    | 1   | 2011         | 2011        | 1            | 1     | 2     | 0       |
| David Beckham      | 2    | 2   | 1999         | 2005        | 2            | 2     | 0     | 0       |
| Karim Benzema      | 54   | 47  | 2009         | 2020        | 3            | 2     | 35    | 9       |
| Cristiano Ronaldo  | 75   | 67  | 2003         | 2024        | 4            | 3     | 59    | 14      |
| Ángel Di María     | 67   | 56  | 2010         | 2024        | 4            | 3     | 16    | 25      |
| Carlos Tevez       | 2    | 2   | 2008         | 2014        | 1            | 2     | 0     | 0       |
| Kun Agüero         | 41   | 34  | 2007         | 2018        | 3            | 3     | 31    | 3       |
| Lionel Messi       | 575  | 512 | 2004         | 2024        | 4            | 4     | 495   | 219     |
| Ronaldo            | 1    | 1   | 2005         | 2005        | 1            | 1     | 0     | 0       |

| player             | apps | 90s | goals | assists | G+A /90 | G /90 | A /90 | shots /90 | SoT /90 | G/SoT | shot acc | key passes /90 | pass acc | fouls drawn /90 | fouls committed /90 | cards (Y.R) |
| ------------------ | ---- | --- | ----- | ------- | ------- | ----- | ----- | --------- | ------- | ----- | -------- | -------------- | -------- | --------------- | ------------------- | ----------- |
| Alexis Sánchez     | 101  | 86  | 40    | 17      | 0.66    | 0.46  | 0.20  | 2.67      | 1.27    | 0.36  | 0.48     | 1.56           | 77.1     | 2.89            | 1.39                | 5.0         |
| Carlos Tevez       | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 2.18      | 1.09    | 0.00  | 0.50     | 0.55           | 89.5     | 1.09            | 1.09                | 0.0         |
| Cristiano Ronaldo  | 75   | 67  | 59    | 14      | 1.09    | 0.88  | 0.21  | 6.07      | 2.66    | 0.33  | 0.44     | 1.13           | 77.0     | 1.97            | 0.93                | 7.0         |
| David Beckham      | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 0.00      | 0.00    | 0.00  | 0.00     | 0.58           | 67.2     | 2.88            | 2.31                | 1.0         |
| David Villa        | 68   | 57  | 32    | 9       | 0.72    | 0.56  | 0.16  | 3.26      | 1.71    | 0.33  | 0.52     | 0.81           | 77.4     | 1.29            | 1.16                | 0.0         |
| Dennis Bergkamp    | 24   | 20  | 4     | 6       | 0.49    | 0.20  | 0.29  | 2.06      | 1.08    | 0.18  | 0.52     | 1.81           | 77.8     | 1.62            | 1.72                | 0.0         |
| Didier Drogba      | 1    | 1   | 2     | 0       | 2.00    | 2.00  | 0.00  | 6.00      | 3.00    | 0.67  | 0.50     | 0.00           | 45.7     | 2.00            | 4.00                | 0.0         |
| Francesco Totti    | 10   | 8   | 5     | 2       | 0.88    | 0.63  | 0.25  | 2.64      | 1.26    | 0.50  | 0.48     | 1.51           | 75.2     | 1.26            | 0.50                | 2.0         |
| Gareth Bale        | 40   | 33  | 25    | 13      | 1.15    | 0.76  | 0.39  | 3.73      | 1.55    | 0.49  | 0.41     | 2.06           | 71.1     | 1.52            | 1.27                | 1.0         |
| Karim Benzema      | 54   | 47  | 35    | 9       | 0.94    | 0.75  | 0.19  | 3.53      | 1.80    | 0.42  | 0.51     | 1.46           | 80.5     | 0.94            | 0.83                | 0.0         |
| Kun Agüero         | 41   | 34  | 31    | 3       | 0.99    | 0.90  | 0.09  | 4.15      | 1.97    | 0.46  | 0.48     | 0.90           | 81.3     | 1.86            | 0.81                | 1.0         |
| Lionel Messi       | 575  | 512 | 495   | 219     | 1.40    | 0.97  | 0.43  | 5.14      | 2.55    | 0.38  | 0.50     | 2.45           | 81.2     | 3.34            | 0.81                | 27.0        |
| Miroslav Klose     | 21   | 17  | 7     | 4       | 0.63    | 0.40  | 0.23  | 1.49      | 0.69    | 0.58  | 0.46     | 0.63           | 68.1     | 1.20            | 1.37                | 0.0         |
| Raúl               | 7    | 6   | 2     | 0       | 0.33    | 0.33  | 0.00  | 1.33      | 0.50    | 0.67  | 0.38     | 0.17           | 79.2     | 1.33            | 2.16                | 0.0         |
| Ronaldo            | 1    | 1   | 0     | 0       | 0.00    | 0.00  | 0.00  | 1.00      | 1.00    | 0.00  | 1.00     | 0.00           | 80.0     | 1.00            | 2.00                | 0.0         |
| Samuel Eto'o       | 77   | 70  | 66    | 16      | 1.18    | 0.95  | 0.23  | 4.34      | 2.19    | 0.43  | 0.50     | 1.62           | 75.4     | 2.08            | 1.24                | 7.0         |
| Thierry Henry      | 98   | 84  | 63    | 16      | 0.94    | 0.75  | 0.19  | 4.23      | 2.36    | 0.32  | 0.56     | 1.51           | 69.1     | 1.78            | 1.37                | 1.0         |
| Zlatan Ibrahimović | 52   | 47  | 48    | 20      | 1.45    | 1.02  | 0.43  | 4.86      | 2.39    | 0.43  | 0.49     | 1.64           | 76.1     | 1.43            | 1.45                | 0.0         |
| Ángel Di María     | 67   | 56  | 16    | 25      | 0.73    | 0.28  | 0.44  | 2.39      | 1.06    | 0.27  | 0.44     | 2.91           | 73.2     | 1.33            | 0.53                | 1.0         |

| season | league  | apps | 90s | goals | assists | G+A /90 | shots /90 | SoT /90 | G/SoT | key passes /90 | fouls drawn /90 |
| ------ | ------- | ---- | --- | ----- | ------- | ------- | --------- | ------- | ----- | -------------- | --------------- |
| 2009   | La Liga | 1    | 1   | 0     | 0       | 0.00    | 3.38      | 0.00    | 0.00  | 1.12           | 0.00            |
| 2010   | La Liga | 2    | 2   | 0     | 0       | 0.00    | 0.62      | 0.62    | 0.00  | 0.00           | 1.85            |
| 2011   | La Liga | 2    | 2   | 1     | 0       | 0.49    | 3.44      | 1.97    | 0.25  | 0.98           | 0.00            |
| 2012   | La Liga | 2    | 1   | 1     | 1       | 1.54    | 2.31      | 1.54    | 0.50  | 1.54           | 3.08            |
| 2013   | La Liga | 2    | 2   | 2     | 0       | 1.26    | 5.03      | 2.52    | 0.50  | 1.89           | 0.63            |
| 2014   | La Liga | 2    | 2   | 1     | 1       | 1.09    | 4.36      | 2.73    | 0.20  | 2.73           | 1.09            |
| 2015   | La Liga | 28   | 24  | 24    | 5       | 1.22    | 4.22      | 2.23    | 0.45  | 1.56           | 1.18            |
| 2016   | La Liga | 3    | 3   | 0     | 0       | 0.00    | 1.54      | 0.77    | 0.00  | 1.15           | 0.38            |
| 2017   | La Liga | 3    | 2   | 1     | 1       | 0.80    | 2.80      | 1.20    | 0.33  | 2.40           | 0.40            |
| 2018   | La Liga | 1    | 1   | 0     | 0       | 0.00    | 2.00      | 1.00    | 0.00  | 1.00           | 0.00            |
| 2019   | La Liga | 2    | 2   | 0     | 0       | 0.00    | 2.50      | 1.00    | 0.00  | 1.00           | 2.00            |
| 2020   | La Liga | 6    | 6   | 5     | 1       | 1.07    | 3.02      | 1.24    | 0.71  | 1.07           | 0.00            |

### Karim Benzema: competitions

```rust

// ---- Karim Benzema: output by competition ----
let pname = "Karim Benzema";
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

```text
Miroslav Klose -> player_id 14557
Dennis Bergkamp -> player_id 17630
Francesco Totti -> player_id 14415
Thierry Henry -> player_id 12440
David Villa Sánchez -> player_id 12724
Raúl González Blanco -> player_id 12591
Zlatan Ibrahimović -> player_id 12417
Alexis Alejandro Sánchez Sánchez -> player_id 12865
Gareth Frank Bale -> player_id 11861
Samuel Eto''o Fils -> player_id 13382
Didier Yves Drogba Tébily -> player_id 16455
David Beckham -> player_id 13552
Karim Benzema -> player_id 11851
Cristiano Ronaldo dos Santos Aveiro -> player_id 11860
Ángel Fabián Di María Hernández -> player_id 12760
Carlos Alberto Tevez -> player_id 16499
Sergio Leonel Agüero del Castillo -> player_id 12622
Lionel Andrés Messi Cuccittini -> player_id 11814
Ronaldo Luíz Nazário de Lima -> player_id 13556
player-match rows for the three players: 1428
appearance rows: 1316
```

| player             | apps | 90s | first season | last season | competitions | clubs | goals | assists |
| ------------------ | ---- | --- | ------------ | ----------- | ------------ | ----- | ----- | ------- |
| Miroslav Klose     | 21   | 17  | 2009         | 2015        | 2            | 2     | 7     | 4       |
| Dennis Bergkamp    | 24   | 20  | 2003         | 2003        | 1            | 1     | 4     | 6       |
| Francesco Totti    | 10   | 8   | 2015         | 2015        | 1            | 1     | 5     | 2       |
| Thierry Henry      | 98   | 84  | 2003         | 2009        | 3            | 2     | 63    | 16      |
| David Villa        | 68   | 57  | 2006         | 2013        | 2            | 3     | 32    | 9       |
| Raúl               | 7    | 6   | 2005         | 2009        | 1            | 1     | 2     | 0       |
| Zlatan Ibrahimović | 52   | 47  | 2009         | 2015        | 2            | 2     | 48    | 20      |
| Alexis Sánchez     | 101  | 86  | 2011         | 2024        | 4            | 4     | 40    | 17      |
| Gareth Bale        | 40   | 33  | 2013         | 2022        | 3            | 2     | 25    | 13      |
| Samuel Eto'o       | 77   | 70  | 2004         | 2009        | 2            | 2     | 66    | 16      |
| Didier Drogba      | 1    | 1   | 2011         | 2011        | 1            | 1     | 2     | 0       |
| David Beckham      | 2    | 2   | 1999         | 2005        | 2            | 2     | 0     | 0       |
| Karim Benzema      | 54   | 47  | 2009         | 2020        | 3            | 2     | 35    | 9       |
| Cristiano Ronaldo  | 75   | 67  | 2003         | 2024        | 4            | 3     | 59    | 14      |
| Ángel Di María     | 67   | 56  | 2010         | 2024        | 4            | 3     | 16    | 25      |
| Carlos Tevez       | 2    | 2   | 2008         | 2014        | 1            | 2     | 0     | 0       |
| Kun Agüero         | 41   | 34  | 2007         | 2018        | 3            | 3     | 31    | 3       |
| Lionel Messi       | 575  | 512 | 2004         | 2024        | 4            | 4     | 495   | 219     |
| Ronaldo            | 1    | 1   | 2005         | 2005        | 1            | 1     | 0     | 0       |

| player             | apps | 90s | goals | assists | G+A /90 | G /90 | A /90 | shots /90 | SoT /90 | G/SoT | shot acc | key passes /90 | pass acc | fouls drawn /90 | fouls committed /90 | cards (Y.R) |
| ------------------ | ---- | --- | ----- | ------- | ------- | ----- | ----- | --------- | ------- | ----- | -------- | -------------- | -------- | --------------- | ------------------- | ----------- |
| Alexis Sánchez     | 101  | 86  | 40    | 17      | 0.66    | 0.46  | 0.20  | 2.67      | 1.27    | 0.36  | 0.48     | 1.56           | 77.1     | 2.89            | 1.39                | 5.0         |
| Carlos Tevez       | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 2.18      | 1.09    | 0.00  | 0.50     | 0.55           | 89.5     | 1.09            | 1.09                | 0.0         |
| Cristiano Ronaldo  | 75   | 67  | 59    | 14      | 1.09    | 0.88  | 0.21  | 6.07      | 2.66    | 0.33  | 0.44     | 1.13           | 77.0     | 1.97            | 0.93                | 7.0         |
| David Beckham      | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 0.00      | 0.00    | 0.00  | 0.00     | 0.58           | 67.2     | 2.88            | 2.31                | 1.0         |
| David Villa        | 68   | 57  | 32    | 9       | 0.72    | 0.56  | 0.16  | 3.26      | 1.71    | 0.33  | 0.52     | 0.81           | 77.4     | 1.29            | 1.16                | 0.0         |
| Dennis Bergkamp    | 24   | 20  | 4     | 6       | 0.49    | 0.20  | 0.29  | 2.06      | 1.08    | 0.18  | 0.52     | 1.81           | 77.8     | 1.62            | 1.72                | 0.0         |
| Didier Drogba      | 1    | 1   | 2     | 0       | 2.00    | 2.00  | 0.00  | 6.00      | 3.00    | 0.67  | 0.50     | 0.00           | 45.7     | 2.00            | 4.00                | 0.0         |
| Francesco Totti    | 10   | 8   | 5     | 2       | 0.88    | 0.63  | 0.25  | 2.64      | 1.26    | 0.50  | 0.48     | 1.51           | 75.2     | 1.26            | 0.50                | 2.0         |
| Gareth Bale        | 40   | 33  | 25    | 13      | 1.15    | 0.76  | 0.39  | 3.73      | 1.55    | 0.49  | 0.41     | 2.06           | 71.1     | 1.52            | 1.27                | 1.0         |
| Karim Benzema      | 54   | 47  | 35    | 9       | 0.94    | 0.75  | 0.19  | 3.53      | 1.80    | 0.42  | 0.51     | 1.46           | 80.5     | 0.94            | 0.83                | 0.0         |
| Kun Agüero         | 41   | 34  | 31    | 3       | 0.99    | 0.90  | 0.09  | 4.15      | 1.97    | 0.46  | 0.48     | 0.90           | 81.3     | 1.86            | 0.81                | 1.0         |
| Lionel Messi       | 575  | 512 | 495   | 219     | 1.40    | 0.97  | 0.43  | 5.14      | 2.55    | 0.38  | 0.50     | 2.45           | 81.2     | 3.34            | 0.81                | 27.0        |
| Miroslav Klose     | 21   | 17  | 7     | 4       | 0.63    | 0.40  | 0.23  | 1.49      | 0.69    | 0.58  | 0.46     | 0.63           | 68.1     | 1.20            | 1.37                | 0.0         |
| Raúl               | 7    | 6   | 2     | 0       | 0.33    | 0.33  | 0.00  | 1.33      | 0.50    | 0.67  | 0.38     | 0.17           | 79.2     | 1.33            | 2.16                | 0.0         |
| Ronaldo            | 1    | 1   | 0     | 0       | 0.00    | 0.00  | 0.00  | 1.00      | 1.00    | 0.00  | 1.00     | 0.00           | 80.0     | 1.00            | 2.00                | 0.0         |
| Samuel Eto'o       | 77   | 70  | 66    | 16      | 1.18    | 0.95  | 0.23  | 4.34      | 2.19    | 0.43  | 0.50     | 1.62           | 75.4     | 2.08            | 1.24                | 7.0         |
| Thierry Henry      | 98   | 84  | 63    | 16      | 0.94    | 0.75  | 0.19  | 4.23      | 2.36    | 0.32  | 0.56     | 1.51           | 69.1     | 1.78            | 1.37                | 1.0         |
| Zlatan Ibrahimović | 52   | 47  | 48    | 20      | 1.45    | 1.02  | 0.43  | 4.86      | 2.39    | 0.43  | 0.49     | 1.64           | 76.1     | 1.43            | 1.45                | 0.0         |
| Ángel Di María     | 67   | 56  | 16    | 25      | 0.73    | 0.28  | 0.44  | 2.39      | 1.06    | 0.27  | 0.44     | 2.91           | 73.2     | 1.33            | 0.53                | 1.0         |

| season | league  | apps | 90s | goals | assists | G+A /90 | shots /90 | SoT /90 | G/SoT | key passes /90 | fouls drawn /90 |
| ------ | ------- | ---- | --- | ----- | ------- | ------- | --------- | ------- | ----- | -------------- | --------------- |
| 2009   | La Liga | 1    | 1   | 0     | 0       | 0.00    | 3.38      | 0.00    | 0.00  | 1.12           | 0.00            |
| 2010   | La Liga | 2    | 2   | 0     | 0       | 0.00    | 0.62      | 0.62    | 0.00  | 0.00           | 1.85            |
| 2011   | La Liga | 2    | 2   | 1     | 0       | 0.49    | 3.44      | 1.97    | 0.25  | 0.98           | 0.00            |
| 2012   | La Liga | 2    | 1   | 1     | 1       | 1.54    | 2.31      | 1.54    | 0.50  | 1.54           | 3.08            |
| 2013   | La Liga | 2    | 2   | 2     | 0       | 1.26    | 5.03      | 2.52    | 0.50  | 1.89           | 0.63            |
| 2014   | La Liga | 2    | 2   | 1     | 1       | 1.09    | 4.36      | 2.73    | 0.20  | 2.73           | 1.09            |
| 2015   | La Liga | 28   | 24  | 24    | 5       | 1.22    | 4.22      | 2.23    | 0.45  | 1.56           | 1.18            |
| 2016   | La Liga | 3    | 3   | 0     | 0       | 0.00    | 1.54      | 0.77    | 0.00  | 1.15           | 0.38            |
| 2017   | La Liga | 3    | 2   | 1     | 1       | 0.80    | 2.80      | 1.20    | 0.33  | 2.40           | 0.40            |
| 2018   | La Liga | 1    | 1   | 0     | 0       | 0.00    | 2.00      | 1.00    | 0.00  | 1.00           | 0.00            |
| 2019   | La Liga | 2    | 2   | 0     | 0       | 0.00    | 2.50      | 1.00    | 0.00  | 1.00           | 2.00            |
| 2020   | La Liga | 6    | 6   | 5     | 1       | 1.07    | 3.02      | 1.24    | 0.71  | 1.07           | 0.00            |

| competition      | apps | goals | assists | G+A /90 | shots /90 | SoT /90 | G/SoT | key passes /90 | fouls drawn /90 |
| ---------------- | ---- | ----- | ------- | ------- | --------- | ------- | ----- | -------------- | --------------- |
| Champions League | 4    | 1     | 0       | 0.28    | 1.97      | 1.13    | 0.25  | 1.13           | 0.85            |
| La Liga          | 46   | 30    | 9       | 0.99    | 3.74      | 1.91    | 0.40  | 1.55           | 1.04            |
| Other            | 4    | 4     | 0       | 1.04    | 2.86      | 1.30    | 0.80  | 0.78           | 0.00            |

### Karim Benzema: clubs

```rust

// ---- Karim Benzema: clubs ----
let pname = "Karim Benzema";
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

```text
Miroslav Klose -> player_id 14557
Dennis Bergkamp -> player_id 17630
Francesco Totti -> player_id 14415
Thierry Henry -> player_id 12440
David Villa Sánchez -> player_id 12724
Raúl González Blanco -> player_id 12591
Zlatan Ibrahimović -> player_id 12417
Alexis Alejandro Sánchez Sánchez -> player_id 12865
Gareth Frank Bale -> player_id 11861
Samuel Eto''o Fils -> player_id 13382
Didier Yves Drogba Tébily -> player_id 16455
David Beckham -> player_id 13552
Karim Benzema -> player_id 11851
Cristiano Ronaldo dos Santos Aveiro -> player_id 11860
Ángel Fabián Di María Hernández -> player_id 12760
Carlos Alberto Tevez -> player_id 16499
Sergio Leonel Agüero del Castillo -> player_id 12622
Lionel Andrés Messi Cuccittini -> player_id 11814
Ronaldo Luíz Nazário de Lima -> player_id 13556
player-match rows for the three players: 1428
appearance rows: 1316
```

| player             | apps | 90s | first season | last season | competitions | clubs | goals | assists |
| ------------------ | ---- | --- | ------------ | ----------- | ------------ | ----- | ----- | ------- |
| Miroslav Klose     | 21   | 17  | 2009         | 2015        | 2            | 2     | 7     | 4       |
| Dennis Bergkamp    | 24   | 20  | 2003         | 2003        | 1            | 1     | 4     | 6       |
| Francesco Totti    | 10   | 8   | 2015         | 2015        | 1            | 1     | 5     | 2       |
| Thierry Henry      | 98   | 84  | 2003         | 2009        | 3            | 2     | 63    | 16      |
| David Villa        | 68   | 57  | 2006         | 2013        | 2            | 3     | 32    | 9       |
| Raúl               | 7    | 6   | 2005         | 2009        | 1            | 1     | 2     | 0       |
| Zlatan Ibrahimović | 52   | 47  | 2009         | 2015        | 2            | 2     | 48    | 20      |
| Alexis Sánchez     | 101  | 86  | 2011         | 2024        | 4            | 4     | 40    | 17      |
| Gareth Bale        | 40   | 33  | 2013         | 2022        | 3            | 2     | 25    | 13      |
| Samuel Eto'o       | 77   | 70  | 2004         | 2009        | 2            | 2     | 66    | 16      |
| Didier Drogba      | 1    | 1   | 2011         | 2011        | 1            | 1     | 2     | 0       |
| David Beckham      | 2    | 2   | 1999         | 2005        | 2            | 2     | 0     | 0       |
| Karim Benzema      | 54   | 47  | 2009         | 2020        | 3            | 2     | 35    | 9       |
| Cristiano Ronaldo  | 75   | 67  | 2003         | 2024        | 4            | 3     | 59    | 14      |
| Ángel Di María     | 67   | 56  | 2010         | 2024        | 4            | 3     | 16    | 25      |
| Carlos Tevez       | 2    | 2   | 2008         | 2014        | 1            | 2     | 0     | 0       |
| Kun Agüero         | 41   | 34  | 2007         | 2018        | 3            | 3     | 31    | 3       |
| Lionel Messi       | 575  | 512 | 2004         | 2024        | 4            | 4     | 495   | 219     |
| Ronaldo            | 1    | 1   | 2005         | 2005        | 1            | 1     | 0     | 0       |

| player             | apps | 90s | goals | assists | G+A /90 | G /90 | A /90 | shots /90 | SoT /90 | G/SoT | shot acc | key passes /90 | pass acc | fouls drawn /90 | fouls committed /90 | cards (Y.R) |
| ------------------ | ---- | --- | ----- | ------- | ------- | ----- | ----- | --------- | ------- | ----- | -------- | -------------- | -------- | --------------- | ------------------- | ----------- |
| Alexis Sánchez     | 101  | 86  | 40    | 17      | 0.66    | 0.46  | 0.20  | 2.67      | 1.27    | 0.36  | 0.48     | 1.56           | 77.1     | 2.89            | 1.39                | 5.0         |
| Carlos Tevez       | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 2.18      | 1.09    | 0.00  | 0.50     | 0.55           | 89.5     | 1.09            | 1.09                | 0.0         |
| Cristiano Ronaldo  | 75   | 67  | 59    | 14      | 1.09    | 0.88  | 0.21  | 6.07      | 2.66    | 0.33  | 0.44     | 1.13           | 77.0     | 1.97            | 0.93                | 7.0         |
| David Beckham      | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 0.00      | 0.00    | 0.00  | 0.00     | 0.58           | 67.2     | 2.88            | 2.31                | 1.0         |
| David Villa        | 68   | 57  | 32    | 9       | 0.72    | 0.56  | 0.16  | 3.26      | 1.71    | 0.33  | 0.52     | 0.81           | 77.4     | 1.29            | 1.16                | 0.0         |
| Dennis Bergkamp    | 24   | 20  | 4     | 6       | 0.49    | 0.20  | 0.29  | 2.06      | 1.08    | 0.18  | 0.52     | 1.81           | 77.8     | 1.62            | 1.72                | 0.0         |
| Didier Drogba      | 1    | 1   | 2     | 0       | 2.00    | 2.00  | 0.00  | 6.00      | 3.00    | 0.67  | 0.50     | 0.00           | 45.7     | 2.00            | 4.00                | 0.0         |
| Francesco Totti    | 10   | 8   | 5     | 2       | 0.88    | 0.63  | 0.25  | 2.64      | 1.26    | 0.50  | 0.48     | 1.51           | 75.2     | 1.26            | 0.50                | 2.0         |
| Gareth Bale        | 40   | 33  | 25    | 13      | 1.15    | 0.76  | 0.39  | 3.73      | 1.55    | 0.49  | 0.41     | 2.06           | 71.1     | 1.52            | 1.27                | 1.0         |
| Karim Benzema      | 54   | 47  | 35    | 9       | 0.94    | 0.75  | 0.19  | 3.53      | 1.80    | 0.42  | 0.51     | 1.46           | 80.5     | 0.94            | 0.83                | 0.0         |
| Kun Agüero         | 41   | 34  | 31    | 3       | 0.99    | 0.90  | 0.09  | 4.15      | 1.97    | 0.46  | 0.48     | 0.90           | 81.3     | 1.86            | 0.81                | 1.0         |
| Lionel Messi       | 575  | 512 | 495   | 219     | 1.40    | 0.97  | 0.43  | 5.14      | 2.55    | 0.38  | 0.50     | 2.45           | 81.2     | 3.34            | 0.81                | 27.0        |
| Miroslav Klose     | 21   | 17  | 7     | 4       | 0.63    | 0.40  | 0.23  | 1.49      | 0.69    | 0.58  | 0.46     | 0.63           | 68.1     | 1.20            | 1.37                | 0.0         |
| Raúl               | 7    | 6   | 2     | 0       | 0.33    | 0.33  | 0.00  | 1.33      | 0.50    | 0.67  | 0.38     | 0.17           | 79.2     | 1.33            | 2.16                | 0.0         |
| Ronaldo            | 1    | 1   | 0     | 0       | 0.00    | 0.00  | 0.00  | 1.00      | 1.00    | 0.00  | 1.00     | 0.00           | 80.0     | 1.00            | 2.00                | 0.0         |
| Samuel Eto'o       | 77   | 70  | 66    | 16      | 1.18    | 0.95  | 0.23  | 4.34      | 2.19    | 0.43  | 0.50     | 1.62           | 75.4     | 2.08            | 1.24                | 7.0         |
| Thierry Henry      | 98   | 84  | 63    | 16      | 0.94    | 0.75  | 0.19  | 4.23      | 2.36    | 0.32  | 0.56     | 1.51           | 69.1     | 1.78            | 1.37                | 1.0         |
| Zlatan Ibrahimović | 52   | 47  | 48    | 20      | 1.45    | 1.02  | 0.43  | 4.86      | 2.39    | 0.43  | 0.49     | 1.64           | 76.1     | 1.43            | 1.45                | 0.0         |
| Ángel Di María     | 67   | 56  | 16    | 25      | 0.73    | 0.28  | 0.44  | 2.39      | 1.06    | 0.27  | 0.44     | 2.91           | 73.2     | 1.33            | 0.53                | 1.0         |

| season | league  | apps | 90s | goals | assists | G+A /90 | shots /90 | SoT /90 | G/SoT | key passes /90 | fouls drawn /90 |
| ------ | ------- | ---- | --- | ----- | ------- | ------- | --------- | ------- | ----- | -------------- | --------------- |
| 2009   | La Liga | 1    | 1   | 0     | 0       | 0.00    | 3.38      | 0.00    | 0.00  | 1.12           | 0.00            |
| 2010   | La Liga | 2    | 2   | 0     | 0       | 0.00    | 0.62      | 0.62    | 0.00  | 0.00           | 1.85            |
| 2011   | La Liga | 2    | 2   | 1     | 0       | 0.49    | 3.44      | 1.97    | 0.25  | 0.98           | 0.00            |
| 2012   | La Liga | 2    | 1   | 1     | 1       | 1.54    | 2.31      | 1.54    | 0.50  | 1.54           | 3.08            |
| 2013   | La Liga | 2    | 2   | 2     | 0       | 1.26    | 5.03      | 2.52    | 0.50  | 1.89           | 0.63            |
| 2014   | La Liga | 2    | 2   | 1     | 1       | 1.09    | 4.36      | 2.73    | 0.20  | 2.73           | 1.09            |
| 2015   | La Liga | 28   | 24  | 24    | 5       | 1.22    | 4.22      | 2.23    | 0.45  | 1.56           | 1.18            |
| 2016   | La Liga | 3    | 3   | 0     | 0       | 0.00    | 1.54      | 0.77    | 0.00  | 1.15           | 0.38            |
| 2017   | La Liga | 3    | 2   | 1     | 1       | 0.80    | 2.80      | 1.20    | 0.33  | 2.40           | 0.40            |
| 2018   | La Liga | 1    | 1   | 0     | 0       | 0.00    | 2.00      | 1.00    | 0.00  | 1.00           | 0.00            |
| 2019   | La Liga | 2    | 2   | 0     | 0       | 0.00    | 2.50      | 1.00    | 0.00  | 1.00           | 2.00            |
| 2020   | La Liga | 6    | 6   | 5     | 1       | 1.07    | 3.02      | 1.24    | 0.71  | 1.07           | 0.00            |

| competition      | apps | goals | assists | G+A /90 | shots /90 | SoT /90 | G/SoT | key passes /90 | fouls drawn /90 |
| ---------------- | ---- | ----- | ------- | ------- | --------- | ------- | ----- | -------------- | --------------- |
| Champions League | 4    | 1     | 0       | 0.28    | 1.97      | 1.13    | 0.25  | 1.13           | 0.85            |
| La Liga          | 46   | 30    | 9       | 0.99    | 3.74      | 1.91    | 0.40  | 1.55           | 1.04            |
| Other            | 4    | 4     | 0       | 1.04    | 2.86      | 1.30    | 0.80  | 0.78           | 0.00            |

| club        | apps | 90s | goals | assists | G+A /90 | G /90 | shots /90 | SoT /90 | G/SoT | key passes /90 |
| ----------- | ---- | --- | ----- | ------- | ------- | ----- | --------- | ------- | ----- | -------------- |
| Real Madrid | 50   | 43  | 31    | 9       | 0.93    | 0.72  | 3.59      | 1.84    | 0.39  | 1.52           |

### Karim Benzema: goals and assists by season

```rust

// ---- Karim Benzema: goals and assists by season ----
use plotters::prelude::*;

let pname = "Karim Benzema";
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
        .caption("Karim Benzema: goals and assists by season", ("sans-serif", 18))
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
Miroslav Klose -> player_id 14557
Dennis Bergkamp -> player_id 17630
Francesco Totti -> player_id 14415
Thierry Henry -> player_id 12440
David Villa Sánchez -> player_id 12724
Raúl González Blanco -> player_id 12591
Zlatan Ibrahimović -> player_id 12417
Alexis Alejandro Sánchez Sánchez -> player_id 12865
Gareth Frank Bale -> player_id 11861
Samuel Eto''o Fils -> player_id 13382
Didier Yves Drogba Tébily -> player_id 16455
David Beckham -> player_id 13552
Karim Benzema -> player_id 11851
Cristiano Ronaldo dos Santos Aveiro -> player_id 11860
Ángel Fabián Di María Hernández -> player_id 12760
Carlos Alberto Tevez -> player_id 16499
Sergio Leonel Agüero del Castillo -> player_id 12622
Lionel Andrés Messi Cuccittini -> player_id 11814
Ronaldo Luíz Nazário de Lima -> player_id 13556
player-match rows for the three players: 1428
appearance rows: 1316
```

| player             | apps | 90s | first season | last season | competitions | clubs | goals | assists |
| ------------------ | ---- | --- | ------------ | ----------- | ------------ | ----- | ----- | ------- |
| Miroslav Klose     | 21   | 17  | 2009         | 2015        | 2            | 2     | 7     | 4       |
| Dennis Bergkamp    | 24   | 20  | 2003         | 2003        | 1            | 1     | 4     | 6       |
| Francesco Totti    | 10   | 8   | 2015         | 2015        | 1            | 1     | 5     | 2       |
| Thierry Henry      | 98   | 84  | 2003         | 2009        | 3            | 2     | 63    | 16      |
| David Villa        | 68   | 57  | 2006         | 2013        | 2            | 3     | 32    | 9       |
| Raúl               | 7    | 6   | 2005         | 2009        | 1            | 1     | 2     | 0       |
| Zlatan Ibrahimović | 52   | 47  | 2009         | 2015        | 2            | 2     | 48    | 20      |
| Alexis Sánchez     | 101  | 86  | 2011         | 2024        | 4            | 4     | 40    | 17      |
| Gareth Bale        | 40   | 33  | 2013         | 2022        | 3            | 2     | 25    | 13      |
| Samuel Eto'o       | 77   | 70  | 2004         | 2009        | 2            | 2     | 66    | 16      |
| Didier Drogba      | 1    | 1   | 2011         | 2011        | 1            | 1     | 2     | 0       |
| David Beckham      | 2    | 2   | 1999         | 2005        | 2            | 2     | 0     | 0       |
| Karim Benzema      | 54   | 47  | 2009         | 2020        | 3            | 2     | 35    | 9       |
| Cristiano Ronaldo  | 75   | 67  | 2003         | 2024        | 4            | 3     | 59    | 14      |
| Ángel Di María     | 67   | 56  | 2010         | 2024        | 4            | 3     | 16    | 25      |
| Carlos Tevez       | 2    | 2   | 2008         | 2014        | 1            | 2     | 0     | 0       |
| Kun Agüero         | 41   | 34  | 2007         | 2018        | 3            | 3     | 31    | 3       |
| Lionel Messi       | 575  | 512 | 2004         | 2024        | 4            | 4     | 495   | 219     |
| Ronaldo            | 1    | 1   | 2005         | 2005        | 1            | 1     | 0     | 0       |

| player             | apps | 90s | goals | assists | G+A /90 | G /90 | A /90 | shots /90 | SoT /90 | G/SoT | shot acc | key passes /90 | pass acc | fouls drawn /90 | fouls committed /90 | cards (Y.R) |
| ------------------ | ---- | --- | ----- | ------- | ------- | ----- | ----- | --------- | ------- | ----- | -------- | -------------- | -------- | --------------- | ------------------- | ----------- |
| Alexis Sánchez     | 101  | 86  | 40    | 17      | 0.66    | 0.46  | 0.20  | 2.67      | 1.27    | 0.36  | 0.48     | 1.56           | 77.1     | 2.89            | 1.39                | 5.0         |
| Carlos Tevez       | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 2.18      | 1.09    | 0.00  | 0.50     | 0.55           | 89.5     | 1.09            | 1.09                | 0.0         |
| Cristiano Ronaldo  | 75   | 67  | 59    | 14      | 1.09    | 0.88  | 0.21  | 6.07      | 2.66    | 0.33  | 0.44     | 1.13           | 77.0     | 1.97            | 0.93                | 7.0         |
| David Beckham      | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 0.00      | 0.00    | 0.00  | 0.00     | 0.58           | 67.2     | 2.88            | 2.31                | 1.0         |
| David Villa        | 68   | 57  | 32    | 9       | 0.72    | 0.56  | 0.16  | 3.26      | 1.71    | 0.33  | 0.52     | 0.81           | 77.4     | 1.29            | 1.16                | 0.0         |
| Dennis Bergkamp    | 24   | 20  | 4     | 6       | 0.49    | 0.20  | 0.29  | 2.06      | 1.08    | 0.18  | 0.52     | 1.81           | 77.8     | 1.62            | 1.72                | 0.0         |
| Didier Drogba      | 1    | 1   | 2     | 0       | 2.00    | 2.00  | 0.00  | 6.00      | 3.00    | 0.67  | 0.50     | 0.00           | 45.7     | 2.00            | 4.00                | 0.0         |
| Francesco Totti    | 10   | 8   | 5     | 2       | 0.88    | 0.63  | 0.25  | 2.64      | 1.26    | 0.50  | 0.48     | 1.51           | 75.2     | 1.26            | 0.50                | 2.0         |
| Gareth Bale        | 40   | 33  | 25    | 13      | 1.15    | 0.76  | 0.39  | 3.73      | 1.55    | 0.49  | 0.41     | 2.06           | 71.1     | 1.52            | 1.27                | 1.0         |
| Karim Benzema      | 54   | 47  | 35    | 9       | 0.94    | 0.75  | 0.19  | 3.53      | 1.80    | 0.42  | 0.51     | 1.46           | 80.5     | 0.94            | 0.83                | 0.0         |
| Kun Agüero         | 41   | 34  | 31    | 3       | 0.99    | 0.90  | 0.09  | 4.15      | 1.97    | 0.46  | 0.48     | 0.90           | 81.3     | 1.86            | 0.81                | 1.0         |
| Lionel Messi       | 575  | 512 | 495   | 219     | 1.40    | 0.97  | 0.43  | 5.14      | 2.55    | 0.38  | 0.50     | 2.45           | 81.2     | 3.34            | 0.81                | 27.0        |
| Miroslav Klose     | 21   | 17  | 7     | 4       | 0.63    | 0.40  | 0.23  | 1.49      | 0.69    | 0.58  | 0.46     | 0.63           | 68.1     | 1.20            | 1.37                | 0.0         |
| Raúl               | 7    | 6   | 2     | 0       | 0.33    | 0.33  | 0.00  | 1.33      | 0.50    | 0.67  | 0.38     | 0.17           | 79.2     | 1.33            | 2.16                | 0.0         |
| Ronaldo            | 1    | 1   | 0     | 0       | 0.00    | 0.00  | 0.00  | 1.00      | 1.00    | 0.00  | 1.00     | 0.00           | 80.0     | 1.00            | 2.00                | 0.0         |
| Samuel Eto'o       | 77   | 70  | 66    | 16      | 1.18    | 0.95  | 0.23  | 4.34      | 2.19    | 0.43  | 0.50     | 1.62           | 75.4     | 2.08            | 1.24                | 7.0         |
| Thierry Henry      | 98   | 84  | 63    | 16      | 0.94    | 0.75  | 0.19  | 4.23      | 2.36    | 0.32  | 0.56     | 1.51           | 69.1     | 1.78            | 1.37                | 1.0         |
| Zlatan Ibrahimović | 52   | 47  | 48    | 20      | 1.45    | 1.02  | 0.43  | 4.86      | 2.39    | 0.43  | 0.49     | 1.64           | 76.1     | 1.43            | 1.45                | 0.0         |
| Ángel Di María     | 67   | 56  | 16    | 25      | 0.73    | 0.28  | 0.44  | 2.39      | 1.06    | 0.27  | 0.44     | 2.91           | 73.2     | 1.33            | 0.53                | 1.0         |

| season | league  | apps | 90s | goals | assists | G+A /90 | shots /90 | SoT /90 | G/SoT | key passes /90 | fouls drawn /90 |
| ------ | ------- | ---- | --- | ----- | ------- | ------- | --------- | ------- | ----- | -------------- | --------------- |
| 2009   | La Liga | 1    | 1   | 0     | 0       | 0.00    | 3.38      | 0.00    | 0.00  | 1.12           | 0.00            |
| 2010   | La Liga | 2    | 2   | 0     | 0       | 0.00    | 0.62      | 0.62    | 0.00  | 0.00           | 1.85            |
| 2011   | La Liga | 2    | 2   | 1     | 0       | 0.49    | 3.44      | 1.97    | 0.25  | 0.98           | 0.00            |
| 2012   | La Liga | 2    | 1   | 1     | 1       | 1.54    | 2.31      | 1.54    | 0.50  | 1.54           | 3.08            |
| 2013   | La Liga | 2    | 2   | 2     | 0       | 1.26    | 5.03      | 2.52    | 0.50  | 1.89           | 0.63            |
| 2014   | La Liga | 2    | 2   | 1     | 1       | 1.09    | 4.36      | 2.73    | 0.20  | 2.73           | 1.09            |
| 2015   | La Liga | 28   | 24  | 24    | 5       | 1.22    | 4.22      | 2.23    | 0.45  | 1.56           | 1.18            |
| 2016   | La Liga | 3    | 3   | 0     | 0       | 0.00    | 1.54      | 0.77    | 0.00  | 1.15           | 0.38            |
| 2017   | La Liga | 3    | 2   | 1     | 1       | 0.80    | 2.80      | 1.20    | 0.33  | 2.40           | 0.40            |
| 2018   | La Liga | 1    | 1   | 0     | 0       | 0.00    | 2.00      | 1.00    | 0.00  | 1.00           | 0.00            |
| 2019   | La Liga | 2    | 2   | 0     | 0       | 0.00    | 2.50      | 1.00    | 0.00  | 1.00           | 2.00            |
| 2020   | La Liga | 6    | 6   | 5     | 1       | 1.07    | 3.02      | 1.24    | 0.71  | 1.07           | 0.00            |

| competition      | apps | goals | assists | G+A /90 | shots /90 | SoT /90 | G/SoT | key passes /90 | fouls drawn /90 |
| ---------------- | ---- | ----- | ------- | ------- | --------- | ------- | ----- | -------------- | --------------- |
| Champions League | 4    | 1     | 0       | 0.28    | 1.97      | 1.13    | 0.25  | 1.13           | 0.85            |
| La Liga          | 46   | 30    | 9       | 0.99    | 3.74      | 1.91    | 0.40  | 1.55           | 1.04            |
| Other            | 4    | 4     | 0       | 1.04    | 2.86      | 1.30    | 0.80  | 0.78           | 0.00            |

| club        | apps | 90s | goals | assists | G+A /90 | G /90 | shots /90 | SoT /90 | G/SoT | key passes /90 |
| ----------- | ---- | --- | ----- | ------- | ------- | ----- | --------- | ------- | ----- | -------------- |
| Real Madrid | 50   | 43  | 31    | 9       | 0.93    | 0.72  | 3.59      | 1.84    | 0.39  | 1.52           |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KS2FyaW0gQmVuemVtYTogZ29hbHMgYW5kIGFzc2lzdHMgYnkgc2Vhc29uCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE5IiB4Mj0iNzAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iODAiIHkxPSIzMTkiIHgyPSI4MCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI5MSIgeTE9IjMxOSIgeDI9IjkxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEwMSIgeTE9IjMxOSIgeDI9IjEwMSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMTEiIHkxPSIzMTkiIHgyPSIxMTEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTIyIiB5MT0iMzE5IiB4Mj0iMTIyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEzMiIgeTE9IjMxOSIgeDI9IjEzMiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNDMiIHkxPSIzMTkiIHgyPSIxNDMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTUzIiB5MT0iMzE5IiB4Mj0iMTUzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE2MyIgeTE9IjMxOSIgeDI9IjE2MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNzQiIHkxPSIzMTkiIHgyPSIxNzQiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTg0IiB5MT0iMzE5IiB4Mj0iMTg0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE5NSIgeTE9IjMxOSIgeDI9IjE5NSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMDUiIHkxPSIzMTkiIHgyPSIyMDUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjE1IiB5MT0iMzE5IiB4Mj0iMjE1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIyNiIgeTE9IjMxOSIgeDI9IjIyNiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMzYiIHkxPSIzMTkiIHgyPSIyMzYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjQ3IiB5MT0iMzE5IiB4Mj0iMjQ3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI1NyIgeTE9IjMxOSIgeDI9IjI1NyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNjciIHkxPSIzMTkiIHgyPSIyNjciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjc4IiB5MT0iMzE5IiB4Mj0iMjc4IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI4OCIgeTE9IjMxOSIgeDI9IjI4OCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyOTkiIHkxPSIzMTkiIHgyPSIyOTkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzA5IiB5MT0iMzE5IiB4Mj0iMzA5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMxOSIgeTE9IjMxOSIgeDI9IjMxOSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMzAiIHkxPSIzMTkiIHgyPSIzMzAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzQwIiB5MT0iMzE5IiB4Mj0iMzQwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM1MSIgeTE9IjMxOSIgeDI9IjM1MSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNjEiIHkxPSIzMTkiIHgyPSIzNjEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzcxIiB5MT0iMzE5IiB4Mj0iMzcxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM4MiIgeTE9IjMxOSIgeDI9IjM4MiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzOTIiIHkxPSIzMTkiIHgyPSIzOTIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDAzIiB5MT0iMzE5IiB4Mj0iNDAzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQxMyIgeTE9IjMxOSIgeDI9IjQxMyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MjMiIHkxPSIzMTkiIHgyPSI0MjMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDM0IiB5MT0iMzE5IiB4Mj0iNDM0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ0NCIgeTE9IjMxOSIgeDI9IjQ0NCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NTUiIHkxPSIzMTkiIHgyPSI0NTUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDY1IiB5MT0iMzE5IiB4Mj0iNDY1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ3NSIgeTE9IjMxOSIgeDI9IjQ3NSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0ODYiIHkxPSIzMTkiIHgyPSI0ODYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDk2IiB5MT0iMzE5IiB4Mj0iNDk2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwNyIgeTE9IjMxOSIgeDI9IjUwNyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MTciIHkxPSIzMTkiIHgyPSI1MTciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTI3IiB5MT0iMzE5IiB4Mj0iNTI3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzOCIgeTE9IjMxOSIgeDI9IjUzOCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NDgiIHkxPSIzMTkiIHgyPSI1NDgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTU5IiB5MT0iMzE5IiB4Mj0iNTU5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU2OSIgeTE9IjMxOSIgeDI9IjU2OSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NzkiIHkxPSIzMTkiIHgyPSI1NzkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTkwIiB5MT0iMzE5IiB4Mj0iNTkwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYwMCIgeTE9IjMxOSIgeDI9IjYwMCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MTEiIHkxPSIzMTkiIHgyPSI2MTEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjIxIiB5MT0iMzE5IiB4Mj0iNjIxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYzMSIgeTE9IjMxOSIgeDI9IjYzMSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NDIiIHkxPSIzMTkiIHgyPSI2NDIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUyIiB5MT0iMzE5IiB4Mj0iNjUyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY2MyIgeTE9IjMxOSIgeDI9IjY2MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NzMiIHkxPSIzMTkiIHgyPSI2NzMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjgzIiB5MT0iMzE5IiB4Mj0iNjgzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjMwOSIgeDI9IjY4OSIgeTI9IjMwOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyOTkiIHgyPSI2ODkiIHkyPSIyOTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjg5IiB4Mj0iNjg5IiB5Mj0iMjg5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjI3OSIgeDI9IjY4OSIgeTI9IjI3OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyNjkiIHgyPSI2ODkiIHkyPSIyNjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjU4IiB4Mj0iNjg5IiB5Mj0iMjU4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjI0OCIgeDI9IjY4OSIgeTI9IjI0OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyMzgiIHgyPSI2ODkiIHkyPSIyMzgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjI4IiB4Mj0iNjg5IiB5Mj0iMjI4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjIxOCIgeDI9IjY4OSIgeTI9IjIxOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyMDciIHgyPSI2ODkiIHkyPSIyMDciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTk3IiB4Mj0iNjg5IiB5Mj0iMTk3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjE4NyIgeDI9IjY4OSIgeTI9IjE4NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxNzciIHgyPSI2ODkiIHkyPSIxNzciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTY3IiB4Mj0iNjg5IiB5Mj0iMTY3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjE1NiIgeDI9IjY4OSIgeTI9IjE1NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxNDYiIHgyPSI2ODkiIHkyPSIxNDYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTM2IiB4Mj0iNjg5IiB5Mj0iMTM2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjEyNiIgeDI9IjY4OSIgeTI9IjEyNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxMTYiIHgyPSI2ODkiIHkyPSIxMTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTA1IiB4Mj0iNjg5IiB5Mj0iMTA1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9Ijk1IiB4Mj0iNjg5IiB5Mj0iOTUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iODUiIHgyPSI2ODkiIHkyPSI4NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSI3NSIgeDI9IjY4OSIgeTI9Ijc1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjY1IiB4Mj0iNjg5IiB5Mj0iNjUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iNTQiIHgyPSI2ODkiIHkyPSI1NCIvPgo8dGV4dCB4PSIzMCIgeT0iMTg3IiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiB0cmFuc2Zvcm09InJvdGF0ZSgyNzAsIDMwLCAxODcpIj4KZ29hbHMgLyBhc3Npc3RzCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjkxIiB5MT0iMzE5IiB4Mj0iOTEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTQzIiB5MT0iMzE5IiB4Mj0iMTQzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE5NSIgeTE9IjMxOSIgeDI9IjE5NSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNDciIHkxPSIzMTkiIHgyPSIyNDciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjk5IiB5MT0iMzE5IiB4Mj0iMjk5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM1MSIgeTE9IjMxOSIgeDI9IjM1MSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MDMiIHkxPSIzMTkiIHgyPSI0MDMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDU1IiB5MT0iMzE5IiB4Mj0iNDU1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwNyIgeTE9IjMxOSIgeDI9IjUwNyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NTkiIHkxPSIzMTkiIHgyPSI1NTkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjExIiB5MT0iMzE5IiB4Mj0iNjExIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY2MyIgeTE9IjMxOSIgeDI9IjY2MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjMxOSIgeDI9IjY4OSIgeTI9IjMxOSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyNjkiIHgyPSI2ODkiIHkyPSIyNjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjE4IiB4Mj0iNjg5IiB5Mj0iMjE4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjE2NyIgeDI9IjY4OSIgeTI9IjE2NyIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxMTYiIHgyPSI2ODkiIHkyPSIxMTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iNjUiIHgyPSI2ODkiIHkyPSI2NSIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsNTQgNjQsMzE5ICIvPgo8dGV4dCB4PSI1NSIgeT0iMzE5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU5LDMxOSA2NCwzMTkgIi8+Cjx0ZXh0IHg9IjU1IiB5PSIyNjkiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTksMjY5IDY0LDI2OSAiLz4KPHRleHQgeD0iNTUiIHk9IjIxOCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMTAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTksMjE4IDY0LDIxOCAiLz4KPHRleHQgeD0iNTUiIHk9IjE2NyIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMTUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTksMTY3IDY0LDE2NyAiLz4KPHRleHQgeD0iNTUiIHk9IjExNiIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTksMTE2IDY0LDExNiAiLz4KPHRleHQgeD0iNTUiIHk9IjY1IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1OSw2NSA2NCw2NSAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY1LDMyMCA2ODksMzIwICIvPgo8dGV4dCB4PSI5MSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAwOQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI5MSwzMjAgOTEsMzI1ICIvPgo8dGV4dCB4PSIxNDMiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTQzLDMyMCAxNDMsMzI1ICIvPgo8dGV4dCB4PSIxOTUiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTEKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTk1LDMyMCAxOTUsMzI1ICIvPgo8dGV4dCB4PSIyNDciIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTIKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMjQ3LDMyMCAyNDcsMzI1ICIvPgo8dGV4dCB4PSIyOTkiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTMKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMjk5LDMyMCAyOTksMzI1ICIvPgo8dGV4dCB4PSIzNTEiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTQKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMzUxLDMyMCAzNTEsMzI1ICIvPgo8dGV4dCB4PSI0MDMiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDAzLDMyMCA0MDMsMzI1ICIvPgo8dGV4dCB4PSI0NTUiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTYKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDU1LDMyMCA0NTUsMzI1ICIvPgo8dGV4dCB4PSI1MDciIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTcKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTA3LDMyMCA1MDcsMzI1ICIvPgo8dGV4dCB4PSI1NTkiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTgKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTU5LDMyMCA1NTksMzI1ICIvPgo8dGV4dCB4PSI2MTEiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTkKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjExLDMyMCA2MTEsMzI1ICIvPgo8dGV4dCB4PSI2NjMiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjYzLDMyMCA2NjMsMzI1ICIvPgo8cmVjdCB4PSI4MCIgeT0iMzE5IiB3aWR0aD0iMjEiIGhlaWdodD0iMCIgb3BhY2l0eT0iMSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjRkYwMDAwIi8+CjxyZWN0IHg9IjEzMiIgeT0iMzE5IiB3aWR0aD0iMjEiIGhlaWdodD0iMCIgb3BhY2l0eT0iMSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjRkYwMDAwIi8+CjxyZWN0IHg9IjE4NCIgeT0iMzA5IiB3aWR0aD0iMjEiIGhlaWdodD0iMTAiIG9wYWNpdHk9IjEiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI0ZGMDAwMCIvPgo8cmVjdCB4PSIyMzYiIHk9IjMwOSIgd2lkdGg9IjIxIiBoZWlnaHQ9IjEwIiBvcGFjaXR5PSIxIiBmaWxsPSJub25lIiBzdHJva2U9IiNGRjAwMDAiLz4KPHJlY3QgeD0iMjg4IiB5PSIyOTkiIHdpZHRoPSIyMSIgaGVpZ2h0PSIyMCIgb3BhY2l0eT0iMSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjRkYwMDAwIi8+CjxyZWN0IHg9IjM0MCIgeT0iMzA5IiB3aWR0aD0iMjEiIGhlaWdodD0iMTAiIG9wYWNpdHk9IjEiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI0ZGMDAwMCIvPgo8cmVjdCB4PSIzOTIiIHk9Ijc1IiB3aWR0aD0iMjEiIGhlaWdodD0iMjQ0IiBvcGFjaXR5PSIxIiBmaWxsPSJub25lIiBzdHJva2U9IiNGRjAwMDAiLz4KPHJlY3QgeD0iNDQ0IiB5PSIzMTkiIHdpZHRoPSIyMSIgaGVpZ2h0PSIwIiBvcGFjaXR5PSIxIiBmaWxsPSJub25lIiBzdHJva2U9IiNGRjAwMDAiLz4KPHJlY3QgeD0iNDk2IiB5PSIzMDkiIHdpZHRoPSIyMSIgaGVpZ2h0PSIxMCIgb3BhY2l0eT0iMSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjRkYwMDAwIi8+CjxyZWN0IHg9IjU0OCIgeT0iMzE5IiB3aWR0aD0iMjEiIGhlaWdodD0iMCIgb3BhY2l0eT0iMSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjRkYwMDAwIi8+CjxyZWN0IHg9IjYwMCIgeT0iMzE5IiB3aWR0aD0iMjEiIGhlaWdodD0iMCIgb3BhY2l0eT0iMSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjRkYwMDAwIi8+CjxyZWN0IHg9IjY1MiIgeT0iMjY5IiB3aWR0aD0iMjEiIGhlaWdodD0iNTAiIG9wYWNpdHk9IjEiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI0ZGMDAwMCIvPgo8cmVjdCB4PSI5MyIgeT0iMzE5IiB3aWR0aD0iMjEiIGhlaWdodD0iMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPHJlY3QgeD0iMTQ1IiB5PSIzMTkiIHdpZHRoPSIyMSIgaGVpZ2h0PSIwIiBvcGFjaXR5PSIwLjciIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzAwMDBGRiIvPgo8cmVjdCB4PSIxOTciIHk9IjMxOSIgd2lkdGg9IjIxIiBoZWlnaHQ9IjAiIG9wYWNpdHk9IjAuNyIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMDAwMEZGIi8+CjxyZWN0IHg9IjI0OSIgeT0iMzA5IiB3aWR0aD0iMjEiIGhlaWdodD0iMTAiIG9wYWNpdHk9IjAuNyIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMDAwMEZGIi8+CjxyZWN0IHg9IjMwMSIgeT0iMzE5IiB3aWR0aD0iMjEiIGhlaWdodD0iMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPHJlY3QgeD0iMzUzIiB5PSIzMDkiIHdpZHRoPSIyMSIgaGVpZ2h0PSIxMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPHJlY3QgeD0iNDA1IiB5PSIyNjkiIHdpZHRoPSIyMSIgaGVpZ2h0PSI1MCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPHJlY3QgeD0iNDU3IiB5PSIzMTkiIHdpZHRoPSIyMSIgaGVpZ2h0PSIwIiBvcGFjaXR5PSIwLjciIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzAwMDBGRiIvPgo8cmVjdCB4PSI1MDkiIHk9IjMwOSIgd2lkdGg9IjIxIiBoZWlnaHQ9IjEwIiBvcGFjaXR5PSIwLjciIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzAwMDBGRiIvPgo8cmVjdCB4PSI1NjEiIHk9IjMxOSIgd2lkdGg9IjIxIiBoZWlnaHQ9IjAiIG9wYWNpdHk9IjAuNyIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMDAwMEZGIi8+CjxyZWN0IHg9IjYxMyIgeT0iMzE5IiB3aWR0aD0iMjEiIGhlaWdodD0iMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPHJlY3QgeD0iNjY1IiB5PSIzMDkiIHdpZHRoPSIyMSIgaGVpZ2h0PSIxMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPC9zdmc+)

### Karim Benzema: shooting volume by season

```rust

// ---- Karim Benzema: shots and shots on target per 90 by season ----
use plotters::prelude::*;

let pname = "Karim Benzema";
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
        .caption("Karim Benzema: shots and shots on target per 90 by season", ("sans-serif", 18))
        .margin(30)
        .x_label_area_size(30)
        .y_label_area_size(40)
        .build_cartesian_2d(-0.5..(n as f64 - 0.5), 0.0..ymax)?;
    chart.configure_mesh()
        .y_desc("per 90")
        .x_labels(n as usize)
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

```text
Miroslav Klose -> player_id 14557
Dennis Bergkamp -> player_id 17630
Francesco Totti -> player_id 14415
Thierry Henry -> player_id 12440
David Villa Sánchez -> player_id 12724
Raúl González Blanco -> player_id 12591
Zlatan Ibrahimović -> player_id 12417
Alexis Alejandro Sánchez Sánchez -> player_id 12865
Gareth Frank Bale -> player_id 11861
Samuel Eto''o Fils -> player_id 13382
Didier Yves Drogba Tébily -> player_id 16455
David Beckham -> player_id 13552
Karim Benzema -> player_id 11851
Cristiano Ronaldo dos Santos Aveiro -> player_id 11860
Ángel Fabián Di María Hernández -> player_id 12760
Carlos Alberto Tevez -> player_id 16499
Sergio Leonel Agüero del Castillo -> player_id 12622
Lionel Andrés Messi Cuccittini -> player_id 11814
Ronaldo Luíz Nazário de Lima -> player_id 13556
player-match rows for the three players: 1428
appearance rows: 1316
```

| player             | apps | 90s | first season | last season | competitions | clubs | goals | assists |
| ------------------ | ---- | --- | ------------ | ----------- | ------------ | ----- | ----- | ------- |
| Miroslav Klose     | 21   | 17  | 2009         | 2015        | 2            | 2     | 7     | 4       |
| Dennis Bergkamp    | 24   | 20  | 2003         | 2003        | 1            | 1     | 4     | 6       |
| Francesco Totti    | 10   | 8   | 2015         | 2015        | 1            | 1     | 5     | 2       |
| Thierry Henry      | 98   | 84  | 2003         | 2009        | 3            | 2     | 63    | 16      |
| David Villa        | 68   | 57  | 2006         | 2013        | 2            | 3     | 32    | 9       |
| Raúl               | 7    | 6   | 2005         | 2009        | 1            | 1     | 2     | 0       |
| Zlatan Ibrahimović | 52   | 47  | 2009         | 2015        | 2            | 2     | 48    | 20      |
| Alexis Sánchez     | 101  | 86  | 2011         | 2024        | 4            | 4     | 40    | 17      |
| Gareth Bale        | 40   | 33  | 2013         | 2022        | 3            | 2     | 25    | 13      |
| Samuel Eto'o       | 77   | 70  | 2004         | 2009        | 2            | 2     | 66    | 16      |
| Didier Drogba      | 1    | 1   | 2011         | 2011        | 1            | 1     | 2     | 0       |
| David Beckham      | 2    | 2   | 1999         | 2005        | 2            | 2     | 0     | 0       |
| Karim Benzema      | 54   | 47  | 2009         | 2020        | 3            | 2     | 35    | 9       |
| Cristiano Ronaldo  | 75   | 67  | 2003         | 2024        | 4            | 3     | 59    | 14      |
| Ángel Di María     | 67   | 56  | 2010         | 2024        | 4            | 3     | 16    | 25      |
| Carlos Tevez       | 2    | 2   | 2008         | 2014        | 1            | 2     | 0     | 0       |
| Kun Agüero         | 41   | 34  | 2007         | 2018        | 3            | 3     | 31    | 3       |
| Lionel Messi       | 575  | 512 | 2004         | 2024        | 4            | 4     | 495   | 219     |
| Ronaldo            | 1    | 1   | 2005         | 2005        | 1            | 1     | 0     | 0       |

| player             | apps | 90s | goals | assists | G+A /90 | G /90 | A /90 | shots /90 | SoT /90 | G/SoT | shot acc | key passes /90 | pass acc | fouls drawn /90 | fouls committed /90 | cards (Y.R) |
| ------------------ | ---- | --- | ----- | ------- | ------- | ----- | ----- | --------- | ------- | ----- | -------- | -------------- | -------- | --------------- | ------------------- | ----------- |
| Alexis Sánchez     | 101  | 86  | 40    | 17      | 0.66    | 0.46  | 0.20  | 2.67      | 1.27    | 0.36  | 0.48     | 1.56           | 77.1     | 2.89            | 1.39                | 5.0         |
| Carlos Tevez       | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 2.18      | 1.09    | 0.00  | 0.50     | 0.55           | 89.5     | 1.09            | 1.09                | 0.0         |
| Cristiano Ronaldo  | 75   | 67  | 59    | 14      | 1.09    | 0.88  | 0.21  | 6.07      | 2.66    | 0.33  | 0.44     | 1.13           | 77.0     | 1.97            | 0.93                | 7.0         |
| David Beckham      | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 0.00      | 0.00    | 0.00  | 0.00     | 0.58           | 67.2     | 2.88            | 2.31                | 1.0         |
| David Villa        | 68   | 57  | 32    | 9       | 0.72    | 0.56  | 0.16  | 3.26      | 1.71    | 0.33  | 0.52     | 0.81           | 77.4     | 1.29            | 1.16                | 0.0         |
| Dennis Bergkamp    | 24   | 20  | 4     | 6       | 0.49    | 0.20  | 0.29  | 2.06      | 1.08    | 0.18  | 0.52     | 1.81           | 77.8     | 1.62            | 1.72                | 0.0         |
| Didier Drogba      | 1    | 1   | 2     | 0       | 2.00    | 2.00  | 0.00  | 6.00      | 3.00    | 0.67  | 0.50     | 0.00           | 45.7     | 2.00            | 4.00                | 0.0         |
| Francesco Totti    | 10   | 8   | 5     | 2       | 0.88    | 0.63  | 0.25  | 2.64      | 1.26    | 0.50  | 0.48     | 1.51           | 75.2     | 1.26            | 0.50                | 2.0         |
| Gareth Bale        | 40   | 33  | 25    | 13      | 1.15    | 0.76  | 0.39  | 3.73      | 1.55    | 0.49  | 0.41     | 2.06           | 71.1     | 1.52            | 1.27                | 1.0         |
| Karim Benzema      | 54   | 47  | 35    | 9       | 0.94    | 0.75  | 0.19  | 3.53      | 1.80    | 0.42  | 0.51     | 1.46           | 80.5     | 0.94            | 0.83                | 0.0         |
| Kun Agüero         | 41   | 34  | 31    | 3       | 0.99    | 0.90  | 0.09  | 4.15      | 1.97    | 0.46  | 0.48     | 0.90           | 81.3     | 1.86            | 0.81                | 1.0         |
| Lionel Messi       | 575  | 512 | 495   | 219     | 1.40    | 0.97  | 0.43  | 5.14      | 2.55    | 0.38  | 0.50     | 2.45           | 81.2     | 3.34            | 0.81                | 27.0        |
| Miroslav Klose     | 21   | 17  | 7     | 4       | 0.63    | 0.40  | 0.23  | 1.49      | 0.69    | 0.58  | 0.46     | 0.63           | 68.1     | 1.20            | 1.37                | 0.0         |
| Raúl               | 7    | 6   | 2     | 0       | 0.33    | 0.33  | 0.00  | 1.33      | 0.50    | 0.67  | 0.38     | 0.17           | 79.2     | 1.33            | 2.16                | 0.0         |
| Ronaldo            | 1    | 1   | 0     | 0       | 0.00    | 0.00  | 0.00  | 1.00      | 1.00    | 0.00  | 1.00     | 0.00           | 80.0     | 1.00            | 2.00                | 0.0         |
| Samuel Eto'o       | 77   | 70  | 66    | 16      | 1.18    | 0.95  | 0.23  | 4.34      | 2.19    | 0.43  | 0.50     | 1.62           | 75.4     | 2.08            | 1.24                | 7.0         |
| Thierry Henry      | 98   | 84  | 63    | 16      | 0.94    | 0.75  | 0.19  | 4.23      | 2.36    | 0.32  | 0.56     | 1.51           | 69.1     | 1.78            | 1.37                | 1.0         |
| Zlatan Ibrahimović | 52   | 47  | 48    | 20      | 1.45    | 1.02  | 0.43  | 4.86      | 2.39    | 0.43  | 0.49     | 1.64           | 76.1     | 1.43            | 1.45                | 0.0         |
| Ángel Di María     | 67   | 56  | 16    | 25      | 0.73    | 0.28  | 0.44  | 2.39      | 1.06    | 0.27  | 0.44     | 2.91           | 73.2     | 1.33            | 0.53                | 1.0         |

| season | league  | apps | 90s | goals | assists | G+A /90 | shots /90 | SoT /90 | G/SoT | key passes /90 | fouls drawn /90 |
| ------ | ------- | ---- | --- | ----- | ------- | ------- | --------- | ------- | ----- | -------------- | --------------- |
| 2009   | La Liga | 1    | 1   | 0     | 0       | 0.00    | 3.38      | 0.00    | 0.00  | 1.12           | 0.00            |
| 2010   | La Liga | 2    | 2   | 0     | 0       | 0.00    | 0.62      | 0.62    | 0.00  | 0.00           | 1.85            |
| 2011   | La Liga | 2    | 2   | 1     | 0       | 0.49    | 3.44      | 1.97    | 0.25  | 0.98           | 0.00            |
| 2012   | La Liga | 2    | 1   | 1     | 1       | 1.54    | 2.31      | 1.54    | 0.50  | 1.54           | 3.08            |
| 2013   | La Liga | 2    | 2   | 2     | 0       | 1.26    | 5.03      | 2.52    | 0.50  | 1.89           | 0.63            |
| 2014   | La Liga | 2    | 2   | 1     | 1       | 1.09    | 4.36      | 2.73    | 0.20  | 2.73           | 1.09            |
| 2015   | La Liga | 28   | 24  | 24    | 5       | 1.22    | 4.22      | 2.23    | 0.45  | 1.56           | 1.18            |
| 2016   | La Liga | 3    | 3   | 0     | 0       | 0.00    | 1.54      | 0.77    | 0.00  | 1.15           | 0.38            |
| 2017   | La Liga | 3    | 2   | 1     | 1       | 0.80    | 2.80      | 1.20    | 0.33  | 2.40           | 0.40            |
| 2018   | La Liga | 1    | 1   | 0     | 0       | 0.00    | 2.00      | 1.00    | 0.00  | 1.00           | 0.00            |
| 2019   | La Liga | 2    | 2   | 0     | 0       | 0.00    | 2.50      | 1.00    | 0.00  | 1.00           | 2.00            |
| 2020   | La Liga | 6    | 6   | 5     | 1       | 1.07    | 3.02      | 1.24    | 0.71  | 1.07           | 0.00            |

| competition      | apps | goals | assists | G+A /90 | shots /90 | SoT /90 | G/SoT | key passes /90 | fouls drawn /90 |
| ---------------- | ---- | ----- | ------- | ------- | --------- | ------- | ----- | -------------- | --------------- |
| Champions League | 4    | 1     | 0       | 0.28    | 1.97      | 1.13    | 0.25  | 1.13           | 0.85            |
| La Liga          | 46   | 30    | 9       | 0.99    | 3.74      | 1.91    | 0.40  | 1.55           | 1.04            |
| Other            | 4    | 4     | 0       | 1.04    | 2.86      | 1.30    | 0.80  | 0.78           | 0.00            |

| club        | apps | 90s | goals | assists | G+A /90 | G /90 | shots /90 | SoT /90 | G/SoT | key passes /90 |
| ----------- | ---- | --- | ----- | ------- | ------- | ----- | --------- | ------- | ----- | -------------- |
| Real Madrid | 50   | 43  | 31    | 9       | 0.93    | 0.72  | 3.59      | 1.84    | 0.39  | 1.52           |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KS2FyaW0gQmVuemVtYTogZ29hbHMgYW5kIGFzc2lzdHMgYnkgc2Vhc29uCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE5IiB4Mj0iNzAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iODAiIHkxPSIzMTkiIHgyPSI4MCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI5MSIgeTE9IjMxOSIgeDI9IjkxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEwMSIgeTE9IjMxOSIgeDI9IjEwMSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMTEiIHkxPSIzMTkiIHgyPSIxMTEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTIyIiB5MT0iMzE5IiB4Mj0iMTIyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEzMiIgeTE9IjMxOSIgeDI9IjEzMiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNDMiIHkxPSIzMTkiIHgyPSIxNDMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTUzIiB5MT0iMzE5IiB4Mj0iMTUzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE2MyIgeTE9IjMxOSIgeDI9IjE2MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNzQiIHkxPSIzMTkiIHgyPSIxNzQiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTg0IiB5MT0iMzE5IiB4Mj0iMTg0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE5NSIgeTE9IjMxOSIgeDI9IjE5NSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMDUiIHkxPSIzMTkiIHgyPSIyMDUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjE1IiB5MT0iMzE5IiB4Mj0iMjE1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIyNiIgeTE9IjMxOSIgeDI9IjIyNiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMzYiIHkxPSIzMTkiIHgyPSIyMzYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjQ3IiB5MT0iMzE5IiB4Mj0iMjQ3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI1NyIgeTE9IjMxOSIgeDI9IjI1NyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNjciIHkxPSIzMTkiIHgyPSIyNjciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjc4IiB5MT0iMzE5IiB4Mj0iMjc4IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI4OCIgeTE9IjMxOSIgeDI9IjI4OCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyOTkiIHkxPSIzMTkiIHgyPSIyOTkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzA5IiB5MT0iMzE5IiB4Mj0iMzA5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMxOSIgeTE9IjMxOSIgeDI9IjMxOSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMzAiIHkxPSIzMTkiIHgyPSIzMzAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzQwIiB5MT0iMzE5IiB4Mj0iMzQwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM1MSIgeTE9IjMxOSIgeDI9IjM1MSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNjEiIHkxPSIzMTkiIHgyPSIzNjEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzcxIiB5MT0iMzE5IiB4Mj0iMzcxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM4MiIgeTE9IjMxOSIgeDI9IjM4MiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzOTIiIHkxPSIzMTkiIHgyPSIzOTIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDAzIiB5MT0iMzE5IiB4Mj0iNDAzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQxMyIgeTE9IjMxOSIgeDI9IjQxMyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MjMiIHkxPSIzMTkiIHgyPSI0MjMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDM0IiB5MT0iMzE5IiB4Mj0iNDM0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ0NCIgeTE9IjMxOSIgeDI9IjQ0NCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NTUiIHkxPSIzMTkiIHgyPSI0NTUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDY1IiB5MT0iMzE5IiB4Mj0iNDY1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ3NSIgeTE9IjMxOSIgeDI9IjQ3NSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0ODYiIHkxPSIzMTkiIHgyPSI0ODYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDk2IiB5MT0iMzE5IiB4Mj0iNDk2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwNyIgeTE9IjMxOSIgeDI9IjUwNyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MTciIHkxPSIzMTkiIHgyPSI1MTciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTI3IiB5MT0iMzE5IiB4Mj0iNTI3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzOCIgeTE9IjMxOSIgeDI9IjUzOCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NDgiIHkxPSIzMTkiIHgyPSI1NDgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTU5IiB5MT0iMzE5IiB4Mj0iNTU5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU2OSIgeTE9IjMxOSIgeDI9IjU2OSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NzkiIHkxPSIzMTkiIHgyPSI1NzkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTkwIiB5MT0iMzE5IiB4Mj0iNTkwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYwMCIgeTE9IjMxOSIgeDI9IjYwMCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MTEiIHkxPSIzMTkiIHgyPSI2MTEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjIxIiB5MT0iMzE5IiB4Mj0iNjIxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYzMSIgeTE9IjMxOSIgeDI9IjYzMSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NDIiIHkxPSIzMTkiIHgyPSI2NDIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUyIiB5MT0iMzE5IiB4Mj0iNjUyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY2MyIgeTE9IjMxOSIgeDI9IjY2MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NzMiIHkxPSIzMTkiIHgyPSI2NzMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjgzIiB5MT0iMzE5IiB4Mj0iNjgzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjMwOSIgeDI9IjY4OSIgeTI9IjMwOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyOTkiIHgyPSI2ODkiIHkyPSIyOTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjg5IiB4Mj0iNjg5IiB5Mj0iMjg5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjI3OSIgeDI9IjY4OSIgeTI9IjI3OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyNjkiIHgyPSI2ODkiIHkyPSIyNjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjU4IiB4Mj0iNjg5IiB5Mj0iMjU4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjI0OCIgeDI9IjY4OSIgeTI9IjI0OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyMzgiIHgyPSI2ODkiIHkyPSIyMzgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjI4IiB4Mj0iNjg5IiB5Mj0iMjI4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjIxOCIgeDI9IjY4OSIgeTI9IjIxOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyMDciIHgyPSI2ODkiIHkyPSIyMDciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTk3IiB4Mj0iNjg5IiB5Mj0iMTk3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjE4NyIgeDI9IjY4OSIgeTI9IjE4NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxNzciIHgyPSI2ODkiIHkyPSIxNzciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTY3IiB4Mj0iNjg5IiB5Mj0iMTY3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjE1NiIgeDI9IjY4OSIgeTI9IjE1NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxNDYiIHgyPSI2ODkiIHkyPSIxNDYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTM2IiB4Mj0iNjg5IiB5Mj0iMTM2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjEyNiIgeDI9IjY4OSIgeTI9IjEyNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxMTYiIHgyPSI2ODkiIHkyPSIxMTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTA1IiB4Mj0iNjg5IiB5Mj0iMTA1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9Ijk1IiB4Mj0iNjg5IiB5Mj0iOTUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iODUiIHgyPSI2ODkiIHkyPSI4NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSI3NSIgeDI9IjY4OSIgeTI9Ijc1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjY1IiB4Mj0iNjg5IiB5Mj0iNjUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iNTQiIHgyPSI2ODkiIHkyPSI1NCIvPgo8dGV4dCB4PSIzMCIgeT0iMTg3IiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiB0cmFuc2Zvcm09InJvdGF0ZSgyNzAsIDMwLCAxODcpIj4KZ29hbHMgLyBhc3Npc3RzCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjkxIiB5MT0iMzE5IiB4Mj0iOTEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTQzIiB5MT0iMzE5IiB4Mj0iMTQzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE5NSIgeTE9IjMxOSIgeDI9IjE5NSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNDciIHkxPSIzMTkiIHgyPSIyNDciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjk5IiB5MT0iMzE5IiB4Mj0iMjk5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM1MSIgeTE9IjMxOSIgeDI9IjM1MSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MDMiIHkxPSIzMTkiIHgyPSI0MDMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDU1IiB5MT0iMzE5IiB4Mj0iNDU1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwNyIgeTE9IjMxOSIgeDI9IjUwNyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NTkiIHkxPSIzMTkiIHgyPSI1NTkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjExIiB5MT0iMzE5IiB4Mj0iNjExIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY2MyIgeTE9IjMxOSIgeDI9IjY2MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjMxOSIgeDI9IjY4OSIgeTI9IjMxOSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyNjkiIHgyPSI2ODkiIHkyPSIyNjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjE4IiB4Mj0iNjg5IiB5Mj0iMjE4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjE2NyIgeDI9IjY4OSIgeTI9IjE2NyIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxMTYiIHgyPSI2ODkiIHkyPSIxMTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iNjUiIHgyPSI2ODkiIHkyPSI2NSIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsNTQgNjQsMzE5ICIvPgo8dGV4dCB4PSI1NSIgeT0iMzE5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU5LDMxOSA2NCwzMTkgIi8+Cjx0ZXh0IHg9IjU1IiB5PSIyNjkiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTksMjY5IDY0LDI2OSAiLz4KPHRleHQgeD0iNTUiIHk9IjIxOCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMTAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTksMjE4IDY0LDIxOCAiLz4KPHRleHQgeD0iNTUiIHk9IjE2NyIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMTUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTksMTY3IDY0LDE2NyAiLz4KPHRleHQgeD0iNTUiIHk9IjExNiIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTksMTE2IDY0LDExNiAiLz4KPHRleHQgeD0iNTUiIHk9IjY1IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1OSw2NSA2NCw2NSAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY1LDMyMCA2ODksMzIwICIvPgo8dGV4dCB4PSI5MSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAwOQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI5MSwzMjAgOTEsMzI1ICIvPgo8dGV4dCB4PSIxNDMiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTQzLDMyMCAxNDMsMzI1ICIvPgo8dGV4dCB4PSIxOTUiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTEKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTk1LDMyMCAxOTUsMzI1ICIvPgo8dGV4dCB4PSIyNDciIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTIKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMjQ3LDMyMCAyNDcsMzI1ICIvPgo8dGV4dCB4PSIyOTkiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTMKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMjk5LDMyMCAyOTksMzI1ICIvPgo8dGV4dCB4PSIzNTEiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTQKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMzUxLDMyMCAzNTEsMzI1ICIvPgo8dGV4dCB4PSI0MDMiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDAzLDMyMCA0MDMsMzI1ICIvPgo8dGV4dCB4PSI0NTUiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTYKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDU1LDMyMCA0NTUsMzI1ICIvPgo8dGV4dCB4PSI1MDciIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTcKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTA3LDMyMCA1MDcsMzI1ICIvPgo8dGV4dCB4PSI1NTkiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTgKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTU5LDMyMCA1NTksMzI1ICIvPgo8dGV4dCB4PSI2MTEiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTkKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjExLDMyMCA2MTEsMzI1ICIvPgo8dGV4dCB4PSI2NjMiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjYzLDMyMCA2NjMsMzI1ICIvPgo8cmVjdCB4PSI4MCIgeT0iMzE5IiB3aWR0aD0iMjEiIGhlaWdodD0iMCIgb3BhY2l0eT0iMSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjRkYwMDAwIi8+CjxyZWN0IHg9IjEzMiIgeT0iMzE5IiB3aWR0aD0iMjEiIGhlaWdodD0iMCIgb3BhY2l0eT0iMSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjRkYwMDAwIi8+CjxyZWN0IHg9IjE4NCIgeT0iMzA5IiB3aWR0aD0iMjEiIGhlaWdodD0iMTAiIG9wYWNpdHk9IjEiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI0ZGMDAwMCIvPgo8cmVjdCB4PSIyMzYiIHk9IjMwOSIgd2lkdGg9IjIxIiBoZWlnaHQ9IjEwIiBvcGFjaXR5PSIxIiBmaWxsPSJub25lIiBzdHJva2U9IiNGRjAwMDAiLz4KPHJlY3QgeD0iMjg4IiB5PSIyOTkiIHdpZHRoPSIyMSIgaGVpZ2h0PSIyMCIgb3BhY2l0eT0iMSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjRkYwMDAwIi8+CjxyZWN0IHg9IjM0MCIgeT0iMzA5IiB3aWR0aD0iMjEiIGhlaWdodD0iMTAiIG9wYWNpdHk9IjEiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI0ZGMDAwMCIvPgo8cmVjdCB4PSIzOTIiIHk9Ijc1IiB3aWR0aD0iMjEiIGhlaWdodD0iMjQ0IiBvcGFjaXR5PSIxIiBmaWxsPSJub25lIiBzdHJva2U9IiNGRjAwMDAiLz4KPHJlY3QgeD0iNDQ0IiB5PSIzMTkiIHdpZHRoPSIyMSIgaGVpZ2h0PSIwIiBvcGFjaXR5PSIxIiBmaWxsPSJub25lIiBzdHJva2U9IiNGRjAwMDAiLz4KPHJlY3QgeD0iNDk2IiB5PSIzMDkiIHdpZHRoPSIyMSIgaGVpZ2h0PSIxMCIgb3BhY2l0eT0iMSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjRkYwMDAwIi8+CjxyZWN0IHg9IjU0OCIgeT0iMzE5IiB3aWR0aD0iMjEiIGhlaWdodD0iMCIgb3BhY2l0eT0iMSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjRkYwMDAwIi8+CjxyZWN0IHg9IjYwMCIgeT0iMzE5IiB3aWR0aD0iMjEiIGhlaWdodD0iMCIgb3BhY2l0eT0iMSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjRkYwMDAwIi8+CjxyZWN0IHg9IjY1MiIgeT0iMjY5IiB3aWR0aD0iMjEiIGhlaWdodD0iNTAiIG9wYWNpdHk9IjEiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI0ZGMDAwMCIvPgo8cmVjdCB4PSI5MyIgeT0iMzE5IiB3aWR0aD0iMjEiIGhlaWdodD0iMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPHJlY3QgeD0iMTQ1IiB5PSIzMTkiIHdpZHRoPSIyMSIgaGVpZ2h0PSIwIiBvcGFjaXR5PSIwLjciIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzAwMDBGRiIvPgo8cmVjdCB4PSIxOTciIHk9IjMxOSIgd2lkdGg9IjIxIiBoZWlnaHQ9IjAiIG9wYWNpdHk9IjAuNyIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMDAwMEZGIi8+CjxyZWN0IHg9IjI0OSIgeT0iMzA5IiB3aWR0aD0iMjEiIGhlaWdodD0iMTAiIG9wYWNpdHk9IjAuNyIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMDAwMEZGIi8+CjxyZWN0IHg9IjMwMSIgeT0iMzE5IiB3aWR0aD0iMjEiIGhlaWdodD0iMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPHJlY3QgeD0iMzUzIiB5PSIzMDkiIHdpZHRoPSIyMSIgaGVpZ2h0PSIxMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPHJlY3QgeD0iNDA1IiB5PSIyNjkiIHdpZHRoPSIyMSIgaGVpZ2h0PSI1MCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPHJlY3QgeD0iNDU3IiB5PSIzMTkiIHdpZHRoPSIyMSIgaGVpZ2h0PSIwIiBvcGFjaXR5PSIwLjciIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzAwMDBGRiIvPgo8cmVjdCB4PSI1MDkiIHk9IjMwOSIgd2lkdGg9IjIxIiBoZWlnaHQ9IjEwIiBvcGFjaXR5PSIwLjciIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzAwMDBGRiIvPgo8cmVjdCB4PSI1NjEiIHk9IjMxOSIgd2lkdGg9IjIxIiBoZWlnaHQ9IjAiIG9wYWNpdHk9IjAuNyIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMDAwMEZGIi8+CjxyZWN0IHg9IjYxMyIgeT0iMzE5IiB3aWR0aD0iMjEiIGhlaWdodD0iMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPHJlY3QgeD0iNjY1IiB5PSIzMDkiIHdpZHRoPSIyMSIgaGVpZ2h0PSIxMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPC9zdmc+)

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KS2FyaW0gQmVuemVtYTogc2hvdHMgYW5kIHNob3RzIG9uIHRhcmdldCBwZXIgOTAgYnkgc2Vhc29uCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijc1IiB5MT0iMzE5IiB4Mj0iNzUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iODUiIHkxPSIzMTkiIHgyPSI4NSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI5NSIgeTE9IjMxOSIgeDI9Ijk1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEwNiIgeTE9IjMxOSIgeDI9IjEwNiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMTYiIHkxPSIzMTkiIHgyPSIxMTYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTI2IiB5MT0iMzE5IiB4Mj0iMTI2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEzNyIgeTE9IjMxOSIgeDI9IjEzNyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNDciIHkxPSIzMTkiIHgyPSIxNDciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTU3IiB5MT0iMzE5IiB4Mj0iMTU3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE2OCIgeTE9IjMxOSIgeDI9IjE2OCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNzgiIHkxPSIzMTkiIHgyPSIxNzgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTg4IiB5MT0iMzE5IiB4Mj0iMTg4IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE5OCIgeTE9IjMxOSIgeDI9IjE5OCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMDkiIHkxPSIzMTkiIHgyPSIyMDkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjE5IiB5MT0iMzE5IiB4Mj0iMjE5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIyOSIgeTE9IjMxOSIgeDI9IjIyOSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNDAiIHkxPSIzMTkiIHgyPSIyNDAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjUwIiB5MT0iMzE5IiB4Mj0iMjUwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI2MCIgeTE9IjMxOSIgeDI9IjI2MCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNzEiIHkxPSIzMTkiIHgyPSIyNzEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjgxIiB5MT0iMzE5IiB4Mj0iMjgxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI5MSIgeTE9IjMxOSIgeDI9IjI5MSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMDIiIHkxPSIzMTkiIHgyPSIzMDIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzEyIiB5MT0iMzE5IiB4Mj0iMzEyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMyMiIgeTE9IjMxOSIgeDI9IjMyMiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMzMiIHkxPSIzMTkiIHgyPSIzMzMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzQzIiB5MT0iMzE5IiB4Mj0iMzQzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM1MyIgeTE9IjMxOSIgeDI9IjM1MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNjQiIHkxPSIzMTkiIHgyPSIzNjQiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzc0IiB5MT0iMzE5IiB4Mj0iMzc0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM4NCIgeTE9IjMxOSIgeDI9IjM4NCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzOTQiIHkxPSIzMTkiIHgyPSIzOTQiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDA1IiB5MT0iMzE5IiB4Mj0iNDA1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQxNSIgeTE9IjMxOSIgeDI9IjQxNSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MjUiIHkxPSIzMTkiIHgyPSI0MjUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDM2IiB5MT0iMzE5IiB4Mj0iNDM2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ0NiIgeTE9IjMxOSIgeDI9IjQ0NiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NTYiIHkxPSIzMTkiIHgyPSI0NTYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDY3IiB5MT0iMzE5IiB4Mj0iNDY3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ3NyIgeTE9IjMxOSIgeDI9IjQ3NyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0ODciIHkxPSIzMTkiIHgyPSI0ODciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDk4IiB5MT0iMzE5IiB4Mj0iNDk4IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwOCIgeTE9IjMxOSIgeDI9IjUwOCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MTgiIHkxPSIzMTkiIHgyPSI1MTgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTI5IiB5MT0iMzE5IiB4Mj0iNTI5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzOSIgeTE9IjMxOSIgeDI9IjUzOSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NDkiIHkxPSIzMTkiIHgyPSI1NDkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTYwIiB5MT0iMzE5IiB4Mj0iNTYwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU3MCIgeTE9IjMxOSIgeDI9IjU3MCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1ODAiIHkxPSIzMTkiIHgyPSI1ODAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTkwIiB5MT0iMzE5IiB4Mj0iNTkwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYwMSIgeTE9IjMxOSIgeDI9IjYwMSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MTEiIHkxPSIzMTkiIHgyPSI2MTEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjIxIiB5MT0iMzE5IiB4Mj0iNjIxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYzMiIgeTE9IjMxOSIgeDI9IjYzMiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NDIiIHkxPSIzMTkiIHgyPSI2NDIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUyIiB5MT0iMzE5IiB4Mj0iNjUyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY2MyIgeTE9IjMxOSIgeDI9IjY2MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NzMiIHkxPSIzMTkiIHgyPSI2NzMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjgzIiB5MT0iMzE5IiB4Mj0iNjgzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxNSIgeDI9IjY4OSIgeTI9IjMxNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTEiIHgyPSI2ODkiIHkyPSIzMTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzA2IiB4Mj0iNjg5IiB5Mj0iMzA2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwMiIgeDI9IjY4OSIgeTI9IjMwMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTgiIHgyPSI2ODkiIHkyPSIyOTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjkzIiB4Mj0iNjg5IiB5Mj0iMjkzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI4OSIgeDI9IjY4OSIgeTI9IjI4OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODQiIHgyPSI2ODkiIHkyPSIyODQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjgwIiB4Mj0iNjg5IiB5Mj0iMjgwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3NiIgeDI9IjY4OSIgeTI9IjI3NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzEiIHgyPSI2ODkiIHkyPSIyNzEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjY3IiB4Mj0iNjg5IiB5Mj0iMjY3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2MiIgeDI9IjY4OSIgeTI9IjI2MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNTgiIHgyPSI2ODkiIHkyPSIyNTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjU0IiB4Mj0iNjg5IiB5Mj0iMjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0OSIgeDI9IjY4OSIgeTI9IjI0OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNDUiIHgyPSI2ODkiIHkyPSIyNDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQwIiB4Mj0iNjg5IiB5Mj0iMjQwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzNiIgeDI9IjY4OSIgeTI9IjIzNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzIiIHgyPSI2ODkiIHkyPSIyMzIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjI3IiB4Mj0iNjg5IiB5Mj0iMjI3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIyMyIgeDI9IjY4OSIgeTI9IjIyMyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTkiIHgyPSI2ODkiIHkyPSIyMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjE0IiB4Mj0iNjg5IiB5Mj0iMjE0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxMCIgeDI9IjY4OSIgeTI9IjIxMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDUiIHgyPSI2ODkiIHkyPSIyMDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjAxIiB4Mj0iNjg5IiB5Mj0iMjAxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE5NyIgeDI9IjY4OSIgeTI9IjE5NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxOTIiIHgyPSI2ODkiIHkyPSIxOTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTg4IiB4Mj0iNjg5IiB5Mj0iMTg4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4MyIgeDI9IjY4OSIgeTI9IjE4MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzkiIHgyPSI2ODkiIHkyPSIxNzkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTc1IiB4Mj0iNjg5IiB5Mj0iMTc1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE3MCIgeDI9IjY4OSIgeTI9IjE3MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjYiIHgyPSI2ODkiIHkyPSIxNjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTYxIiB4Mj0iNjg5IiB5Mj0iMTYxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1NyIgeDI9IjY4OSIgeTI9IjE1NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTMiIHgyPSI2ODkiIHkyPSIxNTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQ4IiB4Mj0iNjg5IiB5Mj0iMTQ4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0NCIgeDI9IjY4OSIgeTI9IjE0NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzkiIHgyPSI2ODkiIHkyPSIxMzkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTM1IiB4Mj0iNjg5IiB5Mj0iMTM1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzMSIgeDI9IjY4OSIgeTI9IjEzMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMjYiIHgyPSI2ODkiIHkyPSIxMjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTIyIiB4Mj0iNjg5IiB5Mj0iMTIyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjExOCIgeDI9IjY4OSIgeTI9IjExOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMTMiIHgyPSI2ODkiIHkyPSIxMTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTA5IiB4Mj0iNjg5IiB5Mj0iMTA5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEwNCIgeDI9IjY4OSIgeTI9IjEwNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDAiIHgyPSI2ODkiIHkyPSIxMDAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTYiIHgyPSI2ODkiIHkyPSI5NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI5MSIgeDI9IjY4OSIgeTI9IjkxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijg3IiB4Mj0iNjg5IiB5Mj0iODciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODIiIHgyPSI2ODkiIHkyPSI4MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI3OCIgeDI9IjY4OSIgeTI9Ijc4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijc0IiB4Mj0iNjg5IiB5Mj0iNzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjkiIHgyPSI2ODkiIHkyPSI2OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2NSIgeDI9IjY4OSIgeTI9IjY1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjYwIiB4Mj0iNjg5IiB5Mj0iNjAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNTYiIHgyPSI2ODkiIHkyPSI1NiIvPgo8dGV4dCB4PSIzMCIgeT0iMTg3IiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiB0cmFuc2Zvcm09InJvdGF0ZSgyNzAsIDMwLCAxODcpIj4KcGVyIDkwCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijk1IiB5MT0iMzE5IiB4Mj0iOTUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTQ3IiB5MT0iMzE5IiB4Mj0iMTQ3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE5OCIgeTE9IjMxOSIgeDI9IjE5OCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNTAiIHkxPSIzMTkiIHgyPSIyNTAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzAyIiB5MT0iMzE5IiB4Mj0iMzAyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM1MyIgeTE9IjMxOSIgeDI9IjM1MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MDUiIHkxPSIzMTkiIHgyPSI0MDUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDU2IiB5MT0iMzE5IiB4Mj0iNDU2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwOCIgeTE9IjMxOSIgeDI9IjUwOCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NjAiIHkxPSIzMTkiIHgyPSI1NjAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjExIiB5MT0iMzE5IiB4Mj0iNjExIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY2MyIgeTE9IjMxOSIgeDI9IjY2MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxOSIgeDI9IjY4OSIgeTI9IjMxOSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzYiIHgyPSI2ODkiIHkyPSIyNzYiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjMyIiB4Mj0iNjg5IiB5Mj0iMjMyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4OCIgeDI9IjY4OSIgeTI9IjE4OCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDQiIHgyPSI2ODkiIHkyPSIxNDQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTAwIiB4Mj0iNjg5IiB5Mj0iMTAwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjU2IiB4Mj0iNjg5IiB5Mj0iNTYiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY5LDU0IDY5LDMxOSAiLz4KPHRleHQgeD0iNjAiIHk9IjMxOSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDMxOSA2OSwzMTkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyNzYiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwyNzYgNjksMjc2ICIvPgo8dGV4dCB4PSI2MCIgeT0iMjMyIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjMyIDY5LDIzMiAiLz4KPHRleHQgeD0iNjAiIHk9IjE4OCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMy4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDE4OCA2OSwxODggIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxNDQiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjQuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxNDQgNjksMTQ0ICIvPgo8dGV4dCB4PSI2MCIgeT0iMTAwIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgo1LjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMTAwIDY5LDEwMCAiLz4KPHRleHQgeD0iNjAiIHk9IjU2IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgo2LjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsNTYgNjksNTYgIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI3MCwzMjAgNjg5LDMyMCAiLz4KPHRleHQgeD0iOTUiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMDkKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iOTUsMzIwIDk1LDMyNSAiLz4KPHRleHQgeD0iMTQ3IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDEwCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjE0NywzMjAgMTQ3LDMyNSAiLz4KPHRleHQgeD0iMTk4IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDExCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjE5OCwzMjAgMTk4LDMyNSAiLz4KPHRleHQgeD0iMjUwIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDEyCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjI1MCwzMjAgMjUwLDMyNSAiLz4KPHRleHQgeD0iMzAyIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDEzCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjMwMiwzMjAgMzAyLDMyNSAiLz4KPHRleHQgeD0iMzUzIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDE0CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM1MywzMjAgMzUzLDMyNSAiLz4KPHRleHQgeD0iNDA1IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDE1CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjQwNSwzMjAgNDA1LDMyNSAiLz4KPHRleHQgeD0iNDU2IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDE2CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjQ1NiwzMjAgNDU2LDMyNSAiLz4KPHRleHQgeD0iNTA4IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDE3CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjUwOCwzMjAgNTA4LDMyNSAiLz4KPHRleHQgeD0iNTYwIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDE4CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU2MCwzMjAgNTYwLDMyNSAiLz4KPHRleHQgeD0iNjExIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDE5CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjYxMSwzMjAgNjExLDMyNSAiLz4KPHRleHQgeD0iNjYzIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDIwCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY2MywzMjAgNjYzLDMyNSAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDBGRiIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9Ijk1LDE3MSAxNDcsMjkyIDE5OCwxNjggMjUwLDIxOCAzMDIsOTggMzUzLDEyOCA0MDUsMTM0IDQ1NiwyNTIgNTA4LDE5NyA1NjAsMjMyIDYxMSwyMTAgNjYzLDE4NyAiLz4KPGNpcmNsZSBjeD0iOTUiIGN5PSIxNzEiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjE0NyIgY3k9IjI5MiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTk4IiBjeT0iMTY4IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyNTAiIGN5PSIyMTgiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjMwMiIgY3k9Ijk4IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIzNTMiIGN5PSIxMjgiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjQwNSIgY3k9IjEzNCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDU2IiBjeT0iMjUyIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI1MDgiIGN5PSIxOTciIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjIzMiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNjExIiBjeT0iMjEwIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI2NjMiIGN5PSIxODciIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiNGRjAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI5NSwzMTkgMTQ3LDI5MiAxOTgsMjMzIDI1MCwyNTIgMzAyLDIwOSAzNTMsMjAwIDQwNSwyMjEgNDU2LDI4NiA1MDgsMjY3IDU2MCwyNzYgNjExLDI3NiA2NjMsMjY1ICIvPgo8Y2lyY2xlIGN4PSI5NSIgY3k9IjMxOSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTQ3IiBjeT0iMjkyIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIxOTgiIGN5PSIyMzMiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjI1MCIgY3k9IjI1MiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMzAyIiBjeT0iMjA5IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIzNTMiIGN5PSIyMDAiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjQwNSIgY3k9IjIyMSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDU2IiBjeT0iMjg2IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI1MDgiIGN5PSIyNjciIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjI3NiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNjExIiBjeT0iMjc2IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI2NjMiIGN5PSIyNjUiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+Cjwvc3ZnPg==)

### Head-to-head: the retired attackers

```rust

// ---- head-to-head: the three attackers, per 90 ----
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

```text
Miroslav Klose -> player_id 14557
Dennis Bergkamp -> player_id 17630
Francesco Totti -> player_id 14415
Thierry Henry -> player_id 12440
David Villa Sánchez -> player_id 12724
Raúl González Blanco -> player_id 12591
Zlatan Ibrahimović -> player_id 12417
Alexis Alejandro Sánchez Sánchez -> player_id 12865
Gareth Frank Bale -> player_id 11861
Samuel Eto''o Fils -> player_id 13382
Didier Yves Drogba Tébily -> player_id 16455
David Beckham -> player_id 13552
Karim Benzema -> player_id 11851
Cristiano Ronaldo dos Santos Aveiro -> player_id 11860
Ángel Fabián Di María Hernández -> player_id 12760
Carlos Alberto Tevez -> player_id 16499
Sergio Leonel Agüero del Castillo -> player_id 12622
Lionel Andrés Messi Cuccittini -> player_id 11814
Ronaldo Luíz Nazário de Lima -> player_id 13556
player-match rows for the three players: 1428
appearance rows: 1316
```

| player             | apps | 90s | first season | last season | competitions | clubs | goals | assists |
| ------------------ | ---- | --- | ------------ | ----------- | ------------ | ----- | ----- | ------- |
| Miroslav Klose     | 21   | 17  | 2009         | 2015        | 2            | 2     | 7     | 4       |
| Dennis Bergkamp    | 24   | 20  | 2003         | 2003        | 1            | 1     | 4     | 6       |
| Francesco Totti    | 10   | 8   | 2015         | 2015        | 1            | 1     | 5     | 2       |
| Thierry Henry      | 98   | 84  | 2003         | 2009        | 3            | 2     | 63    | 16      |
| David Villa        | 68   | 57  | 2006         | 2013        | 2            | 3     | 32    | 9       |
| Raúl               | 7    | 6   | 2005         | 2009        | 1            | 1     | 2     | 0       |
| Zlatan Ibrahimović | 52   | 47  | 2009         | 2015        | 2            | 2     | 48    | 20      |
| Alexis Sánchez     | 101  | 86  | 2011         | 2024        | 4            | 4     | 40    | 17      |
| Gareth Bale        | 40   | 33  | 2013         | 2022        | 3            | 2     | 25    | 13      |
| Samuel Eto'o       | 77   | 70  | 2004         | 2009        | 2            | 2     | 66    | 16      |
| Didier Drogba      | 1    | 1   | 2011         | 2011        | 1            | 1     | 2     | 0       |
| David Beckham      | 2    | 2   | 1999         | 2005        | 2            | 2     | 0     | 0       |
| Karim Benzema      | 54   | 47  | 2009         | 2020        | 3            | 2     | 35    | 9       |
| Cristiano Ronaldo  | 75   | 67  | 2003         | 2024        | 4            | 3     | 59    | 14      |
| Ángel Di María     | 67   | 56  | 2010         | 2024        | 4            | 3     | 16    | 25      |
| Carlos Tevez       | 2    | 2   | 2008         | 2014        | 1            | 2     | 0     | 0       |
| Kun Agüero         | 41   | 34  | 2007         | 2018        | 3            | 3     | 31    | 3       |
| Lionel Messi       | 575  | 512 | 2004         | 2024        | 4            | 4     | 495   | 219     |
| Ronaldo            | 1    | 1   | 2005         | 2005        | 1            | 1     | 0     | 0       |

| player             | apps | 90s | goals | assists | G+A /90 | G /90 | A /90 | shots /90 | SoT /90 | G/SoT | shot acc | key passes /90 | pass acc | fouls drawn /90 | fouls committed /90 | cards (Y.R) |
| ------------------ | ---- | --- | ----- | ------- | ------- | ----- | ----- | --------- | ------- | ----- | -------- | -------------- | -------- | --------------- | ------------------- | ----------- |
| Alexis Sánchez     | 101  | 86  | 40    | 17      | 0.66    | 0.46  | 0.20  | 2.67      | 1.27    | 0.36  | 0.48     | 1.56           | 77.1     | 2.89            | 1.39                | 5.0         |
| Carlos Tevez       | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 2.18      | 1.09    | 0.00  | 0.50     | 0.55           | 89.5     | 1.09            | 1.09                | 0.0         |
| Cristiano Ronaldo  | 75   | 67  | 59    | 14      | 1.09    | 0.88  | 0.21  | 6.07      | 2.66    | 0.33  | 0.44     | 1.13           | 77.0     | 1.97            | 0.93                | 7.0         |
| David Beckham      | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 0.00      | 0.00    | 0.00  | 0.00     | 0.58           | 67.2     | 2.88            | 2.31                | 1.0         |
| David Villa        | 68   | 57  | 32    | 9       | 0.72    | 0.56  | 0.16  | 3.26      | 1.71    | 0.33  | 0.52     | 0.81           | 77.4     | 1.29            | 1.16                | 0.0         |
| Dennis Bergkamp    | 24   | 20  | 4     | 6       | 0.49    | 0.20  | 0.29  | 2.06      | 1.08    | 0.18  | 0.52     | 1.81           | 77.8     | 1.62            | 1.72                | 0.0         |
| Didier Drogba      | 1    | 1   | 2     | 0       | 2.00    | 2.00  | 0.00  | 6.00      | 3.00    | 0.67  | 0.50     | 0.00           | 45.7     | 2.00            | 4.00                | 0.0         |
| Francesco Totti    | 10   | 8   | 5     | 2       | 0.88    | 0.63  | 0.25  | 2.64      | 1.26    | 0.50  | 0.48     | 1.51           | 75.2     | 1.26            | 0.50                | 2.0         |
| Gareth Bale        | 40   | 33  | 25    | 13      | 1.15    | 0.76  | 0.39  | 3.73      | 1.55    | 0.49  | 0.41     | 2.06           | 71.1     | 1.52            | 1.27                | 1.0         |
| Karim Benzema      | 54   | 47  | 35    | 9       | 0.94    | 0.75  | 0.19  | 3.53      | 1.80    | 0.42  | 0.51     | 1.46           | 80.5     | 0.94            | 0.83                | 0.0         |
| Kun Agüero         | 41   | 34  | 31    | 3       | 0.99    | 0.90  | 0.09  | 4.15      | 1.97    | 0.46  | 0.48     | 0.90           | 81.3     | 1.86            | 0.81                | 1.0         |
| Lionel Messi       | 575  | 512 | 495   | 219     | 1.40    | 0.97  | 0.43  | 5.14      | 2.55    | 0.38  | 0.50     | 2.45           | 81.2     | 3.34            | 0.81                | 27.0        |
| Miroslav Klose     | 21   | 17  | 7     | 4       | 0.63    | 0.40  | 0.23  | 1.49      | 0.69    | 0.58  | 0.46     | 0.63           | 68.1     | 1.20            | 1.37                | 0.0         |
| Raúl               | 7    | 6   | 2     | 0       | 0.33    | 0.33  | 0.00  | 1.33      | 0.50    | 0.67  | 0.38     | 0.17           | 79.2     | 1.33            | 2.16                | 0.0         |
| Ronaldo            | 1    | 1   | 0     | 0       | 0.00    | 0.00  | 0.00  | 1.00      | 1.00    | 0.00  | 1.00     | 0.00           | 80.0     | 1.00            | 2.00                | 0.0         |
| Samuel Eto'o       | 77   | 70  | 66    | 16      | 1.18    | 0.95  | 0.23  | 4.34      | 2.19    | 0.43  | 0.50     | 1.62           | 75.4     | 2.08            | 1.24                | 7.0         |
| Thierry Henry      | 98   | 84  | 63    | 16      | 0.94    | 0.75  | 0.19  | 4.23      | 2.36    | 0.32  | 0.56     | 1.51           | 69.1     | 1.78            | 1.37                | 1.0         |
| Zlatan Ibrahimović | 52   | 47  | 48    | 20      | 1.45    | 1.02  | 0.43  | 4.86      | 2.39    | 0.43  | 0.49     | 1.64           | 76.1     | 1.43            | 1.45                | 0.0         |
| Ángel Di María     | 67   | 56  | 16    | 25      | 0.73    | 0.28  | 0.44  | 2.39      | 1.06    | 0.27  | 0.44     | 2.91           | 73.2     | 1.33            | 0.53                | 1.0         |

| season | league  | apps | 90s | goals | assists | G+A /90 | shots /90 | SoT /90 | G/SoT | key passes /90 | fouls drawn /90 |
| ------ | ------- | ---- | --- | ----- | ------- | ------- | --------- | ------- | ----- | -------------- | --------------- |
| 2009   | La Liga | 1    | 1   | 0     | 0       | 0.00    | 3.38      | 0.00    | 0.00  | 1.12           | 0.00            |
| 2010   | La Liga | 2    | 2   | 0     | 0       | 0.00    | 0.62      | 0.62    | 0.00  | 0.00           | 1.85            |
| 2011   | La Liga | 2    | 2   | 1     | 0       | 0.49    | 3.44      | 1.97    | 0.25  | 0.98           | 0.00            |
| 2012   | La Liga | 2    | 1   | 1     | 1       | 1.54    | 2.31      | 1.54    | 0.50  | 1.54           | 3.08            |
| 2013   | La Liga | 2    | 2   | 2     | 0       | 1.26    | 5.03      | 2.52    | 0.50  | 1.89           | 0.63            |
| 2014   | La Liga | 2    | 2   | 1     | 1       | 1.09    | 4.36      | 2.73    | 0.20  | 2.73           | 1.09            |
| 2015   | La Liga | 28   | 24  | 24    | 5       | 1.22    | 4.22      | 2.23    | 0.45  | 1.56           | 1.18            |
| 2016   | La Liga | 3    | 3   | 0     | 0       | 0.00    | 1.54      | 0.77    | 0.00  | 1.15           | 0.38            |
| 2017   | La Liga | 3    | 2   | 1     | 1       | 0.80    | 2.80      | 1.20    | 0.33  | 2.40           | 0.40            |
| 2018   | La Liga | 1    | 1   | 0     | 0       | 0.00    | 2.00      | 1.00    | 0.00  | 1.00           | 0.00            |
| 2019   | La Liga | 2    | 2   | 0     | 0       | 0.00    | 2.50      | 1.00    | 0.00  | 1.00           | 2.00            |
| 2020   | La Liga | 6    | 6   | 5     | 1       | 1.07    | 3.02      | 1.24    | 0.71  | 1.07           | 0.00            |

| competition      | apps | goals | assists | G+A /90 | shots /90 | SoT /90 | G/SoT | key passes /90 | fouls drawn /90 |
| ---------------- | ---- | ----- | ------- | ------- | --------- | ------- | ----- | -------------- | --------------- |
| Champions League | 4    | 1     | 0       | 0.28    | 1.97      | 1.13    | 0.25  | 1.13           | 0.85            |
| La Liga          | 46   | 30    | 9       | 0.99    | 3.74      | 1.91    | 0.40  | 1.55           | 1.04            |
| Other            | 4    | 4     | 0       | 1.04    | 2.86      | 1.30    | 0.80  | 0.78           | 0.00            |

| club        | apps | 90s | goals | assists | G+A /90 | G /90 | shots /90 | SoT /90 | G/SoT | key passes /90 |
| ----------- | ---- | --- | ----- | ------- | ------- | ----- | --------- | ------- | ----- | -------------- |
| Real Madrid | 50   | 43  | 31    | 9       | 0.93    | 0.72  | 3.59      | 1.84    | 0.39  | 1.52           |

| player             | apps | G /90 | A /90 | G+A /90 | shots /90 | SoT /90 | G/SoT | shot acc | key passes /90 | pass acc | fouls drawn /90 | fouls committed /90 |
| ------------------ | ---- | ----- | ----- | ------- | --------- | ------- | ----- | -------- | -------------- | -------- | --------------- | ------------------- |
| Alexis Sánchez     | 101  | 0.46  | 0.20  | 0.66    | 2.67      | 1.27    | 0.36  | 0.48     | 1.56           | 77.1     | 2.89            | 1.39                |
| Carlos Tevez       | 2    | 0.00  | 0.00  | 0.00    | 2.18      | 1.09    | 0.00  | 0.50     | 0.55           | 89.5     | 1.09            | 1.09                |
| Cristiano Ronaldo  | 75   | 0.88  | 0.21  | 1.09    | 6.07      | 2.66    | 0.33  | 0.44     | 1.13           | 77.0     | 1.97            | 0.93                |
| David Beckham      | 2    | 0.00  | 0.00  | 0.00    | 0.00      | 0.00    | 0.00  | 0.00     | 0.58           | 67.2     | 2.88            | 2.31                |
| David Villa        | 68   | 0.56  | 0.16  | 0.72    | 3.26      | 1.71    | 0.33  | 0.52     | 0.81           | 77.4     | 1.29            | 1.16                |
| Dennis Bergkamp    | 24   | 0.20  | 0.29  | 0.49    | 2.06      | 1.08    | 0.18  | 0.52     | 1.81           | 77.8     | 1.62            | 1.72                |
| Didier Drogba      | 1    | 2.00  | 0.00  | 2.00    | 6.00      | 3.00    | 0.67  | 0.50     | 0.00           | 45.7     | 2.00            | 4.00                |
| Francesco Totti    | 10   | 0.63  | 0.25  | 0.88    | 2.64      | 1.26    | 0.50  | 0.48     | 1.51           | 75.2     | 1.26            | 0.50                |
| Gareth Bale        | 40   | 0.76  | 0.39  | 1.15    | 3.73      | 1.55    | 0.49  | 0.41     | 2.06           | 71.1     | 1.52            | 1.27                |
| Karim Benzema      | 54   | 0.75  | 0.19  | 0.94    | 3.53      | 1.80    | 0.42  | 0.51     | 1.46           | 80.5     | 0.94            | 0.83                |
| Kun Agüero         | 41   | 0.90  | 0.09  | 0.99    | 4.15      | 1.97    | 0.46  | 0.48     | 0.90           | 81.3     | 1.86            | 0.81                |
| Lionel Messi       | 575  | 0.97  | 0.43  | 1.40    | 5.14      | 2.55    | 0.38  | 0.50     | 2.45           | 81.2     | 3.34            | 0.81                |
| Miroslav Klose     | 21   | 0.40  | 0.23  | 0.63    | 1.49      | 0.69    | 0.58  | 0.46     | 0.63           | 68.1     | 1.20            | 1.37                |
| Raúl               | 7    | 0.33  | 0.00  | 0.33    | 1.33      | 0.50    | 0.67  | 0.38     | 0.17           | 79.2     | 1.33            | 2.16                |
| Ronaldo            | 1    | 0.00  | 0.00  | 0.00    | 1.00      | 1.00    | 0.00  | 1.00     | 0.00           | 80.0     | 1.00            | 2.00                |
| Samuel Eto'o       | 77   | 0.95  | 0.23  | 1.18    | 4.34      | 2.19    | 0.43  | 0.50     | 1.62           | 75.4     | 2.08            | 1.24                |
| Thierry Henry      | 98   | 0.75  | 0.19  | 0.94    | 4.23      | 2.36    | 0.32  | 0.56     | 1.51           | 69.1     | 1.78            | 1.37                |
| Zlatan Ibrahimović | 52   | 1.02  | 0.43  | 1.45    | 4.86      | 2.39    | 0.43  | 0.49     | 1.64           | 76.1     | 1.43            | 1.45                |
| Ángel Di María     | 67   | 0.28  | 0.44  | 0.73    | 2.39      | 1.06    | 0.27  | 0.44     | 2.91           | 73.2     | 1.33            | 0.53                |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KS2FyaW0gQmVuemVtYTogZ29hbHMgYW5kIGFzc2lzdHMgYnkgc2Vhc29uCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE5IiB4Mj0iNzAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iODAiIHkxPSIzMTkiIHgyPSI4MCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI5MSIgeTE9IjMxOSIgeDI9IjkxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEwMSIgeTE9IjMxOSIgeDI9IjEwMSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMTEiIHkxPSIzMTkiIHgyPSIxMTEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTIyIiB5MT0iMzE5IiB4Mj0iMTIyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEzMiIgeTE9IjMxOSIgeDI9IjEzMiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNDMiIHkxPSIzMTkiIHgyPSIxNDMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTUzIiB5MT0iMzE5IiB4Mj0iMTUzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE2MyIgeTE9IjMxOSIgeDI9IjE2MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNzQiIHkxPSIzMTkiIHgyPSIxNzQiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTg0IiB5MT0iMzE5IiB4Mj0iMTg0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE5NSIgeTE9IjMxOSIgeDI9IjE5NSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMDUiIHkxPSIzMTkiIHgyPSIyMDUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjE1IiB5MT0iMzE5IiB4Mj0iMjE1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIyNiIgeTE9IjMxOSIgeDI9IjIyNiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMzYiIHkxPSIzMTkiIHgyPSIyMzYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjQ3IiB5MT0iMzE5IiB4Mj0iMjQ3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI1NyIgeTE9IjMxOSIgeDI9IjI1NyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNjciIHkxPSIzMTkiIHgyPSIyNjciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjc4IiB5MT0iMzE5IiB4Mj0iMjc4IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI4OCIgeTE9IjMxOSIgeDI9IjI4OCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyOTkiIHkxPSIzMTkiIHgyPSIyOTkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzA5IiB5MT0iMzE5IiB4Mj0iMzA5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMxOSIgeTE9IjMxOSIgeDI9IjMxOSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMzAiIHkxPSIzMTkiIHgyPSIzMzAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzQwIiB5MT0iMzE5IiB4Mj0iMzQwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM1MSIgeTE9IjMxOSIgeDI9IjM1MSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNjEiIHkxPSIzMTkiIHgyPSIzNjEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzcxIiB5MT0iMzE5IiB4Mj0iMzcxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM4MiIgeTE9IjMxOSIgeDI9IjM4MiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzOTIiIHkxPSIzMTkiIHgyPSIzOTIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDAzIiB5MT0iMzE5IiB4Mj0iNDAzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQxMyIgeTE9IjMxOSIgeDI9IjQxMyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MjMiIHkxPSIzMTkiIHgyPSI0MjMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDM0IiB5MT0iMzE5IiB4Mj0iNDM0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ0NCIgeTE9IjMxOSIgeDI9IjQ0NCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NTUiIHkxPSIzMTkiIHgyPSI0NTUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDY1IiB5MT0iMzE5IiB4Mj0iNDY1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ3NSIgeTE9IjMxOSIgeDI9IjQ3NSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0ODYiIHkxPSIzMTkiIHgyPSI0ODYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDk2IiB5MT0iMzE5IiB4Mj0iNDk2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwNyIgeTE9IjMxOSIgeDI9IjUwNyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MTciIHkxPSIzMTkiIHgyPSI1MTciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTI3IiB5MT0iMzE5IiB4Mj0iNTI3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzOCIgeTE9IjMxOSIgeDI9IjUzOCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NDgiIHkxPSIzMTkiIHgyPSI1NDgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTU5IiB5MT0iMzE5IiB4Mj0iNTU5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU2OSIgeTE9IjMxOSIgeDI9IjU2OSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NzkiIHkxPSIzMTkiIHgyPSI1NzkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTkwIiB5MT0iMzE5IiB4Mj0iNTkwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYwMCIgeTE9IjMxOSIgeDI9IjYwMCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MTEiIHkxPSIzMTkiIHgyPSI2MTEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjIxIiB5MT0iMzE5IiB4Mj0iNjIxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYzMSIgeTE9IjMxOSIgeDI9IjYzMSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NDIiIHkxPSIzMTkiIHgyPSI2NDIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUyIiB5MT0iMzE5IiB4Mj0iNjUyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY2MyIgeTE9IjMxOSIgeDI9IjY2MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NzMiIHkxPSIzMTkiIHgyPSI2NzMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjgzIiB5MT0iMzE5IiB4Mj0iNjgzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjMwOSIgeDI9IjY4OSIgeTI9IjMwOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyOTkiIHgyPSI2ODkiIHkyPSIyOTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjg5IiB4Mj0iNjg5IiB5Mj0iMjg5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjI3OSIgeDI9IjY4OSIgeTI9IjI3OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyNjkiIHgyPSI2ODkiIHkyPSIyNjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjU4IiB4Mj0iNjg5IiB5Mj0iMjU4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjI0OCIgeDI9IjY4OSIgeTI9IjI0OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyMzgiIHgyPSI2ODkiIHkyPSIyMzgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjI4IiB4Mj0iNjg5IiB5Mj0iMjI4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjIxOCIgeDI9IjY4OSIgeTI9IjIxOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyMDciIHgyPSI2ODkiIHkyPSIyMDciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTk3IiB4Mj0iNjg5IiB5Mj0iMTk3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjE4NyIgeDI9IjY4OSIgeTI9IjE4NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxNzciIHgyPSI2ODkiIHkyPSIxNzciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTY3IiB4Mj0iNjg5IiB5Mj0iMTY3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjE1NiIgeDI9IjY4OSIgeTI9IjE1NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxNDYiIHgyPSI2ODkiIHkyPSIxNDYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTM2IiB4Mj0iNjg5IiB5Mj0iMTM2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjEyNiIgeDI9IjY4OSIgeTI9IjEyNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxMTYiIHgyPSI2ODkiIHkyPSIxMTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTA1IiB4Mj0iNjg5IiB5Mj0iMTA1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9Ijk1IiB4Mj0iNjg5IiB5Mj0iOTUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iODUiIHgyPSI2ODkiIHkyPSI4NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSI3NSIgeDI9IjY4OSIgeTI9Ijc1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjY1IiB4Mj0iNjg5IiB5Mj0iNjUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iNTQiIHgyPSI2ODkiIHkyPSI1NCIvPgo8dGV4dCB4PSIzMCIgeT0iMTg3IiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiB0cmFuc2Zvcm09InJvdGF0ZSgyNzAsIDMwLCAxODcpIj4KZ29hbHMgLyBhc3Npc3RzCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjkxIiB5MT0iMzE5IiB4Mj0iOTEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTQzIiB5MT0iMzE5IiB4Mj0iMTQzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE5NSIgeTE9IjMxOSIgeDI9IjE5NSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNDciIHkxPSIzMTkiIHgyPSIyNDciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjk5IiB5MT0iMzE5IiB4Mj0iMjk5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM1MSIgeTE9IjMxOSIgeDI9IjM1MSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MDMiIHkxPSIzMTkiIHgyPSI0MDMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDU1IiB5MT0iMzE5IiB4Mj0iNDU1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwNyIgeTE9IjMxOSIgeDI9IjUwNyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NTkiIHkxPSIzMTkiIHgyPSI1NTkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjExIiB5MT0iMzE5IiB4Mj0iNjExIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY2MyIgeTE9IjMxOSIgeDI9IjY2MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjMxOSIgeDI9IjY4OSIgeTI9IjMxOSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyNjkiIHgyPSI2ODkiIHkyPSIyNjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjE4IiB4Mj0iNjg5IiB5Mj0iMjE4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjE2NyIgeDI9IjY4OSIgeTI9IjE2NyIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxMTYiIHgyPSI2ODkiIHkyPSIxMTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iNjUiIHgyPSI2ODkiIHkyPSI2NSIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsNTQgNjQsMzE5ICIvPgo8dGV4dCB4PSI1NSIgeT0iMzE5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU5LDMxOSA2NCwzMTkgIi8+Cjx0ZXh0IHg9IjU1IiB5PSIyNjkiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTksMjY5IDY0LDI2OSAiLz4KPHRleHQgeD0iNTUiIHk9IjIxOCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMTAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTksMjE4IDY0LDIxOCAiLz4KPHRleHQgeD0iNTUiIHk9IjE2NyIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMTUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTksMTY3IDY0LDE2NyAiLz4KPHRleHQgeD0iNTUiIHk9IjExNiIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTksMTE2IDY0LDExNiAiLz4KPHRleHQgeD0iNTUiIHk9IjY1IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1OSw2NSA2NCw2NSAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY1LDMyMCA2ODksMzIwICIvPgo8dGV4dCB4PSI5MSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAwOQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI5MSwzMjAgOTEsMzI1ICIvPgo8dGV4dCB4PSIxNDMiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTQzLDMyMCAxNDMsMzI1ICIvPgo8dGV4dCB4PSIxOTUiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTEKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTk1LDMyMCAxOTUsMzI1ICIvPgo8dGV4dCB4PSIyNDciIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTIKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMjQ3LDMyMCAyNDcsMzI1ICIvPgo8dGV4dCB4PSIyOTkiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTMKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMjk5LDMyMCAyOTksMzI1ICIvPgo8dGV4dCB4PSIzNTEiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTQKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMzUxLDMyMCAzNTEsMzI1ICIvPgo8dGV4dCB4PSI0MDMiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDAzLDMyMCA0MDMsMzI1ICIvPgo8dGV4dCB4PSI0NTUiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTYKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDU1LDMyMCA0NTUsMzI1ICIvPgo8dGV4dCB4PSI1MDciIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTcKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTA3LDMyMCA1MDcsMzI1ICIvPgo8dGV4dCB4PSI1NTkiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTgKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTU5LDMyMCA1NTksMzI1ICIvPgo8dGV4dCB4PSI2MTEiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTkKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjExLDMyMCA2MTEsMzI1ICIvPgo8dGV4dCB4PSI2NjMiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjYzLDMyMCA2NjMsMzI1ICIvPgo8cmVjdCB4PSI4MCIgeT0iMzE5IiB3aWR0aD0iMjEiIGhlaWdodD0iMCIgb3BhY2l0eT0iMSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjRkYwMDAwIi8+CjxyZWN0IHg9IjEzMiIgeT0iMzE5IiB3aWR0aD0iMjEiIGhlaWdodD0iMCIgb3BhY2l0eT0iMSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjRkYwMDAwIi8+CjxyZWN0IHg9IjE4NCIgeT0iMzA5IiB3aWR0aD0iMjEiIGhlaWdodD0iMTAiIG9wYWNpdHk9IjEiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI0ZGMDAwMCIvPgo8cmVjdCB4PSIyMzYiIHk9IjMwOSIgd2lkdGg9IjIxIiBoZWlnaHQ9IjEwIiBvcGFjaXR5PSIxIiBmaWxsPSJub25lIiBzdHJva2U9IiNGRjAwMDAiLz4KPHJlY3QgeD0iMjg4IiB5PSIyOTkiIHdpZHRoPSIyMSIgaGVpZ2h0PSIyMCIgb3BhY2l0eT0iMSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjRkYwMDAwIi8+CjxyZWN0IHg9IjM0MCIgeT0iMzA5IiB3aWR0aD0iMjEiIGhlaWdodD0iMTAiIG9wYWNpdHk9IjEiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI0ZGMDAwMCIvPgo8cmVjdCB4PSIzOTIiIHk9Ijc1IiB3aWR0aD0iMjEiIGhlaWdodD0iMjQ0IiBvcGFjaXR5PSIxIiBmaWxsPSJub25lIiBzdHJva2U9IiNGRjAwMDAiLz4KPHJlY3QgeD0iNDQ0IiB5PSIzMTkiIHdpZHRoPSIyMSIgaGVpZ2h0PSIwIiBvcGFjaXR5PSIxIiBmaWxsPSJub25lIiBzdHJva2U9IiNGRjAwMDAiLz4KPHJlY3QgeD0iNDk2IiB5PSIzMDkiIHdpZHRoPSIyMSIgaGVpZ2h0PSIxMCIgb3BhY2l0eT0iMSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjRkYwMDAwIi8+CjxyZWN0IHg9IjU0OCIgeT0iMzE5IiB3aWR0aD0iMjEiIGhlaWdodD0iMCIgb3BhY2l0eT0iMSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjRkYwMDAwIi8+CjxyZWN0IHg9IjYwMCIgeT0iMzE5IiB3aWR0aD0iMjEiIGhlaWdodD0iMCIgb3BhY2l0eT0iMSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjRkYwMDAwIi8+CjxyZWN0IHg9IjY1MiIgeT0iMjY5IiB3aWR0aD0iMjEiIGhlaWdodD0iNTAiIG9wYWNpdHk9IjEiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI0ZGMDAwMCIvPgo8cmVjdCB4PSI5MyIgeT0iMzE5IiB3aWR0aD0iMjEiIGhlaWdodD0iMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPHJlY3QgeD0iMTQ1IiB5PSIzMTkiIHdpZHRoPSIyMSIgaGVpZ2h0PSIwIiBvcGFjaXR5PSIwLjciIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzAwMDBGRiIvPgo8cmVjdCB4PSIxOTciIHk9IjMxOSIgd2lkdGg9IjIxIiBoZWlnaHQ9IjAiIG9wYWNpdHk9IjAuNyIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMDAwMEZGIi8+CjxyZWN0IHg9IjI0OSIgeT0iMzA5IiB3aWR0aD0iMjEiIGhlaWdodD0iMTAiIG9wYWNpdHk9IjAuNyIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMDAwMEZGIi8+CjxyZWN0IHg9IjMwMSIgeT0iMzE5IiB3aWR0aD0iMjEiIGhlaWdodD0iMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPHJlY3QgeD0iMzUzIiB5PSIzMDkiIHdpZHRoPSIyMSIgaGVpZ2h0PSIxMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPHJlY3QgeD0iNDA1IiB5PSIyNjkiIHdpZHRoPSIyMSIgaGVpZ2h0PSI1MCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPHJlY3QgeD0iNDU3IiB5PSIzMTkiIHdpZHRoPSIyMSIgaGVpZ2h0PSIwIiBvcGFjaXR5PSIwLjciIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzAwMDBGRiIvPgo8cmVjdCB4PSI1MDkiIHk9IjMwOSIgd2lkdGg9IjIxIiBoZWlnaHQ9IjEwIiBvcGFjaXR5PSIwLjciIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzAwMDBGRiIvPgo8cmVjdCB4PSI1NjEiIHk9IjMxOSIgd2lkdGg9IjIxIiBoZWlnaHQ9IjAiIG9wYWNpdHk9IjAuNyIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMDAwMEZGIi8+CjxyZWN0IHg9IjYxMyIgeT0iMzE5IiB3aWR0aD0iMjEiIGhlaWdodD0iMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPHJlY3QgeD0iNjY1IiB5PSIzMDkiIHdpZHRoPSIyMSIgaGVpZ2h0PSIxMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPC9zdmc+)

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KS2FyaW0gQmVuemVtYTogc2hvdHMgYW5kIHNob3RzIG9uIHRhcmdldCBwZXIgOTAgYnkgc2Vhc29uCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijc1IiB5MT0iMzE5IiB4Mj0iNzUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iODUiIHkxPSIzMTkiIHgyPSI4NSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI5NSIgeTE9IjMxOSIgeDI9Ijk1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEwNiIgeTE9IjMxOSIgeDI9IjEwNiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMTYiIHkxPSIzMTkiIHgyPSIxMTYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTI2IiB5MT0iMzE5IiB4Mj0iMTI2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEzNyIgeTE9IjMxOSIgeDI9IjEzNyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNDciIHkxPSIzMTkiIHgyPSIxNDciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTU3IiB5MT0iMzE5IiB4Mj0iMTU3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE2OCIgeTE9IjMxOSIgeDI9IjE2OCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNzgiIHkxPSIzMTkiIHgyPSIxNzgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTg4IiB5MT0iMzE5IiB4Mj0iMTg4IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE5OCIgeTE9IjMxOSIgeDI9IjE5OCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMDkiIHkxPSIzMTkiIHgyPSIyMDkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjE5IiB5MT0iMzE5IiB4Mj0iMjE5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIyOSIgeTE9IjMxOSIgeDI9IjIyOSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNDAiIHkxPSIzMTkiIHgyPSIyNDAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjUwIiB5MT0iMzE5IiB4Mj0iMjUwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI2MCIgeTE9IjMxOSIgeDI9IjI2MCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNzEiIHkxPSIzMTkiIHgyPSIyNzEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjgxIiB5MT0iMzE5IiB4Mj0iMjgxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI5MSIgeTE9IjMxOSIgeDI9IjI5MSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMDIiIHkxPSIzMTkiIHgyPSIzMDIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzEyIiB5MT0iMzE5IiB4Mj0iMzEyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMyMiIgeTE9IjMxOSIgeDI9IjMyMiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMzMiIHkxPSIzMTkiIHgyPSIzMzMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzQzIiB5MT0iMzE5IiB4Mj0iMzQzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM1MyIgeTE9IjMxOSIgeDI9IjM1MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNjQiIHkxPSIzMTkiIHgyPSIzNjQiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzc0IiB5MT0iMzE5IiB4Mj0iMzc0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM4NCIgeTE9IjMxOSIgeDI9IjM4NCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzOTQiIHkxPSIzMTkiIHgyPSIzOTQiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDA1IiB5MT0iMzE5IiB4Mj0iNDA1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQxNSIgeTE9IjMxOSIgeDI9IjQxNSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MjUiIHkxPSIzMTkiIHgyPSI0MjUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDM2IiB5MT0iMzE5IiB4Mj0iNDM2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ0NiIgeTE9IjMxOSIgeDI9IjQ0NiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NTYiIHkxPSIzMTkiIHgyPSI0NTYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDY3IiB5MT0iMzE5IiB4Mj0iNDY3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ3NyIgeTE9IjMxOSIgeDI9IjQ3NyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0ODciIHkxPSIzMTkiIHgyPSI0ODciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDk4IiB5MT0iMzE5IiB4Mj0iNDk4IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwOCIgeTE9IjMxOSIgeDI9IjUwOCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MTgiIHkxPSIzMTkiIHgyPSI1MTgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTI5IiB5MT0iMzE5IiB4Mj0iNTI5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzOSIgeTE9IjMxOSIgeDI9IjUzOSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NDkiIHkxPSIzMTkiIHgyPSI1NDkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTYwIiB5MT0iMzE5IiB4Mj0iNTYwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU3MCIgeTE9IjMxOSIgeDI9IjU3MCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1ODAiIHkxPSIzMTkiIHgyPSI1ODAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTkwIiB5MT0iMzE5IiB4Mj0iNTkwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYwMSIgeTE9IjMxOSIgeDI9IjYwMSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MTEiIHkxPSIzMTkiIHgyPSI2MTEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjIxIiB5MT0iMzE5IiB4Mj0iNjIxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYzMiIgeTE9IjMxOSIgeDI9IjYzMiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NDIiIHkxPSIzMTkiIHgyPSI2NDIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUyIiB5MT0iMzE5IiB4Mj0iNjUyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY2MyIgeTE9IjMxOSIgeDI9IjY2MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NzMiIHkxPSIzMTkiIHgyPSI2NzMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjgzIiB5MT0iMzE5IiB4Mj0iNjgzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxNSIgeDI9IjY4OSIgeTI9IjMxNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTEiIHgyPSI2ODkiIHkyPSIzMTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzA2IiB4Mj0iNjg5IiB5Mj0iMzA2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwMiIgeDI9IjY4OSIgeTI9IjMwMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTgiIHgyPSI2ODkiIHkyPSIyOTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjkzIiB4Mj0iNjg5IiB5Mj0iMjkzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI4OSIgeDI9IjY4OSIgeTI9IjI4OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODQiIHgyPSI2ODkiIHkyPSIyODQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjgwIiB4Mj0iNjg5IiB5Mj0iMjgwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3NiIgeDI9IjY4OSIgeTI9IjI3NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzEiIHgyPSI2ODkiIHkyPSIyNzEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjY3IiB4Mj0iNjg5IiB5Mj0iMjY3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2MiIgeDI9IjY4OSIgeTI9IjI2MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNTgiIHgyPSI2ODkiIHkyPSIyNTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjU0IiB4Mj0iNjg5IiB5Mj0iMjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0OSIgeDI9IjY4OSIgeTI9IjI0OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNDUiIHgyPSI2ODkiIHkyPSIyNDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQwIiB4Mj0iNjg5IiB5Mj0iMjQwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzNiIgeDI9IjY4OSIgeTI9IjIzNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzIiIHgyPSI2ODkiIHkyPSIyMzIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjI3IiB4Mj0iNjg5IiB5Mj0iMjI3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIyMyIgeDI9IjY4OSIgeTI9IjIyMyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTkiIHgyPSI2ODkiIHkyPSIyMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjE0IiB4Mj0iNjg5IiB5Mj0iMjE0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxMCIgeDI9IjY4OSIgeTI9IjIxMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDUiIHgyPSI2ODkiIHkyPSIyMDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjAxIiB4Mj0iNjg5IiB5Mj0iMjAxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE5NyIgeDI9IjY4OSIgeTI9IjE5NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxOTIiIHgyPSI2ODkiIHkyPSIxOTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTg4IiB4Mj0iNjg5IiB5Mj0iMTg4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4MyIgeDI9IjY4OSIgeTI9IjE4MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzkiIHgyPSI2ODkiIHkyPSIxNzkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTc1IiB4Mj0iNjg5IiB5Mj0iMTc1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE3MCIgeDI9IjY4OSIgeTI9IjE3MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjYiIHgyPSI2ODkiIHkyPSIxNjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTYxIiB4Mj0iNjg5IiB5Mj0iMTYxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1NyIgeDI9IjY4OSIgeTI9IjE1NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTMiIHgyPSI2ODkiIHkyPSIxNTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQ4IiB4Mj0iNjg5IiB5Mj0iMTQ4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0NCIgeDI9IjY4OSIgeTI9IjE0NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzkiIHgyPSI2ODkiIHkyPSIxMzkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTM1IiB4Mj0iNjg5IiB5Mj0iMTM1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzMSIgeDI9IjY4OSIgeTI9IjEzMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMjYiIHgyPSI2ODkiIHkyPSIxMjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTIyIiB4Mj0iNjg5IiB5Mj0iMTIyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjExOCIgeDI9IjY4OSIgeTI9IjExOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMTMiIHgyPSI2ODkiIHkyPSIxMTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTA5IiB4Mj0iNjg5IiB5Mj0iMTA5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEwNCIgeDI9IjY4OSIgeTI9IjEwNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDAiIHgyPSI2ODkiIHkyPSIxMDAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTYiIHgyPSI2ODkiIHkyPSI5NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI5MSIgeDI9IjY4OSIgeTI9IjkxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijg3IiB4Mj0iNjg5IiB5Mj0iODciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODIiIHgyPSI2ODkiIHkyPSI4MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI3OCIgeDI9IjY4OSIgeTI9Ijc4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijc0IiB4Mj0iNjg5IiB5Mj0iNzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjkiIHgyPSI2ODkiIHkyPSI2OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2NSIgeDI9IjY4OSIgeTI9IjY1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjYwIiB4Mj0iNjg5IiB5Mj0iNjAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNTYiIHgyPSI2ODkiIHkyPSI1NiIvPgo8dGV4dCB4PSIzMCIgeT0iMTg3IiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiB0cmFuc2Zvcm09InJvdGF0ZSgyNzAsIDMwLCAxODcpIj4KcGVyIDkwCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijk1IiB5MT0iMzE5IiB4Mj0iOTUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTQ3IiB5MT0iMzE5IiB4Mj0iMTQ3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE5OCIgeTE9IjMxOSIgeDI9IjE5OCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNTAiIHkxPSIzMTkiIHgyPSIyNTAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzAyIiB5MT0iMzE5IiB4Mj0iMzAyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM1MyIgeTE9IjMxOSIgeDI9IjM1MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MDUiIHkxPSIzMTkiIHgyPSI0MDUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDU2IiB5MT0iMzE5IiB4Mj0iNDU2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwOCIgeTE9IjMxOSIgeDI9IjUwOCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NjAiIHkxPSIzMTkiIHgyPSI1NjAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjExIiB5MT0iMzE5IiB4Mj0iNjExIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY2MyIgeTE9IjMxOSIgeDI9IjY2MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxOSIgeDI9IjY4OSIgeTI9IjMxOSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzYiIHgyPSI2ODkiIHkyPSIyNzYiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjMyIiB4Mj0iNjg5IiB5Mj0iMjMyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4OCIgeDI9IjY4OSIgeTI9IjE4OCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDQiIHgyPSI2ODkiIHkyPSIxNDQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTAwIiB4Mj0iNjg5IiB5Mj0iMTAwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjU2IiB4Mj0iNjg5IiB5Mj0iNTYiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY5LDU0IDY5LDMxOSAiLz4KPHRleHQgeD0iNjAiIHk9IjMxOSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDMxOSA2OSwzMTkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyNzYiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwyNzYgNjksMjc2ICIvPgo8dGV4dCB4PSI2MCIgeT0iMjMyIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjMyIDY5LDIzMiAiLz4KPHRleHQgeD0iNjAiIHk9IjE4OCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMy4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDE4OCA2OSwxODggIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxNDQiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjQuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxNDQgNjksMTQ0ICIvPgo8dGV4dCB4PSI2MCIgeT0iMTAwIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgo1LjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMTAwIDY5LDEwMCAiLz4KPHRleHQgeD0iNjAiIHk9IjU2IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgo2LjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsNTYgNjksNTYgIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI3MCwzMjAgNjg5LDMyMCAiLz4KPHRleHQgeD0iOTUiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMDkKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iOTUsMzIwIDk1LDMyNSAiLz4KPHRleHQgeD0iMTQ3IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDEwCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjE0NywzMjAgMTQ3LDMyNSAiLz4KPHRleHQgeD0iMTk4IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDExCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjE5OCwzMjAgMTk4LDMyNSAiLz4KPHRleHQgeD0iMjUwIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDEyCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjI1MCwzMjAgMjUwLDMyNSAiLz4KPHRleHQgeD0iMzAyIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDEzCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjMwMiwzMjAgMzAyLDMyNSAiLz4KPHRleHQgeD0iMzUzIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDE0CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM1MywzMjAgMzUzLDMyNSAiLz4KPHRleHQgeD0iNDA1IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDE1CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjQwNSwzMjAgNDA1LDMyNSAiLz4KPHRleHQgeD0iNDU2IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDE2CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjQ1NiwzMjAgNDU2LDMyNSAiLz4KPHRleHQgeD0iNTA4IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDE3CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjUwOCwzMjAgNTA4LDMyNSAiLz4KPHRleHQgeD0iNTYwIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDE4CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU2MCwzMjAgNTYwLDMyNSAiLz4KPHRleHQgeD0iNjExIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDE5CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjYxMSwzMjAgNjExLDMyNSAiLz4KPHRleHQgeD0iNjYzIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDIwCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY2MywzMjAgNjYzLDMyNSAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDBGRiIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9Ijk1LDE3MSAxNDcsMjkyIDE5OCwxNjggMjUwLDIxOCAzMDIsOTggMzUzLDEyOCA0MDUsMTM0IDQ1NiwyNTIgNTA4LDE5NyA1NjAsMjMyIDYxMSwyMTAgNjYzLDE4NyAiLz4KPGNpcmNsZSBjeD0iOTUiIGN5PSIxNzEiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjE0NyIgY3k9IjI5MiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTk4IiBjeT0iMTY4IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyNTAiIGN5PSIyMTgiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjMwMiIgY3k9Ijk4IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIzNTMiIGN5PSIxMjgiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjQwNSIgY3k9IjEzNCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDU2IiBjeT0iMjUyIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI1MDgiIGN5PSIxOTciIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjIzMiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNjExIiBjeT0iMjEwIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI2NjMiIGN5PSIxODciIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiNGRjAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI5NSwzMTkgMTQ3LDI5MiAxOTgsMjMzIDI1MCwyNTIgMzAyLDIwOSAzNTMsMjAwIDQwNSwyMjEgNDU2LDI4NiA1MDgsMjY3IDU2MCwyNzYgNjExLDI3NiA2NjMsMjY1ICIvPgo8Y2lyY2xlIGN4PSI5NSIgY3k9IjMxOSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTQ3IiBjeT0iMjkyIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIxOTgiIGN5PSIyMzMiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjI1MCIgY3k9IjI1MiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMzAyIiBjeT0iMjA5IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIzNTMiIGN5PSIyMDAiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjQwNSIgY3k9IjIyMSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDU2IiBjeT0iMjg2IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI1MDgiIGN5PSIyNjciIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjI3NiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNjExIiBjeT0iMjc2IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI2NjMiIGN5PSIyNjUiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+Cjwvc3ZnPg==)

### Attacking output vs the same league-season striker average

```rust

// ---- goals + assists per 90 vs same league-season striker average ----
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
    .filter(|i| ppos.get(*i).map(|p| p.contains("STRIKER")).unwrap_or(false))
    .filter_map(|i| pids.get(i).map(|s| s.to_string()))
    .collect();
println!("striker pool: {} players", pool_ids.len());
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
    "player", "apps", "G+A /90", "striker avg /90", "diff",
];
mars_table(&bheaders, &brows);
```

```text
Miroslav Klose -> player_id 14557
Dennis Bergkamp -> player_id 17630
Francesco Totti -> player_id 14415
Thierry Henry -> player_id 12440
David Villa Sánchez -> player_id 12724
Raúl González Blanco -> player_id 12591
Zlatan Ibrahimović -> player_id 12417
Alexis Alejandro Sánchez Sánchez -> player_id 12865
Gareth Frank Bale -> player_id 11861
Samuel Eto''o Fils -> player_id 13382
Didier Yves Drogba Tébily -> player_id 16455
David Beckham -> player_id 13552
Karim Benzema -> player_id 11851
Cristiano Ronaldo dos Santos Aveiro -> player_id 11860
Ángel Fabián Di María Hernández -> player_id 12760
Carlos Alberto Tevez -> player_id 16499
Sergio Leonel Agüero del Castillo -> player_id 12622
Lionel Andrés Messi Cuccittini -> player_id 11814
Ronaldo Luíz Nazário de Lima -> player_id 13556
player-match rows for the three players: 1428
appearance rows: 1316
striker pool: 1408 players
league-season pools: 80
```

| player             | apps | 90s | first season | last season | competitions | clubs | goals | assists |
| ------------------ | ---- | --- | ------------ | ----------- | ------------ | ----- | ----- | ------- |
| Miroslav Klose     | 21   | 17  | 2009         | 2015        | 2            | 2     | 7     | 4       |
| Dennis Bergkamp    | 24   | 20  | 2003         | 2003        | 1            | 1     | 4     | 6       |
| Francesco Totti    | 10   | 8   | 2015         | 2015        | 1            | 1     | 5     | 2       |
| Thierry Henry      | 98   | 84  | 2003         | 2009        | 3            | 2     | 63    | 16      |
| David Villa        | 68   | 57  | 2006         | 2013        | 2            | 3     | 32    | 9       |
| Raúl               | 7    | 6   | 2005         | 2009        | 1            | 1     | 2     | 0       |
| Zlatan Ibrahimović | 52   | 47  | 2009         | 2015        | 2            | 2     | 48    | 20      |
| Alexis Sánchez     | 101  | 86  | 2011         | 2024        | 4            | 4     | 40    | 17      |
| Gareth Bale        | 40   | 33  | 2013         | 2022        | 3            | 2     | 25    | 13      |
| Samuel Eto'o       | 77   | 70  | 2004         | 2009        | 2            | 2     | 66    | 16      |
| Didier Drogba      | 1    | 1   | 2011         | 2011        | 1            | 1     | 2     | 0       |
| David Beckham      | 2    | 2   | 1999         | 2005        | 2            | 2     | 0     | 0       |
| Karim Benzema      | 54   | 47  | 2009         | 2020        | 3            | 2     | 35    | 9       |
| Cristiano Ronaldo  | 75   | 67  | 2003         | 2024        | 4            | 3     | 59    | 14      |
| Ángel Di María     | 67   | 56  | 2010         | 2024        | 4            | 3     | 16    | 25      |
| Carlos Tevez       | 2    | 2   | 2008         | 2014        | 1            | 2     | 0     | 0       |
| Kun Agüero         | 41   | 34  | 2007         | 2018        | 3            | 3     | 31    | 3       |
| Lionel Messi       | 575  | 512 | 2004         | 2024        | 4            | 4     | 495   | 219     |
| Ronaldo            | 1    | 1   | 2005         | 2005        | 1            | 1     | 0     | 0       |

| player             | apps | 90s | goals | assists | G+A /90 | G /90 | A /90 | shots /90 | SoT /90 | G/SoT | shot acc | key passes /90 | pass acc | fouls drawn /90 | fouls committed /90 | cards (Y.R) |
| ------------------ | ---- | --- | ----- | ------- | ------- | ----- | ----- | --------- | ------- | ----- | -------- | -------------- | -------- | --------------- | ------------------- | ----------- |
| Alexis Sánchez     | 101  | 86  | 40    | 17      | 0.66    | 0.46  | 0.20  | 2.67      | 1.27    | 0.36  | 0.48     | 1.56           | 77.1     | 2.89            | 1.39                | 5.0         |
| Carlos Tevez       | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 2.18      | 1.09    | 0.00  | 0.50     | 0.55           | 89.5     | 1.09            | 1.09                | 0.0         |
| Cristiano Ronaldo  | 75   | 67  | 59    | 14      | 1.09    | 0.88  | 0.21  | 6.07      | 2.66    | 0.33  | 0.44     | 1.13           | 77.0     | 1.97            | 0.93                | 7.0         |
| David Beckham      | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 0.00      | 0.00    | 0.00  | 0.00     | 0.58           | 67.2     | 2.88            | 2.31                | 1.0         |
| David Villa        | 68   | 57  | 32    | 9       | 0.72    | 0.56  | 0.16  | 3.26      | 1.71    | 0.33  | 0.52     | 0.81           | 77.4     | 1.29            | 1.16                | 0.0         |
| Dennis Bergkamp    | 24   | 20  | 4     | 6       | 0.49    | 0.20  | 0.29  | 2.06      | 1.08    | 0.18  | 0.52     | 1.81           | 77.8     | 1.62            | 1.72                | 0.0         |
| Didier Drogba      | 1    | 1   | 2     | 0       | 2.00    | 2.00  | 0.00  | 6.00      | 3.00    | 0.67  | 0.50     | 0.00           | 45.7     | 2.00            | 4.00                | 0.0         |
| Francesco Totti    | 10   | 8   | 5     | 2       | 0.88    | 0.63  | 0.25  | 2.64      | 1.26    | 0.50  | 0.48     | 1.51           | 75.2     | 1.26            | 0.50                | 2.0         |
| Gareth Bale        | 40   | 33  | 25    | 13      | 1.15    | 0.76  | 0.39  | 3.73      | 1.55    | 0.49  | 0.41     | 2.06           | 71.1     | 1.52            | 1.27                | 1.0         |
| Karim Benzema      | 54   | 47  | 35    | 9       | 0.94    | 0.75  | 0.19  | 3.53      | 1.80    | 0.42  | 0.51     | 1.46           | 80.5     | 0.94            | 0.83                | 0.0         |
| Kun Agüero         | 41   | 34  | 31    | 3       | 0.99    | 0.90  | 0.09  | 4.15      | 1.97    | 0.46  | 0.48     | 0.90           | 81.3     | 1.86            | 0.81                | 1.0         |
| Lionel Messi       | 575  | 512 | 495   | 219     | 1.40    | 0.97  | 0.43  | 5.14      | 2.55    | 0.38  | 0.50     | 2.45           | 81.2     | 3.34            | 0.81                | 27.0        |
| Miroslav Klose     | 21   | 17  | 7     | 4       | 0.63    | 0.40  | 0.23  | 1.49      | 0.69    | 0.58  | 0.46     | 0.63           | 68.1     | 1.20            | 1.37                | 0.0         |
| Raúl               | 7    | 6   | 2     | 0       | 0.33    | 0.33  | 0.00  | 1.33      | 0.50    | 0.67  | 0.38     | 0.17           | 79.2     | 1.33            | 2.16                | 0.0         |
| Ronaldo            | 1    | 1   | 0     | 0       | 0.00    | 0.00  | 0.00  | 1.00      | 1.00    | 0.00  | 1.00     | 0.00           | 80.0     | 1.00            | 2.00                | 0.0         |
| Samuel Eto'o       | 77   | 70  | 66    | 16      | 1.18    | 0.95  | 0.23  | 4.34      | 2.19    | 0.43  | 0.50     | 1.62           | 75.4     | 2.08            | 1.24                | 7.0         |
| Thierry Henry      | 98   | 84  | 63    | 16      | 0.94    | 0.75  | 0.19  | 4.23      | 2.36    | 0.32  | 0.56     | 1.51           | 69.1     | 1.78            | 1.37                | 1.0         |
| Zlatan Ibrahimović | 52   | 47  | 48    | 20      | 1.45    | 1.02  | 0.43  | 4.86      | 2.39    | 0.43  | 0.49     | 1.64           | 76.1     | 1.43            | 1.45                | 0.0         |
| Ángel Di María     | 67   | 56  | 16    | 25      | 0.73    | 0.28  | 0.44  | 2.39      | 1.06    | 0.27  | 0.44     | 2.91           | 73.2     | 1.33            | 0.53                | 1.0         |

| season | league  | apps | 90s | goals | assists | G+A /90 | shots /90 | SoT /90 | G/SoT | key passes /90 | fouls drawn /90 |
| ------ | ------- | ---- | --- | ----- | ------- | ------- | --------- | ------- | ----- | -------------- | --------------- |
| 2009   | La Liga | 1    | 1   | 0     | 0       | 0.00    | 3.38      | 0.00    | 0.00  | 1.12           | 0.00            |
| 2010   | La Liga | 2    | 2   | 0     | 0       | 0.00    | 0.62      | 0.62    | 0.00  | 0.00           | 1.85            |
| 2011   | La Liga | 2    | 2   | 1     | 0       | 0.49    | 3.44      | 1.97    | 0.25  | 0.98           | 0.00            |
| 2012   | La Liga | 2    | 1   | 1     | 1       | 1.54    | 2.31      | 1.54    | 0.50  | 1.54           | 3.08            |
| 2013   | La Liga | 2    | 2   | 2     | 0       | 1.26    | 5.03      | 2.52    | 0.50  | 1.89           | 0.63            |
| 2014   | La Liga | 2    | 2   | 1     | 1       | 1.09    | 4.36      | 2.73    | 0.20  | 2.73           | 1.09            |
| 2015   | La Liga | 28   | 24  | 24    | 5       | 1.22    | 4.22      | 2.23    | 0.45  | 1.56           | 1.18            |
| 2016   | La Liga | 3    | 3   | 0     | 0       | 0.00    | 1.54      | 0.77    | 0.00  | 1.15           | 0.38            |
| 2017   | La Liga | 3    | 2   | 1     | 1       | 0.80    | 2.80      | 1.20    | 0.33  | 2.40           | 0.40            |
| 2018   | La Liga | 1    | 1   | 0     | 0       | 0.00    | 2.00      | 1.00    | 0.00  | 1.00           | 0.00            |
| 2019   | La Liga | 2    | 2   | 0     | 0       | 0.00    | 2.50      | 1.00    | 0.00  | 1.00           | 2.00            |
| 2020   | La Liga | 6    | 6   | 5     | 1       | 1.07    | 3.02      | 1.24    | 0.71  | 1.07           | 0.00            |

| competition      | apps | goals | assists | G+A /90 | shots /90 | SoT /90 | G/SoT | key passes /90 | fouls drawn /90 |
| ---------------- | ---- | ----- | ------- | ------- | --------- | ------- | ----- | -------------- | --------------- |
| Champions League | 4    | 1     | 0       | 0.28    | 1.97      | 1.13    | 0.25  | 1.13           | 0.85            |
| La Liga          | 46   | 30    | 9       | 0.99    | 3.74      | 1.91    | 0.40  | 1.55           | 1.04            |
| Other            | 4    | 4     | 0       | 1.04    | 2.86      | 1.30    | 0.80  | 0.78           | 0.00            |

| club        | apps | 90s | goals | assists | G+A /90 | G /90 | shots /90 | SoT /90 | G/SoT | key passes /90 |
| ----------- | ---- | --- | ----- | ------- | ------- | ----- | --------- | ------- | ----- | -------------- |
| Real Madrid | 50   | 43  | 31    | 9       | 0.93    | 0.72  | 3.59      | 1.84    | 0.39  | 1.52           |

| player             | apps | G /90 | A /90 | G+A /90 | shots /90 | SoT /90 | G/SoT | shot acc | key passes /90 | pass acc | fouls drawn /90 | fouls committed /90 |
| ------------------ | ---- | ----- | ----- | ------- | --------- | ------- | ----- | -------- | -------------- | -------- | --------------- | ------------------- |
| Alexis Sánchez     | 101  | 0.46  | 0.20  | 0.66    | 2.67      | 1.27    | 0.36  | 0.48     | 1.56           | 77.1     | 2.89            | 1.39                |
| Carlos Tevez       | 2    | 0.00  | 0.00  | 0.00    | 2.18      | 1.09    | 0.00  | 0.50     | 0.55           | 89.5     | 1.09            | 1.09                |
| Cristiano Ronaldo  | 75   | 0.88  | 0.21  | 1.09    | 6.07      | 2.66    | 0.33  | 0.44     | 1.13           | 77.0     | 1.97            | 0.93                |
| David Beckham      | 2    | 0.00  | 0.00  | 0.00    | 0.00      | 0.00    | 0.00  | 0.00     | 0.58           | 67.2     | 2.88            | 2.31                |
| David Villa        | 68   | 0.56  | 0.16  | 0.72    | 3.26      | 1.71    | 0.33  | 0.52     | 0.81           | 77.4     | 1.29            | 1.16                |
| Dennis Bergkamp    | 24   | 0.20  | 0.29  | 0.49    | 2.06      | 1.08    | 0.18  | 0.52     | 1.81           | 77.8     | 1.62            | 1.72                |
| Didier Drogba      | 1    | 2.00  | 0.00  | 2.00    | 6.00      | 3.00    | 0.67  | 0.50     | 0.00           | 45.7     | 2.00            | 4.00                |
| Francesco Totti    | 10   | 0.63  | 0.25  | 0.88    | 2.64      | 1.26    | 0.50  | 0.48     | 1.51           | 75.2     | 1.26            | 0.50                |
| Gareth Bale        | 40   | 0.76  | 0.39  | 1.15    | 3.73      | 1.55    | 0.49  | 0.41     | 2.06           | 71.1     | 1.52            | 1.27                |
| Karim Benzema      | 54   | 0.75  | 0.19  | 0.94    | 3.53      | 1.80    | 0.42  | 0.51     | 1.46           | 80.5     | 0.94            | 0.83                |
| Kun Agüero         | 41   | 0.90  | 0.09  | 0.99    | 4.15      | 1.97    | 0.46  | 0.48     | 0.90           | 81.3     | 1.86            | 0.81                |
| Lionel Messi       | 575  | 0.97  | 0.43  | 1.40    | 5.14      | 2.55    | 0.38  | 0.50     | 2.45           | 81.2     | 3.34            | 0.81                |
| Miroslav Klose     | 21   | 0.40  | 0.23  | 0.63    | 1.49      | 0.69    | 0.58  | 0.46     | 0.63           | 68.1     | 1.20            | 1.37                |
| Raúl               | 7    | 0.33  | 0.00  | 0.33    | 1.33      | 0.50    | 0.67  | 0.38     | 0.17           | 79.2     | 1.33            | 2.16                |
| Ronaldo            | 1    | 0.00  | 0.00  | 0.00    | 1.00      | 1.00    | 0.00  | 1.00     | 0.00           | 80.0     | 1.00            | 2.00                |
| Samuel Eto'o       | 77   | 0.95  | 0.23  | 1.18    | 4.34      | 2.19    | 0.43  | 0.50     | 1.62           | 75.4     | 2.08            | 1.24                |
| Thierry Henry      | 98   | 0.75  | 0.19  | 0.94    | 4.23      | 2.36    | 0.32  | 0.56     | 1.51           | 69.1     | 1.78            | 1.37                |
| Zlatan Ibrahimović | 52   | 1.02  | 0.43  | 1.45    | 4.86      | 2.39    | 0.43  | 0.49     | 1.64           | 76.1     | 1.43            | 1.45                |
| Ángel Di María     | 67   | 0.28  | 0.44  | 0.73    | 2.39      | 1.06    | 0.27  | 0.44     | 2.91           | 73.2     | 1.33            | 0.53                |

| player             | apps | G+A /90 | striker avg /90 | diff  |
| ------------------ | ---- | ------- | --------------- | ----- |
| Alexis Sánchez     | 101  | 0.66    | 0.75            | -0.09 |
| Carlos Tevez       | 2    | 0.00    | 0.31            | -0.31 |
| Cristiano Ronaldo  | 75   | 1.09    | 0.53            | +0.56 |
| David Beckham      | 2    | 0.00    | 0.67            | -0.67 |
| David Villa        | 68   | 0.72    | 0.85            | -0.13 |
| Dennis Bergkamp    | 24   | 0.49    | 0.49            | -0.00 |
| Didier Drogba      | 1    | 2.00    | 1.35            | +0.65 |
| Francesco Totti    | 10   | 0.88    | 0.38            | +0.50 |
| Gareth Bale        | 40   | 1.15    | 0.54            | +0.61 |
| Karim Benzema      | 54   | 0.94    | 0.61            | +0.33 |
| Kun Agüero         | 41   | 0.99    | 0.51            | +0.48 |
| Lionel Messi       | 575  | 1.40    | 0.72            | +0.68 |
| Miroslav Klose     | 21   | 0.63    | 0.39            | +0.24 |
| Raúl               | 7    | 0.33    | 0.61            | -0.28 |
| Ronaldo            | 1    | 0.00    | 0.33            | -0.33 |
| Samuel Eto'o       | 77   | 1.18    | 0.54            | +0.64 |
| Thierry Henry      | 98   | 0.94    | 0.61            | +0.33 |
| Zlatan Ibrahimović | 52   | 1.45    | 0.56            | +0.89 |
| Ángel Di María     | 67   | 0.73    | 0.47            | +0.26 |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KS2FyaW0gQmVuemVtYTogZ29hbHMgYW5kIGFzc2lzdHMgYnkgc2Vhc29uCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE5IiB4Mj0iNzAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iODAiIHkxPSIzMTkiIHgyPSI4MCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI5MSIgeTE9IjMxOSIgeDI9IjkxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEwMSIgeTE9IjMxOSIgeDI9IjEwMSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMTEiIHkxPSIzMTkiIHgyPSIxMTEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTIyIiB5MT0iMzE5IiB4Mj0iMTIyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEzMiIgeTE9IjMxOSIgeDI9IjEzMiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNDMiIHkxPSIzMTkiIHgyPSIxNDMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTUzIiB5MT0iMzE5IiB4Mj0iMTUzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE2MyIgeTE9IjMxOSIgeDI9IjE2MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNzQiIHkxPSIzMTkiIHgyPSIxNzQiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTg0IiB5MT0iMzE5IiB4Mj0iMTg0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE5NSIgeTE9IjMxOSIgeDI9IjE5NSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMDUiIHkxPSIzMTkiIHgyPSIyMDUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjE1IiB5MT0iMzE5IiB4Mj0iMjE1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIyNiIgeTE9IjMxOSIgeDI9IjIyNiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMzYiIHkxPSIzMTkiIHgyPSIyMzYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjQ3IiB5MT0iMzE5IiB4Mj0iMjQ3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI1NyIgeTE9IjMxOSIgeDI9IjI1NyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNjciIHkxPSIzMTkiIHgyPSIyNjciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjc4IiB5MT0iMzE5IiB4Mj0iMjc4IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI4OCIgeTE9IjMxOSIgeDI9IjI4OCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyOTkiIHkxPSIzMTkiIHgyPSIyOTkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzA5IiB5MT0iMzE5IiB4Mj0iMzA5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMxOSIgeTE9IjMxOSIgeDI9IjMxOSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMzAiIHkxPSIzMTkiIHgyPSIzMzAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzQwIiB5MT0iMzE5IiB4Mj0iMzQwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM1MSIgeTE9IjMxOSIgeDI9IjM1MSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNjEiIHkxPSIzMTkiIHgyPSIzNjEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzcxIiB5MT0iMzE5IiB4Mj0iMzcxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM4MiIgeTE9IjMxOSIgeDI9IjM4MiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzOTIiIHkxPSIzMTkiIHgyPSIzOTIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDAzIiB5MT0iMzE5IiB4Mj0iNDAzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQxMyIgeTE9IjMxOSIgeDI9IjQxMyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MjMiIHkxPSIzMTkiIHgyPSI0MjMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDM0IiB5MT0iMzE5IiB4Mj0iNDM0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ0NCIgeTE9IjMxOSIgeDI9IjQ0NCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NTUiIHkxPSIzMTkiIHgyPSI0NTUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDY1IiB5MT0iMzE5IiB4Mj0iNDY1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ3NSIgeTE9IjMxOSIgeDI9IjQ3NSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0ODYiIHkxPSIzMTkiIHgyPSI0ODYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDk2IiB5MT0iMzE5IiB4Mj0iNDk2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwNyIgeTE9IjMxOSIgeDI9IjUwNyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MTciIHkxPSIzMTkiIHgyPSI1MTciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTI3IiB5MT0iMzE5IiB4Mj0iNTI3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzOCIgeTE9IjMxOSIgeDI9IjUzOCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NDgiIHkxPSIzMTkiIHgyPSI1NDgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTU5IiB5MT0iMzE5IiB4Mj0iNTU5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU2OSIgeTE9IjMxOSIgeDI9IjU2OSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NzkiIHkxPSIzMTkiIHgyPSI1NzkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTkwIiB5MT0iMzE5IiB4Mj0iNTkwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYwMCIgeTE9IjMxOSIgeDI9IjYwMCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MTEiIHkxPSIzMTkiIHgyPSI2MTEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjIxIiB5MT0iMzE5IiB4Mj0iNjIxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYzMSIgeTE9IjMxOSIgeDI9IjYzMSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NDIiIHkxPSIzMTkiIHgyPSI2NDIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUyIiB5MT0iMzE5IiB4Mj0iNjUyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY2MyIgeTE9IjMxOSIgeDI9IjY2MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NzMiIHkxPSIzMTkiIHgyPSI2NzMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjgzIiB5MT0iMzE5IiB4Mj0iNjgzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjMwOSIgeDI9IjY4OSIgeTI9IjMwOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyOTkiIHgyPSI2ODkiIHkyPSIyOTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjg5IiB4Mj0iNjg5IiB5Mj0iMjg5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjI3OSIgeDI9IjY4OSIgeTI9IjI3OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyNjkiIHgyPSI2ODkiIHkyPSIyNjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjU4IiB4Mj0iNjg5IiB5Mj0iMjU4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjI0OCIgeDI9IjY4OSIgeTI9IjI0OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyMzgiIHgyPSI2ODkiIHkyPSIyMzgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjI4IiB4Mj0iNjg5IiB5Mj0iMjI4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjIxOCIgeDI9IjY4OSIgeTI9IjIxOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyMDciIHgyPSI2ODkiIHkyPSIyMDciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTk3IiB4Mj0iNjg5IiB5Mj0iMTk3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjE4NyIgeDI9IjY4OSIgeTI9IjE4NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxNzciIHgyPSI2ODkiIHkyPSIxNzciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTY3IiB4Mj0iNjg5IiB5Mj0iMTY3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjE1NiIgeDI9IjY4OSIgeTI9IjE1NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxNDYiIHgyPSI2ODkiIHkyPSIxNDYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTM2IiB4Mj0iNjg5IiB5Mj0iMTM2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjEyNiIgeDI9IjY4OSIgeTI9IjEyNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxMTYiIHgyPSI2ODkiIHkyPSIxMTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTA1IiB4Mj0iNjg5IiB5Mj0iMTA1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9Ijk1IiB4Mj0iNjg5IiB5Mj0iOTUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iODUiIHgyPSI2ODkiIHkyPSI4NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSI3NSIgeDI9IjY4OSIgeTI9Ijc1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjY1IiB4Mj0iNjg5IiB5Mj0iNjUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iNTQiIHgyPSI2ODkiIHkyPSI1NCIvPgo8dGV4dCB4PSIzMCIgeT0iMTg3IiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiB0cmFuc2Zvcm09InJvdGF0ZSgyNzAsIDMwLCAxODcpIj4KZ29hbHMgLyBhc3Npc3RzCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjkxIiB5MT0iMzE5IiB4Mj0iOTEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTQzIiB5MT0iMzE5IiB4Mj0iMTQzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE5NSIgeTE9IjMxOSIgeDI9IjE5NSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNDciIHkxPSIzMTkiIHgyPSIyNDciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjk5IiB5MT0iMzE5IiB4Mj0iMjk5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM1MSIgeTE9IjMxOSIgeDI9IjM1MSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MDMiIHkxPSIzMTkiIHgyPSI0MDMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDU1IiB5MT0iMzE5IiB4Mj0iNDU1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwNyIgeTE9IjMxOSIgeDI9IjUwNyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NTkiIHkxPSIzMTkiIHgyPSI1NTkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjExIiB5MT0iMzE5IiB4Mj0iNjExIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY2MyIgeTE9IjMxOSIgeDI9IjY2MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjMxOSIgeDI9IjY4OSIgeTI9IjMxOSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyNjkiIHgyPSI2ODkiIHkyPSIyNjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjE4IiB4Mj0iNjg5IiB5Mj0iMjE4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjE2NyIgeDI9IjY4OSIgeTI9IjE2NyIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxMTYiIHgyPSI2ODkiIHkyPSIxMTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iNjUiIHgyPSI2ODkiIHkyPSI2NSIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsNTQgNjQsMzE5ICIvPgo8dGV4dCB4PSI1NSIgeT0iMzE5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU5LDMxOSA2NCwzMTkgIi8+Cjx0ZXh0IHg9IjU1IiB5PSIyNjkiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTksMjY5IDY0LDI2OSAiLz4KPHRleHQgeD0iNTUiIHk9IjIxOCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMTAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTksMjE4IDY0LDIxOCAiLz4KPHRleHQgeD0iNTUiIHk9IjE2NyIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMTUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTksMTY3IDY0LDE2NyAiLz4KPHRleHQgeD0iNTUiIHk9IjExNiIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTksMTE2IDY0LDExNiAiLz4KPHRleHQgeD0iNTUiIHk9IjY1IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1OSw2NSA2NCw2NSAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY1LDMyMCA2ODksMzIwICIvPgo8dGV4dCB4PSI5MSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAwOQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI5MSwzMjAgOTEsMzI1ICIvPgo8dGV4dCB4PSIxNDMiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTQzLDMyMCAxNDMsMzI1ICIvPgo8dGV4dCB4PSIxOTUiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTEKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTk1LDMyMCAxOTUsMzI1ICIvPgo8dGV4dCB4PSIyNDciIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTIKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMjQ3LDMyMCAyNDcsMzI1ICIvPgo8dGV4dCB4PSIyOTkiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTMKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMjk5LDMyMCAyOTksMzI1ICIvPgo8dGV4dCB4PSIzNTEiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTQKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMzUxLDMyMCAzNTEsMzI1ICIvPgo8dGV4dCB4PSI0MDMiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDAzLDMyMCA0MDMsMzI1ICIvPgo8dGV4dCB4PSI0NTUiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTYKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDU1LDMyMCA0NTUsMzI1ICIvPgo8dGV4dCB4PSI1MDciIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTcKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTA3LDMyMCA1MDcsMzI1ICIvPgo8dGV4dCB4PSI1NTkiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTgKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTU5LDMyMCA1NTksMzI1ICIvPgo8dGV4dCB4PSI2MTEiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTkKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjExLDMyMCA2MTEsMzI1ICIvPgo8dGV4dCB4PSI2NjMiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjYzLDMyMCA2NjMsMzI1ICIvPgo8cmVjdCB4PSI4MCIgeT0iMzE5IiB3aWR0aD0iMjEiIGhlaWdodD0iMCIgb3BhY2l0eT0iMSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjRkYwMDAwIi8+CjxyZWN0IHg9IjEzMiIgeT0iMzE5IiB3aWR0aD0iMjEiIGhlaWdodD0iMCIgb3BhY2l0eT0iMSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjRkYwMDAwIi8+CjxyZWN0IHg9IjE4NCIgeT0iMzA5IiB3aWR0aD0iMjEiIGhlaWdodD0iMTAiIG9wYWNpdHk9IjEiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI0ZGMDAwMCIvPgo8cmVjdCB4PSIyMzYiIHk9IjMwOSIgd2lkdGg9IjIxIiBoZWlnaHQ9IjEwIiBvcGFjaXR5PSIxIiBmaWxsPSJub25lIiBzdHJva2U9IiNGRjAwMDAiLz4KPHJlY3QgeD0iMjg4IiB5PSIyOTkiIHdpZHRoPSIyMSIgaGVpZ2h0PSIyMCIgb3BhY2l0eT0iMSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjRkYwMDAwIi8+CjxyZWN0IHg9IjM0MCIgeT0iMzA5IiB3aWR0aD0iMjEiIGhlaWdodD0iMTAiIG9wYWNpdHk9IjEiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI0ZGMDAwMCIvPgo8cmVjdCB4PSIzOTIiIHk9Ijc1IiB3aWR0aD0iMjEiIGhlaWdodD0iMjQ0IiBvcGFjaXR5PSIxIiBmaWxsPSJub25lIiBzdHJva2U9IiNGRjAwMDAiLz4KPHJlY3QgeD0iNDQ0IiB5PSIzMTkiIHdpZHRoPSIyMSIgaGVpZ2h0PSIwIiBvcGFjaXR5PSIxIiBmaWxsPSJub25lIiBzdHJva2U9IiNGRjAwMDAiLz4KPHJlY3QgeD0iNDk2IiB5PSIzMDkiIHdpZHRoPSIyMSIgaGVpZ2h0PSIxMCIgb3BhY2l0eT0iMSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjRkYwMDAwIi8+CjxyZWN0IHg9IjU0OCIgeT0iMzE5IiB3aWR0aD0iMjEiIGhlaWdodD0iMCIgb3BhY2l0eT0iMSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjRkYwMDAwIi8+CjxyZWN0IHg9IjYwMCIgeT0iMzE5IiB3aWR0aD0iMjEiIGhlaWdodD0iMCIgb3BhY2l0eT0iMSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjRkYwMDAwIi8+CjxyZWN0IHg9IjY1MiIgeT0iMjY5IiB3aWR0aD0iMjEiIGhlaWdodD0iNTAiIG9wYWNpdHk9IjEiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI0ZGMDAwMCIvPgo8cmVjdCB4PSI5MyIgeT0iMzE5IiB3aWR0aD0iMjEiIGhlaWdodD0iMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPHJlY3QgeD0iMTQ1IiB5PSIzMTkiIHdpZHRoPSIyMSIgaGVpZ2h0PSIwIiBvcGFjaXR5PSIwLjciIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzAwMDBGRiIvPgo8cmVjdCB4PSIxOTciIHk9IjMxOSIgd2lkdGg9IjIxIiBoZWlnaHQ9IjAiIG9wYWNpdHk9IjAuNyIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMDAwMEZGIi8+CjxyZWN0IHg9IjI0OSIgeT0iMzA5IiB3aWR0aD0iMjEiIGhlaWdodD0iMTAiIG9wYWNpdHk9IjAuNyIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMDAwMEZGIi8+CjxyZWN0IHg9IjMwMSIgeT0iMzE5IiB3aWR0aD0iMjEiIGhlaWdodD0iMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPHJlY3QgeD0iMzUzIiB5PSIzMDkiIHdpZHRoPSIyMSIgaGVpZ2h0PSIxMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPHJlY3QgeD0iNDA1IiB5PSIyNjkiIHdpZHRoPSIyMSIgaGVpZ2h0PSI1MCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPHJlY3QgeD0iNDU3IiB5PSIzMTkiIHdpZHRoPSIyMSIgaGVpZ2h0PSIwIiBvcGFjaXR5PSIwLjciIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzAwMDBGRiIvPgo8cmVjdCB4PSI1MDkiIHk9IjMwOSIgd2lkdGg9IjIxIiBoZWlnaHQ9IjEwIiBvcGFjaXR5PSIwLjciIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzAwMDBGRiIvPgo8cmVjdCB4PSI1NjEiIHk9IjMxOSIgd2lkdGg9IjIxIiBoZWlnaHQ9IjAiIG9wYWNpdHk9IjAuNyIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMDAwMEZGIi8+CjxyZWN0IHg9IjYxMyIgeT0iMzE5IiB3aWR0aD0iMjEiIGhlaWdodD0iMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPHJlY3QgeD0iNjY1IiB5PSIzMDkiIHdpZHRoPSIyMSIgaGVpZ2h0PSIxMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPC9zdmc+)

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KS2FyaW0gQmVuemVtYTogc2hvdHMgYW5kIHNob3RzIG9uIHRhcmdldCBwZXIgOTAgYnkgc2Vhc29uCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijc1IiB5MT0iMzE5IiB4Mj0iNzUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iODUiIHkxPSIzMTkiIHgyPSI4NSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI5NSIgeTE9IjMxOSIgeDI9Ijk1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEwNiIgeTE9IjMxOSIgeDI9IjEwNiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMTYiIHkxPSIzMTkiIHgyPSIxMTYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTI2IiB5MT0iMzE5IiB4Mj0iMTI2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEzNyIgeTE9IjMxOSIgeDI9IjEzNyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNDciIHkxPSIzMTkiIHgyPSIxNDciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTU3IiB5MT0iMzE5IiB4Mj0iMTU3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE2OCIgeTE9IjMxOSIgeDI9IjE2OCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNzgiIHkxPSIzMTkiIHgyPSIxNzgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTg4IiB5MT0iMzE5IiB4Mj0iMTg4IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE5OCIgeTE9IjMxOSIgeDI9IjE5OCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMDkiIHkxPSIzMTkiIHgyPSIyMDkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjE5IiB5MT0iMzE5IiB4Mj0iMjE5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIyOSIgeTE9IjMxOSIgeDI9IjIyOSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNDAiIHkxPSIzMTkiIHgyPSIyNDAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjUwIiB5MT0iMzE5IiB4Mj0iMjUwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI2MCIgeTE9IjMxOSIgeDI9IjI2MCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNzEiIHkxPSIzMTkiIHgyPSIyNzEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjgxIiB5MT0iMzE5IiB4Mj0iMjgxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI5MSIgeTE9IjMxOSIgeDI9IjI5MSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMDIiIHkxPSIzMTkiIHgyPSIzMDIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzEyIiB5MT0iMzE5IiB4Mj0iMzEyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMyMiIgeTE9IjMxOSIgeDI9IjMyMiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMzMiIHkxPSIzMTkiIHgyPSIzMzMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzQzIiB5MT0iMzE5IiB4Mj0iMzQzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM1MyIgeTE9IjMxOSIgeDI9IjM1MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNjQiIHkxPSIzMTkiIHgyPSIzNjQiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzc0IiB5MT0iMzE5IiB4Mj0iMzc0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM4NCIgeTE9IjMxOSIgeDI9IjM4NCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzOTQiIHkxPSIzMTkiIHgyPSIzOTQiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDA1IiB5MT0iMzE5IiB4Mj0iNDA1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQxNSIgeTE9IjMxOSIgeDI9IjQxNSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MjUiIHkxPSIzMTkiIHgyPSI0MjUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDM2IiB5MT0iMzE5IiB4Mj0iNDM2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ0NiIgeTE9IjMxOSIgeDI9IjQ0NiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NTYiIHkxPSIzMTkiIHgyPSI0NTYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDY3IiB5MT0iMzE5IiB4Mj0iNDY3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ3NyIgeTE9IjMxOSIgeDI9IjQ3NyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0ODciIHkxPSIzMTkiIHgyPSI0ODciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDk4IiB5MT0iMzE5IiB4Mj0iNDk4IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwOCIgeTE9IjMxOSIgeDI9IjUwOCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MTgiIHkxPSIzMTkiIHgyPSI1MTgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTI5IiB5MT0iMzE5IiB4Mj0iNTI5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzOSIgeTE9IjMxOSIgeDI9IjUzOSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NDkiIHkxPSIzMTkiIHgyPSI1NDkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTYwIiB5MT0iMzE5IiB4Mj0iNTYwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU3MCIgeTE9IjMxOSIgeDI9IjU3MCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1ODAiIHkxPSIzMTkiIHgyPSI1ODAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTkwIiB5MT0iMzE5IiB4Mj0iNTkwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYwMSIgeTE9IjMxOSIgeDI9IjYwMSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MTEiIHkxPSIzMTkiIHgyPSI2MTEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjIxIiB5MT0iMzE5IiB4Mj0iNjIxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYzMiIgeTE9IjMxOSIgeDI9IjYzMiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NDIiIHkxPSIzMTkiIHgyPSI2NDIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUyIiB5MT0iMzE5IiB4Mj0iNjUyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY2MyIgeTE9IjMxOSIgeDI9IjY2MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NzMiIHkxPSIzMTkiIHgyPSI2NzMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjgzIiB5MT0iMzE5IiB4Mj0iNjgzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxNSIgeDI9IjY4OSIgeTI9IjMxNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTEiIHgyPSI2ODkiIHkyPSIzMTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzA2IiB4Mj0iNjg5IiB5Mj0iMzA2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwMiIgeDI9IjY4OSIgeTI9IjMwMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTgiIHgyPSI2ODkiIHkyPSIyOTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjkzIiB4Mj0iNjg5IiB5Mj0iMjkzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI4OSIgeDI9IjY4OSIgeTI9IjI4OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODQiIHgyPSI2ODkiIHkyPSIyODQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjgwIiB4Mj0iNjg5IiB5Mj0iMjgwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3NiIgeDI9IjY4OSIgeTI9IjI3NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzEiIHgyPSI2ODkiIHkyPSIyNzEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjY3IiB4Mj0iNjg5IiB5Mj0iMjY3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2MiIgeDI9IjY4OSIgeTI9IjI2MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNTgiIHgyPSI2ODkiIHkyPSIyNTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjU0IiB4Mj0iNjg5IiB5Mj0iMjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0OSIgeDI9IjY4OSIgeTI9IjI0OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNDUiIHgyPSI2ODkiIHkyPSIyNDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQwIiB4Mj0iNjg5IiB5Mj0iMjQwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzNiIgeDI9IjY4OSIgeTI9IjIzNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzIiIHgyPSI2ODkiIHkyPSIyMzIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjI3IiB4Mj0iNjg5IiB5Mj0iMjI3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIyMyIgeDI9IjY4OSIgeTI9IjIyMyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTkiIHgyPSI2ODkiIHkyPSIyMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjE0IiB4Mj0iNjg5IiB5Mj0iMjE0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxMCIgeDI9IjY4OSIgeTI9IjIxMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDUiIHgyPSI2ODkiIHkyPSIyMDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjAxIiB4Mj0iNjg5IiB5Mj0iMjAxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE5NyIgeDI9IjY4OSIgeTI9IjE5NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxOTIiIHgyPSI2ODkiIHkyPSIxOTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTg4IiB4Mj0iNjg5IiB5Mj0iMTg4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4MyIgeDI9IjY4OSIgeTI9IjE4MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzkiIHgyPSI2ODkiIHkyPSIxNzkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTc1IiB4Mj0iNjg5IiB5Mj0iMTc1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE3MCIgeDI9IjY4OSIgeTI9IjE3MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjYiIHgyPSI2ODkiIHkyPSIxNjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTYxIiB4Mj0iNjg5IiB5Mj0iMTYxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1NyIgeDI9IjY4OSIgeTI9IjE1NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTMiIHgyPSI2ODkiIHkyPSIxNTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQ4IiB4Mj0iNjg5IiB5Mj0iMTQ4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0NCIgeDI9IjY4OSIgeTI9IjE0NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzkiIHgyPSI2ODkiIHkyPSIxMzkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTM1IiB4Mj0iNjg5IiB5Mj0iMTM1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzMSIgeDI9IjY4OSIgeTI9IjEzMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMjYiIHgyPSI2ODkiIHkyPSIxMjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTIyIiB4Mj0iNjg5IiB5Mj0iMTIyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjExOCIgeDI9IjY4OSIgeTI9IjExOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMTMiIHgyPSI2ODkiIHkyPSIxMTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTA5IiB4Mj0iNjg5IiB5Mj0iMTA5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEwNCIgeDI9IjY4OSIgeTI9IjEwNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDAiIHgyPSI2ODkiIHkyPSIxMDAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTYiIHgyPSI2ODkiIHkyPSI5NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI5MSIgeDI9IjY4OSIgeTI9IjkxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijg3IiB4Mj0iNjg5IiB5Mj0iODciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODIiIHgyPSI2ODkiIHkyPSI4MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI3OCIgeDI9IjY4OSIgeTI9Ijc4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijc0IiB4Mj0iNjg5IiB5Mj0iNzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjkiIHgyPSI2ODkiIHkyPSI2OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2NSIgeDI9IjY4OSIgeTI9IjY1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjYwIiB4Mj0iNjg5IiB5Mj0iNjAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNTYiIHgyPSI2ODkiIHkyPSI1NiIvPgo8dGV4dCB4PSIzMCIgeT0iMTg3IiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiB0cmFuc2Zvcm09InJvdGF0ZSgyNzAsIDMwLCAxODcpIj4KcGVyIDkwCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijk1IiB5MT0iMzE5IiB4Mj0iOTUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTQ3IiB5MT0iMzE5IiB4Mj0iMTQ3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE5OCIgeTE9IjMxOSIgeDI9IjE5OCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNTAiIHkxPSIzMTkiIHgyPSIyNTAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzAyIiB5MT0iMzE5IiB4Mj0iMzAyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM1MyIgeTE9IjMxOSIgeDI9IjM1MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MDUiIHkxPSIzMTkiIHgyPSI0MDUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDU2IiB5MT0iMzE5IiB4Mj0iNDU2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwOCIgeTE9IjMxOSIgeDI9IjUwOCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NjAiIHkxPSIzMTkiIHgyPSI1NjAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjExIiB5MT0iMzE5IiB4Mj0iNjExIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY2MyIgeTE9IjMxOSIgeDI9IjY2MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxOSIgeDI9IjY4OSIgeTI9IjMxOSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzYiIHgyPSI2ODkiIHkyPSIyNzYiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjMyIiB4Mj0iNjg5IiB5Mj0iMjMyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4OCIgeDI9IjY4OSIgeTI9IjE4OCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDQiIHgyPSI2ODkiIHkyPSIxNDQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTAwIiB4Mj0iNjg5IiB5Mj0iMTAwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjU2IiB4Mj0iNjg5IiB5Mj0iNTYiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY5LDU0IDY5LDMxOSAiLz4KPHRleHQgeD0iNjAiIHk9IjMxOSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDMxOSA2OSwzMTkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyNzYiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwyNzYgNjksMjc2ICIvPgo8dGV4dCB4PSI2MCIgeT0iMjMyIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjMyIDY5LDIzMiAiLz4KPHRleHQgeD0iNjAiIHk9IjE4OCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMy4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDE4OCA2OSwxODggIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxNDQiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjQuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxNDQgNjksMTQ0ICIvPgo8dGV4dCB4PSI2MCIgeT0iMTAwIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgo1LjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMTAwIDY5LDEwMCAiLz4KPHRleHQgeD0iNjAiIHk9IjU2IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgo2LjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsNTYgNjksNTYgIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI3MCwzMjAgNjg5LDMyMCAiLz4KPHRleHQgeD0iOTUiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMDkKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iOTUsMzIwIDk1LDMyNSAiLz4KPHRleHQgeD0iMTQ3IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDEwCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjE0NywzMjAgMTQ3LDMyNSAiLz4KPHRleHQgeD0iMTk4IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDExCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjE5OCwzMjAgMTk4LDMyNSAiLz4KPHRleHQgeD0iMjUwIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDEyCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjI1MCwzMjAgMjUwLDMyNSAiLz4KPHRleHQgeD0iMzAyIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDEzCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjMwMiwzMjAgMzAyLDMyNSAiLz4KPHRleHQgeD0iMzUzIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDE0CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM1MywzMjAgMzUzLDMyNSAiLz4KPHRleHQgeD0iNDA1IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDE1CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjQwNSwzMjAgNDA1LDMyNSAiLz4KPHRleHQgeD0iNDU2IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDE2CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjQ1NiwzMjAgNDU2LDMyNSAiLz4KPHRleHQgeD0iNTA4IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDE3CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjUwOCwzMjAgNTA4LDMyNSAiLz4KPHRleHQgeD0iNTYwIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDE4CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU2MCwzMjAgNTYwLDMyNSAiLz4KPHRleHQgeD0iNjExIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDE5CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjYxMSwzMjAgNjExLDMyNSAiLz4KPHRleHQgeD0iNjYzIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDIwCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY2MywzMjAgNjYzLDMyNSAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDBGRiIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9Ijk1LDE3MSAxNDcsMjkyIDE5OCwxNjggMjUwLDIxOCAzMDIsOTggMzUzLDEyOCA0MDUsMTM0IDQ1NiwyNTIgNTA4LDE5NyA1NjAsMjMyIDYxMSwyMTAgNjYzLDE4NyAiLz4KPGNpcmNsZSBjeD0iOTUiIGN5PSIxNzEiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjE0NyIgY3k9IjI5MiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTk4IiBjeT0iMTY4IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyNTAiIGN5PSIyMTgiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjMwMiIgY3k9Ijk4IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIzNTMiIGN5PSIxMjgiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjQwNSIgY3k9IjEzNCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDU2IiBjeT0iMjUyIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI1MDgiIGN5PSIxOTciIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjIzMiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNjExIiBjeT0iMjEwIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI2NjMiIGN5PSIxODciIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiNGRjAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI5NSwzMTkgMTQ3LDI5MiAxOTgsMjMzIDI1MCwyNTIgMzAyLDIwOSAzNTMsMjAwIDQwNSwyMjEgNDU2LDI4NiA1MDgsMjY3IDU2MCwyNzYgNjExLDI3NiA2NjMsMjY1ICIvPgo8Y2lyY2xlIGN4PSI5NSIgY3k9IjMxOSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTQ3IiBjeT0iMjkyIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIxOTgiIGN5PSIyMzMiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjI1MCIgY3k9IjI1MiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMzAyIiBjeT0iMjA5IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIzNTMiIGN5PSIyMDAiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjQwNSIgY3k9IjIyMSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDU2IiBjeT0iMjg2IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI1MDgiIGN5PSIyNjciIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjI3NiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNjExIiBjeT0iMjc2IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI2NjMiIGN5PSIyNjUiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+Cjwvc3ZnPg==)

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
        .caption("Goals + assists per 90: player vs same league-season striker average", ("sans-serif", 16))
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
Miroslav Klose -> player_id 14557
Dennis Bergkamp -> player_id 17630
Francesco Totti -> player_id 14415
Thierry Henry -> player_id 12440
David Villa Sánchez -> player_id 12724
Raúl González Blanco -> player_id 12591
Zlatan Ibrahimović -> player_id 12417
Alexis Alejandro Sánchez Sánchez -> player_id 12865
Gareth Frank Bale -> player_id 11861
Samuel Eto''o Fils -> player_id 13382
Didier Yves Drogba Tébily -> player_id 16455
David Beckham -> player_id 13552
Karim Benzema -> player_id 11851
Cristiano Ronaldo dos Santos Aveiro -> player_id 11860
Ángel Fabián Di María Hernández -> player_id 12760
Carlos Alberto Tevez -> player_id 16499
Sergio Leonel Agüero del Castillo -> player_id 12622
Lionel Andrés Messi Cuccittini -> player_id 11814
Ronaldo Luíz Nazário de Lima -> player_id 13556
player-match rows for the three players: 1428
appearance rows: 1316
striker pool: 1408 players
league-season pools: 80
```

| player             | apps | 90s | first season | last season | competitions | clubs | goals | assists |
| ------------------ | ---- | --- | ------------ | ----------- | ------------ | ----- | ----- | ------- |
| Miroslav Klose     | 21   | 17  | 2009         | 2015        | 2            | 2     | 7     | 4       |
| Dennis Bergkamp    | 24   | 20  | 2003         | 2003        | 1            | 1     | 4     | 6       |
| Francesco Totti    | 10   | 8   | 2015         | 2015        | 1            | 1     | 5     | 2       |
| Thierry Henry      | 98   | 84  | 2003         | 2009        | 3            | 2     | 63    | 16      |
| David Villa        | 68   | 57  | 2006         | 2013        | 2            | 3     | 32    | 9       |
| Raúl               | 7    | 6   | 2005         | 2009        | 1            | 1     | 2     | 0       |
| Zlatan Ibrahimović | 52   | 47  | 2009         | 2015        | 2            | 2     | 48    | 20      |
| Alexis Sánchez     | 101  | 86  | 2011         | 2024        | 4            | 4     | 40    | 17      |
| Gareth Bale        | 40   | 33  | 2013         | 2022        | 3            | 2     | 25    | 13      |
| Samuel Eto'o       | 77   | 70  | 2004         | 2009        | 2            | 2     | 66    | 16      |
| Didier Drogba      | 1    | 1   | 2011         | 2011        | 1            | 1     | 2     | 0       |
| David Beckham      | 2    | 2   | 1999         | 2005        | 2            | 2     | 0     | 0       |
| Karim Benzema      | 54   | 47  | 2009         | 2020        | 3            | 2     | 35    | 9       |
| Cristiano Ronaldo  | 75   | 67  | 2003         | 2024        | 4            | 3     | 59    | 14      |
| Ángel Di María     | 67   | 56  | 2010         | 2024        | 4            | 3     | 16    | 25      |
| Carlos Tevez       | 2    | 2   | 2008         | 2014        | 1            | 2     | 0     | 0       |
| Kun Agüero         | 41   | 34  | 2007         | 2018        | 3            | 3     | 31    | 3       |
| Lionel Messi       | 575  | 512 | 2004         | 2024        | 4            | 4     | 495   | 219     |
| Ronaldo            | 1    | 1   | 2005         | 2005        | 1            | 1     | 0     | 0       |

| player             | apps | 90s | goals | assists | G+A /90 | G /90 | A /90 | shots /90 | SoT /90 | G/SoT | shot acc | key passes /90 | pass acc | fouls drawn /90 | fouls committed /90 | cards (Y.R) |
| ------------------ | ---- | --- | ----- | ------- | ------- | ----- | ----- | --------- | ------- | ----- | -------- | -------------- | -------- | --------------- | ------------------- | ----------- |
| Alexis Sánchez     | 101  | 86  | 40    | 17      | 0.66    | 0.46  | 0.20  | 2.67      | 1.27    | 0.36  | 0.48     | 1.56           | 77.1     | 2.89            | 1.39                | 5.0         |
| Carlos Tevez       | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 2.18      | 1.09    | 0.00  | 0.50     | 0.55           | 89.5     | 1.09            | 1.09                | 0.0         |
| Cristiano Ronaldo  | 75   | 67  | 59    | 14      | 1.09    | 0.88  | 0.21  | 6.07      | 2.66    | 0.33  | 0.44     | 1.13           | 77.0     | 1.97            | 0.93                | 7.0         |
| David Beckham      | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 0.00      | 0.00    | 0.00  | 0.00     | 0.58           | 67.2     | 2.88            | 2.31                | 1.0         |
| David Villa        | 68   | 57  | 32    | 9       | 0.72    | 0.56  | 0.16  | 3.26      | 1.71    | 0.33  | 0.52     | 0.81           | 77.4     | 1.29            | 1.16                | 0.0         |
| Dennis Bergkamp    | 24   | 20  | 4     | 6       | 0.49    | 0.20  | 0.29  | 2.06      | 1.08    | 0.18  | 0.52     | 1.81           | 77.8     | 1.62            | 1.72                | 0.0         |
| Didier Drogba      | 1    | 1   | 2     | 0       | 2.00    | 2.00  | 0.00  | 6.00      | 3.00    | 0.67  | 0.50     | 0.00           | 45.7     | 2.00            | 4.00                | 0.0         |
| Francesco Totti    | 10   | 8   | 5     | 2       | 0.88    | 0.63  | 0.25  | 2.64      | 1.26    | 0.50  | 0.48     | 1.51           | 75.2     | 1.26            | 0.50                | 2.0         |
| Gareth Bale        | 40   | 33  | 25    | 13      | 1.15    | 0.76  | 0.39  | 3.73      | 1.55    | 0.49  | 0.41     | 2.06           | 71.1     | 1.52            | 1.27                | 1.0         |
| Karim Benzema      | 54   | 47  | 35    | 9       | 0.94    | 0.75  | 0.19  | 3.53      | 1.80    | 0.42  | 0.51     | 1.46           | 80.5     | 0.94            | 0.83                | 0.0         |
| Kun Agüero         | 41   | 34  | 31    | 3       | 0.99    | 0.90  | 0.09  | 4.15      | 1.97    | 0.46  | 0.48     | 0.90           | 81.3     | 1.86            | 0.81                | 1.0         |
| Lionel Messi       | 575  | 512 | 495   | 219     | 1.40    | 0.97  | 0.43  | 5.14      | 2.55    | 0.38  | 0.50     | 2.45           | 81.2     | 3.34            | 0.81                | 27.0        |
| Miroslav Klose     | 21   | 17  | 7     | 4       | 0.63    | 0.40  | 0.23  | 1.49      | 0.69    | 0.58  | 0.46     | 0.63           | 68.1     | 1.20            | 1.37                | 0.0         |
| Raúl               | 7    | 6   | 2     | 0       | 0.33    | 0.33  | 0.00  | 1.33      | 0.50    | 0.67  | 0.38     | 0.17           | 79.2     | 1.33            | 2.16                | 0.0         |
| Ronaldo            | 1    | 1   | 0     | 0       | 0.00    | 0.00  | 0.00  | 1.00      | 1.00    | 0.00  | 1.00     | 0.00           | 80.0     | 1.00            | 2.00                | 0.0         |
| Samuel Eto'o       | 77   | 70  | 66    | 16      | 1.18    | 0.95  | 0.23  | 4.34      | 2.19    | 0.43  | 0.50     | 1.62           | 75.4     | 2.08            | 1.24                | 7.0         |
| Thierry Henry      | 98   | 84  | 63    | 16      | 0.94    | 0.75  | 0.19  | 4.23      | 2.36    | 0.32  | 0.56     | 1.51           | 69.1     | 1.78            | 1.37                | 1.0         |
| Zlatan Ibrahimović | 52   | 47  | 48    | 20      | 1.45    | 1.02  | 0.43  | 4.86      | 2.39    | 0.43  | 0.49     | 1.64           | 76.1     | 1.43            | 1.45                | 0.0         |
| Ángel Di María     | 67   | 56  | 16    | 25      | 0.73    | 0.28  | 0.44  | 2.39      | 1.06    | 0.27  | 0.44     | 2.91           | 73.2     | 1.33            | 0.53                | 1.0         |

| season | league  | apps | 90s | goals | assists | G+A /90 | shots /90 | SoT /90 | G/SoT | key passes /90 | fouls drawn /90 |
| ------ | ------- | ---- | --- | ----- | ------- | ------- | --------- | ------- | ----- | -------------- | --------------- |
| 2009   | La Liga | 1    | 1   | 0     | 0       | 0.00    | 3.38      | 0.00    | 0.00  | 1.12           | 0.00            |
| 2010   | La Liga | 2    | 2   | 0     | 0       | 0.00    | 0.62      | 0.62    | 0.00  | 0.00           | 1.85            |
| 2011   | La Liga | 2    | 2   | 1     | 0       | 0.49    | 3.44      | 1.97    | 0.25  | 0.98           | 0.00            |
| 2012   | La Liga | 2    | 1   | 1     | 1       | 1.54    | 2.31      | 1.54    | 0.50  | 1.54           | 3.08            |
| 2013   | La Liga | 2    | 2   | 2     | 0       | 1.26    | 5.03      | 2.52    | 0.50  | 1.89           | 0.63            |
| 2014   | La Liga | 2    | 2   | 1     | 1       | 1.09    | 4.36      | 2.73    | 0.20  | 2.73           | 1.09            |
| 2015   | La Liga | 28   | 24  | 24    | 5       | 1.22    | 4.22      | 2.23    | 0.45  | 1.56           | 1.18            |
| 2016   | La Liga | 3    | 3   | 0     | 0       | 0.00    | 1.54      | 0.77    | 0.00  | 1.15           | 0.38            |
| 2017   | La Liga | 3    | 2   | 1     | 1       | 0.80    | 2.80      | 1.20    | 0.33  | 2.40           | 0.40            |
| 2018   | La Liga | 1    | 1   | 0     | 0       | 0.00    | 2.00      | 1.00    | 0.00  | 1.00           | 0.00            |
| 2019   | La Liga | 2    | 2   | 0     | 0       | 0.00    | 2.50      | 1.00    | 0.00  | 1.00           | 2.00            |
| 2020   | La Liga | 6    | 6   | 5     | 1       | 1.07    | 3.02      | 1.24    | 0.71  | 1.07           | 0.00            |

| competition      | apps | goals | assists | G+A /90 | shots /90 | SoT /90 | G/SoT | key passes /90 | fouls drawn /90 |
| ---------------- | ---- | ----- | ------- | ------- | --------- | ------- | ----- | -------------- | --------------- |
| Champions League | 4    | 1     | 0       | 0.28    | 1.97      | 1.13    | 0.25  | 1.13           | 0.85            |
| La Liga          | 46   | 30    | 9       | 0.99    | 3.74      | 1.91    | 0.40  | 1.55           | 1.04            |
| Other            | 4    | 4     | 0       | 1.04    | 2.86      | 1.30    | 0.80  | 0.78           | 0.00            |

| club        | apps | 90s | goals | assists | G+A /90 | G /90 | shots /90 | SoT /90 | G/SoT | key passes /90 |
| ----------- | ---- | --- | ----- | ------- | ------- | ----- | --------- | ------- | ----- | -------------- |
| Real Madrid | 50   | 43  | 31    | 9       | 0.93    | 0.72  | 3.59      | 1.84    | 0.39  | 1.52           |

| player             | apps | G /90 | A /90 | G+A /90 | shots /90 | SoT /90 | G/SoT | shot acc | key passes /90 | pass acc | fouls drawn /90 | fouls committed /90 |
| ------------------ | ---- | ----- | ----- | ------- | --------- | ------- | ----- | -------- | -------------- | -------- | --------------- | ------------------- |
| Alexis Sánchez     | 101  | 0.46  | 0.20  | 0.66    | 2.67      | 1.27    | 0.36  | 0.48     | 1.56           | 77.1     | 2.89            | 1.39                |
| Carlos Tevez       | 2    | 0.00  | 0.00  | 0.00    | 2.18      | 1.09    | 0.00  | 0.50     | 0.55           | 89.5     | 1.09            | 1.09                |
| Cristiano Ronaldo  | 75   | 0.88  | 0.21  | 1.09    | 6.07      | 2.66    | 0.33  | 0.44     | 1.13           | 77.0     | 1.97            | 0.93                |
| David Beckham      | 2    | 0.00  | 0.00  | 0.00    | 0.00      | 0.00    | 0.00  | 0.00     | 0.58           | 67.2     | 2.88            | 2.31                |
| David Villa        | 68   | 0.56  | 0.16  | 0.72    | 3.26      | 1.71    | 0.33  | 0.52     | 0.81           | 77.4     | 1.29            | 1.16                |
| Dennis Bergkamp    | 24   | 0.20  | 0.29  | 0.49    | 2.06      | 1.08    | 0.18  | 0.52     | 1.81           | 77.8     | 1.62            | 1.72                |
| Didier Drogba      | 1    | 2.00  | 0.00  | 2.00    | 6.00      | 3.00    | 0.67  | 0.50     | 0.00           | 45.7     | 2.00            | 4.00                |
| Francesco Totti    | 10   | 0.63  | 0.25  | 0.88    | 2.64      | 1.26    | 0.50  | 0.48     | 1.51           | 75.2     | 1.26            | 0.50                |
| Gareth Bale        | 40   | 0.76  | 0.39  | 1.15    | 3.73      | 1.55    | 0.49  | 0.41     | 2.06           | 71.1     | 1.52            | 1.27                |
| Karim Benzema      | 54   | 0.75  | 0.19  | 0.94    | 3.53      | 1.80    | 0.42  | 0.51     | 1.46           | 80.5     | 0.94            | 0.83                |
| Kun Agüero         | 41   | 0.90  | 0.09  | 0.99    | 4.15      | 1.97    | 0.46  | 0.48     | 0.90           | 81.3     | 1.86            | 0.81                |
| Lionel Messi       | 575  | 0.97  | 0.43  | 1.40    | 5.14      | 2.55    | 0.38  | 0.50     | 2.45           | 81.2     | 3.34            | 0.81                |
| Miroslav Klose     | 21   | 0.40  | 0.23  | 0.63    | 1.49      | 0.69    | 0.58  | 0.46     | 0.63           | 68.1     | 1.20            | 1.37                |
| Raúl               | 7    | 0.33  | 0.00  | 0.33    | 1.33      | 0.50    | 0.67  | 0.38     | 0.17           | 79.2     | 1.33            | 2.16                |
| Ronaldo            | 1    | 0.00  | 0.00  | 0.00    | 1.00      | 1.00    | 0.00  | 1.00     | 0.00           | 80.0     | 1.00            | 2.00                |
| Samuel Eto'o       | 77   | 0.95  | 0.23  | 1.18    | 4.34      | 2.19    | 0.43  | 0.50     | 1.62           | 75.4     | 2.08            | 1.24                |
| Thierry Henry      | 98   | 0.75  | 0.19  | 0.94    | 4.23      | 2.36    | 0.32  | 0.56     | 1.51           | 69.1     | 1.78            | 1.37                |
| Zlatan Ibrahimović | 52   | 1.02  | 0.43  | 1.45    | 4.86      | 2.39    | 0.43  | 0.49     | 1.64           | 76.1     | 1.43            | 1.45                |
| Ángel Di María     | 67   | 0.28  | 0.44  | 0.73    | 2.39      | 1.06    | 0.27  | 0.44     | 2.91           | 73.2     | 1.33            | 0.53                |

| player             | apps | G+A /90 | striker avg /90 | diff  |
| ------------------ | ---- | ------- | --------------- | ----- |
| Alexis Sánchez     | 101  | 0.66    | 0.75            | -0.09 |
| Carlos Tevez       | 2    | 0.00    | 0.31            | -0.31 |
| Cristiano Ronaldo  | 75   | 1.09    | 0.53            | +0.56 |
| David Beckham      | 2    | 0.00    | 0.67            | -0.67 |
| David Villa        | 68   | 0.72    | 0.85            | -0.13 |
| Dennis Bergkamp    | 24   | 0.49    | 0.49            | -0.00 |
| Didier Drogba      | 1    | 2.00    | 1.35            | +0.65 |
| Francesco Totti    | 10   | 0.88    | 0.38            | +0.50 |
| Gareth Bale        | 40   | 1.15    | 0.54            | +0.61 |
| Karim Benzema      | 54   | 0.94    | 0.61            | +0.33 |
| Kun Agüero         | 41   | 0.99    | 0.51            | +0.48 |
| Lionel Messi       | 575  | 1.40    | 0.72            | +0.68 |
| Miroslav Klose     | 21   | 0.63    | 0.39            | +0.24 |
| Raúl               | 7    | 0.33    | 0.61            | -0.28 |
| Ronaldo            | 1    | 0.00    | 0.33            | -0.33 |
| Samuel Eto'o       | 77   | 1.18    | 0.54            | +0.64 |
| Thierry Henry      | 98   | 0.94    | 0.61            | +0.33 |
| Zlatan Ibrahimović | 52   | 1.45    | 0.56            | +0.89 |
| Ángel Di María     | 67   | 0.73    | 0.47            | +0.26 |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KS2FyaW0gQmVuemVtYTogZ29hbHMgYW5kIGFzc2lzdHMgYnkgc2Vhc29uCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE5IiB4Mj0iNzAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iODAiIHkxPSIzMTkiIHgyPSI4MCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI5MSIgeTE9IjMxOSIgeDI9IjkxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEwMSIgeTE9IjMxOSIgeDI9IjEwMSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMTEiIHkxPSIzMTkiIHgyPSIxMTEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTIyIiB5MT0iMzE5IiB4Mj0iMTIyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEzMiIgeTE9IjMxOSIgeDI9IjEzMiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNDMiIHkxPSIzMTkiIHgyPSIxNDMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTUzIiB5MT0iMzE5IiB4Mj0iMTUzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE2MyIgeTE9IjMxOSIgeDI9IjE2MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNzQiIHkxPSIzMTkiIHgyPSIxNzQiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTg0IiB5MT0iMzE5IiB4Mj0iMTg0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE5NSIgeTE9IjMxOSIgeDI9IjE5NSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMDUiIHkxPSIzMTkiIHgyPSIyMDUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjE1IiB5MT0iMzE5IiB4Mj0iMjE1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIyNiIgeTE9IjMxOSIgeDI9IjIyNiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMzYiIHkxPSIzMTkiIHgyPSIyMzYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjQ3IiB5MT0iMzE5IiB4Mj0iMjQ3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI1NyIgeTE9IjMxOSIgeDI9IjI1NyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNjciIHkxPSIzMTkiIHgyPSIyNjciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjc4IiB5MT0iMzE5IiB4Mj0iMjc4IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI4OCIgeTE9IjMxOSIgeDI9IjI4OCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyOTkiIHkxPSIzMTkiIHgyPSIyOTkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzA5IiB5MT0iMzE5IiB4Mj0iMzA5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMxOSIgeTE9IjMxOSIgeDI9IjMxOSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMzAiIHkxPSIzMTkiIHgyPSIzMzAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzQwIiB5MT0iMzE5IiB4Mj0iMzQwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM1MSIgeTE9IjMxOSIgeDI9IjM1MSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNjEiIHkxPSIzMTkiIHgyPSIzNjEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzcxIiB5MT0iMzE5IiB4Mj0iMzcxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM4MiIgeTE9IjMxOSIgeDI9IjM4MiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzOTIiIHkxPSIzMTkiIHgyPSIzOTIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDAzIiB5MT0iMzE5IiB4Mj0iNDAzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQxMyIgeTE9IjMxOSIgeDI9IjQxMyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MjMiIHkxPSIzMTkiIHgyPSI0MjMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDM0IiB5MT0iMzE5IiB4Mj0iNDM0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ0NCIgeTE9IjMxOSIgeDI9IjQ0NCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NTUiIHkxPSIzMTkiIHgyPSI0NTUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDY1IiB5MT0iMzE5IiB4Mj0iNDY1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ3NSIgeTE9IjMxOSIgeDI9IjQ3NSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0ODYiIHkxPSIzMTkiIHgyPSI0ODYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDk2IiB5MT0iMzE5IiB4Mj0iNDk2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwNyIgeTE9IjMxOSIgeDI9IjUwNyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MTciIHkxPSIzMTkiIHgyPSI1MTciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTI3IiB5MT0iMzE5IiB4Mj0iNTI3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzOCIgeTE9IjMxOSIgeDI9IjUzOCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NDgiIHkxPSIzMTkiIHgyPSI1NDgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTU5IiB5MT0iMzE5IiB4Mj0iNTU5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU2OSIgeTE9IjMxOSIgeDI9IjU2OSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NzkiIHkxPSIzMTkiIHgyPSI1NzkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTkwIiB5MT0iMzE5IiB4Mj0iNTkwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYwMCIgeTE9IjMxOSIgeDI9IjYwMCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MTEiIHkxPSIzMTkiIHgyPSI2MTEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjIxIiB5MT0iMzE5IiB4Mj0iNjIxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYzMSIgeTE9IjMxOSIgeDI9IjYzMSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NDIiIHkxPSIzMTkiIHgyPSI2NDIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUyIiB5MT0iMzE5IiB4Mj0iNjUyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY2MyIgeTE9IjMxOSIgeDI9IjY2MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NzMiIHkxPSIzMTkiIHgyPSI2NzMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjgzIiB5MT0iMzE5IiB4Mj0iNjgzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjMwOSIgeDI9IjY4OSIgeTI9IjMwOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyOTkiIHgyPSI2ODkiIHkyPSIyOTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjg5IiB4Mj0iNjg5IiB5Mj0iMjg5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjI3OSIgeDI9IjY4OSIgeTI9IjI3OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyNjkiIHgyPSI2ODkiIHkyPSIyNjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjU4IiB4Mj0iNjg5IiB5Mj0iMjU4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjI0OCIgeDI9IjY4OSIgeTI9IjI0OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyMzgiIHgyPSI2ODkiIHkyPSIyMzgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjI4IiB4Mj0iNjg5IiB5Mj0iMjI4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjIxOCIgeDI9IjY4OSIgeTI9IjIxOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyMDciIHgyPSI2ODkiIHkyPSIyMDciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTk3IiB4Mj0iNjg5IiB5Mj0iMTk3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjE4NyIgeDI9IjY4OSIgeTI9IjE4NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxNzciIHgyPSI2ODkiIHkyPSIxNzciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTY3IiB4Mj0iNjg5IiB5Mj0iMTY3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjE1NiIgeDI9IjY4OSIgeTI9IjE1NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxNDYiIHgyPSI2ODkiIHkyPSIxNDYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTM2IiB4Mj0iNjg5IiB5Mj0iMTM2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjEyNiIgeDI9IjY4OSIgeTI9IjEyNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxMTYiIHgyPSI2ODkiIHkyPSIxMTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTA1IiB4Mj0iNjg5IiB5Mj0iMTA1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9Ijk1IiB4Mj0iNjg5IiB5Mj0iOTUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iODUiIHgyPSI2ODkiIHkyPSI4NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSI3NSIgeDI9IjY4OSIgeTI9Ijc1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjY1IiB4Mj0iNjg5IiB5Mj0iNjUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iNTQiIHgyPSI2ODkiIHkyPSI1NCIvPgo8dGV4dCB4PSIzMCIgeT0iMTg3IiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiB0cmFuc2Zvcm09InJvdGF0ZSgyNzAsIDMwLCAxODcpIj4KZ29hbHMgLyBhc3Npc3RzCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjkxIiB5MT0iMzE5IiB4Mj0iOTEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTQzIiB5MT0iMzE5IiB4Mj0iMTQzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE5NSIgeTE9IjMxOSIgeDI9IjE5NSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNDciIHkxPSIzMTkiIHgyPSIyNDciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjk5IiB5MT0iMzE5IiB4Mj0iMjk5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM1MSIgeTE9IjMxOSIgeDI9IjM1MSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MDMiIHkxPSIzMTkiIHgyPSI0MDMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDU1IiB5MT0iMzE5IiB4Mj0iNDU1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwNyIgeTE9IjMxOSIgeDI9IjUwNyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NTkiIHkxPSIzMTkiIHgyPSI1NTkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjExIiB5MT0iMzE5IiB4Mj0iNjExIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY2MyIgeTE9IjMxOSIgeDI9IjY2MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjMxOSIgeDI9IjY4OSIgeTI9IjMxOSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyNjkiIHgyPSI2ODkiIHkyPSIyNjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjE4IiB4Mj0iNjg5IiB5Mj0iMjE4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjE2NyIgeDI9IjY4OSIgeTI9IjE2NyIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxMTYiIHgyPSI2ODkiIHkyPSIxMTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iNjUiIHgyPSI2ODkiIHkyPSI2NSIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsNTQgNjQsMzE5ICIvPgo8dGV4dCB4PSI1NSIgeT0iMzE5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU5LDMxOSA2NCwzMTkgIi8+Cjx0ZXh0IHg9IjU1IiB5PSIyNjkiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTksMjY5IDY0LDI2OSAiLz4KPHRleHQgeD0iNTUiIHk9IjIxOCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMTAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTksMjE4IDY0LDIxOCAiLz4KPHRleHQgeD0iNTUiIHk9IjE2NyIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMTUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTksMTY3IDY0LDE2NyAiLz4KPHRleHQgeD0iNTUiIHk9IjExNiIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTksMTE2IDY0LDExNiAiLz4KPHRleHQgeD0iNTUiIHk9IjY1IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1OSw2NSA2NCw2NSAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY1LDMyMCA2ODksMzIwICIvPgo8dGV4dCB4PSI5MSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAwOQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI5MSwzMjAgOTEsMzI1ICIvPgo8dGV4dCB4PSIxNDMiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTQzLDMyMCAxNDMsMzI1ICIvPgo8dGV4dCB4PSIxOTUiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTEKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTk1LDMyMCAxOTUsMzI1ICIvPgo8dGV4dCB4PSIyNDciIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTIKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMjQ3LDMyMCAyNDcsMzI1ICIvPgo8dGV4dCB4PSIyOTkiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTMKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMjk5LDMyMCAyOTksMzI1ICIvPgo8dGV4dCB4PSIzNTEiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTQKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMzUxLDMyMCAzNTEsMzI1ICIvPgo8dGV4dCB4PSI0MDMiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDAzLDMyMCA0MDMsMzI1ICIvPgo8dGV4dCB4PSI0NTUiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTYKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDU1LDMyMCA0NTUsMzI1ICIvPgo8dGV4dCB4PSI1MDciIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTcKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTA3LDMyMCA1MDcsMzI1ICIvPgo8dGV4dCB4PSI1NTkiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTgKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTU5LDMyMCA1NTksMzI1ICIvPgo8dGV4dCB4PSI2MTEiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMTkKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjExLDMyMCA2MTEsMzI1ICIvPgo8dGV4dCB4PSI2NjMiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjYzLDMyMCA2NjMsMzI1ICIvPgo8cmVjdCB4PSI4MCIgeT0iMzE5IiB3aWR0aD0iMjEiIGhlaWdodD0iMCIgb3BhY2l0eT0iMSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjRkYwMDAwIi8+CjxyZWN0IHg9IjEzMiIgeT0iMzE5IiB3aWR0aD0iMjEiIGhlaWdodD0iMCIgb3BhY2l0eT0iMSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjRkYwMDAwIi8+CjxyZWN0IHg9IjE4NCIgeT0iMzA5IiB3aWR0aD0iMjEiIGhlaWdodD0iMTAiIG9wYWNpdHk9IjEiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI0ZGMDAwMCIvPgo8cmVjdCB4PSIyMzYiIHk9IjMwOSIgd2lkdGg9IjIxIiBoZWlnaHQ9IjEwIiBvcGFjaXR5PSIxIiBmaWxsPSJub25lIiBzdHJva2U9IiNGRjAwMDAiLz4KPHJlY3QgeD0iMjg4IiB5PSIyOTkiIHdpZHRoPSIyMSIgaGVpZ2h0PSIyMCIgb3BhY2l0eT0iMSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjRkYwMDAwIi8+CjxyZWN0IHg9IjM0MCIgeT0iMzA5IiB3aWR0aD0iMjEiIGhlaWdodD0iMTAiIG9wYWNpdHk9IjEiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI0ZGMDAwMCIvPgo8cmVjdCB4PSIzOTIiIHk9Ijc1IiB3aWR0aD0iMjEiIGhlaWdodD0iMjQ0IiBvcGFjaXR5PSIxIiBmaWxsPSJub25lIiBzdHJva2U9IiNGRjAwMDAiLz4KPHJlY3QgeD0iNDQ0IiB5PSIzMTkiIHdpZHRoPSIyMSIgaGVpZ2h0PSIwIiBvcGFjaXR5PSIxIiBmaWxsPSJub25lIiBzdHJva2U9IiNGRjAwMDAiLz4KPHJlY3QgeD0iNDk2IiB5PSIzMDkiIHdpZHRoPSIyMSIgaGVpZ2h0PSIxMCIgb3BhY2l0eT0iMSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjRkYwMDAwIi8+CjxyZWN0IHg9IjU0OCIgeT0iMzE5IiB3aWR0aD0iMjEiIGhlaWdodD0iMCIgb3BhY2l0eT0iMSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjRkYwMDAwIi8+CjxyZWN0IHg9IjYwMCIgeT0iMzE5IiB3aWR0aD0iMjEiIGhlaWdodD0iMCIgb3BhY2l0eT0iMSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjRkYwMDAwIi8+CjxyZWN0IHg9IjY1MiIgeT0iMjY5IiB3aWR0aD0iMjEiIGhlaWdodD0iNTAiIG9wYWNpdHk9IjEiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI0ZGMDAwMCIvPgo8cmVjdCB4PSI5MyIgeT0iMzE5IiB3aWR0aD0iMjEiIGhlaWdodD0iMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPHJlY3QgeD0iMTQ1IiB5PSIzMTkiIHdpZHRoPSIyMSIgaGVpZ2h0PSIwIiBvcGFjaXR5PSIwLjciIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzAwMDBGRiIvPgo8cmVjdCB4PSIxOTciIHk9IjMxOSIgd2lkdGg9IjIxIiBoZWlnaHQ9IjAiIG9wYWNpdHk9IjAuNyIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMDAwMEZGIi8+CjxyZWN0IHg9IjI0OSIgeT0iMzA5IiB3aWR0aD0iMjEiIGhlaWdodD0iMTAiIG9wYWNpdHk9IjAuNyIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMDAwMEZGIi8+CjxyZWN0IHg9IjMwMSIgeT0iMzE5IiB3aWR0aD0iMjEiIGhlaWdodD0iMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPHJlY3QgeD0iMzUzIiB5PSIzMDkiIHdpZHRoPSIyMSIgaGVpZ2h0PSIxMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPHJlY3QgeD0iNDA1IiB5PSIyNjkiIHdpZHRoPSIyMSIgaGVpZ2h0PSI1MCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPHJlY3QgeD0iNDU3IiB5PSIzMTkiIHdpZHRoPSIyMSIgaGVpZ2h0PSIwIiBvcGFjaXR5PSIwLjciIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzAwMDBGRiIvPgo8cmVjdCB4PSI1MDkiIHk9IjMwOSIgd2lkdGg9IjIxIiBoZWlnaHQ9IjEwIiBvcGFjaXR5PSIwLjciIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzAwMDBGRiIvPgo8cmVjdCB4PSI1NjEiIHk9IjMxOSIgd2lkdGg9IjIxIiBoZWlnaHQ9IjAiIG9wYWNpdHk9IjAuNyIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMDAwMEZGIi8+CjxyZWN0IHg9IjYxMyIgeT0iMzE5IiB3aWR0aD0iMjEiIGhlaWdodD0iMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPHJlY3QgeD0iNjY1IiB5PSIzMDkiIHdpZHRoPSIyMSIgaGVpZ2h0PSIxMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPC9zdmc+)

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KS2FyaW0gQmVuemVtYTogc2hvdHMgYW5kIHNob3RzIG9uIHRhcmdldCBwZXIgOTAgYnkgc2Vhc29uCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijc1IiB5MT0iMzE5IiB4Mj0iNzUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iODUiIHkxPSIzMTkiIHgyPSI4NSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI5NSIgeTE9IjMxOSIgeDI9Ijk1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEwNiIgeTE9IjMxOSIgeDI9IjEwNiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMTYiIHkxPSIzMTkiIHgyPSIxMTYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTI2IiB5MT0iMzE5IiB4Mj0iMTI2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEzNyIgeTE9IjMxOSIgeDI9IjEzNyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNDciIHkxPSIzMTkiIHgyPSIxNDciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTU3IiB5MT0iMzE5IiB4Mj0iMTU3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE2OCIgeTE9IjMxOSIgeDI9IjE2OCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNzgiIHkxPSIzMTkiIHgyPSIxNzgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTg4IiB5MT0iMzE5IiB4Mj0iMTg4IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE5OCIgeTE9IjMxOSIgeDI9IjE5OCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMDkiIHkxPSIzMTkiIHgyPSIyMDkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjE5IiB5MT0iMzE5IiB4Mj0iMjE5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIyOSIgeTE9IjMxOSIgeDI9IjIyOSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNDAiIHkxPSIzMTkiIHgyPSIyNDAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjUwIiB5MT0iMzE5IiB4Mj0iMjUwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI2MCIgeTE9IjMxOSIgeDI9IjI2MCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNzEiIHkxPSIzMTkiIHgyPSIyNzEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjgxIiB5MT0iMzE5IiB4Mj0iMjgxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI5MSIgeTE9IjMxOSIgeDI9IjI5MSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMDIiIHkxPSIzMTkiIHgyPSIzMDIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzEyIiB5MT0iMzE5IiB4Mj0iMzEyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMyMiIgeTE9IjMxOSIgeDI9IjMyMiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMzMiIHkxPSIzMTkiIHgyPSIzMzMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzQzIiB5MT0iMzE5IiB4Mj0iMzQzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM1MyIgeTE9IjMxOSIgeDI9IjM1MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNjQiIHkxPSIzMTkiIHgyPSIzNjQiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzc0IiB5MT0iMzE5IiB4Mj0iMzc0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM4NCIgeTE9IjMxOSIgeDI9IjM4NCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzOTQiIHkxPSIzMTkiIHgyPSIzOTQiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDA1IiB5MT0iMzE5IiB4Mj0iNDA1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQxNSIgeTE9IjMxOSIgeDI9IjQxNSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MjUiIHkxPSIzMTkiIHgyPSI0MjUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDM2IiB5MT0iMzE5IiB4Mj0iNDM2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ0NiIgeTE9IjMxOSIgeDI9IjQ0NiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NTYiIHkxPSIzMTkiIHgyPSI0NTYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDY3IiB5MT0iMzE5IiB4Mj0iNDY3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ3NyIgeTE9IjMxOSIgeDI9IjQ3NyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0ODciIHkxPSIzMTkiIHgyPSI0ODciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDk4IiB5MT0iMzE5IiB4Mj0iNDk4IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwOCIgeTE9IjMxOSIgeDI9IjUwOCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MTgiIHkxPSIzMTkiIHgyPSI1MTgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTI5IiB5MT0iMzE5IiB4Mj0iNTI5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzOSIgeTE9IjMxOSIgeDI9IjUzOSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NDkiIHkxPSIzMTkiIHgyPSI1NDkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTYwIiB5MT0iMzE5IiB4Mj0iNTYwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU3MCIgeTE9IjMxOSIgeDI9IjU3MCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1ODAiIHkxPSIzMTkiIHgyPSI1ODAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTkwIiB5MT0iMzE5IiB4Mj0iNTkwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYwMSIgeTE9IjMxOSIgeDI9IjYwMSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MTEiIHkxPSIzMTkiIHgyPSI2MTEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjIxIiB5MT0iMzE5IiB4Mj0iNjIxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYzMiIgeTE9IjMxOSIgeDI9IjYzMiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NDIiIHkxPSIzMTkiIHgyPSI2NDIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUyIiB5MT0iMzE5IiB4Mj0iNjUyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY2MyIgeTE9IjMxOSIgeDI9IjY2MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NzMiIHkxPSIzMTkiIHgyPSI2NzMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjgzIiB5MT0iMzE5IiB4Mj0iNjgzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxNSIgeDI9IjY4OSIgeTI9IjMxNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTEiIHgyPSI2ODkiIHkyPSIzMTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzA2IiB4Mj0iNjg5IiB5Mj0iMzA2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwMiIgeDI9IjY4OSIgeTI9IjMwMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTgiIHgyPSI2ODkiIHkyPSIyOTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjkzIiB4Mj0iNjg5IiB5Mj0iMjkzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI4OSIgeDI9IjY4OSIgeTI9IjI4OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODQiIHgyPSI2ODkiIHkyPSIyODQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjgwIiB4Mj0iNjg5IiB5Mj0iMjgwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3NiIgeDI9IjY4OSIgeTI9IjI3NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzEiIHgyPSI2ODkiIHkyPSIyNzEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjY3IiB4Mj0iNjg5IiB5Mj0iMjY3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2MiIgeDI9IjY4OSIgeTI9IjI2MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNTgiIHgyPSI2ODkiIHkyPSIyNTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjU0IiB4Mj0iNjg5IiB5Mj0iMjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0OSIgeDI9IjY4OSIgeTI9IjI0OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNDUiIHgyPSI2ODkiIHkyPSIyNDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQwIiB4Mj0iNjg5IiB5Mj0iMjQwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzNiIgeDI9IjY4OSIgeTI9IjIzNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzIiIHgyPSI2ODkiIHkyPSIyMzIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjI3IiB4Mj0iNjg5IiB5Mj0iMjI3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIyMyIgeDI9IjY4OSIgeTI9IjIyMyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTkiIHgyPSI2ODkiIHkyPSIyMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjE0IiB4Mj0iNjg5IiB5Mj0iMjE0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxMCIgeDI9IjY4OSIgeTI9IjIxMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDUiIHgyPSI2ODkiIHkyPSIyMDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjAxIiB4Mj0iNjg5IiB5Mj0iMjAxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE5NyIgeDI9IjY4OSIgeTI9IjE5NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxOTIiIHgyPSI2ODkiIHkyPSIxOTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTg4IiB4Mj0iNjg5IiB5Mj0iMTg4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4MyIgeDI9IjY4OSIgeTI9IjE4MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzkiIHgyPSI2ODkiIHkyPSIxNzkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTc1IiB4Mj0iNjg5IiB5Mj0iMTc1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE3MCIgeDI9IjY4OSIgeTI9IjE3MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjYiIHgyPSI2ODkiIHkyPSIxNjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTYxIiB4Mj0iNjg5IiB5Mj0iMTYxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1NyIgeDI9IjY4OSIgeTI9IjE1NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTMiIHgyPSI2ODkiIHkyPSIxNTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQ4IiB4Mj0iNjg5IiB5Mj0iMTQ4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0NCIgeDI9IjY4OSIgeTI9IjE0NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzkiIHgyPSI2ODkiIHkyPSIxMzkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTM1IiB4Mj0iNjg5IiB5Mj0iMTM1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzMSIgeDI9IjY4OSIgeTI9IjEzMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMjYiIHgyPSI2ODkiIHkyPSIxMjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTIyIiB4Mj0iNjg5IiB5Mj0iMTIyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjExOCIgeDI9IjY4OSIgeTI9IjExOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMTMiIHgyPSI2ODkiIHkyPSIxMTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTA5IiB4Mj0iNjg5IiB5Mj0iMTA5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEwNCIgeDI9IjY4OSIgeTI9IjEwNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDAiIHgyPSI2ODkiIHkyPSIxMDAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTYiIHgyPSI2ODkiIHkyPSI5NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI5MSIgeDI9IjY4OSIgeTI9IjkxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijg3IiB4Mj0iNjg5IiB5Mj0iODciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODIiIHgyPSI2ODkiIHkyPSI4MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI3OCIgeDI9IjY4OSIgeTI9Ijc4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijc0IiB4Mj0iNjg5IiB5Mj0iNzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjkiIHgyPSI2ODkiIHkyPSI2OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2NSIgeDI9IjY4OSIgeTI9IjY1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjYwIiB4Mj0iNjg5IiB5Mj0iNjAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNTYiIHgyPSI2ODkiIHkyPSI1NiIvPgo8dGV4dCB4PSIzMCIgeT0iMTg3IiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiB0cmFuc2Zvcm09InJvdGF0ZSgyNzAsIDMwLCAxODcpIj4KcGVyIDkwCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijk1IiB5MT0iMzE5IiB4Mj0iOTUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTQ3IiB5MT0iMzE5IiB4Mj0iMTQ3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE5OCIgeTE9IjMxOSIgeDI9IjE5OCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNTAiIHkxPSIzMTkiIHgyPSIyNTAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzAyIiB5MT0iMzE5IiB4Mj0iMzAyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM1MyIgeTE9IjMxOSIgeDI9IjM1MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MDUiIHkxPSIzMTkiIHgyPSI0MDUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDU2IiB5MT0iMzE5IiB4Mj0iNDU2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwOCIgeTE9IjMxOSIgeDI9IjUwOCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NjAiIHkxPSIzMTkiIHgyPSI1NjAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjExIiB5MT0iMzE5IiB4Mj0iNjExIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY2MyIgeTE9IjMxOSIgeDI9IjY2MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxOSIgeDI9IjY4OSIgeTI9IjMxOSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzYiIHgyPSI2ODkiIHkyPSIyNzYiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjMyIiB4Mj0iNjg5IiB5Mj0iMjMyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4OCIgeDI9IjY4OSIgeTI9IjE4OCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDQiIHgyPSI2ODkiIHkyPSIxNDQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTAwIiB4Mj0iNjg5IiB5Mj0iMTAwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjU2IiB4Mj0iNjg5IiB5Mj0iNTYiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY5LDU0IDY5LDMxOSAiLz4KPHRleHQgeD0iNjAiIHk9IjMxOSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDMxOSA2OSwzMTkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyNzYiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwyNzYgNjksMjc2ICIvPgo8dGV4dCB4PSI2MCIgeT0iMjMyIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjMyIDY5LDIzMiAiLz4KPHRleHQgeD0iNjAiIHk9IjE4OCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMy4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDE4OCA2OSwxODggIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxNDQiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjQuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxNDQgNjksMTQ0ICIvPgo8dGV4dCB4PSI2MCIgeT0iMTAwIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgo1LjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMTAwIDY5LDEwMCAiLz4KPHRleHQgeD0iNjAiIHk9IjU2IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgo2LjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsNTYgNjksNTYgIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI3MCwzMjAgNjg5LDMyMCAiLz4KPHRleHQgeD0iOTUiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMDkKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iOTUsMzIwIDk1LDMyNSAiLz4KPHRleHQgeD0iMTQ3IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDEwCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjE0NywzMjAgMTQ3LDMyNSAiLz4KPHRleHQgeD0iMTk4IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDExCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjE5OCwzMjAgMTk4LDMyNSAiLz4KPHRleHQgeD0iMjUwIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDEyCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjI1MCwzMjAgMjUwLDMyNSAiLz4KPHRleHQgeD0iMzAyIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDEzCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjMwMiwzMjAgMzAyLDMyNSAiLz4KPHRleHQgeD0iMzUzIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDE0CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM1MywzMjAgMzUzLDMyNSAiLz4KPHRleHQgeD0iNDA1IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDE1CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjQwNSwzMjAgNDA1LDMyNSAiLz4KPHRleHQgeD0iNDU2IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDE2CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjQ1NiwzMjAgNDU2LDMyNSAiLz4KPHRleHQgeD0iNTA4IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDE3CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjUwOCwzMjAgNTA4LDMyNSAiLz4KPHRleHQgeD0iNTYwIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDE4CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU2MCwzMjAgNTYwLDMyNSAiLz4KPHRleHQgeD0iNjExIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDE5CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjYxMSwzMjAgNjExLDMyNSAiLz4KPHRleHQgeD0iNjYzIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDIwCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY2MywzMjAgNjYzLDMyNSAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDBGRiIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9Ijk1LDE3MSAxNDcsMjkyIDE5OCwxNjggMjUwLDIxOCAzMDIsOTggMzUzLDEyOCA0MDUsMTM0IDQ1NiwyNTIgNTA4LDE5NyA1NjAsMjMyIDYxMSwyMTAgNjYzLDE4NyAiLz4KPGNpcmNsZSBjeD0iOTUiIGN5PSIxNzEiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjE0NyIgY3k9IjI5MiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTk4IiBjeT0iMTY4IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyNTAiIGN5PSIyMTgiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjMwMiIgY3k9Ijk4IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIzNTMiIGN5PSIxMjgiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjQwNSIgY3k9IjEzNCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDU2IiBjeT0iMjUyIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI1MDgiIGN5PSIxOTciIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjIzMiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNjExIiBjeT0iMjEwIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI2NjMiIGN5PSIxODciIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiNGRjAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI5NSwzMTkgMTQ3LDI5MiAxOTgsMjMzIDI1MCwyNTIgMzAyLDIwOSAzNTMsMjAwIDQwNSwyMjEgNDU2LDI4NiA1MDgsMjY3IDU2MCwyNzYgNjExLDI3NiA2NjMsMjY1ICIvPgo8Y2lyY2xlIGN4PSI5NSIgY3k9IjMxOSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTQ3IiBjeT0iMjkyIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIxOTgiIGN5PSIyMzMiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjI1MCIgY3k9IjI1MiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMzAyIiBjeT0iMjA5IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIzNTMiIGN5PSIyMDAiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjQwNSIgY3k9IjIyMSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDU2IiBjeT0iMjg2IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI1MDgiIGN5PSIyNjciIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjI3NiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNjExIiBjeT0iMjc2IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI2NjMiIGN5PSIyNjUiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+Cjwvc3ZnPg==)

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTIuOTAzMjI1ODA2NDUxNjE0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KR29hbHMgKyBhc3Npc3RzIHBlciA5MDogcGxheWVyIHZzIHNhbWUgbGVhZ3VlLXNlYXNvbiBzdHJpa2VyIGF2ZXJhZ2UKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzMiIHkxPSIzMTkiIHgyPSI3MyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3OSIgeTE9IjMxOSIgeDI9Ijc5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijg2IiB5MT0iMzE5IiB4Mj0iODYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iOTIiIHkxPSIzMTkiIHgyPSI5MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI5OSIgeTE9IjMxOSIgeDI9Ijk5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEwNSIgeTE9IjMxOSIgeDI9IjEwNSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMTIiIHkxPSIzMTkiIHgyPSIxMTIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTE4IiB5MT0iMzE5IiB4Mj0iMTE4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEyNSIgeTE9IjMxOSIgeDI9IjEyNSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMzEiIHkxPSIzMTkiIHgyPSIxMzEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTM4IiB5MT0iMzE5IiB4Mj0iMTM4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE0NCIgeTE9IjMxOSIgeDI9IjE0NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNTEiIHkxPSIzMTkiIHgyPSIxNTEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTU3IiB5MT0iMzE5IiB4Mj0iMTU3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE2NCIgeTE9IjMxOSIgeDI9IjE2NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNzAiIHkxPSIzMTkiIHgyPSIxNzAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTc3IiB5MT0iMzE5IiB4Mj0iMTc3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE4NCIgeTE9IjMxOSIgeDI9IjE4NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxOTAiIHkxPSIzMTkiIHgyPSIxOTAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTk3IiB5MT0iMzE5IiB4Mj0iMTk3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIwMyIgeTE9IjMxOSIgeDI9IjIwMyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMTAiIHkxPSIzMTkiIHgyPSIyMTAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjE2IiB5MT0iMzE5IiB4Mj0iMjE2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIyMyIgeTE9IjMxOSIgeDI9IjIyMyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMjkiIHkxPSIzMTkiIHgyPSIyMjkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjM2IiB5MT0iMzE5IiB4Mj0iMjM2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI0MiIgeTE9IjMxOSIgeDI9IjI0MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNDkiIHkxPSIzMTkiIHgyPSIyNDkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjU1IiB5MT0iMzE5IiB4Mj0iMjU1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI2MiIgeTE9IjMxOSIgeDI9IjI2MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNjgiIHkxPSIzMTkiIHgyPSIyNjgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjc1IiB5MT0iMzE5IiB4Mj0iMjc1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI4MSIgeTE9IjMxOSIgeDI9IjI4MSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyODgiIHkxPSIzMTkiIHgyPSIyODgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjk0IiB5MT0iMzE5IiB4Mj0iMjk0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMwMSIgeTE9IjMxOSIgeDI9IjMwMSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMDciIHkxPSIzMTkiIHgyPSIzMDciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzE0IiB5MT0iMzE5IiB4Mj0iMzE0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMyMCIgeTE9IjMxOSIgeDI9IjMyMCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMjciIHkxPSIzMTkiIHgyPSIzMjciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzMzIiB5MT0iMzE5IiB4Mj0iMzMzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM0MCIgeTE9IjMxOSIgeDI9IjM0MCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNDYiIHkxPSIzMTkiIHgyPSIzNDYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzUzIiB5MT0iMzE5IiB4Mj0iMzUzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM1OSIgeTE9IjMxOSIgeDI9IjM1OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNjYiIHkxPSIzMTkiIHgyPSIzNjYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzcyIiB5MT0iMzE5IiB4Mj0iMzcyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM3OSIgeTE9IjMxOSIgeDI9IjM3OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzODYiIHkxPSIzMTkiIHgyPSIzODYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzkyIiB5MT0iMzE5IiB4Mj0iMzkyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM5OSIgeTE9IjMxOSIgeDI9IjM5OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MDUiIHkxPSIzMTkiIHgyPSI0MDUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDEyIiB5MT0iMzE5IiB4Mj0iNDEyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQxOCIgeTE9IjMxOSIgeDI9IjQxOCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MjUiIHkxPSIzMTkiIHgyPSI0MjUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDMxIiB5MT0iMzE5IiB4Mj0iNDMxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQzOCIgeTE9IjMxOSIgeDI9IjQzOCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NDQiIHkxPSIzMTkiIHgyPSI0NDQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDUxIiB5MT0iMzE5IiB4Mj0iNDUxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ1NyIgeTE9IjMxOSIgeDI9IjQ1NyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NjQiIHkxPSIzMTkiIHgyPSI0NjQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDcwIiB5MT0iMzE5IiB4Mj0iNDcwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ3NyIgeTE9IjMxOSIgeDI9IjQ3NyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0ODMiIHkxPSIzMTkiIHgyPSI0ODMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDkwIiB5MT0iMzE5IiB4Mj0iNDkwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ5NiIgeTE9IjMxOSIgeDI9IjQ5NiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MDMiIHkxPSIzMTkiIHgyPSI1MDMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTA5IiB5MT0iMzE5IiB4Mj0iNTA5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUxNiIgeTE9IjMxOSIgeDI9IjUxNiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MjIiIHkxPSIzMTkiIHgyPSI1MjIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTI5IiB5MT0iMzE5IiB4Mj0iNTI5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzNSIgeTE9IjMxOSIgeDI9IjUzNSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NDIiIHkxPSIzMTkiIHgyPSI1NDIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTQ4IiB5MT0iMzE5IiB4Mj0iNTQ4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1NSIgeTE9IjMxOSIgeDI9IjU1NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NjEiIHkxPSIzMTkiIHgyPSI1NjEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTY4IiB5MT0iMzE5IiB4Mj0iNTY4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU3NCIgeTE9IjMxOSIgeDI9IjU3NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1ODEiIHkxPSIzMTkiIHgyPSI1ODEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTg4IiB5MT0iMzE5IiB4Mj0iNTg4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU5NCIgeTE9IjMxOSIgeDI9IjU5NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MDEiIHkxPSIzMTkiIHgyPSI2MDEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjA3IiB5MT0iMzE5IiB4Mj0iNjA3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYxNCIgeTE9IjMxOSIgeDI9IjYxNCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MjAiIHkxPSIzMTkiIHgyPSI2MjAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjI3IiB5MT0iMzE5IiB4Mj0iNjI3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYzMyIgeTE9IjMxOSIgeDI9IjYzMyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NDAiIHkxPSIzMTkiIHgyPSI2NDAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjQ2IiB5MT0iMzE5IiB4Mj0iNjQ2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1MyIgeTE9IjMxOSIgeDI9IjY1MyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NTkiIHkxPSIzMTkiIHgyPSI2NTkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjY2IiB5MT0iMzE5IiB4Mj0iNjY2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY3MiIgeTE9IjMxOSIgeDI9IjY3MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NzkiIHkxPSIzMTkiIHgyPSI2NzkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjg1IiB5MT0iMzE5IiB4Mj0iNjg1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxNCIgeDI9IjY4OSIgeTI9IjMxNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMDgiIHgyPSI2ODkiIHkyPSIzMDgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzAyIiB4Mj0iNjg5IiB5Mj0iMzAyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI5NiIgeDI9IjY4OSIgeTI9IjI5NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTAiIHgyPSI2ODkiIHkyPSIyOTAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjg1IiB4Mj0iNjg5IiB5Mj0iMjg1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3OSIgeDI9IjY4OSIgeTI9IjI3OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzMiIHgyPSI2ODkiIHkyPSIyNzMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjY3IiB4Mj0iNjg5IiB5Mj0iMjY3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2MSIgeDI9IjY4OSIgeTI9IjI2MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNTYiIHgyPSI2ODkiIHkyPSIyNTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjUwIiB4Mj0iNjg5IiB5Mj0iMjUwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0NCIgeDI9IjY4OSIgeTI9IjI0NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzgiIHgyPSI2ODkiIHkyPSIyMzgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjMyIiB4Mj0iNjg5IiB5Mj0iMjMyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIyNyIgeDI9IjY4OSIgeTI9IjIyNyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjEiIHgyPSI2ODkiIHkyPSIyMjEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjE1IiB4Mj0iNjg5IiB5Mj0iMjE1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwOSIgeDI9IjY4OSIgeTI9IjIwOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDMiIHgyPSI2ODkiIHkyPSIyMDMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTk4IiB4Mj0iNjg5IiB5Mj0iMTk4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE5MiIgeDI9IjY4OSIgeTI9IjE5MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxODYiIHgyPSI2ODkiIHkyPSIxODYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTgwIiB4Mj0iNjg5IiB5Mj0iMTgwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE3NCIgeDI9IjY4OSIgeTI9IjE3NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjkiIHgyPSI2ODkiIHkyPSIxNjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTYzIiB4Mj0iNjg5IiB5Mj0iMTYzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1NyIgeDI9IjY4OSIgeTI9IjE1NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTEiIHgyPSI2ODkiIHkyPSIxNTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQ1IiB4Mj0iNjg5IiB5Mj0iMTQ1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0MCIgeDI9IjY4OSIgeTI9IjE0MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzQiIHgyPSI2ODkiIHkyPSIxMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTI4IiB4Mj0iNjg5IiB5Mj0iMTI4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyMiIgeDI9IjY4OSIgeTI9IjEyMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMTYiIHgyPSI2ODkiIHkyPSIxMTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTExIiB4Mj0iNjg5IiB5Mj0iMTExIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEwNSIgeDI9IjY4OSIgeTI9IjEwNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI5OSIgeDI9IjY4OSIgeTI9Ijk5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjkzIiB4Mj0iNjg5IiB5Mj0iOTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODciIHgyPSI2ODkiIHkyPSI4NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4MiIgeDI9IjY4OSIgeTI9IjgyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijc2IiB4Mj0iNjg5IiB5Mj0iNzYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzAiIHgyPSI2ODkiIHkyPSI3MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2NCIgeDI9IjY4OSIgeTI9IjY0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjU4IiB4Mj0iNjg5IiB5Mj0iNTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNTIiIHgyPSI2ODkiIHkyPSI1MiIvPgo8dGV4dCB4PSIzMCIgeT0iMTg2IiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiB0cmFuc2Zvcm09InJvdGF0ZSgyNzAsIDMwLCAxODYpIj4KRytBIHBlciA5MAo8L3RleHQ+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI4NiIgeTE9IjMxOSIgeDI9Ijg2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjExOCIgeTE9IjMxOSIgeDI9IjExOCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNTEiIHkxPSIzMTkiIHgyPSIxNTEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTg0IiB5MT0iMzE5IiB4Mj0iMTg0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIxNiIgeTE9IjMxOSIgeDI9IjIxNiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNDkiIHkxPSIzMTkiIHgyPSIyNDkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjgxIiB5MT0iMzE5IiB4Mj0iMjgxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMxNCIgeTE9IjMxOSIgeDI9IjMxNCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNDYiIHkxPSIzMTkiIHgyPSIzNDYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzc5IiB5MT0iMzE5IiB4Mj0iMzc5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQxMiIgeTE9IjMxOSIgeDI9IjQxMiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NDQiIHkxPSIzMTkiIHgyPSI0NDQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDc3IiB5MT0iMzE5IiB4Mj0iNDc3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwOSIgeTE9IjMxOSIgeDI9IjUwOSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NDIiIHkxPSIzMTkiIHgyPSI1NDIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTc0IiB5MT0iMzE5IiB4Mj0iNTc0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYwNyIgeTE9IjMxOSIgeDI9IjYwNyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NDAiIHkxPSIzMTkiIHgyPSI2NDAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjcyIiB5MT0iMzE5IiB4Mj0iNjcyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2MSIgeDI9IjY4OSIgeTI9IjI2MSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDMiIHgyPSI2ODkiIHkyPSIyMDMiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQ1IiB4Mj0iNjg5IiB5Mj0iMTQ1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijg3IiB4Mj0iNjg5IiB5Mj0iODciLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY5LDUyIDY5LDMxOSAiLz4KPHRleHQgeD0iNjAiIHk9IjMxOSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDMxOSA2OSwzMTkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyNjEiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwyNjEgNjksMjYxICIvPgo8dGV4dCB4PSI2MCIgeT0iMjAzIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoxLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjAzIDY5LDIwMyAiLz4KPHRleHQgeD0iNjAiIHk9IjE0NSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMS41CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDE0NSA2OSwxNDUgIi8+Cjx0ZXh0IHg9IjYwIiB5PSI4NyIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMi4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDg3IDY5LDg3ICIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNzAsMzIwIDY4OSwzMjAgIi8+Cjx0ZXh0IHg9Ijg2IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpBbGV4aXMgU8OhbmNoZXoKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iODYsMzIwIDg2LDMyNSAiLz4KPHRleHQgeD0iMTE4IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpDYXJsb3MgVGV2ZXoKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTE4LDMyMCAxMTgsMzI1ICIvPgo8dGV4dCB4PSIxNTEiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkNyaXN0aWFubyBSb25hbGRvCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjE1MSwzMjAgMTUxLDMyNSAiLz4KPHRleHQgeD0iMTg0IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpEYXZpZCBCZWNraGFtCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjE4NCwzMjAgMTg0LDMyNSAiLz4KPHRleHQgeD0iMjE2IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpEYXZpZCBWaWxsYQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIyMTYsMzIwIDIxNiwzMjUgIi8+Cjx0ZXh0IHg9IjI0OSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KRGVubmlzIEJlcmdrYW1wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjI0OSwzMjAgMjQ5LDMyNSAiLz4KPHRleHQgeD0iMjgxIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpEaWRpZXIgRHJvZ2JhCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjI4MSwzMjAgMjgxLDMyNSAiLz4KPHRleHQgeD0iMzE0IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpGcmFuY2VzY28gVG90dGkKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMzE0LDMyMCAzMTQsMzI1ICIvPgo8dGV4dCB4PSIzNDYiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkdhcmV0aCBCYWxlCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM0NiwzMjAgMzQ2LDMyNSAiLz4KPHRleHQgeD0iMzc5IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpLYXJpbSBCZW56ZW1hCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM3OSwzMjAgMzc5LDMyNSAiLz4KPHRleHQgeD0iNDEyIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpLdW4gQWfDvGVybwo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0MTIsMzIwIDQxMiwzMjUgIi8+Cjx0ZXh0IHg9IjQ0NCIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KTGlvbmVsIE1lc3NpCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjQ0NCwzMjAgNDQ0LDMyNSAiLz4KPHRleHQgeD0iNDc3IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpNaXJvc2xhdiBLbG9zZQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0NzcsMzIwIDQ3NywzMjUgIi8+Cjx0ZXh0IHg9IjUwOSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KUmHDumwKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTA5LDMyMCA1MDksMzI1ICIvPgo8dGV4dCB4PSI1NDIiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+ClJvbmFsZG8KPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTQyLDMyMCA1NDIsMzI1ICIvPgo8dGV4dCB4PSI1NzQiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+ClNhbXVlbCBFdG8mYXBvcztvCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU3NCwzMjAgNTc0LDMyNSAiLz4KPHRleHQgeD0iNjA3IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpUaGllcnJ5IEhlbnJ5CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjYwNywzMjAgNjA3LDMyNSAiLz4KPHRleHQgeD0iNjQwIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpabGF0YW4gSWJyYWhpbW92acSHCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0MCwzMjAgNjQwLDMyNSAiLz4KPHRleHQgeD0iNjcyIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgrDgW5nZWwgRGkgTWFyw61hCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY3MiwzMjAgNjcyLDMyNSAiLz4KPHJlY3QgeD0iNzYiIHk9IjI0MyIgd2lkdGg9IjkiIGhlaWdodD0iNzYiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI4NiIgeT0iMjMzIiB3aWR0aD0iMTAiIGhlaWdodD0iODYiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIxMDkiIHk9IjMxOSIgd2lkdGg9IjkiIGhlaWdodD0iMCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjExOSIgeT0iMjg0IiB3aWR0aD0iOSIgaGVpZ2h0PSIzNSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjE0MSIgeT0iMTkzIiB3aWR0aD0iOSIgaGVpZ2h0PSIxMjYiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIxNTIiIHk9IjI1OCIgd2lkdGg9IjkiIGhlaWdodD0iNjEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIxNzQiIHk9IjMxOSIgd2lkdGg9IjkiIGhlaWdodD0iMCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjE4NCIgeT0iMjQxIiB3aWR0aD0iOSIgaGVpZ2h0PSI3OCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjIwNiIgeT0iMjM2IiB3aWR0aD0iOSIgaGVpZ2h0PSI4MyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjIxNyIgeT0iMjIxIiB3aWR0aD0iOSIgaGVpZ2h0PSI5OCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjIzOSIgeT0iMjYzIiB3aWR0aD0iOSIgaGVpZ2h0PSI1NiIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjI0OSIgeT0iMjYyIiB3aWR0aD0iOSIgaGVpZ2h0PSI1NyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjI3MSIgeT0iODciIHdpZHRoPSIxMCIgaGVpZ2h0PSIyMzIiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIyODIiIHk9IjE2MiIgd2lkdGg9IjkiIGhlaWdodD0iMTU3IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMzA0IiB5PSIyMTciIHdpZHRoPSI5IiBoZWlnaHQ9IjEwMiIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjMxNCIgeT0iMjc2IiB3aWR0aD0iMTAiIGhlaWdodD0iNDMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIzMzciIHk9IjE4NiIgd2lkdGg9IjkiIGhlaWdodD0iMTMzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMzQ3IiB5PSIyNTYiIHdpZHRoPSI5IiBoZWlnaHQ9IjYzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMzY5IiB5PSIyMTAiIHdpZHRoPSI5IiBoZWlnaHQ9IjEwOSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjM4MCIgeT0iMjQ4IiB3aWR0aD0iOSIgaGVpZ2h0PSI3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjQwMiIgeT0iMjA1IiB3aWR0aD0iOSIgaGVpZ2h0PSIxMTQiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI0MTIiIHk9IjI2MCIgd2lkdGg9IjkiIGhlaWdodD0iNTkiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI0MzQiIHk9IjE1NyIgd2lkdGg9IjEwIiBoZWlnaHQ9IjE2MiIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjQ0NSIgeT0iMjM2IiB3aWR0aD0iOSIgaGVpZ2h0PSI4MyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjQ2NyIgeT0iMjQ2IiB3aWR0aD0iOSIgaGVpZ2h0PSI3MyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjQ3NyIgeT0iMjc1IiB3aWR0aD0iMTAiIGhlaWdodD0iNDQiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI1MDAiIHk9IjI4MSIgd2lkdGg9IjkiIGhlaWdodD0iMzgiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI1MTAiIHk9IjI0OCIgd2lkdGg9IjkiIGhlaWdodD0iNzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI1MzIiIHk9IjMxOSIgd2lkdGg9IjkiIGhlaWdodD0iMCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjU0MyIgeT0iMjgxIiB3aWR0aD0iOSIgaGVpZ2h0PSIzOCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjU2NSIgeT0iMTgzIiB3aWR0aD0iOSIgaGVpZ2h0PSIxMzYiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI1NzUiIHk9IjI1NyIgd2lkdGg9IjkiIGhlaWdodD0iNjIiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI1OTciIHk9IjIxMCIgd2lkdGg9IjkiIGhlaWdodD0iMTA5IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNjA4IiB5PSIyNDgiIHdpZHRoPSI5IiBoZWlnaHQ9IjcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNjMwIiB5PSIxNTEiIHdpZHRoPSI5IiBoZWlnaHQ9IjE2OCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjY0MCIgeT0iMjU0IiB3aWR0aD0iOSIgaGVpZ2h0PSI2NSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjY2MiIgeT0iMjM1IiB3aWR0aD0iMTAiIGhlaWdodD0iODQiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI2NzMiIHk9IjI2NSIgd2lkdGg9IjkiIGhlaWdodD0iNTQiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8L3N2Zz4=)

## Discussion

The results are read against the hypotheses stated in the Introduction.

### 1. Sustained quality vs the same league-season average

The benchmark table compares each player's per-90 output with the
minutes-weighted average of the striker pool in the exact leagues and seasons he
played. A positive diff means the player performed above the typical attacker of
his own competitions — the fairest test available when careers span different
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
be read as career figures. International football, where many of these attackers
earned most of their fame, is largely absent from the extract. All figures are
archive records computed from the matches present in the database, not official
career marks.

## Conclusion

This study asked how Karim Benzema's per-90 output compared with the other
retired attackers and with the average striker of the same league and season —
and whether the numbers matched his reputation. The per-90 rates, head-to-head
table, benchmark ranking and season charts in the Results section answer that
question directly, within the limits of the coverage the database provides.

The analysis is fully reproducible: every table and figure is generated from the
extracted CSVs by the Rust cells in this notebook, and the same pipeline can be
applied unchanged to any other player in the "A Look Back (Player Edition)"
series.
