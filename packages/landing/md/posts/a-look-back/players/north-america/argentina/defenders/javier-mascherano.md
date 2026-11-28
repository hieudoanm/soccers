---
author: hieudoan
date: '2026-11-28T16:43'
description:
  "How good were the era's most celebrated retired defenders, and what separated
  a goalscorer from a creator, a stopper from a distributor?"
tags: [football, analysis, player, defender, mars, sqlite]
title: 'A Look Back (Player): Javier Mascherano'
---

# A Look Back (Player): Javier Mascherano

## Abstract

How good were the era's most celebrated retired defenders, and what separated a
goalscorer from a creator, a stopper from a distributor? This study answers it
for **Javier Mascherano** — centre-back, the wall — using per-match player
statistics drawn from the Soccers football database. Every rate is expressed per
90 minutes so that longevity and cameos are not confused with quality, and each
player is benchmarked against the average defender in the same league and season
he played. All computation runs in Rust inside a `.mars` notebook (polars +
plotters — charts as inline SVG), and every table and figure is generated from
the extracted CSVs.

## Keywords

**Keywords:** football, analysis, player, defender, javier-mascherano, mars,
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
  - [Javier Mascherano: season-by-season](#javier-mascherano-season-by-season)
  - [Javier Mascherano: competitions](#javier-mascherano-competitions)
  - [Javier Mascherano: clubs](#javier-mascherano-clubs)
  - [Javier Mascherano: goals and assists by season](#javier-mascherano-goals-and-assists-by-season)
  - [Head-to-head: the retired defenders](#head-to-head-the-retired-defenders)
  - [Defensive output vs the defender average](#defensive-output-vs-the-defender-average)
  - [Benchmark comparison](#benchmark-comparison)
- [Discussion](#discussion)
- [Conclusion](#conclusion)

## Introduction

This edition of the "A Look Back (Player Edition)" series profiles 19 retired
defenders — Carles Puyol, Gerard Piqué, Javier Zanetti, Mats Hummels, Jordi
Alba, Daniel Alves, Javier Mascherano, Kolo Touré, Branislav Ivanović, Thiago
Silva, Marcelo, Philipp Lahm, Ashley Cole, Gary Neville, Andrea Barzagli, Fabio
Cannavaro, Giorgio Chiellini, Leonardo Bonucci, Pepe — whose careers defined
European football across three decades.

This edition turns to **Javier Mascherano** (centre-back, the wall) — West Ham,
Corinthians, Liverpool and Inter centre-back and defensive midfielder,
Argentina's captain at the 2014 World Cup final and a Champions League winner
whose reading of the game made up for what he lacked in pace before retiring
in 2020. He is profiled alongside Carles Puyol, Gerard Piqué, Javier Zanetti,
Mats Hummels, Jordi Alba, Daniel Alves, Kolo Touré, Branislav Ivanović, Thiago
Silva, Marcelo, Philipp Lahm, Ashley Cole, Gary Neville, Andrea Barzagli, Fabio
Cannavaro, Giorgio Chiellini, Leonardo Bonucci and Pepe.

Where a striker's record is measured in goals and a midfielder's in chances
created, every career is measured in what the numbers can and cannot prove. This
notebook focuses on the statistics that define the position and benchmarks each
player against the average defender from the same league and season — the
fairest comparison available when the careers span different leagues and eras.

The guiding question:

> **Across the matches the database covers, how did Javier Mascherano's per-90
> output compare with the other retired defenders and with the typical defender
> of his league and season — and did the numbers match the way he is
> remembered?**

## Introduction

**Javier Mascherano** is West Ham, Corinthians, Liverpool and Inter centre-back
and defensive midfielder, Argentina's captain at the 2014 World Cup final and a
Champions League winner whose reading of the game made up for what he lacked in
pace before retiring in 2020. He is one of the retired defenders profiled in
this edition of the "A Look Back (Player Edition)" series, alongside Carles
Puyol, Gerard Piqué, Javier Zanetti, Mats Hummels, Jordi Alba, Daniel Alves,
Kolo Touré, Branislav Ivanović, Thiago Silva, Marcelo, Philipp Lahm, Ashley
Cole, Gary Neville, Andrea Barzagli, Fabio Cannavaro, Giorgio Chiellini,
Leonardo Bonucci and Pepe.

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
sample it describes. For Javier Mascherano in particular the recorded sample may
be only a handful of matches; treat thin samples as illustrations of the
recorded games, not career measures.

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
let wanted = ["Carles Puyol i Saforcada", "Gerard Piqué Bernabéu", "Javier Aldemar Zanetti", "Mats Hummels", "Jordi Alba Ramos", "Daniel Alves da Silva", "Javier Alejandro Mascherano", "Kolo Habib Touré", "Branislav Ivanović", "Thiago Emiliano da Silva", "Marcelo Vieira da Silva Júnior", "Philipp Lahm", "Ashley Cole", "Gary Neville", "Andrea Barzagli", "Fabio Cannavaro", "Giorgio Chiellini", "Leonardo Bonucci", "Kléper Laveran Lima Ferreira"];
let short = ["Carles Puyol", "Gerard Piqué", "Javier Zanetti", "Mats Hummels", "Jordi Alba", "Daniel Alves", "Javier Mascherano", "Kolo Touré", "Branislav Ivanović", "Thiago Silva", "Marcelo", "Philipp Lahm", "Ashley Cole", "Gary Neville", "Andrea Barzagli", "Fabio Cannavaro", "Giorgio Chiellini", "Leonardo Bonucci", "Pepe"];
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
Carles Puyol i Saforcada -> player_id 12420
Gerard Piqué Bernabéu -> player_id 11801
Javier Aldemar Zanetti -> player_id 16421
Mats Hummels -> player_id 16479
Jordi Alba Ramos -> player_id 11805
Daniel Alves da Silva -> player_id 12421
Javier Alejandro Mascherano -> player_id 11928
Kolo Habib Touré -> player_id 17209
Branislav Ivanović -> player_id 17116
Thiago Emiliano da Silva -> player_id 19357
Marcelo Vieira da Silva Júnior -> player_id 11859
Philipp Lahm -> player_id 16423
Ashley Cole -> player_id 16459
Gary Neville -> player_id 16639
Andrea Barzagli -> player_id 14667
Fabio Cannavaro -> player_id 13610
Giorgio Chiellini -> player_id 14665
Leonardo Bonucci -> player_id 14661
Kléper Laveran Lima Ferreira -> player_id 12364
player-match rows for the three players: 1739
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 1552 | bench-listed rows skipped: 187 | unresolved matches: 0
  Carles Puyol i Saforcada: 0 appearances
  Gerard Piqué Bernabéu: 0 appearances
  Javier Aldemar Zanetti: 0 appearances
  Mats Hummels: 11 appearances
  Jordi Alba Ramos: 0 appearances
  Daniel Alves da Silva: 0 appearances
  Javier Alejandro Mascherano: 0 appearances
  Kolo Habib Touré: 0 appearances
  Branislav Ivanović: 35 appearances
  Thiago Emiliano da Silva: 0 appearances
  Marcelo Vieira da Silva Júnior: 0 appearances
  Philipp Lahm: 5 appearances
  Ashley Cole: 33 appearances
  Gary Neville: 3 appearances
  Andrea Barzagli: 33 appearances
  Fabio Cannavaro: 3 appearances
  Giorgio Chiellini: 31 appearances
  Leonardo Bonucci: 46 appearances
  Kléper Laveran Lima Ferreira: 0 appearances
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
Carles Puyol i Saforcada -> player_id 12420
Gerard Piqué Bernabéu -> player_id 11801
Javier Aldemar Zanetti -> player_id 16421
Mats Hummels -> player_id 16479
Jordi Alba Ramos -> player_id 11805
Daniel Alves da Silva -> player_id 12421
Javier Alejandro Mascherano -> player_id 11928
Kolo Habib Touré -> player_id 17209
Branislav Ivanović -> player_id 17116
Thiago Emiliano da Silva -> player_id 19357
Marcelo Vieira da Silva Júnior -> player_id 11859
Philipp Lahm -> player_id 16423
Ashley Cole -> player_id 16459
Gary Neville -> player_id 16639
Andrea Barzagli -> player_id 14667
Fabio Cannavaro -> player_id 13610
Giorgio Chiellini -> player_id 14665
Leonardo Bonucci -> player_id 14661
Kléper Laveran Lima Ferreira -> player_id 12364
player-match rows for the three players: 1739
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 1552 | bench-listed rows skipped: 187 | unresolved matches: 0
  Carles Puyol i Saforcada: 0 appearances
  Gerard Piqué Bernabéu: 0 appearances
  Javier Aldemar Zanetti: 0 appearances
  Mats Hummels: 11 appearances
  Jordi Alba Ramos: 0 appearances
  Daniel Alves da Silva: 0 appearances
  Javier Alejandro Mascherano: 0 appearances
  Kolo Habib Touré: 0 appearances
  Branislav Ivanović: 35 appearances
  Thiago Emiliano da Silva: 0 appearances
  Marcelo Vieira da Silva Júnior: 0 appearances
  Philipp Lahm: 5 appearances
  Ashley Cole: 33 appearances
  Gary Neville: 3 appearances
  Andrea Barzagli: 33 appearances
  Fabio Cannavaro: 3 appearances
  Giorgio Chiellini: 31 appearances
  Leonardo Bonucci: 46 appearances
  Kléper Laveran Lima Ferreira: 0 appearances
```

| player             | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| ------------------ | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Andrea Barzagli    | 33   | 30  | 1     | 0       | 0.03    | 1.0               | 0.8           | 56.1       | 87.9       | 67.2       | 0.37      | 0.0         | 18           | 22  |
| Ashley Cole        | 33   | 32  | 1     | 3       | 0.13    | 1.1               | 1.2           | 50.7       | 85.4       | 60.0       | 1.04      | 1.0         | 12           | 24  |
| Branislav Ivanović | 35   | 33  | 2     | 2       | 0.12    | 1.4               | 1.4           | 62.3       | 80.9       | 50.1       | 1.23      | 0.0         | 9            | 48  |
| Carles Puyol       | 177  | 155 | 10    | 3       | 0.08    | 1.1               | 1.5           | 63.5       | 89.6       | 58.8       | 1.03      | 3.0         | 79           | 145 |
| Daniel Alves       | 222  | 202 | 15    | 59      | 0.37    | 1.0               | 2.3           | 65.6       | 82.9       | 88.4       | 2.27      | 8.0         | 101          | 181 |
| Fabio Cannavaro    | 3    | 3   | 0     | 0       | 0.00    | 1.7               | 2.7           | 88.9       | 78.0       | 19.7       | 1.67      | 0.0         | 1            | 8   |
| Gary Neville       | 3    | 3   | 0     | 0       | 0.00    | 0.0               | 0.4           | 50.0       | 75.2       | 78.1       | 2.23      | 0.0         | 1            | 3   |
| Gerard Piqué       | 333  | 310 | 25    | 4       | 0.09    | 1.1               | 1.0           | 60.3       | 90.5       | 69.2       | 0.92      | 22.0        | 140          | 284 |
| Giorgio Chiellini  | 31   | 26  | 1     | 0       | 0.04    | 1.5               | 0.8           | 48.9       | 86.9       | 68.9       | 1.46      | 1.0         | 15           | 25  |
| Javier Mascherano  | 181  | 159 | 1     | 2       | 0.02    | 1.4               | 2.0           | 63.2       | 90.7       | 75.8       | 1.43      | 6.1         | 77           | 153 |
| Javier Zanetti     | 1    | 1   | 0     | 0       | 0.00    | 0.0               | 0.0           | 0.0        | 87.5       | 21.2       | 1.32      | 0.0         | 1            | 0   |
| Jordi Alba         | 247  | 233 | 13    | 43      | 0.24    | 1.5               | 0.9           | 61.7       | 86.6       | 84.8       | 0.98      | 25.2        | 107          | 220 |
| Kolo Touré         | 48   | 44  | 2     | 1       | 0.07    | 1.2               | 1.2           | 55.4       | 80.5       | 45.1       | 1.04      | 0.0         | 18           | 39  |
| Leonardo Bonucci   | 46   | 41  | 6     | 1       | 0.17    | 1.4               | 0.7           | 55.1       | 86.6       | 70.1       | 1.01      | 3.0         | 23           | 35  |
| Marcelo            | 54   | 51  | 3     | 7       | 0.20    | 1.9               | 1.4           | 63.1       | 80.8       | 66.2       | 0.84      | 3.0         | 14           | 71  |
| Mats Hummels       | 11   | 10  | 0     | 0       | 0.00    | 1.9               | 2.0           | 61.8       | 86.4       | 67.0       | 0.78      | 0.0         | 2            | 14  |
| Pepe               | 50   | 47  | 4     | 1       | 0.11    | 1.7               | 1.2           | 70.7       | 86.0       | 57.7       | 1.17      | 3.0         | 12           | 63  |
| Philipp Lahm       | 5    | 5   | 1     | 0       | 0.20    | 1.2               | 2.0           | 62.5       | 87.4       | 78.0       | 0.60      | 0.0         | 2            | 4   |
| Thiago Silva       | 39   | 37  | 2     | 1       | 0.08    | 1.7               | 1.0           | 56.5       | 94.0       | 84.5       | 0.77      | 0.0         | 21           | 22  |

### Javier Mascherano: match-by-match

```rust

// ---- Javier Mascherano: match-by-match record ----
let pname = "Javier Mascherano";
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
Carles Puyol i Saforcada -> player_id 12420
Gerard Piqué Bernabéu -> player_id 11801
Javier Aldemar Zanetti -> player_id 16421
Mats Hummels -> player_id 16479
Jordi Alba Ramos -> player_id 11805
Daniel Alves da Silva -> player_id 12421
Javier Alejandro Mascherano -> player_id 11928
Kolo Habib Touré -> player_id 17209
Branislav Ivanović -> player_id 17116
Thiago Emiliano da Silva -> player_id 19357
Marcelo Vieira da Silva Júnior -> player_id 11859
Philipp Lahm -> player_id 16423
Ashley Cole -> player_id 16459
Gary Neville -> player_id 16639
Andrea Barzagli -> player_id 14667
Fabio Cannavaro -> player_id 13610
Giorgio Chiellini -> player_id 14665
Leonardo Bonucci -> player_id 14661
Kléper Laveran Lima Ferreira -> player_id 12364
player-match rows for the three players: 1739
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 1552 | bench-listed rows skipped: 187 | unresolved matches: 0
  Carles Puyol i Saforcada: 0 appearances
  Gerard Piqué Bernabéu: 0 appearances
  Javier Aldemar Zanetti: 0 appearances
  Mats Hummels: 11 appearances
  Jordi Alba Ramos: 0 appearances
  Daniel Alves da Silva: 0 appearances
  Javier Alejandro Mascherano: 0 appearances
  Kolo Habib Touré: 0 appearances
  Branislav Ivanović: 35 appearances
  Thiago Emiliano da Silva: 0 appearances
  Marcelo Vieira da Silva Júnior: 0 appearances
  Philipp Lahm: 5 appearances
  Ashley Cole: 33 appearances
  Gary Neville: 3 appearances
  Andrea Barzagli: 33 appearances
  Fabio Cannavaro: 3 appearances
  Giorgio Chiellini: 31 appearances
  Leonardo Bonucci: 46 appearances
  Kléper Laveran Lima Ferreira: 0 appearances
```

| player             | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| ------------------ | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Andrea Barzagli    | 33   | 30  | 1     | 0       | 0.03    | 1.0               | 0.8           | 56.1       | 87.9       | 67.2       | 0.37      | 0.0         | 18           | 22  |
| Ashley Cole        | 33   | 32  | 1     | 3       | 0.13    | 1.1               | 1.2           | 50.7       | 85.4       | 60.0       | 1.04      | 1.0         | 12           | 24  |
| Branislav Ivanović | 35   | 33  | 2     | 2       | 0.12    | 1.4               | 1.4           | 62.3       | 80.9       | 50.1       | 1.23      | 0.0         | 9            | 48  |
| Carles Puyol       | 177  | 155 | 10    | 3       | 0.08    | 1.1               | 1.5           | 63.5       | 89.6       | 58.8       | 1.03      | 3.0         | 79           | 145 |
| Daniel Alves       | 222  | 202 | 15    | 59      | 0.37    | 1.0               | 2.3           | 65.6       | 82.9       | 88.4       | 2.27      | 8.0         | 101          | 181 |
| Fabio Cannavaro    | 3    | 3   | 0     | 0       | 0.00    | 1.7               | 2.7           | 88.9       | 78.0       | 19.7       | 1.67      | 0.0         | 1            | 8   |
| Gary Neville       | 3    | 3   | 0     | 0       | 0.00    | 0.0               | 0.4           | 50.0       | 75.2       | 78.1       | 2.23      | 0.0         | 1            | 3   |
| Gerard Piqué       | 333  | 310 | 25    | 4       | 0.09    | 1.1               | 1.0           | 60.3       | 90.5       | 69.2       | 0.92      | 22.0        | 140          | 284 |
| Giorgio Chiellini  | 31   | 26  | 1     | 0       | 0.04    | 1.5               | 0.8           | 48.9       | 86.9       | 68.9       | 1.46      | 1.0         | 15           | 25  |
| Javier Mascherano  | 181  | 159 | 1     | 2       | 0.02    | 1.4               | 2.0           | 63.2       | 90.7       | 75.8       | 1.43      | 6.1         | 77           | 153 |
| Javier Zanetti     | 1    | 1   | 0     | 0       | 0.00    | 0.0               | 0.0           | 0.0        | 87.5       | 21.2       | 1.32      | 0.0         | 1            | 0   |
| Jordi Alba         | 247  | 233 | 13    | 43      | 0.24    | 1.5               | 0.9           | 61.7       | 86.6       | 84.8       | 0.98      | 25.2        | 107          | 220 |
| Kolo Touré         | 48   | 44  | 2     | 1       | 0.07    | 1.2               | 1.2           | 55.4       | 80.5       | 45.1       | 1.04      | 0.0         | 18           | 39  |
| Leonardo Bonucci   | 46   | 41  | 6     | 1       | 0.17    | 1.4               | 0.7           | 55.1       | 86.6       | 70.1       | 1.01      | 3.0         | 23           | 35  |
| Marcelo            | 54   | 51  | 3     | 7       | 0.20    | 1.9               | 1.4           | 63.1       | 80.8       | 66.2       | 0.84      | 3.0         | 14           | 71  |
| Mats Hummels       | 11   | 10  | 0     | 0       | 0.00    | 1.9               | 2.0           | 61.8       | 86.4       | 67.0       | 0.78      | 0.0         | 2            | 14  |
| Pepe               | 50   | 47  | 4     | 1       | 0.11    | 1.7               | 1.2           | 70.7       | 86.0       | 57.7       | 1.17      | 3.0         | 12           | 63  |
| Philipp Lahm       | 5    | 5   | 1     | 0       | 0.20    | 1.2               | 2.0           | 62.5       | 87.4       | 78.0       | 0.60      | 0.0         | 2            | 4   |
| Thiago Silva       | 39   | 37  | 2     | 1       | 0.08    | 1.7               | 1.0           | 56.5       | 94.0       | 84.5       | 0.77      | 0.0         | 21           | 22  |

| date       | competition | opponent            | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | ------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2007-05-23 | Europe      | A Milan             | 1-2   | L   | 77   | 1   | 6-1       | 82.1   | 1     | 0   |     |
| 2010-09-11 | La Liga     | H Hercules          | 0-2   | L   | 45   | 0   | 1-0       | 93.9   | 3     | 0   |     |
| 2010-09-19 | La Liga     | A Atlético Madrid   | 2-1   | W   | 91   | 0   | 0-0       | 0.0    | 1     | 0   |     |
| 2010-10-03 | La Liga     | H Mallorca          | 1-1   | D   | 89   | 0   | 1-3       | 95.0   | 1     | 0   |     |
| 2010-11-07 | La Liga     | A Getafe            | 3-1   | W   | 90   | 1   | 4-2       | 88.9   | 1     | 0   |     |
| 2010-11-20 | La Liga     | A Almeria           | 8-0   | W   | 90   | 0   | 3-2       | 98.1   | 1     | 0   | CS  |
| 2010-12-12 | La Liga     | H Real Sociedad     | 5-0   | W   | 51   | 1   | 2-0       | 94.1   | 3     | 0   | CS  |
| 2011-01-08 | La Liga     | A La Coruna         | 4-0   | W   | 90   | 2   | 3-4       | 95.5   | 3     | 0   | CS  |
| 2011-02-12 | La Liga     | A Sporting Gijón    | 1-1   | D   | 90   | 0   | 4-1       | 90.2   | 3     | 0   |     |
| 2011-02-20 | La Liga     | H Athletic Club     | 2-1   | W   | 64   | 2   | 6-0       | 89.2   | 2     | 0   |     |
| 2011-03-02 | La Liga     | A Valencia          | 1-0   | W   | 62   | 1   | 7-3       | 82.5   | 0     | 0   | CS  |
| 2011-03-05 | La Liga     | H Real Zaragoza     | 1-0   | W   | 90   | 6   | 5-1       | 91.2   | 0     | 0   | CS  |
| 2011-03-19 | La Liga     | H Getafe            | 2-1   | W   | 90   | 3   | 0-1       | 92.0   | 6     | 0   |     |
| 2011-04-02 | La Liga     | A Villarreal        | 1-0   | W   | 15   | 2   | 1-4       | 96.6   | 1     | 0   | CS  |
| 2011-04-09 | La Liga     | H Almeria           | 3-1   | W   | 53   | 0   | 0-1       | 93.8   | 2     | 0   |     |
| 2011-04-23 | La Liga     | H Osasuna           | 2-0   | W   | 90   | 0   | 5-3       | 90.9   | 0     | 0   | CS  |
| 2011-05-08 | La Liga     | H Espanyol          | 2-0   | W   | 90   | 1   | 2-0       | 89.6   | 2     | 0   | CS  |
| 2011-05-11 | La Liga     | A Levante           | 1-1   | D   | 90   | 0   | 0-0       | 91.4   | 2     | 0   |     |
| 2011-05-28 | Europe      | H Manchester United | 3-1   | W   | 89   | 3   | 1-1       | 85.5   | 0     | 0   |     |
| 2011-08-29 | La Liga     | H Villarreal        | 5-0   | W   | 90   | 1   | 1-1       | 92.9   | 3     | 0   | CS  |
| 2011-09-17 | La Liga     | H Osasuna           | 8-0   | W   | 55   | 2   | 2-1       | 95.8   | 0     | 0   | CS  |
| 2011-09-21 | La Liga     | A Valencia          | 2-2   | D   | 62   | 5   | 3-1       | 86.6   | 1     | 0   |     |
| 2011-09-24 | La Liga     | H Atlético Madrid   | 5-0   | W   | 53   | 2   | 1-0       | 96.4   | 3     | 0   | CS  |
| 2011-10-02 | La Liga     | A Sporting Gijón    | 1-0   | W   | 90   | 0   | 5-2       | 90.9   | 0     | 0   | CS  |
| 2011-10-22 | La Liga     | H Sevilla           | 0-0   | D   | 90   | 1   | 2-2       | 96.0   | 2     | 1   | CS  |
| 2011-10-25 | La Liga     | A Granada           | 1-0   | W   | 90   | 1   | 1-1       | 95.9   | 0     | 0   | CS  |
| 2011-10-29 | La Liga     | H Mallorca          | 5-0   | W   | 60   | 2   | 2-2       | 90.8   | 3     | 0   | CS  |
| 2011-11-06 | La Liga     | A Athletic Club     | 2-2   | D   | 81   | 1   | 4-1       | 83.8   | 2     | 0   |     |
| 2011-11-29 | La Liga     | H Rayo Vallecano    | 4-0   | W   | 90   | 1   | 3-6       | 81.0   | 0     | 0   | CS  |
| 2011-12-03 | La Liga     | H Levante           | 5-0   | W   | 36   | 0   | 3-2       | 90.0   | 0     | 0   | CS  |
| 2012-01-15 | La Liga     | H Real Betis        | 4-2   | W   | 90   | 0   | 2-3       | 92.3   | 0     | 0   |     |
| 2012-01-22 | La Liga     | A Malaga            | 4-1   | W   | 90   | 1   | 0-1       | 94.2   | 1     | 0   |     |
| 2012-01-28 | La Liga     | A Villarreal        | 0-0   | D   | 59   | 1   | 1-0       | 90.7   | 2     | 0   | CS  |
| 2012-02-04 | La Liga     | H Real Sociedad     | 2-1   | W   | 83   | 6   | 4-1       | 91.9   | 0     | 0   |     |
| 2012-02-11 | La Liga     | A Osasuna           | 2-3   | L   | 70   | 4   | 1-1       | 82.9   | 0     | 1   |     |
| 2012-02-26 | La Liga     | A Atlético Madrid   | 2-1   | W   | 90   | 0   | 5-1       | 91.7   | 1     | 0   |     |
| 2012-03-11 | La Liga     | A Racing Santander  | 2-0   | W   | 77   | 2   | 2-1       | 90.9   | 0     | 0   | CS  |
| 2012-03-17 | La Liga     | A Sevilla           | 2-0   | W   | 90   | 2   | 2-3       | 85.5   | 1     | 0   | CS  |
| 2012-03-20 | La Liga     | H Granada           | 5-3   | W   | 45   | 0   | 0-0       | 94.4   | 2     | 1   |     |
| 2012-03-24 | La Liga     | A Mallorca          | 2-0   | W   | 59   | 1   | 3-0       | 79.7   | 0     | 0   | CS  |
| 2012-03-31 | La Liga     | H Athletic Club     | 2-0   | W   | 90   | 1   | 3-0       | 82.1   | 1     | 0   | CS  |
| 2012-04-07 | La Liga     | A Real Zaragoza     | 4-1   | W   | 90   | 1   | 1-1       | 90.5   | 0     | 0   |     |
| 2012-04-10 | La Liga     | H Getafe            | 4-0   | W   | 83   | 0   | 2-0       | 91.4   | 0     | 0   | CS  |
| 2012-04-14 | La Liga     | A Levante           | 2-1   | W   | 75   | 1   | 3-1       | 88.4   | 2     | 0   |     |
| 2012-04-21 | La Liga     | H Real Madrid       | 1-2   | L   | 90   | 1   | 1-1       | 87.1   | 1     | 0   |     |
| 2012-04-29 | La Liga     | A Rayo Vallecano    | 7-0   | W   | 90   | 0   | 2-0       | 86.9   | 0     | 0   | CS  |
| 2012-05-02 | La Liga     | H Malaga            | 4-1   | W   | 90   | 3   | 3-1       | 86.8   | 1     | 0   |     |
| 2012-05-05 | La Liga     | H Espanyol          | 4-0   | W   | 90   | 1   | 1-3       | 88.2   | 5     | 0   | CS  |
| 2012-05-12 | La Liga     | A Real Betis        | 2-2   | D   | 90   | 0   | 2-4       | 97.9   | 1     | 0   |     |
| 2012-08-19 | La Liga     | H Real Sociedad     | 5-1   | W   | 90   | 2   | 0-0       | 91.2   | 1     | 0   |     |
| 2012-09-02 | La Liga     | H Valencia          | 1-0   | W   | 90   | 1   | 1-1       | 88.6   | 2     | 0   | CS  |
| 2012-09-22 | La Liga     | H Granada           | 2-0   | W   | 90   | 0   | 1-4       | 92.8   | 1     | 0   | CS  |
| 2012-09-29 | La Liga     | A Sevilla           | 3-2   | W   | 78   | 1   | 1-1       | 84.6   | 1     | 0   |     |
| 2012-10-07 | La Liga     | H Real Madrid       | 2-2   | D   | 90   | 0   | 0-3       | 89.3   | 2     | 0   |     |
| 2012-10-20 | La Liga     | A La Coruna         | 5-4   | W   | 53   | 0   | 0-0       | 97.6   | 4     | 0   |     |
| 2012-11-03 | La Liga     | H Celta Vigo        | 3-1   | W   | 90   | 2   | 1-0       | 96.2   | 4     | 0   |     |
| 2012-11-11 | La Liga     | A Mallorca          | 4-2   | W   | 83   | 0   | 0-0       | 93.2   | 2     | 0   |     |
| 2012-12-01 | La Liga     | H Athletic Club     | 5-1   | W   | 90   | 2   | 0-1       | 85.9   | 0     | 0   |     |
| 2012-12-22 | La Liga     | A Real Valladolid   | 3-1   | W   | 90   | 2   | 1-2       | 89.2   | 0     | 0   |     |
| 2013-01-13 | La Liga     | A Malaga            | 3-1   | W   | 90   | 2   | 1-1       | 93.1   | 2     | 0   |     |
| 2013-01-19 | La Liga     | A Real Sociedad     | 2-3   | L   | 64   | 1   | 2-1       | 90.3   | 0     | 0   |     |
| 2013-01-27 | La Liga     | H Osasuna           | 5-1   | W   | 90   | 0   | 4-0       | 94.4   | 0     | 0   |     |
| 2013-02-03 | La Liga     | A Valencia          | 1-1   | D   | 54   | 0   | 1-0       | 83.3   | 2     | 0   |     |
| 2013-02-16 | La Liga     | A Granada           | 2-1   | W   | 37   | 0   | 2-0       | 88.9   | 0     | 0   |     |
| 2013-02-23 | La Liga     | H Sevilla           | 2-1   | W   | 90   | 1   | 0-1       | 88.4   | 3     | 0   |     |
| 2013-03-02 | La Liga     | A Real Madrid       | 1-2   | L   | 90   | 0   | 2-2       | 90.5   | 1     | 0   |     |
| 2013-03-09 | La Liga     | H La Coruna         | 2-0   | W   | 90   | 2   | 3-2       | 92.6   | 0     | 0   | CS  |
| 2013-03-17 | La Liga     | H Rayo Vallecano    | 3-1   | W   | 90   | 4   | 1-0       | 85.2   | 1     | 0   |     |
| 2013-08-18 | La Liga     | H Levante           | 7-0   | W   | 90   | 1   | 2-2       | 93.7   | 1     | 0   | CS  |
| 2013-09-01 | La Liga     | A Valencia          | 3-2   | W   | 90   | 0   | 0-1       | 80.9   | 0     | 0   |     |
| 2013-09-14 | La Liga     | H Sevilla           | 3-2   | W   | 90   | 2   | 6-3       | 88.7   | 1     | 0   |     |
| 2013-09-21 | La Liga     | A Rayo Vallecano    | 4-0   | W   | 90   | 0   | 3-0       | 72.2   | 1     | 0   | CS  |
| 2013-09-24 | La Liga     | H Real Sociedad     | 4-1   | W   | 34   | 1   | 0-0       | 86.2   | 0     | 0   |     |
| 2013-10-26 | La Liga     | H Real Madrid       | 2-1   | W   | 1    | 1   | 2-1       | 75.8   | 1     | 0   |     |
| 2013-11-01 | La Liga     | H Espanyol          | 1-0   | W   | 88   | 3   | 2-1       | 90.0   | 2     | 0   | CS  |
| 2014-01-11 | La Liga     | A Atlético Madrid   | 0-0   | D   | 90   | 0   | 3-3       | 89.6   | 1     | 0   | CS  |
| 2014-01-19 | La Liga     | A Levante           | 1-1   | D   | 90   | 1   | 1-0       | 88.0   | 1     | 0   |     |
| 2014-01-26 | La Liga     | H Malaga            | 3-0   | W   | 90   | 3   | 4-1       | 94.7   | 1     | 0   | CS  |
| 2014-02-01 | La Liga     | H Valencia          | 2-3   | L   | 90   | 0   | 1-1       | 92.2   | 2     | 0   |     |
| 2014-03-02 | La Liga     | H Almeria           | 4-1   | W   | 90   | 1   | 1-0       | 94.2   | 3     | 0   |     |
| 2014-03-08 | La Liga     | A Real Valladolid   | 0-1   | L   | 90   | 1   | 2-1       | 88.5   | 0     | 0   |     |
| 2014-03-16 | La Liga     | H Osasuna           | 7-0   | W   | 81   | 0   | 2-0       | 88.9   | 2     | 0   | CS  |
| 2014-03-23 | La Liga     | A Real Madrid       | 4-3   | W   | 90   | 0   | 1-0       | 83.8   | 4     | 0   |     |
| 2014-03-26 | La Liga     | H Celta Vigo        | 3-0   | W   | 53   | 0   | 1-2       | 95.2   | 1     | 0   | CS  |
| 2014-03-29 | La Liga     | A Espanyol          | 1-0   | W   | 23   | 0   | 2-1       | 87.2   | 0     | 0   | CS  |
| 2014-04-05 | La Liga     | H Real Betis        | 3-1   | W   | 90   | 2   | 0-1       | 89.6   | 2     | 0   |     |
| 2014-04-12 | La Liga     | A Granada           | 0-1   | L   | 90   | 0   | 1-1       | 91.7   | 1     | 0   |     |
| 2014-04-20 | La Liga     | H Athletic Club     | 2-1   | W   | 90   | 4   | 1-0       | 72.9   | 0     | 0   |     |
| 2014-04-27 | La Liga     | A Villarreal        | 3-2   | W   | 90   | 0   | 0-1       | 92.9   | 3     | 0   |     |
| 2014-05-03 | La Liga     | H Getafe            | 2-2   | D   | 65   | 1   | 1-1       | 96.9   | 1     | 0   |     |
| 2014-05-11 | La Liga     | A Elche             | 0-0   | D   | 90   | 1   | 1-1       | 94.4   | 2     | 0   | CS  |
| 2014-05-17 | La Liga     | H Atlético Madrid   | 1-1   | D   | 90   | 2   | 5-1       | 84.4   | 1     | 0   |     |
| 2014-08-24 | La Liga     | H Elche             | 3-0   | W   | 47   | 0   | 2-0       | 97.6   | 1     | 0   | CS  |
| 2014-09-13 | La Liga     | H Athletic Club     | 2-0   | W   | 45   | 1   | 2-1       | 87.2   | 0     | 0   | CS  |
| 2014-09-21 | La Liga     | A Levante           | 5-0   | W   | 90   | 0   | 1-0       | 100.0  | 1     | 0   | CS  |
| 2014-09-27 | La Liga     | H Granada           | 6-0   | W   | 66   | 2   | 4-2       | 90.7   | 2     | 0   | CS  |
| 2014-10-18 | La Liga     | H Eibar             | 3-0   | W   | 90   | 2   | 2-1       | 95.9   | 2     | 0   | CS  |
| 2014-10-25 | La Liga     | A Real Madrid       | 1-3   | L   | 90   | 2   | 5-0       | 96.1   | 1     | 0   |     |
| 2014-11-01 | La Liga     | H Celta Vigo        | 0-1   | L   | 90   | 0   | 3-0       | 77.4   | 2     | 0   |     |
| 2014-11-08 | La Liga     | A Almeria           | 2-1   | W   | 90   | 2   | 3-1       | 93.1   | 0     | 0   |     |
| 2014-11-30 | La Liga     | A Valencia          | 1-0   | W   | 68   | 0   | 3-0       | 91.3   | 1     | 0   | CS  |
| 2014-12-07 | La Liga     | H Espanyol          | 5-1   | W   | 82   | 1   | 2-2       | 94.9   | 2     | 0   |     |
| 2014-12-20 | La Liga     | H Cordoba           | 5-0   | W   | 90   | 0   | 3-3       | 95.1   | 1     | 0   | CS  |
| 2015-01-04 | La Liga     | A Real Sociedad     | 0-1   | L   | 69   | 1   | 2-2       | 95.3   | 1     | 0   |     |
| 2015-01-11 | La Liga     | H Atlético Madrid   | 3-1   | W   | 90   | 0   | 1-1       | 92.8   | 3     | 0   |     |
| 2015-01-18 | La Liga     | A La Coruna         | 4-0   | W   | 65   | 3   | 0-1       | 83.1   | 0     | 0   | CS  |
| 2015-01-24 | La Liga     | A Elche             | 6-0   | W   | 69   | 2   | 3-1       | 91.6   | 2     | 0   | CS  |
| 2015-02-01 | La Liga     | H Villarreal        | 3-2   | W   | 70   | 1   | 1-2       | 92.7   | 0     | 0   |     |
| 2015-02-15 | La Liga     | H Levante           | 5-0   | W   | 90   | 3   | 0-0       | 95.0   | 0     | 0   | CS  |
| 2015-02-21 | La Liga     | H Malaga            | 0-1   | L   | 78   | 0   | 1-0       | 92.3   | 0     | 0   |     |
| 2015-02-28 | La Liga     | A Granada           | 3-1   | W   | 74   | 1   | 2-2       | 82.0   | 2     | 0   |     |
| 2015-03-08 | La Liga     | H Rayo Vallecano    | 6-1   | W   | 59   | 0   | 0-0       | 78.3   | 1     | 0   |     |
| 2015-03-22 | La Liga     | H Real Madrid       | 2-1   | W   | 90   | 0   | 0-0       | 95.5   | 2     | 0   |     |
| 2015-04-08 | La Liga     | H Almeria           | 4-0   | W   | 90   | 0   | 1-0       | 98.5   | 1     | 0   | CS  |
| 2015-04-18 | La Liga     | H Valencia          | 2-0   | W   | 45   | 0   | 3-2       | 84.6   | 1     | 0   | CS  |
| 2015-04-25 | La Liga     | A Espanyol          | 2-0   | W   | 90   | 0   | 3-0       | 84.6   | 2     | 0   | CS  |
| 2015-05-02 | La Liga     | A Cordoba           | 8-0   | W   | 61   | 0   | 0-1       | 93.7   | 0     | 0   | CS  |
| 2015-05-09 | La Liga     | H Real Sociedad     | 2-0   | W   | 61   | 1   | 2-0       | 88.3   | 1     | 0   | CS  |
| 2015-05-17 | La Liga     | A Atlético Madrid   | 1-0   | W   | 90   | 0   | 1-1       | 88.3   | 0     | 0   | CS  |
| 2015-06-06 | Europe      | A Juventus          | 3-1   | W   | 91   | 1   | 1-1       | 87.0   | 0     | 0   |     |
| 2015-08-23 | La Liga     | A Athletic Club     | 1-0   | W   | 67   | 0   | 2-0       | 86.0   | 1     | 0   | CS  |
| 2015-08-29 | La Liga     | H Malaga            | 1-0   | W   | 90   | 1   | 2-1       | 89.7   | 0     | 0   | CS  |
| 2015-09-12 | La Liga     | A Atlético Madrid   | 2-1   | W   | 90   | 1   | 1-0       | 94.6   | 0     | 0   |     |
| 2015-09-20 | La Liga     | H Levante           | 4-1   | W   | 90   | 0   | 1-1       | 98.6   | 2     | 0   |     |
| 2015-09-23 | La Liga     | A Celta Vigo        | 1-4   | L   | 90   | 1   | 3-0       | 81.8   | 1     | 0   |     |
| 2015-09-26 | La Liga     | H Las Palmas        | 2-1   | W   | 90   | 4   | 2-3       | 96.4   | 3     | 0   |     |
| 2015-10-03 | La Liga     | A Sevilla           | 1-2   | L   | 62   | 4   | 2-1       | 93.5   | 0     | 0   |     |
| 2015-10-25 | La Liga     | H Eibar             | 3-1   | W   | 90   | 1   | 4-2       | 87.7   | 1     | 0   |     |
| 2015-11-21 | La Liga     | A Real Madrid       | 4-0   | W   | 27   | 0   | 0-0       | 95.0   | 1     | 0   | CS  |
| 2015-11-28 | La Liga     | H Real Sociedad     | 4-0   | W   | 68   | 2   | 1-0       | 95.7   | 2     | 0   | CS  |
| 2015-12-05 | La Liga     | A Valencia          | 1-1   | D   | 15   | 1   | 0-0       | 94.8   | 1     | 0   |     |
| 2015-12-12 | La Liga     | H La Coruna         | 2-2   | D   | 90   | 1   | 1-0       | 92.6   | 1     | 0   |     |
| 2015-12-30 | La Liga     | H Real Betis        | 4-0   | W   | 56   | 0   | 0-0       | 91.5   | 1     | 0   | CS  |
| 2016-01-02 | La Liga     | A Espanyol          | 0-0   | D   | 90   | 0   | 1-0       | 91.5   | 1     | 1   | CS  |
| 2016-01-17 | La Liga     | H Athletic Club     | 6-0   | W   | 70   | 1   | 2-0       | 90.4   | 1     | 0   | CS  |
| 2016-01-23 | La Liga     | A Malaga            | 2-1   | W   | 90   | 0   | 1-1       | 84.4   | 0     | 0   |     |
| 2016-01-30 | La Liga     | H Atlético Madrid   | 2-1   | W   | 90   | 0   | 3-2       | 97.2   | 1     | 0   |     |
| 2016-02-07 | La Liga     | A Levante           | 2-0   | W   | 90   | 1   | 3-0       | 91.3   | 0     | 0   | CS  |
| 2016-02-14 | La Liga     | H Celta Vigo        | 6-1   | W   | 90   | 2   | 1-0       | 92.6   | 0     | 0   |     |
| 2016-02-20 | La Liga     | A Las Palmas        | 2-1   | W   | 71   | 0   | 3-2       | 85.5   | 0     | 0   |     |
| 2016-03-03 | La Liga     | A Rayo Vallecano    | 5-1   | W   | 78   | 1   | 0-1       | 88.5   | 0     | 0   |     |
| 2016-03-06 | La Liga     | A Eibar             | 4-0   | W   | 79   | 2   | 1-2       | 93.2   | 1     | 0   | CS  |
| 2016-03-20 | La Liga     | A Villarreal        | 2-2   | D   | 54   | 2   | 0-2       | 87.3   | 3     | 0   |     |
| 2016-04-02 | La Liga     | H Real Madrid       | 1-2   | L   | 90   | 2   | 1-0       | 94.9   | 2     | 0   |     |
| 2016-04-09 | La Liga     | A Real Sociedad     | 0-1   | L   | 90   | 1   | 2-0       | 75.3   | 0     | 1   |     |
| 2016-04-17 | La Liga     | H Valencia          | 1-2   | L   | 90   | 2   | 2-3       | 92.7   | 1     | 0   |     |
| 2016-04-20 | La Liga     | A La Coruna         | 8-0   | W   | 90   | 5   | 0-1       | 88.7   | 0     | 0   | CS  |
| 2016-04-23 | La Liga     | H Sporting Gijón    | 6-0   | W   | 90   | 2   | 2-0       | 98.5   | 1     | 0   | CS  |
| 2016-04-30 | La Liga     | A Real Betis        | 2-0   | W   | 90   | 1   | 0-2       | 96.7   | 1     | 0   | CS  |
| 2016-05-08 | La Liga     | H Espanyol          | 5-0   | W   | 90   | 0   | 0-1       | 93.2   | 4     | 0   | CS  |
| 2016-05-14 | La Liga     | A Granada           | 3-0   | W   | 74   | 0   | 2-0       | 94.9   | 1     | 0   | CS  |
| 2016-09-10 | La Liga     | H Alaves            | 1-2   | L   | 90   | 1   | 0-0       | 94.3   | 1     | 0   |     |
| 2016-09-17 | La Liga     | A Leganes           | 5-1   | W   | 90   | 1   | 4-0       | 85.7   | 0     | 0   |     |
| 2016-09-21 | La Liga     | H Atlético Madrid   | 1-1   | D   | 90   | 1   | 1-1       | 94.9   | 0     | 0   |     |
| 2016-10-15 | La Liga     | H La Coruna         | 4-0   | W   | 90   | 0   | 2-2       | 93.8   | 0     | 0   | CS  |
| 2016-10-22 | La Liga     | A Valencia          | 3-2   | W   | 90   | 0   | 1-0       | 93.3   | 1     | 0   |     |
| 2016-10-29 | La Liga     | H Granada           | 1-0   | W   | 90   | 1   | 0-0       | 91.0   | 0     | 0   | CS  |
| 2016-11-06 | La Liga     | A Sevilla           | 2-1   | W   | 90   | 2   | 3-0       | 95.6   | 3     | 0   |     |
| 2016-11-27 | La Liga     | A Real Sociedad     | 1-1   | D   | 90   | 2   | 3-3       | 76.1   | 1     | 0   |     |
| 2016-12-03 | La Liga     | H Real Madrid       | 1-1   | D   | 90   | 4   | 0-1       | 88.9   | 1     | 1   |     |
| 2016-12-18 | La Liga     | H Espanyol          | 4-1   | W   | 74   | 3   | 2-2       | 92.8   | 1     | 0   |     |
| 2017-01-08 | La Liga     | A Villarreal        | 1-1   | D   | 90   | 0   | 1-1       | 94.2   | 2     | 0   |     |
| 2017-01-14 | La Liga     | H Las Palmas        | 5-0   | W   | 74   | 1   | 2-0       | 95.7   | 2     | 0   | CS  |
| 2017-03-01 | La Liga     | H Sporting Gijón    | 6-1   | W   | 90   | 0   | 1-1       | 90.8   | 1     | 0   |     |
| 2017-03-12 | La Liga     | A La Coruna         | 1-2   | L   | 90   | 0   | 2-0       | 93.9   | 1     | 0   |     |
| 2017-03-19 | La Liga     | H Valencia          | 4-2   | W   | 90   | 0   | 1-2       | 91.4   | 0     | 0   |     |
| 2017-04-05 | La Liga     | H Sevilla           | 3-0   | W   | 90   | 3   | 3-3       | 87.9   | 1     | 0   | CS  |
| 2017-04-08 | La Liga     | A Malaga            | 0-2   | L   | 46   | 6   | 0-0       | 84.2   | 5     | 0   |     |
| 2017-04-26 | La Liga     | H Osasuna           | 7-1   | W   | 90   | 0   | 2-2       | 93.3   | 0     | 0   |     |
| 2017-04-29 | La Liga     | A Espanyol          | 3-0   | W   | 82   | 0   | 1-0       | 72.7   | 0     | 0   | CS  |
| 2017-08-20 | La Liga     | H Real Betis        | 2-0   | W   | 90   | 0   | 2-1       | 91.2   | 4     | 0   | CS  |
| 2017-09-19 | La Liga     | H Eibar             | 6-1   | W   | 90   | 4   | 1-1       | 91.4   | 2     | 0   |     |
| 2017-09-23 | La Liga     | A Girona            | 3-0   | W   | 90   | 3   | 1-0       | 85.6   | 0     | 0   | CS  |
| 2017-10-01 | La Liga     | H Las Palmas        | 3-0   | W   | 90   | 6   | 1-1       | 91.1   | 1     | 0   | CS  |
| 2017-10-21 | La Liga     | H Malaga            | 2-0   | W   | 90   | 1   | 3-2       | 93.5   | 1     | 0   | CS  |
| 2017-11-04 | La Liga     | H Sevilla           | 2-1   | W   | 89   | 0   | 0-1       | 100.0  | 0     | 0   |     |
| 2018-01-07 | La Liga     | H Levante           | 3-0   | W   | 90   | 3   | 1-0       | 94.3   | 1     | 0   | CS  |
| 2018-06-16 | Other       | H Iceland           | 1-1   | D   | 83   | 1   | 1-0       | 93.1   | 6     | 0   |     |
| 2018-06-21 | Other       | H Croatia           | 0-3   | L   | 70   | 2   | 0-0       | 88.5   | 5     | 0   |     |
| 2018-06-26 | Other       | A Nigeria           | 2-1   | W   | 86   | 3   | 3-1       | 86.7   | 2     | 0   |     |
| 2018-06-30 | Other       | A France            | 3-4   | L   | 67   | 0   | 3-1       | 85.0   | 4     | 0   |     |

### Javier Mascherano: season-by-season

```rust

// ---- Javier Mascherano: season-by-season defensive record ----
let pname = "Javier Mascherano";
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
Carles Puyol i Saforcada -> player_id 12420
Gerard Piqué Bernabéu -> player_id 11801
Javier Aldemar Zanetti -> player_id 16421
Mats Hummels -> player_id 16479
Jordi Alba Ramos -> player_id 11805
Daniel Alves da Silva -> player_id 12421
Javier Alejandro Mascherano -> player_id 11928
Kolo Habib Touré -> player_id 17209
Branislav Ivanović -> player_id 17116
Thiago Emiliano da Silva -> player_id 19357
Marcelo Vieira da Silva Júnior -> player_id 11859
Philipp Lahm -> player_id 16423
Ashley Cole -> player_id 16459
Gary Neville -> player_id 16639
Andrea Barzagli -> player_id 14667
Fabio Cannavaro -> player_id 13610
Giorgio Chiellini -> player_id 14665
Leonardo Bonucci -> player_id 14661
Kléper Laveran Lima Ferreira -> player_id 12364
player-match rows for the three players: 1739
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 1552 | bench-listed rows skipped: 187 | unresolved matches: 0
  Carles Puyol i Saforcada: 0 appearances
  Gerard Piqué Bernabéu: 0 appearances
  Javier Aldemar Zanetti: 0 appearances
  Mats Hummels: 11 appearances
  Jordi Alba Ramos: 0 appearances
  Daniel Alves da Silva: 0 appearances
  Javier Alejandro Mascherano: 0 appearances
  Kolo Habib Touré: 0 appearances
  Branislav Ivanović: 35 appearances
  Thiago Emiliano da Silva: 0 appearances
  Marcelo Vieira da Silva Júnior: 0 appearances
  Philipp Lahm: 5 appearances
  Ashley Cole: 33 appearances
  Gary Neville: 3 appearances
  Andrea Barzagli: 33 appearances
  Fabio Cannavaro: 3 appearances
  Giorgio Chiellini: 31 appearances
  Leonardo Bonucci: 46 appearances
  Kléper Laveran Lima Ferreira: 0 appearances
```

| player             | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| ------------------ | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Andrea Barzagli    | 33   | 30  | 1     | 0       | 0.03    | 1.0               | 0.8           | 56.1       | 87.9       | 67.2       | 0.37      | 0.0         | 18           | 22  |
| Ashley Cole        | 33   | 32  | 1     | 3       | 0.13    | 1.1               | 1.2           | 50.7       | 85.4       | 60.0       | 1.04      | 1.0         | 12           | 24  |
| Branislav Ivanović | 35   | 33  | 2     | 2       | 0.12    | 1.4               | 1.4           | 62.3       | 80.9       | 50.1       | 1.23      | 0.0         | 9            | 48  |
| Carles Puyol       | 177  | 155 | 10    | 3       | 0.08    | 1.1               | 1.5           | 63.5       | 89.6       | 58.8       | 1.03      | 3.0         | 79           | 145 |
| Daniel Alves       | 222  | 202 | 15    | 59      | 0.37    | 1.0               | 2.3           | 65.6       | 82.9       | 88.4       | 2.27      | 8.0         | 101          | 181 |
| Fabio Cannavaro    | 3    | 3   | 0     | 0       | 0.00    | 1.7               | 2.7           | 88.9       | 78.0       | 19.7       | 1.67      | 0.0         | 1            | 8   |
| Gary Neville       | 3    | 3   | 0     | 0       | 0.00    | 0.0               | 0.4           | 50.0       | 75.2       | 78.1       | 2.23      | 0.0         | 1            | 3   |
| Gerard Piqué       | 333  | 310 | 25    | 4       | 0.09    | 1.1               | 1.0           | 60.3       | 90.5       | 69.2       | 0.92      | 22.0        | 140          | 284 |
| Giorgio Chiellini  | 31   | 26  | 1     | 0       | 0.04    | 1.5               | 0.8           | 48.9       | 86.9       | 68.9       | 1.46      | 1.0         | 15           | 25  |
| Javier Mascherano  | 181  | 159 | 1     | 2       | 0.02    | 1.4               | 2.0           | 63.2       | 90.7       | 75.8       | 1.43      | 6.1         | 77           | 153 |
| Javier Zanetti     | 1    | 1   | 0     | 0       | 0.00    | 0.0               | 0.0           | 0.0        | 87.5       | 21.2       | 1.32      | 0.0         | 1            | 0   |
| Jordi Alba         | 247  | 233 | 13    | 43      | 0.24    | 1.5               | 0.9           | 61.7       | 86.6       | 84.8       | 0.98      | 25.2        | 107          | 220 |
| Kolo Touré         | 48   | 44  | 2     | 1       | 0.07    | 1.2               | 1.2           | 55.4       | 80.5       | 45.1       | 1.04      | 0.0         | 18           | 39  |
| Leonardo Bonucci   | 46   | 41  | 6     | 1       | 0.17    | 1.4               | 0.7           | 55.1       | 86.6       | 70.1       | 1.01      | 3.0         | 23           | 35  |
| Marcelo            | 54   | 51  | 3     | 7       | 0.20    | 1.9               | 1.4           | 63.1       | 80.8       | 66.2       | 0.84      | 3.0         | 14           | 71  |
| Mats Hummels       | 11   | 10  | 0     | 0       | 0.00    | 1.9               | 2.0           | 61.8       | 86.4       | 67.0       | 0.78      | 0.0         | 2            | 14  |
| Pepe               | 50   | 47  | 4     | 1       | 0.11    | 1.7               | 1.2           | 70.7       | 86.0       | 57.7       | 1.17      | 3.0         | 12           | 63  |
| Philipp Lahm       | 5    | 5   | 1     | 0       | 0.20    | 1.2               | 2.0           | 62.5       | 87.4       | 78.0       | 0.60      | 0.0         | 2            | 4   |
| Thiago Silva       | 39   | 37  | 2     | 1       | 0.08    | 1.7               | 1.0           | 56.5       | 94.0       | 84.5       | 0.77      | 0.0         | 21           | 22  |

| date       | competition | opponent            | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | ------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2007-05-23 | Europe      | A Milan             | 1-2   | L   | 77   | 1   | 6-1       | 82.1   | 1     | 0   |     |
| 2010-09-11 | La Liga     | H Hercules          | 0-2   | L   | 45   | 0   | 1-0       | 93.9   | 3     | 0   |     |
| 2010-09-19 | La Liga     | A Atlético Madrid   | 2-1   | W   | 91   | 0   | 0-0       | 0.0    | 1     | 0   |     |
| 2010-10-03 | La Liga     | H Mallorca          | 1-1   | D   | 89   | 0   | 1-3       | 95.0   | 1     | 0   |     |
| 2010-11-07 | La Liga     | A Getafe            | 3-1   | W   | 90   | 1   | 4-2       | 88.9   | 1     | 0   |     |
| 2010-11-20 | La Liga     | A Almeria           | 8-0   | W   | 90   | 0   | 3-2       | 98.1   | 1     | 0   | CS  |
| 2010-12-12 | La Liga     | H Real Sociedad     | 5-0   | W   | 51   | 1   | 2-0       | 94.1   | 3     | 0   | CS  |
| 2011-01-08 | La Liga     | A La Coruna         | 4-0   | W   | 90   | 2   | 3-4       | 95.5   | 3     | 0   | CS  |
| 2011-02-12 | La Liga     | A Sporting Gijón    | 1-1   | D   | 90   | 0   | 4-1       | 90.2   | 3     | 0   |     |
| 2011-02-20 | La Liga     | H Athletic Club     | 2-1   | W   | 64   | 2   | 6-0       | 89.2   | 2     | 0   |     |
| 2011-03-02 | La Liga     | A Valencia          | 1-0   | W   | 62   | 1   | 7-3       | 82.5   | 0     | 0   | CS  |
| 2011-03-05 | La Liga     | H Real Zaragoza     | 1-0   | W   | 90   | 6   | 5-1       | 91.2   | 0     | 0   | CS  |
| 2011-03-19 | La Liga     | H Getafe            | 2-1   | W   | 90   | 3   | 0-1       | 92.0   | 6     | 0   |     |
| 2011-04-02 | La Liga     | A Villarreal        | 1-0   | W   | 15   | 2   | 1-4       | 96.6   | 1     | 0   | CS  |
| 2011-04-09 | La Liga     | H Almeria           | 3-1   | W   | 53   | 0   | 0-1       | 93.8   | 2     | 0   |     |
| 2011-04-23 | La Liga     | H Osasuna           | 2-0   | W   | 90   | 0   | 5-3       | 90.9   | 0     | 0   | CS  |
| 2011-05-08 | La Liga     | H Espanyol          | 2-0   | W   | 90   | 1   | 2-0       | 89.6   | 2     | 0   | CS  |
| 2011-05-11 | La Liga     | A Levante           | 1-1   | D   | 90   | 0   | 0-0       | 91.4   | 2     | 0   |     |
| 2011-05-28 | Europe      | H Manchester United | 3-1   | W   | 89   | 3   | 1-1       | 85.5   | 0     | 0   |     |
| 2011-08-29 | La Liga     | H Villarreal        | 5-0   | W   | 90   | 1   | 1-1       | 92.9   | 3     | 0   | CS  |
| 2011-09-17 | La Liga     | H Osasuna           | 8-0   | W   | 55   | 2   | 2-1       | 95.8   | 0     | 0   | CS  |
| 2011-09-21 | La Liga     | A Valencia          | 2-2   | D   | 62   | 5   | 3-1       | 86.6   | 1     | 0   |     |
| 2011-09-24 | La Liga     | H Atlético Madrid   | 5-0   | W   | 53   | 2   | 1-0       | 96.4   | 3     | 0   | CS  |
| 2011-10-02 | La Liga     | A Sporting Gijón    | 1-0   | W   | 90   | 0   | 5-2       | 90.9   | 0     | 0   | CS  |
| 2011-10-22 | La Liga     | H Sevilla           | 0-0   | D   | 90   | 1   | 2-2       | 96.0   | 2     | 1   | CS  |
| 2011-10-25 | La Liga     | A Granada           | 1-0   | W   | 90   | 1   | 1-1       | 95.9   | 0     | 0   | CS  |
| 2011-10-29 | La Liga     | H Mallorca          | 5-0   | W   | 60   | 2   | 2-2       | 90.8   | 3     | 0   | CS  |
| 2011-11-06 | La Liga     | A Athletic Club     | 2-2   | D   | 81   | 1   | 4-1       | 83.8   | 2     | 0   |     |
| 2011-11-29 | La Liga     | H Rayo Vallecano    | 4-0   | W   | 90   | 1   | 3-6       | 81.0   | 0     | 0   | CS  |
| 2011-12-03 | La Liga     | H Levante           | 5-0   | W   | 36   | 0   | 3-2       | 90.0   | 0     | 0   | CS  |
| 2012-01-15 | La Liga     | H Real Betis        | 4-2   | W   | 90   | 0   | 2-3       | 92.3   | 0     | 0   |     |
| 2012-01-22 | La Liga     | A Malaga            | 4-1   | W   | 90   | 1   | 0-1       | 94.2   | 1     | 0   |     |
| 2012-01-28 | La Liga     | A Villarreal        | 0-0   | D   | 59   | 1   | 1-0       | 90.7   | 2     | 0   | CS  |
| 2012-02-04 | La Liga     | H Real Sociedad     | 2-1   | W   | 83   | 6   | 4-1       | 91.9   | 0     | 0   |     |
| 2012-02-11 | La Liga     | A Osasuna           | 2-3   | L   | 70   | 4   | 1-1       | 82.9   | 0     | 1   |     |
| 2012-02-26 | La Liga     | A Atlético Madrid   | 2-1   | W   | 90   | 0   | 5-1       | 91.7   | 1     | 0   |     |
| 2012-03-11 | La Liga     | A Racing Santander  | 2-0   | W   | 77   | 2   | 2-1       | 90.9   | 0     | 0   | CS  |
| 2012-03-17 | La Liga     | A Sevilla           | 2-0   | W   | 90   | 2   | 2-3       | 85.5   | 1     | 0   | CS  |
| 2012-03-20 | La Liga     | H Granada           | 5-3   | W   | 45   | 0   | 0-0       | 94.4   | 2     | 1   |     |
| 2012-03-24 | La Liga     | A Mallorca          | 2-0   | W   | 59   | 1   | 3-0       | 79.7   | 0     | 0   | CS  |
| 2012-03-31 | La Liga     | H Athletic Club     | 2-0   | W   | 90   | 1   | 3-0       | 82.1   | 1     | 0   | CS  |
| 2012-04-07 | La Liga     | A Real Zaragoza     | 4-1   | W   | 90   | 1   | 1-1       | 90.5   | 0     | 0   |     |
| 2012-04-10 | La Liga     | H Getafe            | 4-0   | W   | 83   | 0   | 2-0       | 91.4   | 0     | 0   | CS  |
| 2012-04-14 | La Liga     | A Levante           | 2-1   | W   | 75   | 1   | 3-1       | 88.4   | 2     | 0   |     |
| 2012-04-21 | La Liga     | H Real Madrid       | 1-2   | L   | 90   | 1   | 1-1       | 87.1   | 1     | 0   |     |
| 2012-04-29 | La Liga     | A Rayo Vallecano    | 7-0   | W   | 90   | 0   | 2-0       | 86.9   | 0     | 0   | CS  |
| 2012-05-02 | La Liga     | H Malaga            | 4-1   | W   | 90   | 3   | 3-1       | 86.8   | 1     | 0   |     |
| 2012-05-05 | La Liga     | H Espanyol          | 4-0   | W   | 90   | 1   | 1-3       | 88.2   | 5     | 0   | CS  |
| 2012-05-12 | La Liga     | A Real Betis        | 2-2   | D   | 90   | 0   | 2-4       | 97.9   | 1     | 0   |     |
| 2012-08-19 | La Liga     | H Real Sociedad     | 5-1   | W   | 90   | 2   | 0-0       | 91.2   | 1     | 0   |     |
| 2012-09-02 | La Liga     | H Valencia          | 1-0   | W   | 90   | 1   | 1-1       | 88.6   | 2     | 0   | CS  |
| 2012-09-22 | La Liga     | H Granada           | 2-0   | W   | 90   | 0   | 1-4       | 92.8   | 1     | 0   | CS  |
| 2012-09-29 | La Liga     | A Sevilla           | 3-2   | W   | 78   | 1   | 1-1       | 84.6   | 1     | 0   |     |
| 2012-10-07 | La Liga     | H Real Madrid       | 2-2   | D   | 90   | 0   | 0-3       | 89.3   | 2     | 0   |     |
| 2012-10-20 | La Liga     | A La Coruna         | 5-4   | W   | 53   | 0   | 0-0       | 97.6   | 4     | 0   |     |
| 2012-11-03 | La Liga     | H Celta Vigo        | 3-1   | W   | 90   | 2   | 1-0       | 96.2   | 4     | 0   |     |
| 2012-11-11 | La Liga     | A Mallorca          | 4-2   | W   | 83   | 0   | 0-0       | 93.2   | 2     | 0   |     |
| 2012-12-01 | La Liga     | H Athletic Club     | 5-1   | W   | 90   | 2   | 0-1       | 85.9   | 0     | 0   |     |
| 2012-12-22 | La Liga     | A Real Valladolid   | 3-1   | W   | 90   | 2   | 1-2       | 89.2   | 0     | 0   |     |
| 2013-01-13 | La Liga     | A Malaga            | 3-1   | W   | 90   | 2   | 1-1       | 93.1   | 2     | 0   |     |
| 2013-01-19 | La Liga     | A Real Sociedad     | 2-3   | L   | 64   | 1   | 2-1       | 90.3   | 0     | 0   |     |
| 2013-01-27 | La Liga     | H Osasuna           | 5-1   | W   | 90   | 0   | 4-0       | 94.4   | 0     | 0   |     |
| 2013-02-03 | La Liga     | A Valencia          | 1-1   | D   | 54   | 0   | 1-0       | 83.3   | 2     | 0   |     |
| 2013-02-16 | La Liga     | A Granada           | 2-1   | W   | 37   | 0   | 2-0       | 88.9   | 0     | 0   |     |
| 2013-02-23 | La Liga     | H Sevilla           | 2-1   | W   | 90   | 1   | 0-1       | 88.4   | 3     | 0   |     |
| 2013-03-02 | La Liga     | A Real Madrid       | 1-2   | L   | 90   | 0   | 2-2       | 90.5   | 1     | 0   |     |
| 2013-03-09 | La Liga     | H La Coruna         | 2-0   | W   | 90   | 2   | 3-2       | 92.6   | 0     | 0   | CS  |
| 2013-03-17 | La Liga     | H Rayo Vallecano    | 3-1   | W   | 90   | 4   | 1-0       | 85.2   | 1     | 0   |     |
| 2013-08-18 | La Liga     | H Levante           | 7-0   | W   | 90   | 1   | 2-2       | 93.7   | 1     | 0   | CS  |
| 2013-09-01 | La Liga     | A Valencia          | 3-2   | W   | 90   | 0   | 0-1       | 80.9   | 0     | 0   |     |
| 2013-09-14 | La Liga     | H Sevilla           | 3-2   | W   | 90   | 2   | 6-3       | 88.7   | 1     | 0   |     |
| 2013-09-21 | La Liga     | A Rayo Vallecano    | 4-0   | W   | 90   | 0   | 3-0       | 72.2   | 1     | 0   | CS  |
| 2013-09-24 | La Liga     | H Real Sociedad     | 4-1   | W   | 34   | 1   | 0-0       | 86.2   | 0     | 0   |     |
| 2013-10-26 | La Liga     | H Real Madrid       | 2-1   | W   | 1    | 1   | 2-1       | 75.8   | 1     | 0   |     |
| 2013-11-01 | La Liga     | H Espanyol          | 1-0   | W   | 88   | 3   | 2-1       | 90.0   | 2     | 0   | CS  |
| 2014-01-11 | La Liga     | A Atlético Madrid   | 0-0   | D   | 90   | 0   | 3-3       | 89.6   | 1     | 0   | CS  |
| 2014-01-19 | La Liga     | A Levante           | 1-1   | D   | 90   | 1   | 1-0       | 88.0   | 1     | 0   |     |
| 2014-01-26 | La Liga     | H Malaga            | 3-0   | W   | 90   | 3   | 4-1       | 94.7   | 1     | 0   | CS  |
| 2014-02-01 | La Liga     | H Valencia          | 2-3   | L   | 90   | 0   | 1-1       | 92.2   | 2     | 0   |     |
| 2014-03-02 | La Liga     | H Almeria           | 4-1   | W   | 90   | 1   | 1-0       | 94.2   | 3     | 0   |     |
| 2014-03-08 | La Liga     | A Real Valladolid   | 0-1   | L   | 90   | 1   | 2-1       | 88.5   | 0     | 0   |     |
| 2014-03-16 | La Liga     | H Osasuna           | 7-0   | W   | 81   | 0   | 2-0       | 88.9   | 2     | 0   | CS  |
| 2014-03-23 | La Liga     | A Real Madrid       | 4-3   | W   | 90   | 0   | 1-0       | 83.8   | 4     | 0   |     |
| 2014-03-26 | La Liga     | H Celta Vigo        | 3-0   | W   | 53   | 0   | 1-2       | 95.2   | 1     | 0   | CS  |
| 2014-03-29 | La Liga     | A Espanyol          | 1-0   | W   | 23   | 0   | 2-1       | 87.2   | 0     | 0   | CS  |
| 2014-04-05 | La Liga     | H Real Betis        | 3-1   | W   | 90   | 2   | 0-1       | 89.6   | 2     | 0   |     |
| 2014-04-12 | La Liga     | A Granada           | 0-1   | L   | 90   | 0   | 1-1       | 91.7   | 1     | 0   |     |
| 2014-04-20 | La Liga     | H Athletic Club     | 2-1   | W   | 90   | 4   | 1-0       | 72.9   | 0     | 0   |     |
| 2014-04-27 | La Liga     | A Villarreal        | 3-2   | W   | 90   | 0   | 0-1       | 92.9   | 3     | 0   |     |
| 2014-05-03 | La Liga     | H Getafe            | 2-2   | D   | 65   | 1   | 1-1       | 96.9   | 1     | 0   |     |
| 2014-05-11 | La Liga     | A Elche             | 0-0   | D   | 90   | 1   | 1-1       | 94.4   | 2     | 0   | CS  |
| 2014-05-17 | La Liga     | H Atlético Madrid   | 1-1   | D   | 90   | 2   | 5-1       | 84.4   | 1     | 0   |     |
| 2014-08-24 | La Liga     | H Elche             | 3-0   | W   | 47   | 0   | 2-0       | 97.6   | 1     | 0   | CS  |
| 2014-09-13 | La Liga     | H Athletic Club     | 2-0   | W   | 45   | 1   | 2-1       | 87.2   | 0     | 0   | CS  |
| 2014-09-21 | La Liga     | A Levante           | 5-0   | W   | 90   | 0   | 1-0       | 100.0  | 1     | 0   | CS  |
| 2014-09-27 | La Liga     | H Granada           | 6-0   | W   | 66   | 2   | 4-2       | 90.7   | 2     | 0   | CS  |
| 2014-10-18 | La Liga     | H Eibar             | 3-0   | W   | 90   | 2   | 2-1       | 95.9   | 2     | 0   | CS  |
| 2014-10-25 | La Liga     | A Real Madrid       | 1-3   | L   | 90   | 2   | 5-0       | 96.1   | 1     | 0   |     |
| 2014-11-01 | La Liga     | H Celta Vigo        | 0-1   | L   | 90   | 0   | 3-0       | 77.4   | 2     | 0   |     |
| 2014-11-08 | La Liga     | A Almeria           | 2-1   | W   | 90   | 2   | 3-1       | 93.1   | 0     | 0   |     |
| 2014-11-30 | La Liga     | A Valencia          | 1-0   | W   | 68   | 0   | 3-0       | 91.3   | 1     | 0   | CS  |
| 2014-12-07 | La Liga     | H Espanyol          | 5-1   | W   | 82   | 1   | 2-2       | 94.9   | 2     | 0   |     |
| 2014-12-20 | La Liga     | H Cordoba           | 5-0   | W   | 90   | 0   | 3-3       | 95.1   | 1     | 0   | CS  |
| 2015-01-04 | La Liga     | A Real Sociedad     | 0-1   | L   | 69   | 1   | 2-2       | 95.3   | 1     | 0   |     |
| 2015-01-11 | La Liga     | H Atlético Madrid   | 3-1   | W   | 90   | 0   | 1-1       | 92.8   | 3     | 0   |     |
| 2015-01-18 | La Liga     | A La Coruna         | 4-0   | W   | 65   | 3   | 0-1       | 83.1   | 0     | 0   | CS  |
| 2015-01-24 | La Liga     | A Elche             | 6-0   | W   | 69   | 2   | 3-1       | 91.6   | 2     | 0   | CS  |
| 2015-02-01 | La Liga     | H Villarreal        | 3-2   | W   | 70   | 1   | 1-2       | 92.7   | 0     | 0   |     |
| 2015-02-15 | La Liga     | H Levante           | 5-0   | W   | 90   | 3   | 0-0       | 95.0   | 0     | 0   | CS  |
| 2015-02-21 | La Liga     | H Malaga            | 0-1   | L   | 78   | 0   | 1-0       | 92.3   | 0     | 0   |     |
| 2015-02-28 | La Liga     | A Granada           | 3-1   | W   | 74   | 1   | 2-2       | 82.0   | 2     | 0   |     |
| 2015-03-08 | La Liga     | H Rayo Vallecano    | 6-1   | W   | 59   | 0   | 0-0       | 78.3   | 1     | 0   |     |
| 2015-03-22 | La Liga     | H Real Madrid       | 2-1   | W   | 90   | 0   | 0-0       | 95.5   | 2     | 0   |     |
| 2015-04-08 | La Liga     | H Almeria           | 4-0   | W   | 90   | 0   | 1-0       | 98.5   | 1     | 0   | CS  |
| 2015-04-18 | La Liga     | H Valencia          | 2-0   | W   | 45   | 0   | 3-2       | 84.6   | 1     | 0   | CS  |
| 2015-04-25 | La Liga     | A Espanyol          | 2-0   | W   | 90   | 0   | 3-0       | 84.6   | 2     | 0   | CS  |
| 2015-05-02 | La Liga     | A Cordoba           | 8-0   | W   | 61   | 0   | 0-1       | 93.7   | 0     | 0   | CS  |
| 2015-05-09 | La Liga     | H Real Sociedad     | 2-0   | W   | 61   | 1   | 2-0       | 88.3   | 1     | 0   | CS  |
| 2015-05-17 | La Liga     | A Atlético Madrid   | 1-0   | W   | 90   | 0   | 1-1       | 88.3   | 0     | 0   | CS  |
| 2015-06-06 | Europe      | A Juventus          | 3-1   | W   | 91   | 1   | 1-1       | 87.0   | 0     | 0   |     |
| 2015-08-23 | La Liga     | A Athletic Club     | 1-0   | W   | 67   | 0   | 2-0       | 86.0   | 1     | 0   | CS  |
| 2015-08-29 | La Liga     | H Malaga            | 1-0   | W   | 90   | 1   | 2-1       | 89.7   | 0     | 0   | CS  |
| 2015-09-12 | La Liga     | A Atlético Madrid   | 2-1   | W   | 90   | 1   | 1-0       | 94.6   | 0     | 0   |     |
| 2015-09-20 | La Liga     | H Levante           | 4-1   | W   | 90   | 0   | 1-1       | 98.6   | 2     | 0   |     |
| 2015-09-23 | La Liga     | A Celta Vigo        | 1-4   | L   | 90   | 1   | 3-0       | 81.8   | 1     | 0   |     |
| 2015-09-26 | La Liga     | H Las Palmas        | 2-1   | W   | 90   | 4   | 2-3       | 96.4   | 3     | 0   |     |
| 2015-10-03 | La Liga     | A Sevilla           | 1-2   | L   | 62   | 4   | 2-1       | 93.5   | 0     | 0   |     |
| 2015-10-25 | La Liga     | H Eibar             | 3-1   | W   | 90   | 1   | 4-2       | 87.7   | 1     | 0   |     |
| 2015-11-21 | La Liga     | A Real Madrid       | 4-0   | W   | 27   | 0   | 0-0       | 95.0   | 1     | 0   | CS  |
| 2015-11-28 | La Liga     | H Real Sociedad     | 4-0   | W   | 68   | 2   | 1-0       | 95.7   | 2     | 0   | CS  |
| 2015-12-05 | La Liga     | A Valencia          | 1-1   | D   | 15   | 1   | 0-0       | 94.8   | 1     | 0   |     |
| 2015-12-12 | La Liga     | H La Coruna         | 2-2   | D   | 90   | 1   | 1-0       | 92.6   | 1     | 0   |     |
| 2015-12-30 | La Liga     | H Real Betis        | 4-0   | W   | 56   | 0   | 0-0       | 91.5   | 1     | 0   | CS  |
| 2016-01-02 | La Liga     | A Espanyol          | 0-0   | D   | 90   | 0   | 1-0       | 91.5   | 1     | 1   | CS  |
| 2016-01-17 | La Liga     | H Athletic Club     | 6-0   | W   | 70   | 1   | 2-0       | 90.4   | 1     | 0   | CS  |
| 2016-01-23 | La Liga     | A Malaga            | 2-1   | W   | 90   | 0   | 1-1       | 84.4   | 0     | 0   |     |
| 2016-01-30 | La Liga     | H Atlético Madrid   | 2-1   | W   | 90   | 0   | 3-2       | 97.2   | 1     | 0   |     |
| 2016-02-07 | La Liga     | A Levante           | 2-0   | W   | 90   | 1   | 3-0       | 91.3   | 0     | 0   | CS  |
| 2016-02-14 | La Liga     | H Celta Vigo        | 6-1   | W   | 90   | 2   | 1-0       | 92.6   | 0     | 0   |     |
| 2016-02-20 | La Liga     | A Las Palmas        | 2-1   | W   | 71   | 0   | 3-2       | 85.5   | 0     | 0   |     |
| 2016-03-03 | La Liga     | A Rayo Vallecano    | 5-1   | W   | 78   | 1   | 0-1       | 88.5   | 0     | 0   |     |
| 2016-03-06 | La Liga     | A Eibar             | 4-0   | W   | 79   | 2   | 1-2       | 93.2   | 1     | 0   | CS  |
| 2016-03-20 | La Liga     | A Villarreal        | 2-2   | D   | 54   | 2   | 0-2       | 87.3   | 3     | 0   |     |
| 2016-04-02 | La Liga     | H Real Madrid       | 1-2   | L   | 90   | 2   | 1-0       | 94.9   | 2     | 0   |     |
| 2016-04-09 | La Liga     | A Real Sociedad     | 0-1   | L   | 90   | 1   | 2-0       | 75.3   | 0     | 1   |     |
| 2016-04-17 | La Liga     | H Valencia          | 1-2   | L   | 90   | 2   | 2-3       | 92.7   | 1     | 0   |     |
| 2016-04-20 | La Liga     | A La Coruna         | 8-0   | W   | 90   | 5   | 0-1       | 88.7   | 0     | 0   | CS  |
| 2016-04-23 | La Liga     | H Sporting Gijón    | 6-0   | W   | 90   | 2   | 2-0       | 98.5   | 1     | 0   | CS  |
| 2016-04-30 | La Liga     | A Real Betis        | 2-0   | W   | 90   | 1   | 0-2       | 96.7   | 1     | 0   | CS  |
| 2016-05-08 | La Liga     | H Espanyol          | 5-0   | W   | 90   | 0   | 0-1       | 93.2   | 4     | 0   | CS  |
| 2016-05-14 | La Liga     | A Granada           | 3-0   | W   | 74   | 0   | 2-0       | 94.9   | 1     | 0   | CS  |
| 2016-09-10 | La Liga     | H Alaves            | 1-2   | L   | 90   | 1   | 0-0       | 94.3   | 1     | 0   |     |
| 2016-09-17 | La Liga     | A Leganes           | 5-1   | W   | 90   | 1   | 4-0       | 85.7   | 0     | 0   |     |
| 2016-09-21 | La Liga     | H Atlético Madrid   | 1-1   | D   | 90   | 1   | 1-1       | 94.9   | 0     | 0   |     |
| 2016-10-15 | La Liga     | H La Coruna         | 4-0   | W   | 90   | 0   | 2-2       | 93.8   | 0     | 0   | CS  |
| 2016-10-22 | La Liga     | A Valencia          | 3-2   | W   | 90   | 0   | 1-0       | 93.3   | 1     | 0   |     |
| 2016-10-29 | La Liga     | H Granada           | 1-0   | W   | 90   | 1   | 0-0       | 91.0   | 0     | 0   | CS  |
| 2016-11-06 | La Liga     | A Sevilla           | 2-1   | W   | 90   | 2   | 3-0       | 95.6   | 3     | 0   |     |
| 2016-11-27 | La Liga     | A Real Sociedad     | 1-1   | D   | 90   | 2   | 3-3       | 76.1   | 1     | 0   |     |
| 2016-12-03 | La Liga     | H Real Madrid       | 1-1   | D   | 90   | 4   | 0-1       | 88.9   | 1     | 1   |     |
| 2016-12-18 | La Liga     | H Espanyol          | 4-1   | W   | 74   | 3   | 2-2       | 92.8   | 1     | 0   |     |
| 2017-01-08 | La Liga     | A Villarreal        | 1-1   | D   | 90   | 0   | 1-1       | 94.2   | 2     | 0   |     |
| 2017-01-14 | La Liga     | H Las Palmas        | 5-0   | W   | 74   | 1   | 2-0       | 95.7   | 2     | 0   | CS  |
| 2017-03-01 | La Liga     | H Sporting Gijón    | 6-1   | W   | 90   | 0   | 1-1       | 90.8   | 1     | 0   |     |
| 2017-03-12 | La Liga     | A La Coruna         | 1-2   | L   | 90   | 0   | 2-0       | 93.9   | 1     | 0   |     |
| 2017-03-19 | La Liga     | H Valencia          | 4-2   | W   | 90   | 0   | 1-2       | 91.4   | 0     | 0   |     |
| 2017-04-05 | La Liga     | H Sevilla           | 3-0   | W   | 90   | 3   | 3-3       | 87.9   | 1     | 0   | CS  |
| 2017-04-08 | La Liga     | A Malaga            | 0-2   | L   | 46   | 6   | 0-0       | 84.2   | 5     | 0   |     |
| 2017-04-26 | La Liga     | H Osasuna           | 7-1   | W   | 90   | 0   | 2-2       | 93.3   | 0     | 0   |     |
| 2017-04-29 | La Liga     | A Espanyol          | 3-0   | W   | 82   | 0   | 1-0       | 72.7   | 0     | 0   | CS  |
| 2017-08-20 | La Liga     | H Real Betis        | 2-0   | W   | 90   | 0   | 2-1       | 91.2   | 4     | 0   | CS  |
| 2017-09-19 | La Liga     | H Eibar             | 6-1   | W   | 90   | 4   | 1-1       | 91.4   | 2     | 0   |     |
| 2017-09-23 | La Liga     | A Girona            | 3-0   | W   | 90   | 3   | 1-0       | 85.6   | 0     | 0   | CS  |
| 2017-10-01 | La Liga     | H Las Palmas        | 3-0   | W   | 90   | 6   | 1-1       | 91.1   | 1     | 0   | CS  |
| 2017-10-21 | La Liga     | H Malaga            | 2-0   | W   | 90   | 1   | 3-2       | 93.5   | 1     | 0   | CS  |
| 2017-11-04 | La Liga     | H Sevilla           | 2-1   | W   | 89   | 0   | 0-1       | 100.0  | 0     | 0   |     |
| 2018-01-07 | La Liga     | H Levante           | 3-0   | W   | 90   | 3   | 1-0       | 94.3   | 1     | 0   | CS  |
| 2018-06-16 | Other       | H Iceland           | 1-1   | D   | 83   | 1   | 1-0       | 93.1   | 6     | 0   |     |
| 2018-06-21 | Other       | H Croatia           | 0-3   | L   | 70   | 2   | 0-0       | 88.5   | 5     | 0   |     |
| 2018-06-26 | Other       | A Nigeria           | 2-1   | W   | 86   | 3   | 3-1       | 86.7   | 2     | 0   |     |
| 2018-06-30 | Other       | A France            | 3-4   | L   | 67   | 0   | 3-1       | 85.0   | 4     | 0   |     |

| season | competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2006   | Europe      | 1    | 1   | 1.2     | 7.0           | 85.7       | 82.1       | 32.7       | 1.17      | 0   | 2   |
| 2010   | La Liga     | 18   | 15  | 1.4     | 3.0           | 63.4       | 92.1       | 90.5       | 2.04      | 8   | 11  |
| 2011   | La Liga     | 30   | 26  | 1.6     | 2.5           | 61.3       | 89.8       | 77.4       | 1.23      | 17  | 22  |
| 2012   | La Liga     | 19   | 17  | 1.2     | 1.2           | 52.5       | 90.5       | 63.3       | 1.52      | 3   | 25  |
| 2013   | La Liga     | 24   | 21  | 1.2     | 2.0           | 64.6       | 88.9       | 63.5       | 1.49      | 9   | 23  |
| 2014   | La Liga     | 28   | 24  | 1.0     | 2.2           | 68.0       | 91.1       | 79.7       | 1.23      | 16  | 15  |
| 2015   | La Liga     | 31   | 27  | 1.4     | 1.6           | 63.2       | 91.5       | 77.3       | 1.15      | 14  | 25  |
| 2016   | La Liga     | 19   | 18  | 1.4     | 1.6           | 61.7       | 91.4       | 82.0       | 1.11      | 5   | 19  |
| 2017   | La Liga     | 7    | 7   | 2.4     | 1.3           | 60.0       | 91.1       | 62.7       | 1.29      | 5   | 2   |
| 2018   | Other       | 4    | 3   | 1.8     | 2.1           | 77.8       | 89.4       | 102.4      | 5.00      | 0   | 9   |

### Javier Mascherano: competitions

```rust

// ---- Javier Mascherano: output by competition ----
let pname = "Javier Mascherano";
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
Carles Puyol i Saforcada -> player_id 12420
Gerard Piqué Bernabéu -> player_id 11801
Javier Aldemar Zanetti -> player_id 16421
Mats Hummels -> player_id 16479
Jordi Alba Ramos -> player_id 11805
Daniel Alves da Silva -> player_id 12421
Javier Alejandro Mascherano -> player_id 11928
Kolo Habib Touré -> player_id 17209
Branislav Ivanović -> player_id 17116
Thiago Emiliano da Silva -> player_id 19357
Marcelo Vieira da Silva Júnior -> player_id 11859
Philipp Lahm -> player_id 16423
Ashley Cole -> player_id 16459
Gary Neville -> player_id 16639
Andrea Barzagli -> player_id 14667
Fabio Cannavaro -> player_id 13610
Giorgio Chiellini -> player_id 14665
Leonardo Bonucci -> player_id 14661
Kléper Laveran Lima Ferreira -> player_id 12364
player-match rows for the three players: 1739
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 1552 | bench-listed rows skipped: 187 | unresolved matches: 0
  Carles Puyol i Saforcada: 0 appearances
  Gerard Piqué Bernabéu: 0 appearances
  Javier Aldemar Zanetti: 0 appearances
  Mats Hummels: 11 appearances
  Jordi Alba Ramos: 0 appearances
  Daniel Alves da Silva: 0 appearances
  Javier Alejandro Mascherano: 0 appearances
  Kolo Habib Touré: 0 appearances
  Branislav Ivanović: 35 appearances
  Thiago Emiliano da Silva: 0 appearances
  Marcelo Vieira da Silva Júnior: 0 appearances
  Philipp Lahm: 5 appearances
  Ashley Cole: 33 appearances
  Gary Neville: 3 appearances
  Andrea Barzagli: 33 appearances
  Fabio Cannavaro: 3 appearances
  Giorgio Chiellini: 31 appearances
  Leonardo Bonucci: 46 appearances
  Kléper Laveran Lima Ferreira: 0 appearances
```

| player             | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| ------------------ | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Andrea Barzagli    | 33   | 30  | 1     | 0       | 0.03    | 1.0               | 0.8           | 56.1       | 87.9       | 67.2       | 0.37      | 0.0         | 18           | 22  |
| Ashley Cole        | 33   | 32  | 1     | 3       | 0.13    | 1.1               | 1.2           | 50.7       | 85.4       | 60.0       | 1.04      | 1.0         | 12           | 24  |
| Branislav Ivanović | 35   | 33  | 2     | 2       | 0.12    | 1.4               | 1.4           | 62.3       | 80.9       | 50.1       | 1.23      | 0.0         | 9            | 48  |
| Carles Puyol       | 177  | 155 | 10    | 3       | 0.08    | 1.1               | 1.5           | 63.5       | 89.6       | 58.8       | 1.03      | 3.0         | 79           | 145 |
| Daniel Alves       | 222  | 202 | 15    | 59      | 0.37    | 1.0               | 2.3           | 65.6       | 82.9       | 88.4       | 2.27      | 8.0         | 101          | 181 |
| Fabio Cannavaro    | 3    | 3   | 0     | 0       | 0.00    | 1.7               | 2.7           | 88.9       | 78.0       | 19.7       | 1.67      | 0.0         | 1            | 8   |
| Gary Neville       | 3    | 3   | 0     | 0       | 0.00    | 0.0               | 0.4           | 50.0       | 75.2       | 78.1       | 2.23      | 0.0         | 1            | 3   |
| Gerard Piqué       | 333  | 310 | 25    | 4       | 0.09    | 1.1               | 1.0           | 60.3       | 90.5       | 69.2       | 0.92      | 22.0        | 140          | 284 |
| Giorgio Chiellini  | 31   | 26  | 1     | 0       | 0.04    | 1.5               | 0.8           | 48.9       | 86.9       | 68.9       | 1.46      | 1.0         | 15           | 25  |
| Javier Mascherano  | 181  | 159 | 1     | 2       | 0.02    | 1.4               | 2.0           | 63.2       | 90.7       | 75.8       | 1.43      | 6.1         | 77           | 153 |
| Javier Zanetti     | 1    | 1   | 0     | 0       | 0.00    | 0.0               | 0.0           | 0.0        | 87.5       | 21.2       | 1.32      | 0.0         | 1            | 0   |
| Jordi Alba         | 247  | 233 | 13    | 43      | 0.24    | 1.5               | 0.9           | 61.7       | 86.6       | 84.8       | 0.98      | 25.2        | 107          | 220 |
| Kolo Touré         | 48   | 44  | 2     | 1       | 0.07    | 1.2               | 1.2           | 55.4       | 80.5       | 45.1       | 1.04      | 0.0         | 18           | 39  |
| Leonardo Bonucci   | 46   | 41  | 6     | 1       | 0.17    | 1.4               | 0.7           | 55.1       | 86.6       | 70.1       | 1.01      | 3.0         | 23           | 35  |
| Marcelo            | 54   | 51  | 3     | 7       | 0.20    | 1.9               | 1.4           | 63.1       | 80.8       | 66.2       | 0.84      | 3.0         | 14           | 71  |
| Mats Hummels       | 11   | 10  | 0     | 0       | 0.00    | 1.9               | 2.0           | 61.8       | 86.4       | 67.0       | 0.78      | 0.0         | 2            | 14  |
| Pepe               | 50   | 47  | 4     | 1       | 0.11    | 1.7               | 1.2           | 70.7       | 86.0       | 57.7       | 1.17      | 3.0         | 12           | 63  |
| Philipp Lahm       | 5    | 5   | 1     | 0       | 0.20    | 1.2               | 2.0           | 62.5       | 87.4       | 78.0       | 0.60      | 0.0         | 2            | 4   |
| Thiago Silva       | 39   | 37  | 2     | 1       | 0.08    | 1.7               | 1.0           | 56.5       | 94.0       | 84.5       | 0.77      | 0.0         | 21           | 22  |

| date       | competition | opponent            | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | ------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2007-05-23 | Europe      | A Milan             | 1-2   | L   | 77   | 1   | 6-1       | 82.1   | 1     | 0   |     |
| 2010-09-11 | La Liga     | H Hercules          | 0-2   | L   | 45   | 0   | 1-0       | 93.9   | 3     | 0   |     |
| 2010-09-19 | La Liga     | A Atlético Madrid   | 2-1   | W   | 91   | 0   | 0-0       | 0.0    | 1     | 0   |     |
| 2010-10-03 | La Liga     | H Mallorca          | 1-1   | D   | 89   | 0   | 1-3       | 95.0   | 1     | 0   |     |
| 2010-11-07 | La Liga     | A Getafe            | 3-1   | W   | 90   | 1   | 4-2       | 88.9   | 1     | 0   |     |
| 2010-11-20 | La Liga     | A Almeria           | 8-0   | W   | 90   | 0   | 3-2       | 98.1   | 1     | 0   | CS  |
| 2010-12-12 | La Liga     | H Real Sociedad     | 5-0   | W   | 51   | 1   | 2-0       | 94.1   | 3     | 0   | CS  |
| 2011-01-08 | La Liga     | A La Coruna         | 4-0   | W   | 90   | 2   | 3-4       | 95.5   | 3     | 0   | CS  |
| 2011-02-12 | La Liga     | A Sporting Gijón    | 1-1   | D   | 90   | 0   | 4-1       | 90.2   | 3     | 0   |     |
| 2011-02-20 | La Liga     | H Athletic Club     | 2-1   | W   | 64   | 2   | 6-0       | 89.2   | 2     | 0   |     |
| 2011-03-02 | La Liga     | A Valencia          | 1-0   | W   | 62   | 1   | 7-3       | 82.5   | 0     | 0   | CS  |
| 2011-03-05 | La Liga     | H Real Zaragoza     | 1-0   | W   | 90   | 6   | 5-1       | 91.2   | 0     | 0   | CS  |
| 2011-03-19 | La Liga     | H Getafe            | 2-1   | W   | 90   | 3   | 0-1       | 92.0   | 6     | 0   |     |
| 2011-04-02 | La Liga     | A Villarreal        | 1-0   | W   | 15   | 2   | 1-4       | 96.6   | 1     | 0   | CS  |
| 2011-04-09 | La Liga     | H Almeria           | 3-1   | W   | 53   | 0   | 0-1       | 93.8   | 2     | 0   |     |
| 2011-04-23 | La Liga     | H Osasuna           | 2-0   | W   | 90   | 0   | 5-3       | 90.9   | 0     | 0   | CS  |
| 2011-05-08 | La Liga     | H Espanyol          | 2-0   | W   | 90   | 1   | 2-0       | 89.6   | 2     | 0   | CS  |
| 2011-05-11 | La Liga     | A Levante           | 1-1   | D   | 90   | 0   | 0-0       | 91.4   | 2     | 0   |     |
| 2011-05-28 | Europe      | H Manchester United | 3-1   | W   | 89   | 3   | 1-1       | 85.5   | 0     | 0   |     |
| 2011-08-29 | La Liga     | H Villarreal        | 5-0   | W   | 90   | 1   | 1-1       | 92.9   | 3     | 0   | CS  |
| 2011-09-17 | La Liga     | H Osasuna           | 8-0   | W   | 55   | 2   | 2-1       | 95.8   | 0     | 0   | CS  |
| 2011-09-21 | La Liga     | A Valencia          | 2-2   | D   | 62   | 5   | 3-1       | 86.6   | 1     | 0   |     |
| 2011-09-24 | La Liga     | H Atlético Madrid   | 5-0   | W   | 53   | 2   | 1-0       | 96.4   | 3     | 0   | CS  |
| 2011-10-02 | La Liga     | A Sporting Gijón    | 1-0   | W   | 90   | 0   | 5-2       | 90.9   | 0     | 0   | CS  |
| 2011-10-22 | La Liga     | H Sevilla           | 0-0   | D   | 90   | 1   | 2-2       | 96.0   | 2     | 1   | CS  |
| 2011-10-25 | La Liga     | A Granada           | 1-0   | W   | 90   | 1   | 1-1       | 95.9   | 0     | 0   | CS  |
| 2011-10-29 | La Liga     | H Mallorca          | 5-0   | W   | 60   | 2   | 2-2       | 90.8   | 3     | 0   | CS  |
| 2011-11-06 | La Liga     | A Athletic Club     | 2-2   | D   | 81   | 1   | 4-1       | 83.8   | 2     | 0   |     |
| 2011-11-29 | La Liga     | H Rayo Vallecano    | 4-0   | W   | 90   | 1   | 3-6       | 81.0   | 0     | 0   | CS  |
| 2011-12-03 | La Liga     | H Levante           | 5-0   | W   | 36   | 0   | 3-2       | 90.0   | 0     | 0   | CS  |
| 2012-01-15 | La Liga     | H Real Betis        | 4-2   | W   | 90   | 0   | 2-3       | 92.3   | 0     | 0   |     |
| 2012-01-22 | La Liga     | A Malaga            | 4-1   | W   | 90   | 1   | 0-1       | 94.2   | 1     | 0   |     |
| 2012-01-28 | La Liga     | A Villarreal        | 0-0   | D   | 59   | 1   | 1-0       | 90.7   | 2     | 0   | CS  |
| 2012-02-04 | La Liga     | H Real Sociedad     | 2-1   | W   | 83   | 6   | 4-1       | 91.9   | 0     | 0   |     |
| 2012-02-11 | La Liga     | A Osasuna           | 2-3   | L   | 70   | 4   | 1-1       | 82.9   | 0     | 1   |     |
| 2012-02-26 | La Liga     | A Atlético Madrid   | 2-1   | W   | 90   | 0   | 5-1       | 91.7   | 1     | 0   |     |
| 2012-03-11 | La Liga     | A Racing Santander  | 2-0   | W   | 77   | 2   | 2-1       | 90.9   | 0     | 0   | CS  |
| 2012-03-17 | La Liga     | A Sevilla           | 2-0   | W   | 90   | 2   | 2-3       | 85.5   | 1     | 0   | CS  |
| 2012-03-20 | La Liga     | H Granada           | 5-3   | W   | 45   | 0   | 0-0       | 94.4   | 2     | 1   |     |
| 2012-03-24 | La Liga     | A Mallorca          | 2-0   | W   | 59   | 1   | 3-0       | 79.7   | 0     | 0   | CS  |
| 2012-03-31 | La Liga     | H Athletic Club     | 2-0   | W   | 90   | 1   | 3-0       | 82.1   | 1     | 0   | CS  |
| 2012-04-07 | La Liga     | A Real Zaragoza     | 4-1   | W   | 90   | 1   | 1-1       | 90.5   | 0     | 0   |     |
| 2012-04-10 | La Liga     | H Getafe            | 4-0   | W   | 83   | 0   | 2-0       | 91.4   | 0     | 0   | CS  |
| 2012-04-14 | La Liga     | A Levante           | 2-1   | W   | 75   | 1   | 3-1       | 88.4   | 2     | 0   |     |
| 2012-04-21 | La Liga     | H Real Madrid       | 1-2   | L   | 90   | 1   | 1-1       | 87.1   | 1     | 0   |     |
| 2012-04-29 | La Liga     | A Rayo Vallecano    | 7-0   | W   | 90   | 0   | 2-0       | 86.9   | 0     | 0   | CS  |
| 2012-05-02 | La Liga     | H Malaga            | 4-1   | W   | 90   | 3   | 3-1       | 86.8   | 1     | 0   |     |
| 2012-05-05 | La Liga     | H Espanyol          | 4-0   | W   | 90   | 1   | 1-3       | 88.2   | 5     | 0   | CS  |
| 2012-05-12 | La Liga     | A Real Betis        | 2-2   | D   | 90   | 0   | 2-4       | 97.9   | 1     | 0   |     |
| 2012-08-19 | La Liga     | H Real Sociedad     | 5-1   | W   | 90   | 2   | 0-0       | 91.2   | 1     | 0   |     |
| 2012-09-02 | La Liga     | H Valencia          | 1-0   | W   | 90   | 1   | 1-1       | 88.6   | 2     | 0   | CS  |
| 2012-09-22 | La Liga     | H Granada           | 2-0   | W   | 90   | 0   | 1-4       | 92.8   | 1     | 0   | CS  |
| 2012-09-29 | La Liga     | A Sevilla           | 3-2   | W   | 78   | 1   | 1-1       | 84.6   | 1     | 0   |     |
| 2012-10-07 | La Liga     | H Real Madrid       | 2-2   | D   | 90   | 0   | 0-3       | 89.3   | 2     | 0   |     |
| 2012-10-20 | La Liga     | A La Coruna         | 5-4   | W   | 53   | 0   | 0-0       | 97.6   | 4     | 0   |     |
| 2012-11-03 | La Liga     | H Celta Vigo        | 3-1   | W   | 90   | 2   | 1-0       | 96.2   | 4     | 0   |     |
| 2012-11-11 | La Liga     | A Mallorca          | 4-2   | W   | 83   | 0   | 0-0       | 93.2   | 2     | 0   |     |
| 2012-12-01 | La Liga     | H Athletic Club     | 5-1   | W   | 90   | 2   | 0-1       | 85.9   | 0     | 0   |     |
| 2012-12-22 | La Liga     | A Real Valladolid   | 3-1   | W   | 90   | 2   | 1-2       | 89.2   | 0     | 0   |     |
| 2013-01-13 | La Liga     | A Malaga            | 3-1   | W   | 90   | 2   | 1-1       | 93.1   | 2     | 0   |     |
| 2013-01-19 | La Liga     | A Real Sociedad     | 2-3   | L   | 64   | 1   | 2-1       | 90.3   | 0     | 0   |     |
| 2013-01-27 | La Liga     | H Osasuna           | 5-1   | W   | 90   | 0   | 4-0       | 94.4   | 0     | 0   |     |
| 2013-02-03 | La Liga     | A Valencia          | 1-1   | D   | 54   | 0   | 1-0       | 83.3   | 2     | 0   |     |
| 2013-02-16 | La Liga     | A Granada           | 2-1   | W   | 37   | 0   | 2-0       | 88.9   | 0     | 0   |     |
| 2013-02-23 | La Liga     | H Sevilla           | 2-1   | W   | 90   | 1   | 0-1       | 88.4   | 3     | 0   |     |
| 2013-03-02 | La Liga     | A Real Madrid       | 1-2   | L   | 90   | 0   | 2-2       | 90.5   | 1     | 0   |     |
| 2013-03-09 | La Liga     | H La Coruna         | 2-0   | W   | 90   | 2   | 3-2       | 92.6   | 0     | 0   | CS  |
| 2013-03-17 | La Liga     | H Rayo Vallecano    | 3-1   | W   | 90   | 4   | 1-0       | 85.2   | 1     | 0   |     |
| 2013-08-18 | La Liga     | H Levante           | 7-0   | W   | 90   | 1   | 2-2       | 93.7   | 1     | 0   | CS  |
| 2013-09-01 | La Liga     | A Valencia          | 3-2   | W   | 90   | 0   | 0-1       | 80.9   | 0     | 0   |     |
| 2013-09-14 | La Liga     | H Sevilla           | 3-2   | W   | 90   | 2   | 6-3       | 88.7   | 1     | 0   |     |
| 2013-09-21 | La Liga     | A Rayo Vallecano    | 4-0   | W   | 90   | 0   | 3-0       | 72.2   | 1     | 0   | CS  |
| 2013-09-24 | La Liga     | H Real Sociedad     | 4-1   | W   | 34   | 1   | 0-0       | 86.2   | 0     | 0   |     |
| 2013-10-26 | La Liga     | H Real Madrid       | 2-1   | W   | 1    | 1   | 2-1       | 75.8   | 1     | 0   |     |
| 2013-11-01 | La Liga     | H Espanyol          | 1-0   | W   | 88   | 3   | 2-1       | 90.0   | 2     | 0   | CS  |
| 2014-01-11 | La Liga     | A Atlético Madrid   | 0-0   | D   | 90   | 0   | 3-3       | 89.6   | 1     | 0   | CS  |
| 2014-01-19 | La Liga     | A Levante           | 1-1   | D   | 90   | 1   | 1-0       | 88.0   | 1     | 0   |     |
| 2014-01-26 | La Liga     | H Malaga            | 3-0   | W   | 90   | 3   | 4-1       | 94.7   | 1     | 0   | CS  |
| 2014-02-01 | La Liga     | H Valencia          | 2-3   | L   | 90   | 0   | 1-1       | 92.2   | 2     | 0   |     |
| 2014-03-02 | La Liga     | H Almeria           | 4-1   | W   | 90   | 1   | 1-0       | 94.2   | 3     | 0   |     |
| 2014-03-08 | La Liga     | A Real Valladolid   | 0-1   | L   | 90   | 1   | 2-1       | 88.5   | 0     | 0   |     |
| 2014-03-16 | La Liga     | H Osasuna           | 7-0   | W   | 81   | 0   | 2-0       | 88.9   | 2     | 0   | CS  |
| 2014-03-23 | La Liga     | A Real Madrid       | 4-3   | W   | 90   | 0   | 1-0       | 83.8   | 4     | 0   |     |
| 2014-03-26 | La Liga     | H Celta Vigo        | 3-0   | W   | 53   | 0   | 1-2       | 95.2   | 1     | 0   | CS  |
| 2014-03-29 | La Liga     | A Espanyol          | 1-0   | W   | 23   | 0   | 2-1       | 87.2   | 0     | 0   | CS  |
| 2014-04-05 | La Liga     | H Real Betis        | 3-1   | W   | 90   | 2   | 0-1       | 89.6   | 2     | 0   |     |
| 2014-04-12 | La Liga     | A Granada           | 0-1   | L   | 90   | 0   | 1-1       | 91.7   | 1     | 0   |     |
| 2014-04-20 | La Liga     | H Athletic Club     | 2-1   | W   | 90   | 4   | 1-0       | 72.9   | 0     | 0   |     |
| 2014-04-27 | La Liga     | A Villarreal        | 3-2   | W   | 90   | 0   | 0-1       | 92.9   | 3     | 0   |     |
| 2014-05-03 | La Liga     | H Getafe            | 2-2   | D   | 65   | 1   | 1-1       | 96.9   | 1     | 0   |     |
| 2014-05-11 | La Liga     | A Elche             | 0-0   | D   | 90   | 1   | 1-1       | 94.4   | 2     | 0   | CS  |
| 2014-05-17 | La Liga     | H Atlético Madrid   | 1-1   | D   | 90   | 2   | 5-1       | 84.4   | 1     | 0   |     |
| 2014-08-24 | La Liga     | H Elche             | 3-0   | W   | 47   | 0   | 2-0       | 97.6   | 1     | 0   | CS  |
| 2014-09-13 | La Liga     | H Athletic Club     | 2-0   | W   | 45   | 1   | 2-1       | 87.2   | 0     | 0   | CS  |
| 2014-09-21 | La Liga     | A Levante           | 5-0   | W   | 90   | 0   | 1-0       | 100.0  | 1     | 0   | CS  |
| 2014-09-27 | La Liga     | H Granada           | 6-0   | W   | 66   | 2   | 4-2       | 90.7   | 2     | 0   | CS  |
| 2014-10-18 | La Liga     | H Eibar             | 3-0   | W   | 90   | 2   | 2-1       | 95.9   | 2     | 0   | CS  |
| 2014-10-25 | La Liga     | A Real Madrid       | 1-3   | L   | 90   | 2   | 5-0       | 96.1   | 1     | 0   |     |
| 2014-11-01 | La Liga     | H Celta Vigo        | 0-1   | L   | 90   | 0   | 3-0       | 77.4   | 2     | 0   |     |
| 2014-11-08 | La Liga     | A Almeria           | 2-1   | W   | 90   | 2   | 3-1       | 93.1   | 0     | 0   |     |
| 2014-11-30 | La Liga     | A Valencia          | 1-0   | W   | 68   | 0   | 3-0       | 91.3   | 1     | 0   | CS  |
| 2014-12-07 | La Liga     | H Espanyol          | 5-1   | W   | 82   | 1   | 2-2       | 94.9   | 2     | 0   |     |
| 2014-12-20 | La Liga     | H Cordoba           | 5-0   | W   | 90   | 0   | 3-3       | 95.1   | 1     | 0   | CS  |
| 2015-01-04 | La Liga     | A Real Sociedad     | 0-1   | L   | 69   | 1   | 2-2       | 95.3   | 1     | 0   |     |
| 2015-01-11 | La Liga     | H Atlético Madrid   | 3-1   | W   | 90   | 0   | 1-1       | 92.8   | 3     | 0   |     |
| 2015-01-18 | La Liga     | A La Coruna         | 4-0   | W   | 65   | 3   | 0-1       | 83.1   | 0     | 0   | CS  |
| 2015-01-24 | La Liga     | A Elche             | 6-0   | W   | 69   | 2   | 3-1       | 91.6   | 2     | 0   | CS  |
| 2015-02-01 | La Liga     | H Villarreal        | 3-2   | W   | 70   | 1   | 1-2       | 92.7   | 0     | 0   |     |
| 2015-02-15 | La Liga     | H Levante           | 5-0   | W   | 90   | 3   | 0-0       | 95.0   | 0     | 0   | CS  |
| 2015-02-21 | La Liga     | H Malaga            | 0-1   | L   | 78   | 0   | 1-0       | 92.3   | 0     | 0   |     |
| 2015-02-28 | La Liga     | A Granada           | 3-1   | W   | 74   | 1   | 2-2       | 82.0   | 2     | 0   |     |
| 2015-03-08 | La Liga     | H Rayo Vallecano    | 6-1   | W   | 59   | 0   | 0-0       | 78.3   | 1     | 0   |     |
| 2015-03-22 | La Liga     | H Real Madrid       | 2-1   | W   | 90   | 0   | 0-0       | 95.5   | 2     | 0   |     |
| 2015-04-08 | La Liga     | H Almeria           | 4-0   | W   | 90   | 0   | 1-0       | 98.5   | 1     | 0   | CS  |
| 2015-04-18 | La Liga     | H Valencia          | 2-0   | W   | 45   | 0   | 3-2       | 84.6   | 1     | 0   | CS  |
| 2015-04-25 | La Liga     | A Espanyol          | 2-0   | W   | 90   | 0   | 3-0       | 84.6   | 2     | 0   | CS  |
| 2015-05-02 | La Liga     | A Cordoba           | 8-0   | W   | 61   | 0   | 0-1       | 93.7   | 0     | 0   | CS  |
| 2015-05-09 | La Liga     | H Real Sociedad     | 2-0   | W   | 61   | 1   | 2-0       | 88.3   | 1     | 0   | CS  |
| 2015-05-17 | La Liga     | A Atlético Madrid   | 1-0   | W   | 90   | 0   | 1-1       | 88.3   | 0     | 0   | CS  |
| 2015-06-06 | Europe      | A Juventus          | 3-1   | W   | 91   | 1   | 1-1       | 87.0   | 0     | 0   |     |
| 2015-08-23 | La Liga     | A Athletic Club     | 1-0   | W   | 67   | 0   | 2-0       | 86.0   | 1     | 0   | CS  |
| 2015-08-29 | La Liga     | H Malaga            | 1-0   | W   | 90   | 1   | 2-1       | 89.7   | 0     | 0   | CS  |
| 2015-09-12 | La Liga     | A Atlético Madrid   | 2-1   | W   | 90   | 1   | 1-0       | 94.6   | 0     | 0   |     |
| 2015-09-20 | La Liga     | H Levante           | 4-1   | W   | 90   | 0   | 1-1       | 98.6   | 2     | 0   |     |
| 2015-09-23 | La Liga     | A Celta Vigo        | 1-4   | L   | 90   | 1   | 3-0       | 81.8   | 1     | 0   |     |
| 2015-09-26 | La Liga     | H Las Palmas        | 2-1   | W   | 90   | 4   | 2-3       | 96.4   | 3     | 0   |     |
| 2015-10-03 | La Liga     | A Sevilla           | 1-2   | L   | 62   | 4   | 2-1       | 93.5   | 0     | 0   |     |
| 2015-10-25 | La Liga     | H Eibar             | 3-1   | W   | 90   | 1   | 4-2       | 87.7   | 1     | 0   |     |
| 2015-11-21 | La Liga     | A Real Madrid       | 4-0   | W   | 27   | 0   | 0-0       | 95.0   | 1     | 0   | CS  |
| 2015-11-28 | La Liga     | H Real Sociedad     | 4-0   | W   | 68   | 2   | 1-0       | 95.7   | 2     | 0   | CS  |
| 2015-12-05 | La Liga     | A Valencia          | 1-1   | D   | 15   | 1   | 0-0       | 94.8   | 1     | 0   |     |
| 2015-12-12 | La Liga     | H La Coruna         | 2-2   | D   | 90   | 1   | 1-0       | 92.6   | 1     | 0   |     |
| 2015-12-30 | La Liga     | H Real Betis        | 4-0   | W   | 56   | 0   | 0-0       | 91.5   | 1     | 0   | CS  |
| 2016-01-02 | La Liga     | A Espanyol          | 0-0   | D   | 90   | 0   | 1-0       | 91.5   | 1     | 1   | CS  |
| 2016-01-17 | La Liga     | H Athletic Club     | 6-0   | W   | 70   | 1   | 2-0       | 90.4   | 1     | 0   | CS  |
| 2016-01-23 | La Liga     | A Malaga            | 2-1   | W   | 90   | 0   | 1-1       | 84.4   | 0     | 0   |     |
| 2016-01-30 | La Liga     | H Atlético Madrid   | 2-1   | W   | 90   | 0   | 3-2       | 97.2   | 1     | 0   |     |
| 2016-02-07 | La Liga     | A Levante           | 2-0   | W   | 90   | 1   | 3-0       | 91.3   | 0     | 0   | CS  |
| 2016-02-14 | La Liga     | H Celta Vigo        | 6-1   | W   | 90   | 2   | 1-0       | 92.6   | 0     | 0   |     |
| 2016-02-20 | La Liga     | A Las Palmas        | 2-1   | W   | 71   | 0   | 3-2       | 85.5   | 0     | 0   |     |
| 2016-03-03 | La Liga     | A Rayo Vallecano    | 5-1   | W   | 78   | 1   | 0-1       | 88.5   | 0     | 0   |     |
| 2016-03-06 | La Liga     | A Eibar             | 4-0   | W   | 79   | 2   | 1-2       | 93.2   | 1     | 0   | CS  |
| 2016-03-20 | La Liga     | A Villarreal        | 2-2   | D   | 54   | 2   | 0-2       | 87.3   | 3     | 0   |     |
| 2016-04-02 | La Liga     | H Real Madrid       | 1-2   | L   | 90   | 2   | 1-0       | 94.9   | 2     | 0   |     |
| 2016-04-09 | La Liga     | A Real Sociedad     | 0-1   | L   | 90   | 1   | 2-0       | 75.3   | 0     | 1   |     |
| 2016-04-17 | La Liga     | H Valencia          | 1-2   | L   | 90   | 2   | 2-3       | 92.7   | 1     | 0   |     |
| 2016-04-20 | La Liga     | A La Coruna         | 8-0   | W   | 90   | 5   | 0-1       | 88.7   | 0     | 0   | CS  |
| 2016-04-23 | La Liga     | H Sporting Gijón    | 6-0   | W   | 90   | 2   | 2-0       | 98.5   | 1     | 0   | CS  |
| 2016-04-30 | La Liga     | A Real Betis        | 2-0   | W   | 90   | 1   | 0-2       | 96.7   | 1     | 0   | CS  |
| 2016-05-08 | La Liga     | H Espanyol          | 5-0   | W   | 90   | 0   | 0-1       | 93.2   | 4     | 0   | CS  |
| 2016-05-14 | La Liga     | A Granada           | 3-0   | W   | 74   | 0   | 2-0       | 94.9   | 1     | 0   | CS  |
| 2016-09-10 | La Liga     | H Alaves            | 1-2   | L   | 90   | 1   | 0-0       | 94.3   | 1     | 0   |     |
| 2016-09-17 | La Liga     | A Leganes           | 5-1   | W   | 90   | 1   | 4-0       | 85.7   | 0     | 0   |     |
| 2016-09-21 | La Liga     | H Atlético Madrid   | 1-1   | D   | 90   | 1   | 1-1       | 94.9   | 0     | 0   |     |
| 2016-10-15 | La Liga     | H La Coruna         | 4-0   | W   | 90   | 0   | 2-2       | 93.8   | 0     | 0   | CS  |
| 2016-10-22 | La Liga     | A Valencia          | 3-2   | W   | 90   | 0   | 1-0       | 93.3   | 1     | 0   |     |
| 2016-10-29 | La Liga     | H Granada           | 1-0   | W   | 90   | 1   | 0-0       | 91.0   | 0     | 0   | CS  |
| 2016-11-06 | La Liga     | A Sevilla           | 2-1   | W   | 90   | 2   | 3-0       | 95.6   | 3     | 0   |     |
| 2016-11-27 | La Liga     | A Real Sociedad     | 1-1   | D   | 90   | 2   | 3-3       | 76.1   | 1     | 0   |     |
| 2016-12-03 | La Liga     | H Real Madrid       | 1-1   | D   | 90   | 4   | 0-1       | 88.9   | 1     | 1   |     |
| 2016-12-18 | La Liga     | H Espanyol          | 4-1   | W   | 74   | 3   | 2-2       | 92.8   | 1     | 0   |     |
| 2017-01-08 | La Liga     | A Villarreal        | 1-1   | D   | 90   | 0   | 1-1       | 94.2   | 2     | 0   |     |
| 2017-01-14 | La Liga     | H Las Palmas        | 5-0   | W   | 74   | 1   | 2-0       | 95.7   | 2     | 0   | CS  |
| 2017-03-01 | La Liga     | H Sporting Gijón    | 6-1   | W   | 90   | 0   | 1-1       | 90.8   | 1     | 0   |     |
| 2017-03-12 | La Liga     | A La Coruna         | 1-2   | L   | 90   | 0   | 2-0       | 93.9   | 1     | 0   |     |
| 2017-03-19 | La Liga     | H Valencia          | 4-2   | W   | 90   | 0   | 1-2       | 91.4   | 0     | 0   |     |
| 2017-04-05 | La Liga     | H Sevilla           | 3-0   | W   | 90   | 3   | 3-3       | 87.9   | 1     | 0   | CS  |
| 2017-04-08 | La Liga     | A Malaga            | 0-2   | L   | 46   | 6   | 0-0       | 84.2   | 5     | 0   |     |
| 2017-04-26 | La Liga     | H Osasuna           | 7-1   | W   | 90   | 0   | 2-2       | 93.3   | 0     | 0   |     |
| 2017-04-29 | La Liga     | A Espanyol          | 3-0   | W   | 82   | 0   | 1-0       | 72.7   | 0     | 0   | CS  |
| 2017-08-20 | La Liga     | H Real Betis        | 2-0   | W   | 90   | 0   | 2-1       | 91.2   | 4     | 0   | CS  |
| 2017-09-19 | La Liga     | H Eibar             | 6-1   | W   | 90   | 4   | 1-1       | 91.4   | 2     | 0   |     |
| 2017-09-23 | La Liga     | A Girona            | 3-0   | W   | 90   | 3   | 1-0       | 85.6   | 0     | 0   | CS  |
| 2017-10-01 | La Liga     | H Las Palmas        | 3-0   | W   | 90   | 6   | 1-1       | 91.1   | 1     | 0   | CS  |
| 2017-10-21 | La Liga     | H Malaga            | 2-0   | W   | 90   | 1   | 3-2       | 93.5   | 1     | 0   | CS  |
| 2017-11-04 | La Liga     | H Sevilla           | 2-1   | W   | 89   | 0   | 0-1       | 100.0  | 0     | 0   |     |
| 2018-01-07 | La Liga     | H Levante           | 3-0   | W   | 90   | 3   | 1-0       | 94.3   | 1     | 0   | CS  |
| 2018-06-16 | Other       | H Iceland           | 1-1   | D   | 83   | 1   | 1-0       | 93.1   | 6     | 0   |     |
| 2018-06-21 | Other       | H Croatia           | 0-3   | L   | 70   | 2   | 0-0       | 88.5   | 5     | 0   |     |
| 2018-06-26 | Other       | A Nigeria           | 2-1   | W   | 86   | 3   | 3-1       | 86.7   | 2     | 0   |     |
| 2018-06-30 | Other       | A France            | 3-4   | L   | 67   | 0   | 3-1       | 85.0   | 4     | 0   |     |

| season | competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2006   | Europe      | 1    | 1   | 1.2     | 7.0           | 85.7       | 82.1       | 32.7       | 1.17      | 0   | 2   |
| 2010   | La Liga     | 18   | 15  | 1.4     | 3.0           | 63.4       | 92.1       | 90.5       | 2.04      | 8   | 11  |
| 2011   | La Liga     | 30   | 26  | 1.6     | 2.5           | 61.3       | 89.8       | 77.4       | 1.23      | 17  | 22  |
| 2012   | La Liga     | 19   | 17  | 1.2     | 1.2           | 52.5       | 90.5       | 63.3       | 1.52      | 3   | 25  |
| 2013   | La Liga     | 24   | 21  | 1.2     | 2.0           | 64.6       | 88.9       | 63.5       | 1.49      | 9   | 23  |
| 2014   | La Liga     | 28   | 24  | 1.0     | 2.2           | 68.0       | 91.1       | 79.7       | 1.23      | 16  | 15  |
| 2015   | La Liga     | 31   | 27  | 1.4     | 1.6           | 63.2       | 91.5       | 77.3       | 1.15      | 14  | 25  |
| 2016   | La Liga     | 19   | 18  | 1.4     | 1.6           | 61.7       | 91.4       | 82.0       | 1.11      | 5   | 19  |
| 2017   | La Liga     | 7    | 7   | 2.4     | 1.3           | 60.0       | 91.1       | 62.7       | 1.29      | 5   | 2   |
| 2018   | Other       | 4    | 3   | 1.8     | 2.1           | 77.8       | 89.4       | 102.4      | 5.00      | 0   | 9   |

| competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Europe      | 3    | 3   | 1.8     | 2.8           | 72.7       | 85.3       | 0   | 4   |
| La Liga     | 174  | 153 | 1.3     | 2.0           | 62.7       | 90.8       | 77  | 140 |
| Other       | 4    | 3   | 1.8     | 2.1           | 77.8       | 89.4       | 0   | 9   |

### Javier Mascherano: clubs

```rust

// ---- Javier Mascherano: clubs ----
let pname = "Javier Mascherano";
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
Carles Puyol i Saforcada -> player_id 12420
Gerard Piqué Bernabéu -> player_id 11801
Javier Aldemar Zanetti -> player_id 16421
Mats Hummels -> player_id 16479
Jordi Alba Ramos -> player_id 11805
Daniel Alves da Silva -> player_id 12421
Javier Alejandro Mascherano -> player_id 11928
Kolo Habib Touré -> player_id 17209
Branislav Ivanović -> player_id 17116
Thiago Emiliano da Silva -> player_id 19357
Marcelo Vieira da Silva Júnior -> player_id 11859
Philipp Lahm -> player_id 16423
Ashley Cole -> player_id 16459
Gary Neville -> player_id 16639
Andrea Barzagli -> player_id 14667
Fabio Cannavaro -> player_id 13610
Giorgio Chiellini -> player_id 14665
Leonardo Bonucci -> player_id 14661
Kléper Laveran Lima Ferreira -> player_id 12364
player-match rows for the three players: 1739
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 1552 | bench-listed rows skipped: 187 | unresolved matches: 0
  Carles Puyol i Saforcada: 0 appearances
  Gerard Piqué Bernabéu: 0 appearances
  Javier Aldemar Zanetti: 0 appearances
  Mats Hummels: 11 appearances
  Jordi Alba Ramos: 0 appearances
  Daniel Alves da Silva: 0 appearances
  Javier Alejandro Mascherano: 0 appearances
  Kolo Habib Touré: 0 appearances
  Branislav Ivanović: 35 appearances
  Thiago Emiliano da Silva: 0 appearances
  Marcelo Vieira da Silva Júnior: 0 appearances
  Philipp Lahm: 5 appearances
  Ashley Cole: 33 appearances
  Gary Neville: 3 appearances
  Andrea Barzagli: 33 appearances
  Fabio Cannavaro: 3 appearances
  Giorgio Chiellini: 31 appearances
  Leonardo Bonucci: 46 appearances
  Kléper Laveran Lima Ferreira: 0 appearances
```

| player             | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| ------------------ | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Andrea Barzagli    | 33   | 30  | 1     | 0       | 0.03    | 1.0               | 0.8           | 56.1       | 87.9       | 67.2       | 0.37      | 0.0         | 18           | 22  |
| Ashley Cole        | 33   | 32  | 1     | 3       | 0.13    | 1.1               | 1.2           | 50.7       | 85.4       | 60.0       | 1.04      | 1.0         | 12           | 24  |
| Branislav Ivanović | 35   | 33  | 2     | 2       | 0.12    | 1.4               | 1.4           | 62.3       | 80.9       | 50.1       | 1.23      | 0.0         | 9            | 48  |
| Carles Puyol       | 177  | 155 | 10    | 3       | 0.08    | 1.1               | 1.5           | 63.5       | 89.6       | 58.8       | 1.03      | 3.0         | 79           | 145 |
| Daniel Alves       | 222  | 202 | 15    | 59      | 0.37    | 1.0               | 2.3           | 65.6       | 82.9       | 88.4       | 2.27      | 8.0         | 101          | 181 |
| Fabio Cannavaro    | 3    | 3   | 0     | 0       | 0.00    | 1.7               | 2.7           | 88.9       | 78.0       | 19.7       | 1.67      | 0.0         | 1            | 8   |
| Gary Neville       | 3    | 3   | 0     | 0       | 0.00    | 0.0               | 0.4           | 50.0       | 75.2       | 78.1       | 2.23      | 0.0         | 1            | 3   |
| Gerard Piqué       | 333  | 310 | 25    | 4       | 0.09    | 1.1               | 1.0           | 60.3       | 90.5       | 69.2       | 0.92      | 22.0        | 140          | 284 |
| Giorgio Chiellini  | 31   | 26  | 1     | 0       | 0.04    | 1.5               | 0.8           | 48.9       | 86.9       | 68.9       | 1.46      | 1.0         | 15           | 25  |
| Javier Mascherano  | 181  | 159 | 1     | 2       | 0.02    | 1.4               | 2.0           | 63.2       | 90.7       | 75.8       | 1.43      | 6.1         | 77           | 153 |
| Javier Zanetti     | 1    | 1   | 0     | 0       | 0.00    | 0.0               | 0.0           | 0.0        | 87.5       | 21.2       | 1.32      | 0.0         | 1            | 0   |
| Jordi Alba         | 247  | 233 | 13    | 43      | 0.24    | 1.5               | 0.9           | 61.7       | 86.6       | 84.8       | 0.98      | 25.2        | 107          | 220 |
| Kolo Touré         | 48   | 44  | 2     | 1       | 0.07    | 1.2               | 1.2           | 55.4       | 80.5       | 45.1       | 1.04      | 0.0         | 18           | 39  |
| Leonardo Bonucci   | 46   | 41  | 6     | 1       | 0.17    | 1.4               | 0.7           | 55.1       | 86.6       | 70.1       | 1.01      | 3.0         | 23           | 35  |
| Marcelo            | 54   | 51  | 3     | 7       | 0.20    | 1.9               | 1.4           | 63.1       | 80.8       | 66.2       | 0.84      | 3.0         | 14           | 71  |
| Mats Hummels       | 11   | 10  | 0     | 0       | 0.00    | 1.9               | 2.0           | 61.8       | 86.4       | 67.0       | 0.78      | 0.0         | 2            | 14  |
| Pepe               | 50   | 47  | 4     | 1       | 0.11    | 1.7               | 1.2           | 70.7       | 86.0       | 57.7       | 1.17      | 3.0         | 12           | 63  |
| Philipp Lahm       | 5    | 5   | 1     | 0       | 0.20    | 1.2               | 2.0           | 62.5       | 87.4       | 78.0       | 0.60      | 0.0         | 2            | 4   |
| Thiago Silva       | 39   | 37  | 2     | 1       | 0.08    | 1.7               | 1.0           | 56.5       | 94.0       | 84.5       | 0.77      | 0.0         | 21           | 22  |

| date       | competition | opponent            | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | ------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2007-05-23 | Europe      | A Milan             | 1-2   | L   | 77   | 1   | 6-1       | 82.1   | 1     | 0   |     |
| 2010-09-11 | La Liga     | H Hercules          | 0-2   | L   | 45   | 0   | 1-0       | 93.9   | 3     | 0   |     |
| 2010-09-19 | La Liga     | A Atlético Madrid   | 2-1   | W   | 91   | 0   | 0-0       | 0.0    | 1     | 0   |     |
| 2010-10-03 | La Liga     | H Mallorca          | 1-1   | D   | 89   | 0   | 1-3       | 95.0   | 1     | 0   |     |
| 2010-11-07 | La Liga     | A Getafe            | 3-1   | W   | 90   | 1   | 4-2       | 88.9   | 1     | 0   |     |
| 2010-11-20 | La Liga     | A Almeria           | 8-0   | W   | 90   | 0   | 3-2       | 98.1   | 1     | 0   | CS  |
| 2010-12-12 | La Liga     | H Real Sociedad     | 5-0   | W   | 51   | 1   | 2-0       | 94.1   | 3     | 0   | CS  |
| 2011-01-08 | La Liga     | A La Coruna         | 4-0   | W   | 90   | 2   | 3-4       | 95.5   | 3     | 0   | CS  |
| 2011-02-12 | La Liga     | A Sporting Gijón    | 1-1   | D   | 90   | 0   | 4-1       | 90.2   | 3     | 0   |     |
| 2011-02-20 | La Liga     | H Athletic Club     | 2-1   | W   | 64   | 2   | 6-0       | 89.2   | 2     | 0   |     |
| 2011-03-02 | La Liga     | A Valencia          | 1-0   | W   | 62   | 1   | 7-3       | 82.5   | 0     | 0   | CS  |
| 2011-03-05 | La Liga     | H Real Zaragoza     | 1-0   | W   | 90   | 6   | 5-1       | 91.2   | 0     | 0   | CS  |
| 2011-03-19 | La Liga     | H Getafe            | 2-1   | W   | 90   | 3   | 0-1       | 92.0   | 6     | 0   |     |
| 2011-04-02 | La Liga     | A Villarreal        | 1-0   | W   | 15   | 2   | 1-4       | 96.6   | 1     | 0   | CS  |
| 2011-04-09 | La Liga     | H Almeria           | 3-1   | W   | 53   | 0   | 0-1       | 93.8   | 2     | 0   |     |
| 2011-04-23 | La Liga     | H Osasuna           | 2-0   | W   | 90   | 0   | 5-3       | 90.9   | 0     | 0   | CS  |
| 2011-05-08 | La Liga     | H Espanyol          | 2-0   | W   | 90   | 1   | 2-0       | 89.6   | 2     | 0   | CS  |
| 2011-05-11 | La Liga     | A Levante           | 1-1   | D   | 90   | 0   | 0-0       | 91.4   | 2     | 0   |     |
| 2011-05-28 | Europe      | H Manchester United | 3-1   | W   | 89   | 3   | 1-1       | 85.5   | 0     | 0   |     |
| 2011-08-29 | La Liga     | H Villarreal        | 5-0   | W   | 90   | 1   | 1-1       | 92.9   | 3     | 0   | CS  |
| 2011-09-17 | La Liga     | H Osasuna           | 8-0   | W   | 55   | 2   | 2-1       | 95.8   | 0     | 0   | CS  |
| 2011-09-21 | La Liga     | A Valencia          | 2-2   | D   | 62   | 5   | 3-1       | 86.6   | 1     | 0   |     |
| 2011-09-24 | La Liga     | H Atlético Madrid   | 5-0   | W   | 53   | 2   | 1-0       | 96.4   | 3     | 0   | CS  |
| 2011-10-02 | La Liga     | A Sporting Gijón    | 1-0   | W   | 90   | 0   | 5-2       | 90.9   | 0     | 0   | CS  |
| 2011-10-22 | La Liga     | H Sevilla           | 0-0   | D   | 90   | 1   | 2-2       | 96.0   | 2     | 1   | CS  |
| 2011-10-25 | La Liga     | A Granada           | 1-0   | W   | 90   | 1   | 1-1       | 95.9   | 0     | 0   | CS  |
| 2011-10-29 | La Liga     | H Mallorca          | 5-0   | W   | 60   | 2   | 2-2       | 90.8   | 3     | 0   | CS  |
| 2011-11-06 | La Liga     | A Athletic Club     | 2-2   | D   | 81   | 1   | 4-1       | 83.8   | 2     | 0   |     |
| 2011-11-29 | La Liga     | H Rayo Vallecano    | 4-0   | W   | 90   | 1   | 3-6       | 81.0   | 0     | 0   | CS  |
| 2011-12-03 | La Liga     | H Levante           | 5-0   | W   | 36   | 0   | 3-2       | 90.0   | 0     | 0   | CS  |
| 2012-01-15 | La Liga     | H Real Betis        | 4-2   | W   | 90   | 0   | 2-3       | 92.3   | 0     | 0   |     |
| 2012-01-22 | La Liga     | A Malaga            | 4-1   | W   | 90   | 1   | 0-1       | 94.2   | 1     | 0   |     |
| 2012-01-28 | La Liga     | A Villarreal        | 0-0   | D   | 59   | 1   | 1-0       | 90.7   | 2     | 0   | CS  |
| 2012-02-04 | La Liga     | H Real Sociedad     | 2-1   | W   | 83   | 6   | 4-1       | 91.9   | 0     | 0   |     |
| 2012-02-11 | La Liga     | A Osasuna           | 2-3   | L   | 70   | 4   | 1-1       | 82.9   | 0     | 1   |     |
| 2012-02-26 | La Liga     | A Atlético Madrid   | 2-1   | W   | 90   | 0   | 5-1       | 91.7   | 1     | 0   |     |
| 2012-03-11 | La Liga     | A Racing Santander  | 2-0   | W   | 77   | 2   | 2-1       | 90.9   | 0     | 0   | CS  |
| 2012-03-17 | La Liga     | A Sevilla           | 2-0   | W   | 90   | 2   | 2-3       | 85.5   | 1     | 0   | CS  |
| 2012-03-20 | La Liga     | H Granada           | 5-3   | W   | 45   | 0   | 0-0       | 94.4   | 2     | 1   |     |
| 2012-03-24 | La Liga     | A Mallorca          | 2-0   | W   | 59   | 1   | 3-0       | 79.7   | 0     | 0   | CS  |
| 2012-03-31 | La Liga     | H Athletic Club     | 2-0   | W   | 90   | 1   | 3-0       | 82.1   | 1     | 0   | CS  |
| 2012-04-07 | La Liga     | A Real Zaragoza     | 4-1   | W   | 90   | 1   | 1-1       | 90.5   | 0     | 0   |     |
| 2012-04-10 | La Liga     | H Getafe            | 4-0   | W   | 83   | 0   | 2-0       | 91.4   | 0     | 0   | CS  |
| 2012-04-14 | La Liga     | A Levante           | 2-1   | W   | 75   | 1   | 3-1       | 88.4   | 2     | 0   |     |
| 2012-04-21 | La Liga     | H Real Madrid       | 1-2   | L   | 90   | 1   | 1-1       | 87.1   | 1     | 0   |     |
| 2012-04-29 | La Liga     | A Rayo Vallecano    | 7-0   | W   | 90   | 0   | 2-0       | 86.9   | 0     | 0   | CS  |
| 2012-05-02 | La Liga     | H Malaga            | 4-1   | W   | 90   | 3   | 3-1       | 86.8   | 1     | 0   |     |
| 2012-05-05 | La Liga     | H Espanyol          | 4-0   | W   | 90   | 1   | 1-3       | 88.2   | 5     | 0   | CS  |
| 2012-05-12 | La Liga     | A Real Betis        | 2-2   | D   | 90   | 0   | 2-4       | 97.9   | 1     | 0   |     |
| 2012-08-19 | La Liga     | H Real Sociedad     | 5-1   | W   | 90   | 2   | 0-0       | 91.2   | 1     | 0   |     |
| 2012-09-02 | La Liga     | H Valencia          | 1-0   | W   | 90   | 1   | 1-1       | 88.6   | 2     | 0   | CS  |
| 2012-09-22 | La Liga     | H Granada           | 2-0   | W   | 90   | 0   | 1-4       | 92.8   | 1     | 0   | CS  |
| 2012-09-29 | La Liga     | A Sevilla           | 3-2   | W   | 78   | 1   | 1-1       | 84.6   | 1     | 0   |     |
| 2012-10-07 | La Liga     | H Real Madrid       | 2-2   | D   | 90   | 0   | 0-3       | 89.3   | 2     | 0   |     |
| 2012-10-20 | La Liga     | A La Coruna         | 5-4   | W   | 53   | 0   | 0-0       | 97.6   | 4     | 0   |     |
| 2012-11-03 | La Liga     | H Celta Vigo        | 3-1   | W   | 90   | 2   | 1-0       | 96.2   | 4     | 0   |     |
| 2012-11-11 | La Liga     | A Mallorca          | 4-2   | W   | 83   | 0   | 0-0       | 93.2   | 2     | 0   |     |
| 2012-12-01 | La Liga     | H Athletic Club     | 5-1   | W   | 90   | 2   | 0-1       | 85.9   | 0     | 0   |     |
| 2012-12-22 | La Liga     | A Real Valladolid   | 3-1   | W   | 90   | 2   | 1-2       | 89.2   | 0     | 0   |     |
| 2013-01-13 | La Liga     | A Malaga            | 3-1   | W   | 90   | 2   | 1-1       | 93.1   | 2     | 0   |     |
| 2013-01-19 | La Liga     | A Real Sociedad     | 2-3   | L   | 64   | 1   | 2-1       | 90.3   | 0     | 0   |     |
| 2013-01-27 | La Liga     | H Osasuna           | 5-1   | W   | 90   | 0   | 4-0       | 94.4   | 0     | 0   |     |
| 2013-02-03 | La Liga     | A Valencia          | 1-1   | D   | 54   | 0   | 1-0       | 83.3   | 2     | 0   |     |
| 2013-02-16 | La Liga     | A Granada           | 2-1   | W   | 37   | 0   | 2-0       | 88.9   | 0     | 0   |     |
| 2013-02-23 | La Liga     | H Sevilla           | 2-1   | W   | 90   | 1   | 0-1       | 88.4   | 3     | 0   |     |
| 2013-03-02 | La Liga     | A Real Madrid       | 1-2   | L   | 90   | 0   | 2-2       | 90.5   | 1     | 0   |     |
| 2013-03-09 | La Liga     | H La Coruna         | 2-0   | W   | 90   | 2   | 3-2       | 92.6   | 0     | 0   | CS  |
| 2013-03-17 | La Liga     | H Rayo Vallecano    | 3-1   | W   | 90   | 4   | 1-0       | 85.2   | 1     | 0   |     |
| 2013-08-18 | La Liga     | H Levante           | 7-0   | W   | 90   | 1   | 2-2       | 93.7   | 1     | 0   | CS  |
| 2013-09-01 | La Liga     | A Valencia          | 3-2   | W   | 90   | 0   | 0-1       | 80.9   | 0     | 0   |     |
| 2013-09-14 | La Liga     | H Sevilla           | 3-2   | W   | 90   | 2   | 6-3       | 88.7   | 1     | 0   |     |
| 2013-09-21 | La Liga     | A Rayo Vallecano    | 4-0   | W   | 90   | 0   | 3-0       | 72.2   | 1     | 0   | CS  |
| 2013-09-24 | La Liga     | H Real Sociedad     | 4-1   | W   | 34   | 1   | 0-0       | 86.2   | 0     | 0   |     |
| 2013-10-26 | La Liga     | H Real Madrid       | 2-1   | W   | 1    | 1   | 2-1       | 75.8   | 1     | 0   |     |
| 2013-11-01 | La Liga     | H Espanyol          | 1-0   | W   | 88   | 3   | 2-1       | 90.0   | 2     | 0   | CS  |
| 2014-01-11 | La Liga     | A Atlético Madrid   | 0-0   | D   | 90   | 0   | 3-3       | 89.6   | 1     | 0   | CS  |
| 2014-01-19 | La Liga     | A Levante           | 1-1   | D   | 90   | 1   | 1-0       | 88.0   | 1     | 0   |     |
| 2014-01-26 | La Liga     | H Malaga            | 3-0   | W   | 90   | 3   | 4-1       | 94.7   | 1     | 0   | CS  |
| 2014-02-01 | La Liga     | H Valencia          | 2-3   | L   | 90   | 0   | 1-1       | 92.2   | 2     | 0   |     |
| 2014-03-02 | La Liga     | H Almeria           | 4-1   | W   | 90   | 1   | 1-0       | 94.2   | 3     | 0   |     |
| 2014-03-08 | La Liga     | A Real Valladolid   | 0-1   | L   | 90   | 1   | 2-1       | 88.5   | 0     | 0   |     |
| 2014-03-16 | La Liga     | H Osasuna           | 7-0   | W   | 81   | 0   | 2-0       | 88.9   | 2     | 0   | CS  |
| 2014-03-23 | La Liga     | A Real Madrid       | 4-3   | W   | 90   | 0   | 1-0       | 83.8   | 4     | 0   |     |
| 2014-03-26 | La Liga     | H Celta Vigo        | 3-0   | W   | 53   | 0   | 1-2       | 95.2   | 1     | 0   | CS  |
| 2014-03-29 | La Liga     | A Espanyol          | 1-0   | W   | 23   | 0   | 2-1       | 87.2   | 0     | 0   | CS  |
| 2014-04-05 | La Liga     | H Real Betis        | 3-1   | W   | 90   | 2   | 0-1       | 89.6   | 2     | 0   |     |
| 2014-04-12 | La Liga     | A Granada           | 0-1   | L   | 90   | 0   | 1-1       | 91.7   | 1     | 0   |     |
| 2014-04-20 | La Liga     | H Athletic Club     | 2-1   | W   | 90   | 4   | 1-0       | 72.9   | 0     | 0   |     |
| 2014-04-27 | La Liga     | A Villarreal        | 3-2   | W   | 90   | 0   | 0-1       | 92.9   | 3     | 0   |     |
| 2014-05-03 | La Liga     | H Getafe            | 2-2   | D   | 65   | 1   | 1-1       | 96.9   | 1     | 0   |     |
| 2014-05-11 | La Liga     | A Elche             | 0-0   | D   | 90   | 1   | 1-1       | 94.4   | 2     | 0   | CS  |
| 2014-05-17 | La Liga     | H Atlético Madrid   | 1-1   | D   | 90   | 2   | 5-1       | 84.4   | 1     | 0   |     |
| 2014-08-24 | La Liga     | H Elche             | 3-0   | W   | 47   | 0   | 2-0       | 97.6   | 1     | 0   | CS  |
| 2014-09-13 | La Liga     | H Athletic Club     | 2-0   | W   | 45   | 1   | 2-1       | 87.2   | 0     | 0   | CS  |
| 2014-09-21 | La Liga     | A Levante           | 5-0   | W   | 90   | 0   | 1-0       | 100.0  | 1     | 0   | CS  |
| 2014-09-27 | La Liga     | H Granada           | 6-0   | W   | 66   | 2   | 4-2       | 90.7   | 2     | 0   | CS  |
| 2014-10-18 | La Liga     | H Eibar             | 3-0   | W   | 90   | 2   | 2-1       | 95.9   | 2     | 0   | CS  |
| 2014-10-25 | La Liga     | A Real Madrid       | 1-3   | L   | 90   | 2   | 5-0       | 96.1   | 1     | 0   |     |
| 2014-11-01 | La Liga     | H Celta Vigo        | 0-1   | L   | 90   | 0   | 3-0       | 77.4   | 2     | 0   |     |
| 2014-11-08 | La Liga     | A Almeria           | 2-1   | W   | 90   | 2   | 3-1       | 93.1   | 0     | 0   |     |
| 2014-11-30 | La Liga     | A Valencia          | 1-0   | W   | 68   | 0   | 3-0       | 91.3   | 1     | 0   | CS  |
| 2014-12-07 | La Liga     | H Espanyol          | 5-1   | W   | 82   | 1   | 2-2       | 94.9   | 2     | 0   |     |
| 2014-12-20 | La Liga     | H Cordoba           | 5-0   | W   | 90   | 0   | 3-3       | 95.1   | 1     | 0   | CS  |
| 2015-01-04 | La Liga     | A Real Sociedad     | 0-1   | L   | 69   | 1   | 2-2       | 95.3   | 1     | 0   |     |
| 2015-01-11 | La Liga     | H Atlético Madrid   | 3-1   | W   | 90   | 0   | 1-1       | 92.8   | 3     | 0   |     |
| 2015-01-18 | La Liga     | A La Coruna         | 4-0   | W   | 65   | 3   | 0-1       | 83.1   | 0     | 0   | CS  |
| 2015-01-24 | La Liga     | A Elche             | 6-0   | W   | 69   | 2   | 3-1       | 91.6   | 2     | 0   | CS  |
| 2015-02-01 | La Liga     | H Villarreal        | 3-2   | W   | 70   | 1   | 1-2       | 92.7   | 0     | 0   |     |
| 2015-02-15 | La Liga     | H Levante           | 5-0   | W   | 90   | 3   | 0-0       | 95.0   | 0     | 0   | CS  |
| 2015-02-21 | La Liga     | H Malaga            | 0-1   | L   | 78   | 0   | 1-0       | 92.3   | 0     | 0   |     |
| 2015-02-28 | La Liga     | A Granada           | 3-1   | W   | 74   | 1   | 2-2       | 82.0   | 2     | 0   |     |
| 2015-03-08 | La Liga     | H Rayo Vallecano    | 6-1   | W   | 59   | 0   | 0-0       | 78.3   | 1     | 0   |     |
| 2015-03-22 | La Liga     | H Real Madrid       | 2-1   | W   | 90   | 0   | 0-0       | 95.5   | 2     | 0   |     |
| 2015-04-08 | La Liga     | H Almeria           | 4-0   | W   | 90   | 0   | 1-0       | 98.5   | 1     | 0   | CS  |
| 2015-04-18 | La Liga     | H Valencia          | 2-0   | W   | 45   | 0   | 3-2       | 84.6   | 1     | 0   | CS  |
| 2015-04-25 | La Liga     | A Espanyol          | 2-0   | W   | 90   | 0   | 3-0       | 84.6   | 2     | 0   | CS  |
| 2015-05-02 | La Liga     | A Cordoba           | 8-0   | W   | 61   | 0   | 0-1       | 93.7   | 0     | 0   | CS  |
| 2015-05-09 | La Liga     | H Real Sociedad     | 2-0   | W   | 61   | 1   | 2-0       | 88.3   | 1     | 0   | CS  |
| 2015-05-17 | La Liga     | A Atlético Madrid   | 1-0   | W   | 90   | 0   | 1-1       | 88.3   | 0     | 0   | CS  |
| 2015-06-06 | Europe      | A Juventus          | 3-1   | W   | 91   | 1   | 1-1       | 87.0   | 0     | 0   |     |
| 2015-08-23 | La Liga     | A Athletic Club     | 1-0   | W   | 67   | 0   | 2-0       | 86.0   | 1     | 0   | CS  |
| 2015-08-29 | La Liga     | H Malaga            | 1-0   | W   | 90   | 1   | 2-1       | 89.7   | 0     | 0   | CS  |
| 2015-09-12 | La Liga     | A Atlético Madrid   | 2-1   | W   | 90   | 1   | 1-0       | 94.6   | 0     | 0   |     |
| 2015-09-20 | La Liga     | H Levante           | 4-1   | W   | 90   | 0   | 1-1       | 98.6   | 2     | 0   |     |
| 2015-09-23 | La Liga     | A Celta Vigo        | 1-4   | L   | 90   | 1   | 3-0       | 81.8   | 1     | 0   |     |
| 2015-09-26 | La Liga     | H Las Palmas        | 2-1   | W   | 90   | 4   | 2-3       | 96.4   | 3     | 0   |     |
| 2015-10-03 | La Liga     | A Sevilla           | 1-2   | L   | 62   | 4   | 2-1       | 93.5   | 0     | 0   |     |
| 2015-10-25 | La Liga     | H Eibar             | 3-1   | W   | 90   | 1   | 4-2       | 87.7   | 1     | 0   |     |
| 2015-11-21 | La Liga     | A Real Madrid       | 4-0   | W   | 27   | 0   | 0-0       | 95.0   | 1     | 0   | CS  |
| 2015-11-28 | La Liga     | H Real Sociedad     | 4-0   | W   | 68   | 2   | 1-0       | 95.7   | 2     | 0   | CS  |
| 2015-12-05 | La Liga     | A Valencia          | 1-1   | D   | 15   | 1   | 0-0       | 94.8   | 1     | 0   |     |
| 2015-12-12 | La Liga     | H La Coruna         | 2-2   | D   | 90   | 1   | 1-0       | 92.6   | 1     | 0   |     |
| 2015-12-30 | La Liga     | H Real Betis        | 4-0   | W   | 56   | 0   | 0-0       | 91.5   | 1     | 0   | CS  |
| 2016-01-02 | La Liga     | A Espanyol          | 0-0   | D   | 90   | 0   | 1-0       | 91.5   | 1     | 1   | CS  |
| 2016-01-17 | La Liga     | H Athletic Club     | 6-0   | W   | 70   | 1   | 2-0       | 90.4   | 1     | 0   | CS  |
| 2016-01-23 | La Liga     | A Malaga            | 2-1   | W   | 90   | 0   | 1-1       | 84.4   | 0     | 0   |     |
| 2016-01-30 | La Liga     | H Atlético Madrid   | 2-1   | W   | 90   | 0   | 3-2       | 97.2   | 1     | 0   |     |
| 2016-02-07 | La Liga     | A Levante           | 2-0   | W   | 90   | 1   | 3-0       | 91.3   | 0     | 0   | CS  |
| 2016-02-14 | La Liga     | H Celta Vigo        | 6-1   | W   | 90   | 2   | 1-0       | 92.6   | 0     | 0   |     |
| 2016-02-20 | La Liga     | A Las Palmas        | 2-1   | W   | 71   | 0   | 3-2       | 85.5   | 0     | 0   |     |
| 2016-03-03 | La Liga     | A Rayo Vallecano    | 5-1   | W   | 78   | 1   | 0-1       | 88.5   | 0     | 0   |     |
| 2016-03-06 | La Liga     | A Eibar             | 4-0   | W   | 79   | 2   | 1-2       | 93.2   | 1     | 0   | CS  |
| 2016-03-20 | La Liga     | A Villarreal        | 2-2   | D   | 54   | 2   | 0-2       | 87.3   | 3     | 0   |     |
| 2016-04-02 | La Liga     | H Real Madrid       | 1-2   | L   | 90   | 2   | 1-0       | 94.9   | 2     | 0   |     |
| 2016-04-09 | La Liga     | A Real Sociedad     | 0-1   | L   | 90   | 1   | 2-0       | 75.3   | 0     | 1   |     |
| 2016-04-17 | La Liga     | H Valencia          | 1-2   | L   | 90   | 2   | 2-3       | 92.7   | 1     | 0   |     |
| 2016-04-20 | La Liga     | A La Coruna         | 8-0   | W   | 90   | 5   | 0-1       | 88.7   | 0     | 0   | CS  |
| 2016-04-23 | La Liga     | H Sporting Gijón    | 6-0   | W   | 90   | 2   | 2-0       | 98.5   | 1     | 0   | CS  |
| 2016-04-30 | La Liga     | A Real Betis        | 2-0   | W   | 90   | 1   | 0-2       | 96.7   | 1     | 0   | CS  |
| 2016-05-08 | La Liga     | H Espanyol          | 5-0   | W   | 90   | 0   | 0-1       | 93.2   | 4     | 0   | CS  |
| 2016-05-14 | La Liga     | A Granada           | 3-0   | W   | 74   | 0   | 2-0       | 94.9   | 1     | 0   | CS  |
| 2016-09-10 | La Liga     | H Alaves            | 1-2   | L   | 90   | 1   | 0-0       | 94.3   | 1     | 0   |     |
| 2016-09-17 | La Liga     | A Leganes           | 5-1   | W   | 90   | 1   | 4-0       | 85.7   | 0     | 0   |     |
| 2016-09-21 | La Liga     | H Atlético Madrid   | 1-1   | D   | 90   | 1   | 1-1       | 94.9   | 0     | 0   |     |
| 2016-10-15 | La Liga     | H La Coruna         | 4-0   | W   | 90   | 0   | 2-2       | 93.8   | 0     | 0   | CS  |
| 2016-10-22 | La Liga     | A Valencia          | 3-2   | W   | 90   | 0   | 1-0       | 93.3   | 1     | 0   |     |
| 2016-10-29 | La Liga     | H Granada           | 1-0   | W   | 90   | 1   | 0-0       | 91.0   | 0     | 0   | CS  |
| 2016-11-06 | La Liga     | A Sevilla           | 2-1   | W   | 90   | 2   | 3-0       | 95.6   | 3     | 0   |     |
| 2016-11-27 | La Liga     | A Real Sociedad     | 1-1   | D   | 90   | 2   | 3-3       | 76.1   | 1     | 0   |     |
| 2016-12-03 | La Liga     | H Real Madrid       | 1-1   | D   | 90   | 4   | 0-1       | 88.9   | 1     | 1   |     |
| 2016-12-18 | La Liga     | H Espanyol          | 4-1   | W   | 74   | 3   | 2-2       | 92.8   | 1     | 0   |     |
| 2017-01-08 | La Liga     | A Villarreal        | 1-1   | D   | 90   | 0   | 1-1       | 94.2   | 2     | 0   |     |
| 2017-01-14 | La Liga     | H Las Palmas        | 5-0   | W   | 74   | 1   | 2-0       | 95.7   | 2     | 0   | CS  |
| 2017-03-01 | La Liga     | H Sporting Gijón    | 6-1   | W   | 90   | 0   | 1-1       | 90.8   | 1     | 0   |     |
| 2017-03-12 | La Liga     | A La Coruna         | 1-2   | L   | 90   | 0   | 2-0       | 93.9   | 1     | 0   |     |
| 2017-03-19 | La Liga     | H Valencia          | 4-2   | W   | 90   | 0   | 1-2       | 91.4   | 0     | 0   |     |
| 2017-04-05 | La Liga     | H Sevilla           | 3-0   | W   | 90   | 3   | 3-3       | 87.9   | 1     | 0   | CS  |
| 2017-04-08 | La Liga     | A Malaga            | 0-2   | L   | 46   | 6   | 0-0       | 84.2   | 5     | 0   |     |
| 2017-04-26 | La Liga     | H Osasuna           | 7-1   | W   | 90   | 0   | 2-2       | 93.3   | 0     | 0   |     |
| 2017-04-29 | La Liga     | A Espanyol          | 3-0   | W   | 82   | 0   | 1-0       | 72.7   | 0     | 0   | CS  |
| 2017-08-20 | La Liga     | H Real Betis        | 2-0   | W   | 90   | 0   | 2-1       | 91.2   | 4     | 0   | CS  |
| 2017-09-19 | La Liga     | H Eibar             | 6-1   | W   | 90   | 4   | 1-1       | 91.4   | 2     | 0   |     |
| 2017-09-23 | La Liga     | A Girona            | 3-0   | W   | 90   | 3   | 1-0       | 85.6   | 0     | 0   | CS  |
| 2017-10-01 | La Liga     | H Las Palmas        | 3-0   | W   | 90   | 6   | 1-1       | 91.1   | 1     | 0   | CS  |
| 2017-10-21 | La Liga     | H Malaga            | 2-0   | W   | 90   | 1   | 3-2       | 93.5   | 1     | 0   | CS  |
| 2017-11-04 | La Liga     | H Sevilla           | 2-1   | W   | 89   | 0   | 0-1       | 100.0  | 0     | 0   |     |
| 2018-01-07 | La Liga     | H Levante           | 3-0   | W   | 90   | 3   | 1-0       | 94.3   | 1     | 0   | CS  |
| 2018-06-16 | Other       | H Iceland           | 1-1   | D   | 83   | 1   | 1-0       | 93.1   | 6     | 0   |     |
| 2018-06-21 | Other       | H Croatia           | 0-3   | L   | 70   | 2   | 0-0       | 88.5   | 5     | 0   |     |
| 2018-06-26 | Other       | A Nigeria           | 2-1   | W   | 86   | 3   | 3-1       | 86.7   | 2     | 0   |     |
| 2018-06-30 | Other       | A France            | 3-4   | L   | 67   | 0   | 3-1       | 85.0   | 4     | 0   |     |

| season | competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2006   | Europe      | 1    | 1   | 1.2     | 7.0           | 85.7       | 82.1       | 32.7       | 1.17      | 0   | 2   |
| 2010   | La Liga     | 18   | 15  | 1.4     | 3.0           | 63.4       | 92.1       | 90.5       | 2.04      | 8   | 11  |
| 2011   | La Liga     | 30   | 26  | 1.6     | 2.5           | 61.3       | 89.8       | 77.4       | 1.23      | 17  | 22  |
| 2012   | La Liga     | 19   | 17  | 1.2     | 1.2           | 52.5       | 90.5       | 63.3       | 1.52      | 3   | 25  |
| 2013   | La Liga     | 24   | 21  | 1.2     | 2.0           | 64.6       | 88.9       | 63.5       | 1.49      | 9   | 23  |
| 2014   | La Liga     | 28   | 24  | 1.0     | 2.2           | 68.0       | 91.1       | 79.7       | 1.23      | 16  | 15  |
| 2015   | La Liga     | 31   | 27  | 1.4     | 1.6           | 63.2       | 91.5       | 77.3       | 1.15      | 14  | 25  |
| 2016   | La Liga     | 19   | 18  | 1.4     | 1.6           | 61.7       | 91.4       | 82.0       | 1.11      | 5   | 19  |
| 2017   | La Liga     | 7    | 7   | 2.4     | 1.3           | 60.0       | 91.1       | 62.7       | 1.29      | 5   | 2   |
| 2018   | Other       | 4    | 3   | 1.8     | 2.1           | 77.8       | 89.4       | 102.4      | 5.00      | 0   | 9   |

| competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Europe      | 3    | 3   | 1.8     | 2.8           | 72.7       | 85.3       | 0   | 4   |
| La Liga     | 174  | 153 | 1.3     | 2.0           | 62.7       | 90.8       | 77  | 140 |
| Other       | 4    | 3   | 1.8     | 2.1           | 77.8       | 89.4       | 0   | 9   |

| club      | apps | 90s | INT /90 | duels won /90 | pass acc % | CS  |
| --------- | ---- | --- | ------- | ------------- | ---------- | --- |
| Barcelona | 176  | 155 | 1.4     | 2.0           | 90.8       | 77  |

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
Carles Puyol i Saforcada -> player_id 12420
Gerard Piqué Bernabéu -> player_id 11801
Javier Aldemar Zanetti -> player_id 16421
Mats Hummels -> player_id 16479
Jordi Alba Ramos -> player_id 11805
Daniel Alves da Silva -> player_id 12421
Javier Alejandro Mascherano -> player_id 11928
Kolo Habib Touré -> player_id 17209
Branislav Ivanović -> player_id 17116
Thiago Emiliano da Silva -> player_id 19357
Marcelo Vieira da Silva Júnior -> player_id 11859
Philipp Lahm -> player_id 16423
Ashley Cole -> player_id 16459
Gary Neville -> player_id 16639
Andrea Barzagli -> player_id 14667
Fabio Cannavaro -> player_id 13610
Giorgio Chiellini -> player_id 14665
Leonardo Bonucci -> player_id 14661
Kléper Laveran Lima Ferreira -> player_id 12364
player-match rows for the three players: 1739
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 1552 | bench-listed rows skipped: 187 | unresolved matches: 0
  Carles Puyol i Saforcada: 0 appearances
  Gerard Piqué Bernabéu: 0 appearances
  Javier Aldemar Zanetti: 0 appearances
  Mats Hummels: 11 appearances
  Jordi Alba Ramos: 0 appearances
  Daniel Alves da Silva: 0 appearances
  Javier Alejandro Mascherano: 0 appearances
  Kolo Habib Touré: 0 appearances
  Branislav Ivanović: 35 appearances
  Thiago Emiliano da Silva: 0 appearances
  Marcelo Vieira da Silva Júnior: 0 appearances
  Philipp Lahm: 5 appearances
  Ashley Cole: 33 appearances
  Gary Neville: 3 appearances
  Andrea Barzagli: 33 appearances
  Fabio Cannavaro: 3 appearances
  Giorgio Chiellini: 31 appearances
  Leonardo Bonucci: 46 appearances
  Kléper Laveran Lima Ferreira: 0 appearances
```

| player             | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| ------------------ | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Andrea Barzagli    | 33   | 30  | 1     | 0       | 0.03    | 1.0               | 0.8           | 56.1       | 87.9       | 67.2       | 0.37      | 0.0         | 18           | 22  |
| Ashley Cole        | 33   | 32  | 1     | 3       | 0.13    | 1.1               | 1.2           | 50.7       | 85.4       | 60.0       | 1.04      | 1.0         | 12           | 24  |
| Branislav Ivanović | 35   | 33  | 2     | 2       | 0.12    | 1.4               | 1.4           | 62.3       | 80.9       | 50.1       | 1.23      | 0.0         | 9            | 48  |
| Carles Puyol       | 177  | 155 | 10    | 3       | 0.08    | 1.1               | 1.5           | 63.5       | 89.6       | 58.8       | 1.03      | 3.0         | 79           | 145 |
| Daniel Alves       | 222  | 202 | 15    | 59      | 0.37    | 1.0               | 2.3           | 65.6       | 82.9       | 88.4       | 2.27      | 8.0         | 101          | 181 |
| Fabio Cannavaro    | 3    | 3   | 0     | 0       | 0.00    | 1.7               | 2.7           | 88.9       | 78.0       | 19.7       | 1.67      | 0.0         | 1            | 8   |
| Gary Neville       | 3    | 3   | 0     | 0       | 0.00    | 0.0               | 0.4           | 50.0       | 75.2       | 78.1       | 2.23      | 0.0         | 1            | 3   |
| Gerard Piqué       | 333  | 310 | 25    | 4       | 0.09    | 1.1               | 1.0           | 60.3       | 90.5       | 69.2       | 0.92      | 22.0        | 140          | 284 |
| Giorgio Chiellini  | 31   | 26  | 1     | 0       | 0.04    | 1.5               | 0.8           | 48.9       | 86.9       | 68.9       | 1.46      | 1.0         | 15           | 25  |
| Javier Mascherano  | 181  | 159 | 1     | 2       | 0.02    | 1.4               | 2.0           | 63.2       | 90.7       | 75.8       | 1.43      | 6.1         | 77           | 153 |
| Javier Zanetti     | 1    | 1   | 0     | 0       | 0.00    | 0.0               | 0.0           | 0.0        | 87.5       | 21.2       | 1.32      | 0.0         | 1            | 0   |
| Jordi Alba         | 247  | 233 | 13    | 43      | 0.24    | 1.5               | 0.9           | 61.7       | 86.6       | 84.8       | 0.98      | 25.2        | 107          | 220 |
| Kolo Touré         | 48   | 44  | 2     | 1       | 0.07    | 1.2               | 1.2           | 55.4       | 80.5       | 45.1       | 1.04      | 0.0         | 18           | 39  |
| Leonardo Bonucci   | 46   | 41  | 6     | 1       | 0.17    | 1.4               | 0.7           | 55.1       | 86.6       | 70.1       | 1.01      | 3.0         | 23           | 35  |
| Marcelo            | 54   | 51  | 3     | 7       | 0.20    | 1.9               | 1.4           | 63.1       | 80.8       | 66.2       | 0.84      | 3.0         | 14           | 71  |
| Mats Hummels       | 11   | 10  | 0     | 0       | 0.00    | 1.9               | 2.0           | 61.8       | 86.4       | 67.0       | 0.78      | 0.0         | 2            | 14  |
| Pepe               | 50   | 47  | 4     | 1       | 0.11    | 1.7               | 1.2           | 70.7       | 86.0       | 57.7       | 1.17      | 3.0         | 12           | 63  |
| Philipp Lahm       | 5    | 5   | 1     | 0       | 0.20    | 1.2               | 2.0           | 62.5       | 87.4       | 78.0       | 0.60      | 0.0         | 2            | 4   |
| Thiago Silva       | 39   | 37  | 2     | 1       | 0.08    | 1.7               | 1.0           | 56.5       | 94.0       | 84.5       | 0.77      | 0.0         | 21           | 22  |

| date       | competition | opponent            | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | ------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2007-05-23 | Europe      | A Milan             | 1-2   | L   | 77   | 1   | 6-1       | 82.1   | 1     | 0   |     |
| 2010-09-11 | La Liga     | H Hercules          | 0-2   | L   | 45   | 0   | 1-0       | 93.9   | 3     | 0   |     |
| 2010-09-19 | La Liga     | A Atlético Madrid   | 2-1   | W   | 91   | 0   | 0-0       | 0.0    | 1     | 0   |     |
| 2010-10-03 | La Liga     | H Mallorca          | 1-1   | D   | 89   | 0   | 1-3       | 95.0   | 1     | 0   |     |
| 2010-11-07 | La Liga     | A Getafe            | 3-1   | W   | 90   | 1   | 4-2       | 88.9   | 1     | 0   |     |
| 2010-11-20 | La Liga     | A Almeria           | 8-0   | W   | 90   | 0   | 3-2       | 98.1   | 1     | 0   | CS  |
| 2010-12-12 | La Liga     | H Real Sociedad     | 5-0   | W   | 51   | 1   | 2-0       | 94.1   | 3     | 0   | CS  |
| 2011-01-08 | La Liga     | A La Coruna         | 4-0   | W   | 90   | 2   | 3-4       | 95.5   | 3     | 0   | CS  |
| 2011-02-12 | La Liga     | A Sporting Gijón    | 1-1   | D   | 90   | 0   | 4-1       | 90.2   | 3     | 0   |     |
| 2011-02-20 | La Liga     | H Athletic Club     | 2-1   | W   | 64   | 2   | 6-0       | 89.2   | 2     | 0   |     |
| 2011-03-02 | La Liga     | A Valencia          | 1-0   | W   | 62   | 1   | 7-3       | 82.5   | 0     | 0   | CS  |
| 2011-03-05 | La Liga     | H Real Zaragoza     | 1-0   | W   | 90   | 6   | 5-1       | 91.2   | 0     | 0   | CS  |
| 2011-03-19 | La Liga     | H Getafe            | 2-1   | W   | 90   | 3   | 0-1       | 92.0   | 6     | 0   |     |
| 2011-04-02 | La Liga     | A Villarreal        | 1-0   | W   | 15   | 2   | 1-4       | 96.6   | 1     | 0   | CS  |
| 2011-04-09 | La Liga     | H Almeria           | 3-1   | W   | 53   | 0   | 0-1       | 93.8   | 2     | 0   |     |
| 2011-04-23 | La Liga     | H Osasuna           | 2-0   | W   | 90   | 0   | 5-3       | 90.9   | 0     | 0   | CS  |
| 2011-05-08 | La Liga     | H Espanyol          | 2-0   | W   | 90   | 1   | 2-0       | 89.6   | 2     | 0   | CS  |
| 2011-05-11 | La Liga     | A Levante           | 1-1   | D   | 90   | 0   | 0-0       | 91.4   | 2     | 0   |     |
| 2011-05-28 | Europe      | H Manchester United | 3-1   | W   | 89   | 3   | 1-1       | 85.5   | 0     | 0   |     |
| 2011-08-29 | La Liga     | H Villarreal        | 5-0   | W   | 90   | 1   | 1-1       | 92.9   | 3     | 0   | CS  |
| 2011-09-17 | La Liga     | H Osasuna           | 8-0   | W   | 55   | 2   | 2-1       | 95.8   | 0     | 0   | CS  |
| 2011-09-21 | La Liga     | A Valencia          | 2-2   | D   | 62   | 5   | 3-1       | 86.6   | 1     | 0   |     |
| 2011-09-24 | La Liga     | H Atlético Madrid   | 5-0   | W   | 53   | 2   | 1-0       | 96.4   | 3     | 0   | CS  |
| 2011-10-02 | La Liga     | A Sporting Gijón    | 1-0   | W   | 90   | 0   | 5-2       | 90.9   | 0     | 0   | CS  |
| 2011-10-22 | La Liga     | H Sevilla           | 0-0   | D   | 90   | 1   | 2-2       | 96.0   | 2     | 1   | CS  |
| 2011-10-25 | La Liga     | A Granada           | 1-0   | W   | 90   | 1   | 1-1       | 95.9   | 0     | 0   | CS  |
| 2011-10-29 | La Liga     | H Mallorca          | 5-0   | W   | 60   | 2   | 2-2       | 90.8   | 3     | 0   | CS  |
| 2011-11-06 | La Liga     | A Athletic Club     | 2-2   | D   | 81   | 1   | 4-1       | 83.8   | 2     | 0   |     |
| 2011-11-29 | La Liga     | H Rayo Vallecano    | 4-0   | W   | 90   | 1   | 3-6       | 81.0   | 0     | 0   | CS  |
| 2011-12-03 | La Liga     | H Levante           | 5-0   | W   | 36   | 0   | 3-2       | 90.0   | 0     | 0   | CS  |
| 2012-01-15 | La Liga     | H Real Betis        | 4-2   | W   | 90   | 0   | 2-3       | 92.3   | 0     | 0   |     |
| 2012-01-22 | La Liga     | A Malaga            | 4-1   | W   | 90   | 1   | 0-1       | 94.2   | 1     | 0   |     |
| 2012-01-28 | La Liga     | A Villarreal        | 0-0   | D   | 59   | 1   | 1-0       | 90.7   | 2     | 0   | CS  |
| 2012-02-04 | La Liga     | H Real Sociedad     | 2-1   | W   | 83   | 6   | 4-1       | 91.9   | 0     | 0   |     |
| 2012-02-11 | La Liga     | A Osasuna           | 2-3   | L   | 70   | 4   | 1-1       | 82.9   | 0     | 1   |     |
| 2012-02-26 | La Liga     | A Atlético Madrid   | 2-1   | W   | 90   | 0   | 5-1       | 91.7   | 1     | 0   |     |
| 2012-03-11 | La Liga     | A Racing Santander  | 2-0   | W   | 77   | 2   | 2-1       | 90.9   | 0     | 0   | CS  |
| 2012-03-17 | La Liga     | A Sevilla           | 2-0   | W   | 90   | 2   | 2-3       | 85.5   | 1     | 0   | CS  |
| 2012-03-20 | La Liga     | H Granada           | 5-3   | W   | 45   | 0   | 0-0       | 94.4   | 2     | 1   |     |
| 2012-03-24 | La Liga     | A Mallorca          | 2-0   | W   | 59   | 1   | 3-0       | 79.7   | 0     | 0   | CS  |
| 2012-03-31 | La Liga     | H Athletic Club     | 2-0   | W   | 90   | 1   | 3-0       | 82.1   | 1     | 0   | CS  |
| 2012-04-07 | La Liga     | A Real Zaragoza     | 4-1   | W   | 90   | 1   | 1-1       | 90.5   | 0     | 0   |     |
| 2012-04-10 | La Liga     | H Getafe            | 4-0   | W   | 83   | 0   | 2-0       | 91.4   | 0     | 0   | CS  |
| 2012-04-14 | La Liga     | A Levante           | 2-1   | W   | 75   | 1   | 3-1       | 88.4   | 2     | 0   |     |
| 2012-04-21 | La Liga     | H Real Madrid       | 1-2   | L   | 90   | 1   | 1-1       | 87.1   | 1     | 0   |     |
| 2012-04-29 | La Liga     | A Rayo Vallecano    | 7-0   | W   | 90   | 0   | 2-0       | 86.9   | 0     | 0   | CS  |
| 2012-05-02 | La Liga     | H Malaga            | 4-1   | W   | 90   | 3   | 3-1       | 86.8   | 1     | 0   |     |
| 2012-05-05 | La Liga     | H Espanyol          | 4-0   | W   | 90   | 1   | 1-3       | 88.2   | 5     | 0   | CS  |
| 2012-05-12 | La Liga     | A Real Betis        | 2-2   | D   | 90   | 0   | 2-4       | 97.9   | 1     | 0   |     |
| 2012-08-19 | La Liga     | H Real Sociedad     | 5-1   | W   | 90   | 2   | 0-0       | 91.2   | 1     | 0   |     |
| 2012-09-02 | La Liga     | H Valencia          | 1-0   | W   | 90   | 1   | 1-1       | 88.6   | 2     | 0   | CS  |
| 2012-09-22 | La Liga     | H Granada           | 2-0   | W   | 90   | 0   | 1-4       | 92.8   | 1     | 0   | CS  |
| 2012-09-29 | La Liga     | A Sevilla           | 3-2   | W   | 78   | 1   | 1-1       | 84.6   | 1     | 0   |     |
| 2012-10-07 | La Liga     | H Real Madrid       | 2-2   | D   | 90   | 0   | 0-3       | 89.3   | 2     | 0   |     |
| 2012-10-20 | La Liga     | A La Coruna         | 5-4   | W   | 53   | 0   | 0-0       | 97.6   | 4     | 0   |     |
| 2012-11-03 | La Liga     | H Celta Vigo        | 3-1   | W   | 90   | 2   | 1-0       | 96.2   | 4     | 0   |     |
| 2012-11-11 | La Liga     | A Mallorca          | 4-2   | W   | 83   | 0   | 0-0       | 93.2   | 2     | 0   |     |
| 2012-12-01 | La Liga     | H Athletic Club     | 5-1   | W   | 90   | 2   | 0-1       | 85.9   | 0     | 0   |     |
| 2012-12-22 | La Liga     | A Real Valladolid   | 3-1   | W   | 90   | 2   | 1-2       | 89.2   | 0     | 0   |     |
| 2013-01-13 | La Liga     | A Malaga            | 3-1   | W   | 90   | 2   | 1-1       | 93.1   | 2     | 0   |     |
| 2013-01-19 | La Liga     | A Real Sociedad     | 2-3   | L   | 64   | 1   | 2-1       | 90.3   | 0     | 0   |     |
| 2013-01-27 | La Liga     | H Osasuna           | 5-1   | W   | 90   | 0   | 4-0       | 94.4   | 0     | 0   |     |
| 2013-02-03 | La Liga     | A Valencia          | 1-1   | D   | 54   | 0   | 1-0       | 83.3   | 2     | 0   |     |
| 2013-02-16 | La Liga     | A Granada           | 2-1   | W   | 37   | 0   | 2-0       | 88.9   | 0     | 0   |     |
| 2013-02-23 | La Liga     | H Sevilla           | 2-1   | W   | 90   | 1   | 0-1       | 88.4   | 3     | 0   |     |
| 2013-03-02 | La Liga     | A Real Madrid       | 1-2   | L   | 90   | 0   | 2-2       | 90.5   | 1     | 0   |     |
| 2013-03-09 | La Liga     | H La Coruna         | 2-0   | W   | 90   | 2   | 3-2       | 92.6   | 0     | 0   | CS  |
| 2013-03-17 | La Liga     | H Rayo Vallecano    | 3-1   | W   | 90   | 4   | 1-0       | 85.2   | 1     | 0   |     |
| 2013-08-18 | La Liga     | H Levante           | 7-0   | W   | 90   | 1   | 2-2       | 93.7   | 1     | 0   | CS  |
| 2013-09-01 | La Liga     | A Valencia          | 3-2   | W   | 90   | 0   | 0-1       | 80.9   | 0     | 0   |     |
| 2013-09-14 | La Liga     | H Sevilla           | 3-2   | W   | 90   | 2   | 6-3       | 88.7   | 1     | 0   |     |
| 2013-09-21 | La Liga     | A Rayo Vallecano    | 4-0   | W   | 90   | 0   | 3-0       | 72.2   | 1     | 0   | CS  |
| 2013-09-24 | La Liga     | H Real Sociedad     | 4-1   | W   | 34   | 1   | 0-0       | 86.2   | 0     | 0   |     |
| 2013-10-26 | La Liga     | H Real Madrid       | 2-1   | W   | 1    | 1   | 2-1       | 75.8   | 1     | 0   |     |
| 2013-11-01 | La Liga     | H Espanyol          | 1-0   | W   | 88   | 3   | 2-1       | 90.0   | 2     | 0   | CS  |
| 2014-01-11 | La Liga     | A Atlético Madrid   | 0-0   | D   | 90   | 0   | 3-3       | 89.6   | 1     | 0   | CS  |
| 2014-01-19 | La Liga     | A Levante           | 1-1   | D   | 90   | 1   | 1-0       | 88.0   | 1     | 0   |     |
| 2014-01-26 | La Liga     | H Malaga            | 3-0   | W   | 90   | 3   | 4-1       | 94.7   | 1     | 0   | CS  |
| 2014-02-01 | La Liga     | H Valencia          | 2-3   | L   | 90   | 0   | 1-1       | 92.2   | 2     | 0   |     |
| 2014-03-02 | La Liga     | H Almeria           | 4-1   | W   | 90   | 1   | 1-0       | 94.2   | 3     | 0   |     |
| 2014-03-08 | La Liga     | A Real Valladolid   | 0-1   | L   | 90   | 1   | 2-1       | 88.5   | 0     | 0   |     |
| 2014-03-16 | La Liga     | H Osasuna           | 7-0   | W   | 81   | 0   | 2-0       | 88.9   | 2     | 0   | CS  |
| 2014-03-23 | La Liga     | A Real Madrid       | 4-3   | W   | 90   | 0   | 1-0       | 83.8   | 4     | 0   |     |
| 2014-03-26 | La Liga     | H Celta Vigo        | 3-0   | W   | 53   | 0   | 1-2       | 95.2   | 1     | 0   | CS  |
| 2014-03-29 | La Liga     | A Espanyol          | 1-0   | W   | 23   | 0   | 2-1       | 87.2   | 0     | 0   | CS  |
| 2014-04-05 | La Liga     | H Real Betis        | 3-1   | W   | 90   | 2   | 0-1       | 89.6   | 2     | 0   |     |
| 2014-04-12 | La Liga     | A Granada           | 0-1   | L   | 90   | 0   | 1-1       | 91.7   | 1     | 0   |     |
| 2014-04-20 | La Liga     | H Athletic Club     | 2-1   | W   | 90   | 4   | 1-0       | 72.9   | 0     | 0   |     |
| 2014-04-27 | La Liga     | A Villarreal        | 3-2   | W   | 90   | 0   | 0-1       | 92.9   | 3     | 0   |     |
| 2014-05-03 | La Liga     | H Getafe            | 2-2   | D   | 65   | 1   | 1-1       | 96.9   | 1     | 0   |     |
| 2014-05-11 | La Liga     | A Elche             | 0-0   | D   | 90   | 1   | 1-1       | 94.4   | 2     | 0   | CS  |
| 2014-05-17 | La Liga     | H Atlético Madrid   | 1-1   | D   | 90   | 2   | 5-1       | 84.4   | 1     | 0   |     |
| 2014-08-24 | La Liga     | H Elche             | 3-0   | W   | 47   | 0   | 2-0       | 97.6   | 1     | 0   | CS  |
| 2014-09-13 | La Liga     | H Athletic Club     | 2-0   | W   | 45   | 1   | 2-1       | 87.2   | 0     | 0   | CS  |
| 2014-09-21 | La Liga     | A Levante           | 5-0   | W   | 90   | 0   | 1-0       | 100.0  | 1     | 0   | CS  |
| 2014-09-27 | La Liga     | H Granada           | 6-0   | W   | 66   | 2   | 4-2       | 90.7   | 2     | 0   | CS  |
| 2014-10-18 | La Liga     | H Eibar             | 3-0   | W   | 90   | 2   | 2-1       | 95.9   | 2     | 0   | CS  |
| 2014-10-25 | La Liga     | A Real Madrid       | 1-3   | L   | 90   | 2   | 5-0       | 96.1   | 1     | 0   |     |
| 2014-11-01 | La Liga     | H Celta Vigo        | 0-1   | L   | 90   | 0   | 3-0       | 77.4   | 2     | 0   |     |
| 2014-11-08 | La Liga     | A Almeria           | 2-1   | W   | 90   | 2   | 3-1       | 93.1   | 0     | 0   |     |
| 2014-11-30 | La Liga     | A Valencia          | 1-0   | W   | 68   | 0   | 3-0       | 91.3   | 1     | 0   | CS  |
| 2014-12-07 | La Liga     | H Espanyol          | 5-1   | W   | 82   | 1   | 2-2       | 94.9   | 2     | 0   |     |
| 2014-12-20 | La Liga     | H Cordoba           | 5-0   | W   | 90   | 0   | 3-3       | 95.1   | 1     | 0   | CS  |
| 2015-01-04 | La Liga     | A Real Sociedad     | 0-1   | L   | 69   | 1   | 2-2       | 95.3   | 1     | 0   |     |
| 2015-01-11 | La Liga     | H Atlético Madrid   | 3-1   | W   | 90   | 0   | 1-1       | 92.8   | 3     | 0   |     |
| 2015-01-18 | La Liga     | A La Coruna         | 4-0   | W   | 65   | 3   | 0-1       | 83.1   | 0     | 0   | CS  |
| 2015-01-24 | La Liga     | A Elche             | 6-0   | W   | 69   | 2   | 3-1       | 91.6   | 2     | 0   | CS  |
| 2015-02-01 | La Liga     | H Villarreal        | 3-2   | W   | 70   | 1   | 1-2       | 92.7   | 0     | 0   |     |
| 2015-02-15 | La Liga     | H Levante           | 5-0   | W   | 90   | 3   | 0-0       | 95.0   | 0     | 0   | CS  |
| 2015-02-21 | La Liga     | H Malaga            | 0-1   | L   | 78   | 0   | 1-0       | 92.3   | 0     | 0   |     |
| 2015-02-28 | La Liga     | A Granada           | 3-1   | W   | 74   | 1   | 2-2       | 82.0   | 2     | 0   |     |
| 2015-03-08 | La Liga     | H Rayo Vallecano    | 6-1   | W   | 59   | 0   | 0-0       | 78.3   | 1     | 0   |     |
| 2015-03-22 | La Liga     | H Real Madrid       | 2-1   | W   | 90   | 0   | 0-0       | 95.5   | 2     | 0   |     |
| 2015-04-08 | La Liga     | H Almeria           | 4-0   | W   | 90   | 0   | 1-0       | 98.5   | 1     | 0   | CS  |
| 2015-04-18 | La Liga     | H Valencia          | 2-0   | W   | 45   | 0   | 3-2       | 84.6   | 1     | 0   | CS  |
| 2015-04-25 | La Liga     | A Espanyol          | 2-0   | W   | 90   | 0   | 3-0       | 84.6   | 2     | 0   | CS  |
| 2015-05-02 | La Liga     | A Cordoba           | 8-0   | W   | 61   | 0   | 0-1       | 93.7   | 0     | 0   | CS  |
| 2015-05-09 | La Liga     | H Real Sociedad     | 2-0   | W   | 61   | 1   | 2-0       | 88.3   | 1     | 0   | CS  |
| 2015-05-17 | La Liga     | A Atlético Madrid   | 1-0   | W   | 90   | 0   | 1-1       | 88.3   | 0     | 0   | CS  |
| 2015-06-06 | Europe      | A Juventus          | 3-1   | W   | 91   | 1   | 1-1       | 87.0   | 0     | 0   |     |
| 2015-08-23 | La Liga     | A Athletic Club     | 1-0   | W   | 67   | 0   | 2-0       | 86.0   | 1     | 0   | CS  |
| 2015-08-29 | La Liga     | H Malaga            | 1-0   | W   | 90   | 1   | 2-1       | 89.7   | 0     | 0   | CS  |
| 2015-09-12 | La Liga     | A Atlético Madrid   | 2-1   | W   | 90   | 1   | 1-0       | 94.6   | 0     | 0   |     |
| 2015-09-20 | La Liga     | H Levante           | 4-1   | W   | 90   | 0   | 1-1       | 98.6   | 2     | 0   |     |
| 2015-09-23 | La Liga     | A Celta Vigo        | 1-4   | L   | 90   | 1   | 3-0       | 81.8   | 1     | 0   |     |
| 2015-09-26 | La Liga     | H Las Palmas        | 2-1   | W   | 90   | 4   | 2-3       | 96.4   | 3     | 0   |     |
| 2015-10-03 | La Liga     | A Sevilla           | 1-2   | L   | 62   | 4   | 2-1       | 93.5   | 0     | 0   |     |
| 2015-10-25 | La Liga     | H Eibar             | 3-1   | W   | 90   | 1   | 4-2       | 87.7   | 1     | 0   |     |
| 2015-11-21 | La Liga     | A Real Madrid       | 4-0   | W   | 27   | 0   | 0-0       | 95.0   | 1     | 0   | CS  |
| 2015-11-28 | La Liga     | H Real Sociedad     | 4-0   | W   | 68   | 2   | 1-0       | 95.7   | 2     | 0   | CS  |
| 2015-12-05 | La Liga     | A Valencia          | 1-1   | D   | 15   | 1   | 0-0       | 94.8   | 1     | 0   |     |
| 2015-12-12 | La Liga     | H La Coruna         | 2-2   | D   | 90   | 1   | 1-0       | 92.6   | 1     | 0   |     |
| 2015-12-30 | La Liga     | H Real Betis        | 4-0   | W   | 56   | 0   | 0-0       | 91.5   | 1     | 0   | CS  |
| 2016-01-02 | La Liga     | A Espanyol          | 0-0   | D   | 90   | 0   | 1-0       | 91.5   | 1     | 1   | CS  |
| 2016-01-17 | La Liga     | H Athletic Club     | 6-0   | W   | 70   | 1   | 2-0       | 90.4   | 1     | 0   | CS  |
| 2016-01-23 | La Liga     | A Malaga            | 2-1   | W   | 90   | 0   | 1-1       | 84.4   | 0     | 0   |     |
| 2016-01-30 | La Liga     | H Atlético Madrid   | 2-1   | W   | 90   | 0   | 3-2       | 97.2   | 1     | 0   |     |
| 2016-02-07 | La Liga     | A Levante           | 2-0   | W   | 90   | 1   | 3-0       | 91.3   | 0     | 0   | CS  |
| 2016-02-14 | La Liga     | H Celta Vigo        | 6-1   | W   | 90   | 2   | 1-0       | 92.6   | 0     | 0   |     |
| 2016-02-20 | La Liga     | A Las Palmas        | 2-1   | W   | 71   | 0   | 3-2       | 85.5   | 0     | 0   |     |
| 2016-03-03 | La Liga     | A Rayo Vallecano    | 5-1   | W   | 78   | 1   | 0-1       | 88.5   | 0     | 0   |     |
| 2016-03-06 | La Liga     | A Eibar             | 4-0   | W   | 79   | 2   | 1-2       | 93.2   | 1     | 0   | CS  |
| 2016-03-20 | La Liga     | A Villarreal        | 2-2   | D   | 54   | 2   | 0-2       | 87.3   | 3     | 0   |     |
| 2016-04-02 | La Liga     | H Real Madrid       | 1-2   | L   | 90   | 2   | 1-0       | 94.9   | 2     | 0   |     |
| 2016-04-09 | La Liga     | A Real Sociedad     | 0-1   | L   | 90   | 1   | 2-0       | 75.3   | 0     | 1   |     |
| 2016-04-17 | La Liga     | H Valencia          | 1-2   | L   | 90   | 2   | 2-3       | 92.7   | 1     | 0   |     |
| 2016-04-20 | La Liga     | A La Coruna         | 8-0   | W   | 90   | 5   | 0-1       | 88.7   | 0     | 0   | CS  |
| 2016-04-23 | La Liga     | H Sporting Gijón    | 6-0   | W   | 90   | 2   | 2-0       | 98.5   | 1     | 0   | CS  |
| 2016-04-30 | La Liga     | A Real Betis        | 2-0   | W   | 90   | 1   | 0-2       | 96.7   | 1     | 0   | CS  |
| 2016-05-08 | La Liga     | H Espanyol          | 5-0   | W   | 90   | 0   | 0-1       | 93.2   | 4     | 0   | CS  |
| 2016-05-14 | La Liga     | A Granada           | 3-0   | W   | 74   | 0   | 2-0       | 94.9   | 1     | 0   | CS  |
| 2016-09-10 | La Liga     | H Alaves            | 1-2   | L   | 90   | 1   | 0-0       | 94.3   | 1     | 0   |     |
| 2016-09-17 | La Liga     | A Leganes           | 5-1   | W   | 90   | 1   | 4-0       | 85.7   | 0     | 0   |     |
| 2016-09-21 | La Liga     | H Atlético Madrid   | 1-1   | D   | 90   | 1   | 1-1       | 94.9   | 0     | 0   |     |
| 2016-10-15 | La Liga     | H La Coruna         | 4-0   | W   | 90   | 0   | 2-2       | 93.8   | 0     | 0   | CS  |
| 2016-10-22 | La Liga     | A Valencia          | 3-2   | W   | 90   | 0   | 1-0       | 93.3   | 1     | 0   |     |
| 2016-10-29 | La Liga     | H Granada           | 1-0   | W   | 90   | 1   | 0-0       | 91.0   | 0     | 0   | CS  |
| 2016-11-06 | La Liga     | A Sevilla           | 2-1   | W   | 90   | 2   | 3-0       | 95.6   | 3     | 0   |     |
| 2016-11-27 | La Liga     | A Real Sociedad     | 1-1   | D   | 90   | 2   | 3-3       | 76.1   | 1     | 0   |     |
| 2016-12-03 | La Liga     | H Real Madrid       | 1-1   | D   | 90   | 4   | 0-1       | 88.9   | 1     | 1   |     |
| 2016-12-18 | La Liga     | H Espanyol          | 4-1   | W   | 74   | 3   | 2-2       | 92.8   | 1     | 0   |     |
| 2017-01-08 | La Liga     | A Villarreal        | 1-1   | D   | 90   | 0   | 1-1       | 94.2   | 2     | 0   |     |
| 2017-01-14 | La Liga     | H Las Palmas        | 5-0   | W   | 74   | 1   | 2-0       | 95.7   | 2     | 0   | CS  |
| 2017-03-01 | La Liga     | H Sporting Gijón    | 6-1   | W   | 90   | 0   | 1-1       | 90.8   | 1     | 0   |     |
| 2017-03-12 | La Liga     | A La Coruna         | 1-2   | L   | 90   | 0   | 2-0       | 93.9   | 1     | 0   |     |
| 2017-03-19 | La Liga     | H Valencia          | 4-2   | W   | 90   | 0   | 1-2       | 91.4   | 0     | 0   |     |
| 2017-04-05 | La Liga     | H Sevilla           | 3-0   | W   | 90   | 3   | 3-3       | 87.9   | 1     | 0   | CS  |
| 2017-04-08 | La Liga     | A Malaga            | 0-2   | L   | 46   | 6   | 0-0       | 84.2   | 5     | 0   |     |
| 2017-04-26 | La Liga     | H Osasuna           | 7-1   | W   | 90   | 0   | 2-2       | 93.3   | 0     | 0   |     |
| 2017-04-29 | La Liga     | A Espanyol          | 3-0   | W   | 82   | 0   | 1-0       | 72.7   | 0     | 0   | CS  |
| 2017-08-20 | La Liga     | H Real Betis        | 2-0   | W   | 90   | 0   | 2-1       | 91.2   | 4     | 0   | CS  |
| 2017-09-19 | La Liga     | H Eibar             | 6-1   | W   | 90   | 4   | 1-1       | 91.4   | 2     | 0   |     |
| 2017-09-23 | La Liga     | A Girona            | 3-0   | W   | 90   | 3   | 1-0       | 85.6   | 0     | 0   | CS  |
| 2017-10-01 | La Liga     | H Las Palmas        | 3-0   | W   | 90   | 6   | 1-1       | 91.1   | 1     | 0   | CS  |
| 2017-10-21 | La Liga     | H Malaga            | 2-0   | W   | 90   | 1   | 3-2       | 93.5   | 1     | 0   | CS  |
| 2017-11-04 | La Liga     | H Sevilla           | 2-1   | W   | 89   | 0   | 0-1       | 100.0  | 0     | 0   |     |
| 2018-01-07 | La Liga     | H Levante           | 3-0   | W   | 90   | 3   | 1-0       | 94.3   | 1     | 0   | CS  |
| 2018-06-16 | Other       | H Iceland           | 1-1   | D   | 83   | 1   | 1-0       | 93.1   | 6     | 0   |     |
| 2018-06-21 | Other       | H Croatia           | 0-3   | L   | 70   | 2   | 0-0       | 88.5   | 5     | 0   |     |
| 2018-06-26 | Other       | A Nigeria           | 2-1   | W   | 86   | 3   | 3-1       | 86.7   | 2     | 0   |     |
| 2018-06-30 | Other       | A France            | 3-4   | L   | 67   | 0   | 3-1       | 85.0   | 4     | 0   |     |

| season | competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2006   | Europe      | 1    | 1   | 1.2     | 7.0           | 85.7       | 82.1       | 32.7       | 1.17      | 0   | 2   |
| 2010   | La Liga     | 18   | 15  | 1.4     | 3.0           | 63.4       | 92.1       | 90.5       | 2.04      | 8   | 11  |
| 2011   | La Liga     | 30   | 26  | 1.6     | 2.5           | 61.3       | 89.8       | 77.4       | 1.23      | 17  | 22  |
| 2012   | La Liga     | 19   | 17  | 1.2     | 1.2           | 52.5       | 90.5       | 63.3       | 1.52      | 3   | 25  |
| 2013   | La Liga     | 24   | 21  | 1.2     | 2.0           | 64.6       | 88.9       | 63.5       | 1.49      | 9   | 23  |
| 2014   | La Liga     | 28   | 24  | 1.0     | 2.2           | 68.0       | 91.1       | 79.7       | 1.23      | 16  | 15  |
| 2015   | La Liga     | 31   | 27  | 1.4     | 1.6           | 63.2       | 91.5       | 77.3       | 1.15      | 14  | 25  |
| 2016   | La Liga     | 19   | 18  | 1.4     | 1.6           | 61.7       | 91.4       | 82.0       | 1.11      | 5   | 19  |
| 2017   | La Liga     | 7    | 7   | 2.4     | 1.3           | 60.0       | 91.1       | 62.7       | 1.29      | 5   | 2   |
| 2018   | Other       | 4    | 3   | 1.8     | 2.1           | 77.8       | 89.4       | 102.4      | 5.00      | 0   | 9   |

| competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Europe      | 3    | 3   | 1.8     | 2.8           | 72.7       | 85.3       | 0   | 4   |
| La Liga     | 174  | 153 | 1.3     | 2.0           | 62.7       | 90.8       | 77  | 140 |
| Other       | 4    | 3   | 1.8     | 2.1           | 77.8       | 89.4       | 0   | 9   |

| club      | apps | 90s | INT /90 | duels won /90 | pass acc % | CS  |
| --------- | ---- | --- | ------- | ------------- | ---------- | --- |
| Barcelona | 176  | 155 | 1.4     | 2.0           | 90.8       | 77  |

| player             | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | CS  | GA  |
| ------------------ | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | --- | --- |
| Andrea Barzagli    | 33   | 30  | 1.0     | 0.8           | 56.1       | 87.9       | 67.2       | 0.37      | 0.0         | 18  | 22  |
| Ashley Cole        | 33   | 32  | 1.1     | 1.2           | 50.7       | 85.4       | 60.0       | 1.04      | 1.0         | 12  | 24  |
| Branislav Ivanović | 35   | 33  | 1.4     | 1.4           | 62.3       | 80.9       | 50.1       | 1.23      | 0.0         | 9   | 48  |
| Carles Puyol       | 177  | 155 | 1.1     | 1.5           | 63.5       | 89.6       | 58.8       | 1.03      | 3.0         | 79  | 145 |
| Daniel Alves       | 222  | 202 | 1.0     | 2.3           | 65.6       | 82.9       | 88.4       | 2.27      | 8.0         | 101 | 181 |
| Fabio Cannavaro    | 3    | 3   | 1.7     | 2.7           | 88.9       | 78.0       | 19.7       | 1.67      | 0.0         | 1   | 8   |
| Gary Neville       | 3    | 3   | 0.0     | 0.4           | 50.0       | 75.2       | 78.1       | 2.23      | 0.0         | 1   | 3   |
| Gerard Piqué       | 333  | 310 | 1.1     | 1.0           | 60.3       | 90.5       | 69.2       | 0.92      | 22.0        | 140 | 284 |
| Giorgio Chiellini  | 31   | 26  | 1.5     | 0.8           | 48.9       | 86.9       | 68.9       | 1.46      | 1.0         | 15  | 25  |
| Javier Mascherano  | 181  | 159 | 1.4     | 2.0           | 63.2       | 90.7       | 75.8       | 1.43      | 6.1         | 77  | 153 |
| Javier Zanetti     | 1    | 1   | 0.0     | 0.0           | 0.0        | 87.5       | 21.2       | 1.32      | 0.0         | 1   | 0   |
| Jordi Alba         | 247  | 233 | 1.5     | 0.9           | 61.7       | 86.6       | 84.8       | 0.98      | 25.2        | 107 | 220 |
| Kolo Touré         | 48   | 44  | 1.2     | 1.2           | 55.4       | 80.5       | 45.1       | 1.04      | 0.0         | 18  | 39  |
| Leonardo Bonucci   | 46   | 41  | 1.4     | 0.7           | 55.1       | 86.6       | 70.1       | 1.01      | 3.0         | 23  | 35  |
| Marcelo            | 54   | 51  | 1.9     | 1.4           | 63.1       | 80.8       | 66.2       | 0.84      | 3.0         | 14  | 71  |
| Mats Hummels       | 11   | 10  | 1.9     | 2.0           | 61.8       | 86.4       | 67.0       | 0.78      | 0.0         | 2   | 14  |
| Pepe               | 50   | 47  | 1.7     | 1.2           | 70.7       | 86.0       | 57.7       | 1.17      | 3.0         | 12  | 63  |
| Philipp Lahm       | 5    | 5   | 1.2     | 2.0           | 62.5       | 87.4       | 78.0       | 0.60      | 0.0         | 2   | 4   |
| Thiago Silva       | 39   | 37  | 1.7     | 1.0           | 56.5       | 94.0       | 84.5       | 0.77      | 0.0         | 21  | 22  |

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
Carles Puyol i Saforcada -> player_id 12420
Gerard Piqué Bernabéu -> player_id 11801
Javier Aldemar Zanetti -> player_id 16421
Mats Hummels -> player_id 16479
Jordi Alba Ramos -> player_id 11805
Daniel Alves da Silva -> player_id 12421
Javier Alejandro Mascherano -> player_id 11928
Kolo Habib Touré -> player_id 17209
Branislav Ivanović -> player_id 17116
Thiago Emiliano da Silva -> player_id 19357
Marcelo Vieira da Silva Júnior -> player_id 11859
Philipp Lahm -> player_id 16423
Ashley Cole -> player_id 16459
Gary Neville -> player_id 16639
Andrea Barzagli -> player_id 14667
Fabio Cannavaro -> player_id 13610
Giorgio Chiellini -> player_id 14665
Leonardo Bonucci -> player_id 14661
Kléper Laveran Lima Ferreira -> player_id 12364
player-match rows for the three players: 1739
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 1552 | bench-listed rows skipped: 187 | unresolved matches: 0
  Carles Puyol i Saforcada: 0 appearances
  Gerard Piqué Bernabéu: 0 appearances
  Javier Aldemar Zanetti: 0 appearances
  Mats Hummels: 11 appearances
  Jordi Alba Ramos: 0 appearances
  Daniel Alves da Silva: 0 appearances
  Javier Alejandro Mascherano: 0 appearances
  Kolo Habib Touré: 0 appearances
  Branislav Ivanović: 35 appearances
  Thiago Emiliano da Silva: 0 appearances
  Marcelo Vieira da Silva Júnior: 0 appearances
  Philipp Lahm: 5 appearances
  Ashley Cole: 33 appearances
  Gary Neville: 3 appearances
  Andrea Barzagli: 33 appearances
  Fabio Cannavaro: 3 appearances
  Giorgio Chiellini: 31 appearances
  Leonardo Bonucci: 46 appearances
  Kléper Laveran Lima Ferreira: 0 appearances
defender-position players in master table: 2892
league-season defender pools: 80
```

| player             | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| ------------------ | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Andrea Barzagli    | 33   | 30  | 1     | 0       | 0.03    | 1.0               | 0.8           | 56.1       | 87.9       | 67.2       | 0.37      | 0.0         | 18           | 22  |
| Ashley Cole        | 33   | 32  | 1     | 3       | 0.13    | 1.1               | 1.2           | 50.7       | 85.4       | 60.0       | 1.04      | 1.0         | 12           | 24  |
| Branislav Ivanović | 35   | 33  | 2     | 2       | 0.12    | 1.4               | 1.4           | 62.3       | 80.9       | 50.1       | 1.23      | 0.0         | 9            | 48  |
| Carles Puyol       | 177  | 155 | 10    | 3       | 0.08    | 1.1               | 1.5           | 63.5       | 89.6       | 58.8       | 1.03      | 3.0         | 79           | 145 |
| Daniel Alves       | 222  | 202 | 15    | 59      | 0.37    | 1.0               | 2.3           | 65.6       | 82.9       | 88.4       | 2.27      | 8.0         | 101          | 181 |
| Fabio Cannavaro    | 3    | 3   | 0     | 0       | 0.00    | 1.7               | 2.7           | 88.9       | 78.0       | 19.7       | 1.67      | 0.0         | 1            | 8   |
| Gary Neville       | 3    | 3   | 0     | 0       | 0.00    | 0.0               | 0.4           | 50.0       | 75.2       | 78.1       | 2.23      | 0.0         | 1            | 3   |
| Gerard Piqué       | 333  | 310 | 25    | 4       | 0.09    | 1.1               | 1.0           | 60.3       | 90.5       | 69.2       | 0.92      | 22.0        | 140          | 284 |
| Giorgio Chiellini  | 31   | 26  | 1     | 0       | 0.04    | 1.5               | 0.8           | 48.9       | 86.9       | 68.9       | 1.46      | 1.0         | 15           | 25  |
| Javier Mascherano  | 181  | 159 | 1     | 2       | 0.02    | 1.4               | 2.0           | 63.2       | 90.7       | 75.8       | 1.43      | 6.1         | 77           | 153 |
| Javier Zanetti     | 1    | 1   | 0     | 0       | 0.00    | 0.0               | 0.0           | 0.0        | 87.5       | 21.2       | 1.32      | 0.0         | 1            | 0   |
| Jordi Alba         | 247  | 233 | 13    | 43      | 0.24    | 1.5               | 0.9           | 61.7       | 86.6       | 84.8       | 0.98      | 25.2        | 107          | 220 |
| Kolo Touré         | 48   | 44  | 2     | 1       | 0.07    | 1.2               | 1.2           | 55.4       | 80.5       | 45.1       | 1.04      | 0.0         | 18           | 39  |
| Leonardo Bonucci   | 46   | 41  | 6     | 1       | 0.17    | 1.4               | 0.7           | 55.1       | 86.6       | 70.1       | 1.01      | 3.0         | 23           | 35  |
| Marcelo            | 54   | 51  | 3     | 7       | 0.20    | 1.9               | 1.4           | 63.1       | 80.8       | 66.2       | 0.84      | 3.0         | 14           | 71  |
| Mats Hummels       | 11   | 10  | 0     | 0       | 0.00    | 1.9               | 2.0           | 61.8       | 86.4       | 67.0       | 0.78      | 0.0         | 2            | 14  |
| Pepe               | 50   | 47  | 4     | 1       | 0.11    | 1.7               | 1.2           | 70.7       | 86.0       | 57.7       | 1.17      | 3.0         | 12           | 63  |
| Philipp Lahm       | 5    | 5   | 1     | 0       | 0.20    | 1.2               | 2.0           | 62.5       | 87.4       | 78.0       | 0.60      | 0.0         | 2            | 4   |
| Thiago Silva       | 39   | 37  | 2     | 1       | 0.08    | 1.7               | 1.0           | 56.5       | 94.0       | 84.5       | 0.77      | 0.0         | 21           | 22  |

| date       | competition | opponent            | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | ------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2007-05-23 | Europe      | A Milan             | 1-2   | L   | 77   | 1   | 6-1       | 82.1   | 1     | 0   |     |
| 2010-09-11 | La Liga     | H Hercules          | 0-2   | L   | 45   | 0   | 1-0       | 93.9   | 3     | 0   |     |
| 2010-09-19 | La Liga     | A Atlético Madrid   | 2-1   | W   | 91   | 0   | 0-0       | 0.0    | 1     | 0   |     |
| 2010-10-03 | La Liga     | H Mallorca          | 1-1   | D   | 89   | 0   | 1-3       | 95.0   | 1     | 0   |     |
| 2010-11-07 | La Liga     | A Getafe            | 3-1   | W   | 90   | 1   | 4-2       | 88.9   | 1     | 0   |     |
| 2010-11-20 | La Liga     | A Almeria           | 8-0   | W   | 90   | 0   | 3-2       | 98.1   | 1     | 0   | CS  |
| 2010-12-12 | La Liga     | H Real Sociedad     | 5-0   | W   | 51   | 1   | 2-0       | 94.1   | 3     | 0   | CS  |
| 2011-01-08 | La Liga     | A La Coruna         | 4-0   | W   | 90   | 2   | 3-4       | 95.5   | 3     | 0   | CS  |
| 2011-02-12 | La Liga     | A Sporting Gijón    | 1-1   | D   | 90   | 0   | 4-1       | 90.2   | 3     | 0   |     |
| 2011-02-20 | La Liga     | H Athletic Club     | 2-1   | W   | 64   | 2   | 6-0       | 89.2   | 2     | 0   |     |
| 2011-03-02 | La Liga     | A Valencia          | 1-0   | W   | 62   | 1   | 7-3       | 82.5   | 0     | 0   | CS  |
| 2011-03-05 | La Liga     | H Real Zaragoza     | 1-0   | W   | 90   | 6   | 5-1       | 91.2   | 0     | 0   | CS  |
| 2011-03-19 | La Liga     | H Getafe            | 2-1   | W   | 90   | 3   | 0-1       | 92.0   | 6     | 0   |     |
| 2011-04-02 | La Liga     | A Villarreal        | 1-0   | W   | 15   | 2   | 1-4       | 96.6   | 1     | 0   | CS  |
| 2011-04-09 | La Liga     | H Almeria           | 3-1   | W   | 53   | 0   | 0-1       | 93.8   | 2     | 0   |     |
| 2011-04-23 | La Liga     | H Osasuna           | 2-0   | W   | 90   | 0   | 5-3       | 90.9   | 0     | 0   | CS  |
| 2011-05-08 | La Liga     | H Espanyol          | 2-0   | W   | 90   | 1   | 2-0       | 89.6   | 2     | 0   | CS  |
| 2011-05-11 | La Liga     | A Levante           | 1-1   | D   | 90   | 0   | 0-0       | 91.4   | 2     | 0   |     |
| 2011-05-28 | Europe      | H Manchester United | 3-1   | W   | 89   | 3   | 1-1       | 85.5   | 0     | 0   |     |
| 2011-08-29 | La Liga     | H Villarreal        | 5-0   | W   | 90   | 1   | 1-1       | 92.9   | 3     | 0   | CS  |
| 2011-09-17 | La Liga     | H Osasuna           | 8-0   | W   | 55   | 2   | 2-1       | 95.8   | 0     | 0   | CS  |
| 2011-09-21 | La Liga     | A Valencia          | 2-2   | D   | 62   | 5   | 3-1       | 86.6   | 1     | 0   |     |
| 2011-09-24 | La Liga     | H Atlético Madrid   | 5-0   | W   | 53   | 2   | 1-0       | 96.4   | 3     | 0   | CS  |
| 2011-10-02 | La Liga     | A Sporting Gijón    | 1-0   | W   | 90   | 0   | 5-2       | 90.9   | 0     | 0   | CS  |
| 2011-10-22 | La Liga     | H Sevilla           | 0-0   | D   | 90   | 1   | 2-2       | 96.0   | 2     | 1   | CS  |
| 2011-10-25 | La Liga     | A Granada           | 1-0   | W   | 90   | 1   | 1-1       | 95.9   | 0     | 0   | CS  |
| 2011-10-29 | La Liga     | H Mallorca          | 5-0   | W   | 60   | 2   | 2-2       | 90.8   | 3     | 0   | CS  |
| 2011-11-06 | La Liga     | A Athletic Club     | 2-2   | D   | 81   | 1   | 4-1       | 83.8   | 2     | 0   |     |
| 2011-11-29 | La Liga     | H Rayo Vallecano    | 4-0   | W   | 90   | 1   | 3-6       | 81.0   | 0     | 0   | CS  |
| 2011-12-03 | La Liga     | H Levante           | 5-0   | W   | 36   | 0   | 3-2       | 90.0   | 0     | 0   | CS  |
| 2012-01-15 | La Liga     | H Real Betis        | 4-2   | W   | 90   | 0   | 2-3       | 92.3   | 0     | 0   |     |
| 2012-01-22 | La Liga     | A Malaga            | 4-1   | W   | 90   | 1   | 0-1       | 94.2   | 1     | 0   |     |
| 2012-01-28 | La Liga     | A Villarreal        | 0-0   | D   | 59   | 1   | 1-0       | 90.7   | 2     | 0   | CS  |
| 2012-02-04 | La Liga     | H Real Sociedad     | 2-1   | W   | 83   | 6   | 4-1       | 91.9   | 0     | 0   |     |
| 2012-02-11 | La Liga     | A Osasuna           | 2-3   | L   | 70   | 4   | 1-1       | 82.9   | 0     | 1   |     |
| 2012-02-26 | La Liga     | A Atlético Madrid   | 2-1   | W   | 90   | 0   | 5-1       | 91.7   | 1     | 0   |     |
| 2012-03-11 | La Liga     | A Racing Santander  | 2-0   | W   | 77   | 2   | 2-1       | 90.9   | 0     | 0   | CS  |
| 2012-03-17 | La Liga     | A Sevilla           | 2-0   | W   | 90   | 2   | 2-3       | 85.5   | 1     | 0   | CS  |
| 2012-03-20 | La Liga     | H Granada           | 5-3   | W   | 45   | 0   | 0-0       | 94.4   | 2     | 1   |     |
| 2012-03-24 | La Liga     | A Mallorca          | 2-0   | W   | 59   | 1   | 3-0       | 79.7   | 0     | 0   | CS  |
| 2012-03-31 | La Liga     | H Athletic Club     | 2-0   | W   | 90   | 1   | 3-0       | 82.1   | 1     | 0   | CS  |
| 2012-04-07 | La Liga     | A Real Zaragoza     | 4-1   | W   | 90   | 1   | 1-1       | 90.5   | 0     | 0   |     |
| 2012-04-10 | La Liga     | H Getafe            | 4-0   | W   | 83   | 0   | 2-0       | 91.4   | 0     | 0   | CS  |
| 2012-04-14 | La Liga     | A Levante           | 2-1   | W   | 75   | 1   | 3-1       | 88.4   | 2     | 0   |     |
| 2012-04-21 | La Liga     | H Real Madrid       | 1-2   | L   | 90   | 1   | 1-1       | 87.1   | 1     | 0   |     |
| 2012-04-29 | La Liga     | A Rayo Vallecano    | 7-0   | W   | 90   | 0   | 2-0       | 86.9   | 0     | 0   | CS  |
| 2012-05-02 | La Liga     | H Malaga            | 4-1   | W   | 90   | 3   | 3-1       | 86.8   | 1     | 0   |     |
| 2012-05-05 | La Liga     | H Espanyol          | 4-0   | W   | 90   | 1   | 1-3       | 88.2   | 5     | 0   | CS  |
| 2012-05-12 | La Liga     | A Real Betis        | 2-2   | D   | 90   | 0   | 2-4       | 97.9   | 1     | 0   |     |
| 2012-08-19 | La Liga     | H Real Sociedad     | 5-1   | W   | 90   | 2   | 0-0       | 91.2   | 1     | 0   |     |
| 2012-09-02 | La Liga     | H Valencia          | 1-0   | W   | 90   | 1   | 1-1       | 88.6   | 2     | 0   | CS  |
| 2012-09-22 | La Liga     | H Granada           | 2-0   | W   | 90   | 0   | 1-4       | 92.8   | 1     | 0   | CS  |
| 2012-09-29 | La Liga     | A Sevilla           | 3-2   | W   | 78   | 1   | 1-1       | 84.6   | 1     | 0   |     |
| 2012-10-07 | La Liga     | H Real Madrid       | 2-2   | D   | 90   | 0   | 0-3       | 89.3   | 2     | 0   |     |
| 2012-10-20 | La Liga     | A La Coruna         | 5-4   | W   | 53   | 0   | 0-0       | 97.6   | 4     | 0   |     |
| 2012-11-03 | La Liga     | H Celta Vigo        | 3-1   | W   | 90   | 2   | 1-0       | 96.2   | 4     | 0   |     |
| 2012-11-11 | La Liga     | A Mallorca          | 4-2   | W   | 83   | 0   | 0-0       | 93.2   | 2     | 0   |     |
| 2012-12-01 | La Liga     | H Athletic Club     | 5-1   | W   | 90   | 2   | 0-1       | 85.9   | 0     | 0   |     |
| 2012-12-22 | La Liga     | A Real Valladolid   | 3-1   | W   | 90   | 2   | 1-2       | 89.2   | 0     | 0   |     |
| 2013-01-13 | La Liga     | A Malaga            | 3-1   | W   | 90   | 2   | 1-1       | 93.1   | 2     | 0   |     |
| 2013-01-19 | La Liga     | A Real Sociedad     | 2-3   | L   | 64   | 1   | 2-1       | 90.3   | 0     | 0   |     |
| 2013-01-27 | La Liga     | H Osasuna           | 5-1   | W   | 90   | 0   | 4-0       | 94.4   | 0     | 0   |     |
| 2013-02-03 | La Liga     | A Valencia          | 1-1   | D   | 54   | 0   | 1-0       | 83.3   | 2     | 0   |     |
| 2013-02-16 | La Liga     | A Granada           | 2-1   | W   | 37   | 0   | 2-0       | 88.9   | 0     | 0   |     |
| 2013-02-23 | La Liga     | H Sevilla           | 2-1   | W   | 90   | 1   | 0-1       | 88.4   | 3     | 0   |     |
| 2013-03-02 | La Liga     | A Real Madrid       | 1-2   | L   | 90   | 0   | 2-2       | 90.5   | 1     | 0   |     |
| 2013-03-09 | La Liga     | H La Coruna         | 2-0   | W   | 90   | 2   | 3-2       | 92.6   | 0     | 0   | CS  |
| 2013-03-17 | La Liga     | H Rayo Vallecano    | 3-1   | W   | 90   | 4   | 1-0       | 85.2   | 1     | 0   |     |
| 2013-08-18 | La Liga     | H Levante           | 7-0   | W   | 90   | 1   | 2-2       | 93.7   | 1     | 0   | CS  |
| 2013-09-01 | La Liga     | A Valencia          | 3-2   | W   | 90   | 0   | 0-1       | 80.9   | 0     | 0   |     |
| 2013-09-14 | La Liga     | H Sevilla           | 3-2   | W   | 90   | 2   | 6-3       | 88.7   | 1     | 0   |     |
| 2013-09-21 | La Liga     | A Rayo Vallecano    | 4-0   | W   | 90   | 0   | 3-0       | 72.2   | 1     | 0   | CS  |
| 2013-09-24 | La Liga     | H Real Sociedad     | 4-1   | W   | 34   | 1   | 0-0       | 86.2   | 0     | 0   |     |
| 2013-10-26 | La Liga     | H Real Madrid       | 2-1   | W   | 1    | 1   | 2-1       | 75.8   | 1     | 0   |     |
| 2013-11-01 | La Liga     | H Espanyol          | 1-0   | W   | 88   | 3   | 2-1       | 90.0   | 2     | 0   | CS  |
| 2014-01-11 | La Liga     | A Atlético Madrid   | 0-0   | D   | 90   | 0   | 3-3       | 89.6   | 1     | 0   | CS  |
| 2014-01-19 | La Liga     | A Levante           | 1-1   | D   | 90   | 1   | 1-0       | 88.0   | 1     | 0   |     |
| 2014-01-26 | La Liga     | H Malaga            | 3-0   | W   | 90   | 3   | 4-1       | 94.7   | 1     | 0   | CS  |
| 2014-02-01 | La Liga     | H Valencia          | 2-3   | L   | 90   | 0   | 1-1       | 92.2   | 2     | 0   |     |
| 2014-03-02 | La Liga     | H Almeria           | 4-1   | W   | 90   | 1   | 1-0       | 94.2   | 3     | 0   |     |
| 2014-03-08 | La Liga     | A Real Valladolid   | 0-1   | L   | 90   | 1   | 2-1       | 88.5   | 0     | 0   |     |
| 2014-03-16 | La Liga     | H Osasuna           | 7-0   | W   | 81   | 0   | 2-0       | 88.9   | 2     | 0   | CS  |
| 2014-03-23 | La Liga     | A Real Madrid       | 4-3   | W   | 90   | 0   | 1-0       | 83.8   | 4     | 0   |     |
| 2014-03-26 | La Liga     | H Celta Vigo        | 3-0   | W   | 53   | 0   | 1-2       | 95.2   | 1     | 0   | CS  |
| 2014-03-29 | La Liga     | A Espanyol          | 1-0   | W   | 23   | 0   | 2-1       | 87.2   | 0     | 0   | CS  |
| 2014-04-05 | La Liga     | H Real Betis        | 3-1   | W   | 90   | 2   | 0-1       | 89.6   | 2     | 0   |     |
| 2014-04-12 | La Liga     | A Granada           | 0-1   | L   | 90   | 0   | 1-1       | 91.7   | 1     | 0   |     |
| 2014-04-20 | La Liga     | H Athletic Club     | 2-1   | W   | 90   | 4   | 1-0       | 72.9   | 0     | 0   |     |
| 2014-04-27 | La Liga     | A Villarreal        | 3-2   | W   | 90   | 0   | 0-1       | 92.9   | 3     | 0   |     |
| 2014-05-03 | La Liga     | H Getafe            | 2-2   | D   | 65   | 1   | 1-1       | 96.9   | 1     | 0   |     |
| 2014-05-11 | La Liga     | A Elche             | 0-0   | D   | 90   | 1   | 1-1       | 94.4   | 2     | 0   | CS  |
| 2014-05-17 | La Liga     | H Atlético Madrid   | 1-1   | D   | 90   | 2   | 5-1       | 84.4   | 1     | 0   |     |
| 2014-08-24 | La Liga     | H Elche             | 3-0   | W   | 47   | 0   | 2-0       | 97.6   | 1     | 0   | CS  |
| 2014-09-13 | La Liga     | H Athletic Club     | 2-0   | W   | 45   | 1   | 2-1       | 87.2   | 0     | 0   | CS  |
| 2014-09-21 | La Liga     | A Levante           | 5-0   | W   | 90   | 0   | 1-0       | 100.0  | 1     | 0   | CS  |
| 2014-09-27 | La Liga     | H Granada           | 6-0   | W   | 66   | 2   | 4-2       | 90.7   | 2     | 0   | CS  |
| 2014-10-18 | La Liga     | H Eibar             | 3-0   | W   | 90   | 2   | 2-1       | 95.9   | 2     | 0   | CS  |
| 2014-10-25 | La Liga     | A Real Madrid       | 1-3   | L   | 90   | 2   | 5-0       | 96.1   | 1     | 0   |     |
| 2014-11-01 | La Liga     | H Celta Vigo        | 0-1   | L   | 90   | 0   | 3-0       | 77.4   | 2     | 0   |     |
| 2014-11-08 | La Liga     | A Almeria           | 2-1   | W   | 90   | 2   | 3-1       | 93.1   | 0     | 0   |     |
| 2014-11-30 | La Liga     | A Valencia          | 1-0   | W   | 68   | 0   | 3-0       | 91.3   | 1     | 0   | CS  |
| 2014-12-07 | La Liga     | H Espanyol          | 5-1   | W   | 82   | 1   | 2-2       | 94.9   | 2     | 0   |     |
| 2014-12-20 | La Liga     | H Cordoba           | 5-0   | W   | 90   | 0   | 3-3       | 95.1   | 1     | 0   | CS  |
| 2015-01-04 | La Liga     | A Real Sociedad     | 0-1   | L   | 69   | 1   | 2-2       | 95.3   | 1     | 0   |     |
| 2015-01-11 | La Liga     | H Atlético Madrid   | 3-1   | W   | 90   | 0   | 1-1       | 92.8   | 3     | 0   |     |
| 2015-01-18 | La Liga     | A La Coruna         | 4-0   | W   | 65   | 3   | 0-1       | 83.1   | 0     | 0   | CS  |
| 2015-01-24 | La Liga     | A Elche             | 6-0   | W   | 69   | 2   | 3-1       | 91.6   | 2     | 0   | CS  |
| 2015-02-01 | La Liga     | H Villarreal        | 3-2   | W   | 70   | 1   | 1-2       | 92.7   | 0     | 0   |     |
| 2015-02-15 | La Liga     | H Levante           | 5-0   | W   | 90   | 3   | 0-0       | 95.0   | 0     | 0   | CS  |
| 2015-02-21 | La Liga     | H Malaga            | 0-1   | L   | 78   | 0   | 1-0       | 92.3   | 0     | 0   |     |
| 2015-02-28 | La Liga     | A Granada           | 3-1   | W   | 74   | 1   | 2-2       | 82.0   | 2     | 0   |     |
| 2015-03-08 | La Liga     | H Rayo Vallecano    | 6-1   | W   | 59   | 0   | 0-0       | 78.3   | 1     | 0   |     |
| 2015-03-22 | La Liga     | H Real Madrid       | 2-1   | W   | 90   | 0   | 0-0       | 95.5   | 2     | 0   |     |
| 2015-04-08 | La Liga     | H Almeria           | 4-0   | W   | 90   | 0   | 1-0       | 98.5   | 1     | 0   | CS  |
| 2015-04-18 | La Liga     | H Valencia          | 2-0   | W   | 45   | 0   | 3-2       | 84.6   | 1     | 0   | CS  |
| 2015-04-25 | La Liga     | A Espanyol          | 2-0   | W   | 90   | 0   | 3-0       | 84.6   | 2     | 0   | CS  |
| 2015-05-02 | La Liga     | A Cordoba           | 8-0   | W   | 61   | 0   | 0-1       | 93.7   | 0     | 0   | CS  |
| 2015-05-09 | La Liga     | H Real Sociedad     | 2-0   | W   | 61   | 1   | 2-0       | 88.3   | 1     | 0   | CS  |
| 2015-05-17 | La Liga     | A Atlético Madrid   | 1-0   | W   | 90   | 0   | 1-1       | 88.3   | 0     | 0   | CS  |
| 2015-06-06 | Europe      | A Juventus          | 3-1   | W   | 91   | 1   | 1-1       | 87.0   | 0     | 0   |     |
| 2015-08-23 | La Liga     | A Athletic Club     | 1-0   | W   | 67   | 0   | 2-0       | 86.0   | 1     | 0   | CS  |
| 2015-08-29 | La Liga     | H Malaga            | 1-0   | W   | 90   | 1   | 2-1       | 89.7   | 0     | 0   | CS  |
| 2015-09-12 | La Liga     | A Atlético Madrid   | 2-1   | W   | 90   | 1   | 1-0       | 94.6   | 0     | 0   |     |
| 2015-09-20 | La Liga     | H Levante           | 4-1   | W   | 90   | 0   | 1-1       | 98.6   | 2     | 0   |     |
| 2015-09-23 | La Liga     | A Celta Vigo        | 1-4   | L   | 90   | 1   | 3-0       | 81.8   | 1     | 0   |     |
| 2015-09-26 | La Liga     | H Las Palmas        | 2-1   | W   | 90   | 4   | 2-3       | 96.4   | 3     | 0   |     |
| 2015-10-03 | La Liga     | A Sevilla           | 1-2   | L   | 62   | 4   | 2-1       | 93.5   | 0     | 0   |     |
| 2015-10-25 | La Liga     | H Eibar             | 3-1   | W   | 90   | 1   | 4-2       | 87.7   | 1     | 0   |     |
| 2015-11-21 | La Liga     | A Real Madrid       | 4-0   | W   | 27   | 0   | 0-0       | 95.0   | 1     | 0   | CS  |
| 2015-11-28 | La Liga     | H Real Sociedad     | 4-0   | W   | 68   | 2   | 1-0       | 95.7   | 2     | 0   | CS  |
| 2015-12-05 | La Liga     | A Valencia          | 1-1   | D   | 15   | 1   | 0-0       | 94.8   | 1     | 0   |     |
| 2015-12-12 | La Liga     | H La Coruna         | 2-2   | D   | 90   | 1   | 1-0       | 92.6   | 1     | 0   |     |
| 2015-12-30 | La Liga     | H Real Betis        | 4-0   | W   | 56   | 0   | 0-0       | 91.5   | 1     | 0   | CS  |
| 2016-01-02 | La Liga     | A Espanyol          | 0-0   | D   | 90   | 0   | 1-0       | 91.5   | 1     | 1   | CS  |
| 2016-01-17 | La Liga     | H Athletic Club     | 6-0   | W   | 70   | 1   | 2-0       | 90.4   | 1     | 0   | CS  |
| 2016-01-23 | La Liga     | A Malaga            | 2-1   | W   | 90   | 0   | 1-1       | 84.4   | 0     | 0   |     |
| 2016-01-30 | La Liga     | H Atlético Madrid   | 2-1   | W   | 90   | 0   | 3-2       | 97.2   | 1     | 0   |     |
| 2016-02-07 | La Liga     | A Levante           | 2-0   | W   | 90   | 1   | 3-0       | 91.3   | 0     | 0   | CS  |
| 2016-02-14 | La Liga     | H Celta Vigo        | 6-1   | W   | 90   | 2   | 1-0       | 92.6   | 0     | 0   |     |
| 2016-02-20 | La Liga     | A Las Palmas        | 2-1   | W   | 71   | 0   | 3-2       | 85.5   | 0     | 0   |     |
| 2016-03-03 | La Liga     | A Rayo Vallecano    | 5-1   | W   | 78   | 1   | 0-1       | 88.5   | 0     | 0   |     |
| 2016-03-06 | La Liga     | A Eibar             | 4-0   | W   | 79   | 2   | 1-2       | 93.2   | 1     | 0   | CS  |
| 2016-03-20 | La Liga     | A Villarreal        | 2-2   | D   | 54   | 2   | 0-2       | 87.3   | 3     | 0   |     |
| 2016-04-02 | La Liga     | H Real Madrid       | 1-2   | L   | 90   | 2   | 1-0       | 94.9   | 2     | 0   |     |
| 2016-04-09 | La Liga     | A Real Sociedad     | 0-1   | L   | 90   | 1   | 2-0       | 75.3   | 0     | 1   |     |
| 2016-04-17 | La Liga     | H Valencia          | 1-2   | L   | 90   | 2   | 2-3       | 92.7   | 1     | 0   |     |
| 2016-04-20 | La Liga     | A La Coruna         | 8-0   | W   | 90   | 5   | 0-1       | 88.7   | 0     | 0   | CS  |
| 2016-04-23 | La Liga     | H Sporting Gijón    | 6-0   | W   | 90   | 2   | 2-0       | 98.5   | 1     | 0   | CS  |
| 2016-04-30 | La Liga     | A Real Betis        | 2-0   | W   | 90   | 1   | 0-2       | 96.7   | 1     | 0   | CS  |
| 2016-05-08 | La Liga     | H Espanyol          | 5-0   | W   | 90   | 0   | 0-1       | 93.2   | 4     | 0   | CS  |
| 2016-05-14 | La Liga     | A Granada           | 3-0   | W   | 74   | 0   | 2-0       | 94.9   | 1     | 0   | CS  |
| 2016-09-10 | La Liga     | H Alaves            | 1-2   | L   | 90   | 1   | 0-0       | 94.3   | 1     | 0   |     |
| 2016-09-17 | La Liga     | A Leganes           | 5-1   | W   | 90   | 1   | 4-0       | 85.7   | 0     | 0   |     |
| 2016-09-21 | La Liga     | H Atlético Madrid   | 1-1   | D   | 90   | 1   | 1-1       | 94.9   | 0     | 0   |     |
| 2016-10-15 | La Liga     | H La Coruna         | 4-0   | W   | 90   | 0   | 2-2       | 93.8   | 0     | 0   | CS  |
| 2016-10-22 | La Liga     | A Valencia          | 3-2   | W   | 90   | 0   | 1-0       | 93.3   | 1     | 0   |     |
| 2016-10-29 | La Liga     | H Granada           | 1-0   | W   | 90   | 1   | 0-0       | 91.0   | 0     | 0   | CS  |
| 2016-11-06 | La Liga     | A Sevilla           | 2-1   | W   | 90   | 2   | 3-0       | 95.6   | 3     | 0   |     |
| 2016-11-27 | La Liga     | A Real Sociedad     | 1-1   | D   | 90   | 2   | 3-3       | 76.1   | 1     | 0   |     |
| 2016-12-03 | La Liga     | H Real Madrid       | 1-1   | D   | 90   | 4   | 0-1       | 88.9   | 1     | 1   |     |
| 2016-12-18 | La Liga     | H Espanyol          | 4-1   | W   | 74   | 3   | 2-2       | 92.8   | 1     | 0   |     |
| 2017-01-08 | La Liga     | A Villarreal        | 1-1   | D   | 90   | 0   | 1-1       | 94.2   | 2     | 0   |     |
| 2017-01-14 | La Liga     | H Las Palmas        | 5-0   | W   | 74   | 1   | 2-0       | 95.7   | 2     | 0   | CS  |
| 2017-03-01 | La Liga     | H Sporting Gijón    | 6-1   | W   | 90   | 0   | 1-1       | 90.8   | 1     | 0   |     |
| 2017-03-12 | La Liga     | A La Coruna         | 1-2   | L   | 90   | 0   | 2-0       | 93.9   | 1     | 0   |     |
| 2017-03-19 | La Liga     | H Valencia          | 4-2   | W   | 90   | 0   | 1-2       | 91.4   | 0     | 0   |     |
| 2017-04-05 | La Liga     | H Sevilla           | 3-0   | W   | 90   | 3   | 3-3       | 87.9   | 1     | 0   | CS  |
| 2017-04-08 | La Liga     | A Malaga            | 0-2   | L   | 46   | 6   | 0-0       | 84.2   | 5     | 0   |     |
| 2017-04-26 | La Liga     | H Osasuna           | 7-1   | W   | 90   | 0   | 2-2       | 93.3   | 0     | 0   |     |
| 2017-04-29 | La Liga     | A Espanyol          | 3-0   | W   | 82   | 0   | 1-0       | 72.7   | 0     | 0   | CS  |
| 2017-08-20 | La Liga     | H Real Betis        | 2-0   | W   | 90   | 0   | 2-1       | 91.2   | 4     | 0   | CS  |
| 2017-09-19 | La Liga     | H Eibar             | 6-1   | W   | 90   | 4   | 1-1       | 91.4   | 2     | 0   |     |
| 2017-09-23 | La Liga     | A Girona            | 3-0   | W   | 90   | 3   | 1-0       | 85.6   | 0     | 0   | CS  |
| 2017-10-01 | La Liga     | H Las Palmas        | 3-0   | W   | 90   | 6   | 1-1       | 91.1   | 1     | 0   | CS  |
| 2017-10-21 | La Liga     | H Malaga            | 2-0   | W   | 90   | 1   | 3-2       | 93.5   | 1     | 0   | CS  |
| 2017-11-04 | La Liga     | H Sevilla           | 2-1   | W   | 89   | 0   | 0-1       | 100.0  | 0     | 0   |     |
| 2018-01-07 | La Liga     | H Levante           | 3-0   | W   | 90   | 3   | 1-0       | 94.3   | 1     | 0   | CS  |
| 2018-06-16 | Other       | H Iceland           | 1-1   | D   | 83   | 1   | 1-0       | 93.1   | 6     | 0   |     |
| 2018-06-21 | Other       | H Croatia           | 0-3   | L   | 70   | 2   | 0-0       | 88.5   | 5     | 0   |     |
| 2018-06-26 | Other       | A Nigeria           | 2-1   | W   | 86   | 3   | 3-1       | 86.7   | 2     | 0   |     |
| 2018-06-30 | Other       | A France            | 3-4   | L   | 67   | 0   | 3-1       | 85.0   | 4     | 0   |     |

| season | competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2006   | Europe      | 1    | 1   | 1.2     | 7.0           | 85.7       | 82.1       | 32.7       | 1.17      | 0   | 2   |
| 2010   | La Liga     | 18   | 15  | 1.4     | 3.0           | 63.4       | 92.1       | 90.5       | 2.04      | 8   | 11  |
| 2011   | La Liga     | 30   | 26  | 1.6     | 2.5           | 61.3       | 89.8       | 77.4       | 1.23      | 17  | 22  |
| 2012   | La Liga     | 19   | 17  | 1.2     | 1.2           | 52.5       | 90.5       | 63.3       | 1.52      | 3   | 25  |
| 2013   | La Liga     | 24   | 21  | 1.2     | 2.0           | 64.6       | 88.9       | 63.5       | 1.49      | 9   | 23  |
| 2014   | La Liga     | 28   | 24  | 1.0     | 2.2           | 68.0       | 91.1       | 79.7       | 1.23      | 16  | 15  |
| 2015   | La Liga     | 31   | 27  | 1.4     | 1.6           | 63.2       | 91.5       | 77.3       | 1.15      | 14  | 25  |
| 2016   | La Liga     | 19   | 18  | 1.4     | 1.6           | 61.7       | 91.4       | 82.0       | 1.11      | 5   | 19  |
| 2017   | La Liga     | 7    | 7   | 2.4     | 1.3           | 60.0       | 91.1       | 62.7       | 1.29      | 5   | 2   |
| 2018   | Other       | 4    | 3   | 1.8     | 2.1           | 77.8       | 89.4       | 102.4      | 5.00      | 0   | 9   |

| competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Europe      | 3    | 3   | 1.8     | 2.8           | 72.7       | 85.3       | 0   | 4   |
| La Liga     | 174  | 153 | 1.3     | 2.0           | 62.7       | 90.8       | 77  | 140 |
| Other       | 4    | 3   | 1.8     | 2.1           | 77.8       | 89.4       | 0   | 9   |

| club      | apps | 90s | INT /90 | duels won /90 | pass acc % | CS  |
| --------- | ---- | --- | ------- | ------------- | ---------- | --- |
| Barcelona | 176  | 155 | 1.4     | 2.0           | 90.8       | 77  |

| player             | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | CS  | GA  |
| ------------------ | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | --- | --- |
| Andrea Barzagli    | 33   | 30  | 1.0     | 0.8           | 56.1       | 87.9       | 67.2       | 0.37      | 0.0         | 18  | 22  |
| Ashley Cole        | 33   | 32  | 1.1     | 1.2           | 50.7       | 85.4       | 60.0       | 1.04      | 1.0         | 12  | 24  |
| Branislav Ivanović | 35   | 33  | 1.4     | 1.4           | 62.3       | 80.9       | 50.1       | 1.23      | 0.0         | 9   | 48  |
| Carles Puyol       | 177  | 155 | 1.1     | 1.5           | 63.5       | 89.6       | 58.8       | 1.03      | 3.0         | 79  | 145 |
| Daniel Alves       | 222  | 202 | 1.0     | 2.3           | 65.6       | 82.9       | 88.4       | 2.27      | 8.0         | 101 | 181 |
| Fabio Cannavaro    | 3    | 3   | 1.7     | 2.7           | 88.9       | 78.0       | 19.7       | 1.67      | 0.0         | 1   | 8   |
| Gary Neville       | 3    | 3   | 0.0     | 0.4           | 50.0       | 75.2       | 78.1       | 2.23      | 0.0         | 1   | 3   |
| Gerard Piqué       | 333  | 310 | 1.1     | 1.0           | 60.3       | 90.5       | 69.2       | 0.92      | 22.0        | 140 | 284 |
| Giorgio Chiellini  | 31   | 26  | 1.5     | 0.8           | 48.9       | 86.9       | 68.9       | 1.46      | 1.0         | 15  | 25  |
| Javier Mascherano  | 181  | 159 | 1.4     | 2.0           | 63.2       | 90.7       | 75.8       | 1.43      | 6.1         | 77  | 153 |
| Javier Zanetti     | 1    | 1   | 0.0     | 0.0           | 0.0        | 87.5       | 21.2       | 1.32      | 0.0         | 1   | 0   |
| Jordi Alba         | 247  | 233 | 1.5     | 0.9           | 61.7       | 86.6       | 84.8       | 0.98      | 25.2        | 107 | 220 |
| Kolo Touré         | 48   | 44  | 1.2     | 1.2           | 55.4       | 80.5       | 45.1       | 1.04      | 0.0         | 18  | 39  |
| Leonardo Bonucci   | 46   | 41  | 1.4     | 0.7           | 55.1       | 86.6       | 70.1       | 1.01      | 3.0         | 23  | 35  |
| Marcelo            | 54   | 51  | 1.9     | 1.4           | 63.1       | 80.8       | 66.2       | 0.84      | 3.0         | 14  | 71  |
| Mats Hummels       | 11   | 10  | 1.9     | 2.0           | 61.8       | 86.4       | 67.0       | 0.78      | 0.0         | 2   | 14  |
| Pepe               | 50   | 47  | 1.7     | 1.2           | 70.7       | 86.0       | 57.7       | 1.17      | 3.0         | 12  | 63  |
| Philipp Lahm       | 5    | 5   | 1.2     | 2.0           | 62.5       | 87.4       | 78.0       | 0.60      | 0.0         | 2   | 4   |
| Thiago Silva       | 39   | 37  | 1.7     | 1.0           | 56.5       | 94.0       | 84.5       | 0.77      | 0.0         | 21  | 22  |

| player             | apps | INT + duels won /90 | defender avg /90 | diff  |
| ------------------ | ---- | ------------------- | ---------------- | ----- |
| Andrea Barzagli    | 33   | 1.76                | 2.27             | -0.51 |
| Ashley Cole        | 33   | 2.24                | 2.20             | +0.04 |
| Branislav Ivanović | 35   | 2.85                | 2.50             | +0.35 |
| Carles Puyol       | 177  | 2.60                | 2.78             | -0.18 |
| Daniel Alves       | 222  | 3.36                | 2.78             | +0.58 |
| Fabio Cannavaro    | 3    | 4.33                | 2.77             | +1.57 |
| Gary Neville       | 3    | 0.37                | 2.20             | -1.83 |
| Gerard Piqué       | 333  | 2.05                | 2.72             | -0.68 |
| Giorgio Chiellini  | 31   | 2.38                | 2.35             | +0.03 |
| Javier Mascherano  | 181  | 3.36                | 2.82             | +0.54 |
| Javier Zanetti     | 1    | 0.00                | 1.88             | -1.88 |
| Jordi Alba         | 247  | 2.48                | 2.71             | -0.23 |
| Kolo Touré         | 48   | 2.38                | 2.27             | +0.10 |
| Leonardo Bonucci   | 46   | 2.08                | 2.32             | -0.24 |
| Marcelo            | 54   | 3.32                | 2.98             | +0.34 |
| Mats Hummels       | 11   | 3.97                | 2.35             | +1.63 |
| Pepe               | 50   | 2.95                | 2.74             | +0.21 |
| Philipp Lahm       | 5    | 3.20                | 2.33             | +0.87 |
| Thiago Silva       | 39   | 2.68                | 2.58             | +0.10 |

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
Carles Puyol i Saforcada -> player_id 12420
Gerard Piqué Bernabéu -> player_id 11801
Javier Aldemar Zanetti -> player_id 16421
Mats Hummels -> player_id 16479
Jordi Alba Ramos -> player_id 11805
Daniel Alves da Silva -> player_id 12421
Javier Alejandro Mascherano -> player_id 11928
Kolo Habib Touré -> player_id 17209
Branislav Ivanović -> player_id 17116
Thiago Emiliano da Silva -> player_id 19357
Marcelo Vieira da Silva Júnior -> player_id 11859
Philipp Lahm -> player_id 16423
Ashley Cole -> player_id 16459
Gary Neville -> player_id 16639
Andrea Barzagli -> player_id 14667
Fabio Cannavaro -> player_id 13610
Giorgio Chiellini -> player_id 14665
Leonardo Bonucci -> player_id 14661
Kléper Laveran Lima Ferreira -> player_id 12364
player-match rows for the three players: 1739
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 1552 | bench-listed rows skipped: 187 | unresolved matches: 0
  Carles Puyol i Saforcada: 0 appearances
  Gerard Piqué Bernabéu: 0 appearances
  Javier Aldemar Zanetti: 0 appearances
  Mats Hummels: 11 appearances
  Jordi Alba Ramos: 0 appearances
  Daniel Alves da Silva: 0 appearances
  Javier Alejandro Mascherano: 0 appearances
  Kolo Habib Touré: 0 appearances
  Branislav Ivanović: 35 appearances
  Thiago Emiliano da Silva: 0 appearances
  Marcelo Vieira da Silva Júnior: 0 appearances
  Philipp Lahm: 5 appearances
  Ashley Cole: 33 appearances
  Gary Neville: 3 appearances
  Andrea Barzagli: 33 appearances
  Fabio Cannavaro: 3 appearances
  Giorgio Chiellini: 31 appearances
  Leonardo Bonucci: 46 appearances
  Kléper Laveran Lima Ferreira: 0 appearances
defender-position players in master table: 2892
league-season defender pools: 80
```

| player             | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| ------------------ | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Andrea Barzagli    | 33   | 30  | 1     | 0       | 0.03    | 1.0               | 0.8           | 56.1       | 87.9       | 67.2       | 0.37      | 0.0         | 18           | 22  |
| Ashley Cole        | 33   | 32  | 1     | 3       | 0.13    | 1.1               | 1.2           | 50.7       | 85.4       | 60.0       | 1.04      | 1.0         | 12           | 24  |
| Branislav Ivanović | 35   | 33  | 2     | 2       | 0.12    | 1.4               | 1.4           | 62.3       | 80.9       | 50.1       | 1.23      | 0.0         | 9            | 48  |
| Carles Puyol       | 177  | 155 | 10    | 3       | 0.08    | 1.1               | 1.5           | 63.5       | 89.6       | 58.8       | 1.03      | 3.0         | 79           | 145 |
| Daniel Alves       | 222  | 202 | 15    | 59      | 0.37    | 1.0               | 2.3           | 65.6       | 82.9       | 88.4       | 2.27      | 8.0         | 101          | 181 |
| Fabio Cannavaro    | 3    | 3   | 0     | 0       | 0.00    | 1.7               | 2.7           | 88.9       | 78.0       | 19.7       | 1.67      | 0.0         | 1            | 8   |
| Gary Neville       | 3    | 3   | 0     | 0       | 0.00    | 0.0               | 0.4           | 50.0       | 75.2       | 78.1       | 2.23      | 0.0         | 1            | 3   |
| Gerard Piqué       | 333  | 310 | 25    | 4       | 0.09    | 1.1               | 1.0           | 60.3       | 90.5       | 69.2       | 0.92      | 22.0        | 140          | 284 |
| Giorgio Chiellini  | 31   | 26  | 1     | 0       | 0.04    | 1.5               | 0.8           | 48.9       | 86.9       | 68.9       | 1.46      | 1.0         | 15           | 25  |
| Javier Mascherano  | 181  | 159 | 1     | 2       | 0.02    | 1.4               | 2.0           | 63.2       | 90.7       | 75.8       | 1.43      | 6.1         | 77           | 153 |
| Javier Zanetti     | 1    | 1   | 0     | 0       | 0.00    | 0.0               | 0.0           | 0.0        | 87.5       | 21.2       | 1.32      | 0.0         | 1            | 0   |
| Jordi Alba         | 247  | 233 | 13    | 43      | 0.24    | 1.5               | 0.9           | 61.7       | 86.6       | 84.8       | 0.98      | 25.2        | 107          | 220 |
| Kolo Touré         | 48   | 44  | 2     | 1       | 0.07    | 1.2               | 1.2           | 55.4       | 80.5       | 45.1       | 1.04      | 0.0         | 18           | 39  |
| Leonardo Bonucci   | 46   | 41  | 6     | 1       | 0.17    | 1.4               | 0.7           | 55.1       | 86.6       | 70.1       | 1.01      | 3.0         | 23           | 35  |
| Marcelo            | 54   | 51  | 3     | 7       | 0.20    | 1.9               | 1.4           | 63.1       | 80.8       | 66.2       | 0.84      | 3.0         | 14           | 71  |
| Mats Hummels       | 11   | 10  | 0     | 0       | 0.00    | 1.9               | 2.0           | 61.8       | 86.4       | 67.0       | 0.78      | 0.0         | 2            | 14  |
| Pepe               | 50   | 47  | 4     | 1       | 0.11    | 1.7               | 1.2           | 70.7       | 86.0       | 57.7       | 1.17      | 3.0         | 12           | 63  |
| Philipp Lahm       | 5    | 5   | 1     | 0       | 0.20    | 1.2               | 2.0           | 62.5       | 87.4       | 78.0       | 0.60      | 0.0         | 2            | 4   |
| Thiago Silva       | 39   | 37  | 2     | 1       | 0.08    | 1.7               | 1.0           | 56.5       | 94.0       | 84.5       | 0.77      | 0.0         | 21           | 22  |

| date       | competition | opponent            | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | ------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2007-05-23 | Europe      | A Milan             | 1-2   | L   | 77   | 1   | 6-1       | 82.1   | 1     | 0   |     |
| 2010-09-11 | La Liga     | H Hercules          | 0-2   | L   | 45   | 0   | 1-0       | 93.9   | 3     | 0   |     |
| 2010-09-19 | La Liga     | A Atlético Madrid   | 2-1   | W   | 91   | 0   | 0-0       | 0.0    | 1     | 0   |     |
| 2010-10-03 | La Liga     | H Mallorca          | 1-1   | D   | 89   | 0   | 1-3       | 95.0   | 1     | 0   |     |
| 2010-11-07 | La Liga     | A Getafe            | 3-1   | W   | 90   | 1   | 4-2       | 88.9   | 1     | 0   |     |
| 2010-11-20 | La Liga     | A Almeria           | 8-0   | W   | 90   | 0   | 3-2       | 98.1   | 1     | 0   | CS  |
| 2010-12-12 | La Liga     | H Real Sociedad     | 5-0   | W   | 51   | 1   | 2-0       | 94.1   | 3     | 0   | CS  |
| 2011-01-08 | La Liga     | A La Coruna         | 4-0   | W   | 90   | 2   | 3-4       | 95.5   | 3     | 0   | CS  |
| 2011-02-12 | La Liga     | A Sporting Gijón    | 1-1   | D   | 90   | 0   | 4-1       | 90.2   | 3     | 0   |     |
| 2011-02-20 | La Liga     | H Athletic Club     | 2-1   | W   | 64   | 2   | 6-0       | 89.2   | 2     | 0   |     |
| 2011-03-02 | La Liga     | A Valencia          | 1-0   | W   | 62   | 1   | 7-3       | 82.5   | 0     | 0   | CS  |
| 2011-03-05 | La Liga     | H Real Zaragoza     | 1-0   | W   | 90   | 6   | 5-1       | 91.2   | 0     | 0   | CS  |
| 2011-03-19 | La Liga     | H Getafe            | 2-1   | W   | 90   | 3   | 0-1       | 92.0   | 6     | 0   |     |
| 2011-04-02 | La Liga     | A Villarreal        | 1-0   | W   | 15   | 2   | 1-4       | 96.6   | 1     | 0   | CS  |
| 2011-04-09 | La Liga     | H Almeria           | 3-1   | W   | 53   | 0   | 0-1       | 93.8   | 2     | 0   |     |
| 2011-04-23 | La Liga     | H Osasuna           | 2-0   | W   | 90   | 0   | 5-3       | 90.9   | 0     | 0   | CS  |
| 2011-05-08 | La Liga     | H Espanyol          | 2-0   | W   | 90   | 1   | 2-0       | 89.6   | 2     | 0   | CS  |
| 2011-05-11 | La Liga     | A Levante           | 1-1   | D   | 90   | 0   | 0-0       | 91.4   | 2     | 0   |     |
| 2011-05-28 | Europe      | H Manchester United | 3-1   | W   | 89   | 3   | 1-1       | 85.5   | 0     | 0   |     |
| 2011-08-29 | La Liga     | H Villarreal        | 5-0   | W   | 90   | 1   | 1-1       | 92.9   | 3     | 0   | CS  |
| 2011-09-17 | La Liga     | H Osasuna           | 8-0   | W   | 55   | 2   | 2-1       | 95.8   | 0     | 0   | CS  |
| 2011-09-21 | La Liga     | A Valencia          | 2-2   | D   | 62   | 5   | 3-1       | 86.6   | 1     | 0   |     |
| 2011-09-24 | La Liga     | H Atlético Madrid   | 5-0   | W   | 53   | 2   | 1-0       | 96.4   | 3     | 0   | CS  |
| 2011-10-02 | La Liga     | A Sporting Gijón    | 1-0   | W   | 90   | 0   | 5-2       | 90.9   | 0     | 0   | CS  |
| 2011-10-22 | La Liga     | H Sevilla           | 0-0   | D   | 90   | 1   | 2-2       | 96.0   | 2     | 1   | CS  |
| 2011-10-25 | La Liga     | A Granada           | 1-0   | W   | 90   | 1   | 1-1       | 95.9   | 0     | 0   | CS  |
| 2011-10-29 | La Liga     | H Mallorca          | 5-0   | W   | 60   | 2   | 2-2       | 90.8   | 3     | 0   | CS  |
| 2011-11-06 | La Liga     | A Athletic Club     | 2-2   | D   | 81   | 1   | 4-1       | 83.8   | 2     | 0   |     |
| 2011-11-29 | La Liga     | H Rayo Vallecano    | 4-0   | W   | 90   | 1   | 3-6       | 81.0   | 0     | 0   | CS  |
| 2011-12-03 | La Liga     | H Levante           | 5-0   | W   | 36   | 0   | 3-2       | 90.0   | 0     | 0   | CS  |
| 2012-01-15 | La Liga     | H Real Betis        | 4-2   | W   | 90   | 0   | 2-3       | 92.3   | 0     | 0   |     |
| 2012-01-22 | La Liga     | A Malaga            | 4-1   | W   | 90   | 1   | 0-1       | 94.2   | 1     | 0   |     |
| 2012-01-28 | La Liga     | A Villarreal        | 0-0   | D   | 59   | 1   | 1-0       | 90.7   | 2     | 0   | CS  |
| 2012-02-04 | La Liga     | H Real Sociedad     | 2-1   | W   | 83   | 6   | 4-1       | 91.9   | 0     | 0   |     |
| 2012-02-11 | La Liga     | A Osasuna           | 2-3   | L   | 70   | 4   | 1-1       | 82.9   | 0     | 1   |     |
| 2012-02-26 | La Liga     | A Atlético Madrid   | 2-1   | W   | 90   | 0   | 5-1       | 91.7   | 1     | 0   |     |
| 2012-03-11 | La Liga     | A Racing Santander  | 2-0   | W   | 77   | 2   | 2-1       | 90.9   | 0     | 0   | CS  |
| 2012-03-17 | La Liga     | A Sevilla           | 2-0   | W   | 90   | 2   | 2-3       | 85.5   | 1     | 0   | CS  |
| 2012-03-20 | La Liga     | H Granada           | 5-3   | W   | 45   | 0   | 0-0       | 94.4   | 2     | 1   |     |
| 2012-03-24 | La Liga     | A Mallorca          | 2-0   | W   | 59   | 1   | 3-0       | 79.7   | 0     | 0   | CS  |
| 2012-03-31 | La Liga     | H Athletic Club     | 2-0   | W   | 90   | 1   | 3-0       | 82.1   | 1     | 0   | CS  |
| 2012-04-07 | La Liga     | A Real Zaragoza     | 4-1   | W   | 90   | 1   | 1-1       | 90.5   | 0     | 0   |     |
| 2012-04-10 | La Liga     | H Getafe            | 4-0   | W   | 83   | 0   | 2-0       | 91.4   | 0     | 0   | CS  |
| 2012-04-14 | La Liga     | A Levante           | 2-1   | W   | 75   | 1   | 3-1       | 88.4   | 2     | 0   |     |
| 2012-04-21 | La Liga     | H Real Madrid       | 1-2   | L   | 90   | 1   | 1-1       | 87.1   | 1     | 0   |     |
| 2012-04-29 | La Liga     | A Rayo Vallecano    | 7-0   | W   | 90   | 0   | 2-0       | 86.9   | 0     | 0   | CS  |
| 2012-05-02 | La Liga     | H Malaga            | 4-1   | W   | 90   | 3   | 3-1       | 86.8   | 1     | 0   |     |
| 2012-05-05 | La Liga     | H Espanyol          | 4-0   | W   | 90   | 1   | 1-3       | 88.2   | 5     | 0   | CS  |
| 2012-05-12 | La Liga     | A Real Betis        | 2-2   | D   | 90   | 0   | 2-4       | 97.9   | 1     | 0   |     |
| 2012-08-19 | La Liga     | H Real Sociedad     | 5-1   | W   | 90   | 2   | 0-0       | 91.2   | 1     | 0   |     |
| 2012-09-02 | La Liga     | H Valencia          | 1-0   | W   | 90   | 1   | 1-1       | 88.6   | 2     | 0   | CS  |
| 2012-09-22 | La Liga     | H Granada           | 2-0   | W   | 90   | 0   | 1-4       | 92.8   | 1     | 0   | CS  |
| 2012-09-29 | La Liga     | A Sevilla           | 3-2   | W   | 78   | 1   | 1-1       | 84.6   | 1     | 0   |     |
| 2012-10-07 | La Liga     | H Real Madrid       | 2-2   | D   | 90   | 0   | 0-3       | 89.3   | 2     | 0   |     |
| 2012-10-20 | La Liga     | A La Coruna         | 5-4   | W   | 53   | 0   | 0-0       | 97.6   | 4     | 0   |     |
| 2012-11-03 | La Liga     | H Celta Vigo        | 3-1   | W   | 90   | 2   | 1-0       | 96.2   | 4     | 0   |     |
| 2012-11-11 | La Liga     | A Mallorca          | 4-2   | W   | 83   | 0   | 0-0       | 93.2   | 2     | 0   |     |
| 2012-12-01 | La Liga     | H Athletic Club     | 5-1   | W   | 90   | 2   | 0-1       | 85.9   | 0     | 0   |     |
| 2012-12-22 | La Liga     | A Real Valladolid   | 3-1   | W   | 90   | 2   | 1-2       | 89.2   | 0     | 0   |     |
| 2013-01-13 | La Liga     | A Malaga            | 3-1   | W   | 90   | 2   | 1-1       | 93.1   | 2     | 0   |     |
| 2013-01-19 | La Liga     | A Real Sociedad     | 2-3   | L   | 64   | 1   | 2-1       | 90.3   | 0     | 0   |     |
| 2013-01-27 | La Liga     | H Osasuna           | 5-1   | W   | 90   | 0   | 4-0       | 94.4   | 0     | 0   |     |
| 2013-02-03 | La Liga     | A Valencia          | 1-1   | D   | 54   | 0   | 1-0       | 83.3   | 2     | 0   |     |
| 2013-02-16 | La Liga     | A Granada           | 2-1   | W   | 37   | 0   | 2-0       | 88.9   | 0     | 0   |     |
| 2013-02-23 | La Liga     | H Sevilla           | 2-1   | W   | 90   | 1   | 0-1       | 88.4   | 3     | 0   |     |
| 2013-03-02 | La Liga     | A Real Madrid       | 1-2   | L   | 90   | 0   | 2-2       | 90.5   | 1     | 0   |     |
| 2013-03-09 | La Liga     | H La Coruna         | 2-0   | W   | 90   | 2   | 3-2       | 92.6   | 0     | 0   | CS  |
| 2013-03-17 | La Liga     | H Rayo Vallecano    | 3-1   | W   | 90   | 4   | 1-0       | 85.2   | 1     | 0   |     |
| 2013-08-18 | La Liga     | H Levante           | 7-0   | W   | 90   | 1   | 2-2       | 93.7   | 1     | 0   | CS  |
| 2013-09-01 | La Liga     | A Valencia          | 3-2   | W   | 90   | 0   | 0-1       | 80.9   | 0     | 0   |     |
| 2013-09-14 | La Liga     | H Sevilla           | 3-2   | W   | 90   | 2   | 6-3       | 88.7   | 1     | 0   |     |
| 2013-09-21 | La Liga     | A Rayo Vallecano    | 4-0   | W   | 90   | 0   | 3-0       | 72.2   | 1     | 0   | CS  |
| 2013-09-24 | La Liga     | H Real Sociedad     | 4-1   | W   | 34   | 1   | 0-0       | 86.2   | 0     | 0   |     |
| 2013-10-26 | La Liga     | H Real Madrid       | 2-1   | W   | 1    | 1   | 2-1       | 75.8   | 1     | 0   |     |
| 2013-11-01 | La Liga     | H Espanyol          | 1-0   | W   | 88   | 3   | 2-1       | 90.0   | 2     | 0   | CS  |
| 2014-01-11 | La Liga     | A Atlético Madrid   | 0-0   | D   | 90   | 0   | 3-3       | 89.6   | 1     | 0   | CS  |
| 2014-01-19 | La Liga     | A Levante           | 1-1   | D   | 90   | 1   | 1-0       | 88.0   | 1     | 0   |     |
| 2014-01-26 | La Liga     | H Malaga            | 3-0   | W   | 90   | 3   | 4-1       | 94.7   | 1     | 0   | CS  |
| 2014-02-01 | La Liga     | H Valencia          | 2-3   | L   | 90   | 0   | 1-1       | 92.2   | 2     | 0   |     |
| 2014-03-02 | La Liga     | H Almeria           | 4-1   | W   | 90   | 1   | 1-0       | 94.2   | 3     | 0   |     |
| 2014-03-08 | La Liga     | A Real Valladolid   | 0-1   | L   | 90   | 1   | 2-1       | 88.5   | 0     | 0   |     |
| 2014-03-16 | La Liga     | H Osasuna           | 7-0   | W   | 81   | 0   | 2-0       | 88.9   | 2     | 0   | CS  |
| 2014-03-23 | La Liga     | A Real Madrid       | 4-3   | W   | 90   | 0   | 1-0       | 83.8   | 4     | 0   |     |
| 2014-03-26 | La Liga     | H Celta Vigo        | 3-0   | W   | 53   | 0   | 1-2       | 95.2   | 1     | 0   | CS  |
| 2014-03-29 | La Liga     | A Espanyol          | 1-0   | W   | 23   | 0   | 2-1       | 87.2   | 0     | 0   | CS  |
| 2014-04-05 | La Liga     | H Real Betis        | 3-1   | W   | 90   | 2   | 0-1       | 89.6   | 2     | 0   |     |
| 2014-04-12 | La Liga     | A Granada           | 0-1   | L   | 90   | 0   | 1-1       | 91.7   | 1     | 0   |     |
| 2014-04-20 | La Liga     | H Athletic Club     | 2-1   | W   | 90   | 4   | 1-0       | 72.9   | 0     | 0   |     |
| 2014-04-27 | La Liga     | A Villarreal        | 3-2   | W   | 90   | 0   | 0-1       | 92.9   | 3     | 0   |     |
| 2014-05-03 | La Liga     | H Getafe            | 2-2   | D   | 65   | 1   | 1-1       | 96.9   | 1     | 0   |     |
| 2014-05-11 | La Liga     | A Elche             | 0-0   | D   | 90   | 1   | 1-1       | 94.4   | 2     | 0   | CS  |
| 2014-05-17 | La Liga     | H Atlético Madrid   | 1-1   | D   | 90   | 2   | 5-1       | 84.4   | 1     | 0   |     |
| 2014-08-24 | La Liga     | H Elche             | 3-0   | W   | 47   | 0   | 2-0       | 97.6   | 1     | 0   | CS  |
| 2014-09-13 | La Liga     | H Athletic Club     | 2-0   | W   | 45   | 1   | 2-1       | 87.2   | 0     | 0   | CS  |
| 2014-09-21 | La Liga     | A Levante           | 5-0   | W   | 90   | 0   | 1-0       | 100.0  | 1     | 0   | CS  |
| 2014-09-27 | La Liga     | H Granada           | 6-0   | W   | 66   | 2   | 4-2       | 90.7   | 2     | 0   | CS  |
| 2014-10-18 | La Liga     | H Eibar             | 3-0   | W   | 90   | 2   | 2-1       | 95.9   | 2     | 0   | CS  |
| 2014-10-25 | La Liga     | A Real Madrid       | 1-3   | L   | 90   | 2   | 5-0       | 96.1   | 1     | 0   |     |
| 2014-11-01 | La Liga     | H Celta Vigo        | 0-1   | L   | 90   | 0   | 3-0       | 77.4   | 2     | 0   |     |
| 2014-11-08 | La Liga     | A Almeria           | 2-1   | W   | 90   | 2   | 3-1       | 93.1   | 0     | 0   |     |
| 2014-11-30 | La Liga     | A Valencia          | 1-0   | W   | 68   | 0   | 3-0       | 91.3   | 1     | 0   | CS  |
| 2014-12-07 | La Liga     | H Espanyol          | 5-1   | W   | 82   | 1   | 2-2       | 94.9   | 2     | 0   |     |
| 2014-12-20 | La Liga     | H Cordoba           | 5-0   | W   | 90   | 0   | 3-3       | 95.1   | 1     | 0   | CS  |
| 2015-01-04 | La Liga     | A Real Sociedad     | 0-1   | L   | 69   | 1   | 2-2       | 95.3   | 1     | 0   |     |
| 2015-01-11 | La Liga     | H Atlético Madrid   | 3-1   | W   | 90   | 0   | 1-1       | 92.8   | 3     | 0   |     |
| 2015-01-18 | La Liga     | A La Coruna         | 4-0   | W   | 65   | 3   | 0-1       | 83.1   | 0     | 0   | CS  |
| 2015-01-24 | La Liga     | A Elche             | 6-0   | W   | 69   | 2   | 3-1       | 91.6   | 2     | 0   | CS  |
| 2015-02-01 | La Liga     | H Villarreal        | 3-2   | W   | 70   | 1   | 1-2       | 92.7   | 0     | 0   |     |
| 2015-02-15 | La Liga     | H Levante           | 5-0   | W   | 90   | 3   | 0-0       | 95.0   | 0     | 0   | CS  |
| 2015-02-21 | La Liga     | H Malaga            | 0-1   | L   | 78   | 0   | 1-0       | 92.3   | 0     | 0   |     |
| 2015-02-28 | La Liga     | A Granada           | 3-1   | W   | 74   | 1   | 2-2       | 82.0   | 2     | 0   |     |
| 2015-03-08 | La Liga     | H Rayo Vallecano    | 6-1   | W   | 59   | 0   | 0-0       | 78.3   | 1     | 0   |     |
| 2015-03-22 | La Liga     | H Real Madrid       | 2-1   | W   | 90   | 0   | 0-0       | 95.5   | 2     | 0   |     |
| 2015-04-08 | La Liga     | H Almeria           | 4-0   | W   | 90   | 0   | 1-0       | 98.5   | 1     | 0   | CS  |
| 2015-04-18 | La Liga     | H Valencia          | 2-0   | W   | 45   | 0   | 3-2       | 84.6   | 1     | 0   | CS  |
| 2015-04-25 | La Liga     | A Espanyol          | 2-0   | W   | 90   | 0   | 3-0       | 84.6   | 2     | 0   | CS  |
| 2015-05-02 | La Liga     | A Cordoba           | 8-0   | W   | 61   | 0   | 0-1       | 93.7   | 0     | 0   | CS  |
| 2015-05-09 | La Liga     | H Real Sociedad     | 2-0   | W   | 61   | 1   | 2-0       | 88.3   | 1     | 0   | CS  |
| 2015-05-17 | La Liga     | A Atlético Madrid   | 1-0   | W   | 90   | 0   | 1-1       | 88.3   | 0     | 0   | CS  |
| 2015-06-06 | Europe      | A Juventus          | 3-1   | W   | 91   | 1   | 1-1       | 87.0   | 0     | 0   |     |
| 2015-08-23 | La Liga     | A Athletic Club     | 1-0   | W   | 67   | 0   | 2-0       | 86.0   | 1     | 0   | CS  |
| 2015-08-29 | La Liga     | H Malaga            | 1-0   | W   | 90   | 1   | 2-1       | 89.7   | 0     | 0   | CS  |
| 2015-09-12 | La Liga     | A Atlético Madrid   | 2-1   | W   | 90   | 1   | 1-0       | 94.6   | 0     | 0   |     |
| 2015-09-20 | La Liga     | H Levante           | 4-1   | W   | 90   | 0   | 1-1       | 98.6   | 2     | 0   |     |
| 2015-09-23 | La Liga     | A Celta Vigo        | 1-4   | L   | 90   | 1   | 3-0       | 81.8   | 1     | 0   |     |
| 2015-09-26 | La Liga     | H Las Palmas        | 2-1   | W   | 90   | 4   | 2-3       | 96.4   | 3     | 0   |     |
| 2015-10-03 | La Liga     | A Sevilla           | 1-2   | L   | 62   | 4   | 2-1       | 93.5   | 0     | 0   |     |
| 2015-10-25 | La Liga     | H Eibar             | 3-1   | W   | 90   | 1   | 4-2       | 87.7   | 1     | 0   |     |
| 2015-11-21 | La Liga     | A Real Madrid       | 4-0   | W   | 27   | 0   | 0-0       | 95.0   | 1     | 0   | CS  |
| 2015-11-28 | La Liga     | H Real Sociedad     | 4-0   | W   | 68   | 2   | 1-0       | 95.7   | 2     | 0   | CS  |
| 2015-12-05 | La Liga     | A Valencia          | 1-1   | D   | 15   | 1   | 0-0       | 94.8   | 1     | 0   |     |
| 2015-12-12 | La Liga     | H La Coruna         | 2-2   | D   | 90   | 1   | 1-0       | 92.6   | 1     | 0   |     |
| 2015-12-30 | La Liga     | H Real Betis        | 4-0   | W   | 56   | 0   | 0-0       | 91.5   | 1     | 0   | CS  |
| 2016-01-02 | La Liga     | A Espanyol          | 0-0   | D   | 90   | 0   | 1-0       | 91.5   | 1     | 1   | CS  |
| 2016-01-17 | La Liga     | H Athletic Club     | 6-0   | W   | 70   | 1   | 2-0       | 90.4   | 1     | 0   | CS  |
| 2016-01-23 | La Liga     | A Malaga            | 2-1   | W   | 90   | 0   | 1-1       | 84.4   | 0     | 0   |     |
| 2016-01-30 | La Liga     | H Atlético Madrid   | 2-1   | W   | 90   | 0   | 3-2       | 97.2   | 1     | 0   |     |
| 2016-02-07 | La Liga     | A Levante           | 2-0   | W   | 90   | 1   | 3-0       | 91.3   | 0     | 0   | CS  |
| 2016-02-14 | La Liga     | H Celta Vigo        | 6-1   | W   | 90   | 2   | 1-0       | 92.6   | 0     | 0   |     |
| 2016-02-20 | La Liga     | A Las Palmas        | 2-1   | W   | 71   | 0   | 3-2       | 85.5   | 0     | 0   |     |
| 2016-03-03 | La Liga     | A Rayo Vallecano    | 5-1   | W   | 78   | 1   | 0-1       | 88.5   | 0     | 0   |     |
| 2016-03-06 | La Liga     | A Eibar             | 4-0   | W   | 79   | 2   | 1-2       | 93.2   | 1     | 0   | CS  |
| 2016-03-20 | La Liga     | A Villarreal        | 2-2   | D   | 54   | 2   | 0-2       | 87.3   | 3     | 0   |     |
| 2016-04-02 | La Liga     | H Real Madrid       | 1-2   | L   | 90   | 2   | 1-0       | 94.9   | 2     | 0   |     |
| 2016-04-09 | La Liga     | A Real Sociedad     | 0-1   | L   | 90   | 1   | 2-0       | 75.3   | 0     | 1   |     |
| 2016-04-17 | La Liga     | H Valencia          | 1-2   | L   | 90   | 2   | 2-3       | 92.7   | 1     | 0   |     |
| 2016-04-20 | La Liga     | A La Coruna         | 8-0   | W   | 90   | 5   | 0-1       | 88.7   | 0     | 0   | CS  |
| 2016-04-23 | La Liga     | H Sporting Gijón    | 6-0   | W   | 90   | 2   | 2-0       | 98.5   | 1     | 0   | CS  |
| 2016-04-30 | La Liga     | A Real Betis        | 2-0   | W   | 90   | 1   | 0-2       | 96.7   | 1     | 0   | CS  |
| 2016-05-08 | La Liga     | H Espanyol          | 5-0   | W   | 90   | 0   | 0-1       | 93.2   | 4     | 0   | CS  |
| 2016-05-14 | La Liga     | A Granada           | 3-0   | W   | 74   | 0   | 2-0       | 94.9   | 1     | 0   | CS  |
| 2016-09-10 | La Liga     | H Alaves            | 1-2   | L   | 90   | 1   | 0-0       | 94.3   | 1     | 0   |     |
| 2016-09-17 | La Liga     | A Leganes           | 5-1   | W   | 90   | 1   | 4-0       | 85.7   | 0     | 0   |     |
| 2016-09-21 | La Liga     | H Atlético Madrid   | 1-1   | D   | 90   | 1   | 1-1       | 94.9   | 0     | 0   |     |
| 2016-10-15 | La Liga     | H La Coruna         | 4-0   | W   | 90   | 0   | 2-2       | 93.8   | 0     | 0   | CS  |
| 2016-10-22 | La Liga     | A Valencia          | 3-2   | W   | 90   | 0   | 1-0       | 93.3   | 1     | 0   |     |
| 2016-10-29 | La Liga     | H Granada           | 1-0   | W   | 90   | 1   | 0-0       | 91.0   | 0     | 0   | CS  |
| 2016-11-06 | La Liga     | A Sevilla           | 2-1   | W   | 90   | 2   | 3-0       | 95.6   | 3     | 0   |     |
| 2016-11-27 | La Liga     | A Real Sociedad     | 1-1   | D   | 90   | 2   | 3-3       | 76.1   | 1     | 0   |     |
| 2016-12-03 | La Liga     | H Real Madrid       | 1-1   | D   | 90   | 4   | 0-1       | 88.9   | 1     | 1   |     |
| 2016-12-18 | La Liga     | H Espanyol          | 4-1   | W   | 74   | 3   | 2-2       | 92.8   | 1     | 0   |     |
| 2017-01-08 | La Liga     | A Villarreal        | 1-1   | D   | 90   | 0   | 1-1       | 94.2   | 2     | 0   |     |
| 2017-01-14 | La Liga     | H Las Palmas        | 5-0   | W   | 74   | 1   | 2-0       | 95.7   | 2     | 0   | CS  |
| 2017-03-01 | La Liga     | H Sporting Gijón    | 6-1   | W   | 90   | 0   | 1-1       | 90.8   | 1     | 0   |     |
| 2017-03-12 | La Liga     | A La Coruna         | 1-2   | L   | 90   | 0   | 2-0       | 93.9   | 1     | 0   |     |
| 2017-03-19 | La Liga     | H Valencia          | 4-2   | W   | 90   | 0   | 1-2       | 91.4   | 0     | 0   |     |
| 2017-04-05 | La Liga     | H Sevilla           | 3-0   | W   | 90   | 3   | 3-3       | 87.9   | 1     | 0   | CS  |
| 2017-04-08 | La Liga     | A Malaga            | 0-2   | L   | 46   | 6   | 0-0       | 84.2   | 5     | 0   |     |
| 2017-04-26 | La Liga     | H Osasuna           | 7-1   | W   | 90   | 0   | 2-2       | 93.3   | 0     | 0   |     |
| 2017-04-29 | La Liga     | A Espanyol          | 3-0   | W   | 82   | 0   | 1-0       | 72.7   | 0     | 0   | CS  |
| 2017-08-20 | La Liga     | H Real Betis        | 2-0   | W   | 90   | 0   | 2-1       | 91.2   | 4     | 0   | CS  |
| 2017-09-19 | La Liga     | H Eibar             | 6-1   | W   | 90   | 4   | 1-1       | 91.4   | 2     | 0   |     |
| 2017-09-23 | La Liga     | A Girona            | 3-0   | W   | 90   | 3   | 1-0       | 85.6   | 0     | 0   | CS  |
| 2017-10-01 | La Liga     | H Las Palmas        | 3-0   | W   | 90   | 6   | 1-1       | 91.1   | 1     | 0   | CS  |
| 2017-10-21 | La Liga     | H Malaga            | 2-0   | W   | 90   | 1   | 3-2       | 93.5   | 1     | 0   | CS  |
| 2017-11-04 | La Liga     | H Sevilla           | 2-1   | W   | 89   | 0   | 0-1       | 100.0  | 0     | 0   |     |
| 2018-01-07 | La Liga     | H Levante           | 3-0   | W   | 90   | 3   | 1-0       | 94.3   | 1     | 0   | CS  |
| 2018-06-16 | Other       | H Iceland           | 1-1   | D   | 83   | 1   | 1-0       | 93.1   | 6     | 0   |     |
| 2018-06-21 | Other       | H Croatia           | 0-3   | L   | 70   | 2   | 0-0       | 88.5   | 5     | 0   |     |
| 2018-06-26 | Other       | A Nigeria           | 2-1   | W   | 86   | 3   | 3-1       | 86.7   | 2     | 0   |     |
| 2018-06-30 | Other       | A France            | 3-4   | L   | 67   | 0   | 3-1       | 85.0   | 4     | 0   |     |

| season | competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2006   | Europe      | 1    | 1   | 1.2     | 7.0           | 85.7       | 82.1       | 32.7       | 1.17      | 0   | 2   |
| 2010   | La Liga     | 18   | 15  | 1.4     | 3.0           | 63.4       | 92.1       | 90.5       | 2.04      | 8   | 11  |
| 2011   | La Liga     | 30   | 26  | 1.6     | 2.5           | 61.3       | 89.8       | 77.4       | 1.23      | 17  | 22  |
| 2012   | La Liga     | 19   | 17  | 1.2     | 1.2           | 52.5       | 90.5       | 63.3       | 1.52      | 3   | 25  |
| 2013   | La Liga     | 24   | 21  | 1.2     | 2.0           | 64.6       | 88.9       | 63.5       | 1.49      | 9   | 23  |
| 2014   | La Liga     | 28   | 24  | 1.0     | 2.2           | 68.0       | 91.1       | 79.7       | 1.23      | 16  | 15  |
| 2015   | La Liga     | 31   | 27  | 1.4     | 1.6           | 63.2       | 91.5       | 77.3       | 1.15      | 14  | 25  |
| 2016   | La Liga     | 19   | 18  | 1.4     | 1.6           | 61.7       | 91.4       | 82.0       | 1.11      | 5   | 19  |
| 2017   | La Liga     | 7    | 7   | 2.4     | 1.3           | 60.0       | 91.1       | 62.7       | 1.29      | 5   | 2   |
| 2018   | Other       | 4    | 3   | 1.8     | 2.1           | 77.8       | 89.4       | 102.4      | 5.00      | 0   | 9   |

| competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Europe      | 3    | 3   | 1.8     | 2.8           | 72.7       | 85.3       | 0   | 4   |
| La Liga     | 174  | 153 | 1.3     | 2.0           | 62.7       | 90.8       | 77  | 140 |
| Other       | 4    | 3   | 1.8     | 2.1           | 77.8       | 89.4       | 0   | 9   |

| club      | apps | 90s | INT /90 | duels won /90 | pass acc % | CS  |
| --------- | ---- | --- | ------- | ------------- | ---------- | --- |
| Barcelona | 176  | 155 | 1.4     | 2.0           | 90.8       | 77  |

| player             | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | CS  | GA  |
| ------------------ | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | --- | --- |
| Andrea Barzagli    | 33   | 30  | 1.0     | 0.8           | 56.1       | 87.9       | 67.2       | 0.37      | 0.0         | 18  | 22  |
| Ashley Cole        | 33   | 32  | 1.1     | 1.2           | 50.7       | 85.4       | 60.0       | 1.04      | 1.0         | 12  | 24  |
| Branislav Ivanović | 35   | 33  | 1.4     | 1.4           | 62.3       | 80.9       | 50.1       | 1.23      | 0.0         | 9   | 48  |
| Carles Puyol       | 177  | 155 | 1.1     | 1.5           | 63.5       | 89.6       | 58.8       | 1.03      | 3.0         | 79  | 145 |
| Daniel Alves       | 222  | 202 | 1.0     | 2.3           | 65.6       | 82.9       | 88.4       | 2.27      | 8.0         | 101 | 181 |
| Fabio Cannavaro    | 3    | 3   | 1.7     | 2.7           | 88.9       | 78.0       | 19.7       | 1.67      | 0.0         | 1   | 8   |
| Gary Neville       | 3    | 3   | 0.0     | 0.4           | 50.0       | 75.2       | 78.1       | 2.23      | 0.0         | 1   | 3   |
| Gerard Piqué       | 333  | 310 | 1.1     | 1.0           | 60.3       | 90.5       | 69.2       | 0.92      | 22.0        | 140 | 284 |
| Giorgio Chiellini  | 31   | 26  | 1.5     | 0.8           | 48.9       | 86.9       | 68.9       | 1.46      | 1.0         | 15  | 25  |
| Javier Mascherano  | 181  | 159 | 1.4     | 2.0           | 63.2       | 90.7       | 75.8       | 1.43      | 6.1         | 77  | 153 |
| Javier Zanetti     | 1    | 1   | 0.0     | 0.0           | 0.0        | 87.5       | 21.2       | 1.32      | 0.0         | 1   | 0   |
| Jordi Alba         | 247  | 233 | 1.5     | 0.9           | 61.7       | 86.6       | 84.8       | 0.98      | 25.2        | 107 | 220 |
| Kolo Touré         | 48   | 44  | 1.2     | 1.2           | 55.4       | 80.5       | 45.1       | 1.04      | 0.0         | 18  | 39  |
| Leonardo Bonucci   | 46   | 41  | 1.4     | 0.7           | 55.1       | 86.6       | 70.1       | 1.01      | 3.0         | 23  | 35  |
| Marcelo            | 54   | 51  | 1.9     | 1.4           | 63.1       | 80.8       | 66.2       | 0.84      | 3.0         | 14  | 71  |
| Mats Hummels       | 11   | 10  | 1.9     | 2.0           | 61.8       | 86.4       | 67.0       | 0.78      | 0.0         | 2   | 14  |
| Pepe               | 50   | 47  | 1.7     | 1.2           | 70.7       | 86.0       | 57.7       | 1.17      | 3.0         | 12  | 63  |
| Philipp Lahm       | 5    | 5   | 1.2     | 2.0           | 62.5       | 87.4       | 78.0       | 0.60      | 0.0         | 2   | 4   |
| Thiago Silva       | 39   | 37  | 1.7     | 1.0           | 56.5       | 94.0       | 84.5       | 0.77      | 0.0         | 21  | 22  |

| player             | apps | INT + duels won /90 | defender avg /90 | diff  |
| ------------------ | ---- | ------------------- | ---------------- | ----- |
| Andrea Barzagli    | 33   | 1.76                | 2.27             | -0.51 |
| Ashley Cole        | 33   | 2.24                | 2.20             | +0.04 |
| Branislav Ivanović | 35   | 2.85                | 2.50             | +0.35 |
| Carles Puyol       | 177  | 2.60                | 2.78             | -0.18 |
| Daniel Alves       | 222  | 3.36                | 2.78             | +0.58 |
| Fabio Cannavaro    | 3    | 4.33                | 2.77             | +1.57 |
| Gary Neville       | 3    | 0.37                | 2.20             | -1.83 |
| Gerard Piqué       | 333  | 2.05                | 2.72             | -0.68 |
| Giorgio Chiellini  | 31   | 2.38                | 2.35             | +0.03 |
| Javier Mascherano  | 181  | 3.36                | 2.82             | +0.54 |
| Javier Zanetti     | 1    | 0.00                | 1.88             | -1.88 |
| Jordi Alba         | 247  | 2.48                | 2.71             | -0.23 |
| Kolo Touré         | 48   | 2.38                | 2.27             | +0.10 |
| Leonardo Bonucci   | 46   | 2.08                | 2.32             | -0.24 |
| Marcelo            | 54   | 3.32                | 2.98             | +0.34 |
| Mats Hummels       | 11   | 3.97                | 2.35             | +1.63 |
| Pepe               | 50   | 2.95                | 2.74             | +0.21 |
| Philipp Lahm       | 5    | 3.20                | 2.33             | +0.87 |
| Thiago Silva       | 39   | 2.68                | 2.58             | +0.10 |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTIuOTAzMjI1ODA2NDUxNjE0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KRGVmZW5zaXZlIGFjdGlvbnMgcGVyIDkwOiBwbGF5ZXIgdnMgc2FtZSBsZWFndWUtc2Vhc29uIGRlZmVuZGVyIGF2ZXJhZ2UKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzMiIHkxPSIzMTkiIHgyPSI3MyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3OSIgeTE9IjMxOSIgeDI9Ijc5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijg2IiB5MT0iMzE5IiB4Mj0iODYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iOTIiIHkxPSIzMTkiIHgyPSI5MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI5OSIgeTE9IjMxOSIgeDI9Ijk5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEwNSIgeTE9IjMxOSIgeDI9IjEwNSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMTIiIHkxPSIzMTkiIHgyPSIxMTIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTE4IiB5MT0iMzE5IiB4Mj0iMTE4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEyNSIgeTE9IjMxOSIgeDI9IjEyNSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMzEiIHkxPSIzMTkiIHgyPSIxMzEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTM4IiB5MT0iMzE5IiB4Mj0iMTM4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE0NCIgeTE9IjMxOSIgeDI9IjE0NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNTEiIHkxPSIzMTkiIHgyPSIxNTEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTU3IiB5MT0iMzE5IiB4Mj0iMTU3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE2NCIgeTE9IjMxOSIgeDI9IjE2NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNzAiIHkxPSIzMTkiIHgyPSIxNzAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTc3IiB5MT0iMzE5IiB4Mj0iMTc3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE4NCIgeTE9IjMxOSIgeDI9IjE4NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxOTAiIHkxPSIzMTkiIHgyPSIxOTAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTk3IiB5MT0iMzE5IiB4Mj0iMTk3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIwMyIgeTE9IjMxOSIgeDI9IjIwMyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMTAiIHkxPSIzMTkiIHgyPSIyMTAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjE2IiB5MT0iMzE5IiB4Mj0iMjE2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIyMyIgeTE9IjMxOSIgeDI9IjIyMyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMjkiIHkxPSIzMTkiIHgyPSIyMjkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjM2IiB5MT0iMzE5IiB4Mj0iMjM2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI0MiIgeTE9IjMxOSIgeDI9IjI0MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNDkiIHkxPSIzMTkiIHgyPSIyNDkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjU1IiB5MT0iMzE5IiB4Mj0iMjU1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI2MiIgeTE9IjMxOSIgeDI9IjI2MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNjgiIHkxPSIzMTkiIHgyPSIyNjgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjc1IiB5MT0iMzE5IiB4Mj0iMjc1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI4MSIgeTE9IjMxOSIgeDI9IjI4MSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyODgiIHkxPSIzMTkiIHgyPSIyODgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjk0IiB5MT0iMzE5IiB4Mj0iMjk0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMwMSIgeTE9IjMxOSIgeDI9IjMwMSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMDciIHkxPSIzMTkiIHgyPSIzMDciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzE0IiB5MT0iMzE5IiB4Mj0iMzE0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMyMCIgeTE9IjMxOSIgeDI9IjMyMCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMjciIHkxPSIzMTkiIHgyPSIzMjciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzMzIiB5MT0iMzE5IiB4Mj0iMzMzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM0MCIgeTE9IjMxOSIgeDI9IjM0MCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNDYiIHkxPSIzMTkiIHgyPSIzNDYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzUzIiB5MT0iMzE5IiB4Mj0iMzUzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM1OSIgeTE9IjMxOSIgeDI9IjM1OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNjYiIHkxPSIzMTkiIHgyPSIzNjYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzcyIiB5MT0iMzE5IiB4Mj0iMzcyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM3OSIgeTE9IjMxOSIgeDI9IjM3OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzODYiIHkxPSIzMTkiIHgyPSIzODYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzkyIiB5MT0iMzE5IiB4Mj0iMzkyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM5OSIgeTE9IjMxOSIgeDI9IjM5OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MDUiIHkxPSIzMTkiIHgyPSI0MDUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDEyIiB5MT0iMzE5IiB4Mj0iNDEyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQxOCIgeTE9IjMxOSIgeDI9IjQxOCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MjUiIHkxPSIzMTkiIHgyPSI0MjUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDMxIiB5MT0iMzE5IiB4Mj0iNDMxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQzOCIgeTE9IjMxOSIgeDI9IjQzOCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NDQiIHkxPSIzMTkiIHgyPSI0NDQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDUxIiB5MT0iMzE5IiB4Mj0iNDUxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ1NyIgeTE9IjMxOSIgeDI9IjQ1NyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NjQiIHkxPSIzMTkiIHgyPSI0NjQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDcwIiB5MT0iMzE5IiB4Mj0iNDcwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ3NyIgeTE9IjMxOSIgeDI9IjQ3NyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0ODMiIHkxPSIzMTkiIHgyPSI0ODMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDkwIiB5MT0iMzE5IiB4Mj0iNDkwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ5NiIgeTE9IjMxOSIgeDI9IjQ5NiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MDMiIHkxPSIzMTkiIHgyPSI1MDMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTA5IiB5MT0iMzE5IiB4Mj0iNTA5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUxNiIgeTE9IjMxOSIgeDI9IjUxNiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MjIiIHkxPSIzMTkiIHgyPSI1MjIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTI5IiB5MT0iMzE5IiB4Mj0iNTI5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzNSIgeTE9IjMxOSIgeDI9IjUzNSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NDIiIHkxPSIzMTkiIHgyPSI1NDIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTQ4IiB5MT0iMzE5IiB4Mj0iNTQ4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1NSIgeTE9IjMxOSIgeDI9IjU1NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NjEiIHkxPSIzMTkiIHgyPSI1NjEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTY4IiB5MT0iMzE5IiB4Mj0iNTY4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU3NCIgeTE9IjMxOSIgeDI9IjU3NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1ODEiIHkxPSIzMTkiIHgyPSI1ODEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTg4IiB5MT0iMzE5IiB4Mj0iNTg4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU5NCIgeTE9IjMxOSIgeDI9IjU5NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MDEiIHkxPSIzMTkiIHgyPSI2MDEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjA3IiB5MT0iMzE5IiB4Mj0iNjA3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYxNCIgeTE9IjMxOSIgeDI9IjYxNCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MjAiIHkxPSIzMTkiIHgyPSI2MjAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjI3IiB5MT0iMzE5IiB4Mj0iNjI3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYzMyIgeTE9IjMxOSIgeDI9IjYzMyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NDAiIHkxPSIzMTkiIHgyPSI2NDAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjQ2IiB5MT0iMzE5IiB4Mj0iNjQ2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1MyIgeTE9IjMxOSIgeDI9IjY1MyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NTkiIHkxPSIzMTkiIHgyPSI2NTkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjY2IiB5MT0iMzE5IiB4Mj0iNjY2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY3MiIgeTE9IjMxOSIgeDI9IjY3MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NzkiIHkxPSIzMTkiIHgyPSI2NzkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjg1IiB5MT0iMzE5IiB4Mj0iNjg1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxNyIgeDI9IjY4OSIgeTI9IjMxNyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTQiIHgyPSI2ODkiIHkyPSIzMTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzExIiB4Mj0iNjg5IiB5Mj0iMzExIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwOSIgeDI9IjY4OSIgeTI9IjMwOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMDYiIHgyPSI2ODkiIHkyPSIzMDYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzAzIiB4Mj0iNjg5IiB5Mj0iMzAzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwMSIgeDI9IjY4OSIgeTI9IjMwMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTgiIHgyPSI2ODkiIHkyPSIyOTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjk1IiB4Mj0iNjg5IiB5Mj0iMjk1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI5MyIgeDI9IjY4OSIgeTI9IjI5MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTAiIHgyPSI2ODkiIHkyPSIyOTAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjg3IiB4Mj0iNjg5IiB5Mj0iMjg3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI4NSIgeDI9IjY4OSIgeTI9IjI4NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODIiIHgyPSI2ODkiIHkyPSIyODIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjc5IiB4Mj0iNjg5IiB5Mj0iMjc5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3NyIgeDI9IjY4OSIgeTI9IjI3NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzQiIHgyPSI2ODkiIHkyPSIyNzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjcxIiB4Mj0iNjg5IiB5Mj0iMjcxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2OSIgeDI9IjY4OSIgeTI9IjI2OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjYiIHgyPSI2ODkiIHkyPSIyNjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjYzIiB4Mj0iNjg5IiB5Mj0iMjYzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2MSIgeDI9IjY4OSIgeTI9IjI2MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNTgiIHgyPSI2ODkiIHkyPSIyNTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjU1IiB4Mj0iNjg5IiB5Mj0iMjU1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI1MyIgeDI9IjY4OSIgeTI9IjI1MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNTAiIHgyPSI2ODkiIHkyPSIyNTAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQ3IiB4Mj0iNjg5IiB5Mj0iMjQ3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0NCIgeDI9IjY4OSIgeTI9IjI0NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNDIiIHgyPSI2ODkiIHkyPSIyNDIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjM5IiB4Mj0iNjg5IiB5Mj0iMjM5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzNiIgeDI9IjY4OSIgeTI9IjIzNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzQiIHgyPSI2ODkiIHkyPSIyMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjMxIiB4Mj0iNjg5IiB5Mj0iMjMxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIyOCIgeDI9IjY4OSIgeTI9IjIyOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjYiIHgyPSI2ODkiIHkyPSIyMjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjIzIiB4Mj0iNjg5IiB5Mj0iMjIzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIyMCIgeDI9IjY4OSIgeTI9IjIyMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTgiIHgyPSI2ODkiIHkyPSIyMTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjE1IiB4Mj0iNjg5IiB5Mj0iMjE1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxMiIgeDI9IjY4OSIgeTI9IjIxMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTAiIHgyPSI2ODkiIHkyPSIyMTAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjA3IiB4Mj0iNjg5IiB5Mj0iMjA3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwNCIgeDI9IjY4OSIgeTI9IjIwNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDIiIHgyPSI2ODkiIHkyPSIyMDIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTk5IiB4Mj0iNjg5IiB5Mj0iMTk5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE5NiIgeDI9IjY4OSIgeTI9IjE5NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxOTQiIHgyPSI2ODkiIHkyPSIxOTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTkxIiB4Mj0iNjg5IiB5Mj0iMTkxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4OCIgeDI9IjY4OSIgeTI9IjE4OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxODYiIHgyPSI2ODkiIHkyPSIxODYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTgzIiB4Mj0iNjg5IiB5Mj0iMTgzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4MCIgeDI9IjY4OSIgeTI9IjE4MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzgiIHgyPSI2ODkiIHkyPSIxNzgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTc1IiB4Mj0iNjg5IiB5Mj0iMTc1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE3MiIgeDI9IjY4OSIgeTI9IjE3MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjkiIHgyPSI2ODkiIHkyPSIxNjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTY3IiB4Mj0iNjg5IiB5Mj0iMTY3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE2NCIgeDI9IjY4OSIgeTI9IjE2NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjEiIHgyPSI2ODkiIHkyPSIxNjEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTU5IiB4Mj0iNjg5IiB5Mj0iMTU5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1NiIgeDI9IjY4OSIgeTI9IjE1NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTMiIHgyPSI2ODkiIHkyPSIxNTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTUxIiB4Mj0iNjg5IiB5Mj0iMTUxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0OCIgeDI9IjY4OSIgeTI9IjE0OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDUiIHgyPSI2ODkiIHkyPSIxNDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQzIiB4Mj0iNjg5IiB5Mj0iMTQzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0MCIgeDI9IjY4OSIgeTI9IjE0MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzciIHgyPSI2ODkiIHkyPSIxMzciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTM1IiB4Mj0iNjg5IiB5Mj0iMTM1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzMiIgeDI9IjY4OSIgeTI9IjEzMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMjkiIHgyPSI2ODkiIHkyPSIxMjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTI3IiB4Mj0iNjg5IiB5Mj0iMTI3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyNCIgeDI9IjY4OSIgeTI9IjEyNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMjEiIHgyPSI2ODkiIHkyPSIxMjEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTE5IiB4Mj0iNjg5IiB5Mj0iMTE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjExNiIgeDI9IjY4OSIgeTI9IjExNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMTMiIHgyPSI2ODkiIHkyPSIxMTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTExIiB4Mj0iNjg5IiB5Mj0iMTExIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEwOCIgeDI9IjY4OSIgeTI9IjEwOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDUiIHgyPSI2ODkiIHkyPSIxMDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTAzIiB4Mj0iNjg5IiB5Mj0iMTAzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEwMCIgeDI9IjY4OSIgeTI9IjEwMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI5NyIgeDI9IjY4OSIgeTI9Ijk3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijk0IiB4Mj0iNjg5IiB5Mj0iOTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTIiIHgyPSI2ODkiIHkyPSI5MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4OSIgeDI9IjY4OSIgeTI9Ijg5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijg2IiB4Mj0iNjg5IiB5Mj0iODYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODQiIHgyPSI2ODkiIHkyPSI4NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4MSIgeDI9IjY4OSIgeTI9IjgxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijc4IiB4Mj0iNjg5IiB5Mj0iNzgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzYiIHgyPSI2ODkiIHkyPSI3NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI3MyIgeDI9IjY4OSIgeTI9IjczIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjcwIiB4Mj0iNjg5IiB5Mj0iNzAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjgiIHgyPSI2ODkiIHkyPSI2OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2NSIgeDI9IjY4OSIgeTI9IjY1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjYyIiB4Mj0iNjg5IiB5Mj0iNjIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjAiIHgyPSI2ODkiIHkyPSI2MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI1NyIgeDI9IjY4OSIgeTI9IjU3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjU0IiB4Mj0iNjg5IiB5Mj0iNTQiLz4KPHRleHQgeD0iMzAiIHk9IjE4NiIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgdHJhbnNmb3JtPSJyb3RhdGUoMjcwLCAzMCwgMTg2KSI+CklOVCArIGR1ZWxzIHdvbiBwZXIgOTAKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iODYiIHkxPSIzMTkiIHgyPSI4NiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMTgiIHkxPSIzMTkiIHgyPSIxMTgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTUxIiB5MT0iMzE5IiB4Mj0iMTUxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE4NCIgeTE9IjMxOSIgeDI9IjE4NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMTYiIHkxPSIzMTkiIHgyPSIyMTYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjQ5IiB5MT0iMzE5IiB4Mj0iMjQ5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI4MSIgeTE9IjMxOSIgeDI9IjI4MSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMTQiIHkxPSIzMTkiIHgyPSIzMTQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzQ2IiB5MT0iMzE5IiB4Mj0iMzQ2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM3OSIgeTE9IjMxOSIgeDI9IjM3OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MTIiIHkxPSIzMTkiIHgyPSI0MTIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDQ0IiB5MT0iMzE5IiB4Mj0iNDQ0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ3NyIgeTE9IjMxOSIgeDI9IjQ3NyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MDkiIHkxPSIzMTkiIHgyPSI1MDkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTQyIiB5MT0iMzE5IiB4Mj0iNTQyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU3NCIgeTE9IjMxOSIgeDI9IjU3NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MDciIHkxPSIzMTkiIHgyPSI2MDciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjQwIiB5MT0iMzE5IiB4Mj0iNjQwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY3MiIgeTE9IjMxOSIgeDI9IjY3MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxOSIgeDI9IjY4OSIgeTI9IjMxOSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTMiIHgyPSI2ODkiIHkyPSIyOTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjY2IiB4Mj0iNjg5IiB5Mj0iMjY2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzOSIgeDI9IjY4OSIgeTI9IjIzOSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTIiIHgyPSI2ODkiIHkyPSIyMTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTg2IiB4Mj0iNjg5IiB5Mj0iMTg2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1OSIgeDI9IjY4OSIgeTI9IjE1OSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzIiIHgyPSI2ODkiIHkyPSIxMzIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTA1IiB4Mj0iNjg5IiB5Mj0iMTA1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijc4IiB4Mj0iNjg5IiB5Mj0iNzgiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY5LDUyIDY5LDMxOSAiLz4KPHRleHQgeD0iNjAiIHk9IjMxOSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDMxOSA2OSwzMTkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyOTMiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwyOTMgNjksMjkzICIvPgo8dGV4dCB4PSI2MCIgeT0iMjY2IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoxLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjY2IDY5LDI2NiAiLz4KPHRleHQgeD0iNjAiIHk9IjIzOSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMS41CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDIzOSA2OSwyMzkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyMTIiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwyMTIgNjksMjEyICIvPgo8dGV4dCB4PSI2MCIgeT0iMTg2IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyLjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMTg2IDY5LDE4NiAiLz4KPHRleHQgeD0iNjAiIHk9IjE1OSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMy4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDE1OSA2OSwxNTkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxMzIiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjMuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxMzIgNjksMTMyICIvPgo8dGV4dCB4PSI2MCIgeT0iMTA1IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgo0LjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMTA1IDY5LDEwNSAiLz4KPHRleHQgeD0iNjAiIHk9Ijc4IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgo0LjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsNzggNjksNzggIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI3MCwzMjAgNjg5LDMyMCAiLz4KPHRleHQgeD0iODYiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkFuZHJlYSBCYXJ6YWdsaQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI4NiwzMjAgODYsMzI1ICIvPgo8dGV4dCB4PSIxMTgiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkFzaGxleSBDb2xlCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjExOCwzMjAgMTE4LDMyNSAiLz4KPHRleHQgeD0iMTUxIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpCcmFuaXNsYXYgSXZhbm92acSHCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjE1MSwzMjAgMTUxLDMyNSAiLz4KPHRleHQgeD0iMTg0IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpDYXJsZXMgUHV5b2wKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTg0LDMyMCAxODQsMzI1ICIvPgo8dGV4dCB4PSIyMTYiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkRhbmllbCBBbHZlcwo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIyMTYsMzIwIDIxNiwzMjUgIi8+Cjx0ZXh0IHg9IjI0OSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KRmFiaW8gQ2FubmF2YXJvCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjI0OSwzMjAgMjQ5LDMyNSAiLz4KPHRleHQgeD0iMjgxIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpHYXJ5IE5ldmlsbGUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMjgxLDMyMCAyODEsMzI1ICIvPgo8dGV4dCB4PSIzMTQiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkdlcmFyZCBQaXF1w6kKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMzE0LDMyMCAzMTQsMzI1ICIvPgo8dGV4dCB4PSIzNDYiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+Ckdpb3JnaW8gQ2hpZWxsaW5pCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM0NiwzMjAgMzQ2LDMyNSAiLz4KPHRleHQgeD0iMzc5IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpKYXZpZXIgTWFzY2hlcmFubwo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIzNzksMzIwIDM3OSwzMjUgIi8+Cjx0ZXh0IHg9IjQxMiIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KSmF2aWVyIFphbmV0dGkKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDEyLDMyMCA0MTIsMzI1ICIvPgo8dGV4dCB4PSI0NDQiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkpvcmRpIEFsYmEKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDQ0LDMyMCA0NDQsMzI1ICIvPgo8dGV4dCB4PSI0NzciIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CktvbG8gVG91csOpCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjQ3NywzMjAgNDc3LDMyNSAiLz4KPHRleHQgeD0iNTA5IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpMZW9uYXJkbyBCb251Y2NpCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjUwOSwzMjAgNTA5LDMyNSAiLz4KPHRleHQgeD0iNTQyIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpNYXJjZWxvCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU0MiwzMjAgNTQyLDMyNSAiLz4KPHRleHQgeD0iNTc0IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpNYXRzIEh1bW1lbHMKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTc0LDMyMCA1NzQsMzI1ICIvPgo8dGV4dCB4PSI2MDciIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+ClBlcGUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjA3LDMyMCA2MDcsMzI1ICIvPgo8dGV4dCB4PSI2NDAiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+ClBoaWxpcHAgTGFobQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NDAsMzIwIDY0MCwzMjUgIi8+Cjx0ZXh0IHg9IjY3MiIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KVGhpYWdvIFNpbHZhCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY3MiwzMjAgNjcyLDMyNSAiLz4KPHJlY3QgeD0iNzYiIHk9IjIyNSIgd2lkdGg9IjkiIGhlaWdodD0iOTQiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI4NiIgeT0iMTk4IiB3aWR0aD0iMTAiIGhlaWdodD0iMTIxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMTA5IiB5PSIxOTkiIHdpZHRoPSI5IiBoZWlnaHQ9IjEyMCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjExOSIgeT0iMjAxIiB3aWR0aD0iOSIgaGVpZ2h0PSIxMTgiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIxNDEiIHk9IjE2NyIgd2lkdGg9IjkiIGhlaWdodD0iMTUyIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMTUyIiB5PSIxODUiIHdpZHRoPSI5IiBoZWlnaHQ9IjEzNCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjE3NCIgeT0iMTgwIiB3aWR0aD0iOSIgaGVpZ2h0PSIxMzkiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIxODQiIHk9IjE3MCIgd2lkdGg9IjkiIGhlaWdodD0iMTQ5IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMjA2IiB5PSIxMzkiIHdpZHRoPSI5IiBoZWlnaHQ9IjE4MCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjIxNyIgeT0iMTcxIiB3aWR0aD0iOSIgaGVpZ2h0PSIxNDgiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIyMzkiIHk9Ijg3IiB3aWR0aD0iOSIgaGVpZ2h0PSIyMzIiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIyNDkiIHk9IjE3MSIgd2lkdGg9IjkiIGhlaWdodD0iMTQ4IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMjcxIiB5PSIzMDAiIHdpZHRoPSIxMCIgaGVpZ2h0PSIxOSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjI4MiIgeT0iMjAyIiB3aWR0aD0iOSIgaGVpZ2h0PSIxMTciIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIzMDQiIHk9IjIxMCIgd2lkdGg9IjkiIGhlaWdodD0iMTA5IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMzE0IiB5PSIxNzQiIHdpZHRoPSIxMCIgaGVpZ2h0PSIxNDUiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIzMzciIHk9IjE5MiIgd2lkdGg9IjkiIGhlaWdodD0iMTI3IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMzQ3IiB5PSIxOTQiIHdpZHRoPSI5IiBoZWlnaHQ9IjEyNSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjM2OSIgeT0iMTM5IiB3aWR0aD0iOSIgaGVpZ2h0PSIxODAiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIzODAiIHk9IjE2OCIgd2lkdGg9IjkiIGhlaWdodD0iMTUxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNDAyIiB5PSIzMTkiIHdpZHRoPSI5IiBoZWlnaHQ9IjAiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI0MTIiIHk9IjIxOSIgd2lkdGg9IjkiIGhlaWdodD0iMTAwIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNDM0IiB5PSIxODciIHdpZHRoPSIxMCIgaGVpZ2h0PSIxMzIiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI0NDUiIHk9IjE3NCIgd2lkdGg9IjkiIGhlaWdodD0iMTQ1IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNDY3IiB5PSIxOTIiIHdpZHRoPSI5IiBoZWlnaHQ9IjEyNyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjQ3NyIgeT0iMTk4IiB3aWR0aD0iMTAiIGhlaWdodD0iMTIxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNTAwIiB5PSIyMDgiIHdpZHRoPSI5IiBoZWlnaHQ9IjExMSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjUxMCIgeT0iMTk1IiB3aWR0aD0iOSIgaGVpZ2h0PSIxMjQiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI1MzIiIHk9IjE0MiIgd2lkdGg9IjkiIGhlaWdodD0iMTc3IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNTQzIiB5PSIxNjAiIHdpZHRoPSI5IiBoZWlnaHQ9IjE1OSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjU2NSIgeT0iMTA3IiB3aWR0aD0iOSIgaGVpZ2h0PSIyMTIiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI1NzUiIHk9IjE5NCIgd2lkdGg9IjkiIGhlaWdodD0iMTI1IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNTk3IiB5PSIxNjIiIHdpZHRoPSI5IiBoZWlnaHQ9IjE1NyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjYwOCIgeT0iMTczIiB3aWR0aD0iOSIgaGVpZ2h0PSIxNDYiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI2MzAiIHk9IjE0OCIgd2lkdGg9IjkiIGhlaWdodD0iMTcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNjQwIiB5PSIxOTQiIHdpZHRoPSI5IiBoZWlnaHQ9IjEyNSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjY2MiIgeT0iMTc2IiB3aWR0aD0iMTAiIGhlaWdodD0iMTQzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNjczIiB5PSIxODIiIHdpZHRoPSI5IiBoZWlnaHQ9IjEzNyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+Cjwvc3ZnPg==)

### Javier Mascherano: defensive output by season

```rust

// ---- Javier Mascherano: defensive actions per 90 by season ----
use plotters::prelude::*;

let pname = "Javier Mascherano";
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
        .caption("Javier Mascherano: interceptions + duels won per 90 by season", ("sans-serif", 18))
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
Carles Puyol i Saforcada -> player_id 12420
Gerard Piqué Bernabéu -> player_id 11801
Javier Aldemar Zanetti -> player_id 16421
Mats Hummels -> player_id 16479
Jordi Alba Ramos -> player_id 11805
Daniel Alves da Silva -> player_id 12421
Javier Alejandro Mascherano -> player_id 11928
Kolo Habib Touré -> player_id 17209
Branislav Ivanović -> player_id 17116
Thiago Emiliano da Silva -> player_id 19357
Marcelo Vieira da Silva Júnior -> player_id 11859
Philipp Lahm -> player_id 16423
Ashley Cole -> player_id 16459
Gary Neville -> player_id 16639
Andrea Barzagli -> player_id 14667
Fabio Cannavaro -> player_id 13610
Giorgio Chiellini -> player_id 14665
Leonardo Bonucci -> player_id 14661
Kléper Laveran Lima Ferreira -> player_id 12364
player-match rows for the three players: 1739
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 1552 | bench-listed rows skipped: 187 | unresolved matches: 0
  Carles Puyol i Saforcada: 0 appearances
  Gerard Piqué Bernabéu: 0 appearances
  Javier Aldemar Zanetti: 0 appearances
  Mats Hummels: 11 appearances
  Jordi Alba Ramos: 0 appearances
  Daniel Alves da Silva: 0 appearances
  Javier Alejandro Mascherano: 0 appearances
  Kolo Habib Touré: 0 appearances
  Branislav Ivanović: 35 appearances
  Thiago Emiliano da Silva: 0 appearances
  Marcelo Vieira da Silva Júnior: 0 appearances
  Philipp Lahm: 5 appearances
  Ashley Cole: 33 appearances
  Gary Neville: 3 appearances
  Andrea Barzagli: 33 appearances
  Fabio Cannavaro: 3 appearances
  Giorgio Chiellini: 31 appearances
  Leonardo Bonucci: 46 appearances
  Kléper Laveran Lima Ferreira: 0 appearances
defender-position players in master table: 2892
league-season defender pools: 80
```

| player             | apps | 90s | goals | assists | G+A /90 | interceptions /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | clean sheets | GA  |
| ------------------ | ---- | --- | ----- | ------- | ------- | ----------------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | ------------ | --- |
| Andrea Barzagli    | 33   | 30  | 1     | 0       | 0.03    | 1.0               | 0.8           | 56.1       | 87.9       | 67.2       | 0.37      | 0.0         | 18           | 22  |
| Ashley Cole        | 33   | 32  | 1     | 3       | 0.13    | 1.1               | 1.2           | 50.7       | 85.4       | 60.0       | 1.04      | 1.0         | 12           | 24  |
| Branislav Ivanović | 35   | 33  | 2     | 2       | 0.12    | 1.4               | 1.4           | 62.3       | 80.9       | 50.1       | 1.23      | 0.0         | 9            | 48  |
| Carles Puyol       | 177  | 155 | 10    | 3       | 0.08    | 1.1               | 1.5           | 63.5       | 89.6       | 58.8       | 1.03      | 3.0         | 79           | 145 |
| Daniel Alves       | 222  | 202 | 15    | 59      | 0.37    | 1.0               | 2.3           | 65.6       | 82.9       | 88.4       | 2.27      | 8.0         | 101          | 181 |
| Fabio Cannavaro    | 3    | 3   | 0     | 0       | 0.00    | 1.7               | 2.7           | 88.9       | 78.0       | 19.7       | 1.67      | 0.0         | 1            | 8   |
| Gary Neville       | 3    | 3   | 0     | 0       | 0.00    | 0.0               | 0.4           | 50.0       | 75.2       | 78.1       | 2.23      | 0.0         | 1            | 3   |
| Gerard Piqué       | 333  | 310 | 25    | 4       | 0.09    | 1.1               | 1.0           | 60.3       | 90.5       | 69.2       | 0.92      | 22.0        | 140          | 284 |
| Giorgio Chiellini  | 31   | 26  | 1     | 0       | 0.04    | 1.5               | 0.8           | 48.9       | 86.9       | 68.9       | 1.46      | 1.0         | 15           | 25  |
| Javier Mascherano  | 181  | 159 | 1     | 2       | 0.02    | 1.4               | 2.0           | 63.2       | 90.7       | 75.8       | 1.43      | 6.1         | 77           | 153 |
| Javier Zanetti     | 1    | 1   | 0     | 0       | 0.00    | 0.0               | 0.0           | 0.0        | 87.5       | 21.2       | 1.32      | 0.0         | 1            | 0   |
| Jordi Alba         | 247  | 233 | 13    | 43      | 0.24    | 1.5               | 0.9           | 61.7       | 86.6       | 84.8       | 0.98      | 25.2        | 107          | 220 |
| Kolo Touré         | 48   | 44  | 2     | 1       | 0.07    | 1.2               | 1.2           | 55.4       | 80.5       | 45.1       | 1.04      | 0.0         | 18           | 39  |
| Leonardo Bonucci   | 46   | 41  | 6     | 1       | 0.17    | 1.4               | 0.7           | 55.1       | 86.6       | 70.1       | 1.01      | 3.0         | 23           | 35  |
| Marcelo            | 54   | 51  | 3     | 7       | 0.20    | 1.9               | 1.4           | 63.1       | 80.8       | 66.2       | 0.84      | 3.0         | 14           | 71  |
| Mats Hummels       | 11   | 10  | 0     | 0       | 0.00    | 1.9               | 2.0           | 61.8       | 86.4       | 67.0       | 0.78      | 0.0         | 2            | 14  |
| Pepe               | 50   | 47  | 4     | 1       | 0.11    | 1.7               | 1.2           | 70.7       | 86.0       | 57.7       | 1.17      | 3.0         | 12           | 63  |
| Philipp Lahm       | 5    | 5   | 1     | 0       | 0.20    | 1.2               | 2.0           | 62.5       | 87.4       | 78.0       | 0.60      | 0.0         | 2            | 4   |
| Thiago Silva       | 39   | 37  | 2     | 1       | 0.08    | 1.7               | 1.0           | 56.5       | 94.0       | 84.5       | 0.77      | 0.0         | 21           | 22  |

| date       | competition | opponent            | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | ------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2007-05-23 | Europe      | A Milan             | 1-2   | L   | 77   | 1   | 6-1       | 82.1   | 1     | 0   |     |
| 2010-09-11 | La Liga     | H Hercules          | 0-2   | L   | 45   | 0   | 1-0       | 93.9   | 3     | 0   |     |
| 2010-09-19 | La Liga     | A Atlético Madrid   | 2-1   | W   | 91   | 0   | 0-0       | 0.0    | 1     | 0   |     |
| 2010-10-03 | La Liga     | H Mallorca          | 1-1   | D   | 89   | 0   | 1-3       | 95.0   | 1     | 0   |     |
| 2010-11-07 | La Liga     | A Getafe            | 3-1   | W   | 90   | 1   | 4-2       | 88.9   | 1     | 0   |     |
| 2010-11-20 | La Liga     | A Almeria           | 8-0   | W   | 90   | 0   | 3-2       | 98.1   | 1     | 0   | CS  |
| 2010-12-12 | La Liga     | H Real Sociedad     | 5-0   | W   | 51   | 1   | 2-0       | 94.1   | 3     | 0   | CS  |
| 2011-01-08 | La Liga     | A La Coruna         | 4-0   | W   | 90   | 2   | 3-4       | 95.5   | 3     | 0   | CS  |
| 2011-02-12 | La Liga     | A Sporting Gijón    | 1-1   | D   | 90   | 0   | 4-1       | 90.2   | 3     | 0   |     |
| 2011-02-20 | La Liga     | H Athletic Club     | 2-1   | W   | 64   | 2   | 6-0       | 89.2   | 2     | 0   |     |
| 2011-03-02 | La Liga     | A Valencia          | 1-0   | W   | 62   | 1   | 7-3       | 82.5   | 0     | 0   | CS  |
| 2011-03-05 | La Liga     | H Real Zaragoza     | 1-0   | W   | 90   | 6   | 5-1       | 91.2   | 0     | 0   | CS  |
| 2011-03-19 | La Liga     | H Getafe            | 2-1   | W   | 90   | 3   | 0-1       | 92.0   | 6     | 0   |     |
| 2011-04-02 | La Liga     | A Villarreal        | 1-0   | W   | 15   | 2   | 1-4       | 96.6   | 1     | 0   | CS  |
| 2011-04-09 | La Liga     | H Almeria           | 3-1   | W   | 53   | 0   | 0-1       | 93.8   | 2     | 0   |     |
| 2011-04-23 | La Liga     | H Osasuna           | 2-0   | W   | 90   | 0   | 5-3       | 90.9   | 0     | 0   | CS  |
| 2011-05-08 | La Liga     | H Espanyol          | 2-0   | W   | 90   | 1   | 2-0       | 89.6   | 2     | 0   | CS  |
| 2011-05-11 | La Liga     | A Levante           | 1-1   | D   | 90   | 0   | 0-0       | 91.4   | 2     | 0   |     |
| 2011-05-28 | Europe      | H Manchester United | 3-1   | W   | 89   | 3   | 1-1       | 85.5   | 0     | 0   |     |
| 2011-08-29 | La Liga     | H Villarreal        | 5-0   | W   | 90   | 1   | 1-1       | 92.9   | 3     | 0   | CS  |
| 2011-09-17 | La Liga     | H Osasuna           | 8-0   | W   | 55   | 2   | 2-1       | 95.8   | 0     | 0   | CS  |
| 2011-09-21 | La Liga     | A Valencia          | 2-2   | D   | 62   | 5   | 3-1       | 86.6   | 1     | 0   |     |
| 2011-09-24 | La Liga     | H Atlético Madrid   | 5-0   | W   | 53   | 2   | 1-0       | 96.4   | 3     | 0   | CS  |
| 2011-10-02 | La Liga     | A Sporting Gijón    | 1-0   | W   | 90   | 0   | 5-2       | 90.9   | 0     | 0   | CS  |
| 2011-10-22 | La Liga     | H Sevilla           | 0-0   | D   | 90   | 1   | 2-2       | 96.0   | 2     | 1   | CS  |
| 2011-10-25 | La Liga     | A Granada           | 1-0   | W   | 90   | 1   | 1-1       | 95.9   | 0     | 0   | CS  |
| 2011-10-29 | La Liga     | H Mallorca          | 5-0   | W   | 60   | 2   | 2-2       | 90.8   | 3     | 0   | CS  |
| 2011-11-06 | La Liga     | A Athletic Club     | 2-2   | D   | 81   | 1   | 4-1       | 83.8   | 2     | 0   |     |
| 2011-11-29 | La Liga     | H Rayo Vallecano    | 4-0   | W   | 90   | 1   | 3-6       | 81.0   | 0     | 0   | CS  |
| 2011-12-03 | La Liga     | H Levante           | 5-0   | W   | 36   | 0   | 3-2       | 90.0   | 0     | 0   | CS  |
| 2012-01-15 | La Liga     | H Real Betis        | 4-2   | W   | 90   | 0   | 2-3       | 92.3   | 0     | 0   |     |
| 2012-01-22 | La Liga     | A Malaga            | 4-1   | W   | 90   | 1   | 0-1       | 94.2   | 1     | 0   |     |
| 2012-01-28 | La Liga     | A Villarreal        | 0-0   | D   | 59   | 1   | 1-0       | 90.7   | 2     | 0   | CS  |
| 2012-02-04 | La Liga     | H Real Sociedad     | 2-1   | W   | 83   | 6   | 4-1       | 91.9   | 0     | 0   |     |
| 2012-02-11 | La Liga     | A Osasuna           | 2-3   | L   | 70   | 4   | 1-1       | 82.9   | 0     | 1   |     |
| 2012-02-26 | La Liga     | A Atlético Madrid   | 2-1   | W   | 90   | 0   | 5-1       | 91.7   | 1     | 0   |     |
| 2012-03-11 | La Liga     | A Racing Santander  | 2-0   | W   | 77   | 2   | 2-1       | 90.9   | 0     | 0   | CS  |
| 2012-03-17 | La Liga     | A Sevilla           | 2-0   | W   | 90   | 2   | 2-3       | 85.5   | 1     | 0   | CS  |
| 2012-03-20 | La Liga     | H Granada           | 5-3   | W   | 45   | 0   | 0-0       | 94.4   | 2     | 1   |     |
| 2012-03-24 | La Liga     | A Mallorca          | 2-0   | W   | 59   | 1   | 3-0       | 79.7   | 0     | 0   | CS  |
| 2012-03-31 | La Liga     | H Athletic Club     | 2-0   | W   | 90   | 1   | 3-0       | 82.1   | 1     | 0   | CS  |
| 2012-04-07 | La Liga     | A Real Zaragoza     | 4-1   | W   | 90   | 1   | 1-1       | 90.5   | 0     | 0   |     |
| 2012-04-10 | La Liga     | H Getafe            | 4-0   | W   | 83   | 0   | 2-0       | 91.4   | 0     | 0   | CS  |
| 2012-04-14 | La Liga     | A Levante           | 2-1   | W   | 75   | 1   | 3-1       | 88.4   | 2     | 0   |     |
| 2012-04-21 | La Liga     | H Real Madrid       | 1-2   | L   | 90   | 1   | 1-1       | 87.1   | 1     | 0   |     |
| 2012-04-29 | La Liga     | A Rayo Vallecano    | 7-0   | W   | 90   | 0   | 2-0       | 86.9   | 0     | 0   | CS  |
| 2012-05-02 | La Liga     | H Malaga            | 4-1   | W   | 90   | 3   | 3-1       | 86.8   | 1     | 0   |     |
| 2012-05-05 | La Liga     | H Espanyol          | 4-0   | W   | 90   | 1   | 1-3       | 88.2   | 5     | 0   | CS  |
| 2012-05-12 | La Liga     | A Real Betis        | 2-2   | D   | 90   | 0   | 2-4       | 97.9   | 1     | 0   |     |
| 2012-08-19 | La Liga     | H Real Sociedad     | 5-1   | W   | 90   | 2   | 0-0       | 91.2   | 1     | 0   |     |
| 2012-09-02 | La Liga     | H Valencia          | 1-0   | W   | 90   | 1   | 1-1       | 88.6   | 2     | 0   | CS  |
| 2012-09-22 | La Liga     | H Granada           | 2-0   | W   | 90   | 0   | 1-4       | 92.8   | 1     | 0   | CS  |
| 2012-09-29 | La Liga     | A Sevilla           | 3-2   | W   | 78   | 1   | 1-1       | 84.6   | 1     | 0   |     |
| 2012-10-07 | La Liga     | H Real Madrid       | 2-2   | D   | 90   | 0   | 0-3       | 89.3   | 2     | 0   |     |
| 2012-10-20 | La Liga     | A La Coruna         | 5-4   | W   | 53   | 0   | 0-0       | 97.6   | 4     | 0   |     |
| 2012-11-03 | La Liga     | H Celta Vigo        | 3-1   | W   | 90   | 2   | 1-0       | 96.2   | 4     | 0   |     |
| 2012-11-11 | La Liga     | A Mallorca          | 4-2   | W   | 83   | 0   | 0-0       | 93.2   | 2     | 0   |     |
| 2012-12-01 | La Liga     | H Athletic Club     | 5-1   | W   | 90   | 2   | 0-1       | 85.9   | 0     | 0   |     |
| 2012-12-22 | La Liga     | A Real Valladolid   | 3-1   | W   | 90   | 2   | 1-2       | 89.2   | 0     | 0   |     |
| 2013-01-13 | La Liga     | A Malaga            | 3-1   | W   | 90   | 2   | 1-1       | 93.1   | 2     | 0   |     |
| 2013-01-19 | La Liga     | A Real Sociedad     | 2-3   | L   | 64   | 1   | 2-1       | 90.3   | 0     | 0   |     |
| 2013-01-27 | La Liga     | H Osasuna           | 5-1   | W   | 90   | 0   | 4-0       | 94.4   | 0     | 0   |     |
| 2013-02-03 | La Liga     | A Valencia          | 1-1   | D   | 54   | 0   | 1-0       | 83.3   | 2     | 0   |     |
| 2013-02-16 | La Liga     | A Granada           | 2-1   | W   | 37   | 0   | 2-0       | 88.9   | 0     | 0   |     |
| 2013-02-23 | La Liga     | H Sevilla           | 2-1   | W   | 90   | 1   | 0-1       | 88.4   | 3     | 0   |     |
| 2013-03-02 | La Liga     | A Real Madrid       | 1-2   | L   | 90   | 0   | 2-2       | 90.5   | 1     | 0   |     |
| 2013-03-09 | La Liga     | H La Coruna         | 2-0   | W   | 90   | 2   | 3-2       | 92.6   | 0     | 0   | CS  |
| 2013-03-17 | La Liga     | H Rayo Vallecano    | 3-1   | W   | 90   | 4   | 1-0       | 85.2   | 1     | 0   |     |
| 2013-08-18 | La Liga     | H Levante           | 7-0   | W   | 90   | 1   | 2-2       | 93.7   | 1     | 0   | CS  |
| 2013-09-01 | La Liga     | A Valencia          | 3-2   | W   | 90   | 0   | 0-1       | 80.9   | 0     | 0   |     |
| 2013-09-14 | La Liga     | H Sevilla           | 3-2   | W   | 90   | 2   | 6-3       | 88.7   | 1     | 0   |     |
| 2013-09-21 | La Liga     | A Rayo Vallecano    | 4-0   | W   | 90   | 0   | 3-0       | 72.2   | 1     | 0   | CS  |
| 2013-09-24 | La Liga     | H Real Sociedad     | 4-1   | W   | 34   | 1   | 0-0       | 86.2   | 0     | 0   |     |
| 2013-10-26 | La Liga     | H Real Madrid       | 2-1   | W   | 1    | 1   | 2-1       | 75.8   | 1     | 0   |     |
| 2013-11-01 | La Liga     | H Espanyol          | 1-0   | W   | 88   | 3   | 2-1       | 90.0   | 2     | 0   | CS  |
| 2014-01-11 | La Liga     | A Atlético Madrid   | 0-0   | D   | 90   | 0   | 3-3       | 89.6   | 1     | 0   | CS  |
| 2014-01-19 | La Liga     | A Levante           | 1-1   | D   | 90   | 1   | 1-0       | 88.0   | 1     | 0   |     |
| 2014-01-26 | La Liga     | H Malaga            | 3-0   | W   | 90   | 3   | 4-1       | 94.7   | 1     | 0   | CS  |
| 2014-02-01 | La Liga     | H Valencia          | 2-3   | L   | 90   | 0   | 1-1       | 92.2   | 2     | 0   |     |
| 2014-03-02 | La Liga     | H Almeria           | 4-1   | W   | 90   | 1   | 1-0       | 94.2   | 3     | 0   |     |
| 2014-03-08 | La Liga     | A Real Valladolid   | 0-1   | L   | 90   | 1   | 2-1       | 88.5   | 0     | 0   |     |
| 2014-03-16 | La Liga     | H Osasuna           | 7-0   | W   | 81   | 0   | 2-0       | 88.9   | 2     | 0   | CS  |
| 2014-03-23 | La Liga     | A Real Madrid       | 4-3   | W   | 90   | 0   | 1-0       | 83.8   | 4     | 0   |     |
| 2014-03-26 | La Liga     | H Celta Vigo        | 3-0   | W   | 53   | 0   | 1-2       | 95.2   | 1     | 0   | CS  |
| 2014-03-29 | La Liga     | A Espanyol          | 1-0   | W   | 23   | 0   | 2-1       | 87.2   | 0     | 0   | CS  |
| 2014-04-05 | La Liga     | H Real Betis        | 3-1   | W   | 90   | 2   | 0-1       | 89.6   | 2     | 0   |     |
| 2014-04-12 | La Liga     | A Granada           | 0-1   | L   | 90   | 0   | 1-1       | 91.7   | 1     | 0   |     |
| 2014-04-20 | La Liga     | H Athletic Club     | 2-1   | W   | 90   | 4   | 1-0       | 72.9   | 0     | 0   |     |
| 2014-04-27 | La Liga     | A Villarreal        | 3-2   | W   | 90   | 0   | 0-1       | 92.9   | 3     | 0   |     |
| 2014-05-03 | La Liga     | H Getafe            | 2-2   | D   | 65   | 1   | 1-1       | 96.9   | 1     | 0   |     |
| 2014-05-11 | La Liga     | A Elche             | 0-0   | D   | 90   | 1   | 1-1       | 94.4   | 2     | 0   | CS  |
| 2014-05-17 | La Liga     | H Atlético Madrid   | 1-1   | D   | 90   | 2   | 5-1       | 84.4   | 1     | 0   |     |
| 2014-08-24 | La Liga     | H Elche             | 3-0   | W   | 47   | 0   | 2-0       | 97.6   | 1     | 0   | CS  |
| 2014-09-13 | La Liga     | H Athletic Club     | 2-0   | W   | 45   | 1   | 2-1       | 87.2   | 0     | 0   | CS  |
| 2014-09-21 | La Liga     | A Levante           | 5-0   | W   | 90   | 0   | 1-0       | 100.0  | 1     | 0   | CS  |
| 2014-09-27 | La Liga     | H Granada           | 6-0   | W   | 66   | 2   | 4-2       | 90.7   | 2     | 0   | CS  |
| 2014-10-18 | La Liga     | H Eibar             | 3-0   | W   | 90   | 2   | 2-1       | 95.9   | 2     | 0   | CS  |
| 2014-10-25 | La Liga     | A Real Madrid       | 1-3   | L   | 90   | 2   | 5-0       | 96.1   | 1     | 0   |     |
| 2014-11-01 | La Liga     | H Celta Vigo        | 0-1   | L   | 90   | 0   | 3-0       | 77.4   | 2     | 0   |     |
| 2014-11-08 | La Liga     | A Almeria           | 2-1   | W   | 90   | 2   | 3-1       | 93.1   | 0     | 0   |     |
| 2014-11-30 | La Liga     | A Valencia          | 1-0   | W   | 68   | 0   | 3-0       | 91.3   | 1     | 0   | CS  |
| 2014-12-07 | La Liga     | H Espanyol          | 5-1   | W   | 82   | 1   | 2-2       | 94.9   | 2     | 0   |     |
| 2014-12-20 | La Liga     | H Cordoba           | 5-0   | W   | 90   | 0   | 3-3       | 95.1   | 1     | 0   | CS  |
| 2015-01-04 | La Liga     | A Real Sociedad     | 0-1   | L   | 69   | 1   | 2-2       | 95.3   | 1     | 0   |     |
| 2015-01-11 | La Liga     | H Atlético Madrid   | 3-1   | W   | 90   | 0   | 1-1       | 92.8   | 3     | 0   |     |
| 2015-01-18 | La Liga     | A La Coruna         | 4-0   | W   | 65   | 3   | 0-1       | 83.1   | 0     | 0   | CS  |
| 2015-01-24 | La Liga     | A Elche             | 6-0   | W   | 69   | 2   | 3-1       | 91.6   | 2     | 0   | CS  |
| 2015-02-01 | La Liga     | H Villarreal        | 3-2   | W   | 70   | 1   | 1-2       | 92.7   | 0     | 0   |     |
| 2015-02-15 | La Liga     | H Levante           | 5-0   | W   | 90   | 3   | 0-0       | 95.0   | 0     | 0   | CS  |
| 2015-02-21 | La Liga     | H Malaga            | 0-1   | L   | 78   | 0   | 1-0       | 92.3   | 0     | 0   |     |
| 2015-02-28 | La Liga     | A Granada           | 3-1   | W   | 74   | 1   | 2-2       | 82.0   | 2     | 0   |     |
| 2015-03-08 | La Liga     | H Rayo Vallecano    | 6-1   | W   | 59   | 0   | 0-0       | 78.3   | 1     | 0   |     |
| 2015-03-22 | La Liga     | H Real Madrid       | 2-1   | W   | 90   | 0   | 0-0       | 95.5   | 2     | 0   |     |
| 2015-04-08 | La Liga     | H Almeria           | 4-0   | W   | 90   | 0   | 1-0       | 98.5   | 1     | 0   | CS  |
| 2015-04-18 | La Liga     | H Valencia          | 2-0   | W   | 45   | 0   | 3-2       | 84.6   | 1     | 0   | CS  |
| 2015-04-25 | La Liga     | A Espanyol          | 2-0   | W   | 90   | 0   | 3-0       | 84.6   | 2     | 0   | CS  |
| 2015-05-02 | La Liga     | A Cordoba           | 8-0   | W   | 61   | 0   | 0-1       | 93.7   | 0     | 0   | CS  |
| 2015-05-09 | La Liga     | H Real Sociedad     | 2-0   | W   | 61   | 1   | 2-0       | 88.3   | 1     | 0   | CS  |
| 2015-05-17 | La Liga     | A Atlético Madrid   | 1-0   | W   | 90   | 0   | 1-1       | 88.3   | 0     | 0   | CS  |
| 2015-06-06 | Europe      | A Juventus          | 3-1   | W   | 91   | 1   | 1-1       | 87.0   | 0     | 0   |     |
| 2015-08-23 | La Liga     | A Athletic Club     | 1-0   | W   | 67   | 0   | 2-0       | 86.0   | 1     | 0   | CS  |
| 2015-08-29 | La Liga     | H Malaga            | 1-0   | W   | 90   | 1   | 2-1       | 89.7   | 0     | 0   | CS  |
| 2015-09-12 | La Liga     | A Atlético Madrid   | 2-1   | W   | 90   | 1   | 1-0       | 94.6   | 0     | 0   |     |
| 2015-09-20 | La Liga     | H Levante           | 4-1   | W   | 90   | 0   | 1-1       | 98.6   | 2     | 0   |     |
| 2015-09-23 | La Liga     | A Celta Vigo        | 1-4   | L   | 90   | 1   | 3-0       | 81.8   | 1     | 0   |     |
| 2015-09-26 | La Liga     | H Las Palmas        | 2-1   | W   | 90   | 4   | 2-3       | 96.4   | 3     | 0   |     |
| 2015-10-03 | La Liga     | A Sevilla           | 1-2   | L   | 62   | 4   | 2-1       | 93.5   | 0     | 0   |     |
| 2015-10-25 | La Liga     | H Eibar             | 3-1   | W   | 90   | 1   | 4-2       | 87.7   | 1     | 0   |     |
| 2015-11-21 | La Liga     | A Real Madrid       | 4-0   | W   | 27   | 0   | 0-0       | 95.0   | 1     | 0   | CS  |
| 2015-11-28 | La Liga     | H Real Sociedad     | 4-0   | W   | 68   | 2   | 1-0       | 95.7   | 2     | 0   | CS  |
| 2015-12-05 | La Liga     | A Valencia          | 1-1   | D   | 15   | 1   | 0-0       | 94.8   | 1     | 0   |     |
| 2015-12-12 | La Liga     | H La Coruna         | 2-2   | D   | 90   | 1   | 1-0       | 92.6   | 1     | 0   |     |
| 2015-12-30 | La Liga     | H Real Betis        | 4-0   | W   | 56   | 0   | 0-0       | 91.5   | 1     | 0   | CS  |
| 2016-01-02 | La Liga     | A Espanyol          | 0-0   | D   | 90   | 0   | 1-0       | 91.5   | 1     | 1   | CS  |
| 2016-01-17 | La Liga     | H Athletic Club     | 6-0   | W   | 70   | 1   | 2-0       | 90.4   | 1     | 0   | CS  |
| 2016-01-23 | La Liga     | A Malaga            | 2-1   | W   | 90   | 0   | 1-1       | 84.4   | 0     | 0   |     |
| 2016-01-30 | La Liga     | H Atlético Madrid   | 2-1   | W   | 90   | 0   | 3-2       | 97.2   | 1     | 0   |     |
| 2016-02-07 | La Liga     | A Levante           | 2-0   | W   | 90   | 1   | 3-0       | 91.3   | 0     | 0   | CS  |
| 2016-02-14 | La Liga     | H Celta Vigo        | 6-1   | W   | 90   | 2   | 1-0       | 92.6   | 0     | 0   |     |
| 2016-02-20 | La Liga     | A Las Palmas        | 2-1   | W   | 71   | 0   | 3-2       | 85.5   | 0     | 0   |     |
| 2016-03-03 | La Liga     | A Rayo Vallecano    | 5-1   | W   | 78   | 1   | 0-1       | 88.5   | 0     | 0   |     |
| 2016-03-06 | La Liga     | A Eibar             | 4-0   | W   | 79   | 2   | 1-2       | 93.2   | 1     | 0   | CS  |
| 2016-03-20 | La Liga     | A Villarreal        | 2-2   | D   | 54   | 2   | 0-2       | 87.3   | 3     | 0   |     |
| 2016-04-02 | La Liga     | H Real Madrid       | 1-2   | L   | 90   | 2   | 1-0       | 94.9   | 2     | 0   |     |
| 2016-04-09 | La Liga     | A Real Sociedad     | 0-1   | L   | 90   | 1   | 2-0       | 75.3   | 0     | 1   |     |
| 2016-04-17 | La Liga     | H Valencia          | 1-2   | L   | 90   | 2   | 2-3       | 92.7   | 1     | 0   |     |
| 2016-04-20 | La Liga     | A La Coruna         | 8-0   | W   | 90   | 5   | 0-1       | 88.7   | 0     | 0   | CS  |
| 2016-04-23 | La Liga     | H Sporting Gijón    | 6-0   | W   | 90   | 2   | 2-0       | 98.5   | 1     | 0   | CS  |
| 2016-04-30 | La Liga     | A Real Betis        | 2-0   | W   | 90   | 1   | 0-2       | 96.7   | 1     | 0   | CS  |
| 2016-05-08 | La Liga     | H Espanyol          | 5-0   | W   | 90   | 0   | 0-1       | 93.2   | 4     | 0   | CS  |
| 2016-05-14 | La Liga     | A Granada           | 3-0   | W   | 74   | 0   | 2-0       | 94.9   | 1     | 0   | CS  |
| 2016-09-10 | La Liga     | H Alaves            | 1-2   | L   | 90   | 1   | 0-0       | 94.3   | 1     | 0   |     |
| 2016-09-17 | La Liga     | A Leganes           | 5-1   | W   | 90   | 1   | 4-0       | 85.7   | 0     | 0   |     |
| 2016-09-21 | La Liga     | H Atlético Madrid   | 1-1   | D   | 90   | 1   | 1-1       | 94.9   | 0     | 0   |     |
| 2016-10-15 | La Liga     | H La Coruna         | 4-0   | W   | 90   | 0   | 2-2       | 93.8   | 0     | 0   | CS  |
| 2016-10-22 | La Liga     | A Valencia          | 3-2   | W   | 90   | 0   | 1-0       | 93.3   | 1     | 0   |     |
| 2016-10-29 | La Liga     | H Granada           | 1-0   | W   | 90   | 1   | 0-0       | 91.0   | 0     | 0   | CS  |
| 2016-11-06 | La Liga     | A Sevilla           | 2-1   | W   | 90   | 2   | 3-0       | 95.6   | 3     | 0   |     |
| 2016-11-27 | La Liga     | A Real Sociedad     | 1-1   | D   | 90   | 2   | 3-3       | 76.1   | 1     | 0   |     |
| 2016-12-03 | La Liga     | H Real Madrid       | 1-1   | D   | 90   | 4   | 0-1       | 88.9   | 1     | 1   |     |
| 2016-12-18 | La Liga     | H Espanyol          | 4-1   | W   | 74   | 3   | 2-2       | 92.8   | 1     | 0   |     |
| 2017-01-08 | La Liga     | A Villarreal        | 1-1   | D   | 90   | 0   | 1-1       | 94.2   | 2     | 0   |     |
| 2017-01-14 | La Liga     | H Las Palmas        | 5-0   | W   | 74   | 1   | 2-0       | 95.7   | 2     | 0   | CS  |
| 2017-03-01 | La Liga     | H Sporting Gijón    | 6-1   | W   | 90   | 0   | 1-1       | 90.8   | 1     | 0   |     |
| 2017-03-12 | La Liga     | A La Coruna         | 1-2   | L   | 90   | 0   | 2-0       | 93.9   | 1     | 0   |     |
| 2017-03-19 | La Liga     | H Valencia          | 4-2   | W   | 90   | 0   | 1-2       | 91.4   | 0     | 0   |     |
| 2017-04-05 | La Liga     | H Sevilla           | 3-0   | W   | 90   | 3   | 3-3       | 87.9   | 1     | 0   | CS  |
| 2017-04-08 | La Liga     | A Malaga            | 0-2   | L   | 46   | 6   | 0-0       | 84.2   | 5     | 0   |     |
| 2017-04-26 | La Liga     | H Osasuna           | 7-1   | W   | 90   | 0   | 2-2       | 93.3   | 0     | 0   |     |
| 2017-04-29 | La Liga     | A Espanyol          | 3-0   | W   | 82   | 0   | 1-0       | 72.7   | 0     | 0   | CS  |
| 2017-08-20 | La Liga     | H Real Betis        | 2-0   | W   | 90   | 0   | 2-1       | 91.2   | 4     | 0   | CS  |
| 2017-09-19 | La Liga     | H Eibar             | 6-1   | W   | 90   | 4   | 1-1       | 91.4   | 2     | 0   |     |
| 2017-09-23 | La Liga     | A Girona            | 3-0   | W   | 90   | 3   | 1-0       | 85.6   | 0     | 0   | CS  |
| 2017-10-01 | La Liga     | H Las Palmas        | 3-0   | W   | 90   | 6   | 1-1       | 91.1   | 1     | 0   | CS  |
| 2017-10-21 | La Liga     | H Malaga            | 2-0   | W   | 90   | 1   | 3-2       | 93.5   | 1     | 0   | CS  |
| 2017-11-04 | La Liga     | H Sevilla           | 2-1   | W   | 89   | 0   | 0-1       | 100.0  | 0     | 0   |     |
| 2018-01-07 | La Liga     | H Levante           | 3-0   | W   | 90   | 3   | 1-0       | 94.3   | 1     | 0   | CS  |
| 2018-06-16 | Other       | H Iceland           | 1-1   | D   | 83   | 1   | 1-0       | 93.1   | 6     | 0   |     |
| 2018-06-21 | Other       | H Croatia           | 0-3   | L   | 70   | 2   | 0-0       | 88.5   | 5     | 0   |     |
| 2018-06-26 | Other       | A Nigeria           | 2-1   | W   | 86   | 3   | 3-1       | 86.7   | 2     | 0   |     |
| 2018-06-30 | Other       | A France            | 3-4   | L   | 67   | 0   | 3-1       | 85.0   | 4     | 0   |     |

| season | competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2006   | Europe      | 1    | 1   | 1.2     | 7.0           | 85.7       | 82.1       | 32.7       | 1.17      | 0   | 2   |
| 2010   | La Liga     | 18   | 15  | 1.4     | 3.0           | 63.4       | 92.1       | 90.5       | 2.04      | 8   | 11  |
| 2011   | La Liga     | 30   | 26  | 1.6     | 2.5           | 61.3       | 89.8       | 77.4       | 1.23      | 17  | 22  |
| 2012   | La Liga     | 19   | 17  | 1.2     | 1.2           | 52.5       | 90.5       | 63.3       | 1.52      | 3   | 25  |
| 2013   | La Liga     | 24   | 21  | 1.2     | 2.0           | 64.6       | 88.9       | 63.5       | 1.49      | 9   | 23  |
| 2014   | La Liga     | 28   | 24  | 1.0     | 2.2           | 68.0       | 91.1       | 79.7       | 1.23      | 16  | 15  |
| 2015   | La Liga     | 31   | 27  | 1.4     | 1.6           | 63.2       | 91.5       | 77.3       | 1.15      | 14  | 25  |
| 2016   | La Liga     | 19   | 18  | 1.4     | 1.6           | 61.7       | 91.4       | 82.0       | 1.11      | 5   | 19  |
| 2017   | La Liga     | 7    | 7   | 2.4     | 1.3           | 60.0       | 91.1       | 62.7       | 1.29      | 5   | 2   |
| 2018   | Other       | 4    | 3   | 1.8     | 2.1           | 77.8       | 89.4       | 102.4      | 5.00      | 0   | 9   |

| competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Europe      | 3    | 3   | 1.8     | 2.8           | 72.7       | 85.3       | 0   | 4   |
| La Liga     | 174  | 153 | 1.3     | 2.0           | 62.7       | 90.8       | 77  | 140 |
| Other       | 4    | 3   | 1.8     | 2.1           | 77.8       | 89.4       | 0   | 9   |

| club      | apps | 90s | INT /90 | duels won /90 | pass acc % | CS  |
| --------- | ---- | --- | ------- | ------------- | ---------- | --- |
| Barcelona | 176  | 155 | 1.4     | 2.0           | 90.8       | 77  |

| player             | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | cards (Y.R) | CS  | GA  |
| ------------------ | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | ----------- | --- | --- |
| Andrea Barzagli    | 33   | 30  | 1.0     | 0.8           | 56.1       | 87.9       | 67.2       | 0.37      | 0.0         | 18  | 22  |
| Ashley Cole        | 33   | 32  | 1.1     | 1.2           | 50.7       | 85.4       | 60.0       | 1.04      | 1.0         | 12  | 24  |
| Branislav Ivanović | 35   | 33  | 1.4     | 1.4           | 62.3       | 80.9       | 50.1       | 1.23      | 0.0         | 9   | 48  |
| Carles Puyol       | 177  | 155 | 1.1     | 1.5           | 63.5       | 89.6       | 58.8       | 1.03      | 3.0         | 79  | 145 |
| Daniel Alves       | 222  | 202 | 1.0     | 2.3           | 65.6       | 82.9       | 88.4       | 2.27      | 8.0         | 101 | 181 |
| Fabio Cannavaro    | 3    | 3   | 1.7     | 2.7           | 88.9       | 78.0       | 19.7       | 1.67      | 0.0         | 1   | 8   |
| Gary Neville       | 3    | 3   | 0.0     | 0.4           | 50.0       | 75.2       | 78.1       | 2.23      | 0.0         | 1   | 3   |
| Gerard Piqué       | 333  | 310 | 1.1     | 1.0           | 60.3       | 90.5       | 69.2       | 0.92      | 22.0        | 140 | 284 |
| Giorgio Chiellini  | 31   | 26  | 1.5     | 0.8           | 48.9       | 86.9       | 68.9       | 1.46      | 1.0         | 15  | 25  |
| Javier Mascherano  | 181  | 159 | 1.4     | 2.0           | 63.2       | 90.7       | 75.8       | 1.43      | 6.1         | 77  | 153 |
| Javier Zanetti     | 1    | 1   | 0.0     | 0.0           | 0.0        | 87.5       | 21.2       | 1.32      | 0.0         | 1   | 0   |
| Jordi Alba         | 247  | 233 | 1.5     | 0.9           | 61.7       | 86.6       | 84.8       | 0.98      | 25.2        | 107 | 220 |
| Kolo Touré         | 48   | 44  | 1.2     | 1.2           | 55.4       | 80.5       | 45.1       | 1.04      | 0.0         | 18  | 39  |
| Leonardo Bonucci   | 46   | 41  | 1.4     | 0.7           | 55.1       | 86.6       | 70.1       | 1.01      | 3.0         | 23  | 35  |
| Marcelo            | 54   | 51  | 1.9     | 1.4           | 63.1       | 80.8       | 66.2       | 0.84      | 3.0         | 14  | 71  |
| Mats Hummels       | 11   | 10  | 1.9     | 2.0           | 61.8       | 86.4       | 67.0       | 0.78      | 0.0         | 2   | 14  |
| Pepe               | 50   | 47  | 1.7     | 1.2           | 70.7       | 86.0       | 57.7       | 1.17      | 3.0         | 12  | 63  |
| Philipp Lahm       | 5    | 5   | 1.2     | 2.0           | 62.5       | 87.4       | 78.0       | 0.60      | 0.0         | 2   | 4   |
| Thiago Silva       | 39   | 37  | 1.7     | 1.0           | 56.5       | 94.0       | 84.5       | 0.77      | 0.0         | 21  | 22  |

| player             | apps | INT + duels won /90 | defender avg /90 | diff  |
| ------------------ | ---- | ------------------- | ---------------- | ----- |
| Andrea Barzagli    | 33   | 1.76                | 2.27             | -0.51 |
| Ashley Cole        | 33   | 2.24                | 2.20             | +0.04 |
| Branislav Ivanović | 35   | 2.85                | 2.50             | +0.35 |
| Carles Puyol       | 177  | 2.60                | 2.78             | -0.18 |
| Daniel Alves       | 222  | 3.36                | 2.78             | +0.58 |
| Fabio Cannavaro    | 3    | 4.33                | 2.77             | +1.57 |
| Gary Neville       | 3    | 0.37                | 2.20             | -1.83 |
| Gerard Piqué       | 333  | 2.05                | 2.72             | -0.68 |
| Giorgio Chiellini  | 31   | 2.38                | 2.35             | +0.03 |
| Javier Mascherano  | 181  | 3.36                | 2.82             | +0.54 |
| Javier Zanetti     | 1    | 0.00                | 1.88             | -1.88 |
| Jordi Alba         | 247  | 2.48                | 2.71             | -0.23 |
| Kolo Touré         | 48   | 2.38                | 2.27             | +0.10 |
| Leonardo Bonucci   | 46   | 2.08                | 2.32             | -0.24 |
| Marcelo            | 54   | 3.32                | 2.98             | +0.34 |
| Mats Hummels       | 11   | 3.97                | 2.35             | +1.63 |
| Pepe               | 50   | 2.95                | 2.74             | +0.21 |
| Philipp Lahm       | 5    | 3.20                | 2.33             | +0.87 |
| Thiago Silva       | 39   | 2.68                | 2.58             | +0.10 |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTIuOTAzMjI1ODA2NDUxNjE0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KRGVmZW5zaXZlIGFjdGlvbnMgcGVyIDkwOiBwbGF5ZXIgdnMgc2FtZSBsZWFndWUtc2Vhc29uIGRlZmVuZGVyIGF2ZXJhZ2UKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzMiIHkxPSIzMTkiIHgyPSI3MyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3OSIgeTE9IjMxOSIgeDI9Ijc5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijg2IiB5MT0iMzE5IiB4Mj0iODYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iOTIiIHkxPSIzMTkiIHgyPSI5MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI5OSIgeTE9IjMxOSIgeDI9Ijk5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEwNSIgeTE9IjMxOSIgeDI9IjEwNSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMTIiIHkxPSIzMTkiIHgyPSIxMTIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTE4IiB5MT0iMzE5IiB4Mj0iMTE4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEyNSIgeTE9IjMxOSIgeDI9IjEyNSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMzEiIHkxPSIzMTkiIHgyPSIxMzEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTM4IiB5MT0iMzE5IiB4Mj0iMTM4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE0NCIgeTE9IjMxOSIgeDI9IjE0NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNTEiIHkxPSIzMTkiIHgyPSIxNTEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTU3IiB5MT0iMzE5IiB4Mj0iMTU3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE2NCIgeTE9IjMxOSIgeDI9IjE2NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNzAiIHkxPSIzMTkiIHgyPSIxNzAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTc3IiB5MT0iMzE5IiB4Mj0iMTc3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE4NCIgeTE9IjMxOSIgeDI9IjE4NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxOTAiIHkxPSIzMTkiIHgyPSIxOTAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTk3IiB5MT0iMzE5IiB4Mj0iMTk3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIwMyIgeTE9IjMxOSIgeDI9IjIwMyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMTAiIHkxPSIzMTkiIHgyPSIyMTAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjE2IiB5MT0iMzE5IiB4Mj0iMjE2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIyMyIgeTE9IjMxOSIgeDI9IjIyMyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMjkiIHkxPSIzMTkiIHgyPSIyMjkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjM2IiB5MT0iMzE5IiB4Mj0iMjM2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI0MiIgeTE9IjMxOSIgeDI9IjI0MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNDkiIHkxPSIzMTkiIHgyPSIyNDkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjU1IiB5MT0iMzE5IiB4Mj0iMjU1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI2MiIgeTE9IjMxOSIgeDI9IjI2MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNjgiIHkxPSIzMTkiIHgyPSIyNjgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjc1IiB5MT0iMzE5IiB4Mj0iMjc1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI4MSIgeTE9IjMxOSIgeDI9IjI4MSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyODgiIHkxPSIzMTkiIHgyPSIyODgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjk0IiB5MT0iMzE5IiB4Mj0iMjk0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMwMSIgeTE9IjMxOSIgeDI9IjMwMSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMDciIHkxPSIzMTkiIHgyPSIzMDciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzE0IiB5MT0iMzE5IiB4Mj0iMzE0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMyMCIgeTE9IjMxOSIgeDI9IjMyMCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMjciIHkxPSIzMTkiIHgyPSIzMjciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzMzIiB5MT0iMzE5IiB4Mj0iMzMzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM0MCIgeTE9IjMxOSIgeDI9IjM0MCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNDYiIHkxPSIzMTkiIHgyPSIzNDYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzUzIiB5MT0iMzE5IiB4Mj0iMzUzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM1OSIgeTE9IjMxOSIgeDI9IjM1OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNjYiIHkxPSIzMTkiIHgyPSIzNjYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzcyIiB5MT0iMzE5IiB4Mj0iMzcyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM3OSIgeTE9IjMxOSIgeDI9IjM3OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzODYiIHkxPSIzMTkiIHgyPSIzODYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzkyIiB5MT0iMzE5IiB4Mj0iMzkyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM5OSIgeTE9IjMxOSIgeDI9IjM5OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MDUiIHkxPSIzMTkiIHgyPSI0MDUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDEyIiB5MT0iMzE5IiB4Mj0iNDEyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQxOCIgeTE9IjMxOSIgeDI9IjQxOCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MjUiIHkxPSIzMTkiIHgyPSI0MjUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDMxIiB5MT0iMzE5IiB4Mj0iNDMxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQzOCIgeTE9IjMxOSIgeDI9IjQzOCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NDQiIHkxPSIzMTkiIHgyPSI0NDQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDUxIiB5MT0iMzE5IiB4Mj0iNDUxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ1NyIgeTE9IjMxOSIgeDI9IjQ1NyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NjQiIHkxPSIzMTkiIHgyPSI0NjQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDcwIiB5MT0iMzE5IiB4Mj0iNDcwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ3NyIgeTE9IjMxOSIgeDI9IjQ3NyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0ODMiIHkxPSIzMTkiIHgyPSI0ODMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDkwIiB5MT0iMzE5IiB4Mj0iNDkwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ5NiIgeTE9IjMxOSIgeDI9IjQ5NiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MDMiIHkxPSIzMTkiIHgyPSI1MDMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTA5IiB5MT0iMzE5IiB4Mj0iNTA5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUxNiIgeTE9IjMxOSIgeDI9IjUxNiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MjIiIHkxPSIzMTkiIHgyPSI1MjIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTI5IiB5MT0iMzE5IiB4Mj0iNTI5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzNSIgeTE9IjMxOSIgeDI9IjUzNSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NDIiIHkxPSIzMTkiIHgyPSI1NDIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTQ4IiB5MT0iMzE5IiB4Mj0iNTQ4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1NSIgeTE9IjMxOSIgeDI9IjU1NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NjEiIHkxPSIzMTkiIHgyPSI1NjEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTY4IiB5MT0iMzE5IiB4Mj0iNTY4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU3NCIgeTE9IjMxOSIgeDI9IjU3NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1ODEiIHkxPSIzMTkiIHgyPSI1ODEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTg4IiB5MT0iMzE5IiB4Mj0iNTg4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU5NCIgeTE9IjMxOSIgeDI9IjU5NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MDEiIHkxPSIzMTkiIHgyPSI2MDEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjA3IiB5MT0iMzE5IiB4Mj0iNjA3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYxNCIgeTE9IjMxOSIgeDI9IjYxNCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MjAiIHkxPSIzMTkiIHgyPSI2MjAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjI3IiB5MT0iMzE5IiB4Mj0iNjI3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYzMyIgeTE9IjMxOSIgeDI9IjYzMyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NDAiIHkxPSIzMTkiIHgyPSI2NDAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjQ2IiB5MT0iMzE5IiB4Mj0iNjQ2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1MyIgeTE9IjMxOSIgeDI9IjY1MyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NTkiIHkxPSIzMTkiIHgyPSI2NTkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjY2IiB5MT0iMzE5IiB4Mj0iNjY2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY3MiIgeTE9IjMxOSIgeDI9IjY3MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NzkiIHkxPSIzMTkiIHgyPSI2NzkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjg1IiB5MT0iMzE5IiB4Mj0iNjg1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxNyIgeDI9IjY4OSIgeTI9IjMxNyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTQiIHgyPSI2ODkiIHkyPSIzMTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzExIiB4Mj0iNjg5IiB5Mj0iMzExIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwOSIgeDI9IjY4OSIgeTI9IjMwOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMDYiIHgyPSI2ODkiIHkyPSIzMDYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzAzIiB4Mj0iNjg5IiB5Mj0iMzAzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwMSIgeDI9IjY4OSIgeTI9IjMwMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTgiIHgyPSI2ODkiIHkyPSIyOTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjk1IiB4Mj0iNjg5IiB5Mj0iMjk1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI5MyIgeDI9IjY4OSIgeTI9IjI5MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTAiIHgyPSI2ODkiIHkyPSIyOTAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjg3IiB4Mj0iNjg5IiB5Mj0iMjg3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI4NSIgeDI9IjY4OSIgeTI9IjI4NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODIiIHgyPSI2ODkiIHkyPSIyODIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjc5IiB4Mj0iNjg5IiB5Mj0iMjc5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3NyIgeDI9IjY4OSIgeTI9IjI3NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzQiIHgyPSI2ODkiIHkyPSIyNzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjcxIiB4Mj0iNjg5IiB5Mj0iMjcxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2OSIgeDI9IjY4OSIgeTI9IjI2OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjYiIHgyPSI2ODkiIHkyPSIyNjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjYzIiB4Mj0iNjg5IiB5Mj0iMjYzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2MSIgeDI9IjY4OSIgeTI9IjI2MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNTgiIHgyPSI2ODkiIHkyPSIyNTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjU1IiB4Mj0iNjg5IiB5Mj0iMjU1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI1MyIgeDI9IjY4OSIgeTI9IjI1MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNTAiIHgyPSI2ODkiIHkyPSIyNTAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQ3IiB4Mj0iNjg5IiB5Mj0iMjQ3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0NCIgeDI9IjY4OSIgeTI9IjI0NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNDIiIHgyPSI2ODkiIHkyPSIyNDIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjM5IiB4Mj0iNjg5IiB5Mj0iMjM5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzNiIgeDI9IjY4OSIgeTI9IjIzNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzQiIHgyPSI2ODkiIHkyPSIyMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjMxIiB4Mj0iNjg5IiB5Mj0iMjMxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIyOCIgeDI9IjY4OSIgeTI9IjIyOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjYiIHgyPSI2ODkiIHkyPSIyMjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjIzIiB4Mj0iNjg5IiB5Mj0iMjIzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIyMCIgeDI9IjY4OSIgeTI9IjIyMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTgiIHgyPSI2ODkiIHkyPSIyMTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjE1IiB4Mj0iNjg5IiB5Mj0iMjE1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxMiIgeDI9IjY4OSIgeTI9IjIxMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTAiIHgyPSI2ODkiIHkyPSIyMTAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjA3IiB4Mj0iNjg5IiB5Mj0iMjA3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwNCIgeDI9IjY4OSIgeTI9IjIwNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDIiIHgyPSI2ODkiIHkyPSIyMDIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTk5IiB4Mj0iNjg5IiB5Mj0iMTk5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE5NiIgeDI9IjY4OSIgeTI9IjE5NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxOTQiIHgyPSI2ODkiIHkyPSIxOTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTkxIiB4Mj0iNjg5IiB5Mj0iMTkxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4OCIgeDI9IjY4OSIgeTI9IjE4OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxODYiIHgyPSI2ODkiIHkyPSIxODYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTgzIiB4Mj0iNjg5IiB5Mj0iMTgzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4MCIgeDI9IjY4OSIgeTI9IjE4MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzgiIHgyPSI2ODkiIHkyPSIxNzgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTc1IiB4Mj0iNjg5IiB5Mj0iMTc1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE3MiIgeDI9IjY4OSIgeTI9IjE3MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjkiIHgyPSI2ODkiIHkyPSIxNjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTY3IiB4Mj0iNjg5IiB5Mj0iMTY3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE2NCIgeDI9IjY4OSIgeTI9IjE2NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjEiIHgyPSI2ODkiIHkyPSIxNjEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTU5IiB4Mj0iNjg5IiB5Mj0iMTU5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1NiIgeDI9IjY4OSIgeTI9IjE1NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTMiIHgyPSI2ODkiIHkyPSIxNTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTUxIiB4Mj0iNjg5IiB5Mj0iMTUxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0OCIgeDI9IjY4OSIgeTI9IjE0OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDUiIHgyPSI2ODkiIHkyPSIxNDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQzIiB4Mj0iNjg5IiB5Mj0iMTQzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0MCIgeDI9IjY4OSIgeTI9IjE0MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzciIHgyPSI2ODkiIHkyPSIxMzciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTM1IiB4Mj0iNjg5IiB5Mj0iMTM1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzMiIgeDI9IjY4OSIgeTI9IjEzMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMjkiIHgyPSI2ODkiIHkyPSIxMjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTI3IiB4Mj0iNjg5IiB5Mj0iMTI3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyNCIgeDI9IjY4OSIgeTI9IjEyNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMjEiIHgyPSI2ODkiIHkyPSIxMjEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTE5IiB4Mj0iNjg5IiB5Mj0iMTE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjExNiIgeDI9IjY4OSIgeTI9IjExNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMTMiIHgyPSI2ODkiIHkyPSIxMTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTExIiB4Mj0iNjg5IiB5Mj0iMTExIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEwOCIgeDI9IjY4OSIgeTI9IjEwOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDUiIHgyPSI2ODkiIHkyPSIxMDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTAzIiB4Mj0iNjg5IiB5Mj0iMTAzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEwMCIgeDI9IjY4OSIgeTI9IjEwMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI5NyIgeDI9IjY4OSIgeTI9Ijk3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijk0IiB4Mj0iNjg5IiB5Mj0iOTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTIiIHgyPSI2ODkiIHkyPSI5MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4OSIgeDI9IjY4OSIgeTI9Ijg5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijg2IiB4Mj0iNjg5IiB5Mj0iODYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODQiIHgyPSI2ODkiIHkyPSI4NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4MSIgeDI9IjY4OSIgeTI9IjgxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijc4IiB4Mj0iNjg5IiB5Mj0iNzgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzYiIHgyPSI2ODkiIHkyPSI3NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI3MyIgeDI9IjY4OSIgeTI9IjczIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjcwIiB4Mj0iNjg5IiB5Mj0iNzAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjgiIHgyPSI2ODkiIHkyPSI2OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2NSIgeDI9IjY4OSIgeTI9IjY1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjYyIiB4Mj0iNjg5IiB5Mj0iNjIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjAiIHgyPSI2ODkiIHkyPSI2MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI1NyIgeDI9IjY4OSIgeTI9IjU3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjU0IiB4Mj0iNjg5IiB5Mj0iNTQiLz4KPHRleHQgeD0iMzAiIHk9IjE4NiIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgdHJhbnNmb3JtPSJyb3RhdGUoMjcwLCAzMCwgMTg2KSI+CklOVCArIGR1ZWxzIHdvbiBwZXIgOTAKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iODYiIHkxPSIzMTkiIHgyPSI4NiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMTgiIHkxPSIzMTkiIHgyPSIxMTgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTUxIiB5MT0iMzE5IiB4Mj0iMTUxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE4NCIgeTE9IjMxOSIgeDI9IjE4NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMTYiIHkxPSIzMTkiIHgyPSIyMTYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjQ5IiB5MT0iMzE5IiB4Mj0iMjQ5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI4MSIgeTE9IjMxOSIgeDI9IjI4MSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMTQiIHkxPSIzMTkiIHgyPSIzMTQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzQ2IiB5MT0iMzE5IiB4Mj0iMzQ2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM3OSIgeTE9IjMxOSIgeDI9IjM3OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MTIiIHkxPSIzMTkiIHgyPSI0MTIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDQ0IiB5MT0iMzE5IiB4Mj0iNDQ0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ3NyIgeTE9IjMxOSIgeDI9IjQ3NyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MDkiIHkxPSIzMTkiIHgyPSI1MDkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTQyIiB5MT0iMzE5IiB4Mj0iNTQyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU3NCIgeTE9IjMxOSIgeDI9IjU3NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MDciIHkxPSIzMTkiIHgyPSI2MDciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjQwIiB5MT0iMzE5IiB4Mj0iNjQwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY3MiIgeTE9IjMxOSIgeDI9IjY3MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxOSIgeDI9IjY4OSIgeTI9IjMxOSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTMiIHgyPSI2ODkiIHkyPSIyOTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjY2IiB4Mj0iNjg5IiB5Mj0iMjY2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzOSIgeDI9IjY4OSIgeTI9IjIzOSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTIiIHgyPSI2ODkiIHkyPSIyMTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTg2IiB4Mj0iNjg5IiB5Mj0iMTg2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1OSIgeDI9IjY4OSIgeTI9IjE1OSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzIiIHgyPSI2ODkiIHkyPSIxMzIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTA1IiB4Mj0iNjg5IiB5Mj0iMTA1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijc4IiB4Mj0iNjg5IiB5Mj0iNzgiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY5LDUyIDY5LDMxOSAiLz4KPHRleHQgeD0iNjAiIHk9IjMxOSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDMxOSA2OSwzMTkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyOTMiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwyOTMgNjksMjkzICIvPgo8dGV4dCB4PSI2MCIgeT0iMjY2IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoxLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjY2IDY5LDI2NiAiLz4KPHRleHQgeD0iNjAiIHk9IjIzOSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMS41CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDIzOSA2OSwyMzkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyMTIiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwyMTIgNjksMjEyICIvPgo8dGV4dCB4PSI2MCIgeT0iMTg2IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyLjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMTg2IDY5LDE4NiAiLz4KPHRleHQgeD0iNjAiIHk9IjE1OSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMy4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDE1OSA2OSwxNTkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxMzIiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjMuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxMzIgNjksMTMyICIvPgo8dGV4dCB4PSI2MCIgeT0iMTA1IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgo0LjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMTA1IDY5LDEwNSAiLz4KPHRleHQgeD0iNjAiIHk9Ijc4IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgo0LjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsNzggNjksNzggIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI3MCwzMjAgNjg5LDMyMCAiLz4KPHRleHQgeD0iODYiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkFuZHJlYSBCYXJ6YWdsaQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI4NiwzMjAgODYsMzI1ICIvPgo8dGV4dCB4PSIxMTgiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkFzaGxleSBDb2xlCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjExOCwzMjAgMTE4LDMyNSAiLz4KPHRleHQgeD0iMTUxIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpCcmFuaXNsYXYgSXZhbm92acSHCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjE1MSwzMjAgMTUxLDMyNSAiLz4KPHRleHQgeD0iMTg0IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpDYXJsZXMgUHV5b2wKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTg0LDMyMCAxODQsMzI1ICIvPgo8dGV4dCB4PSIyMTYiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkRhbmllbCBBbHZlcwo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIyMTYsMzIwIDIxNiwzMjUgIi8+Cjx0ZXh0IHg9IjI0OSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KRmFiaW8gQ2FubmF2YXJvCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjI0OSwzMjAgMjQ5LDMyNSAiLz4KPHRleHQgeD0iMjgxIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpHYXJ5IE5ldmlsbGUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMjgxLDMyMCAyODEsMzI1ICIvPgo8dGV4dCB4PSIzMTQiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkdlcmFyZCBQaXF1w6kKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMzE0LDMyMCAzMTQsMzI1ICIvPgo8dGV4dCB4PSIzNDYiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+Ckdpb3JnaW8gQ2hpZWxsaW5pCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM0NiwzMjAgMzQ2LDMyNSAiLz4KPHRleHQgeD0iMzc5IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpKYXZpZXIgTWFzY2hlcmFubwo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIzNzksMzIwIDM3OSwzMjUgIi8+Cjx0ZXh0IHg9IjQxMiIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KSmF2aWVyIFphbmV0dGkKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDEyLDMyMCA0MTIsMzI1ICIvPgo8dGV4dCB4PSI0NDQiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkpvcmRpIEFsYmEKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDQ0LDMyMCA0NDQsMzI1ICIvPgo8dGV4dCB4PSI0NzciIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CktvbG8gVG91csOpCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjQ3NywzMjAgNDc3LDMyNSAiLz4KPHRleHQgeD0iNTA5IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpMZW9uYXJkbyBCb251Y2NpCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjUwOSwzMjAgNTA5LDMyNSAiLz4KPHRleHQgeD0iNTQyIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpNYXJjZWxvCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU0MiwzMjAgNTQyLDMyNSAiLz4KPHRleHQgeD0iNTc0IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpNYXRzIEh1bW1lbHMKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTc0LDMyMCA1NzQsMzI1ICIvPgo8dGV4dCB4PSI2MDciIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+ClBlcGUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjA3LDMyMCA2MDcsMzI1ICIvPgo8dGV4dCB4PSI2NDAiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+ClBoaWxpcHAgTGFobQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NDAsMzIwIDY0MCwzMjUgIi8+Cjx0ZXh0IHg9IjY3MiIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KVGhpYWdvIFNpbHZhCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY3MiwzMjAgNjcyLDMyNSAiLz4KPHJlY3QgeD0iNzYiIHk9IjIyNSIgd2lkdGg9IjkiIGhlaWdodD0iOTQiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI4NiIgeT0iMTk4IiB3aWR0aD0iMTAiIGhlaWdodD0iMTIxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMTA5IiB5PSIxOTkiIHdpZHRoPSI5IiBoZWlnaHQ9IjEyMCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjExOSIgeT0iMjAxIiB3aWR0aD0iOSIgaGVpZ2h0PSIxMTgiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIxNDEiIHk9IjE2NyIgd2lkdGg9IjkiIGhlaWdodD0iMTUyIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMTUyIiB5PSIxODUiIHdpZHRoPSI5IiBoZWlnaHQ9IjEzNCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjE3NCIgeT0iMTgwIiB3aWR0aD0iOSIgaGVpZ2h0PSIxMzkiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIxODQiIHk9IjE3MCIgd2lkdGg9IjkiIGhlaWdodD0iMTQ5IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMjA2IiB5PSIxMzkiIHdpZHRoPSI5IiBoZWlnaHQ9IjE4MCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjIxNyIgeT0iMTcxIiB3aWR0aD0iOSIgaGVpZ2h0PSIxNDgiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIyMzkiIHk9Ijg3IiB3aWR0aD0iOSIgaGVpZ2h0PSIyMzIiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIyNDkiIHk9IjE3MSIgd2lkdGg9IjkiIGhlaWdodD0iMTQ4IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMjcxIiB5PSIzMDAiIHdpZHRoPSIxMCIgaGVpZ2h0PSIxOSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjI4MiIgeT0iMjAyIiB3aWR0aD0iOSIgaGVpZ2h0PSIxMTciIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIzMDQiIHk9IjIxMCIgd2lkdGg9IjkiIGhlaWdodD0iMTA5IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMzE0IiB5PSIxNzQiIHdpZHRoPSIxMCIgaGVpZ2h0PSIxNDUiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIzMzciIHk9IjE5MiIgd2lkdGg9IjkiIGhlaWdodD0iMTI3IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMzQ3IiB5PSIxOTQiIHdpZHRoPSI5IiBoZWlnaHQ9IjEyNSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjM2OSIgeT0iMTM5IiB3aWR0aD0iOSIgaGVpZ2h0PSIxODAiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIzODAiIHk9IjE2OCIgd2lkdGg9IjkiIGhlaWdodD0iMTUxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNDAyIiB5PSIzMTkiIHdpZHRoPSI5IiBoZWlnaHQ9IjAiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI0MTIiIHk9IjIxOSIgd2lkdGg9IjkiIGhlaWdodD0iMTAwIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNDM0IiB5PSIxODciIHdpZHRoPSIxMCIgaGVpZ2h0PSIxMzIiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI0NDUiIHk9IjE3NCIgd2lkdGg9IjkiIGhlaWdodD0iMTQ1IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNDY3IiB5PSIxOTIiIHdpZHRoPSI5IiBoZWlnaHQ9IjEyNyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjQ3NyIgeT0iMTk4IiB3aWR0aD0iMTAiIGhlaWdodD0iMTIxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNTAwIiB5PSIyMDgiIHdpZHRoPSI5IiBoZWlnaHQ9IjExMSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjUxMCIgeT0iMTk1IiB3aWR0aD0iOSIgaGVpZ2h0PSIxMjQiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI1MzIiIHk9IjE0MiIgd2lkdGg9IjkiIGhlaWdodD0iMTc3IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNTQzIiB5PSIxNjAiIHdpZHRoPSI5IiBoZWlnaHQ9IjE1OSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjU2NSIgeT0iMTA3IiB3aWR0aD0iOSIgaGVpZ2h0PSIyMTIiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI1NzUiIHk9IjE5NCIgd2lkdGg9IjkiIGhlaWdodD0iMTI1IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNTk3IiB5PSIxNjIiIHdpZHRoPSI5IiBoZWlnaHQ9IjE1NyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjYwOCIgeT0iMTczIiB3aWR0aD0iOSIgaGVpZ2h0PSIxNDYiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI2MzAiIHk9IjE0OCIgd2lkdGg9IjkiIGhlaWdodD0iMTcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNjQwIiB5PSIxOTQiIHdpZHRoPSI5IiBoZWlnaHQ9IjEyNSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjY2MiIgeT0iMTc2IiB3aWR0aD0iMTAiIGhlaWdodD0iMTQzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNjczIiB5PSIxODIiIHdpZHRoPSI5IiBoZWlnaHQ9IjEzNyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+Cjwvc3ZnPg==)

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KSmF2aWVyIE1hc2NoZXJhbm86IGludGVyY2VwdGlvbnMgKyBkdWVscyB3b24gcGVyIDkwIGJ5IHNlYXNvbgo8L3RleHQ+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3NiIgeTE9IjMxOSIgeDI9Ijc2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijg4IiB5MT0iMzE5IiB4Mj0iODgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTAwIiB5MT0iMzE5IiB4Mj0iMTAwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjExMyIgeTE9IjMxOSIgeDI9IjExMyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMjUiIHkxPSIzMTkiIHgyPSIxMjUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTM4IiB5MT0iMzE5IiB4Mj0iMTM4IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE1MCIgeTE9IjMxOSIgeDI9IjE1MCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNjIiIHkxPSIzMTkiIHgyPSIxNjIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTc1IiB5MT0iMzE5IiB4Mj0iMTc1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE4NyIgeTE9IjMxOSIgeDI9IjE4NyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxOTkiIHkxPSIzMTkiIHgyPSIxOTkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjEyIiB5MT0iMzE5IiB4Mj0iMjEyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIyNCIgeTE9IjMxOSIgeDI9IjIyNCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMzciIHkxPSIzMTkiIHgyPSIyMzciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjQ5IiB5MT0iMzE5IiB4Mj0iMjQ5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI2MSIgeTE9IjMxOSIgeDI9IjI2MSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNzQiIHkxPSIzMTkiIHgyPSIyNzQiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjg2IiB5MT0iMzE5IiB4Mj0iMjg2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI5OSIgeTE9IjMxOSIgeDI9IjI5OSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMTEiIHkxPSIzMTkiIHgyPSIzMTEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzIzIiB5MT0iMzE5IiB4Mj0iMzIzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMzNiIgeTE9IjMxOSIgeDI9IjMzNiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNDgiIHkxPSIzMTkiIHgyPSIzNDgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzYwIiB5MT0iMzE5IiB4Mj0iMzYwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM3MyIgeTE9IjMxOSIgeDI9IjM3MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzODUiIHkxPSIzMTkiIHgyPSIzODUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzk4IiB5MT0iMzE5IiB4Mj0iMzk4IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQxMCIgeTE9IjMxOSIgeDI9IjQxMCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MjIiIHkxPSIzMTkiIHgyPSI0MjIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDM1IiB5MT0iMzE5IiB4Mj0iNDM1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ0NyIgeTE9IjMxOSIgeDI9IjQ0NyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NTkiIHkxPSIzMTkiIHgyPSI0NTkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDcyIiB5MT0iMzE5IiB4Mj0iNDcyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ4NCIgeTE9IjMxOSIgeDI9IjQ4NCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0OTciIHkxPSIzMTkiIHgyPSI0OTciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTA5IiB5MT0iMzE5IiB4Mj0iNTA5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUyMSIgeTE9IjMxOSIgeDI9IjUyMSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MzQiIHkxPSIzMTkiIHgyPSI1MzQiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTQ2IiB5MT0iMzE5IiB4Mj0iNTQ2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1OSIgeTE9IjMxOSIgeDI9IjU1OSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NzEiIHkxPSIzMTkiIHgyPSI1NzEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTgzIiB5MT0iMzE5IiB4Mj0iNTgzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU5NiIgeTE9IjMxOSIgeDI9IjU5NiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MDgiIHkxPSIzMTkiIHgyPSI2MDgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjIwIiB5MT0iMzE5IiB4Mj0iNjIwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYzMyIgeTE9IjMxOSIgeDI9IjYzMyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NDUiIHkxPSIzMTkiIHgyPSI2NDUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjU4IiB5MT0iMzE5IiB4Mj0iNjU4IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY3MCIgeTE9IjMxOSIgeDI9IjY3MCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2ODIiIHkxPSIzMTkiIHgyPSI2ODIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTkiIHgyPSI2ODkiIHkyPSIzMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE3IiB4Mj0iNjg5IiB5Mj0iMzE3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxNCIgeDI9IjY4OSIgeTI9IjMxNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTEiIHgyPSI2ODkiIHkyPSIzMTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzA4IiB4Mj0iNjg5IiB5Mj0iMzA4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwNSIgeDI9IjY4OSIgeTI9IjMwNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMDMiIHgyPSI2ODkiIHkyPSIzMDMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzAwIiB4Mj0iNjg5IiB5Mj0iMzAwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI5NyIgeDI9IjY4OSIgeTI9IjI5NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTQiIHgyPSI2ODkiIHkyPSIyOTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjkxIiB4Mj0iNjg5IiB5Mj0iMjkxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI4OSIgeDI9IjY4OSIgeTI9IjI4OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODYiIHgyPSI2ODkiIHkyPSIyODYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjgzIiB4Mj0iNjg5IiB5Mj0iMjgzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI4MCIgeDI9IjY4OSIgeTI9IjI4MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzciIHgyPSI2ODkiIHkyPSIyNzciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjc0IiB4Mj0iNjg5IiB5Mj0iMjc0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3MiIgeDI9IjY4OSIgeTI9IjI3MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjkiIHgyPSI2ODkiIHkyPSIyNjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjY2IiB4Mj0iNjg5IiB5Mj0iMjY2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2MyIgeDI9IjY4OSIgeTI9IjI2MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjAiIHgyPSI2ODkiIHkyPSIyNjAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjU4IiB4Mj0iNjg5IiB5Mj0iMjU4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI1NSIgeDI9IjY4OSIgeTI9IjI1NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNTIiIHgyPSI2ODkiIHkyPSIyNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQ5IiB4Mj0iNjg5IiB5Mj0iMjQ5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0NiIgeDI9IjY4OSIgeTI9IjI0NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNDMiIHgyPSI2ODkiIHkyPSIyNDMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQxIiB4Mj0iNjg5IiB5Mj0iMjQxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzOCIgeDI9IjY4OSIgeTI9IjIzOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzUiIHgyPSI2ODkiIHkyPSIyMzUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjMyIiB4Mj0iNjg5IiB5Mj0iMjMyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIyOSIgeDI9IjY4OSIgeTI9IjIyOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjciIHgyPSI2ODkiIHkyPSIyMjciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjI0IiB4Mj0iNjg5IiB5Mj0iMjI0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIyMSIgeDI9IjY4OSIgeTI9IjIyMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTgiIHgyPSI2ODkiIHkyPSIyMTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjE1IiB4Mj0iNjg5IiB5Mj0iMjE1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxMiIgeDI9IjY4OSIgeTI9IjIxMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTAiIHgyPSI2ODkiIHkyPSIyMTAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjA3IiB4Mj0iNjg5IiB5Mj0iMjA3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwNCIgeDI9IjY4OSIgeTI9IjIwNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDEiIHgyPSI2ODkiIHkyPSIyMDEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTk4IiB4Mj0iNjg5IiB5Mj0iMTk4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE5NiIgeDI9IjY4OSIgeTI9IjE5NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxOTMiIHgyPSI2ODkiIHkyPSIxOTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTkwIiB4Mj0iNjg5IiB5Mj0iMTkwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4NyIgeDI9IjY4OSIgeTI9IjE4NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxODQiIHgyPSI2ODkiIHkyPSIxODQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTgxIiB4Mj0iNjg5IiB5Mj0iMTgxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE3OSIgeDI9IjY4OSIgeTI9IjE3OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzYiIHgyPSI2ODkiIHkyPSIxNzYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTczIiB4Mj0iNjg5IiB5Mj0iMTczIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE3MCIgeDI9IjY4OSIgeTI9IjE3MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjciIHgyPSI2ODkiIHkyPSIxNjciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTY1IiB4Mj0iNjg5IiB5Mj0iMTY1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE2MiIgeDI9IjY4OSIgeTI9IjE2MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTkiIHgyPSI2ODkiIHkyPSIxNTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTU2IiB4Mj0iNjg5IiB5Mj0iMTU2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1MyIgeDI9IjY4OSIgeTI9IjE1MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTEiIHgyPSI2ODkiIHkyPSIxNTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQ4IiB4Mj0iNjg5IiB5Mj0iMTQ4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0NSIgeDI9IjY4OSIgeTI9IjE0NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDIiIHgyPSI2ODkiIHkyPSIxNDIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTM5IiB4Mj0iNjg5IiB5Mj0iMTM5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzNiIgeDI9IjY4OSIgeTI9IjEzNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzQiIHgyPSI2ODkiIHkyPSIxMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTMxIiB4Mj0iNjg5IiB5Mj0iMTMxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyOCIgeDI9IjY4OSIgeTI9IjEyOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMjUiIHgyPSI2ODkiIHkyPSIxMjUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTIyIiB4Mj0iNjg5IiB5Mj0iMTIyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyMCIgeDI9IjY4OSIgeTI9IjEyMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMTciIHgyPSI2ODkiIHkyPSIxMTciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTE0IiB4Mj0iNjg5IiB5Mj0iMTE0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjExMSIgeDI9IjY4OSIgeTI9IjExMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDgiIHgyPSI2ODkiIHkyPSIxMDgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTA1IiB4Mj0iNjg5IiB5Mj0iMTA1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEwMyIgeDI9IjY4OSIgeTI9IjEwMyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDAiIHgyPSI2ODkiIHkyPSIxMDAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTciIHgyPSI2ODkiIHkyPSI5NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI5NCIgeDI9IjY4OSIgeTI9Ijk0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjkxIiB4Mj0iNjg5IiB5Mj0iOTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODkiIHgyPSI2ODkiIHkyPSI4OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4NiIgeDI9IjY4OSIgeTI9Ijg2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjgzIiB4Mj0iNjg5IiB5Mj0iODMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODAiIHgyPSI2ODkiIHkyPSI4MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI3NyIgeDI9IjY4OSIgeTI9Ijc3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijc0IiB4Mj0iNjg5IiB5Mj0iNzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzIiIHgyPSI2ODkiIHkyPSI3MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2OSIgeDI9IjY4OSIgeTI9IjY5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjY2IiB4Mj0iNjg5IiB5Mj0iNjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjMiIHgyPSI2ODkiIHkyPSI2MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2MCIgeDI9IjY4OSIgeTI9IjYwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjU4IiB4Mj0iNjg5IiB5Mj0iNTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNTUiIHgyPSI2ODkiIHkyPSI1NSIvPgo8dGV4dCB4PSIzMCIgeT0iMTg3IiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiB0cmFuc2Zvcm09InJvdGF0ZSgyNzAsIDMwLCAxODcpIj4KcGVyIDkwCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEwMCIgeTE9IjMxOSIgeDI9IjEwMCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNjIiIHkxPSIzMTkiIHgyPSIxNjIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjI0IiB5MT0iMzE5IiB4Mj0iMjI0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI4NiIgeTE9IjMxOSIgeDI9IjI4NiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNDgiIHkxPSIzMTkiIHgyPSIzNDgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDEwIiB5MT0iMzE5IiB4Mj0iNDEwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ3MiIgeTE9IjMxOSIgeDI9IjQ3MiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MzQiIHkxPSIzMTkiIHgyPSI1MzQiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTk2IiB5MT0iMzE5IiB4Mj0iNTk2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1OCIgeTE9IjMxOSIgeDI9IjY1OCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxOSIgeDI9IjY4OSIgeTI9IjMxOSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTEiIHgyPSI2ODkiIHkyPSIyOTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjYzIiB4Mj0iNjg5IiB5Mj0iMjYzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzNSIgeDI9IjY4OSIgeTI9IjIzNSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDciIHgyPSI2ODkiIHkyPSIyMDciLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTc5IiB4Mj0iNjg5IiB5Mj0iMTc5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1MSIgeDI9IjY4OSIgeTI9IjE1MSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMjIiIHgyPSI2ODkiIHkyPSIxMjIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTQiIHgyPSI2ODkiIHkyPSI5NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2NiIgeDI9IjY4OSIgeTI9IjY2Ii8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2OSw1NCA2OSwzMTkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIzMTkiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwzMTkgNjksMzE5ICIvPgo8dGV4dCB4PSI2MCIgeT0iMjkxIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoxLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjkxIDY5LDI5MSAiLz4KPHRleHQgeD0iNjAiIHk9IjI2MyIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMi4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDI2MyA2OSwyNjMgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyMzUiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjMuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwyMzUgNjksMjM1ICIvPgo8dGV4dCB4PSI2MCIgeT0iMjA3IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgo0LjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjA3IDY5LDIwNyAiLz4KPHRleHQgeD0iNjAiIHk9IjE3OSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KNS4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDE3OSA2OSwxNzkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxNTEiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjYuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxNTEgNjksMTUxICIvPgo8dGV4dCB4PSI2MCIgeT0iMTIyIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgo3LjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMTIyIDY5LDEyMiAiLz4KPHRleHQgeD0iNjAiIHk9Ijk0IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgo4LjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsOTQgNjksOTQgIi8+Cjx0ZXh0IHg9IjYwIiB5PSI2NiIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KOS4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDY2IDY5LDY2ICIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNzAsMzIwIDY4OSwzMjAgIi8+Cjx0ZXh0IHg9IjEwMCIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAwNgo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIxMDAsMzIwIDEwMCwzMjUgIi8+Cjx0ZXh0IHg9IjE2MiIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAxMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIxNjIsMzIwIDE2MiwzMjUgIi8+Cjx0ZXh0IHg9IjIyNCIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAxMQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIyMjQsMzIwIDIyNCwzMjUgIi8+Cjx0ZXh0IHg9IjI4NiIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAxMgo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIyODYsMzIwIDI4NiwzMjUgIi8+Cjx0ZXh0IHg9IjM0OCIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAxMwo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIzNDgsMzIwIDM0OCwzMjUgIi8+Cjx0ZXh0IHg9IjQxMCIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAxNAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0MTAsMzIwIDQxMCwzMjUgIi8+Cjx0ZXh0IHg9IjQ3MiIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAxNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0NzIsMzIwIDQ3MiwzMjUgIi8+Cjx0ZXh0IHg9IjUzNCIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAxNgo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1MzQsMzIwIDUzNCwzMjUgIi8+Cjx0ZXh0IHg9IjU5NiIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAxNwo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1OTYsMzIwIDU5NiwzMjUgIi8+Cjx0ZXh0IHg9IjY1OCIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAxOAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NTgsMzIwIDY1OCwzMjUgIi8+CjxyZWN0IHg9Ijc5IiB5PSI4OSIgd2lkdGg9IjQzIiBoZWlnaHQ9IjIzMCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjE0MSIgeT0iMTk1IiB3aWR0aD0iNDMiIGhlaWdodD0iMTI0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMjAzIiB5PSIyMDUiIHdpZHRoPSI0MyIgaGVpZ2h0PSIxMTQiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIyNjQiIHk9IjI1MiIgd2lkdGg9IjQ0IiBoZWlnaHQ9IjY3IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMzI2IiB5PSIyMzAiIHdpZHRoPSI0NCIgaGVpZ2h0PSI4OSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjM4OCIgeT0iMjMxIiB3aWR0aD0iNDQiIGhlaWdodD0iODgiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI0NTAiIHk9IjIzNSIgd2lkdGg9IjQ0IiBoZWlnaHQ9Ijg0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNTEyIiB5PSIyMzUiIHdpZHRoPSI0MyIgaGVpZ2h0PSI4NCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjU3NCIgeT0iMjE1IiB3aWR0aD0iNDMiIGhlaWdodD0iMTA0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNjM2IiB5PSIyMTIiIHdpZHRoPSI0MyIgaGVpZ2h0PSIxMDciIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8L3N2Zz4=)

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

This study asked how Javier Mascherano's per-90 output compared with the other
retired defenders and with the average defender of the same league and season —
and whether the numbers matched his reputation. The per-90 rates, head-to-head
table, benchmark ranking and season charts in the Results section answer that
question directly, within the limits of the coverage the database provides.

The analysis is fully reproducible: every table and figure is generated from the
extracted CSVs by the Rust cells in this notebook, and the same pipeline can be
applied unchanged to any other player in the "A Look Back (Player Edition)"
series.
