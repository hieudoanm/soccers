---
title: 'A Look Back (Player): Dimitar Berbatov'
description:
  "How good were the era's most celebrated retired attackers, and what separated
  a goalscorer from a creator, a stopper from a distributor?"
author: hieudoan
date: '2026-11-28T21:24'
tags: [football, analysis, player, attacker, mars, sqlite]
---

# A Look Back (Player): Dimitar Berbatov

## Abstract

How good were the era's most celebrated retired attackers, and what separated a
goalscorer from a creator, a stopper from a distributor? This study answers it
for **Dimitar Berbatov** — striker, Berba — using per-match player statistics
drawn from the Soccers football database. Every rate is expressed per 90 minutes
so that longevity and cameos are not confused with quality, and each player is
benchmarked against the average attacker in the same league and season he
played. All computation runs in Rust inside a `.mars` notebook (polars +
plotters — charts as inline SVG), and every table and figure is generated from
the extracted CSVs.

## Keywords

**Keywords:** football, analysis, player, attacker, dimitar-berbatov, mars,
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
  - [Dimitar Berbatov: season-by-season](#dimitar-berbatov-season-by-season)
  - [Dimitar Berbatov: competitions](#dimitar-berbatov-competitions)
  - [Dimitar Berbatov: clubs](#dimitar-berbatov-clubs)
  - [Dimitar Berbatov: goals and assists by season](#dimitar-berbatov-goals-and-assists-by-season)
  - [Head-to-head: the retired attackers](#head-to-head-the-retired-attackers)
  - [Attacking output vs the striker average](#attacking-output-vs-the-striker-average)
  - [Benchmark comparison](#benchmark-comparison)
- [Discussion](#discussion)
- [Conclusion](#conclusion)

## Introduction

This edition of the "A Look Back (Player Edition)" series profiles 23 retired
attackers — Miroslav Klose, Dennis Bergkamp, Francesco Totti, Thierry Henry,
David Villa, Raúl, Zlatan Ibrahimović, Alexis Sánchez, Gareth Bale, Samuel
Eto'o, Didier Drogba, Ricardo Quaresma, David Beckham, Karim Benzema, Cristiano
Ronaldo, Ángel Di María, Carlos Tevez, Kun Agüero, Lionel Messi, Ronaldo, Daniel
Sturridge, Arjen Robben, Dimitar Berbatov — whose careers defined European
football across three decades.

This edition turns to **Dimitar Berbatov** (striker, Berba) — Levski Sofia,
Tottenham, Monaco, Manchester United, PAOK and Bulgaria's elegant striker, a
graceful technician whose movement, link-up play and left-footed finishing made
him a cult hero before retiring in 2019. He is profiled alongside Miroslav
Klose, Dennis Bergkamp, Francesco Totti, Thierry Henry, David Villa, Raúl,
Zlatan Ibrahimović, Alexis Sánchez, Gareth Bale, Samuel Eto'o, Didier Drogba,
Ricardo Quaresma, David Beckham, Karim Benzema, Cristiano Ronaldo, Ángel Di
María, Carlos Tevez, Kun Agüero, Lionel Messi, Ronaldo, Daniel Sturridge and
Arjen Robben.

Where a striker's record is measured in goals and a midfielder's in chances
created, every career is measured in what the numbers can and cannot prove. This
notebook focuses on the statistics that define the position and benchmarks each
player against the average attacker from the same league and season — the
fairest comparison available when the careers span different leagues and eras.

The guiding question:

> **Across the matches the database covers, how did Dimitar Berbatov's per-90
> output compare with the other retired attackers and with the typical attacker
> of his league and season — and did the numbers match the way he is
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
sample it describes. For Dimitar Berbatov in particular the recorded sample may
be only a handful of matches; treat thin samples as illustrations of the
recorded games, not career measures.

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
let wanted = ["Miroslav Klose", "Dennis Bergkamp", "Francesco Totti", "Thierry Henry", "David Villa Sánchez", "Raúl González Blanco", "Zlatan Ibrahimović", "Alexis Alejandro Sánchez Sánchez", "Gareth Frank Bale", "Samuel Eto''o Fils", "Didier Yves Drogba Tébily", "Ricardo Andrade Quaresma Bernardo", "David Beckham", "Karim Benzema", "Cristiano Ronaldo dos Santos Aveiro", "Ángel Fabián Di María Hernández", "Carlos Alberto Tevez", "Sergio Leonel Agüero del Castillo", "Lionel Andrés Messi Cuccittini", "Ronaldo Luíz Nazário de Lima", "Daniel Andre Sturridge", "Arjen Robben", "Dimitar Ivanov Berbatov"];
let short = ["Miroslav Klose", "Dennis Bergkamp", "Francesco Totti", "Thierry Henry", "David Villa", "Raúl", "Zlatan Ibrahimović", "Alexis Sánchez", "Gareth Bale", "Samuel Eto'o", "Didier Drogba", "Ricardo Quaresma", "David Beckham", "Karim Benzema", "Cristiano Ronaldo", "Ángel Di María", "Carlos Tevez", "Kun Agüero", "Lionel Messi", "Ronaldo", "Daniel Sturridge", "Arjen Robben", "Dimitar Berbatov"];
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
Ricardo Andrade Quaresma Bernardo -> player_id 19920
David Beckham -> player_id 13552
Karim Benzema -> player_id 11851
Cristiano Ronaldo dos Santos Aveiro -> player_id 11860
Ángel Fabián Di María Hernández -> player_id 12760
Carlos Alberto Tevez -> player_id 16499
Sergio Leonel Agüero del Castillo -> player_id 12622
Lionel Andrés Messi Cuccittini -> player_id 11814
Ronaldo Luíz Nazário de Lima -> player_id 13556
Daniel Andre Sturridge -> player_id 16469
Arjen Robben -> player_id 13860
Dimitar Ivanov Berbatov -> player_id 16601
player-match rows for the three players: 1460
appearance rows: 1338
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
Ricardo Andrade Quaresma Bernardo -> player_id 19920
David Beckham -> player_id 13552
Karim Benzema -> player_id 11851
Cristiano Ronaldo dos Santos Aveiro -> player_id 11860
Ángel Fabián Di María Hernández -> player_id 12760
Carlos Alberto Tevez -> player_id 16499
Sergio Leonel Agüero del Castillo -> player_id 12622
Lionel Andrés Messi Cuccittini -> player_id 11814
Ronaldo Luíz Nazário de Lima -> player_id 13556
Daniel Andre Sturridge -> player_id 16469
Arjen Robben -> player_id 13860
Dimitar Ivanov Berbatov -> player_id 16601
player-match rows for the three players: 1460
appearance rows: 1338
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
| Ricardo Quaresma   | 2    | 2   | 2018         | 2018        | 1            | 1     | 1     | 0       |
| David Beckham      | 2    | 2   | 1999         | 2005        | 2            | 2     | 0     | 0       |
| Karim Benzema      | 54   | 47  | 2009         | 2020        | 3            | 2     | 35    | 9       |
| Cristiano Ronaldo  | 75   | 67  | 2003         | 2024        | 4            | 3     | 59    | 14      |
| Ángel Di María     | 67   | 56  | 2010         | 2024        | 4            | 3     | 16    | 25      |
| Carlos Tevez       | 2    | 2   | 2008         | 2014        | 1            | 2     | 0     | 0       |
| Kun Agüero         | 41   | 34  | 2007         | 2018        | 3            | 3     | 31    | 3       |
| Lionel Messi       | 575  | 512 | 2004         | 2024        | 4            | 4     | 495   | 219     |
| Ronaldo            | 1    | 1   | 2005         | 2005        | 1            | 1     | 0     | 0       |
| Daniel Sturridge   | 12   | 10  | 2015         | 2015        | 1            | 1     | 7     | 1       |
| Arjen Robben       | 7    | 6   | 2007         | 2015        | 3            | 2     | 3     | 1       |
| Dimitar Berbatov   | 1    | 1   | 2008         | 2008        | 1            | 1     | 0     | 0       |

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
Ricardo Andrade Quaresma Bernardo -> player_id 19920
David Beckham -> player_id 13552
Karim Benzema -> player_id 11851
Cristiano Ronaldo dos Santos Aveiro -> player_id 11860
Ángel Fabián Di María Hernández -> player_id 12760
Carlos Alberto Tevez -> player_id 16499
Sergio Leonel Agüero del Castillo -> player_id 12622
Lionel Andrés Messi Cuccittini -> player_id 11814
Ronaldo Luíz Nazário de Lima -> player_id 13556
Daniel Andre Sturridge -> player_id 16469
Arjen Robben -> player_id 13860
Dimitar Ivanov Berbatov -> player_id 16601
player-match rows for the three players: 1460
appearance rows: 1338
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
| Ricardo Quaresma   | 2    | 2   | 2018         | 2018        | 1            | 1     | 1     | 0       |
| David Beckham      | 2    | 2   | 1999         | 2005        | 2            | 2     | 0     | 0       |
| Karim Benzema      | 54   | 47  | 2009         | 2020        | 3            | 2     | 35    | 9       |
| Cristiano Ronaldo  | 75   | 67  | 2003         | 2024        | 4            | 3     | 59    | 14      |
| Ángel Di María     | 67   | 56  | 2010         | 2024        | 4            | 3     | 16    | 25      |
| Carlos Tevez       | 2    | 2   | 2008         | 2014        | 1            | 2     | 0     | 0       |
| Kun Agüero         | 41   | 34  | 2007         | 2018        | 3            | 3     | 31    | 3       |
| Lionel Messi       | 575  | 512 | 2004         | 2024        | 4            | 4     | 495   | 219     |
| Ronaldo            | 1    | 1   | 2005         | 2005        | 1            | 1     | 0     | 0       |
| Daniel Sturridge   | 12   | 10  | 2015         | 2015        | 1            | 1     | 7     | 1       |
| Arjen Robben       | 7    | 6   | 2007         | 2015        | 3            | 2     | 3     | 1       |
| Dimitar Berbatov   | 1    | 1   | 2008         | 2008        | 1            | 1     | 0     | 0       |

| player             | apps | 90s | goals | assists | G+A /90 | G /90 | A /90 | shots /90 | SoT /90 | G/SoT | shot acc | key passes /90 | pass acc | fouls drawn /90 | fouls committed /90 | cards (Y.R) |
| ------------------ | ---- | --- | ----- | ------- | ------- | ----- | ----- | --------- | ------- | ----- | -------- | -------------- | -------- | --------------- | ------------------- | ----------- |
| Alexis Sánchez     | 101  | 86  | 40    | 17      | 0.66    | 0.46  | 0.20  | 2.67      | 1.27    | 0.36  | 0.48     | 1.56           | 77.1     | 2.89            | 1.39                | 5.0         |
| Arjen Robben       | 7    | 6   | 3     | 1       | 0.66    | 0.50  | 0.17  | 5.78      | 2.31    | 0.21  | 0.40     | 2.64           | 67.6     | 1.98            | 0.83                | 0.0         |
| Carlos Tevez       | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 2.18      | 1.09    | 0.00  | 0.50     | 0.55           | 89.5     | 1.09            | 1.09                | 0.0         |
| Cristiano Ronaldo  | 75   | 67  | 59    | 14      | 1.09    | 0.88  | 0.21  | 6.07      | 2.66    | 0.33  | 0.44     | 1.13           | 77.0     | 1.97            | 0.93                | 7.0         |
| Daniel Sturridge   | 12   | 10  | 7     | 1       | 0.79    | 0.69  | 0.10  | 4.37      | 2.18    | 0.32  | 0.50     | 0.60           | 75.8     | 1.39            | 0.10                | 0.0         |
| David Beckham      | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 0.00      | 0.00    | 0.00  | 0.00     | 0.58           | 67.2     | 2.88            | 2.31                | 1.0         |
| David Villa        | 68   | 57  | 32    | 9       | 0.72    | 0.56  | 0.16  | 3.26      | 1.71    | 0.33  | 0.52     | 0.81           | 77.4     | 1.29            | 1.16                | 0.0         |
| Dennis Bergkamp    | 24   | 20  | 4     | 6       | 0.49    | 0.20  | 0.29  | 2.06      | 1.08    | 0.18  | 0.52     | 1.81           | 77.8     | 1.62            | 1.72                | 0.0         |
| Didier Drogba      | 1    | 1   | 2     | 0       | 2.00    | 2.00  | 0.00  | 6.00      | 3.00    | 0.67  | 0.50     | 0.00           | 45.7     | 2.00            | 4.00                | 0.0         |
| Dimitar Berbatov   | 1    | 1   | 0     | 0       | 0.00    | 0.00  | 0.00  | 2.40      | 0.00    | 0.00  | 0.00     | 1.20           | 91.7     | 0.00            | 0.00                | 0.0         |
| Francesco Totti    | 10   | 8   | 5     | 2       | 0.88    | 0.63  | 0.25  | 2.64      | 1.26    | 0.50  | 0.48     | 1.51           | 75.2     | 1.26            | 0.50                | 2.0         |
| Gareth Bale        | 40   | 33  | 25    | 13      | 1.15    | 0.76  | 0.39  | 3.73      | 1.55    | 0.49  | 0.41     | 2.06           | 71.1     | 1.52            | 1.27                | 1.0         |
| Karim Benzema      | 54   | 47  | 35    | 9       | 0.94    | 0.75  | 0.19  | 3.53      | 1.80    | 0.42  | 0.51     | 1.46           | 80.5     | 0.94            | 0.83                | 0.0         |
| Kun Agüero         | 41   | 34  | 31    | 3       | 0.99    | 0.90  | 0.09  | 4.15      | 1.97    | 0.46  | 0.48     | 0.90           | 81.3     | 1.86            | 0.81                | 1.0         |
| Lionel Messi       | 575  | 512 | 495   | 219     | 1.40    | 0.97  | 0.43  | 5.14      | 2.55    | 0.38  | 0.50     | 2.45           | 81.2     | 3.34            | 0.81                | 27.0        |
| Miroslav Klose     | 21   | 17  | 7     | 4       | 0.63    | 0.40  | 0.23  | 1.49      | 0.69    | 0.58  | 0.46     | 0.63           | 68.1     | 1.20            | 1.37                | 0.0         |
| Raúl               | 7    | 6   | 2     | 0       | 0.33    | 0.33  | 0.00  | 1.33      | 0.50    | 0.67  | 0.38     | 0.17           | 79.2     | 1.33            | 2.16                | 0.0         |
| Ricardo Quaresma   | 2    | 2   | 1     | 0       | 0.64    | 0.64  | 0.00  | 1.91      | 1.28    | 0.50  | 0.67     | 1.28           | 59.2     | 0.64            | 1.28                | 0.0         |
| Ronaldo            | 1    | 1   | 0     | 0       | 0.00    | 0.00  | 0.00  | 1.00      | 1.00    | 0.00  | 1.00     | 0.00           | 80.0     | 1.00            | 2.00                | 0.0         |
| Samuel Eto'o       | 77   | 70  | 66    | 16      | 1.18    | 0.95  | 0.23  | 4.34      | 2.19    | 0.43  | 0.50     | 1.62           | 75.4     | 2.08            | 1.24                | 7.0         |
| Thierry Henry      | 98   | 84  | 63    | 16      | 0.94    | 0.75  | 0.19  | 4.23      | 2.36    | 0.32  | 0.56     | 1.51           | 69.1     | 1.78            | 1.37                | 1.0         |
| Zlatan Ibrahimović | 52   | 47  | 48    | 20      | 1.45    | 1.02  | 0.43  | 4.86      | 2.39    | 0.43  | 0.49     | 1.64           | 76.1     | 1.43            | 1.45                | 0.0         |
| Ángel Di María     | 67   | 56  | 16    | 25      | 0.73    | 0.28  | 0.44  | 2.39      | 1.06    | 0.27  | 0.44     | 2.91           | 73.2     | 1.33            | 0.53                | 1.0         |

### Dimitar Berbatov: season-by-season

```rust

// ---- Dimitar Berbatov: season-by-season breakdown ----
let pname = "Dimitar Berbatov";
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
Ricardo Andrade Quaresma Bernardo -> player_id 19920
David Beckham -> player_id 13552
Karim Benzema -> player_id 11851
Cristiano Ronaldo dos Santos Aveiro -> player_id 11860
Ángel Fabián Di María Hernández -> player_id 12760
Carlos Alberto Tevez -> player_id 16499
Sergio Leonel Agüero del Castillo -> player_id 12622
Lionel Andrés Messi Cuccittini -> player_id 11814
Ronaldo Luíz Nazário de Lima -> player_id 13556
Daniel Andre Sturridge -> player_id 16469
Arjen Robben -> player_id 13860
Dimitar Ivanov Berbatov -> player_id 16601
player-match rows for the three players: 1460
appearance rows: 1338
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
| Ricardo Quaresma   | 2    | 2   | 2018         | 2018        | 1            | 1     | 1     | 0       |
| David Beckham      | 2    | 2   | 1999         | 2005        | 2            | 2     | 0     | 0       |
| Karim Benzema      | 54   | 47  | 2009         | 2020        | 3            | 2     | 35    | 9       |
| Cristiano Ronaldo  | 75   | 67  | 2003         | 2024        | 4            | 3     | 59    | 14      |
| Ángel Di María     | 67   | 56  | 2010         | 2024        | 4            | 3     | 16    | 25      |
| Carlos Tevez       | 2    | 2   | 2008         | 2014        | 1            | 2     | 0     | 0       |
| Kun Agüero         | 41   | 34  | 2007         | 2018        | 3            | 3     | 31    | 3       |
| Lionel Messi       | 575  | 512 | 2004         | 2024        | 4            | 4     | 495   | 219     |
| Ronaldo            | 1    | 1   | 2005         | 2005        | 1            | 1     | 0     | 0       |
| Daniel Sturridge   | 12   | 10  | 2015         | 2015        | 1            | 1     | 7     | 1       |
| Arjen Robben       | 7    | 6   | 2007         | 2015        | 3            | 2     | 3     | 1       |
| Dimitar Berbatov   | 1    | 1   | 2008         | 2008        | 1            | 1     | 0     | 0       |

| player             | apps | 90s | goals | assists | G+A /90 | G /90 | A /90 | shots /90 | SoT /90 | G/SoT | shot acc | key passes /90 | pass acc | fouls drawn /90 | fouls committed /90 | cards (Y.R) |
| ------------------ | ---- | --- | ----- | ------- | ------- | ----- | ----- | --------- | ------- | ----- | -------- | -------------- | -------- | --------------- | ------------------- | ----------- |
| Alexis Sánchez     | 101  | 86  | 40    | 17      | 0.66    | 0.46  | 0.20  | 2.67      | 1.27    | 0.36  | 0.48     | 1.56           | 77.1     | 2.89            | 1.39                | 5.0         |
| Arjen Robben       | 7    | 6   | 3     | 1       | 0.66    | 0.50  | 0.17  | 5.78      | 2.31    | 0.21  | 0.40     | 2.64           | 67.6     | 1.98            | 0.83                | 0.0         |
| Carlos Tevez       | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 2.18      | 1.09    | 0.00  | 0.50     | 0.55           | 89.5     | 1.09            | 1.09                | 0.0         |
| Cristiano Ronaldo  | 75   | 67  | 59    | 14      | 1.09    | 0.88  | 0.21  | 6.07      | 2.66    | 0.33  | 0.44     | 1.13           | 77.0     | 1.97            | 0.93                | 7.0         |
| Daniel Sturridge   | 12   | 10  | 7     | 1       | 0.79    | 0.69  | 0.10  | 4.37      | 2.18    | 0.32  | 0.50     | 0.60           | 75.8     | 1.39            | 0.10                | 0.0         |
| David Beckham      | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 0.00      | 0.00    | 0.00  | 0.00     | 0.58           | 67.2     | 2.88            | 2.31                | 1.0         |
| David Villa        | 68   | 57  | 32    | 9       | 0.72    | 0.56  | 0.16  | 3.26      | 1.71    | 0.33  | 0.52     | 0.81           | 77.4     | 1.29            | 1.16                | 0.0         |
| Dennis Bergkamp    | 24   | 20  | 4     | 6       | 0.49    | 0.20  | 0.29  | 2.06      | 1.08    | 0.18  | 0.52     | 1.81           | 77.8     | 1.62            | 1.72                | 0.0         |
| Didier Drogba      | 1    | 1   | 2     | 0       | 2.00    | 2.00  | 0.00  | 6.00      | 3.00    | 0.67  | 0.50     | 0.00           | 45.7     | 2.00            | 4.00                | 0.0         |
| Dimitar Berbatov   | 1    | 1   | 0     | 0       | 0.00    | 0.00  | 0.00  | 2.40      | 0.00    | 0.00  | 0.00     | 1.20           | 91.7     | 0.00            | 0.00                | 0.0         |
| Francesco Totti    | 10   | 8   | 5     | 2       | 0.88    | 0.63  | 0.25  | 2.64      | 1.26    | 0.50  | 0.48     | 1.51           | 75.2     | 1.26            | 0.50                | 2.0         |
| Gareth Bale        | 40   | 33  | 25    | 13      | 1.15    | 0.76  | 0.39  | 3.73      | 1.55    | 0.49  | 0.41     | 2.06           | 71.1     | 1.52            | 1.27                | 1.0         |
| Karim Benzema      | 54   | 47  | 35    | 9       | 0.94    | 0.75  | 0.19  | 3.53      | 1.80    | 0.42  | 0.51     | 1.46           | 80.5     | 0.94            | 0.83                | 0.0         |
| Kun Agüero         | 41   | 34  | 31    | 3       | 0.99    | 0.90  | 0.09  | 4.15      | 1.97    | 0.46  | 0.48     | 0.90           | 81.3     | 1.86            | 0.81                | 1.0         |
| Lionel Messi       | 575  | 512 | 495   | 219     | 1.40    | 0.97  | 0.43  | 5.14      | 2.55    | 0.38  | 0.50     | 2.45           | 81.2     | 3.34            | 0.81                | 27.0        |
| Miroslav Klose     | 21   | 17  | 7     | 4       | 0.63    | 0.40  | 0.23  | 1.49      | 0.69    | 0.58  | 0.46     | 0.63           | 68.1     | 1.20            | 1.37                | 0.0         |
| Raúl               | 7    | 6   | 2     | 0       | 0.33    | 0.33  | 0.00  | 1.33      | 0.50    | 0.67  | 0.38     | 0.17           | 79.2     | 1.33            | 2.16                | 0.0         |
| Ricardo Quaresma   | 2    | 2   | 1     | 0       | 0.64    | 0.64  | 0.00  | 1.91      | 1.28    | 0.50  | 0.67     | 1.28           | 59.2     | 0.64            | 1.28                | 0.0         |
| Ronaldo            | 1    | 1   | 0     | 0       | 0.00    | 0.00  | 0.00  | 1.00      | 1.00    | 0.00  | 1.00     | 0.00           | 80.0     | 1.00            | 2.00                | 0.0         |
| Samuel Eto'o       | 77   | 70  | 66    | 16      | 1.18    | 0.95  | 0.23  | 4.34      | 2.19    | 0.43  | 0.50     | 1.62           | 75.4     | 2.08            | 1.24                | 7.0         |
| Thierry Henry      | 98   | 84  | 63    | 16      | 0.94    | 0.75  | 0.19  | 4.23      | 2.36    | 0.32  | 0.56     | 1.51           | 69.1     | 1.78            | 1.37                | 1.0         |
| Zlatan Ibrahimović | 52   | 47  | 48    | 20      | 1.45    | 1.02  | 0.43  | 4.86      | 2.39    | 0.43  | 0.49     | 1.64           | 76.1     | 1.43            | 1.45                | 0.0         |
| Ángel Di María     | 67   | 56  | 16    | 25      | 0.73    | 0.28  | 0.44  | 2.39      | 1.06    | 0.27  | 0.44     | 2.91           | 73.2     | 1.33            | 0.53                | 1.0         |

| season | league           | apps | 90s | goals | assists | G+A /90 | shots /90 | SoT /90 | G/SoT | key passes /90 | fouls drawn /90 |
| ------ | ---------------- | ---- | --- | ----- | ------- | ------- | --------- | ------- | ----- | -------------- | --------------- |
| 2008   | Champions League | 1    | 1   | 0     | 0       | 0.00    | 2.40      | 0.00    | 0.00  | 1.20           | 0.00            |

### Dimitar Berbatov: competitions

```rust

// ---- Dimitar Berbatov: output by competition ----
let pname = "Dimitar Berbatov";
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
Ricardo Andrade Quaresma Bernardo -> player_id 19920
David Beckham -> player_id 13552
Karim Benzema -> player_id 11851
Cristiano Ronaldo dos Santos Aveiro -> player_id 11860
Ángel Fabián Di María Hernández -> player_id 12760
Carlos Alberto Tevez -> player_id 16499
Sergio Leonel Agüero del Castillo -> player_id 12622
Lionel Andrés Messi Cuccittini -> player_id 11814
Ronaldo Luíz Nazário de Lima -> player_id 13556
Daniel Andre Sturridge -> player_id 16469
Arjen Robben -> player_id 13860
Dimitar Ivanov Berbatov -> player_id 16601
player-match rows for the three players: 1460
appearance rows: 1338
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
| Ricardo Quaresma   | 2    | 2   | 2018         | 2018        | 1            | 1     | 1     | 0       |
| David Beckham      | 2    | 2   | 1999         | 2005        | 2            | 2     | 0     | 0       |
| Karim Benzema      | 54   | 47  | 2009         | 2020        | 3            | 2     | 35    | 9       |
| Cristiano Ronaldo  | 75   | 67  | 2003         | 2024        | 4            | 3     | 59    | 14      |
| Ángel Di María     | 67   | 56  | 2010         | 2024        | 4            | 3     | 16    | 25      |
| Carlos Tevez       | 2    | 2   | 2008         | 2014        | 1            | 2     | 0     | 0       |
| Kun Agüero         | 41   | 34  | 2007         | 2018        | 3            | 3     | 31    | 3       |
| Lionel Messi       | 575  | 512 | 2004         | 2024        | 4            | 4     | 495   | 219     |
| Ronaldo            | 1    | 1   | 2005         | 2005        | 1            | 1     | 0     | 0       |
| Daniel Sturridge   | 12   | 10  | 2015         | 2015        | 1            | 1     | 7     | 1       |
| Arjen Robben       | 7    | 6   | 2007         | 2015        | 3            | 2     | 3     | 1       |
| Dimitar Berbatov   | 1    | 1   | 2008         | 2008        | 1            | 1     | 0     | 0       |

| player             | apps | 90s | goals | assists | G+A /90 | G /90 | A /90 | shots /90 | SoT /90 | G/SoT | shot acc | key passes /90 | pass acc | fouls drawn /90 | fouls committed /90 | cards (Y.R) |
| ------------------ | ---- | --- | ----- | ------- | ------- | ----- | ----- | --------- | ------- | ----- | -------- | -------------- | -------- | --------------- | ------------------- | ----------- |
| Alexis Sánchez     | 101  | 86  | 40    | 17      | 0.66    | 0.46  | 0.20  | 2.67      | 1.27    | 0.36  | 0.48     | 1.56           | 77.1     | 2.89            | 1.39                | 5.0         |
| Arjen Robben       | 7    | 6   | 3     | 1       | 0.66    | 0.50  | 0.17  | 5.78      | 2.31    | 0.21  | 0.40     | 2.64           | 67.6     | 1.98            | 0.83                | 0.0         |
| Carlos Tevez       | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 2.18      | 1.09    | 0.00  | 0.50     | 0.55           | 89.5     | 1.09            | 1.09                | 0.0         |
| Cristiano Ronaldo  | 75   | 67  | 59    | 14      | 1.09    | 0.88  | 0.21  | 6.07      | 2.66    | 0.33  | 0.44     | 1.13           | 77.0     | 1.97            | 0.93                | 7.0         |
| Daniel Sturridge   | 12   | 10  | 7     | 1       | 0.79    | 0.69  | 0.10  | 4.37      | 2.18    | 0.32  | 0.50     | 0.60           | 75.8     | 1.39            | 0.10                | 0.0         |
| David Beckham      | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 0.00      | 0.00    | 0.00  | 0.00     | 0.58           | 67.2     | 2.88            | 2.31                | 1.0         |
| David Villa        | 68   | 57  | 32    | 9       | 0.72    | 0.56  | 0.16  | 3.26      | 1.71    | 0.33  | 0.52     | 0.81           | 77.4     | 1.29            | 1.16                | 0.0         |
| Dennis Bergkamp    | 24   | 20  | 4     | 6       | 0.49    | 0.20  | 0.29  | 2.06      | 1.08    | 0.18  | 0.52     | 1.81           | 77.8     | 1.62            | 1.72                | 0.0         |
| Didier Drogba      | 1    | 1   | 2     | 0       | 2.00    | 2.00  | 0.00  | 6.00      | 3.00    | 0.67  | 0.50     | 0.00           | 45.7     | 2.00            | 4.00                | 0.0         |
| Dimitar Berbatov   | 1    | 1   | 0     | 0       | 0.00    | 0.00  | 0.00  | 2.40      | 0.00    | 0.00  | 0.00     | 1.20           | 91.7     | 0.00            | 0.00                | 0.0         |
| Francesco Totti    | 10   | 8   | 5     | 2       | 0.88    | 0.63  | 0.25  | 2.64      | 1.26    | 0.50  | 0.48     | 1.51           | 75.2     | 1.26            | 0.50                | 2.0         |
| Gareth Bale        | 40   | 33  | 25    | 13      | 1.15    | 0.76  | 0.39  | 3.73      | 1.55    | 0.49  | 0.41     | 2.06           | 71.1     | 1.52            | 1.27                | 1.0         |
| Karim Benzema      | 54   | 47  | 35    | 9       | 0.94    | 0.75  | 0.19  | 3.53      | 1.80    | 0.42  | 0.51     | 1.46           | 80.5     | 0.94            | 0.83                | 0.0         |
| Kun Agüero         | 41   | 34  | 31    | 3       | 0.99    | 0.90  | 0.09  | 4.15      | 1.97    | 0.46  | 0.48     | 0.90           | 81.3     | 1.86            | 0.81                | 1.0         |
| Lionel Messi       | 575  | 512 | 495   | 219     | 1.40    | 0.97  | 0.43  | 5.14      | 2.55    | 0.38  | 0.50     | 2.45           | 81.2     | 3.34            | 0.81                | 27.0        |
| Miroslav Klose     | 21   | 17  | 7     | 4       | 0.63    | 0.40  | 0.23  | 1.49      | 0.69    | 0.58  | 0.46     | 0.63           | 68.1     | 1.20            | 1.37                | 0.0         |
| Raúl               | 7    | 6   | 2     | 0       | 0.33    | 0.33  | 0.00  | 1.33      | 0.50    | 0.67  | 0.38     | 0.17           | 79.2     | 1.33            | 2.16                | 0.0         |
| Ricardo Quaresma   | 2    | 2   | 1     | 0       | 0.64    | 0.64  | 0.00  | 1.91      | 1.28    | 0.50  | 0.67     | 1.28           | 59.2     | 0.64            | 1.28                | 0.0         |
| Ronaldo            | 1    | 1   | 0     | 0       | 0.00    | 0.00  | 0.00  | 1.00      | 1.00    | 0.00  | 1.00     | 0.00           | 80.0     | 1.00            | 2.00                | 0.0         |
| Samuel Eto'o       | 77   | 70  | 66    | 16      | 1.18    | 0.95  | 0.23  | 4.34      | 2.19    | 0.43  | 0.50     | 1.62           | 75.4     | 2.08            | 1.24                | 7.0         |
| Thierry Henry      | 98   | 84  | 63    | 16      | 0.94    | 0.75  | 0.19  | 4.23      | 2.36    | 0.32  | 0.56     | 1.51           | 69.1     | 1.78            | 1.37                | 1.0         |
| Zlatan Ibrahimović | 52   | 47  | 48    | 20      | 1.45    | 1.02  | 0.43  | 4.86      | 2.39    | 0.43  | 0.49     | 1.64           | 76.1     | 1.43            | 1.45                | 0.0         |
| Ángel Di María     | 67   | 56  | 16    | 25      | 0.73    | 0.28  | 0.44  | 2.39      | 1.06    | 0.27  | 0.44     | 2.91           | 73.2     | 1.33            | 0.53                | 1.0         |

| season | league           | apps | 90s | goals | assists | G+A /90 | shots /90 | SoT /90 | G/SoT | key passes /90 | fouls drawn /90 |
| ------ | ---------------- | ---- | --- | ----- | ------- | ------- | --------- | ------- | ----- | -------------- | --------------- |
| 2008   | Champions League | 1    | 1   | 0     | 0       | 0.00    | 2.40      | 0.00    | 0.00  | 1.20           | 0.00            |

| competition      | apps | goals | assists | G+A /90 | shots /90 | SoT /90 | G/SoT | key passes /90 | fouls drawn /90 |
| ---------------- | ---- | ----- | ------- | ------- | --------- | ------- | ----- | -------------- | --------------- |
| Champions League | 1    | 0     | 0       | 0.00    | 2.40      | 0.00    | 0.00  | 1.20           | 0.00            |

### Dimitar Berbatov: clubs

```rust

// ---- Dimitar Berbatov: clubs ----
let pname = "Dimitar Berbatov";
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
Ricardo Andrade Quaresma Bernardo -> player_id 19920
David Beckham -> player_id 13552
Karim Benzema -> player_id 11851
Cristiano Ronaldo dos Santos Aveiro -> player_id 11860
Ángel Fabián Di María Hernández -> player_id 12760
Carlos Alberto Tevez -> player_id 16499
Sergio Leonel Agüero del Castillo -> player_id 12622
Lionel Andrés Messi Cuccittini -> player_id 11814
Ronaldo Luíz Nazário de Lima -> player_id 13556
Daniel Andre Sturridge -> player_id 16469
Arjen Robben -> player_id 13860
Dimitar Ivanov Berbatov -> player_id 16601
player-match rows for the three players: 1460
appearance rows: 1338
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
| Ricardo Quaresma   | 2    | 2   | 2018         | 2018        | 1            | 1     | 1     | 0       |
| David Beckham      | 2    | 2   | 1999         | 2005        | 2            | 2     | 0     | 0       |
| Karim Benzema      | 54   | 47  | 2009         | 2020        | 3            | 2     | 35    | 9       |
| Cristiano Ronaldo  | 75   | 67  | 2003         | 2024        | 4            | 3     | 59    | 14      |
| Ángel Di María     | 67   | 56  | 2010         | 2024        | 4            | 3     | 16    | 25      |
| Carlos Tevez       | 2    | 2   | 2008         | 2014        | 1            | 2     | 0     | 0       |
| Kun Agüero         | 41   | 34  | 2007         | 2018        | 3            | 3     | 31    | 3       |
| Lionel Messi       | 575  | 512 | 2004         | 2024        | 4            | 4     | 495   | 219     |
| Ronaldo            | 1    | 1   | 2005         | 2005        | 1            | 1     | 0     | 0       |
| Daniel Sturridge   | 12   | 10  | 2015         | 2015        | 1            | 1     | 7     | 1       |
| Arjen Robben       | 7    | 6   | 2007         | 2015        | 3            | 2     | 3     | 1       |
| Dimitar Berbatov   | 1    | 1   | 2008         | 2008        | 1            | 1     | 0     | 0       |

| player             | apps | 90s | goals | assists | G+A /90 | G /90 | A /90 | shots /90 | SoT /90 | G/SoT | shot acc | key passes /90 | pass acc | fouls drawn /90 | fouls committed /90 | cards (Y.R) |
| ------------------ | ---- | --- | ----- | ------- | ------- | ----- | ----- | --------- | ------- | ----- | -------- | -------------- | -------- | --------------- | ------------------- | ----------- |
| Alexis Sánchez     | 101  | 86  | 40    | 17      | 0.66    | 0.46  | 0.20  | 2.67      | 1.27    | 0.36  | 0.48     | 1.56           | 77.1     | 2.89            | 1.39                | 5.0         |
| Arjen Robben       | 7    | 6   | 3     | 1       | 0.66    | 0.50  | 0.17  | 5.78      | 2.31    | 0.21  | 0.40     | 2.64           | 67.6     | 1.98            | 0.83                | 0.0         |
| Carlos Tevez       | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 2.18      | 1.09    | 0.00  | 0.50     | 0.55           | 89.5     | 1.09            | 1.09                | 0.0         |
| Cristiano Ronaldo  | 75   | 67  | 59    | 14      | 1.09    | 0.88  | 0.21  | 6.07      | 2.66    | 0.33  | 0.44     | 1.13           | 77.0     | 1.97            | 0.93                | 7.0         |
| Daniel Sturridge   | 12   | 10  | 7     | 1       | 0.79    | 0.69  | 0.10  | 4.37      | 2.18    | 0.32  | 0.50     | 0.60           | 75.8     | 1.39            | 0.10                | 0.0         |
| David Beckham      | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 0.00      | 0.00    | 0.00  | 0.00     | 0.58           | 67.2     | 2.88            | 2.31                | 1.0         |
| David Villa        | 68   | 57  | 32    | 9       | 0.72    | 0.56  | 0.16  | 3.26      | 1.71    | 0.33  | 0.52     | 0.81           | 77.4     | 1.29            | 1.16                | 0.0         |
| Dennis Bergkamp    | 24   | 20  | 4     | 6       | 0.49    | 0.20  | 0.29  | 2.06      | 1.08    | 0.18  | 0.52     | 1.81           | 77.8     | 1.62            | 1.72                | 0.0         |
| Didier Drogba      | 1    | 1   | 2     | 0       | 2.00    | 2.00  | 0.00  | 6.00      | 3.00    | 0.67  | 0.50     | 0.00           | 45.7     | 2.00            | 4.00                | 0.0         |
| Dimitar Berbatov   | 1    | 1   | 0     | 0       | 0.00    | 0.00  | 0.00  | 2.40      | 0.00    | 0.00  | 0.00     | 1.20           | 91.7     | 0.00            | 0.00                | 0.0         |
| Francesco Totti    | 10   | 8   | 5     | 2       | 0.88    | 0.63  | 0.25  | 2.64      | 1.26    | 0.50  | 0.48     | 1.51           | 75.2     | 1.26            | 0.50                | 2.0         |
| Gareth Bale        | 40   | 33  | 25    | 13      | 1.15    | 0.76  | 0.39  | 3.73      | 1.55    | 0.49  | 0.41     | 2.06           | 71.1     | 1.52            | 1.27                | 1.0         |
| Karim Benzema      | 54   | 47  | 35    | 9       | 0.94    | 0.75  | 0.19  | 3.53      | 1.80    | 0.42  | 0.51     | 1.46           | 80.5     | 0.94            | 0.83                | 0.0         |
| Kun Agüero         | 41   | 34  | 31    | 3       | 0.99    | 0.90  | 0.09  | 4.15      | 1.97    | 0.46  | 0.48     | 0.90           | 81.3     | 1.86            | 0.81                | 1.0         |
| Lionel Messi       | 575  | 512 | 495   | 219     | 1.40    | 0.97  | 0.43  | 5.14      | 2.55    | 0.38  | 0.50     | 2.45           | 81.2     | 3.34            | 0.81                | 27.0        |
| Miroslav Klose     | 21   | 17  | 7     | 4       | 0.63    | 0.40  | 0.23  | 1.49      | 0.69    | 0.58  | 0.46     | 0.63           | 68.1     | 1.20            | 1.37                | 0.0         |
| Raúl               | 7    | 6   | 2     | 0       | 0.33    | 0.33  | 0.00  | 1.33      | 0.50    | 0.67  | 0.38     | 0.17           | 79.2     | 1.33            | 2.16                | 0.0         |
| Ricardo Quaresma   | 2    | 2   | 1     | 0       | 0.64    | 0.64  | 0.00  | 1.91      | 1.28    | 0.50  | 0.67     | 1.28           | 59.2     | 0.64            | 1.28                | 0.0         |
| Ronaldo            | 1    | 1   | 0     | 0       | 0.00    | 0.00  | 0.00  | 1.00      | 1.00    | 0.00  | 1.00     | 0.00           | 80.0     | 1.00            | 2.00                | 0.0         |
| Samuel Eto'o       | 77   | 70  | 66    | 16      | 1.18    | 0.95  | 0.23  | 4.34      | 2.19    | 0.43  | 0.50     | 1.62           | 75.4     | 2.08            | 1.24                | 7.0         |
| Thierry Henry      | 98   | 84  | 63    | 16      | 0.94    | 0.75  | 0.19  | 4.23      | 2.36    | 0.32  | 0.56     | 1.51           | 69.1     | 1.78            | 1.37                | 1.0         |
| Zlatan Ibrahimović | 52   | 47  | 48    | 20      | 1.45    | 1.02  | 0.43  | 4.86      | 2.39    | 0.43  | 0.49     | 1.64           | 76.1     | 1.43            | 1.45                | 0.0         |
| Ángel Di María     | 67   | 56  | 16    | 25      | 0.73    | 0.28  | 0.44  | 2.39      | 1.06    | 0.27  | 0.44     | 2.91           | 73.2     | 1.33            | 0.53                | 1.0         |

| season | league           | apps | 90s | goals | assists | G+A /90 | shots /90 | SoT /90 | G/SoT | key passes /90 | fouls drawn /90 |
| ------ | ---------------- | ---- | --- | ----- | ------- | ------- | --------- | ------- | ----- | -------------- | --------------- |
| 2008   | Champions League | 1    | 1   | 0     | 0       | 0.00    | 2.40      | 0.00    | 0.00  | 1.20           | 0.00            |

| competition      | apps | goals | assists | G+A /90 | shots /90 | SoT /90 | G/SoT | key passes /90 | fouls drawn /90 |
| ---------------- | ---- | ----- | ------- | ------- | --------- | ------- | ----- | -------------- | --------------- |
| Champions League | 1    | 0     | 0       | 0.00    | 2.40      | 0.00    | 0.00  | 1.20           | 0.00            |

| club              | apps | 90s | goals | assists | G+A /90 | G /90 | shots /90 | SoT /90 | G/SoT | key passes /90 |
| ----------------- | ---- | --- | ----- | ------- | ------- | ----- | --------- | ------- | ----- | -------------- |
| Manchester United | 1    | 1   | 0     | 0       | 0.00    | 0.00  | 2.40      | 0.00    | 0.00  | 1.20           |

### Dimitar Berbatov: goals and assists by season

```rust

// ---- Dimitar Berbatov: goals and assists by season ----
use plotters::prelude::*;

let pname = "Dimitar Berbatov";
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
        .caption("Dimitar Berbatov: goals and assists by season", ("sans-serif", 18))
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
Ricardo Andrade Quaresma Bernardo -> player_id 19920
David Beckham -> player_id 13552
Karim Benzema -> player_id 11851
Cristiano Ronaldo dos Santos Aveiro -> player_id 11860
Ángel Fabián Di María Hernández -> player_id 12760
Carlos Alberto Tevez -> player_id 16499
Sergio Leonel Agüero del Castillo -> player_id 12622
Lionel Andrés Messi Cuccittini -> player_id 11814
Ronaldo Luíz Nazário de Lima -> player_id 13556
Daniel Andre Sturridge -> player_id 16469
Arjen Robben -> player_id 13860
Dimitar Ivanov Berbatov -> player_id 16601
player-match rows for the three players: 1460
appearance rows: 1338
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
| Ricardo Quaresma   | 2    | 2   | 2018         | 2018        | 1            | 1     | 1     | 0       |
| David Beckham      | 2    | 2   | 1999         | 2005        | 2            | 2     | 0     | 0       |
| Karim Benzema      | 54   | 47  | 2009         | 2020        | 3            | 2     | 35    | 9       |
| Cristiano Ronaldo  | 75   | 67  | 2003         | 2024        | 4            | 3     | 59    | 14      |
| Ángel Di María     | 67   | 56  | 2010         | 2024        | 4            | 3     | 16    | 25      |
| Carlos Tevez       | 2    | 2   | 2008         | 2014        | 1            | 2     | 0     | 0       |
| Kun Agüero         | 41   | 34  | 2007         | 2018        | 3            | 3     | 31    | 3       |
| Lionel Messi       | 575  | 512 | 2004         | 2024        | 4            | 4     | 495   | 219     |
| Ronaldo            | 1    | 1   | 2005         | 2005        | 1            | 1     | 0     | 0       |
| Daniel Sturridge   | 12   | 10  | 2015         | 2015        | 1            | 1     | 7     | 1       |
| Arjen Robben       | 7    | 6   | 2007         | 2015        | 3            | 2     | 3     | 1       |
| Dimitar Berbatov   | 1    | 1   | 2008         | 2008        | 1            | 1     | 0     | 0       |

| player             | apps | 90s | goals | assists | G+A /90 | G /90 | A /90 | shots /90 | SoT /90 | G/SoT | shot acc | key passes /90 | pass acc | fouls drawn /90 | fouls committed /90 | cards (Y.R) |
| ------------------ | ---- | --- | ----- | ------- | ------- | ----- | ----- | --------- | ------- | ----- | -------- | -------------- | -------- | --------------- | ------------------- | ----------- |
| Alexis Sánchez     | 101  | 86  | 40    | 17      | 0.66    | 0.46  | 0.20  | 2.67      | 1.27    | 0.36  | 0.48     | 1.56           | 77.1     | 2.89            | 1.39                | 5.0         |
| Arjen Robben       | 7    | 6   | 3     | 1       | 0.66    | 0.50  | 0.17  | 5.78      | 2.31    | 0.21  | 0.40     | 2.64           | 67.6     | 1.98            | 0.83                | 0.0         |
| Carlos Tevez       | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 2.18      | 1.09    | 0.00  | 0.50     | 0.55           | 89.5     | 1.09            | 1.09                | 0.0         |
| Cristiano Ronaldo  | 75   | 67  | 59    | 14      | 1.09    | 0.88  | 0.21  | 6.07      | 2.66    | 0.33  | 0.44     | 1.13           | 77.0     | 1.97            | 0.93                | 7.0         |
| Daniel Sturridge   | 12   | 10  | 7     | 1       | 0.79    | 0.69  | 0.10  | 4.37      | 2.18    | 0.32  | 0.50     | 0.60           | 75.8     | 1.39            | 0.10                | 0.0         |
| David Beckham      | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 0.00      | 0.00    | 0.00  | 0.00     | 0.58           | 67.2     | 2.88            | 2.31                | 1.0         |
| David Villa        | 68   | 57  | 32    | 9       | 0.72    | 0.56  | 0.16  | 3.26      | 1.71    | 0.33  | 0.52     | 0.81           | 77.4     | 1.29            | 1.16                | 0.0         |
| Dennis Bergkamp    | 24   | 20  | 4     | 6       | 0.49    | 0.20  | 0.29  | 2.06      | 1.08    | 0.18  | 0.52     | 1.81           | 77.8     | 1.62            | 1.72                | 0.0         |
| Didier Drogba      | 1    | 1   | 2     | 0       | 2.00    | 2.00  | 0.00  | 6.00      | 3.00    | 0.67  | 0.50     | 0.00           | 45.7     | 2.00            | 4.00                | 0.0         |
| Dimitar Berbatov   | 1    | 1   | 0     | 0       | 0.00    | 0.00  | 0.00  | 2.40      | 0.00    | 0.00  | 0.00     | 1.20           | 91.7     | 0.00            | 0.00                | 0.0         |
| Francesco Totti    | 10   | 8   | 5     | 2       | 0.88    | 0.63  | 0.25  | 2.64      | 1.26    | 0.50  | 0.48     | 1.51           | 75.2     | 1.26            | 0.50                | 2.0         |
| Gareth Bale        | 40   | 33  | 25    | 13      | 1.15    | 0.76  | 0.39  | 3.73      | 1.55    | 0.49  | 0.41     | 2.06           | 71.1     | 1.52            | 1.27                | 1.0         |
| Karim Benzema      | 54   | 47  | 35    | 9       | 0.94    | 0.75  | 0.19  | 3.53      | 1.80    | 0.42  | 0.51     | 1.46           | 80.5     | 0.94            | 0.83                | 0.0         |
| Kun Agüero         | 41   | 34  | 31    | 3       | 0.99    | 0.90  | 0.09  | 4.15      | 1.97    | 0.46  | 0.48     | 0.90           | 81.3     | 1.86            | 0.81                | 1.0         |
| Lionel Messi       | 575  | 512 | 495   | 219     | 1.40    | 0.97  | 0.43  | 5.14      | 2.55    | 0.38  | 0.50     | 2.45           | 81.2     | 3.34            | 0.81                | 27.0        |
| Miroslav Klose     | 21   | 17  | 7     | 4       | 0.63    | 0.40  | 0.23  | 1.49      | 0.69    | 0.58  | 0.46     | 0.63           | 68.1     | 1.20            | 1.37                | 0.0         |
| Raúl               | 7    | 6   | 2     | 0       | 0.33    | 0.33  | 0.00  | 1.33      | 0.50    | 0.67  | 0.38     | 0.17           | 79.2     | 1.33            | 2.16                | 0.0         |
| Ricardo Quaresma   | 2    | 2   | 1     | 0       | 0.64    | 0.64  | 0.00  | 1.91      | 1.28    | 0.50  | 0.67     | 1.28           | 59.2     | 0.64            | 1.28                | 0.0         |
| Ronaldo            | 1    | 1   | 0     | 0       | 0.00    | 0.00  | 0.00  | 1.00      | 1.00    | 0.00  | 1.00     | 0.00           | 80.0     | 1.00            | 2.00                | 0.0         |
| Samuel Eto'o       | 77   | 70  | 66    | 16      | 1.18    | 0.95  | 0.23  | 4.34      | 2.19    | 0.43  | 0.50     | 1.62           | 75.4     | 2.08            | 1.24                | 7.0         |
| Thierry Henry      | 98   | 84  | 63    | 16      | 0.94    | 0.75  | 0.19  | 4.23      | 2.36    | 0.32  | 0.56     | 1.51           | 69.1     | 1.78            | 1.37                | 1.0         |
| Zlatan Ibrahimović | 52   | 47  | 48    | 20      | 1.45    | 1.02  | 0.43  | 4.86      | 2.39    | 0.43  | 0.49     | 1.64           | 76.1     | 1.43            | 1.45                | 0.0         |
| Ángel Di María     | 67   | 56  | 16    | 25      | 0.73    | 0.28  | 0.44  | 2.39      | 1.06    | 0.27  | 0.44     | 2.91           | 73.2     | 1.33            | 0.53                | 1.0         |

| season | league           | apps | 90s | goals | assists | G+A /90 | shots /90 | SoT /90 | G/SoT | key passes /90 | fouls drawn /90 |
| ------ | ---------------- | ---- | --- | ----- | ------- | ------- | --------- | ------- | ----- | -------------- | --------------- |
| 2008   | Champions League | 1    | 1   | 0     | 0       | 0.00    | 2.40      | 0.00    | 0.00  | 1.20           | 0.00            |

| competition      | apps | goals | assists | G+A /90 | shots /90 | SoT /90 | G/SoT | key passes /90 | fouls drawn /90 |
| ---------------- | ---- | ----- | ------- | ------- | --------- | ------- | ----- | -------------- | --------------- |
| Champions League | 1    | 0     | 0       | 0.00    | 2.40      | 0.00    | 0.00  | 1.20           | 0.00            |

| club              | apps | 90s | goals | assists | G+A /90 | G /90 | shots /90 | SoT /90 | G/SoT | key passes /90 |
| ----------------- | ---- | --- | ----- | ------- | ------- | ----- | --------- | ------- | ----- | -------------- |
| Manchester United | 1    | 1   | 0     | 0       | 0.00    | 0.00  | 2.40      | 0.00    | 0.00  | 1.20           |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KRGltaXRhciBCZXJiYXRvdjogZ29hbHMgYW5kIGFzc2lzdHMgYnkgc2Vhc29uCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEyNyIgeTE9IjMxOSIgeDI9IjEyNyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNTIiIHkxPSIzMTkiIHgyPSIyNTIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzc3IiB5MT0iMzE5IiB4Mj0iMzc3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwMSIgeTE9IjMxOSIgeDI9IjUwMSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MjYiIHkxPSIzMTkiIHgyPSI2MjYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIzMTkiIHgyPSI2ODkiIHkyPSIzMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTg3IiB4Mj0iNjg5IiB5Mj0iMTg3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjU0IiB4Mj0iNjg5IiB5Mj0iNTQiLz4KPHRleHQgeD0iMzAiIHk9IjE4NyIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgdHJhbnNmb3JtPSJyb3RhdGUoMjcwLCAzMCwgMTg3KSI+CmdvYWxzIC8gYXNzaXN0cwo8L3RleHQ+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNzciIHkxPSIzMTkiIHgyPSIzNzciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIzMTkiIHgyPSI2ODkiIHkyPSIzMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTg3IiB4Mj0iNjg5IiB5Mj0iMTg3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjU0IiB4Mj0iNjg5IiB5Mj0iNTQiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDU0IDY0LDMxOSAiLz4KPHRleHQgeD0iNTUiIHk9IjMxOSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1OSwzMTkgNjQsMzE5ICIvPgo8dGV4dCB4PSI1NSIgeT0iMTg3IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoxCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU5LDE4NyA2NCwxODcgIi8+Cjx0ZXh0IHg9IjU1IiB5PSI1NCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMgo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1OSw1NCA2NCw1NCAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY1LDMyMCA2ODksMzIwICIvPgo8dGV4dCB4PSIzNzciIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMDgKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMzc3LDMyMCAzNzcsMzI1ICIvPgo8cmVjdCB4PSIyNTIiIHk9IjMxOSIgd2lkdGg9IjI0OSIgaGVpZ2h0PSIwIiBvcGFjaXR5PSIxIiBmaWxsPSJub25lIiBzdHJva2U9IiNGRjAwMDAiLz4KPHJlY3QgeD0iNDA4IiB5PSIzMTkiIHdpZHRoPSIyNDkiIGhlaWdodD0iMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPC9zdmc+)

### Dimitar Berbatov: shooting volume by season

```rust

// ---- Dimitar Berbatov: shots and shots on target per 90 by season ----
use plotters::prelude::*;

let pname = "Dimitar Berbatov";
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
        .caption("Dimitar Berbatov: shots and shots on target per 90 by season", ("sans-serif", 18))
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
Ricardo Andrade Quaresma Bernardo -> player_id 19920
David Beckham -> player_id 13552
Karim Benzema -> player_id 11851
Cristiano Ronaldo dos Santos Aveiro -> player_id 11860
Ángel Fabián Di María Hernández -> player_id 12760
Carlos Alberto Tevez -> player_id 16499
Sergio Leonel Agüero del Castillo -> player_id 12622
Lionel Andrés Messi Cuccittini -> player_id 11814
Ronaldo Luíz Nazário de Lima -> player_id 13556
Daniel Andre Sturridge -> player_id 16469
Arjen Robben -> player_id 13860
Dimitar Ivanov Berbatov -> player_id 16601
player-match rows for the three players: 1460
appearance rows: 1338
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
| Ricardo Quaresma   | 2    | 2   | 2018         | 2018        | 1            | 1     | 1     | 0       |
| David Beckham      | 2    | 2   | 1999         | 2005        | 2            | 2     | 0     | 0       |
| Karim Benzema      | 54   | 47  | 2009         | 2020        | 3            | 2     | 35    | 9       |
| Cristiano Ronaldo  | 75   | 67  | 2003         | 2024        | 4            | 3     | 59    | 14      |
| Ángel Di María     | 67   | 56  | 2010         | 2024        | 4            | 3     | 16    | 25      |
| Carlos Tevez       | 2    | 2   | 2008         | 2014        | 1            | 2     | 0     | 0       |
| Kun Agüero         | 41   | 34  | 2007         | 2018        | 3            | 3     | 31    | 3       |
| Lionel Messi       | 575  | 512 | 2004         | 2024        | 4            | 4     | 495   | 219     |
| Ronaldo            | 1    | 1   | 2005         | 2005        | 1            | 1     | 0     | 0       |
| Daniel Sturridge   | 12   | 10  | 2015         | 2015        | 1            | 1     | 7     | 1       |
| Arjen Robben       | 7    | 6   | 2007         | 2015        | 3            | 2     | 3     | 1       |
| Dimitar Berbatov   | 1    | 1   | 2008         | 2008        | 1            | 1     | 0     | 0       |

| player             | apps | 90s | goals | assists | G+A /90 | G /90 | A /90 | shots /90 | SoT /90 | G/SoT | shot acc | key passes /90 | pass acc | fouls drawn /90 | fouls committed /90 | cards (Y.R) |
| ------------------ | ---- | --- | ----- | ------- | ------- | ----- | ----- | --------- | ------- | ----- | -------- | -------------- | -------- | --------------- | ------------------- | ----------- |
| Alexis Sánchez     | 101  | 86  | 40    | 17      | 0.66    | 0.46  | 0.20  | 2.67      | 1.27    | 0.36  | 0.48     | 1.56           | 77.1     | 2.89            | 1.39                | 5.0         |
| Arjen Robben       | 7    | 6   | 3     | 1       | 0.66    | 0.50  | 0.17  | 5.78      | 2.31    | 0.21  | 0.40     | 2.64           | 67.6     | 1.98            | 0.83                | 0.0         |
| Carlos Tevez       | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 2.18      | 1.09    | 0.00  | 0.50     | 0.55           | 89.5     | 1.09            | 1.09                | 0.0         |
| Cristiano Ronaldo  | 75   | 67  | 59    | 14      | 1.09    | 0.88  | 0.21  | 6.07      | 2.66    | 0.33  | 0.44     | 1.13           | 77.0     | 1.97            | 0.93                | 7.0         |
| Daniel Sturridge   | 12   | 10  | 7     | 1       | 0.79    | 0.69  | 0.10  | 4.37      | 2.18    | 0.32  | 0.50     | 0.60           | 75.8     | 1.39            | 0.10                | 0.0         |
| David Beckham      | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 0.00      | 0.00    | 0.00  | 0.00     | 0.58           | 67.2     | 2.88            | 2.31                | 1.0         |
| David Villa        | 68   | 57  | 32    | 9       | 0.72    | 0.56  | 0.16  | 3.26      | 1.71    | 0.33  | 0.52     | 0.81           | 77.4     | 1.29            | 1.16                | 0.0         |
| Dennis Bergkamp    | 24   | 20  | 4     | 6       | 0.49    | 0.20  | 0.29  | 2.06      | 1.08    | 0.18  | 0.52     | 1.81           | 77.8     | 1.62            | 1.72                | 0.0         |
| Didier Drogba      | 1    | 1   | 2     | 0       | 2.00    | 2.00  | 0.00  | 6.00      | 3.00    | 0.67  | 0.50     | 0.00           | 45.7     | 2.00            | 4.00                | 0.0         |
| Dimitar Berbatov   | 1    | 1   | 0     | 0       | 0.00    | 0.00  | 0.00  | 2.40      | 0.00    | 0.00  | 0.00     | 1.20           | 91.7     | 0.00            | 0.00                | 0.0         |
| Francesco Totti    | 10   | 8   | 5     | 2       | 0.88    | 0.63  | 0.25  | 2.64      | 1.26    | 0.50  | 0.48     | 1.51           | 75.2     | 1.26            | 0.50                | 2.0         |
| Gareth Bale        | 40   | 33  | 25    | 13      | 1.15    | 0.76  | 0.39  | 3.73      | 1.55    | 0.49  | 0.41     | 2.06           | 71.1     | 1.52            | 1.27                | 1.0         |
| Karim Benzema      | 54   | 47  | 35    | 9       | 0.94    | 0.75  | 0.19  | 3.53      | 1.80    | 0.42  | 0.51     | 1.46           | 80.5     | 0.94            | 0.83                | 0.0         |
| Kun Agüero         | 41   | 34  | 31    | 3       | 0.99    | 0.90  | 0.09  | 4.15      | 1.97    | 0.46  | 0.48     | 0.90           | 81.3     | 1.86            | 0.81                | 1.0         |
| Lionel Messi       | 575  | 512 | 495   | 219     | 1.40    | 0.97  | 0.43  | 5.14      | 2.55    | 0.38  | 0.50     | 2.45           | 81.2     | 3.34            | 0.81                | 27.0        |
| Miroslav Klose     | 21   | 17  | 7     | 4       | 0.63    | 0.40  | 0.23  | 1.49      | 0.69    | 0.58  | 0.46     | 0.63           | 68.1     | 1.20            | 1.37                | 0.0         |
| Raúl               | 7    | 6   | 2     | 0       | 0.33    | 0.33  | 0.00  | 1.33      | 0.50    | 0.67  | 0.38     | 0.17           | 79.2     | 1.33            | 2.16                | 0.0         |
| Ricardo Quaresma   | 2    | 2   | 1     | 0       | 0.64    | 0.64  | 0.00  | 1.91      | 1.28    | 0.50  | 0.67     | 1.28           | 59.2     | 0.64            | 1.28                | 0.0         |
| Ronaldo            | 1    | 1   | 0     | 0       | 0.00    | 0.00  | 0.00  | 1.00      | 1.00    | 0.00  | 1.00     | 0.00           | 80.0     | 1.00            | 2.00                | 0.0         |
| Samuel Eto'o       | 77   | 70  | 66    | 16      | 1.18    | 0.95  | 0.23  | 4.34      | 2.19    | 0.43  | 0.50     | 1.62           | 75.4     | 2.08            | 1.24                | 7.0         |
| Thierry Henry      | 98   | 84  | 63    | 16      | 0.94    | 0.75  | 0.19  | 4.23      | 2.36    | 0.32  | 0.56     | 1.51           | 69.1     | 1.78            | 1.37                | 1.0         |
| Zlatan Ibrahimović | 52   | 47  | 48    | 20      | 1.45    | 1.02  | 0.43  | 4.86      | 2.39    | 0.43  | 0.49     | 1.64           | 76.1     | 1.43            | 1.45                | 0.0         |
| Ángel Di María     | 67   | 56  | 16    | 25      | 0.73    | 0.28  | 0.44  | 2.39      | 1.06    | 0.27  | 0.44     | 2.91           | 73.2     | 1.33            | 0.53                | 1.0         |

| season | league           | apps | 90s | goals | assists | G+A /90 | shots /90 | SoT /90 | G/SoT | key passes /90 | fouls drawn /90 |
| ------ | ---------------- | ---- | --- | ----- | ------- | ------- | --------- | ------- | ----- | -------------- | --------------- |
| 2008   | Champions League | 1    | 1   | 0     | 0       | 0.00    | 2.40      | 0.00    | 0.00  | 1.20           | 0.00            |

| competition      | apps | goals | assists | G+A /90 | shots /90 | SoT /90 | G/SoT | key passes /90 | fouls drawn /90 |
| ---------------- | ---- | ----- | ------- | ------- | --------- | ------- | ----- | -------------- | --------------- |
| Champions League | 1    | 0     | 0       | 0.00    | 2.40      | 0.00    | 0.00  | 1.20           | 0.00            |

| club              | apps | 90s | goals | assists | G+A /90 | G /90 | shots /90 | SoT /90 | G/SoT | key passes /90 |
| ----------------- | ---- | --- | ----- | ------- | ------- | ----- | --------- | ------- | ----- | -------------- |
| Manchester United | 1    | 1   | 0     | 0       | 0.00    | 0.00  | 2.40      | 0.00    | 0.00  | 1.20           |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KRGltaXRhciBCZXJiYXRvdjogZ29hbHMgYW5kIGFzc2lzdHMgYnkgc2Vhc29uCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEyNyIgeTE9IjMxOSIgeDI9IjEyNyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNTIiIHkxPSIzMTkiIHgyPSIyNTIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzc3IiB5MT0iMzE5IiB4Mj0iMzc3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwMSIgeTE9IjMxOSIgeDI9IjUwMSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MjYiIHkxPSIzMTkiIHgyPSI2MjYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIzMTkiIHgyPSI2ODkiIHkyPSIzMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTg3IiB4Mj0iNjg5IiB5Mj0iMTg3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjU0IiB4Mj0iNjg5IiB5Mj0iNTQiLz4KPHRleHQgeD0iMzAiIHk9IjE4NyIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgdHJhbnNmb3JtPSJyb3RhdGUoMjcwLCAzMCwgMTg3KSI+CmdvYWxzIC8gYXNzaXN0cwo8L3RleHQ+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNzciIHkxPSIzMTkiIHgyPSIzNzciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIzMTkiIHgyPSI2ODkiIHkyPSIzMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTg3IiB4Mj0iNjg5IiB5Mj0iMTg3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjU0IiB4Mj0iNjg5IiB5Mj0iNTQiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDU0IDY0LDMxOSAiLz4KPHRleHQgeD0iNTUiIHk9IjMxOSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1OSwzMTkgNjQsMzE5ICIvPgo8dGV4dCB4PSI1NSIgeT0iMTg3IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoxCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU5LDE4NyA2NCwxODcgIi8+Cjx0ZXh0IHg9IjU1IiB5PSI1NCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMgo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1OSw1NCA2NCw1NCAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY1LDMyMCA2ODksMzIwICIvPgo8dGV4dCB4PSIzNzciIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMDgKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMzc3LDMyMCAzNzcsMzI1ICIvPgo8cmVjdCB4PSIyNTIiIHk9IjMxOSIgd2lkdGg9IjI0OSIgaGVpZ2h0PSIwIiBvcGFjaXR5PSIxIiBmaWxsPSJub25lIiBzdHJva2U9IiNGRjAwMDAiLz4KPHJlY3QgeD0iNDA4IiB5PSIzMTkiIHdpZHRoPSIyNDkiIGhlaWdodD0iMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPC9zdmc+)

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KRGltaXRhciBCZXJiYXRvdjogc2hvdHMgYW5kIHNob3RzIG9uIHRhcmdldCBwZXIgOTAgYnkgc2Vhc29uCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEzMSIgeTE9IjMxOSIgeDI9IjEzMSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNTUiIHkxPSIzMTkiIHgyPSIyNTUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzc5IiB5MT0iMzE5IiB4Mj0iMzc5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwMyIgeTE9IjMxOSIgeDI9IjUwMyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MjciIHkxPSIzMTkiIHgyPSI2MjciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTkiIHgyPSI2ODkiIHkyPSIzMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE2IiB4Mj0iNjg5IiB5Mj0iMzE2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxMiIgeDI9IjY4OSIgeTI9IjMxMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMDgiIHgyPSI2ODkiIHkyPSIzMDgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzA0IiB4Mj0iNjg5IiB5Mj0iMzA0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwMCIgeDI9IjY4OSIgeTI9IjMwMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTYiIHgyPSI2ODkiIHkyPSIyOTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjkyIiB4Mj0iNjg5IiB5Mj0iMjkyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI4OCIgeDI9IjY4OSIgeTI9IjI4OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODQiIHgyPSI2ODkiIHkyPSIyODQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjgxIiB4Mj0iNjg5IiB5Mj0iMjgxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3NyIgeDI9IjY4OSIgeTI9IjI3NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzMiIHgyPSI2ODkiIHkyPSIyNzMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjY5IiB4Mj0iNjg5IiB5Mj0iMjY5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2NSIgeDI9IjY4OSIgeTI9IjI2NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjEiIHgyPSI2ODkiIHkyPSIyNjEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjU3IiB4Mj0iNjg5IiB5Mj0iMjU3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI1MyIgeDI9IjY4OSIgeTI9IjI1MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNDkiIHgyPSI2ODkiIHkyPSIyNDkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQ1IiB4Mj0iNjg5IiB5Mj0iMjQ1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0MiIgeDI9IjY4OSIgeTI9IjI0MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzgiIHgyPSI2ODkiIHkyPSIyMzgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjM0IiB4Mj0iNjg5IiB5Mj0iMjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzMCIgeDI9IjY4OSIgeTI9IjIzMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjYiIHgyPSI2ODkiIHkyPSIyMjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjIyIiB4Mj0iNjg5IiB5Mj0iMjIyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxOCIgeDI9IjY4OSIgeTI9IjIxOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTQiIHgyPSI2ODkiIHkyPSIyMTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjEwIiB4Mj0iNjg5IiB5Mj0iMjEwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwNiIgeDI9IjY4OSIgeTI9IjIwNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDMiIHgyPSI2ODkiIHkyPSIyMDMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTk5IiB4Mj0iNjg5IiB5Mj0iMTk5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE5NSIgeDI9IjY4OSIgeTI9IjE5NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxOTEiIHgyPSI2ODkiIHkyPSIxOTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTg3IiB4Mj0iNjg5IiB5Mj0iMTg3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4MyIgeDI9IjY4OSIgeTI9IjE4MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzkiIHgyPSI2ODkiIHkyPSIxNzkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTc1IiB4Mj0iNjg5IiB5Mj0iMTc1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE3MSIgeDI9IjY4OSIgeTI9IjE3MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjgiIHgyPSI2ODkiIHkyPSIxNjgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTY0IiB4Mj0iNjg5IiB5Mj0iMTY0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE2MCIgeDI9IjY4OSIgeTI9IjE2MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTYiIHgyPSI2ODkiIHkyPSIxNTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTUyIiB4Mj0iNjg5IiB5Mj0iMTUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0OCIgeDI9IjY4OSIgeTI9IjE0OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDQiIHgyPSI2ODkiIHkyPSIxNDQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQwIiB4Mj0iNjg5IiB5Mj0iMTQwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzNiIgeDI9IjY4OSIgeTI9IjEzNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzIiIHgyPSI2ODkiIHkyPSIxMzIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTI5IiB4Mj0iNjg5IiB5Mj0iMTI5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyNSIgeDI9IjY4OSIgeTI9IjEyNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMjEiIHgyPSI2ODkiIHkyPSIxMjEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTE3IiB4Mj0iNjg5IiB5Mj0iMTE3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjExMyIgeDI9IjY4OSIgeTI9IjExMyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDkiIHgyPSI2ODkiIHkyPSIxMDkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTA1IiB4Mj0iNjg5IiB5Mj0iMTA1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEwMSIgeDI9IjY4OSIgeTI9IjEwMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI5NyIgeDI9IjY4OSIgeTI9Ijk3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjkzIiB4Mj0iNjg5IiB5Mj0iOTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTAiIHgyPSI2ODkiIHkyPSI5MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4NiIgeDI9IjY4OSIgeTI9Ijg2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjgyIiB4Mj0iNjg5IiB5Mj0iODIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzgiIHgyPSI2ODkiIHkyPSI3OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI3NCIgeDI9IjY4OSIgeTI9Ijc0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjcwIiB4Mj0iNjg5IiB5Mj0iNzAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjYiIHgyPSI2ODkiIHkyPSI2NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2MiIgeDI9IjY4OSIgeTI9IjYyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjU4IiB4Mj0iNjg5IiB5Mj0iNTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNTQiIHgyPSI2ODkiIHkyPSI1NCIvPgo8dGV4dCB4PSIzMCIgeT0iMTg3IiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiB0cmFuc2Zvcm09InJvdGF0ZSgyNzAsIDMwLCAxODcpIj4KcGVyIDkwCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM3OSIgeTE9IjMxOSIgeDI9IjM3OSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxOSIgeDI9IjY4OSIgeTI9IjMxOSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODEiIHgyPSI2ODkiIHkyPSIyODEiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQyIiB4Mj0iNjg5IiB5Mj0iMjQyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwMyIgeDI9IjY4OSIgeTI9IjIwMyIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjQiIHgyPSI2ODkiIHkyPSIxNjQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTI1IiB4Mj0iNjg5IiB5Mj0iMTI1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijg2IiB4Mj0iNjg5IiB5Mj0iODYiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY5LDU0IDY5LDMxOSAiLz4KPHRleHQgeD0iNjAiIHk9IjMxOSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDMxOSA2OSwzMTkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyODEiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwyODEgNjksMjgxICIvPgo8dGV4dCB4PSI2MCIgeT0iMjQyIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoxLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjQyIDY5LDI0MiAiLz4KPHRleHQgeD0iNjAiIHk9IjIwMyIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMS41CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDIwMyA2OSwyMDMgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxNjQiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxNjQgNjksMTY0ICIvPgo8dGV4dCB4PSI2MCIgeT0iMTI1IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyLjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMTI1IDY5LDEyNSAiLz4KPHRleHQgeD0iNjAiIHk9Ijg2IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgozLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsODYgNjksODYgIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI3MCwzMjAgNjg5LDMyMCAiLz4KPHRleHQgeD0iMzc5IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDA4CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM3OSwzMjAgMzc5LDMyNSAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDBGRiIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM3OSwxMzIgIi8+CjxjaXJjbGUgY3g9IjM3OSIgY3k9IjEzMiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iI0ZGMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM3OSwzMTkgIi8+CjxjaXJjbGUgY3g9IjM3OSIgY3k9IjMxOSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPC9zdmc+)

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
Ricardo Andrade Quaresma Bernardo -> player_id 19920
David Beckham -> player_id 13552
Karim Benzema -> player_id 11851
Cristiano Ronaldo dos Santos Aveiro -> player_id 11860
Ángel Fabián Di María Hernández -> player_id 12760
Carlos Alberto Tevez -> player_id 16499
Sergio Leonel Agüero del Castillo -> player_id 12622
Lionel Andrés Messi Cuccittini -> player_id 11814
Ronaldo Luíz Nazário de Lima -> player_id 13556
Daniel Andre Sturridge -> player_id 16469
Arjen Robben -> player_id 13860
Dimitar Ivanov Berbatov -> player_id 16601
player-match rows for the three players: 1460
appearance rows: 1338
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
| Ricardo Quaresma   | 2    | 2   | 2018         | 2018        | 1            | 1     | 1     | 0       |
| David Beckham      | 2    | 2   | 1999         | 2005        | 2            | 2     | 0     | 0       |
| Karim Benzema      | 54   | 47  | 2009         | 2020        | 3            | 2     | 35    | 9       |
| Cristiano Ronaldo  | 75   | 67  | 2003         | 2024        | 4            | 3     | 59    | 14      |
| Ángel Di María     | 67   | 56  | 2010         | 2024        | 4            | 3     | 16    | 25      |
| Carlos Tevez       | 2    | 2   | 2008         | 2014        | 1            | 2     | 0     | 0       |
| Kun Agüero         | 41   | 34  | 2007         | 2018        | 3            | 3     | 31    | 3       |
| Lionel Messi       | 575  | 512 | 2004         | 2024        | 4            | 4     | 495   | 219     |
| Ronaldo            | 1    | 1   | 2005         | 2005        | 1            | 1     | 0     | 0       |
| Daniel Sturridge   | 12   | 10  | 2015         | 2015        | 1            | 1     | 7     | 1       |
| Arjen Robben       | 7    | 6   | 2007         | 2015        | 3            | 2     | 3     | 1       |
| Dimitar Berbatov   | 1    | 1   | 2008         | 2008        | 1            | 1     | 0     | 0       |

| player             | apps | 90s | goals | assists | G+A /90 | G /90 | A /90 | shots /90 | SoT /90 | G/SoT | shot acc | key passes /90 | pass acc | fouls drawn /90 | fouls committed /90 | cards (Y.R) |
| ------------------ | ---- | --- | ----- | ------- | ------- | ----- | ----- | --------- | ------- | ----- | -------- | -------------- | -------- | --------------- | ------------------- | ----------- |
| Alexis Sánchez     | 101  | 86  | 40    | 17      | 0.66    | 0.46  | 0.20  | 2.67      | 1.27    | 0.36  | 0.48     | 1.56           | 77.1     | 2.89            | 1.39                | 5.0         |
| Arjen Robben       | 7    | 6   | 3     | 1       | 0.66    | 0.50  | 0.17  | 5.78      | 2.31    | 0.21  | 0.40     | 2.64           | 67.6     | 1.98            | 0.83                | 0.0         |
| Carlos Tevez       | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 2.18      | 1.09    | 0.00  | 0.50     | 0.55           | 89.5     | 1.09            | 1.09                | 0.0         |
| Cristiano Ronaldo  | 75   | 67  | 59    | 14      | 1.09    | 0.88  | 0.21  | 6.07      | 2.66    | 0.33  | 0.44     | 1.13           | 77.0     | 1.97            | 0.93                | 7.0         |
| Daniel Sturridge   | 12   | 10  | 7     | 1       | 0.79    | 0.69  | 0.10  | 4.37      | 2.18    | 0.32  | 0.50     | 0.60           | 75.8     | 1.39            | 0.10                | 0.0         |
| David Beckham      | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 0.00      | 0.00    | 0.00  | 0.00     | 0.58           | 67.2     | 2.88            | 2.31                | 1.0         |
| David Villa        | 68   | 57  | 32    | 9       | 0.72    | 0.56  | 0.16  | 3.26      | 1.71    | 0.33  | 0.52     | 0.81           | 77.4     | 1.29            | 1.16                | 0.0         |
| Dennis Bergkamp    | 24   | 20  | 4     | 6       | 0.49    | 0.20  | 0.29  | 2.06      | 1.08    | 0.18  | 0.52     | 1.81           | 77.8     | 1.62            | 1.72                | 0.0         |
| Didier Drogba      | 1    | 1   | 2     | 0       | 2.00    | 2.00  | 0.00  | 6.00      | 3.00    | 0.67  | 0.50     | 0.00           | 45.7     | 2.00            | 4.00                | 0.0         |
| Dimitar Berbatov   | 1    | 1   | 0     | 0       | 0.00    | 0.00  | 0.00  | 2.40      | 0.00    | 0.00  | 0.00     | 1.20           | 91.7     | 0.00            | 0.00                | 0.0         |
| Francesco Totti    | 10   | 8   | 5     | 2       | 0.88    | 0.63  | 0.25  | 2.64      | 1.26    | 0.50  | 0.48     | 1.51           | 75.2     | 1.26            | 0.50                | 2.0         |
| Gareth Bale        | 40   | 33  | 25    | 13      | 1.15    | 0.76  | 0.39  | 3.73      | 1.55    | 0.49  | 0.41     | 2.06           | 71.1     | 1.52            | 1.27                | 1.0         |
| Karim Benzema      | 54   | 47  | 35    | 9       | 0.94    | 0.75  | 0.19  | 3.53      | 1.80    | 0.42  | 0.51     | 1.46           | 80.5     | 0.94            | 0.83                | 0.0         |
| Kun Agüero         | 41   | 34  | 31    | 3       | 0.99    | 0.90  | 0.09  | 4.15      | 1.97    | 0.46  | 0.48     | 0.90           | 81.3     | 1.86            | 0.81                | 1.0         |
| Lionel Messi       | 575  | 512 | 495   | 219     | 1.40    | 0.97  | 0.43  | 5.14      | 2.55    | 0.38  | 0.50     | 2.45           | 81.2     | 3.34            | 0.81                | 27.0        |
| Miroslav Klose     | 21   | 17  | 7     | 4       | 0.63    | 0.40  | 0.23  | 1.49      | 0.69    | 0.58  | 0.46     | 0.63           | 68.1     | 1.20            | 1.37                | 0.0         |
| Raúl               | 7    | 6   | 2     | 0       | 0.33    | 0.33  | 0.00  | 1.33      | 0.50    | 0.67  | 0.38     | 0.17           | 79.2     | 1.33            | 2.16                | 0.0         |
| Ricardo Quaresma   | 2    | 2   | 1     | 0       | 0.64    | 0.64  | 0.00  | 1.91      | 1.28    | 0.50  | 0.67     | 1.28           | 59.2     | 0.64            | 1.28                | 0.0         |
| Ronaldo            | 1    | 1   | 0     | 0       | 0.00    | 0.00  | 0.00  | 1.00      | 1.00    | 0.00  | 1.00     | 0.00           | 80.0     | 1.00            | 2.00                | 0.0         |
| Samuel Eto'o       | 77   | 70  | 66    | 16      | 1.18    | 0.95  | 0.23  | 4.34      | 2.19    | 0.43  | 0.50     | 1.62           | 75.4     | 2.08            | 1.24                | 7.0         |
| Thierry Henry      | 98   | 84  | 63    | 16      | 0.94    | 0.75  | 0.19  | 4.23      | 2.36    | 0.32  | 0.56     | 1.51           | 69.1     | 1.78            | 1.37                | 1.0         |
| Zlatan Ibrahimović | 52   | 47  | 48    | 20      | 1.45    | 1.02  | 0.43  | 4.86      | 2.39    | 0.43  | 0.49     | 1.64           | 76.1     | 1.43            | 1.45                | 0.0         |
| Ángel Di María     | 67   | 56  | 16    | 25      | 0.73    | 0.28  | 0.44  | 2.39      | 1.06    | 0.27  | 0.44     | 2.91           | 73.2     | 1.33            | 0.53                | 1.0         |

| season | league           | apps | 90s | goals | assists | G+A /90 | shots /90 | SoT /90 | G/SoT | key passes /90 | fouls drawn /90 |
| ------ | ---------------- | ---- | --- | ----- | ------- | ------- | --------- | ------- | ----- | -------------- | --------------- |
| 2008   | Champions League | 1    | 1   | 0     | 0       | 0.00    | 2.40      | 0.00    | 0.00  | 1.20           | 0.00            |

| competition      | apps | goals | assists | G+A /90 | shots /90 | SoT /90 | G/SoT | key passes /90 | fouls drawn /90 |
| ---------------- | ---- | ----- | ------- | ------- | --------- | ------- | ----- | -------------- | --------------- |
| Champions League | 1    | 0     | 0       | 0.00    | 2.40      | 0.00    | 0.00  | 1.20           | 0.00            |

| club              | apps | 90s | goals | assists | G+A /90 | G /90 | shots /90 | SoT /90 | G/SoT | key passes /90 |
| ----------------- | ---- | --- | ----- | ------- | ------- | ----- | --------- | ------- | ----- | -------------- |
| Manchester United | 1    | 1   | 0     | 0       | 0.00    | 0.00  | 2.40      | 0.00    | 0.00  | 1.20           |

| player             | apps | G /90 | A /90 | G+A /90 | shots /90 | SoT /90 | G/SoT | shot acc | key passes /90 | pass acc | fouls drawn /90 | fouls committed /90 |
| ------------------ | ---- | ----- | ----- | ------- | --------- | ------- | ----- | -------- | -------------- | -------- | --------------- | ------------------- |
| Alexis Sánchez     | 101  | 0.46  | 0.20  | 0.66    | 2.67      | 1.27    | 0.36  | 0.48     | 1.56           | 77.1     | 2.89            | 1.39                |
| Arjen Robben       | 7    | 0.50  | 0.17  | 0.66    | 5.78      | 2.31    | 0.21  | 0.40     | 2.64           | 67.6     | 1.98            | 0.83                |
| Carlos Tevez       | 2    | 0.00  | 0.00  | 0.00    | 2.18      | 1.09    | 0.00  | 0.50     | 0.55           | 89.5     | 1.09            | 1.09                |
| Cristiano Ronaldo  | 75   | 0.88  | 0.21  | 1.09    | 6.07      | 2.66    | 0.33  | 0.44     | 1.13           | 77.0     | 1.97            | 0.93                |
| Daniel Sturridge   | 12   | 0.69  | 0.10  | 0.79    | 4.37      | 2.18    | 0.32  | 0.50     | 0.60           | 75.8     | 1.39            | 0.10                |
| David Beckham      | 2    | 0.00  | 0.00  | 0.00    | 0.00      | 0.00    | 0.00  | 0.00     | 0.58           | 67.2     | 2.88            | 2.31                |
| David Villa        | 68   | 0.56  | 0.16  | 0.72    | 3.26      | 1.71    | 0.33  | 0.52     | 0.81           | 77.4     | 1.29            | 1.16                |
| Dennis Bergkamp    | 24   | 0.20  | 0.29  | 0.49    | 2.06      | 1.08    | 0.18  | 0.52     | 1.81           | 77.8     | 1.62            | 1.72                |
| Didier Drogba      | 1    | 2.00  | 0.00  | 2.00    | 6.00      | 3.00    | 0.67  | 0.50     | 0.00           | 45.7     | 2.00            | 4.00                |
| Dimitar Berbatov   | 1    | 0.00  | 0.00  | 0.00    | 2.40      | 0.00    | 0.00  | 0.00     | 1.20           | 91.7     | 0.00            | 0.00                |
| Francesco Totti    | 10   | 0.63  | 0.25  | 0.88    | 2.64      | 1.26    | 0.50  | 0.48     | 1.51           | 75.2     | 1.26            | 0.50                |
| Gareth Bale        | 40   | 0.76  | 0.39  | 1.15    | 3.73      | 1.55    | 0.49  | 0.41     | 2.06           | 71.1     | 1.52            | 1.27                |
| Karim Benzema      | 54   | 0.75  | 0.19  | 0.94    | 3.53      | 1.80    | 0.42  | 0.51     | 1.46           | 80.5     | 0.94            | 0.83                |
| Kun Agüero         | 41   | 0.90  | 0.09  | 0.99    | 4.15      | 1.97    | 0.46  | 0.48     | 0.90           | 81.3     | 1.86            | 0.81                |
| Lionel Messi       | 575  | 0.97  | 0.43  | 1.40    | 5.14      | 2.55    | 0.38  | 0.50     | 2.45           | 81.2     | 3.34            | 0.81                |
| Miroslav Klose     | 21   | 0.40  | 0.23  | 0.63    | 1.49      | 0.69    | 0.58  | 0.46     | 0.63           | 68.1     | 1.20            | 1.37                |
| Raúl               | 7    | 0.33  | 0.00  | 0.33    | 1.33      | 0.50    | 0.67  | 0.38     | 0.17           | 79.2     | 1.33            | 2.16                |
| Ricardo Quaresma   | 2    | 0.64  | 0.00  | 0.64    | 1.91      | 1.28    | 0.50  | 0.67     | 1.28           | 59.2     | 0.64            | 1.28                |
| Ronaldo            | 1    | 0.00  | 0.00  | 0.00    | 1.00      | 1.00    | 0.00  | 1.00     | 0.00           | 80.0     | 1.00            | 2.00                |
| Samuel Eto'o       | 77   | 0.95  | 0.23  | 1.18    | 4.34      | 2.19    | 0.43  | 0.50     | 1.62           | 75.4     | 2.08            | 1.24                |
| Thierry Henry      | 98   | 0.75  | 0.19  | 0.94    | 4.23      | 2.36    | 0.32  | 0.56     | 1.51           | 69.1     | 1.78            | 1.37                |
| Zlatan Ibrahimović | 52   | 1.02  | 0.43  | 1.45    | 4.86      | 2.39    | 0.43  | 0.49     | 1.64           | 76.1     | 1.43            | 1.45                |
| Ángel Di María     | 67   | 0.28  | 0.44  | 0.73    | 2.39      | 1.06    | 0.27  | 0.44     | 2.91           | 73.2     | 1.33            | 0.53                |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KRGltaXRhciBCZXJiYXRvdjogZ29hbHMgYW5kIGFzc2lzdHMgYnkgc2Vhc29uCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEyNyIgeTE9IjMxOSIgeDI9IjEyNyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNTIiIHkxPSIzMTkiIHgyPSIyNTIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzc3IiB5MT0iMzE5IiB4Mj0iMzc3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwMSIgeTE9IjMxOSIgeDI9IjUwMSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MjYiIHkxPSIzMTkiIHgyPSI2MjYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIzMTkiIHgyPSI2ODkiIHkyPSIzMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTg3IiB4Mj0iNjg5IiB5Mj0iMTg3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjU0IiB4Mj0iNjg5IiB5Mj0iNTQiLz4KPHRleHQgeD0iMzAiIHk9IjE4NyIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgdHJhbnNmb3JtPSJyb3RhdGUoMjcwLCAzMCwgMTg3KSI+CmdvYWxzIC8gYXNzaXN0cwo8L3RleHQ+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNzciIHkxPSIzMTkiIHgyPSIzNzciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIzMTkiIHgyPSI2ODkiIHkyPSIzMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTg3IiB4Mj0iNjg5IiB5Mj0iMTg3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjU0IiB4Mj0iNjg5IiB5Mj0iNTQiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDU0IDY0LDMxOSAiLz4KPHRleHQgeD0iNTUiIHk9IjMxOSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1OSwzMTkgNjQsMzE5ICIvPgo8dGV4dCB4PSI1NSIgeT0iMTg3IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoxCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU5LDE4NyA2NCwxODcgIi8+Cjx0ZXh0IHg9IjU1IiB5PSI1NCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMgo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1OSw1NCA2NCw1NCAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY1LDMyMCA2ODksMzIwICIvPgo8dGV4dCB4PSIzNzciIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMDgKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMzc3LDMyMCAzNzcsMzI1ICIvPgo8cmVjdCB4PSIyNTIiIHk9IjMxOSIgd2lkdGg9IjI0OSIgaGVpZ2h0PSIwIiBvcGFjaXR5PSIxIiBmaWxsPSJub25lIiBzdHJva2U9IiNGRjAwMDAiLz4KPHJlY3QgeD0iNDA4IiB5PSIzMTkiIHdpZHRoPSIyNDkiIGhlaWdodD0iMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPC9zdmc+)

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KRGltaXRhciBCZXJiYXRvdjogc2hvdHMgYW5kIHNob3RzIG9uIHRhcmdldCBwZXIgOTAgYnkgc2Vhc29uCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEzMSIgeTE9IjMxOSIgeDI9IjEzMSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNTUiIHkxPSIzMTkiIHgyPSIyNTUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzc5IiB5MT0iMzE5IiB4Mj0iMzc5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwMyIgeTE9IjMxOSIgeDI9IjUwMyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MjciIHkxPSIzMTkiIHgyPSI2MjciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTkiIHgyPSI2ODkiIHkyPSIzMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE2IiB4Mj0iNjg5IiB5Mj0iMzE2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxMiIgeDI9IjY4OSIgeTI9IjMxMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMDgiIHgyPSI2ODkiIHkyPSIzMDgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzA0IiB4Mj0iNjg5IiB5Mj0iMzA0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwMCIgeDI9IjY4OSIgeTI9IjMwMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTYiIHgyPSI2ODkiIHkyPSIyOTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjkyIiB4Mj0iNjg5IiB5Mj0iMjkyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI4OCIgeDI9IjY4OSIgeTI9IjI4OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODQiIHgyPSI2ODkiIHkyPSIyODQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjgxIiB4Mj0iNjg5IiB5Mj0iMjgxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3NyIgeDI9IjY4OSIgeTI9IjI3NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzMiIHgyPSI2ODkiIHkyPSIyNzMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjY5IiB4Mj0iNjg5IiB5Mj0iMjY5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2NSIgeDI9IjY4OSIgeTI9IjI2NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjEiIHgyPSI2ODkiIHkyPSIyNjEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjU3IiB4Mj0iNjg5IiB5Mj0iMjU3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI1MyIgeDI9IjY4OSIgeTI9IjI1MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNDkiIHgyPSI2ODkiIHkyPSIyNDkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQ1IiB4Mj0iNjg5IiB5Mj0iMjQ1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0MiIgeDI9IjY4OSIgeTI9IjI0MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzgiIHgyPSI2ODkiIHkyPSIyMzgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjM0IiB4Mj0iNjg5IiB5Mj0iMjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzMCIgeDI9IjY4OSIgeTI9IjIzMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjYiIHgyPSI2ODkiIHkyPSIyMjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjIyIiB4Mj0iNjg5IiB5Mj0iMjIyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxOCIgeDI9IjY4OSIgeTI9IjIxOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTQiIHgyPSI2ODkiIHkyPSIyMTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjEwIiB4Mj0iNjg5IiB5Mj0iMjEwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwNiIgeDI9IjY4OSIgeTI9IjIwNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDMiIHgyPSI2ODkiIHkyPSIyMDMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTk5IiB4Mj0iNjg5IiB5Mj0iMTk5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE5NSIgeDI9IjY4OSIgeTI9IjE5NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxOTEiIHgyPSI2ODkiIHkyPSIxOTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTg3IiB4Mj0iNjg5IiB5Mj0iMTg3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4MyIgeDI9IjY4OSIgeTI9IjE4MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzkiIHgyPSI2ODkiIHkyPSIxNzkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTc1IiB4Mj0iNjg5IiB5Mj0iMTc1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE3MSIgeDI9IjY4OSIgeTI9IjE3MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjgiIHgyPSI2ODkiIHkyPSIxNjgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTY0IiB4Mj0iNjg5IiB5Mj0iMTY0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE2MCIgeDI9IjY4OSIgeTI9IjE2MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTYiIHgyPSI2ODkiIHkyPSIxNTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTUyIiB4Mj0iNjg5IiB5Mj0iMTUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0OCIgeDI9IjY4OSIgeTI9IjE0OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDQiIHgyPSI2ODkiIHkyPSIxNDQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQwIiB4Mj0iNjg5IiB5Mj0iMTQwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzNiIgeDI9IjY4OSIgeTI9IjEzNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzIiIHgyPSI2ODkiIHkyPSIxMzIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTI5IiB4Mj0iNjg5IiB5Mj0iMTI5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyNSIgeDI9IjY4OSIgeTI9IjEyNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMjEiIHgyPSI2ODkiIHkyPSIxMjEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTE3IiB4Mj0iNjg5IiB5Mj0iMTE3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjExMyIgeDI9IjY4OSIgeTI9IjExMyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDkiIHgyPSI2ODkiIHkyPSIxMDkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTA1IiB4Mj0iNjg5IiB5Mj0iMTA1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEwMSIgeDI9IjY4OSIgeTI9IjEwMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI5NyIgeDI9IjY4OSIgeTI9Ijk3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjkzIiB4Mj0iNjg5IiB5Mj0iOTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTAiIHgyPSI2ODkiIHkyPSI5MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4NiIgeDI9IjY4OSIgeTI9Ijg2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjgyIiB4Mj0iNjg5IiB5Mj0iODIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzgiIHgyPSI2ODkiIHkyPSI3OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI3NCIgeDI9IjY4OSIgeTI9Ijc0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjcwIiB4Mj0iNjg5IiB5Mj0iNzAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjYiIHgyPSI2ODkiIHkyPSI2NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2MiIgeDI9IjY4OSIgeTI9IjYyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjU4IiB4Mj0iNjg5IiB5Mj0iNTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNTQiIHgyPSI2ODkiIHkyPSI1NCIvPgo8dGV4dCB4PSIzMCIgeT0iMTg3IiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiB0cmFuc2Zvcm09InJvdGF0ZSgyNzAsIDMwLCAxODcpIj4KcGVyIDkwCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM3OSIgeTE9IjMxOSIgeDI9IjM3OSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxOSIgeDI9IjY4OSIgeTI9IjMxOSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODEiIHgyPSI2ODkiIHkyPSIyODEiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQyIiB4Mj0iNjg5IiB5Mj0iMjQyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwMyIgeDI9IjY4OSIgeTI9IjIwMyIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjQiIHgyPSI2ODkiIHkyPSIxNjQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTI1IiB4Mj0iNjg5IiB5Mj0iMTI1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijg2IiB4Mj0iNjg5IiB5Mj0iODYiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY5LDU0IDY5LDMxOSAiLz4KPHRleHQgeD0iNjAiIHk9IjMxOSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDMxOSA2OSwzMTkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyODEiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwyODEgNjksMjgxICIvPgo8dGV4dCB4PSI2MCIgeT0iMjQyIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoxLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjQyIDY5LDI0MiAiLz4KPHRleHQgeD0iNjAiIHk9IjIwMyIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMS41CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDIwMyA2OSwyMDMgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxNjQiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxNjQgNjksMTY0ICIvPgo8dGV4dCB4PSI2MCIgeT0iMTI1IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyLjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMTI1IDY5LDEyNSAiLz4KPHRleHQgeD0iNjAiIHk9Ijg2IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgozLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsODYgNjksODYgIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI3MCwzMjAgNjg5LDMyMCAiLz4KPHRleHQgeD0iMzc5IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDA4CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM3OSwzMjAgMzc5LDMyNSAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDBGRiIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM3OSwxMzIgIi8+CjxjaXJjbGUgY3g9IjM3OSIgY3k9IjEzMiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iI0ZGMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM3OSwzMTkgIi8+CjxjaXJjbGUgY3g9IjM3OSIgY3k9IjMxOSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPC9zdmc+)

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
Ricardo Andrade Quaresma Bernardo -> player_id 19920
David Beckham -> player_id 13552
Karim Benzema -> player_id 11851
Cristiano Ronaldo dos Santos Aveiro -> player_id 11860
Ángel Fabián Di María Hernández -> player_id 12760
Carlos Alberto Tevez -> player_id 16499
Sergio Leonel Agüero del Castillo -> player_id 12622
Lionel Andrés Messi Cuccittini -> player_id 11814
Ronaldo Luíz Nazário de Lima -> player_id 13556
Daniel Andre Sturridge -> player_id 16469
Arjen Robben -> player_id 13860
Dimitar Ivanov Berbatov -> player_id 16601
player-match rows for the three players: 1460
appearance rows: 1338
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
| Ricardo Quaresma   | 2    | 2   | 2018         | 2018        | 1            | 1     | 1     | 0       |
| David Beckham      | 2    | 2   | 1999         | 2005        | 2            | 2     | 0     | 0       |
| Karim Benzema      | 54   | 47  | 2009         | 2020        | 3            | 2     | 35    | 9       |
| Cristiano Ronaldo  | 75   | 67  | 2003         | 2024        | 4            | 3     | 59    | 14      |
| Ángel Di María     | 67   | 56  | 2010         | 2024        | 4            | 3     | 16    | 25      |
| Carlos Tevez       | 2    | 2   | 2008         | 2014        | 1            | 2     | 0     | 0       |
| Kun Agüero         | 41   | 34  | 2007         | 2018        | 3            | 3     | 31    | 3       |
| Lionel Messi       | 575  | 512 | 2004         | 2024        | 4            | 4     | 495   | 219     |
| Ronaldo            | 1    | 1   | 2005         | 2005        | 1            | 1     | 0     | 0       |
| Daniel Sturridge   | 12   | 10  | 2015         | 2015        | 1            | 1     | 7     | 1       |
| Arjen Robben       | 7    | 6   | 2007         | 2015        | 3            | 2     | 3     | 1       |
| Dimitar Berbatov   | 1    | 1   | 2008         | 2008        | 1            | 1     | 0     | 0       |

| player             | apps | 90s | goals | assists | G+A /90 | G /90 | A /90 | shots /90 | SoT /90 | G/SoT | shot acc | key passes /90 | pass acc | fouls drawn /90 | fouls committed /90 | cards (Y.R) |
| ------------------ | ---- | --- | ----- | ------- | ------- | ----- | ----- | --------- | ------- | ----- | -------- | -------------- | -------- | --------------- | ------------------- | ----------- |
| Alexis Sánchez     | 101  | 86  | 40    | 17      | 0.66    | 0.46  | 0.20  | 2.67      | 1.27    | 0.36  | 0.48     | 1.56           | 77.1     | 2.89            | 1.39                | 5.0         |
| Arjen Robben       | 7    | 6   | 3     | 1       | 0.66    | 0.50  | 0.17  | 5.78      | 2.31    | 0.21  | 0.40     | 2.64           | 67.6     | 1.98            | 0.83                | 0.0         |
| Carlos Tevez       | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 2.18      | 1.09    | 0.00  | 0.50     | 0.55           | 89.5     | 1.09            | 1.09                | 0.0         |
| Cristiano Ronaldo  | 75   | 67  | 59    | 14      | 1.09    | 0.88  | 0.21  | 6.07      | 2.66    | 0.33  | 0.44     | 1.13           | 77.0     | 1.97            | 0.93                | 7.0         |
| Daniel Sturridge   | 12   | 10  | 7     | 1       | 0.79    | 0.69  | 0.10  | 4.37      | 2.18    | 0.32  | 0.50     | 0.60           | 75.8     | 1.39            | 0.10                | 0.0         |
| David Beckham      | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 0.00      | 0.00    | 0.00  | 0.00     | 0.58           | 67.2     | 2.88            | 2.31                | 1.0         |
| David Villa        | 68   | 57  | 32    | 9       | 0.72    | 0.56  | 0.16  | 3.26      | 1.71    | 0.33  | 0.52     | 0.81           | 77.4     | 1.29            | 1.16                | 0.0         |
| Dennis Bergkamp    | 24   | 20  | 4     | 6       | 0.49    | 0.20  | 0.29  | 2.06      | 1.08    | 0.18  | 0.52     | 1.81           | 77.8     | 1.62            | 1.72                | 0.0         |
| Didier Drogba      | 1    | 1   | 2     | 0       | 2.00    | 2.00  | 0.00  | 6.00      | 3.00    | 0.67  | 0.50     | 0.00           | 45.7     | 2.00            | 4.00                | 0.0         |
| Dimitar Berbatov   | 1    | 1   | 0     | 0       | 0.00    | 0.00  | 0.00  | 2.40      | 0.00    | 0.00  | 0.00     | 1.20           | 91.7     | 0.00            | 0.00                | 0.0         |
| Francesco Totti    | 10   | 8   | 5     | 2       | 0.88    | 0.63  | 0.25  | 2.64      | 1.26    | 0.50  | 0.48     | 1.51           | 75.2     | 1.26            | 0.50                | 2.0         |
| Gareth Bale        | 40   | 33  | 25    | 13      | 1.15    | 0.76  | 0.39  | 3.73      | 1.55    | 0.49  | 0.41     | 2.06           | 71.1     | 1.52            | 1.27                | 1.0         |
| Karim Benzema      | 54   | 47  | 35    | 9       | 0.94    | 0.75  | 0.19  | 3.53      | 1.80    | 0.42  | 0.51     | 1.46           | 80.5     | 0.94            | 0.83                | 0.0         |
| Kun Agüero         | 41   | 34  | 31    | 3       | 0.99    | 0.90  | 0.09  | 4.15      | 1.97    | 0.46  | 0.48     | 0.90           | 81.3     | 1.86            | 0.81                | 1.0         |
| Lionel Messi       | 575  | 512 | 495   | 219     | 1.40    | 0.97  | 0.43  | 5.14      | 2.55    | 0.38  | 0.50     | 2.45           | 81.2     | 3.34            | 0.81                | 27.0        |
| Miroslav Klose     | 21   | 17  | 7     | 4       | 0.63    | 0.40  | 0.23  | 1.49      | 0.69    | 0.58  | 0.46     | 0.63           | 68.1     | 1.20            | 1.37                | 0.0         |
| Raúl               | 7    | 6   | 2     | 0       | 0.33    | 0.33  | 0.00  | 1.33      | 0.50    | 0.67  | 0.38     | 0.17           | 79.2     | 1.33            | 2.16                | 0.0         |
| Ricardo Quaresma   | 2    | 2   | 1     | 0       | 0.64    | 0.64  | 0.00  | 1.91      | 1.28    | 0.50  | 0.67     | 1.28           | 59.2     | 0.64            | 1.28                | 0.0         |
| Ronaldo            | 1    | 1   | 0     | 0       | 0.00    | 0.00  | 0.00  | 1.00      | 1.00    | 0.00  | 1.00     | 0.00           | 80.0     | 1.00            | 2.00                | 0.0         |
| Samuel Eto'o       | 77   | 70  | 66    | 16      | 1.18    | 0.95  | 0.23  | 4.34      | 2.19    | 0.43  | 0.50     | 1.62           | 75.4     | 2.08            | 1.24                | 7.0         |
| Thierry Henry      | 98   | 84  | 63    | 16      | 0.94    | 0.75  | 0.19  | 4.23      | 2.36    | 0.32  | 0.56     | 1.51           | 69.1     | 1.78            | 1.37                | 1.0         |
| Zlatan Ibrahimović | 52   | 47  | 48    | 20      | 1.45    | 1.02  | 0.43  | 4.86      | 2.39    | 0.43  | 0.49     | 1.64           | 76.1     | 1.43            | 1.45                | 0.0         |
| Ángel Di María     | 67   | 56  | 16    | 25      | 0.73    | 0.28  | 0.44  | 2.39      | 1.06    | 0.27  | 0.44     | 2.91           | 73.2     | 1.33            | 0.53                | 1.0         |

| season | league           | apps | 90s | goals | assists | G+A /90 | shots /90 | SoT /90 | G/SoT | key passes /90 | fouls drawn /90 |
| ------ | ---------------- | ---- | --- | ----- | ------- | ------- | --------- | ------- | ----- | -------------- | --------------- |
| 2008   | Champions League | 1    | 1   | 0     | 0       | 0.00    | 2.40      | 0.00    | 0.00  | 1.20           | 0.00            |

| competition      | apps | goals | assists | G+A /90 | shots /90 | SoT /90 | G/SoT | key passes /90 | fouls drawn /90 |
| ---------------- | ---- | ----- | ------- | ------- | --------- | ------- | ----- | -------------- | --------------- |
| Champions League | 1    | 0     | 0       | 0.00    | 2.40      | 0.00    | 0.00  | 1.20           | 0.00            |

| club              | apps | 90s | goals | assists | G+A /90 | G /90 | shots /90 | SoT /90 | G/SoT | key passes /90 |
| ----------------- | ---- | --- | ----- | ------- | ------- | ----- | --------- | ------- | ----- | -------------- |
| Manchester United | 1    | 1   | 0     | 0       | 0.00    | 0.00  | 2.40      | 0.00    | 0.00  | 1.20           |

| player             | apps | G /90 | A /90 | G+A /90 | shots /90 | SoT /90 | G/SoT | shot acc | key passes /90 | pass acc | fouls drawn /90 | fouls committed /90 |
| ------------------ | ---- | ----- | ----- | ------- | --------- | ------- | ----- | -------- | -------------- | -------- | --------------- | ------------------- |
| Alexis Sánchez     | 101  | 0.46  | 0.20  | 0.66    | 2.67      | 1.27    | 0.36  | 0.48     | 1.56           | 77.1     | 2.89            | 1.39                |
| Arjen Robben       | 7    | 0.50  | 0.17  | 0.66    | 5.78      | 2.31    | 0.21  | 0.40     | 2.64           | 67.6     | 1.98            | 0.83                |
| Carlos Tevez       | 2    | 0.00  | 0.00  | 0.00    | 2.18      | 1.09    | 0.00  | 0.50     | 0.55           | 89.5     | 1.09            | 1.09                |
| Cristiano Ronaldo  | 75   | 0.88  | 0.21  | 1.09    | 6.07      | 2.66    | 0.33  | 0.44     | 1.13           | 77.0     | 1.97            | 0.93                |
| Daniel Sturridge   | 12   | 0.69  | 0.10  | 0.79    | 4.37      | 2.18    | 0.32  | 0.50     | 0.60           | 75.8     | 1.39            | 0.10                |
| David Beckham      | 2    | 0.00  | 0.00  | 0.00    | 0.00      | 0.00    | 0.00  | 0.00     | 0.58           | 67.2     | 2.88            | 2.31                |
| David Villa        | 68   | 0.56  | 0.16  | 0.72    | 3.26      | 1.71    | 0.33  | 0.52     | 0.81           | 77.4     | 1.29            | 1.16                |
| Dennis Bergkamp    | 24   | 0.20  | 0.29  | 0.49    | 2.06      | 1.08    | 0.18  | 0.52     | 1.81           | 77.8     | 1.62            | 1.72                |
| Didier Drogba      | 1    | 2.00  | 0.00  | 2.00    | 6.00      | 3.00    | 0.67  | 0.50     | 0.00           | 45.7     | 2.00            | 4.00                |
| Dimitar Berbatov   | 1    | 0.00  | 0.00  | 0.00    | 2.40      | 0.00    | 0.00  | 0.00     | 1.20           | 91.7     | 0.00            | 0.00                |
| Francesco Totti    | 10   | 0.63  | 0.25  | 0.88    | 2.64      | 1.26    | 0.50  | 0.48     | 1.51           | 75.2     | 1.26            | 0.50                |
| Gareth Bale        | 40   | 0.76  | 0.39  | 1.15    | 3.73      | 1.55    | 0.49  | 0.41     | 2.06           | 71.1     | 1.52            | 1.27                |
| Karim Benzema      | 54   | 0.75  | 0.19  | 0.94    | 3.53      | 1.80    | 0.42  | 0.51     | 1.46           | 80.5     | 0.94            | 0.83                |
| Kun Agüero         | 41   | 0.90  | 0.09  | 0.99    | 4.15      | 1.97    | 0.46  | 0.48     | 0.90           | 81.3     | 1.86            | 0.81                |
| Lionel Messi       | 575  | 0.97  | 0.43  | 1.40    | 5.14      | 2.55    | 0.38  | 0.50     | 2.45           | 81.2     | 3.34            | 0.81                |
| Miroslav Klose     | 21   | 0.40  | 0.23  | 0.63    | 1.49      | 0.69    | 0.58  | 0.46     | 0.63           | 68.1     | 1.20            | 1.37                |
| Raúl               | 7    | 0.33  | 0.00  | 0.33    | 1.33      | 0.50    | 0.67  | 0.38     | 0.17           | 79.2     | 1.33            | 2.16                |
| Ricardo Quaresma   | 2    | 0.64  | 0.00  | 0.64    | 1.91      | 1.28    | 0.50  | 0.67     | 1.28           | 59.2     | 0.64            | 1.28                |
| Ronaldo            | 1    | 0.00  | 0.00  | 0.00    | 1.00      | 1.00    | 0.00  | 1.00     | 0.00           | 80.0     | 1.00            | 2.00                |
| Samuel Eto'o       | 77   | 0.95  | 0.23  | 1.18    | 4.34      | 2.19    | 0.43  | 0.50     | 1.62           | 75.4     | 2.08            | 1.24                |
| Thierry Henry      | 98   | 0.75  | 0.19  | 0.94    | 4.23      | 2.36    | 0.32  | 0.56     | 1.51           | 69.1     | 1.78            | 1.37                |
| Zlatan Ibrahimović | 52   | 1.02  | 0.43  | 1.45    | 4.86      | 2.39    | 0.43  | 0.49     | 1.64           | 76.1     | 1.43            | 1.45                |
| Ángel Di María     | 67   | 0.28  | 0.44  | 0.73    | 2.39      | 1.06    | 0.27  | 0.44     | 2.91           | 73.2     | 1.33            | 0.53                |

| player             | apps | G+A /90 | striker avg /90 | diff  |
| ------------------ | ---- | ------- | --------------- | ----- |
| Alexis Sánchez     | 101  | 0.66    | 0.75            | -0.09 |
| Arjen Robben       | 7    | 0.66    | 0.65            | +0.01 |
| Carlos Tevez       | 2    | 0.00    | 0.31            | -0.31 |
| Cristiano Ronaldo  | 75   | 1.09    | 0.53            | +0.56 |
| Daniel Sturridge   | 12   | 0.79    | 0.47            | +0.32 |
| David Beckham      | 2    | 0.00    | 0.67            | -0.67 |
| David Villa        | 68   | 0.72    | 0.85            | -0.13 |
| Dennis Bergkamp    | 24   | 0.49    | 0.49            | -0.00 |
| Didier Drogba      | 1    | 2.00    | 1.35            | +0.65 |
| Dimitar Berbatov   | 1    | 0.00    | 0.28            | -0.28 |
| Francesco Totti    | 10   | 0.88    | 0.38            | +0.50 |
| Gareth Bale        | 40   | 1.15    | 0.54            | +0.61 |
| Karim Benzema      | 54   | 0.94    | 0.61            | +0.33 |
| Kun Agüero         | 41   | 0.99    | 0.51            | +0.48 |
| Lionel Messi       | 575  | 1.40    | 0.72            | +0.68 |
| Miroslav Klose     | 21   | 0.63    | 0.39            | +0.24 |
| Raúl               | 7    | 0.33    | 0.61            | -0.28 |
| Ricardo Quaresma   | 2    | 0.64    | 0.33            | +0.31 |
| Ronaldo            | 1    | 0.00    | 0.33            | -0.33 |
| Samuel Eto'o       | 77   | 1.18    | 0.54            | +0.64 |
| Thierry Henry      | 98   | 0.94    | 0.61            | +0.33 |
| Zlatan Ibrahimović | 52   | 1.45    | 0.56            | +0.89 |
| Ángel Di María     | 67   | 0.73    | 0.47            | +0.26 |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KRGltaXRhciBCZXJiYXRvdjogZ29hbHMgYW5kIGFzc2lzdHMgYnkgc2Vhc29uCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEyNyIgeTE9IjMxOSIgeDI9IjEyNyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNTIiIHkxPSIzMTkiIHgyPSIyNTIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzc3IiB5MT0iMzE5IiB4Mj0iMzc3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwMSIgeTE9IjMxOSIgeDI9IjUwMSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MjYiIHkxPSIzMTkiIHgyPSI2MjYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIzMTkiIHgyPSI2ODkiIHkyPSIzMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTg3IiB4Mj0iNjg5IiB5Mj0iMTg3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjU0IiB4Mj0iNjg5IiB5Mj0iNTQiLz4KPHRleHQgeD0iMzAiIHk9IjE4NyIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgdHJhbnNmb3JtPSJyb3RhdGUoMjcwLCAzMCwgMTg3KSI+CmdvYWxzIC8gYXNzaXN0cwo8L3RleHQ+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNzciIHkxPSIzMTkiIHgyPSIzNzciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIzMTkiIHgyPSI2ODkiIHkyPSIzMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTg3IiB4Mj0iNjg5IiB5Mj0iMTg3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjU0IiB4Mj0iNjg5IiB5Mj0iNTQiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDU0IDY0LDMxOSAiLz4KPHRleHQgeD0iNTUiIHk9IjMxOSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1OSwzMTkgNjQsMzE5ICIvPgo8dGV4dCB4PSI1NSIgeT0iMTg3IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoxCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU5LDE4NyA2NCwxODcgIi8+Cjx0ZXh0IHg9IjU1IiB5PSI1NCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMgo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1OSw1NCA2NCw1NCAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY1LDMyMCA2ODksMzIwICIvPgo8dGV4dCB4PSIzNzciIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMDgKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMzc3LDMyMCAzNzcsMzI1ICIvPgo8cmVjdCB4PSIyNTIiIHk9IjMxOSIgd2lkdGg9IjI0OSIgaGVpZ2h0PSIwIiBvcGFjaXR5PSIxIiBmaWxsPSJub25lIiBzdHJva2U9IiNGRjAwMDAiLz4KPHJlY3QgeD0iNDA4IiB5PSIzMTkiIHdpZHRoPSIyNDkiIGhlaWdodD0iMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPC9zdmc+)

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KRGltaXRhciBCZXJiYXRvdjogc2hvdHMgYW5kIHNob3RzIG9uIHRhcmdldCBwZXIgOTAgYnkgc2Vhc29uCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEzMSIgeTE9IjMxOSIgeDI9IjEzMSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNTUiIHkxPSIzMTkiIHgyPSIyNTUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzc5IiB5MT0iMzE5IiB4Mj0iMzc5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwMyIgeTE9IjMxOSIgeDI9IjUwMyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MjciIHkxPSIzMTkiIHgyPSI2MjciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTkiIHgyPSI2ODkiIHkyPSIzMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE2IiB4Mj0iNjg5IiB5Mj0iMzE2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxMiIgeDI9IjY4OSIgeTI9IjMxMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMDgiIHgyPSI2ODkiIHkyPSIzMDgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzA0IiB4Mj0iNjg5IiB5Mj0iMzA0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwMCIgeDI9IjY4OSIgeTI9IjMwMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTYiIHgyPSI2ODkiIHkyPSIyOTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjkyIiB4Mj0iNjg5IiB5Mj0iMjkyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI4OCIgeDI9IjY4OSIgeTI9IjI4OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODQiIHgyPSI2ODkiIHkyPSIyODQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjgxIiB4Mj0iNjg5IiB5Mj0iMjgxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3NyIgeDI9IjY4OSIgeTI9IjI3NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzMiIHgyPSI2ODkiIHkyPSIyNzMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjY5IiB4Mj0iNjg5IiB5Mj0iMjY5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2NSIgeDI9IjY4OSIgeTI9IjI2NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjEiIHgyPSI2ODkiIHkyPSIyNjEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjU3IiB4Mj0iNjg5IiB5Mj0iMjU3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI1MyIgeDI9IjY4OSIgeTI9IjI1MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNDkiIHgyPSI2ODkiIHkyPSIyNDkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQ1IiB4Mj0iNjg5IiB5Mj0iMjQ1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0MiIgeDI9IjY4OSIgeTI9IjI0MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzgiIHgyPSI2ODkiIHkyPSIyMzgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjM0IiB4Mj0iNjg5IiB5Mj0iMjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzMCIgeDI9IjY4OSIgeTI9IjIzMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjYiIHgyPSI2ODkiIHkyPSIyMjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjIyIiB4Mj0iNjg5IiB5Mj0iMjIyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxOCIgeDI9IjY4OSIgeTI9IjIxOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTQiIHgyPSI2ODkiIHkyPSIyMTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjEwIiB4Mj0iNjg5IiB5Mj0iMjEwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwNiIgeDI9IjY4OSIgeTI9IjIwNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDMiIHgyPSI2ODkiIHkyPSIyMDMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTk5IiB4Mj0iNjg5IiB5Mj0iMTk5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE5NSIgeDI9IjY4OSIgeTI9IjE5NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxOTEiIHgyPSI2ODkiIHkyPSIxOTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTg3IiB4Mj0iNjg5IiB5Mj0iMTg3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4MyIgeDI9IjY4OSIgeTI9IjE4MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzkiIHgyPSI2ODkiIHkyPSIxNzkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTc1IiB4Mj0iNjg5IiB5Mj0iMTc1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE3MSIgeDI9IjY4OSIgeTI9IjE3MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjgiIHgyPSI2ODkiIHkyPSIxNjgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTY0IiB4Mj0iNjg5IiB5Mj0iMTY0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE2MCIgeDI9IjY4OSIgeTI9IjE2MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTYiIHgyPSI2ODkiIHkyPSIxNTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTUyIiB4Mj0iNjg5IiB5Mj0iMTUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0OCIgeDI9IjY4OSIgeTI9IjE0OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDQiIHgyPSI2ODkiIHkyPSIxNDQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQwIiB4Mj0iNjg5IiB5Mj0iMTQwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzNiIgeDI9IjY4OSIgeTI9IjEzNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzIiIHgyPSI2ODkiIHkyPSIxMzIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTI5IiB4Mj0iNjg5IiB5Mj0iMTI5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyNSIgeDI9IjY4OSIgeTI9IjEyNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMjEiIHgyPSI2ODkiIHkyPSIxMjEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTE3IiB4Mj0iNjg5IiB5Mj0iMTE3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjExMyIgeDI9IjY4OSIgeTI9IjExMyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDkiIHgyPSI2ODkiIHkyPSIxMDkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTA1IiB4Mj0iNjg5IiB5Mj0iMTA1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEwMSIgeDI9IjY4OSIgeTI9IjEwMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI5NyIgeDI9IjY4OSIgeTI9Ijk3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjkzIiB4Mj0iNjg5IiB5Mj0iOTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTAiIHgyPSI2ODkiIHkyPSI5MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4NiIgeDI9IjY4OSIgeTI9Ijg2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjgyIiB4Mj0iNjg5IiB5Mj0iODIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzgiIHgyPSI2ODkiIHkyPSI3OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI3NCIgeDI9IjY4OSIgeTI9Ijc0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjcwIiB4Mj0iNjg5IiB5Mj0iNzAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjYiIHgyPSI2ODkiIHkyPSI2NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2MiIgeDI9IjY4OSIgeTI9IjYyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjU4IiB4Mj0iNjg5IiB5Mj0iNTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNTQiIHgyPSI2ODkiIHkyPSI1NCIvPgo8dGV4dCB4PSIzMCIgeT0iMTg3IiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiB0cmFuc2Zvcm09InJvdGF0ZSgyNzAsIDMwLCAxODcpIj4KcGVyIDkwCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM3OSIgeTE9IjMxOSIgeDI9IjM3OSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxOSIgeDI9IjY4OSIgeTI9IjMxOSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODEiIHgyPSI2ODkiIHkyPSIyODEiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQyIiB4Mj0iNjg5IiB5Mj0iMjQyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwMyIgeDI9IjY4OSIgeTI9IjIwMyIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjQiIHgyPSI2ODkiIHkyPSIxNjQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTI1IiB4Mj0iNjg5IiB5Mj0iMTI1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijg2IiB4Mj0iNjg5IiB5Mj0iODYiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY5LDU0IDY5LDMxOSAiLz4KPHRleHQgeD0iNjAiIHk9IjMxOSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDMxOSA2OSwzMTkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyODEiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwyODEgNjksMjgxICIvPgo8dGV4dCB4PSI2MCIgeT0iMjQyIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoxLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjQyIDY5LDI0MiAiLz4KPHRleHQgeD0iNjAiIHk9IjIwMyIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMS41CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDIwMyA2OSwyMDMgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxNjQiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxNjQgNjksMTY0ICIvPgo8dGV4dCB4PSI2MCIgeT0iMTI1IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyLjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMTI1IDY5LDEyNSAiLz4KPHRleHQgeD0iNjAiIHk9Ijg2IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgozLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsODYgNjksODYgIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI3MCwzMjAgNjg5LDMyMCAiLz4KPHRleHQgeD0iMzc5IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDA4CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM3OSwzMjAgMzc5LDMyNSAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDBGRiIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM3OSwxMzIgIi8+CjxjaXJjbGUgY3g9IjM3OSIgY3k9IjEzMiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iI0ZGMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM3OSwzMTkgIi8+CjxjaXJjbGUgY3g9IjM3OSIgY3k9IjMxOSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPC9zdmc+)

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
Ricardo Andrade Quaresma Bernardo -> player_id 19920
David Beckham -> player_id 13552
Karim Benzema -> player_id 11851
Cristiano Ronaldo dos Santos Aveiro -> player_id 11860
Ángel Fabián Di María Hernández -> player_id 12760
Carlos Alberto Tevez -> player_id 16499
Sergio Leonel Agüero del Castillo -> player_id 12622
Lionel Andrés Messi Cuccittini -> player_id 11814
Ronaldo Luíz Nazário de Lima -> player_id 13556
Daniel Andre Sturridge -> player_id 16469
Arjen Robben -> player_id 13860
Dimitar Ivanov Berbatov -> player_id 16601
player-match rows for the three players: 1460
appearance rows: 1338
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
| Ricardo Quaresma   | 2    | 2   | 2018         | 2018        | 1            | 1     | 1     | 0       |
| David Beckham      | 2    | 2   | 1999         | 2005        | 2            | 2     | 0     | 0       |
| Karim Benzema      | 54   | 47  | 2009         | 2020        | 3            | 2     | 35    | 9       |
| Cristiano Ronaldo  | 75   | 67  | 2003         | 2024        | 4            | 3     | 59    | 14      |
| Ángel Di María     | 67   | 56  | 2010         | 2024        | 4            | 3     | 16    | 25      |
| Carlos Tevez       | 2    | 2   | 2008         | 2014        | 1            | 2     | 0     | 0       |
| Kun Agüero         | 41   | 34  | 2007         | 2018        | 3            | 3     | 31    | 3       |
| Lionel Messi       | 575  | 512 | 2004         | 2024        | 4            | 4     | 495   | 219     |
| Ronaldo            | 1    | 1   | 2005         | 2005        | 1            | 1     | 0     | 0       |
| Daniel Sturridge   | 12   | 10  | 2015         | 2015        | 1            | 1     | 7     | 1       |
| Arjen Robben       | 7    | 6   | 2007         | 2015        | 3            | 2     | 3     | 1       |
| Dimitar Berbatov   | 1    | 1   | 2008         | 2008        | 1            | 1     | 0     | 0       |

| player             | apps | 90s | goals | assists | G+A /90 | G /90 | A /90 | shots /90 | SoT /90 | G/SoT | shot acc | key passes /90 | pass acc | fouls drawn /90 | fouls committed /90 | cards (Y.R) |
| ------------------ | ---- | --- | ----- | ------- | ------- | ----- | ----- | --------- | ------- | ----- | -------- | -------------- | -------- | --------------- | ------------------- | ----------- |
| Alexis Sánchez     | 101  | 86  | 40    | 17      | 0.66    | 0.46  | 0.20  | 2.67      | 1.27    | 0.36  | 0.48     | 1.56           | 77.1     | 2.89            | 1.39                | 5.0         |
| Arjen Robben       | 7    | 6   | 3     | 1       | 0.66    | 0.50  | 0.17  | 5.78      | 2.31    | 0.21  | 0.40     | 2.64           | 67.6     | 1.98            | 0.83                | 0.0         |
| Carlos Tevez       | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 2.18      | 1.09    | 0.00  | 0.50     | 0.55           | 89.5     | 1.09            | 1.09                | 0.0         |
| Cristiano Ronaldo  | 75   | 67  | 59    | 14      | 1.09    | 0.88  | 0.21  | 6.07      | 2.66    | 0.33  | 0.44     | 1.13           | 77.0     | 1.97            | 0.93                | 7.0         |
| Daniel Sturridge   | 12   | 10  | 7     | 1       | 0.79    | 0.69  | 0.10  | 4.37      | 2.18    | 0.32  | 0.50     | 0.60           | 75.8     | 1.39            | 0.10                | 0.0         |
| David Beckham      | 2    | 2   | 0     | 0       | 0.00    | 0.00  | 0.00  | 0.00      | 0.00    | 0.00  | 0.00     | 0.58           | 67.2     | 2.88            | 2.31                | 1.0         |
| David Villa        | 68   | 57  | 32    | 9       | 0.72    | 0.56  | 0.16  | 3.26      | 1.71    | 0.33  | 0.52     | 0.81           | 77.4     | 1.29            | 1.16                | 0.0         |
| Dennis Bergkamp    | 24   | 20  | 4     | 6       | 0.49    | 0.20  | 0.29  | 2.06      | 1.08    | 0.18  | 0.52     | 1.81           | 77.8     | 1.62            | 1.72                | 0.0         |
| Didier Drogba      | 1    | 1   | 2     | 0       | 2.00    | 2.00  | 0.00  | 6.00      | 3.00    | 0.67  | 0.50     | 0.00           | 45.7     | 2.00            | 4.00                | 0.0         |
| Dimitar Berbatov   | 1    | 1   | 0     | 0       | 0.00    | 0.00  | 0.00  | 2.40      | 0.00    | 0.00  | 0.00     | 1.20           | 91.7     | 0.00            | 0.00                | 0.0         |
| Francesco Totti    | 10   | 8   | 5     | 2       | 0.88    | 0.63  | 0.25  | 2.64      | 1.26    | 0.50  | 0.48     | 1.51           | 75.2     | 1.26            | 0.50                | 2.0         |
| Gareth Bale        | 40   | 33  | 25    | 13      | 1.15    | 0.76  | 0.39  | 3.73      | 1.55    | 0.49  | 0.41     | 2.06           | 71.1     | 1.52            | 1.27                | 1.0         |
| Karim Benzema      | 54   | 47  | 35    | 9       | 0.94    | 0.75  | 0.19  | 3.53      | 1.80    | 0.42  | 0.51     | 1.46           | 80.5     | 0.94            | 0.83                | 0.0         |
| Kun Agüero         | 41   | 34  | 31    | 3       | 0.99    | 0.90  | 0.09  | 4.15      | 1.97    | 0.46  | 0.48     | 0.90           | 81.3     | 1.86            | 0.81                | 1.0         |
| Lionel Messi       | 575  | 512 | 495   | 219     | 1.40    | 0.97  | 0.43  | 5.14      | 2.55    | 0.38  | 0.50     | 2.45           | 81.2     | 3.34            | 0.81                | 27.0        |
| Miroslav Klose     | 21   | 17  | 7     | 4       | 0.63    | 0.40  | 0.23  | 1.49      | 0.69    | 0.58  | 0.46     | 0.63           | 68.1     | 1.20            | 1.37                | 0.0         |
| Raúl               | 7    | 6   | 2     | 0       | 0.33    | 0.33  | 0.00  | 1.33      | 0.50    | 0.67  | 0.38     | 0.17           | 79.2     | 1.33            | 2.16                | 0.0         |
| Ricardo Quaresma   | 2    | 2   | 1     | 0       | 0.64    | 0.64  | 0.00  | 1.91      | 1.28    | 0.50  | 0.67     | 1.28           | 59.2     | 0.64            | 1.28                | 0.0         |
| Ronaldo            | 1    | 1   | 0     | 0       | 0.00    | 0.00  | 0.00  | 1.00      | 1.00    | 0.00  | 1.00     | 0.00           | 80.0     | 1.00            | 2.00                | 0.0         |
| Samuel Eto'o       | 77   | 70  | 66    | 16      | 1.18    | 0.95  | 0.23  | 4.34      | 2.19    | 0.43  | 0.50     | 1.62           | 75.4     | 2.08            | 1.24                | 7.0         |
| Thierry Henry      | 98   | 84  | 63    | 16      | 0.94    | 0.75  | 0.19  | 4.23      | 2.36    | 0.32  | 0.56     | 1.51           | 69.1     | 1.78            | 1.37                | 1.0         |
| Zlatan Ibrahimović | 52   | 47  | 48    | 20      | 1.45    | 1.02  | 0.43  | 4.86      | 2.39    | 0.43  | 0.49     | 1.64           | 76.1     | 1.43            | 1.45                | 0.0         |
| Ángel Di María     | 67   | 56  | 16    | 25      | 0.73    | 0.28  | 0.44  | 2.39      | 1.06    | 0.27  | 0.44     | 2.91           | 73.2     | 1.33            | 0.53                | 1.0         |

| season | league           | apps | 90s | goals | assists | G+A /90 | shots /90 | SoT /90 | G/SoT | key passes /90 | fouls drawn /90 |
| ------ | ---------------- | ---- | --- | ----- | ------- | ------- | --------- | ------- | ----- | -------------- | --------------- |
| 2008   | Champions League | 1    | 1   | 0     | 0       | 0.00    | 2.40      | 0.00    | 0.00  | 1.20           | 0.00            |

| competition      | apps | goals | assists | G+A /90 | shots /90 | SoT /90 | G/SoT | key passes /90 | fouls drawn /90 |
| ---------------- | ---- | ----- | ------- | ------- | --------- | ------- | ----- | -------------- | --------------- |
| Champions League | 1    | 0     | 0       | 0.00    | 2.40      | 0.00    | 0.00  | 1.20           | 0.00            |

| club              | apps | 90s | goals | assists | G+A /90 | G /90 | shots /90 | SoT /90 | G/SoT | key passes /90 |
| ----------------- | ---- | --- | ----- | ------- | ------- | ----- | --------- | ------- | ----- | -------------- |
| Manchester United | 1    | 1   | 0     | 0       | 0.00    | 0.00  | 2.40      | 0.00    | 0.00  | 1.20           |

| player             | apps | G /90 | A /90 | G+A /90 | shots /90 | SoT /90 | G/SoT | shot acc | key passes /90 | pass acc | fouls drawn /90 | fouls committed /90 |
| ------------------ | ---- | ----- | ----- | ------- | --------- | ------- | ----- | -------- | -------------- | -------- | --------------- | ------------------- |
| Alexis Sánchez     | 101  | 0.46  | 0.20  | 0.66    | 2.67      | 1.27    | 0.36  | 0.48     | 1.56           | 77.1     | 2.89            | 1.39                |
| Arjen Robben       | 7    | 0.50  | 0.17  | 0.66    | 5.78      | 2.31    | 0.21  | 0.40     | 2.64           | 67.6     | 1.98            | 0.83                |
| Carlos Tevez       | 2    | 0.00  | 0.00  | 0.00    | 2.18      | 1.09    | 0.00  | 0.50     | 0.55           | 89.5     | 1.09            | 1.09                |
| Cristiano Ronaldo  | 75   | 0.88  | 0.21  | 1.09    | 6.07      | 2.66    | 0.33  | 0.44     | 1.13           | 77.0     | 1.97            | 0.93                |
| Daniel Sturridge   | 12   | 0.69  | 0.10  | 0.79    | 4.37      | 2.18    | 0.32  | 0.50     | 0.60           | 75.8     | 1.39            | 0.10                |
| David Beckham      | 2    | 0.00  | 0.00  | 0.00    | 0.00      | 0.00    | 0.00  | 0.00     | 0.58           | 67.2     | 2.88            | 2.31                |
| David Villa        | 68   | 0.56  | 0.16  | 0.72    | 3.26      | 1.71    | 0.33  | 0.52     | 0.81           | 77.4     | 1.29            | 1.16                |
| Dennis Bergkamp    | 24   | 0.20  | 0.29  | 0.49    | 2.06      | 1.08    | 0.18  | 0.52     | 1.81           | 77.8     | 1.62            | 1.72                |
| Didier Drogba      | 1    | 2.00  | 0.00  | 2.00    | 6.00      | 3.00    | 0.67  | 0.50     | 0.00           | 45.7     | 2.00            | 4.00                |
| Dimitar Berbatov   | 1    | 0.00  | 0.00  | 0.00    | 2.40      | 0.00    | 0.00  | 0.00     | 1.20           | 91.7     | 0.00            | 0.00                |
| Francesco Totti    | 10   | 0.63  | 0.25  | 0.88    | 2.64      | 1.26    | 0.50  | 0.48     | 1.51           | 75.2     | 1.26            | 0.50                |
| Gareth Bale        | 40   | 0.76  | 0.39  | 1.15    | 3.73      | 1.55    | 0.49  | 0.41     | 2.06           | 71.1     | 1.52            | 1.27                |
| Karim Benzema      | 54   | 0.75  | 0.19  | 0.94    | 3.53      | 1.80    | 0.42  | 0.51     | 1.46           | 80.5     | 0.94            | 0.83                |
| Kun Agüero         | 41   | 0.90  | 0.09  | 0.99    | 4.15      | 1.97    | 0.46  | 0.48     | 0.90           | 81.3     | 1.86            | 0.81                |
| Lionel Messi       | 575  | 0.97  | 0.43  | 1.40    | 5.14      | 2.55    | 0.38  | 0.50     | 2.45           | 81.2     | 3.34            | 0.81                |
| Miroslav Klose     | 21   | 0.40  | 0.23  | 0.63    | 1.49      | 0.69    | 0.58  | 0.46     | 0.63           | 68.1     | 1.20            | 1.37                |
| Raúl               | 7    | 0.33  | 0.00  | 0.33    | 1.33      | 0.50    | 0.67  | 0.38     | 0.17           | 79.2     | 1.33            | 2.16                |
| Ricardo Quaresma   | 2    | 0.64  | 0.00  | 0.64    | 1.91      | 1.28    | 0.50  | 0.67     | 1.28           | 59.2     | 0.64            | 1.28                |
| Ronaldo            | 1    | 0.00  | 0.00  | 0.00    | 1.00      | 1.00    | 0.00  | 1.00     | 0.00           | 80.0     | 1.00            | 2.00                |
| Samuel Eto'o       | 77   | 0.95  | 0.23  | 1.18    | 4.34      | 2.19    | 0.43  | 0.50     | 1.62           | 75.4     | 2.08            | 1.24                |
| Thierry Henry      | 98   | 0.75  | 0.19  | 0.94    | 4.23      | 2.36    | 0.32  | 0.56     | 1.51           | 69.1     | 1.78            | 1.37                |
| Zlatan Ibrahimović | 52   | 1.02  | 0.43  | 1.45    | 4.86      | 2.39    | 0.43  | 0.49     | 1.64           | 76.1     | 1.43            | 1.45                |
| Ángel Di María     | 67   | 0.28  | 0.44  | 0.73    | 2.39      | 1.06    | 0.27  | 0.44     | 2.91           | 73.2     | 1.33            | 0.53                |

| player             | apps | G+A /90 | striker avg /90 | diff  |
| ------------------ | ---- | ------- | --------------- | ----- |
| Alexis Sánchez     | 101  | 0.66    | 0.75            | -0.09 |
| Arjen Robben       | 7    | 0.66    | 0.65            | +0.01 |
| Carlos Tevez       | 2    | 0.00    | 0.31            | -0.31 |
| Cristiano Ronaldo  | 75   | 1.09    | 0.53            | +0.56 |
| Daniel Sturridge   | 12   | 0.79    | 0.47            | +0.32 |
| David Beckham      | 2    | 0.00    | 0.67            | -0.67 |
| David Villa        | 68   | 0.72    | 0.85            | -0.13 |
| Dennis Bergkamp    | 24   | 0.49    | 0.49            | -0.00 |
| Didier Drogba      | 1    | 2.00    | 1.35            | +0.65 |
| Dimitar Berbatov   | 1    | 0.00    | 0.28            | -0.28 |
| Francesco Totti    | 10   | 0.88    | 0.38            | +0.50 |
| Gareth Bale        | 40   | 1.15    | 0.54            | +0.61 |
| Karim Benzema      | 54   | 0.94    | 0.61            | +0.33 |
| Kun Agüero         | 41   | 0.99    | 0.51            | +0.48 |
| Lionel Messi       | 575  | 1.40    | 0.72            | +0.68 |
| Miroslav Klose     | 21   | 0.63    | 0.39            | +0.24 |
| Raúl               | 7    | 0.33    | 0.61            | -0.28 |
| Ricardo Quaresma   | 2    | 0.64    | 0.33            | +0.31 |
| Ronaldo            | 1    | 0.00    | 0.33            | -0.33 |
| Samuel Eto'o       | 77   | 1.18    | 0.54            | +0.64 |
| Thierry Henry      | 98   | 0.94    | 0.61            | +0.33 |
| Zlatan Ibrahimović | 52   | 1.45    | 0.56            | +0.89 |
| Ángel Di María     | 67   | 0.73    | 0.47            | +0.26 |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KRGltaXRhciBCZXJiYXRvdjogZ29hbHMgYW5kIGFzc2lzdHMgYnkgc2Vhc29uCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEyNyIgeTE9IjMxOSIgeDI9IjEyNyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNTIiIHkxPSIzMTkiIHgyPSIyNTIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzc3IiB5MT0iMzE5IiB4Mj0iMzc3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwMSIgeTE9IjMxOSIgeDI9IjUwMSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MjYiIHkxPSIzMTkiIHgyPSI2MjYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIzMTkiIHgyPSI2ODkiIHkyPSIzMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTg3IiB4Mj0iNjg5IiB5Mj0iMTg3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjU0IiB4Mj0iNjg5IiB5Mj0iNTQiLz4KPHRleHQgeD0iMzAiIHk9IjE4NyIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgdHJhbnNmb3JtPSJyb3RhdGUoMjcwLCAzMCwgMTg3KSI+CmdvYWxzIC8gYXNzaXN0cwo8L3RleHQ+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNzciIHkxPSIzMTkiIHgyPSIzNzciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIzMTkiIHgyPSI2ODkiIHkyPSIzMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTg3IiB4Mj0iNjg5IiB5Mj0iMTg3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjU0IiB4Mj0iNjg5IiB5Mj0iNTQiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDU0IDY0LDMxOSAiLz4KPHRleHQgeD0iNTUiIHk9IjMxOSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1OSwzMTkgNjQsMzE5ICIvPgo8dGV4dCB4PSI1NSIgeT0iMTg3IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoxCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU5LDE4NyA2NCwxODcgIi8+Cjx0ZXh0IHg9IjU1IiB5PSI1NCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMgo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1OSw1NCA2NCw1NCAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY1LDMyMCA2ODksMzIwICIvPgo8dGV4dCB4PSIzNzciIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIwMDgKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMzc3LDMyMCAzNzcsMzI1ICIvPgo8cmVjdCB4PSIyNTIiIHk9IjMxOSIgd2lkdGg9IjI0OSIgaGVpZ2h0PSIwIiBvcGFjaXR5PSIxIiBmaWxsPSJub25lIiBzdHJva2U9IiNGRjAwMDAiLz4KPHJlY3QgeD0iNDA4IiB5PSIzMTkiIHdpZHRoPSIyNDkiIGhlaWdodD0iMCIgb3BhY2l0eT0iMC43IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDAwRkYiLz4KPC9zdmc+)

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KRGltaXRhciBCZXJiYXRvdjogc2hvdHMgYW5kIHNob3RzIG9uIHRhcmdldCBwZXIgOTAgYnkgc2Vhc29uCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEzMSIgeTE9IjMxOSIgeDI9IjEzMSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNTUiIHkxPSIzMTkiIHgyPSIyNTUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzc5IiB5MT0iMzE5IiB4Mj0iMzc5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwMyIgeTE9IjMxOSIgeDI9IjUwMyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MjciIHkxPSIzMTkiIHgyPSI2MjciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTkiIHgyPSI2ODkiIHkyPSIzMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE2IiB4Mj0iNjg5IiB5Mj0iMzE2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxMiIgeDI9IjY4OSIgeTI9IjMxMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMDgiIHgyPSI2ODkiIHkyPSIzMDgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzA0IiB4Mj0iNjg5IiB5Mj0iMzA0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwMCIgeDI9IjY4OSIgeTI9IjMwMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTYiIHgyPSI2ODkiIHkyPSIyOTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjkyIiB4Mj0iNjg5IiB5Mj0iMjkyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI4OCIgeDI9IjY4OSIgeTI9IjI4OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODQiIHgyPSI2ODkiIHkyPSIyODQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjgxIiB4Mj0iNjg5IiB5Mj0iMjgxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3NyIgeDI9IjY4OSIgeTI9IjI3NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzMiIHgyPSI2ODkiIHkyPSIyNzMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjY5IiB4Mj0iNjg5IiB5Mj0iMjY5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2NSIgeDI9IjY4OSIgeTI9IjI2NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjEiIHgyPSI2ODkiIHkyPSIyNjEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjU3IiB4Mj0iNjg5IiB5Mj0iMjU3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI1MyIgeDI9IjY4OSIgeTI9IjI1MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNDkiIHgyPSI2ODkiIHkyPSIyNDkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQ1IiB4Mj0iNjg5IiB5Mj0iMjQ1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0MiIgeDI9IjY4OSIgeTI9IjI0MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzgiIHgyPSI2ODkiIHkyPSIyMzgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjM0IiB4Mj0iNjg5IiB5Mj0iMjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzMCIgeDI9IjY4OSIgeTI9IjIzMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjYiIHgyPSI2ODkiIHkyPSIyMjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjIyIiB4Mj0iNjg5IiB5Mj0iMjIyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxOCIgeDI9IjY4OSIgeTI9IjIxOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTQiIHgyPSI2ODkiIHkyPSIyMTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjEwIiB4Mj0iNjg5IiB5Mj0iMjEwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwNiIgeDI9IjY4OSIgeTI9IjIwNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDMiIHgyPSI2ODkiIHkyPSIyMDMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTk5IiB4Mj0iNjg5IiB5Mj0iMTk5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE5NSIgeDI9IjY4OSIgeTI9IjE5NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxOTEiIHgyPSI2ODkiIHkyPSIxOTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTg3IiB4Mj0iNjg5IiB5Mj0iMTg3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4MyIgeDI9IjY4OSIgeTI9IjE4MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzkiIHgyPSI2ODkiIHkyPSIxNzkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTc1IiB4Mj0iNjg5IiB5Mj0iMTc1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE3MSIgeDI9IjY4OSIgeTI9IjE3MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjgiIHgyPSI2ODkiIHkyPSIxNjgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTY0IiB4Mj0iNjg5IiB5Mj0iMTY0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE2MCIgeDI9IjY4OSIgeTI9IjE2MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTYiIHgyPSI2ODkiIHkyPSIxNTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTUyIiB4Mj0iNjg5IiB5Mj0iMTUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0OCIgeDI9IjY4OSIgeTI9IjE0OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDQiIHgyPSI2ODkiIHkyPSIxNDQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQwIiB4Mj0iNjg5IiB5Mj0iMTQwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzNiIgeDI9IjY4OSIgeTI9IjEzNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzIiIHgyPSI2ODkiIHkyPSIxMzIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTI5IiB4Mj0iNjg5IiB5Mj0iMTI5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyNSIgeDI9IjY4OSIgeTI9IjEyNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMjEiIHgyPSI2ODkiIHkyPSIxMjEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTE3IiB4Mj0iNjg5IiB5Mj0iMTE3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjExMyIgeDI9IjY4OSIgeTI9IjExMyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDkiIHgyPSI2ODkiIHkyPSIxMDkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTA1IiB4Mj0iNjg5IiB5Mj0iMTA1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEwMSIgeDI9IjY4OSIgeTI9IjEwMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI5NyIgeDI9IjY4OSIgeTI9Ijk3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjkzIiB4Mj0iNjg5IiB5Mj0iOTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTAiIHgyPSI2ODkiIHkyPSI5MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4NiIgeDI9IjY4OSIgeTI9Ijg2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjgyIiB4Mj0iNjg5IiB5Mj0iODIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzgiIHgyPSI2ODkiIHkyPSI3OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI3NCIgeDI9IjY4OSIgeTI9Ijc0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjcwIiB4Mj0iNjg5IiB5Mj0iNzAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjYiIHgyPSI2ODkiIHkyPSI2NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2MiIgeDI9IjY4OSIgeTI9IjYyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjU4IiB4Mj0iNjg5IiB5Mj0iNTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNTQiIHgyPSI2ODkiIHkyPSI1NCIvPgo8dGV4dCB4PSIzMCIgeT0iMTg3IiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiB0cmFuc2Zvcm09InJvdGF0ZSgyNzAsIDMwLCAxODcpIj4KcGVyIDkwCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM3OSIgeTE9IjMxOSIgeDI9IjM3OSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxOSIgeDI9IjY4OSIgeTI9IjMxOSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODEiIHgyPSI2ODkiIHkyPSIyODEiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQyIiB4Mj0iNjg5IiB5Mj0iMjQyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwMyIgeDI9IjY4OSIgeTI9IjIwMyIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjQiIHgyPSI2ODkiIHkyPSIxNjQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTI1IiB4Mj0iNjg5IiB5Mj0iMTI1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijg2IiB4Mj0iNjg5IiB5Mj0iODYiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY5LDU0IDY5LDMxOSAiLz4KPHRleHQgeD0iNjAiIHk9IjMxOSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDMxOSA2OSwzMTkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyODEiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwyODEgNjksMjgxICIvPgo8dGV4dCB4PSI2MCIgeT0iMjQyIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoxLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjQyIDY5LDI0MiAiLz4KPHRleHQgeD0iNjAiIHk9IjIwMyIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMS41CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDIwMyA2OSwyMDMgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxNjQiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxNjQgNjksMTY0ICIvPgo8dGV4dCB4PSI2MCIgeT0iMTI1IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyLjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMTI1IDY5LDEyNSAiLz4KPHRleHQgeD0iNjAiIHk9Ijg2IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgozLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsODYgNjksODYgIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI3MCwzMjAgNjg5LDMyMCAiLz4KPHRleHQgeD0iMzc5IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDA4CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM3OSwzMjAgMzc5LDMyNSAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDBGRiIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM3OSwxMzIgIi8+CjxjaXJjbGUgY3g9IjM3OSIgY3k9IjEzMiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iI0ZGMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM3OSwzMTkgIi8+CjxjaXJjbGUgY3g9IjM3OSIgY3k9IjMxOSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPC9zdmc+)

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTIuOTAzMjI1ODA2NDUxNjE0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KR29hbHMgKyBhc3Npc3RzIHBlciA5MDogcGxheWVyIHZzIHNhbWUgbGVhZ3VlLXNlYXNvbiBzdHJpa2VyIGF2ZXJhZ2UKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzIiIHkxPSIzMTkiIHgyPSI3MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3OCIgeTE9IjMxOSIgeDI9Ijc4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjgzIiB5MT0iMzE5IiB4Mj0iODMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iODgiIHkxPSIzMTkiIHgyPSI4OCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI5NCIgeTE9IjMxOSIgeDI9Ijk0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijk5IiB5MT0iMzE5IiB4Mj0iOTkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTA0IiB5MT0iMzE5IiB4Mj0iMTA0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjExMCIgeTE9IjMxOSIgeDI9IjExMCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMTUiIHkxPSIzMTkiIHgyPSIxMTUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTIxIiB5MT0iMzE5IiB4Mj0iMTIxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEyNiIgeTE9IjMxOSIgeDI9IjEyNiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMzEiIHkxPSIzMTkiIHgyPSIxMzEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTM3IiB5MT0iMzE5IiB4Mj0iMTM3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE0MiIgeTE9IjMxOSIgeDI9IjE0MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNDgiIHkxPSIzMTkiIHgyPSIxNDgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTUzIiB5MT0iMzE5IiB4Mj0iMTUzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE1OCIgeTE9IjMxOSIgeDI9IjE1OCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNjQiIHkxPSIzMTkiIHgyPSIxNjQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTY5IiB5MT0iMzE5IiB4Mj0iMTY5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE3NCIgeTE9IjMxOSIgeDI9IjE3NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxODAiIHkxPSIzMTkiIHgyPSIxODAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTg1IiB5MT0iMzE5IiB4Mj0iMTg1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE5MSIgeTE9IjMxOSIgeDI9IjE5MSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxOTYiIHkxPSIzMTkiIHgyPSIxOTYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjAxIiB5MT0iMzE5IiB4Mj0iMjAxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIwNyIgeTE9IjMxOSIgeDI9IjIwNyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMTIiIHkxPSIzMTkiIHgyPSIyMTIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjE4IiB5MT0iMzE5IiB4Mj0iMjE4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIyMyIgeTE9IjMxOSIgeDI9IjIyMyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMjgiIHkxPSIzMTkiIHgyPSIyMjgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjM0IiB5MT0iMzE5IiB4Mj0iMjM0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIzOSIgeTE9IjMxOSIgeDI9IjIzOSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNDQiIHkxPSIzMTkiIHgyPSIyNDQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjUwIiB5MT0iMzE5IiB4Mj0iMjUwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI1NSIgeTE9IjMxOSIgeDI9IjI1NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNjEiIHkxPSIzMTkiIHgyPSIyNjEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjY2IiB5MT0iMzE5IiB4Mj0iMjY2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI3MSIgeTE9IjMxOSIgeDI9IjI3MSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNzciIHkxPSIzMTkiIHgyPSIyNzciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjgyIiB5MT0iMzE5IiB4Mj0iMjgyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI4NyIgeTE9IjMxOSIgeDI9IjI4NyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyOTMiIHkxPSIzMTkiIHgyPSIyOTMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjk4IiB5MT0iMzE5IiB4Mj0iMjk4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMwNCIgeTE9IjMxOSIgeDI9IjMwNCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMDkiIHkxPSIzMTkiIHgyPSIzMDkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzE0IiB5MT0iMzE5IiB4Mj0iMzE0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMyMCIgeTE9IjMxOSIgeDI9IjMyMCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMjUiIHkxPSIzMTkiIHgyPSIzMjUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzMxIiB5MT0iMzE5IiB4Mj0iMzMxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMzNiIgeTE9IjMxOSIgeDI9IjMzNiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNDEiIHkxPSIzMTkiIHgyPSIzNDEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzQ3IiB5MT0iMzE5IiB4Mj0iMzQ3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM1MiIgeTE9IjMxOSIgeDI9IjM1MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNTciIHkxPSIzMTkiIHgyPSIzNTciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzYzIiB5MT0iMzE5IiB4Mj0iMzYzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM2OCIgeTE9IjMxOSIgeDI9IjM2OCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNzQiIHkxPSIzMTkiIHgyPSIzNzQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzc5IiB5MT0iMzE5IiB4Mj0iMzc5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM4NCIgeTE9IjMxOSIgeDI9IjM4NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzOTAiIHkxPSIzMTkiIHgyPSIzOTAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzk1IiB5MT0iMzE5IiB4Mj0iMzk1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQwMSIgeTE9IjMxOSIgeDI9IjQwMSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MDYiIHkxPSIzMTkiIHgyPSI0MDYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDExIiB5MT0iMzE5IiB4Mj0iNDExIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQxNyIgeTE9IjMxOSIgeDI9IjQxNyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MjIiIHkxPSIzMTkiIHgyPSI0MjIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDI3IiB5MT0iMzE5IiB4Mj0iNDI3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQzMyIgeTE9IjMxOSIgeDI9IjQzMyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MzgiIHkxPSIzMTkiIHgyPSI0MzgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDQ0IiB5MT0iMzE5IiB4Mj0iNDQ0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ0OSIgeTE9IjMxOSIgeDI9IjQ0OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NTQiIHkxPSIzMTkiIHgyPSI0NTQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDYwIiB5MT0iMzE5IiB4Mj0iNDYwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ2NSIgeTE9IjMxOSIgeDI9IjQ2NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NzEiIHkxPSIzMTkiIHgyPSI0NzEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDc2IiB5MT0iMzE5IiB4Mj0iNDc2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ4MSIgeTE9IjMxOSIgeDI9IjQ4MSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0ODciIHkxPSIzMTkiIHgyPSI0ODciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDkyIiB5MT0iMzE5IiB4Mj0iNDkyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ5NyIgeTE9IjMxOSIgeDI9IjQ5NyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MDMiIHkxPSIzMTkiIHgyPSI1MDMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTA4IiB5MT0iMzE5IiB4Mj0iNTA4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUxNCIgeTE9IjMxOSIgeDI9IjUxNCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MTkiIHkxPSIzMTkiIHgyPSI1MTkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTI0IiB5MT0iMzE5IiB4Mj0iNTI0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzMCIgeTE9IjMxOSIgeDI9IjUzMCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MzUiIHkxPSIzMTkiIHgyPSI1MzUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTQwIiB5MT0iMzE5IiB4Mj0iNTQwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU0NiIgeTE9IjMxOSIgeDI9IjU0NiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NTEiIHkxPSIzMTkiIHgyPSI1NTEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTU3IiB5MT0iMzE5IiB4Mj0iNTU3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU2MiIgeTE9IjMxOSIgeDI9IjU2MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NjciIHkxPSIzMTkiIHgyPSI1NjciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTczIiB5MT0iMzE5IiB4Mj0iNTczIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU3OCIgeTE9IjMxOSIgeDI9IjU3OCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1ODQiIHkxPSIzMTkiIHgyPSI1ODQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTg5IiB5MT0iMzE5IiB4Mj0iNTg5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU5NCIgeTE9IjMxOSIgeDI9IjU5NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MDAiIHkxPSIzMTkiIHgyPSI2MDAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjA1IiB5MT0iMzE5IiB4Mj0iNjA1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYxMCIgeTE9IjMxOSIgeDI9IjYxMCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MTYiIHkxPSIzMTkiIHgyPSI2MTYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjIxIiB5MT0iMzE5IiB4Mj0iNjIxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYyNyIgeTE9IjMxOSIgeDI9IjYyNyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MzIiIHkxPSIzMTkiIHgyPSI2MzIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjM3IiB5MT0iMzE5IiB4Mj0iNjM3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY0MyIgeTE9IjMxOSIgeDI9IjY0MyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NDgiIHkxPSIzMTkiIHgyPSI2NDgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjU0IiB5MT0iMzE5IiB4Mj0iNjU0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1OSIgeTE9IjMxOSIgeDI9IjY1OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NjQiIHkxPSIzMTkiIHgyPSI2NjQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjcwIiB5MT0iMzE5IiB4Mj0iNjcwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY3NSIgeTE9IjMxOSIgeDI9IjY3NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2ODAiIHkxPSIzMTkiIHgyPSI2ODAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjg2IiB5MT0iMzE5IiB4Mj0iNjg2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxNCIgeDI9IjY4OSIgeTI9IjMxNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMDgiIHgyPSI2ODkiIHkyPSIzMDgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzAyIiB4Mj0iNjg5IiB5Mj0iMzAyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI5NiIgeDI9IjY4OSIgeTI9IjI5NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTAiIHgyPSI2ODkiIHkyPSIyOTAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjg1IiB4Mj0iNjg5IiB5Mj0iMjg1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3OSIgeDI9IjY4OSIgeTI9IjI3OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzMiIHgyPSI2ODkiIHkyPSIyNzMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjY3IiB4Mj0iNjg5IiB5Mj0iMjY3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2MSIgeDI9IjY4OSIgeTI9IjI2MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNTYiIHgyPSI2ODkiIHkyPSIyNTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjUwIiB4Mj0iNjg5IiB5Mj0iMjUwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0NCIgeDI9IjY4OSIgeTI9IjI0NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzgiIHgyPSI2ODkiIHkyPSIyMzgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjMyIiB4Mj0iNjg5IiB5Mj0iMjMyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIyNyIgeDI9IjY4OSIgeTI9IjIyNyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjEiIHgyPSI2ODkiIHkyPSIyMjEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjE1IiB4Mj0iNjg5IiB5Mj0iMjE1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwOSIgeDI9IjY4OSIgeTI9IjIwOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDMiIHgyPSI2ODkiIHkyPSIyMDMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTk4IiB4Mj0iNjg5IiB5Mj0iMTk4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE5MiIgeDI9IjY4OSIgeTI9IjE5MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxODYiIHgyPSI2ODkiIHkyPSIxODYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTgwIiB4Mj0iNjg5IiB5Mj0iMTgwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE3NCIgeDI9IjY4OSIgeTI9IjE3NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjkiIHgyPSI2ODkiIHkyPSIxNjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTYzIiB4Mj0iNjg5IiB5Mj0iMTYzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1NyIgeDI9IjY4OSIgeTI9IjE1NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTEiIHgyPSI2ODkiIHkyPSIxNTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQ1IiB4Mj0iNjg5IiB5Mj0iMTQ1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0MCIgeDI9IjY4OSIgeTI9IjE0MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzQiIHgyPSI2ODkiIHkyPSIxMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTI4IiB4Mj0iNjg5IiB5Mj0iMTI4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyMiIgeDI9IjY4OSIgeTI9IjEyMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMTYiIHgyPSI2ODkiIHkyPSIxMTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTExIiB4Mj0iNjg5IiB5Mj0iMTExIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEwNSIgeDI9IjY4OSIgeTI9IjEwNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI5OSIgeDI9IjY4OSIgeTI9Ijk5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjkzIiB4Mj0iNjg5IiB5Mj0iOTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODciIHgyPSI2ODkiIHkyPSI4NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4MiIgeDI9IjY4OSIgeTI9IjgyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijc2IiB4Mj0iNjg5IiB5Mj0iNzYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzAiIHgyPSI2ODkiIHkyPSI3MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2NCIgeDI9IjY4OSIgeTI9IjY0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjU4IiB4Mj0iNjg5IiB5Mj0iNTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNTIiIHgyPSI2ODkiIHkyPSI1MiIvPgo8dGV4dCB4PSIzMCIgeT0iMTg2IiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiB0cmFuc2Zvcm09InJvdGF0ZSgyNzAsIDMwLCAxODYpIj4KRytBIHBlciA5MAo8L3RleHQ+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI4MyIgeTE9IjMxOSIgeDI9IjgzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjExMCIgeTE9IjMxOSIgeDI9IjExMCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMzciIHkxPSIzMTkiIHgyPSIxMzciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTY0IiB5MT0iMzE5IiB4Mj0iMTY0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE5MSIgeTE9IjMxOSIgeDI9IjE5MSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMTgiIHkxPSIzMTkiIHgyPSIyMTgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjQ0IiB5MT0iMzE5IiB4Mj0iMjQ0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI3MSIgeTE9IjMxOSIgeDI9IjI3MSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyOTgiIHkxPSIzMTkiIHgyPSIyOTgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzI1IiB5MT0iMzE5IiB4Mj0iMzI1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM1MiIgeTE9IjMxOSIgeDI9IjM1MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNzkiIHkxPSIzMTkiIHgyPSIzNzkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDA2IiB5MT0iMzE5IiB4Mj0iNDA2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQzMyIgeTE9IjMxOSIgeDI9IjQzMyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NjAiIHkxPSIzMTkiIHgyPSI0NjAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDg3IiB5MT0iMzE5IiB4Mj0iNDg3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUxNCIgeTE9IjMxOSIgeDI9IjUxNCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NDAiIHkxPSIzMTkiIHgyPSI1NDAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTY3IiB5MT0iMzE5IiB4Mj0iNTY3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU5NCIgeTE9IjMxOSIgeDI9IjU5NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MjEiIHkxPSIzMTkiIHgyPSI2MjEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjQ4IiB5MT0iMzE5IiB4Mj0iNjQ4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY3NSIgeTE9IjMxOSIgeDI9IjY3NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxOSIgeDI9IjY4OSIgeTI9IjMxOSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjEiIHgyPSI2ODkiIHkyPSIyNjEiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjAzIiB4Mj0iNjg5IiB5Mj0iMjAzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0NSIgeDI9IjY4OSIgeTI9IjE0NSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4NyIgeDI9IjY4OSIgeTI9Ijg3Ii8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2OSw1MiA2OSwzMTkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIzMTkiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwzMTkgNjksMzE5ICIvPgo8dGV4dCB4PSI2MCIgeT0iMjYxIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowLjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjYxIDY5LDI2MSAiLz4KPHRleHQgeD0iNjAiIHk9IjIwMyIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMS4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDIwMyA2OSwyMDMgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxNDUiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxNDUgNjksMTQ1ICIvPgo8dGV4dCB4PSI2MCIgeT0iODciIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCw4NyA2OSw4NyAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjcwLDMyMCA2ODksMzIwICIvPgo8dGV4dCB4PSI4MyIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KQWxleGlzIFPDoW5jaGV6CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjgzLDMyMCA4MywzMjUgIi8+Cjx0ZXh0IHg9IjExMCIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KQXJqZW4gUm9iYmVuCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjExMCwzMjAgMTEwLDMyNSAiLz4KPHRleHQgeD0iMTM3IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpDYXJsb3MgVGV2ZXoKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTM3LDMyMCAxMzcsMzI1ICIvPgo8dGV4dCB4PSIxNjQiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkNyaXN0aWFubyBSb25hbGRvCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjE2NCwzMjAgMTY0LDMyNSAiLz4KPHRleHQgeD0iMTkxIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpEYW5pZWwgU3R1cnJpZGdlCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjE5MSwzMjAgMTkxLDMyNSAiLz4KPHRleHQgeD0iMjE4IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpEYXZpZCBCZWNraGFtCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjIxOCwzMjAgMjE4LDMyNSAiLz4KPHRleHQgeD0iMjQ0IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpEYXZpZCBWaWxsYQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIyNDQsMzIwIDI0NCwzMjUgIi8+Cjx0ZXh0IHg9IjI3MSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KRGVubmlzIEJlcmdrYW1wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjI3MSwzMjAgMjcxLDMyNSAiLz4KPHRleHQgeD0iMjk4IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpEaWRpZXIgRHJvZ2JhCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjI5OCwzMjAgMjk4LDMyNSAiLz4KPHRleHQgeD0iMzI1IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpEaW1pdGFyIEJlcmJhdG92CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjMyNSwzMjAgMzI1LDMyNSAiLz4KPHRleHQgeD0iMzUyIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpGcmFuY2VzY28gVG90dGkKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMzUyLDMyMCAzNTIsMzI1ICIvPgo8dGV4dCB4PSIzNzkiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkdhcmV0aCBCYWxlCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM3OSwzMjAgMzc5LDMyNSAiLz4KPHRleHQgeD0iNDA2IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpLYXJpbSBCZW56ZW1hCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjQwNiwzMjAgNDA2LDMyNSAiLz4KPHRleHQgeD0iNDMzIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpLdW4gQWfDvGVybwo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0MzMsMzIwIDQzMywzMjUgIi8+Cjx0ZXh0IHg9IjQ2MCIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KTGlvbmVsIE1lc3NpCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjQ2MCwzMjAgNDYwLDMyNSAiLz4KPHRleHQgeD0iNDg3IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpNaXJvc2xhdiBLbG9zZQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0ODcsMzIwIDQ4NywzMjUgIi8+Cjx0ZXh0IHg9IjUxNCIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KUmHDumwKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTE0LDMyMCA1MTQsMzI1ICIvPgo8dGV4dCB4PSI1NDAiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+ClJpY2FyZG8gUXVhcmVzbWEKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTQwLDMyMCA1NDAsMzI1ICIvPgo8dGV4dCB4PSI1NjciIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+ClJvbmFsZG8KPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTY3LDMyMCA1NjcsMzI1ICIvPgo8dGV4dCB4PSI1OTQiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+ClNhbXVlbCBFdG8mYXBvcztvCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU5NCwzMjAgNTk0LDMyNSAiLz4KPHRleHQgeD0iNjIxIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpUaGllcnJ5IEhlbnJ5CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjYyMSwzMjAgNjIxLDMyNSAiLz4KPHRleHQgeD0iNjQ4IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpabGF0YW4gSWJyYWhpbW92acSHCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0OCwzMjAgNjQ4LDMyNSAiLz4KPHRleHQgeD0iNjc1IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgrDgW5nZWwgRGkgTWFyw61hCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY3NSwzMjAgNjc1LDMyNSAiLz4KPHJlY3QgeD0iNzUiIHk9IjI0MyIgd2lkdGg9IjciIGhlaWdodD0iNzYiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI4MyIgeT0iMjMzIiB3aWR0aD0iOCIgaGVpZ2h0PSI4NiIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjEwMiIgeT0iMjQzIiB3aWR0aD0iNyIgaGVpZ2h0PSI3NiIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjExMCIgeT0iMjQ0IiB3aWR0aD0iOCIgaGVpZ2h0PSI3NSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjEyOSIgeT0iMzE5IiB3aWR0aD0iNyIgaGVpZ2h0PSIwIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMTM3IiB5PSIyODQiIHdpZHRoPSI4IiBoZWlnaHQ9IjM1IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMTU2IiB5PSIxOTMiIHdpZHRoPSI3IiBoZWlnaHQ9IjEyNiIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjE2NCIgeT0iMjU4IiB3aWR0aD0iOCIgaGVpZ2h0PSI2MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjE4MyIgeT0iMjI3IiB3aWR0aD0iNyIgaGVpZ2h0PSI5MiIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjE5MSIgeT0iMjY1IiB3aWR0aD0iOCIgaGVpZ2h0PSI1NCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjIwOSIgeT0iMzE5IiB3aWR0aD0iOCIgaGVpZ2h0PSIwIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMjE4IiB5PSIyNDEiIHdpZHRoPSI4IiBoZWlnaHQ9Ijc4IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMjM2IiB5PSIyMzYiIHdpZHRoPSI4IiBoZWlnaHQ9IjgzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMjQ1IiB5PSIyMjEiIHdpZHRoPSI4IiBoZWlnaHQ9Ijk4IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMjYzIiB5PSIyNjMiIHdpZHRoPSI4IiBoZWlnaHQ9IjU2IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMjcyIiB5PSIyNjIiIHdpZHRoPSI3IiBoZWlnaHQ9IjU3IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMjkwIiB5PSI4NyIgd2lkdGg9IjgiIGhlaWdodD0iMjMyIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMjk5IiB5PSIxNjIiIHdpZHRoPSI3IiBoZWlnaHQ9IjE1NyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjMxNyIgeT0iMzE5IiB3aWR0aD0iOCIgaGVpZ2h0PSIwIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMzI2IiB5PSIyODciIHdpZHRoPSI3IiBoZWlnaHQ9IjMyIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMzQ0IiB5PSIyMTciIHdpZHRoPSI4IiBoZWlnaHQ9IjEwMiIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjM1MyIgeT0iMjc2IiB3aWR0aD0iNyIgaGVpZ2h0PSI0MyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjM3MSIgeT0iMTg2IiB3aWR0aD0iNyIgaGVpZ2h0PSIxMzMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIzODAiIHk9IjI1NiIgd2lkdGg9IjciIGhlaWdodD0iNjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIzOTgiIHk9IjIxMCIgd2lkdGg9IjciIGhlaWdodD0iMTA5IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNDA2IiB5PSIyNDgiIHdpZHRoPSI4IiBoZWlnaHQ9IjcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNDI1IiB5PSIyMDUiIHdpZHRoPSI3IiBoZWlnaHQ9IjExNCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjQzMyIgeT0iMjYwIiB3aWR0aD0iOCIgaGVpZ2h0PSI1OSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjQ1MiIgeT0iMTU3IiB3aWR0aD0iNyIgaGVpZ2h0PSIxNjIiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI0NjAiIHk9IjIzNiIgd2lkdGg9IjgiIGhlaWdodD0iODMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI0NzkiIHk9IjI0NiIgd2lkdGg9IjciIGhlaWdodD0iNzMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI0ODciIHk9IjI3NSIgd2lkdGg9IjgiIGhlaWdodD0iNDQiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI1MDUiIHk9IjI4MSIgd2lkdGg9IjgiIGhlaWdodD0iMzgiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI1MTQiIHk9IjI0OCIgd2lkdGg9IjgiIGhlaWdodD0iNzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI1MzIiIHk9IjI0NSIgd2lkdGg9IjgiIGhlaWdodD0iNzQiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI1NDEiIHk9IjI4MiIgd2lkdGg9IjgiIGhlaWdodD0iMzciIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI1NTkiIHk9IjMxOSIgd2lkdGg9IjgiIGhlaWdodD0iMCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjU2OCIgeT0iMjgxIiB3aWR0aD0iNyIgaGVpZ2h0PSIzOCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjU4NiIgeT0iMTgzIiB3aWR0aD0iOCIgaGVpZ2h0PSIxMzYiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI1OTUiIHk9IjI1NyIgd2lkdGg9IjciIGhlaWdodD0iNjIiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI2MTMiIHk9IjIxMCIgd2lkdGg9IjgiIGhlaWdodD0iMTA5IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNjIyIiB5PSIyNDgiIHdpZHRoPSI3IiBoZWlnaHQ9IjcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNjQwIiB5PSIxNTEiIHdpZHRoPSI4IiBoZWlnaHQ9IjE2OCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjY0OSIgeT0iMjU0IiB3aWR0aD0iNyIgaGVpZ2h0PSI2NSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjY2NyIgeT0iMjM1IiB3aWR0aD0iOCIgaGVpZ2h0PSI4NCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjY3NiIgeT0iMjY1IiB3aWR0aD0iNyIgaGVpZ2h0PSI1NCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+Cjwvc3ZnPg==)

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

This study asked how Dimitar Berbatov's per-90 output compared with the other
retired attackers and with the average striker of the same league and season —
and whether the numbers matched his reputation. The per-90 rates, head-to-head
table, benchmark ranking and season charts in the Results section answer that
question directly, within the limits of the coverage the database provides.

The analysis is fully reproducible: every table and figure is generated from the
extracted CSVs by the Rust cells in this notebook, and the same pipeline can be
applied unchanged to any other player in the "A Look Back (Player Edition)"
series.
