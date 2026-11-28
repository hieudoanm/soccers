---
author: hieudoan
date: '2026-11-28T18:24'
description:
  "How good were the era's most celebrated retired defenders, and what separated
  a goalscorer from a creator, a stopper from a distributor?"
tags: [football, analysis, player, defender, mars, sqlite]
title: 'A Look Back (Player): Leonardo Bonucci'
---

# A Look Back (Player): Leonardo Bonucci

## Abstract

How good were the era's most celebrated retired defenders, and what separated a
goalscorer from a creator, a stopper from a distributor? This study answers it
for **Leonardo Bonucci** — centre-back, the modern libero — using per-match
player statistics drawn from the Soccers football database. Every rate is
expressed per 90 minutes so that longevity and cameos are not confused with
quality, and each player is benchmarked against the average defender in the same
league and season he played. All computation runs in Rust inside a `.mars`
notebook (polars + plotters — charts as inline SVG), and every table and figure
is generated from the extracted CSVs.

## Keywords

**Keywords:** football, analysis, player, defender, leonardo-bonucci, mars,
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
  - [Leonardo Bonucci: season-by-season](#leonardo-bonucci-season-by-season)
  - [Leonardo Bonucci: competitions](#leonardo-bonucci-competitions)
  - [Leonardo Bonucci: clubs](#leonardo-bonucci-clubs)
  - [Leonardo Bonucci: goals and assists by season](#leonardo-bonucci-goals-and-assists-by-season)
  - [Head-to-head: the retired defenders](#head-to-head-the-retired-defenders)
  - [Defensive output vs the defender average](#defensive-output-vs-the-defender-average)
  - [Benchmark comparison](#benchmark-comparison)
- [Discussion](#discussion)
- [Conclusion](#conclusion)

## Introduction

This edition of the "A Look Back (Player Edition)" series profiles 18 retired
defenders — Carles Puyol, Gerard Piqué, Javier Zanetti, Mats Hummels, Jordi
Alba, Daniel Alves, Javier Mascherano, Kolo Touré, Branislav Ivanović, Thiago
Silva, Philipp Lahm, Ashley Cole, Gary Neville, Andrea Barzagli, Fabio
Cannavaro, Giorgio Chiellini, Leonardo Bonucci, Pepe — whose careers defined
European football across three decades.

This edition turns to **Leonardo Bonucci** (centre-back, the modern libero) —
Inter, Juventus, AC Milan and Italy's versatile defender, a ball-playing
centre-back who redefined the role with his passing and leadership across
multiple league and European titles before retiring in 2025. He is profiled
alongside Carles Puyol, Gerard Piqué, Javier Zanetti, Mats Hummels, Jordi Alba,
Daniel Alves, Javier Mascherano, Kolo Touré, Branislav Ivanović, Thiago Silva,
Philipp Lahm, Ashley Cole, Gary Neville, Andrea Barzagli, Fabio Cannavaro,
Giorgio Chiellini and Pepe.

Where a striker's record is measured in goals and a midfielder's in chances
created, every career is measured in what the numbers can and cannot prove. This
notebook focuses on the statistics that define the position and benchmarks each
player against the average defender from the same league and season — the
fairest comparison available when the careers span different leagues and eras.

The guiding question:

> **Across the matches the database covers, how did Leonardo Bonucci's per-90
> output compare with the other retired defenders and with the typical defender
> of his league and season — and did the numbers match the way he is
> remembered?**

## Introduction

**Leonardo Bonucci** is Inter, Juventus, AC Milan and Italy's versatile
defender, a ball-playing centre-back who redefined the role with his passing and
leadership across multiple league and European titles before retiring in 2025.
He is one of the retired defenders profiled in this edition of the "A Look Back
(Player Edition)" series, alongside Carles Puyol, Gerard Piqué, Javier Zanetti,
Mats Hummels, Jordi Alba, Daniel Alves, Javier Mascherano, Kolo Touré, Branislav
Ivanović, Thiago Silva, Philipp Lahm, Ashley Cole, Gary Neville, Andrea
Barzagli, Fabio Cannavaro, Giorgio Chiellini and Pepe.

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
CSVs and filters the 18 players' rows; plain Rust joins match context by fixture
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
sample it describes. For Leonardo Bonucci in particular the recorded sample may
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
let wanted = ["Carles Puyol i Saforcada", "Gerard Piqué Bernabéu", "Javier Aldemar Zanetti", "Mats Hummels", "Jordi Alba Ramos", "Daniel Alves da Silva", "Javier Alejandro Mascherano", "Kolo Habib Touré", "Branislav Ivanović", "Thiago Emiliano da Silva", "Philipp Lahm", "Ashley Cole", "Gary Neville", "Andrea Barzagli", "Fabio Cannavaro", "Giorgio Chiellini", "Leonardo Bonucci", "Kléper Laveran Lima Ferreira"];
let short = ["Carles Puyol", "Gerard Piqué", "Javier Zanetti", "Mats Hummels", "Jordi Alba", "Daniel Alves", "Javier Mascherano", "Kolo Touré", "Branislav Ivanović", "Thiago Silva", "Philipp Lahm", "Ashley Cole", "Gary Neville", "Andrea Barzagli", "Fabio Cannavaro", "Giorgio Chiellini", "Leonardo Bonucci", "Pepe"];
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
Philipp Lahm -> player_id 16423
Ashley Cole -> player_id 16459
Gary Neville -> player_id 16639
Andrea Barzagli -> player_id 14667
Fabio Cannavaro -> player_id 13610
Giorgio Chiellini -> player_id 14665
Leonardo Bonucci -> player_id 14661
Kléper Laveran Lima Ferreira -> player_id 12364
player-match rows for the three players: 1678
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 1498 | bench-listed rows skipped: 180 | unresolved matches: 0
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
Philipp Lahm -> player_id 16423
Ashley Cole -> player_id 16459
Gary Neville -> player_id 16639
Andrea Barzagli -> player_id 14667
Fabio Cannavaro -> player_id 13610
Giorgio Chiellini -> player_id 14665
Leonardo Bonucci -> player_id 14661
Kléper Laveran Lima Ferreira -> player_id 12364
player-match rows for the three players: 1678
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 1498 | bench-listed rows skipped: 180 | unresolved matches: 0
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
| Mats Hummels       | 11   | 10  | 0     | 0       | 0.00    | 1.9               | 2.0           | 61.8       | 86.4       | 67.0       | 0.78      | 0.0         | 2            | 14  |
| Pepe               | 50   | 47  | 4     | 1       | 0.11    | 1.7               | 1.2           | 70.7       | 86.0       | 57.7       | 1.17      | 3.0         | 12           | 63  |
| Philipp Lahm       | 5    | 5   | 1     | 0       | 0.20    | 1.2               | 2.0           | 62.5       | 87.4       | 78.0       | 0.60      | 0.0         | 2            | 4   |
| Thiago Silva       | 39   | 37  | 2     | 1       | 0.08    | 1.7               | 1.0           | 56.5       | 94.0       | 84.5       | 0.77      | 0.0         | 21           | 22  |

### Leonardo Bonucci: match-by-match

```rust

// ---- Leonardo Bonucci: match-by-match record ----
let pname = "Leonardo Bonucci";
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
Philipp Lahm -> player_id 16423
Ashley Cole -> player_id 16459
Gary Neville -> player_id 16639
Andrea Barzagli -> player_id 14667
Fabio Cannavaro -> player_id 13610
Giorgio Chiellini -> player_id 14665
Leonardo Bonucci -> player_id 14661
Kléper Laveran Lima Ferreira -> player_id 12364
player-match rows for the three players: 1678
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 1498 | bench-listed rows skipped: 180 | unresolved matches: 0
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
| Mats Hummels       | 11   | 10  | 0     | 0       | 0.00    | 1.9               | 2.0           | 61.8       | 86.4       | 67.0       | 0.78      | 0.0         | 2            | 14  |
| Pepe               | 50   | 47  | 4     | 1       | 0.11    | 1.7               | 1.2           | 70.7       | 86.0       | 57.7       | 1.17      | 3.0         | 12           | 63  |
| Philipp Lahm       | 5    | 5   | 1     | 0       | 0.20    | 1.2               | 2.0           | 62.5       | 87.4       | 78.0       | 0.60      | 0.0         | 2            | 4   |
| Thiago Silva       | 39   | 37  | 2     | 1       | 0.08    | 1.7               | 1.0           | 56.5       | 94.0       | 84.5       | 0.77      | 0.0         | 21           | 22  |

| date       | competition | opponent           | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | ------------------ | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2015-06-06 | Europe      | H Barcelona        | 1-3   | L   | 90   | 0   | 0-1       | 83.8   | 4     | 0   |     |
| 2015-08-23 | Serie A     | H Udinese          | 0-1   | L   | 90   | 4   | 2-1       | 82.7   | 2     | 0   |     |
| 2015-08-30 | Serie A     | A Roma             | 1-2   | L   | 90   | 1   | 0-0       | 86.4   | 1     | 0   |     |
| 2015-09-12 | Serie A     | H Chievo           | 1-1   | D   | 65   | 1   | 0-0       | 86.3   | 0     | 0   |     |
| 2015-09-23 | Serie A     | H Frosinone        | 1-1   | D   | 45   | 4   | 0-0       | 89.5   | 3     | 0   |     |
| 2015-09-26 | Serie A     | A Napoli           | 1-2   | L   | 90   | 2   | 1-0       | 85.9   | 0     | 1   |     |
| 2015-10-04 | Serie A     | H Bologna          | 3-1   | W   | 90   | 0   | 1-0       | 94.4   | 0     | 0   |     |
| 2015-10-18 | Serie A     | A Inter Milan      | 0-0   | D   | 90   | 0   | 1-0       | 88.9   | 1     | 0   | CS  |
| 2015-10-25 | Serie A     | H Atalanta         | 2-0   | W   | 90   | 3   | 0-2       | 95.5   | 1     | 0   | CS  |
| 2015-10-28 | Serie A     | A Sassuolo         | 0-1   | L   | 40   | 0   | 1-0       | 84.9   | 0     | 0   |     |
| 2015-10-31 | Serie A     | H Torino           | 2-1   | W   | 90   | 2   | 1-2       | 90.9   | 3     | 0   |     |
| 2015-11-08 | Serie A     | A Empoli           | 3-1   | W   | 68   | 1   | 1-0       | 86.2   | 0     | 0   |     |
| 2015-11-21 | Serie A     | H Milan            | 1-0   | W   | 45   | 2   | 1-0       | 80.0   | 0     | 0   | CS  |
| 2015-11-29 | Serie A     | A Palermo          | 3-0   | W   | 90   | 0   | 0-0       | 90.3   | 0     | 0   | CS  |
| 2015-12-04 | Serie A     | A Lazio            | 2-0   | W   | 90   | 0   | 1-0       | 82.1   | 1     | 0   | CS  |
| 2015-12-13 | Serie A     | H Fiorentina       | 3-1   | W   | 90   | 4   | 2-0       | 74.3   | 0     | 0   |     |
| 2015-12-20 | Serie A     | A Carpi            | 3-2   | W   | 90   | 0   | 0-0       | 92.2   | 0     | 0   |     |
| 2016-01-06 | Serie A     | H Hellas Verona    | 3-0   | W   | 90   | 2   | 0-0       | 84.2   | 1     | 0   | CS  |
| 2016-01-10 | Serie A     | A Sampdoria        | 2-1   | W   | 90   | 0   | 0-1       | 85.9   | 3     | 0   |     |
| 2016-01-17 | Serie A     | A Udinese          | 4-0   | W   | 90   | 3   | 0-0       | 92.5   | 3     | 0   | CS  |
| 2016-01-24 | Serie A     | H Roma             | 1-0   | W   | 90   | 0   | 2-0       | 88.1   | 0     | 0   | CS  |
| 2016-01-31 | Serie A     | A Chievo           | 4-0   | W   | 90   | 1   | 0-0       | 92.5   | 0     | 0   | CS  |
| 2016-02-03 | Serie A     | H Genoa            | 1-0   | W   | 90   | 3   | 0-0       | 84.9   | 2     | 0   | CS  |
| 2016-02-07 | Serie A     | A Frosinone        | 2-0   | W   | 61   | 0   | 0-1       | 82.0   | 0     | 0   | CS  |
| 2016-02-13 | Serie A     | H Napoli           | 1-0   | W   | 51   | 4   | 1-1       | 78.3   | 0     | 0   | CS  |
| 2016-02-19 | Serie A     | A Bologna          | 0-0   | D   | 90   | 0   | 0-1       | 84.7   | 2     | 0   | CS  |
| 2016-02-28 | Serie A     | H Inter Milan      | 2-0   | W   | 89   | 1   | 1-0       | 86.2   | 1     | 0   | CS  |
| 2016-03-06 | Serie A     | A Atalanta         | 2-0   | W   | 57   | 0   | 0-1       | 72.7   | 0     | 0   | CS  |
| 2016-03-11 | Serie A     | H Sassuolo         | 1-0   | W   | 89   | 1   | 0-1       | 74.5   | 1     | 0   | CS  |
| 2016-03-20 | Serie A     | A Torino           | 4-1   | W   | 90   | 2   | 0-0       | 75.0   | 4     | 1   |     |
| 2016-04-09 | Serie A     | A Milan            | 2-1   | W   | 90   | 1   | 0-0       | 91.3   | 1     | 0   |     |
| 2016-04-17 | Serie A     | H Palermo          | 4-0   | W   | 90   | 1   | 0-1       | 86.7   | 1     | 0   | CS  |
| 2016-04-20 | Serie A     | H Lazio            | 3-0   | W   | 90   | 0   | 0-2       | 88.4   | 0     | 0   | CS  |
| 2016-04-24 | Serie A     | A Fiorentina       | 2-1   | W   | 90   | 1   | 3-0       | 80.9   | 3     | 0   |     |
| 2016-05-01 | Serie A     | H Carpi            | 2-0   | W   | 90   | 2   | 1-1       | 89.1   | 0     | 1   | CS  |
| 2016-05-08 | Serie A     | A Hellas Verona    | 1-2   | L   | 90   | 0   | 2-0       | 83.1   | 0     | 0   |     |
| 2016-05-14 | Serie A     | H Sampdoria        | 5-0   | W   | 90   | 0   | 1-2       | 87.6   | 1     | 0   | CS  |
| 2017-06-03 | Europe      | H Real Madrid      | 1-4   | L   | 90   | 0   | 2-1       | 80.4   | 1     | 0   |     |
| 2021-06-11 | Other       | A Turkey           | 3-0   | W   | 90   | 1   | 0-0       | 93.2   | 0     | 0   | CS  |
| 2021-06-16 | Other       | H Switzerland      | 3-0   | W   | 78   | 1   | 0-0       | 89.3   | 0     | 0   | CS  |
| 2021-06-20 | Other       | H Wales            | 1-0   | W   | 45   | 0   | 0-1       | 90.0   | 0     | 0   | CS  |
| 2021-06-26 | Other       | H Austria          | 2-1   | W   | 90   | 3   | 0-0       | 89.5   | 0     | 0   |     |
| 2021-07-02 | Other       | A Belgium          | 2-1   | W   | 90   | 0   | 0-1       | 88.7   | 0     | 0   |     |
| 2021-07-06 | Other       | H Spain            | 1-1   | D   | 90   | 5   | 0-0       | 71.2   | 1     | 0   |     |
| 2021-07-11 | Other       | H England          | 1-1   | D   | 90   | 3   | 1-0       | 90.0   | 1     | 0   |     |
| 2023-11-12 | Other       | A Bayer Leverkusen | 0-4   | L   | 23   | 0   | 1-1       | 66.7   | 0     | 0   |     |

### Leonardo Bonucci: season-by-season

```rust

// ---- Leonardo Bonucci: season-by-season defensive record ----
let pname = "Leonardo Bonucci";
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
Philipp Lahm -> player_id 16423
Ashley Cole -> player_id 16459
Gary Neville -> player_id 16639
Andrea Barzagli -> player_id 14667
Fabio Cannavaro -> player_id 13610
Giorgio Chiellini -> player_id 14665
Leonardo Bonucci -> player_id 14661
Kléper Laveran Lima Ferreira -> player_id 12364
player-match rows for the three players: 1678
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 1498 | bench-listed rows skipped: 180 | unresolved matches: 0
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
| Mats Hummels       | 11   | 10  | 0     | 0       | 0.00    | 1.9               | 2.0           | 61.8       | 86.4       | 67.0       | 0.78      | 0.0         | 2            | 14  |
| Pepe               | 50   | 47  | 4     | 1       | 0.11    | 1.7               | 1.2           | 70.7       | 86.0       | 57.7       | 1.17      | 3.0         | 12           | 63  |
| Philipp Lahm       | 5    | 5   | 1     | 0       | 0.20    | 1.2               | 2.0           | 62.5       | 87.4       | 78.0       | 0.60      | 0.0         | 2            | 4   |
| Thiago Silva       | 39   | 37  | 2     | 1       | 0.08    | 1.7               | 1.0           | 56.5       | 94.0       | 84.5       | 0.77      | 0.0         | 21           | 22  |

| date       | competition | opponent           | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | ------------------ | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2015-06-06 | Europe      | H Barcelona        | 1-3   | L   | 90   | 0   | 0-1       | 83.8   | 4     | 0   |     |
| 2015-08-23 | Serie A     | H Udinese          | 0-1   | L   | 90   | 4   | 2-1       | 82.7   | 2     | 0   |     |
| 2015-08-30 | Serie A     | A Roma             | 1-2   | L   | 90   | 1   | 0-0       | 86.4   | 1     | 0   |     |
| 2015-09-12 | Serie A     | H Chievo           | 1-1   | D   | 65   | 1   | 0-0       | 86.3   | 0     | 0   |     |
| 2015-09-23 | Serie A     | H Frosinone        | 1-1   | D   | 45   | 4   | 0-0       | 89.5   | 3     | 0   |     |
| 2015-09-26 | Serie A     | A Napoli           | 1-2   | L   | 90   | 2   | 1-0       | 85.9   | 0     | 1   |     |
| 2015-10-04 | Serie A     | H Bologna          | 3-1   | W   | 90   | 0   | 1-0       | 94.4   | 0     | 0   |     |
| 2015-10-18 | Serie A     | A Inter Milan      | 0-0   | D   | 90   | 0   | 1-0       | 88.9   | 1     | 0   | CS  |
| 2015-10-25 | Serie A     | H Atalanta         | 2-0   | W   | 90   | 3   | 0-2       | 95.5   | 1     | 0   | CS  |
| 2015-10-28 | Serie A     | A Sassuolo         | 0-1   | L   | 40   | 0   | 1-0       | 84.9   | 0     | 0   |     |
| 2015-10-31 | Serie A     | H Torino           | 2-1   | W   | 90   | 2   | 1-2       | 90.9   | 3     | 0   |     |
| 2015-11-08 | Serie A     | A Empoli           | 3-1   | W   | 68   | 1   | 1-0       | 86.2   | 0     | 0   |     |
| 2015-11-21 | Serie A     | H Milan            | 1-0   | W   | 45   | 2   | 1-0       | 80.0   | 0     | 0   | CS  |
| 2015-11-29 | Serie A     | A Palermo          | 3-0   | W   | 90   | 0   | 0-0       | 90.3   | 0     | 0   | CS  |
| 2015-12-04 | Serie A     | A Lazio            | 2-0   | W   | 90   | 0   | 1-0       | 82.1   | 1     | 0   | CS  |
| 2015-12-13 | Serie A     | H Fiorentina       | 3-1   | W   | 90   | 4   | 2-0       | 74.3   | 0     | 0   |     |
| 2015-12-20 | Serie A     | A Carpi            | 3-2   | W   | 90   | 0   | 0-0       | 92.2   | 0     | 0   |     |
| 2016-01-06 | Serie A     | H Hellas Verona    | 3-0   | W   | 90   | 2   | 0-0       | 84.2   | 1     | 0   | CS  |
| 2016-01-10 | Serie A     | A Sampdoria        | 2-1   | W   | 90   | 0   | 0-1       | 85.9   | 3     | 0   |     |
| 2016-01-17 | Serie A     | A Udinese          | 4-0   | W   | 90   | 3   | 0-0       | 92.5   | 3     | 0   | CS  |
| 2016-01-24 | Serie A     | H Roma             | 1-0   | W   | 90   | 0   | 2-0       | 88.1   | 0     | 0   | CS  |
| 2016-01-31 | Serie A     | A Chievo           | 4-0   | W   | 90   | 1   | 0-0       | 92.5   | 0     | 0   | CS  |
| 2016-02-03 | Serie A     | H Genoa            | 1-0   | W   | 90   | 3   | 0-0       | 84.9   | 2     | 0   | CS  |
| 2016-02-07 | Serie A     | A Frosinone        | 2-0   | W   | 61   | 0   | 0-1       | 82.0   | 0     | 0   | CS  |
| 2016-02-13 | Serie A     | H Napoli           | 1-0   | W   | 51   | 4   | 1-1       | 78.3   | 0     | 0   | CS  |
| 2016-02-19 | Serie A     | A Bologna          | 0-0   | D   | 90   | 0   | 0-1       | 84.7   | 2     | 0   | CS  |
| 2016-02-28 | Serie A     | H Inter Milan      | 2-0   | W   | 89   | 1   | 1-0       | 86.2   | 1     | 0   | CS  |
| 2016-03-06 | Serie A     | A Atalanta         | 2-0   | W   | 57   | 0   | 0-1       | 72.7   | 0     | 0   | CS  |
| 2016-03-11 | Serie A     | H Sassuolo         | 1-0   | W   | 89   | 1   | 0-1       | 74.5   | 1     | 0   | CS  |
| 2016-03-20 | Serie A     | A Torino           | 4-1   | W   | 90   | 2   | 0-0       | 75.0   | 4     | 1   |     |
| 2016-04-09 | Serie A     | A Milan            | 2-1   | W   | 90   | 1   | 0-0       | 91.3   | 1     | 0   |     |
| 2016-04-17 | Serie A     | H Palermo          | 4-0   | W   | 90   | 1   | 0-1       | 86.7   | 1     | 0   | CS  |
| 2016-04-20 | Serie A     | H Lazio            | 3-0   | W   | 90   | 0   | 0-2       | 88.4   | 0     | 0   | CS  |
| 2016-04-24 | Serie A     | A Fiorentina       | 2-1   | W   | 90   | 1   | 3-0       | 80.9   | 3     | 0   |     |
| 2016-05-01 | Serie A     | H Carpi            | 2-0   | W   | 90   | 2   | 1-1       | 89.1   | 0     | 1   | CS  |
| 2016-05-08 | Serie A     | A Hellas Verona    | 1-2   | L   | 90   | 0   | 2-0       | 83.1   | 0     | 0   |     |
| 2016-05-14 | Serie A     | H Sampdoria        | 5-0   | W   | 90   | 0   | 1-2       | 87.6   | 1     | 0   | CS  |
| 2017-06-03 | Europe      | H Real Madrid      | 1-4   | L   | 90   | 0   | 2-1       | 80.4   | 1     | 0   |     |
| 2021-06-11 | Other       | A Turkey           | 3-0   | W   | 90   | 1   | 0-0       | 93.2   | 0     | 0   | CS  |
| 2021-06-16 | Other       | H Switzerland      | 3-0   | W   | 78   | 1   | 0-0       | 89.3   | 0     | 0   | CS  |
| 2021-06-20 | Other       | H Wales            | 1-0   | W   | 45   | 0   | 0-1       | 90.0   | 0     | 0   | CS  |
| 2021-06-26 | Other       | H Austria          | 2-1   | W   | 90   | 3   | 0-0       | 89.5   | 0     | 0   |     |
| 2021-07-02 | Other       | A Belgium          | 2-1   | W   | 90   | 0   | 0-1       | 88.7   | 0     | 0   |     |
| 2021-07-06 | Other       | H Spain            | 1-1   | D   | 90   | 5   | 0-0       | 71.2   | 1     | 0   |     |
| 2021-07-11 | Other       | H England          | 1-1   | D   | 90   | 3   | 1-0       | 90.0   | 1     | 0   |     |
| 2023-11-12 | Other       | A Bayer Leverkusen | 0-4   | L   | 23   | 0   | 1-1       | 66.7   | 0     | 0   |     |

| season | competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2014   | Europe      | 1    | 1   | 0.0     | 0.0           | 0.0        | 83.8       | 37.0       | 4.00      | 0   | 3   |
| 2015   | Serie A     | 36   | 33  | 1.4     | 0.7           | 57.5       | 86.6       | 71.3       | 1.07      | 20  | 20  |
| 2016   | Europe      | 1    | 1   | 0.0     | 2.0           | 66.7       | 80.4       | 46.0       | 1.00      | 0   | 4   |
| 2020   | Other       | 7    | 6   | 2.0     | 0.2           | 33.3       | 88.0       | 74.8       | 0.31      | 3   | 4   |
| 2023   | Other       | 1    | 0   | 0.0     | 3.9           | 50.0       | 66.7       | 35.2       | 0.00      | 0   | 4   |

### Leonardo Bonucci: competitions

```rust

// ---- Leonardo Bonucci: output by competition ----
let pname = "Leonardo Bonucci";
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
Philipp Lahm -> player_id 16423
Ashley Cole -> player_id 16459
Gary Neville -> player_id 16639
Andrea Barzagli -> player_id 14667
Fabio Cannavaro -> player_id 13610
Giorgio Chiellini -> player_id 14665
Leonardo Bonucci -> player_id 14661
Kléper Laveran Lima Ferreira -> player_id 12364
player-match rows for the three players: 1678
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 1498 | bench-listed rows skipped: 180 | unresolved matches: 0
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
| Mats Hummels       | 11   | 10  | 0     | 0       | 0.00    | 1.9               | 2.0           | 61.8       | 86.4       | 67.0       | 0.78      | 0.0         | 2            | 14  |
| Pepe               | 50   | 47  | 4     | 1       | 0.11    | 1.7               | 1.2           | 70.7       | 86.0       | 57.7       | 1.17      | 3.0         | 12           | 63  |
| Philipp Lahm       | 5    | 5   | 1     | 0       | 0.20    | 1.2               | 2.0           | 62.5       | 87.4       | 78.0       | 0.60      | 0.0         | 2            | 4   |
| Thiago Silva       | 39   | 37  | 2     | 1       | 0.08    | 1.7               | 1.0           | 56.5       | 94.0       | 84.5       | 0.77      | 0.0         | 21           | 22  |

| date       | competition | opponent           | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | ------------------ | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2015-06-06 | Europe      | H Barcelona        | 1-3   | L   | 90   | 0   | 0-1       | 83.8   | 4     | 0   |     |
| 2015-08-23 | Serie A     | H Udinese          | 0-1   | L   | 90   | 4   | 2-1       | 82.7   | 2     | 0   |     |
| 2015-08-30 | Serie A     | A Roma             | 1-2   | L   | 90   | 1   | 0-0       | 86.4   | 1     | 0   |     |
| 2015-09-12 | Serie A     | H Chievo           | 1-1   | D   | 65   | 1   | 0-0       | 86.3   | 0     | 0   |     |
| 2015-09-23 | Serie A     | H Frosinone        | 1-1   | D   | 45   | 4   | 0-0       | 89.5   | 3     | 0   |     |
| 2015-09-26 | Serie A     | A Napoli           | 1-2   | L   | 90   | 2   | 1-0       | 85.9   | 0     | 1   |     |
| 2015-10-04 | Serie A     | H Bologna          | 3-1   | W   | 90   | 0   | 1-0       | 94.4   | 0     | 0   |     |
| 2015-10-18 | Serie A     | A Inter Milan      | 0-0   | D   | 90   | 0   | 1-0       | 88.9   | 1     | 0   | CS  |
| 2015-10-25 | Serie A     | H Atalanta         | 2-0   | W   | 90   | 3   | 0-2       | 95.5   | 1     | 0   | CS  |
| 2015-10-28 | Serie A     | A Sassuolo         | 0-1   | L   | 40   | 0   | 1-0       | 84.9   | 0     | 0   |     |
| 2015-10-31 | Serie A     | H Torino           | 2-1   | W   | 90   | 2   | 1-2       | 90.9   | 3     | 0   |     |
| 2015-11-08 | Serie A     | A Empoli           | 3-1   | W   | 68   | 1   | 1-0       | 86.2   | 0     | 0   |     |
| 2015-11-21 | Serie A     | H Milan            | 1-0   | W   | 45   | 2   | 1-0       | 80.0   | 0     | 0   | CS  |
| 2015-11-29 | Serie A     | A Palermo          | 3-0   | W   | 90   | 0   | 0-0       | 90.3   | 0     | 0   | CS  |
| 2015-12-04 | Serie A     | A Lazio            | 2-0   | W   | 90   | 0   | 1-0       | 82.1   | 1     | 0   | CS  |
| 2015-12-13 | Serie A     | H Fiorentina       | 3-1   | W   | 90   | 4   | 2-0       | 74.3   | 0     | 0   |     |
| 2015-12-20 | Serie A     | A Carpi            | 3-2   | W   | 90   | 0   | 0-0       | 92.2   | 0     | 0   |     |
| 2016-01-06 | Serie A     | H Hellas Verona    | 3-0   | W   | 90   | 2   | 0-0       | 84.2   | 1     | 0   | CS  |
| 2016-01-10 | Serie A     | A Sampdoria        | 2-1   | W   | 90   | 0   | 0-1       | 85.9   | 3     | 0   |     |
| 2016-01-17 | Serie A     | A Udinese          | 4-0   | W   | 90   | 3   | 0-0       | 92.5   | 3     | 0   | CS  |
| 2016-01-24 | Serie A     | H Roma             | 1-0   | W   | 90   | 0   | 2-0       | 88.1   | 0     | 0   | CS  |
| 2016-01-31 | Serie A     | A Chievo           | 4-0   | W   | 90   | 1   | 0-0       | 92.5   | 0     | 0   | CS  |
| 2016-02-03 | Serie A     | H Genoa            | 1-0   | W   | 90   | 3   | 0-0       | 84.9   | 2     | 0   | CS  |
| 2016-02-07 | Serie A     | A Frosinone        | 2-0   | W   | 61   | 0   | 0-1       | 82.0   | 0     | 0   | CS  |
| 2016-02-13 | Serie A     | H Napoli           | 1-0   | W   | 51   | 4   | 1-1       | 78.3   | 0     | 0   | CS  |
| 2016-02-19 | Serie A     | A Bologna          | 0-0   | D   | 90   | 0   | 0-1       | 84.7   | 2     | 0   | CS  |
| 2016-02-28 | Serie A     | H Inter Milan      | 2-0   | W   | 89   | 1   | 1-0       | 86.2   | 1     | 0   | CS  |
| 2016-03-06 | Serie A     | A Atalanta         | 2-0   | W   | 57   | 0   | 0-1       | 72.7   | 0     | 0   | CS  |
| 2016-03-11 | Serie A     | H Sassuolo         | 1-0   | W   | 89   | 1   | 0-1       | 74.5   | 1     | 0   | CS  |
| 2016-03-20 | Serie A     | A Torino           | 4-1   | W   | 90   | 2   | 0-0       | 75.0   | 4     | 1   |     |
| 2016-04-09 | Serie A     | A Milan            | 2-1   | W   | 90   | 1   | 0-0       | 91.3   | 1     | 0   |     |
| 2016-04-17 | Serie A     | H Palermo          | 4-0   | W   | 90   | 1   | 0-1       | 86.7   | 1     | 0   | CS  |
| 2016-04-20 | Serie A     | H Lazio            | 3-0   | W   | 90   | 0   | 0-2       | 88.4   | 0     | 0   | CS  |
| 2016-04-24 | Serie A     | A Fiorentina       | 2-1   | W   | 90   | 1   | 3-0       | 80.9   | 3     | 0   |     |
| 2016-05-01 | Serie A     | H Carpi            | 2-0   | W   | 90   | 2   | 1-1       | 89.1   | 0     | 1   | CS  |
| 2016-05-08 | Serie A     | A Hellas Verona    | 1-2   | L   | 90   | 0   | 2-0       | 83.1   | 0     | 0   |     |
| 2016-05-14 | Serie A     | H Sampdoria        | 5-0   | W   | 90   | 0   | 1-2       | 87.6   | 1     | 0   | CS  |
| 2017-06-03 | Europe      | H Real Madrid      | 1-4   | L   | 90   | 0   | 2-1       | 80.4   | 1     | 0   |     |
| 2021-06-11 | Other       | A Turkey           | 3-0   | W   | 90   | 1   | 0-0       | 93.2   | 0     | 0   | CS  |
| 2021-06-16 | Other       | H Switzerland      | 3-0   | W   | 78   | 1   | 0-0       | 89.3   | 0     | 0   | CS  |
| 2021-06-20 | Other       | H Wales            | 1-0   | W   | 45   | 0   | 0-1       | 90.0   | 0     | 0   | CS  |
| 2021-06-26 | Other       | H Austria          | 2-1   | W   | 90   | 3   | 0-0       | 89.5   | 0     | 0   |     |
| 2021-07-02 | Other       | A Belgium          | 2-1   | W   | 90   | 0   | 0-1       | 88.7   | 0     | 0   |     |
| 2021-07-06 | Other       | H Spain            | 1-1   | D   | 90   | 5   | 0-0       | 71.2   | 1     | 0   |     |
| 2021-07-11 | Other       | H England          | 1-1   | D   | 90   | 3   | 1-0       | 90.0   | 1     | 0   |     |
| 2023-11-12 | Other       | A Bayer Leverkusen | 0-4   | L   | 23   | 0   | 1-1       | 66.7   | 0     | 0   |     |

| season | competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2014   | Europe      | 1    | 1   | 0.0     | 0.0           | 0.0        | 83.8       | 37.0       | 4.00      | 0   | 3   |
| 2015   | Serie A     | 36   | 33  | 1.4     | 0.7           | 57.5       | 86.6       | 71.3       | 1.07      | 20  | 20  |
| 2016   | Europe      | 1    | 1   | 0.0     | 2.0           | 66.7       | 80.4       | 46.0       | 1.00      | 0   | 4   |
| 2020   | Other       | 7    | 6   | 2.0     | 0.2           | 33.3       | 88.0       | 74.8       | 0.31      | 3   | 4   |
| 2023   | Other       | 1    | 0   | 0.0     | 3.9           | 50.0       | 66.7       | 35.2       | 0.00      | 0   | 4   |

| competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Europe      | 2    | 2   | 0.0     | 1.0           | 50.0       | 81.9       | 0   | 7   |
| Other       | 8    | 7   | 2.0     | 0.3           | 40.0       | 87.6       | 3   | 8   |
| Serie A     | 36   | 33  | 1.4     | 0.7           | 57.5       | 86.6       | 20  | 20  |

### Leonardo Bonucci: clubs

```rust

// ---- Leonardo Bonucci: clubs ----
let pname = "Leonardo Bonucci";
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
Philipp Lahm -> player_id 16423
Ashley Cole -> player_id 16459
Gary Neville -> player_id 16639
Andrea Barzagli -> player_id 14667
Fabio Cannavaro -> player_id 13610
Giorgio Chiellini -> player_id 14665
Leonardo Bonucci -> player_id 14661
Kléper Laveran Lima Ferreira -> player_id 12364
player-match rows for the three players: 1678
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 1498 | bench-listed rows skipped: 180 | unresolved matches: 0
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
| Mats Hummels       | 11   | 10  | 0     | 0       | 0.00    | 1.9               | 2.0           | 61.8       | 86.4       | 67.0       | 0.78      | 0.0         | 2            | 14  |
| Pepe               | 50   | 47  | 4     | 1       | 0.11    | 1.7               | 1.2           | 70.7       | 86.0       | 57.7       | 1.17      | 3.0         | 12           | 63  |
| Philipp Lahm       | 5    | 5   | 1     | 0       | 0.20    | 1.2               | 2.0           | 62.5       | 87.4       | 78.0       | 0.60      | 0.0         | 2            | 4   |
| Thiago Silva       | 39   | 37  | 2     | 1       | 0.08    | 1.7               | 1.0           | 56.5       | 94.0       | 84.5       | 0.77      | 0.0         | 21           | 22  |

| date       | competition | opponent           | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | ------------------ | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2015-06-06 | Europe      | H Barcelona        | 1-3   | L   | 90   | 0   | 0-1       | 83.8   | 4     | 0   |     |
| 2015-08-23 | Serie A     | H Udinese          | 0-1   | L   | 90   | 4   | 2-1       | 82.7   | 2     | 0   |     |
| 2015-08-30 | Serie A     | A Roma             | 1-2   | L   | 90   | 1   | 0-0       | 86.4   | 1     | 0   |     |
| 2015-09-12 | Serie A     | H Chievo           | 1-1   | D   | 65   | 1   | 0-0       | 86.3   | 0     | 0   |     |
| 2015-09-23 | Serie A     | H Frosinone        | 1-1   | D   | 45   | 4   | 0-0       | 89.5   | 3     | 0   |     |
| 2015-09-26 | Serie A     | A Napoli           | 1-2   | L   | 90   | 2   | 1-0       | 85.9   | 0     | 1   |     |
| 2015-10-04 | Serie A     | H Bologna          | 3-1   | W   | 90   | 0   | 1-0       | 94.4   | 0     | 0   |     |
| 2015-10-18 | Serie A     | A Inter Milan      | 0-0   | D   | 90   | 0   | 1-0       | 88.9   | 1     | 0   | CS  |
| 2015-10-25 | Serie A     | H Atalanta         | 2-0   | W   | 90   | 3   | 0-2       | 95.5   | 1     | 0   | CS  |
| 2015-10-28 | Serie A     | A Sassuolo         | 0-1   | L   | 40   | 0   | 1-0       | 84.9   | 0     | 0   |     |
| 2015-10-31 | Serie A     | H Torino           | 2-1   | W   | 90   | 2   | 1-2       | 90.9   | 3     | 0   |     |
| 2015-11-08 | Serie A     | A Empoli           | 3-1   | W   | 68   | 1   | 1-0       | 86.2   | 0     | 0   |     |
| 2015-11-21 | Serie A     | H Milan            | 1-0   | W   | 45   | 2   | 1-0       | 80.0   | 0     | 0   | CS  |
| 2015-11-29 | Serie A     | A Palermo          | 3-0   | W   | 90   | 0   | 0-0       | 90.3   | 0     | 0   | CS  |
| 2015-12-04 | Serie A     | A Lazio            | 2-0   | W   | 90   | 0   | 1-0       | 82.1   | 1     | 0   | CS  |
| 2015-12-13 | Serie A     | H Fiorentina       | 3-1   | W   | 90   | 4   | 2-0       | 74.3   | 0     | 0   |     |
| 2015-12-20 | Serie A     | A Carpi            | 3-2   | W   | 90   | 0   | 0-0       | 92.2   | 0     | 0   |     |
| 2016-01-06 | Serie A     | H Hellas Verona    | 3-0   | W   | 90   | 2   | 0-0       | 84.2   | 1     | 0   | CS  |
| 2016-01-10 | Serie A     | A Sampdoria        | 2-1   | W   | 90   | 0   | 0-1       | 85.9   | 3     | 0   |     |
| 2016-01-17 | Serie A     | A Udinese          | 4-0   | W   | 90   | 3   | 0-0       | 92.5   | 3     | 0   | CS  |
| 2016-01-24 | Serie A     | H Roma             | 1-0   | W   | 90   | 0   | 2-0       | 88.1   | 0     | 0   | CS  |
| 2016-01-31 | Serie A     | A Chievo           | 4-0   | W   | 90   | 1   | 0-0       | 92.5   | 0     | 0   | CS  |
| 2016-02-03 | Serie A     | H Genoa            | 1-0   | W   | 90   | 3   | 0-0       | 84.9   | 2     | 0   | CS  |
| 2016-02-07 | Serie A     | A Frosinone        | 2-0   | W   | 61   | 0   | 0-1       | 82.0   | 0     | 0   | CS  |
| 2016-02-13 | Serie A     | H Napoli           | 1-0   | W   | 51   | 4   | 1-1       | 78.3   | 0     | 0   | CS  |
| 2016-02-19 | Serie A     | A Bologna          | 0-0   | D   | 90   | 0   | 0-1       | 84.7   | 2     | 0   | CS  |
| 2016-02-28 | Serie A     | H Inter Milan      | 2-0   | W   | 89   | 1   | 1-0       | 86.2   | 1     | 0   | CS  |
| 2016-03-06 | Serie A     | A Atalanta         | 2-0   | W   | 57   | 0   | 0-1       | 72.7   | 0     | 0   | CS  |
| 2016-03-11 | Serie A     | H Sassuolo         | 1-0   | W   | 89   | 1   | 0-1       | 74.5   | 1     | 0   | CS  |
| 2016-03-20 | Serie A     | A Torino           | 4-1   | W   | 90   | 2   | 0-0       | 75.0   | 4     | 1   |     |
| 2016-04-09 | Serie A     | A Milan            | 2-1   | W   | 90   | 1   | 0-0       | 91.3   | 1     | 0   |     |
| 2016-04-17 | Serie A     | H Palermo          | 4-0   | W   | 90   | 1   | 0-1       | 86.7   | 1     | 0   | CS  |
| 2016-04-20 | Serie A     | H Lazio            | 3-0   | W   | 90   | 0   | 0-2       | 88.4   | 0     | 0   | CS  |
| 2016-04-24 | Serie A     | A Fiorentina       | 2-1   | W   | 90   | 1   | 3-0       | 80.9   | 3     | 0   |     |
| 2016-05-01 | Serie A     | H Carpi            | 2-0   | W   | 90   | 2   | 1-1       | 89.1   | 0     | 1   | CS  |
| 2016-05-08 | Serie A     | A Hellas Verona    | 1-2   | L   | 90   | 0   | 2-0       | 83.1   | 0     | 0   |     |
| 2016-05-14 | Serie A     | H Sampdoria        | 5-0   | W   | 90   | 0   | 1-2       | 87.6   | 1     | 0   | CS  |
| 2017-06-03 | Europe      | H Real Madrid      | 1-4   | L   | 90   | 0   | 2-1       | 80.4   | 1     | 0   |     |
| 2021-06-11 | Other       | A Turkey           | 3-0   | W   | 90   | 1   | 0-0       | 93.2   | 0     | 0   | CS  |
| 2021-06-16 | Other       | H Switzerland      | 3-0   | W   | 78   | 1   | 0-0       | 89.3   | 0     | 0   | CS  |
| 2021-06-20 | Other       | H Wales            | 1-0   | W   | 45   | 0   | 0-1       | 90.0   | 0     | 0   | CS  |
| 2021-06-26 | Other       | H Austria          | 2-1   | W   | 90   | 3   | 0-0       | 89.5   | 0     | 0   |     |
| 2021-07-02 | Other       | A Belgium          | 2-1   | W   | 90   | 0   | 0-1       | 88.7   | 0     | 0   |     |
| 2021-07-06 | Other       | H Spain            | 1-1   | D   | 90   | 5   | 0-0       | 71.2   | 1     | 0   |     |
| 2021-07-11 | Other       | H England          | 1-1   | D   | 90   | 3   | 1-0       | 90.0   | 1     | 0   |     |
| 2023-11-12 | Other       | A Bayer Leverkusen | 0-4   | L   | 23   | 0   | 1-1       | 66.7   | 0     | 0   |     |

| season | competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2014   | Europe      | 1    | 1   | 0.0     | 0.0           | 0.0        | 83.8       | 37.0       | 4.00      | 0   | 3   |
| 2015   | Serie A     | 36   | 33  | 1.4     | 0.7           | 57.5       | 86.6       | 71.3       | 1.07      | 20  | 20  |
| 2016   | Europe      | 1    | 1   | 0.0     | 2.0           | 66.7       | 80.4       | 46.0       | 1.00      | 0   | 4   |
| 2020   | Other       | 7    | 6   | 2.0     | 0.2           | 33.3       | 88.0       | 74.8       | 0.31      | 3   | 4   |
| 2023   | Other       | 1    | 0   | 0.0     | 3.9           | 50.0       | 66.7       | 35.2       | 0.00      | 0   | 4   |

| competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Europe      | 2    | 2   | 0.0     | 1.0           | 50.0       | 81.9       | 0   | 7   |
| Other       | 8    | 7   | 2.0     | 0.3           | 40.0       | 87.6       | 3   | 8   |
| Serie A     | 36   | 33  | 1.4     | 0.7           | 57.5       | 86.6       | 20  | 20  |

| club     | apps | 90s | INT /90 | duels won /90 | pass acc % | CS  |
| -------- | ---- | --- | ------- | ------------- | ---------- | --- |
| Juventus | 38   | 35  | 1.3     | 0.7           | 86.4       | 20  |
| Italy    | 7    | 6   | 2.0     | 0.2           | 88.0       | 3   |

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
Philipp Lahm -> player_id 16423
Ashley Cole -> player_id 16459
Gary Neville -> player_id 16639
Andrea Barzagli -> player_id 14667
Fabio Cannavaro -> player_id 13610
Giorgio Chiellini -> player_id 14665
Leonardo Bonucci -> player_id 14661
Kléper Laveran Lima Ferreira -> player_id 12364
player-match rows for the three players: 1678
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 1498 | bench-listed rows skipped: 180 | unresolved matches: 0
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
| Mats Hummels       | 11   | 10  | 0     | 0       | 0.00    | 1.9               | 2.0           | 61.8       | 86.4       | 67.0       | 0.78      | 0.0         | 2            | 14  |
| Pepe               | 50   | 47  | 4     | 1       | 0.11    | 1.7               | 1.2           | 70.7       | 86.0       | 57.7       | 1.17      | 3.0         | 12           | 63  |
| Philipp Lahm       | 5    | 5   | 1     | 0       | 0.20    | 1.2               | 2.0           | 62.5       | 87.4       | 78.0       | 0.60      | 0.0         | 2            | 4   |
| Thiago Silva       | 39   | 37  | 2     | 1       | 0.08    | 1.7               | 1.0           | 56.5       | 94.0       | 84.5       | 0.77      | 0.0         | 21           | 22  |

| date       | competition | opponent           | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | ------------------ | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2015-06-06 | Europe      | H Barcelona        | 1-3   | L   | 90   | 0   | 0-1       | 83.8   | 4     | 0   |     |
| 2015-08-23 | Serie A     | H Udinese          | 0-1   | L   | 90   | 4   | 2-1       | 82.7   | 2     | 0   |     |
| 2015-08-30 | Serie A     | A Roma             | 1-2   | L   | 90   | 1   | 0-0       | 86.4   | 1     | 0   |     |
| 2015-09-12 | Serie A     | H Chievo           | 1-1   | D   | 65   | 1   | 0-0       | 86.3   | 0     | 0   |     |
| 2015-09-23 | Serie A     | H Frosinone        | 1-1   | D   | 45   | 4   | 0-0       | 89.5   | 3     | 0   |     |
| 2015-09-26 | Serie A     | A Napoli           | 1-2   | L   | 90   | 2   | 1-0       | 85.9   | 0     | 1   |     |
| 2015-10-04 | Serie A     | H Bologna          | 3-1   | W   | 90   | 0   | 1-0       | 94.4   | 0     | 0   |     |
| 2015-10-18 | Serie A     | A Inter Milan      | 0-0   | D   | 90   | 0   | 1-0       | 88.9   | 1     | 0   | CS  |
| 2015-10-25 | Serie A     | H Atalanta         | 2-0   | W   | 90   | 3   | 0-2       | 95.5   | 1     | 0   | CS  |
| 2015-10-28 | Serie A     | A Sassuolo         | 0-1   | L   | 40   | 0   | 1-0       | 84.9   | 0     | 0   |     |
| 2015-10-31 | Serie A     | H Torino           | 2-1   | W   | 90   | 2   | 1-2       | 90.9   | 3     | 0   |     |
| 2015-11-08 | Serie A     | A Empoli           | 3-1   | W   | 68   | 1   | 1-0       | 86.2   | 0     | 0   |     |
| 2015-11-21 | Serie A     | H Milan            | 1-0   | W   | 45   | 2   | 1-0       | 80.0   | 0     | 0   | CS  |
| 2015-11-29 | Serie A     | A Palermo          | 3-0   | W   | 90   | 0   | 0-0       | 90.3   | 0     | 0   | CS  |
| 2015-12-04 | Serie A     | A Lazio            | 2-0   | W   | 90   | 0   | 1-0       | 82.1   | 1     | 0   | CS  |
| 2015-12-13 | Serie A     | H Fiorentina       | 3-1   | W   | 90   | 4   | 2-0       | 74.3   | 0     | 0   |     |
| 2015-12-20 | Serie A     | A Carpi            | 3-2   | W   | 90   | 0   | 0-0       | 92.2   | 0     | 0   |     |
| 2016-01-06 | Serie A     | H Hellas Verona    | 3-0   | W   | 90   | 2   | 0-0       | 84.2   | 1     | 0   | CS  |
| 2016-01-10 | Serie A     | A Sampdoria        | 2-1   | W   | 90   | 0   | 0-1       | 85.9   | 3     | 0   |     |
| 2016-01-17 | Serie A     | A Udinese          | 4-0   | W   | 90   | 3   | 0-0       | 92.5   | 3     | 0   | CS  |
| 2016-01-24 | Serie A     | H Roma             | 1-0   | W   | 90   | 0   | 2-0       | 88.1   | 0     | 0   | CS  |
| 2016-01-31 | Serie A     | A Chievo           | 4-0   | W   | 90   | 1   | 0-0       | 92.5   | 0     | 0   | CS  |
| 2016-02-03 | Serie A     | H Genoa            | 1-0   | W   | 90   | 3   | 0-0       | 84.9   | 2     | 0   | CS  |
| 2016-02-07 | Serie A     | A Frosinone        | 2-0   | W   | 61   | 0   | 0-1       | 82.0   | 0     | 0   | CS  |
| 2016-02-13 | Serie A     | H Napoli           | 1-0   | W   | 51   | 4   | 1-1       | 78.3   | 0     | 0   | CS  |
| 2016-02-19 | Serie A     | A Bologna          | 0-0   | D   | 90   | 0   | 0-1       | 84.7   | 2     | 0   | CS  |
| 2016-02-28 | Serie A     | H Inter Milan      | 2-0   | W   | 89   | 1   | 1-0       | 86.2   | 1     | 0   | CS  |
| 2016-03-06 | Serie A     | A Atalanta         | 2-0   | W   | 57   | 0   | 0-1       | 72.7   | 0     | 0   | CS  |
| 2016-03-11 | Serie A     | H Sassuolo         | 1-0   | W   | 89   | 1   | 0-1       | 74.5   | 1     | 0   | CS  |
| 2016-03-20 | Serie A     | A Torino           | 4-1   | W   | 90   | 2   | 0-0       | 75.0   | 4     | 1   |     |
| 2016-04-09 | Serie A     | A Milan            | 2-1   | W   | 90   | 1   | 0-0       | 91.3   | 1     | 0   |     |
| 2016-04-17 | Serie A     | H Palermo          | 4-0   | W   | 90   | 1   | 0-1       | 86.7   | 1     | 0   | CS  |
| 2016-04-20 | Serie A     | H Lazio            | 3-0   | W   | 90   | 0   | 0-2       | 88.4   | 0     | 0   | CS  |
| 2016-04-24 | Serie A     | A Fiorentina       | 2-1   | W   | 90   | 1   | 3-0       | 80.9   | 3     | 0   |     |
| 2016-05-01 | Serie A     | H Carpi            | 2-0   | W   | 90   | 2   | 1-1       | 89.1   | 0     | 1   | CS  |
| 2016-05-08 | Serie A     | A Hellas Verona    | 1-2   | L   | 90   | 0   | 2-0       | 83.1   | 0     | 0   |     |
| 2016-05-14 | Serie A     | H Sampdoria        | 5-0   | W   | 90   | 0   | 1-2       | 87.6   | 1     | 0   | CS  |
| 2017-06-03 | Europe      | H Real Madrid      | 1-4   | L   | 90   | 0   | 2-1       | 80.4   | 1     | 0   |     |
| 2021-06-11 | Other       | A Turkey           | 3-0   | W   | 90   | 1   | 0-0       | 93.2   | 0     | 0   | CS  |
| 2021-06-16 | Other       | H Switzerland      | 3-0   | W   | 78   | 1   | 0-0       | 89.3   | 0     | 0   | CS  |
| 2021-06-20 | Other       | H Wales            | 1-0   | W   | 45   | 0   | 0-1       | 90.0   | 0     | 0   | CS  |
| 2021-06-26 | Other       | H Austria          | 2-1   | W   | 90   | 3   | 0-0       | 89.5   | 0     | 0   |     |
| 2021-07-02 | Other       | A Belgium          | 2-1   | W   | 90   | 0   | 0-1       | 88.7   | 0     | 0   |     |
| 2021-07-06 | Other       | H Spain            | 1-1   | D   | 90   | 5   | 0-0       | 71.2   | 1     | 0   |     |
| 2021-07-11 | Other       | H England          | 1-1   | D   | 90   | 3   | 1-0       | 90.0   | 1     | 0   |     |
| 2023-11-12 | Other       | A Bayer Leverkusen | 0-4   | L   | 23   | 0   | 1-1       | 66.7   | 0     | 0   |     |

| season | competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2014   | Europe      | 1    | 1   | 0.0     | 0.0           | 0.0        | 83.8       | 37.0       | 4.00      | 0   | 3   |
| 2015   | Serie A     | 36   | 33  | 1.4     | 0.7           | 57.5       | 86.6       | 71.3       | 1.07      | 20  | 20  |
| 2016   | Europe      | 1    | 1   | 0.0     | 2.0           | 66.7       | 80.4       | 46.0       | 1.00      | 0   | 4   |
| 2020   | Other       | 7    | 6   | 2.0     | 0.2           | 33.3       | 88.0       | 74.8       | 0.31      | 3   | 4   |
| 2023   | Other       | 1    | 0   | 0.0     | 3.9           | 50.0       | 66.7       | 35.2       | 0.00      | 0   | 4   |

| competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Europe      | 2    | 2   | 0.0     | 1.0           | 50.0       | 81.9       | 0   | 7   |
| Other       | 8    | 7   | 2.0     | 0.3           | 40.0       | 87.6       | 3   | 8   |
| Serie A     | 36   | 33  | 1.4     | 0.7           | 57.5       | 86.6       | 20  | 20  |

| club     | apps | 90s | INT /90 | duels won /90 | pass acc % | CS  |
| -------- | ---- | --- | ------- | ------------- | ---------- | --- |
| Juventus | 38   | 35  | 1.3     | 0.7           | 86.4       | 20  |
| Italy    | 7    | 6   | 2.0     | 0.2           | 88.0       | 3   |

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
Philipp Lahm -> player_id 16423
Ashley Cole -> player_id 16459
Gary Neville -> player_id 16639
Andrea Barzagli -> player_id 14667
Fabio Cannavaro -> player_id 13610
Giorgio Chiellini -> player_id 14665
Leonardo Bonucci -> player_id 14661
Kléper Laveran Lima Ferreira -> player_id 12364
player-match rows for the three players: 1678
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 1498 | bench-listed rows skipped: 180 | unresolved matches: 0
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
| Mats Hummels       | 11   | 10  | 0     | 0       | 0.00    | 1.9               | 2.0           | 61.8       | 86.4       | 67.0       | 0.78      | 0.0         | 2            | 14  |
| Pepe               | 50   | 47  | 4     | 1       | 0.11    | 1.7               | 1.2           | 70.7       | 86.0       | 57.7       | 1.17      | 3.0         | 12           | 63  |
| Philipp Lahm       | 5    | 5   | 1     | 0       | 0.20    | 1.2               | 2.0           | 62.5       | 87.4       | 78.0       | 0.60      | 0.0         | 2            | 4   |
| Thiago Silva       | 39   | 37  | 2     | 1       | 0.08    | 1.7               | 1.0           | 56.5       | 94.0       | 84.5       | 0.77      | 0.0         | 21           | 22  |

| date       | competition | opponent           | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | ------------------ | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2015-06-06 | Europe      | H Barcelona        | 1-3   | L   | 90   | 0   | 0-1       | 83.8   | 4     | 0   |     |
| 2015-08-23 | Serie A     | H Udinese          | 0-1   | L   | 90   | 4   | 2-1       | 82.7   | 2     | 0   |     |
| 2015-08-30 | Serie A     | A Roma             | 1-2   | L   | 90   | 1   | 0-0       | 86.4   | 1     | 0   |     |
| 2015-09-12 | Serie A     | H Chievo           | 1-1   | D   | 65   | 1   | 0-0       | 86.3   | 0     | 0   |     |
| 2015-09-23 | Serie A     | H Frosinone        | 1-1   | D   | 45   | 4   | 0-0       | 89.5   | 3     | 0   |     |
| 2015-09-26 | Serie A     | A Napoli           | 1-2   | L   | 90   | 2   | 1-0       | 85.9   | 0     | 1   |     |
| 2015-10-04 | Serie A     | H Bologna          | 3-1   | W   | 90   | 0   | 1-0       | 94.4   | 0     | 0   |     |
| 2015-10-18 | Serie A     | A Inter Milan      | 0-0   | D   | 90   | 0   | 1-0       | 88.9   | 1     | 0   | CS  |
| 2015-10-25 | Serie A     | H Atalanta         | 2-0   | W   | 90   | 3   | 0-2       | 95.5   | 1     | 0   | CS  |
| 2015-10-28 | Serie A     | A Sassuolo         | 0-1   | L   | 40   | 0   | 1-0       | 84.9   | 0     | 0   |     |
| 2015-10-31 | Serie A     | H Torino           | 2-1   | W   | 90   | 2   | 1-2       | 90.9   | 3     | 0   |     |
| 2015-11-08 | Serie A     | A Empoli           | 3-1   | W   | 68   | 1   | 1-0       | 86.2   | 0     | 0   |     |
| 2015-11-21 | Serie A     | H Milan            | 1-0   | W   | 45   | 2   | 1-0       | 80.0   | 0     | 0   | CS  |
| 2015-11-29 | Serie A     | A Palermo          | 3-0   | W   | 90   | 0   | 0-0       | 90.3   | 0     | 0   | CS  |
| 2015-12-04 | Serie A     | A Lazio            | 2-0   | W   | 90   | 0   | 1-0       | 82.1   | 1     | 0   | CS  |
| 2015-12-13 | Serie A     | H Fiorentina       | 3-1   | W   | 90   | 4   | 2-0       | 74.3   | 0     | 0   |     |
| 2015-12-20 | Serie A     | A Carpi            | 3-2   | W   | 90   | 0   | 0-0       | 92.2   | 0     | 0   |     |
| 2016-01-06 | Serie A     | H Hellas Verona    | 3-0   | W   | 90   | 2   | 0-0       | 84.2   | 1     | 0   | CS  |
| 2016-01-10 | Serie A     | A Sampdoria        | 2-1   | W   | 90   | 0   | 0-1       | 85.9   | 3     | 0   |     |
| 2016-01-17 | Serie A     | A Udinese          | 4-0   | W   | 90   | 3   | 0-0       | 92.5   | 3     | 0   | CS  |
| 2016-01-24 | Serie A     | H Roma             | 1-0   | W   | 90   | 0   | 2-0       | 88.1   | 0     | 0   | CS  |
| 2016-01-31 | Serie A     | A Chievo           | 4-0   | W   | 90   | 1   | 0-0       | 92.5   | 0     | 0   | CS  |
| 2016-02-03 | Serie A     | H Genoa            | 1-0   | W   | 90   | 3   | 0-0       | 84.9   | 2     | 0   | CS  |
| 2016-02-07 | Serie A     | A Frosinone        | 2-0   | W   | 61   | 0   | 0-1       | 82.0   | 0     | 0   | CS  |
| 2016-02-13 | Serie A     | H Napoli           | 1-0   | W   | 51   | 4   | 1-1       | 78.3   | 0     | 0   | CS  |
| 2016-02-19 | Serie A     | A Bologna          | 0-0   | D   | 90   | 0   | 0-1       | 84.7   | 2     | 0   | CS  |
| 2016-02-28 | Serie A     | H Inter Milan      | 2-0   | W   | 89   | 1   | 1-0       | 86.2   | 1     | 0   | CS  |
| 2016-03-06 | Serie A     | A Atalanta         | 2-0   | W   | 57   | 0   | 0-1       | 72.7   | 0     | 0   | CS  |
| 2016-03-11 | Serie A     | H Sassuolo         | 1-0   | W   | 89   | 1   | 0-1       | 74.5   | 1     | 0   | CS  |
| 2016-03-20 | Serie A     | A Torino           | 4-1   | W   | 90   | 2   | 0-0       | 75.0   | 4     | 1   |     |
| 2016-04-09 | Serie A     | A Milan            | 2-1   | W   | 90   | 1   | 0-0       | 91.3   | 1     | 0   |     |
| 2016-04-17 | Serie A     | H Palermo          | 4-0   | W   | 90   | 1   | 0-1       | 86.7   | 1     | 0   | CS  |
| 2016-04-20 | Serie A     | H Lazio            | 3-0   | W   | 90   | 0   | 0-2       | 88.4   | 0     | 0   | CS  |
| 2016-04-24 | Serie A     | A Fiorentina       | 2-1   | W   | 90   | 1   | 3-0       | 80.9   | 3     | 0   |     |
| 2016-05-01 | Serie A     | H Carpi            | 2-0   | W   | 90   | 2   | 1-1       | 89.1   | 0     | 1   | CS  |
| 2016-05-08 | Serie A     | A Hellas Verona    | 1-2   | L   | 90   | 0   | 2-0       | 83.1   | 0     | 0   |     |
| 2016-05-14 | Serie A     | H Sampdoria        | 5-0   | W   | 90   | 0   | 1-2       | 87.6   | 1     | 0   | CS  |
| 2017-06-03 | Europe      | H Real Madrid      | 1-4   | L   | 90   | 0   | 2-1       | 80.4   | 1     | 0   |     |
| 2021-06-11 | Other       | A Turkey           | 3-0   | W   | 90   | 1   | 0-0       | 93.2   | 0     | 0   | CS  |
| 2021-06-16 | Other       | H Switzerland      | 3-0   | W   | 78   | 1   | 0-0       | 89.3   | 0     | 0   | CS  |
| 2021-06-20 | Other       | H Wales            | 1-0   | W   | 45   | 0   | 0-1       | 90.0   | 0     | 0   | CS  |
| 2021-06-26 | Other       | H Austria          | 2-1   | W   | 90   | 3   | 0-0       | 89.5   | 0     | 0   |     |
| 2021-07-02 | Other       | A Belgium          | 2-1   | W   | 90   | 0   | 0-1       | 88.7   | 0     | 0   |     |
| 2021-07-06 | Other       | H Spain            | 1-1   | D   | 90   | 5   | 0-0       | 71.2   | 1     | 0   |     |
| 2021-07-11 | Other       | H England          | 1-1   | D   | 90   | 3   | 1-0       | 90.0   | 1     | 0   |     |
| 2023-11-12 | Other       | A Bayer Leverkusen | 0-4   | L   | 23   | 0   | 1-1       | 66.7   | 0     | 0   |     |

| season | competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2014   | Europe      | 1    | 1   | 0.0     | 0.0           | 0.0        | 83.8       | 37.0       | 4.00      | 0   | 3   |
| 2015   | Serie A     | 36   | 33  | 1.4     | 0.7           | 57.5       | 86.6       | 71.3       | 1.07      | 20  | 20  |
| 2016   | Europe      | 1    | 1   | 0.0     | 2.0           | 66.7       | 80.4       | 46.0       | 1.00      | 0   | 4   |
| 2020   | Other       | 7    | 6   | 2.0     | 0.2           | 33.3       | 88.0       | 74.8       | 0.31      | 3   | 4   |
| 2023   | Other       | 1    | 0   | 0.0     | 3.9           | 50.0       | 66.7       | 35.2       | 0.00      | 0   | 4   |

| competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Europe      | 2    | 2   | 0.0     | 1.0           | 50.0       | 81.9       | 0   | 7   |
| Other       | 8    | 7   | 2.0     | 0.3           | 40.0       | 87.6       | 3   | 8   |
| Serie A     | 36   | 33  | 1.4     | 0.7           | 57.5       | 86.6       | 20  | 20  |

| club     | apps | 90s | INT /90 | duels won /90 | pass acc % | CS  |
| -------- | ---- | --- | ------- | ------------- | ---------- | --- |
| Juventus | 38   | 35  | 1.3     | 0.7           | 86.4       | 20  |
| Italy    | 7    | 6   | 2.0     | 0.2           | 88.0       | 3   |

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
Philipp Lahm -> player_id 16423
Ashley Cole -> player_id 16459
Gary Neville -> player_id 16639
Andrea Barzagli -> player_id 14667
Fabio Cannavaro -> player_id 13610
Giorgio Chiellini -> player_id 14665
Leonardo Bonucci -> player_id 14661
Kléper Laveran Lima Ferreira -> player_id 12364
player-match rows for the three players: 1678
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 1498 | bench-listed rows skipped: 180 | unresolved matches: 0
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
| Mats Hummels       | 11   | 10  | 0     | 0       | 0.00    | 1.9               | 2.0           | 61.8       | 86.4       | 67.0       | 0.78      | 0.0         | 2            | 14  |
| Pepe               | 50   | 47  | 4     | 1       | 0.11    | 1.7               | 1.2           | 70.7       | 86.0       | 57.7       | 1.17      | 3.0         | 12           | 63  |
| Philipp Lahm       | 5    | 5   | 1     | 0       | 0.20    | 1.2               | 2.0           | 62.5       | 87.4       | 78.0       | 0.60      | 0.0         | 2            | 4   |
| Thiago Silva       | 39   | 37  | 2     | 1       | 0.08    | 1.7               | 1.0           | 56.5       | 94.0       | 84.5       | 0.77      | 0.0         | 21           | 22  |

| date       | competition | opponent           | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | ------------------ | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2015-06-06 | Europe      | H Barcelona        | 1-3   | L   | 90   | 0   | 0-1       | 83.8   | 4     | 0   |     |
| 2015-08-23 | Serie A     | H Udinese          | 0-1   | L   | 90   | 4   | 2-1       | 82.7   | 2     | 0   |     |
| 2015-08-30 | Serie A     | A Roma             | 1-2   | L   | 90   | 1   | 0-0       | 86.4   | 1     | 0   |     |
| 2015-09-12 | Serie A     | H Chievo           | 1-1   | D   | 65   | 1   | 0-0       | 86.3   | 0     | 0   |     |
| 2015-09-23 | Serie A     | H Frosinone        | 1-1   | D   | 45   | 4   | 0-0       | 89.5   | 3     | 0   |     |
| 2015-09-26 | Serie A     | A Napoli           | 1-2   | L   | 90   | 2   | 1-0       | 85.9   | 0     | 1   |     |
| 2015-10-04 | Serie A     | H Bologna          | 3-1   | W   | 90   | 0   | 1-0       | 94.4   | 0     | 0   |     |
| 2015-10-18 | Serie A     | A Inter Milan      | 0-0   | D   | 90   | 0   | 1-0       | 88.9   | 1     | 0   | CS  |
| 2015-10-25 | Serie A     | H Atalanta         | 2-0   | W   | 90   | 3   | 0-2       | 95.5   | 1     | 0   | CS  |
| 2015-10-28 | Serie A     | A Sassuolo         | 0-1   | L   | 40   | 0   | 1-0       | 84.9   | 0     | 0   |     |
| 2015-10-31 | Serie A     | H Torino           | 2-1   | W   | 90   | 2   | 1-2       | 90.9   | 3     | 0   |     |
| 2015-11-08 | Serie A     | A Empoli           | 3-1   | W   | 68   | 1   | 1-0       | 86.2   | 0     | 0   |     |
| 2015-11-21 | Serie A     | H Milan            | 1-0   | W   | 45   | 2   | 1-0       | 80.0   | 0     | 0   | CS  |
| 2015-11-29 | Serie A     | A Palermo          | 3-0   | W   | 90   | 0   | 0-0       | 90.3   | 0     | 0   | CS  |
| 2015-12-04 | Serie A     | A Lazio            | 2-0   | W   | 90   | 0   | 1-0       | 82.1   | 1     | 0   | CS  |
| 2015-12-13 | Serie A     | H Fiorentina       | 3-1   | W   | 90   | 4   | 2-0       | 74.3   | 0     | 0   |     |
| 2015-12-20 | Serie A     | A Carpi            | 3-2   | W   | 90   | 0   | 0-0       | 92.2   | 0     | 0   |     |
| 2016-01-06 | Serie A     | H Hellas Verona    | 3-0   | W   | 90   | 2   | 0-0       | 84.2   | 1     | 0   | CS  |
| 2016-01-10 | Serie A     | A Sampdoria        | 2-1   | W   | 90   | 0   | 0-1       | 85.9   | 3     | 0   |     |
| 2016-01-17 | Serie A     | A Udinese          | 4-0   | W   | 90   | 3   | 0-0       | 92.5   | 3     | 0   | CS  |
| 2016-01-24 | Serie A     | H Roma             | 1-0   | W   | 90   | 0   | 2-0       | 88.1   | 0     | 0   | CS  |
| 2016-01-31 | Serie A     | A Chievo           | 4-0   | W   | 90   | 1   | 0-0       | 92.5   | 0     | 0   | CS  |
| 2016-02-03 | Serie A     | H Genoa            | 1-0   | W   | 90   | 3   | 0-0       | 84.9   | 2     | 0   | CS  |
| 2016-02-07 | Serie A     | A Frosinone        | 2-0   | W   | 61   | 0   | 0-1       | 82.0   | 0     | 0   | CS  |
| 2016-02-13 | Serie A     | H Napoli           | 1-0   | W   | 51   | 4   | 1-1       | 78.3   | 0     | 0   | CS  |
| 2016-02-19 | Serie A     | A Bologna          | 0-0   | D   | 90   | 0   | 0-1       | 84.7   | 2     | 0   | CS  |
| 2016-02-28 | Serie A     | H Inter Milan      | 2-0   | W   | 89   | 1   | 1-0       | 86.2   | 1     | 0   | CS  |
| 2016-03-06 | Serie A     | A Atalanta         | 2-0   | W   | 57   | 0   | 0-1       | 72.7   | 0     | 0   | CS  |
| 2016-03-11 | Serie A     | H Sassuolo         | 1-0   | W   | 89   | 1   | 0-1       | 74.5   | 1     | 0   | CS  |
| 2016-03-20 | Serie A     | A Torino           | 4-1   | W   | 90   | 2   | 0-0       | 75.0   | 4     | 1   |     |
| 2016-04-09 | Serie A     | A Milan            | 2-1   | W   | 90   | 1   | 0-0       | 91.3   | 1     | 0   |     |
| 2016-04-17 | Serie A     | H Palermo          | 4-0   | W   | 90   | 1   | 0-1       | 86.7   | 1     | 0   | CS  |
| 2016-04-20 | Serie A     | H Lazio            | 3-0   | W   | 90   | 0   | 0-2       | 88.4   | 0     | 0   | CS  |
| 2016-04-24 | Serie A     | A Fiorentina       | 2-1   | W   | 90   | 1   | 3-0       | 80.9   | 3     | 0   |     |
| 2016-05-01 | Serie A     | H Carpi            | 2-0   | W   | 90   | 2   | 1-1       | 89.1   | 0     | 1   | CS  |
| 2016-05-08 | Serie A     | A Hellas Verona    | 1-2   | L   | 90   | 0   | 2-0       | 83.1   | 0     | 0   |     |
| 2016-05-14 | Serie A     | H Sampdoria        | 5-0   | W   | 90   | 0   | 1-2       | 87.6   | 1     | 0   | CS  |
| 2017-06-03 | Europe      | H Real Madrid      | 1-4   | L   | 90   | 0   | 2-1       | 80.4   | 1     | 0   |     |
| 2021-06-11 | Other       | A Turkey           | 3-0   | W   | 90   | 1   | 0-0       | 93.2   | 0     | 0   | CS  |
| 2021-06-16 | Other       | H Switzerland      | 3-0   | W   | 78   | 1   | 0-0       | 89.3   | 0     | 0   | CS  |
| 2021-06-20 | Other       | H Wales            | 1-0   | W   | 45   | 0   | 0-1       | 90.0   | 0     | 0   | CS  |
| 2021-06-26 | Other       | H Austria          | 2-1   | W   | 90   | 3   | 0-0       | 89.5   | 0     | 0   |     |
| 2021-07-02 | Other       | A Belgium          | 2-1   | W   | 90   | 0   | 0-1       | 88.7   | 0     | 0   |     |
| 2021-07-06 | Other       | H Spain            | 1-1   | D   | 90   | 5   | 0-0       | 71.2   | 1     | 0   |     |
| 2021-07-11 | Other       | H England          | 1-1   | D   | 90   | 3   | 1-0       | 90.0   | 1     | 0   |     |
| 2023-11-12 | Other       | A Bayer Leverkusen | 0-4   | L   | 23   | 0   | 1-1       | 66.7   | 0     | 0   |     |

| season | competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2014   | Europe      | 1    | 1   | 0.0     | 0.0           | 0.0        | 83.8       | 37.0       | 4.00      | 0   | 3   |
| 2015   | Serie A     | 36   | 33  | 1.4     | 0.7           | 57.5       | 86.6       | 71.3       | 1.07      | 20  | 20  |
| 2016   | Europe      | 1    | 1   | 0.0     | 2.0           | 66.7       | 80.4       | 46.0       | 1.00      | 0   | 4   |
| 2020   | Other       | 7    | 6   | 2.0     | 0.2           | 33.3       | 88.0       | 74.8       | 0.31      | 3   | 4   |
| 2023   | Other       | 1    | 0   | 0.0     | 3.9           | 50.0       | 66.7       | 35.2       | 0.00      | 0   | 4   |

| competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Europe      | 2    | 2   | 0.0     | 1.0           | 50.0       | 81.9       | 0   | 7   |
| Other       | 8    | 7   | 2.0     | 0.3           | 40.0       | 87.6       | 3   | 8   |
| Serie A     | 36   | 33  | 1.4     | 0.7           | 57.5       | 86.6       | 20  | 20  |

| club     | apps | 90s | INT /90 | duels won /90 | pass acc % | CS  |
| -------- | ---- | --- | ------- | ------------- | ---------- | --- |
| Juventus | 38   | 35  | 1.3     | 0.7           | 86.4       | 20  |
| Italy    | 7    | 6   | 2.0     | 0.2           | 88.0       | 3   |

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
| Mats Hummels       | 11   | 3.97                | 2.35             | +1.63 |
| Pepe               | 50   | 2.95                | 2.74             | +0.21 |
| Philipp Lahm       | 5    | 3.20                | 2.33             | +0.87 |
| Thiago Silva       | 39   | 2.68                | 2.58             | +0.10 |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTIuOTAzMjI1ODA2NDUxNjE0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KRGVmZW5zaXZlIGFjdGlvbnMgcGVyIDkwOiBwbGF5ZXIgdnMgc2FtZSBsZWFndWUtc2Vhc29uIGRlZmVuZGVyIGF2ZXJhZ2UKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzMiIHkxPSIzMTkiIHgyPSI3MyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI4MCIgeTE9IjMxOSIgeDI9IjgwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijg3IiB5MT0iMzE5IiB4Mj0iODciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iOTQiIHkxPSIzMTkiIHgyPSI5NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMDAiIHkxPSIzMTkiIHgyPSIxMDAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTA3IiB5MT0iMzE5IiB4Mj0iMTA3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjExNCIgeTE9IjMxOSIgeDI9IjExNCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMjEiIHkxPSIzMTkiIHgyPSIxMjEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTI4IiB5MT0iMzE5IiB4Mj0iMTI4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEzNSIgeTE9IjMxOSIgeDI9IjEzNSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNDIiIHkxPSIzMTkiIHgyPSIxNDIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTQ5IiB5MT0iMzE5IiB4Mj0iMTQ5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE1NSIgeTE9IjMxOSIgeDI9IjE1NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNjIiIHkxPSIzMTkiIHgyPSIxNjIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTY5IiB5MT0iMzE5IiB4Mj0iMTY5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE3NiIgeTE9IjMxOSIgeDI9IjE3NiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxODMiIHkxPSIzMTkiIHgyPSIxODMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTkwIiB5MT0iMzE5IiB4Mj0iMTkwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE5NyIgeTE9IjMxOSIgeDI9IjE5NyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMDQiIHkxPSIzMTkiIHgyPSIyMDQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjEwIiB5MT0iMzE5IiB4Mj0iMjEwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIxNyIgeTE9IjMxOSIgeDI9IjIxNyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMjQiIHkxPSIzMTkiIHgyPSIyMjQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjMxIiB5MT0iMzE5IiB4Mj0iMjMxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIzOCIgeTE9IjMxOSIgeDI9IjIzOCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNDUiIHkxPSIzMTkiIHgyPSIyNDUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjUyIiB5MT0iMzE5IiB4Mj0iMjUyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI1OSIgeTE9IjMxOSIgeDI9IjI1OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNjYiIHkxPSIzMTkiIHgyPSIyNjYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjcyIiB5MT0iMzE5IiB4Mj0iMjcyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI3OSIgeTE9IjMxOSIgeDI9IjI3OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyODYiIHkxPSIzMTkiIHgyPSIyODYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjkzIiB5MT0iMzE5IiB4Mj0iMjkzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMwMCIgeTE9IjMxOSIgeDI9IjMwMCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMDciIHkxPSIzMTkiIHgyPSIzMDciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzE0IiB5MT0iMzE5IiB4Mj0iMzE0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMyMSIgeTE9IjMxOSIgeDI9IjMyMSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMjciIHkxPSIzMTkiIHgyPSIzMjciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzM0IiB5MT0iMzE5IiB4Mj0iMzM0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM0MSIgeTE9IjMxOSIgeDI9IjM0MSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNDgiIHkxPSIzMTkiIHgyPSIzNDgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzU1IiB5MT0iMzE5IiB4Mj0iMzU1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM2MiIgeTE9IjMxOSIgeDI9IjM2MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNjkiIHkxPSIzMTkiIHgyPSIzNjkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzc2IiB5MT0iMzE5IiB4Mj0iMzc2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM4MiIgeTE9IjMxOSIgeDI9IjM4MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzODkiIHkxPSIzMTkiIHgyPSIzODkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzk2IiB5MT0iMzE5IiB4Mj0iMzk2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQwMyIgeTE9IjMxOSIgeDI9IjQwMyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MTAiIHkxPSIzMTkiIHgyPSI0MTAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDE3IiB5MT0iMzE5IiB4Mj0iNDE3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQyNCIgeTE9IjMxOSIgeDI9IjQyNCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MzEiIHkxPSIzMTkiIHgyPSI0MzEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDM3IiB5MT0iMzE5IiB4Mj0iNDM3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ0NCIgeTE9IjMxOSIgeDI9IjQ0NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NTEiIHkxPSIzMTkiIHgyPSI0NTEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDU4IiB5MT0iMzE5IiB4Mj0iNDU4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ2NSIgeTE9IjMxOSIgeDI9IjQ2NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NzIiIHkxPSIzMTkiIHgyPSI0NzIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDc5IiB5MT0iMzE5IiB4Mj0iNDc5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ4NiIgeTE9IjMxOSIgeDI9IjQ4NiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0OTIiIHkxPSIzMTkiIHgyPSI0OTIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDk5IiB5MT0iMzE5IiB4Mj0iNDk5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwNiIgeTE9IjMxOSIgeDI9IjUwNiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MTMiIHkxPSIzMTkiIHgyPSI1MTMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTIwIiB5MT0iMzE5IiB4Mj0iNTIwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUyNyIgeTE9IjMxOSIgeDI9IjUyNyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MzQiIHkxPSIzMTkiIHgyPSI1MzQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTQxIiB5MT0iMzE5IiB4Mj0iNTQxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU0OCIgeTE9IjMxOSIgeDI9IjU0OCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NTQiIHkxPSIzMTkiIHgyPSI1NTQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTYxIiB5MT0iMzE5IiB4Mj0iNTYxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU2OCIgeTE9IjMxOSIgeDI9IjU2OCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NzUiIHkxPSIzMTkiIHgyPSI1NzUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTgyIiB5MT0iMzE5IiB4Mj0iNTgyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU4OSIgeTE9IjMxOSIgeDI9IjU4OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1OTYiIHkxPSIzMTkiIHgyPSI1OTYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjAzIiB5MT0iMzE5IiB4Mj0iNjAzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYwOSIgeTE9IjMxOSIgeDI9IjYwOSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MTYiIHkxPSIzMTkiIHgyPSI2MTYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjIzIiB5MT0iMzE5IiB4Mj0iNjIzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYzMCIgeTE9IjMxOSIgeDI9IjYzMCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MzciIHkxPSIzMTkiIHgyPSI2MzciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjQ0IiB5MT0iMzE5IiB4Mj0iNjQ0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1MSIgeTE9IjMxOSIgeDI9IjY1MSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NTgiIHkxPSIzMTkiIHgyPSI2NTgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjY0IiB5MT0iMzE5IiB4Mj0iNjY0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY3MSIgeTE9IjMxOSIgeDI9IjY3MSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NzgiIHkxPSIzMTkiIHgyPSI2NzgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjg1IiB5MT0iMzE5IiB4Mj0iNjg1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxNyIgeDI9IjY4OSIgeTI9IjMxNyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTQiIHgyPSI2ODkiIHkyPSIzMTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzExIiB4Mj0iNjg5IiB5Mj0iMzExIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwOSIgeDI9IjY4OSIgeTI9IjMwOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMDYiIHgyPSI2ODkiIHkyPSIzMDYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzAzIiB4Mj0iNjg5IiB5Mj0iMzAzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwMSIgeDI9IjY4OSIgeTI9IjMwMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTgiIHgyPSI2ODkiIHkyPSIyOTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjk1IiB4Mj0iNjg5IiB5Mj0iMjk1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI5MyIgeDI9IjY4OSIgeTI9IjI5MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTAiIHgyPSI2ODkiIHkyPSIyOTAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjg3IiB4Mj0iNjg5IiB5Mj0iMjg3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI4NSIgeDI9IjY4OSIgeTI9IjI4NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODIiIHgyPSI2ODkiIHkyPSIyODIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjc5IiB4Mj0iNjg5IiB5Mj0iMjc5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3NyIgeDI9IjY4OSIgeTI9IjI3NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzQiIHgyPSI2ODkiIHkyPSIyNzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjcxIiB4Mj0iNjg5IiB5Mj0iMjcxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2OSIgeDI9IjY4OSIgeTI9IjI2OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjYiIHgyPSI2ODkiIHkyPSIyNjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjYzIiB4Mj0iNjg5IiB5Mj0iMjYzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2MSIgeDI9IjY4OSIgeTI9IjI2MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNTgiIHgyPSI2ODkiIHkyPSIyNTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjU1IiB4Mj0iNjg5IiB5Mj0iMjU1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI1MyIgeDI9IjY4OSIgeTI9IjI1MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNTAiIHgyPSI2ODkiIHkyPSIyNTAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQ3IiB4Mj0iNjg5IiB5Mj0iMjQ3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0NCIgeDI9IjY4OSIgeTI9IjI0NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNDIiIHgyPSI2ODkiIHkyPSIyNDIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjM5IiB4Mj0iNjg5IiB5Mj0iMjM5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzNiIgeDI9IjY4OSIgeTI9IjIzNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzQiIHgyPSI2ODkiIHkyPSIyMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjMxIiB4Mj0iNjg5IiB5Mj0iMjMxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIyOCIgeDI9IjY4OSIgeTI9IjIyOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjYiIHgyPSI2ODkiIHkyPSIyMjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjIzIiB4Mj0iNjg5IiB5Mj0iMjIzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIyMCIgeDI9IjY4OSIgeTI9IjIyMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTgiIHgyPSI2ODkiIHkyPSIyMTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjE1IiB4Mj0iNjg5IiB5Mj0iMjE1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxMiIgeDI9IjY4OSIgeTI9IjIxMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTAiIHgyPSI2ODkiIHkyPSIyMTAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjA3IiB4Mj0iNjg5IiB5Mj0iMjA3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwNCIgeDI9IjY4OSIgeTI9IjIwNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDIiIHgyPSI2ODkiIHkyPSIyMDIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTk5IiB4Mj0iNjg5IiB5Mj0iMTk5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE5NiIgeDI9IjY4OSIgeTI9IjE5NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxOTQiIHgyPSI2ODkiIHkyPSIxOTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTkxIiB4Mj0iNjg5IiB5Mj0iMTkxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4OCIgeDI9IjY4OSIgeTI9IjE4OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxODYiIHgyPSI2ODkiIHkyPSIxODYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTgzIiB4Mj0iNjg5IiB5Mj0iMTgzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4MCIgeDI9IjY4OSIgeTI9IjE4MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzgiIHgyPSI2ODkiIHkyPSIxNzgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTc1IiB4Mj0iNjg5IiB5Mj0iMTc1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE3MiIgeDI9IjY4OSIgeTI9IjE3MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjkiIHgyPSI2ODkiIHkyPSIxNjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTY3IiB4Mj0iNjg5IiB5Mj0iMTY3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE2NCIgeDI9IjY4OSIgeTI9IjE2NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjEiIHgyPSI2ODkiIHkyPSIxNjEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTU5IiB4Mj0iNjg5IiB5Mj0iMTU5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1NiIgeDI9IjY4OSIgeTI9IjE1NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTMiIHgyPSI2ODkiIHkyPSIxNTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTUxIiB4Mj0iNjg5IiB5Mj0iMTUxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0OCIgeDI9IjY4OSIgeTI9IjE0OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDUiIHgyPSI2ODkiIHkyPSIxNDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQzIiB4Mj0iNjg5IiB5Mj0iMTQzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0MCIgeDI9IjY4OSIgeTI9IjE0MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzciIHgyPSI2ODkiIHkyPSIxMzciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTM1IiB4Mj0iNjg5IiB5Mj0iMTM1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzMiIgeDI9IjY4OSIgeTI9IjEzMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMjkiIHgyPSI2ODkiIHkyPSIxMjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTI3IiB4Mj0iNjg5IiB5Mj0iMTI3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyNCIgeDI9IjY4OSIgeTI9IjEyNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMjEiIHgyPSI2ODkiIHkyPSIxMjEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTE5IiB4Mj0iNjg5IiB5Mj0iMTE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjExNiIgeDI9IjY4OSIgeTI9IjExNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMTMiIHgyPSI2ODkiIHkyPSIxMTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTExIiB4Mj0iNjg5IiB5Mj0iMTExIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEwOCIgeDI9IjY4OSIgeTI9IjEwOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDUiIHgyPSI2ODkiIHkyPSIxMDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTAzIiB4Mj0iNjg5IiB5Mj0iMTAzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEwMCIgeDI9IjY4OSIgeTI9IjEwMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI5NyIgeDI9IjY4OSIgeTI9Ijk3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijk0IiB4Mj0iNjg5IiB5Mj0iOTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTIiIHgyPSI2ODkiIHkyPSI5MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4OSIgeDI9IjY4OSIgeTI9Ijg5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijg2IiB4Mj0iNjg5IiB5Mj0iODYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODQiIHgyPSI2ODkiIHkyPSI4NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4MSIgeDI9IjY4OSIgeTI9IjgxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijc4IiB4Mj0iNjg5IiB5Mj0iNzgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzYiIHgyPSI2ODkiIHkyPSI3NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI3MyIgeDI9IjY4OSIgeTI9IjczIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjcwIiB4Mj0iNjg5IiB5Mj0iNzAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjgiIHgyPSI2ODkiIHkyPSI2OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2NSIgeDI9IjY4OSIgeTI9IjY1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjYyIiB4Mj0iNjg5IiB5Mj0iNjIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjAiIHgyPSI2ODkiIHkyPSI2MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI1NyIgeDI9IjY4OSIgeTI9IjU3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjU0IiB4Mj0iNjg5IiB5Mj0iNTQiLz4KPHRleHQgeD0iMzAiIHk9IjE4NiIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgdHJhbnNmb3JtPSJyb3RhdGUoMjcwLCAzMCwgMTg2KSI+CklOVCArIGR1ZWxzIHdvbiBwZXIgOTAKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iODciIHkxPSIzMTkiIHgyPSI4NyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMjEiIHkxPSIzMTkiIHgyPSIxMjEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTU1IiB5MT0iMzE5IiB4Mj0iMTU1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE5MCIgeTE9IjMxOSIgeDI9IjE5MCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMjQiIHkxPSIzMTkiIHgyPSIyMjQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjU5IiB5MT0iMzE5IiB4Mj0iMjU5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI5MyIgeTE9IjMxOSIgeDI9IjI5MyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMjciIHkxPSIzMTkiIHgyPSIzMjciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzYyIiB5MT0iMzE5IiB4Mj0iMzYyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM5NiIgeTE9IjMxOSIgeDI9IjM5NiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MzEiIHkxPSIzMTkiIHgyPSI0MzEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDY1IiB5MT0iMzE5IiB4Mj0iNDY1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ5OSIgeTE9IjMxOSIgeDI9IjQ5OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MzQiIHkxPSIzMTkiIHgyPSI1MzQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTY4IiB5MT0iMzE5IiB4Mj0iNTY4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYwMyIgeTE9IjMxOSIgeDI9IjYwMyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MzciIHkxPSIzMTkiIHgyPSI2MzciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjcxIiB5MT0iMzE5IiB4Mj0iNjcxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI5MyIgeDI9IjY4OSIgeTI9IjI5MyIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjYiIHgyPSI2ODkiIHkyPSIyNjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjM5IiB4Mj0iNjg5IiB5Mj0iMjM5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxMiIgeDI9IjY4OSIgeTI9IjIxMiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxODYiIHgyPSI2ODkiIHkyPSIxODYiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTU5IiB4Mj0iNjg5IiB5Mj0iMTU5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzMiIgeDI9IjY4OSIgeTI9IjEzMiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDUiIHgyPSI2ODkiIHkyPSIxMDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzgiIHgyPSI2ODkiIHkyPSI3OCIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjksNTIgNjksMzE5ICIvPgo8dGV4dCB4PSI2MCIgeT0iMzE5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMzE5IDY5LDMxOSAiLz4KPHRleHQgeD0iNjAiIHk9IjI5MyIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC41CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDI5MyA2OSwyOTMgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyNjYiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwyNjYgNjksMjY2ICIvPgo8dGV4dCB4PSI2MCIgeT0iMjM5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoxLjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjM5IDY5LDIzOSAiLz4KPHRleHQgeD0iNjAiIHk9IjIxMiIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMi4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDIxMiA2OSwyMTIgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxODYiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxODYgNjksMTg2ICIvPgo8dGV4dCB4PSI2MCIgeT0iMTU5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgozLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMTU5IDY5LDE1OSAiLz4KPHRleHQgeD0iNjAiIHk9IjEzMiIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMy41CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDEzMiA2OSwxMzIgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxMDUiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjQuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxMDUgNjksMTA1ICIvPgo8dGV4dCB4PSI2MCIgeT0iNzgiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjQuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCw3OCA2OSw3OCAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjcwLDMyMCA2ODksMzIwICIvPgo8dGV4dCB4PSI4NyIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KQW5kcmVhIEJhcnphZ2xpCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9Ijg3LDMyMCA4NywzMjUgIi8+Cjx0ZXh0IHg9IjEyMSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KQXNobGV5IENvbGUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTIxLDMyMCAxMjEsMzI1ICIvPgo8dGV4dCB4PSIxNTUiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkJyYW5pc2xhdiBJdmFub3ZpxIcKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTU1LDMyMCAxNTUsMzI1ICIvPgo8dGV4dCB4PSIxOTAiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkNhcmxlcyBQdXlvbAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIxOTAsMzIwIDE5MCwzMjUgIi8+Cjx0ZXh0IHg9IjIyNCIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KRGFuaWVsIEFsdmVzCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjIyNCwzMjAgMjI0LDMyNSAiLz4KPHRleHQgeD0iMjU5IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpGYWJpbyBDYW5uYXZhcm8KPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMjU5LDMyMCAyNTksMzI1ICIvPgo8dGV4dCB4PSIyOTMiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkdhcnkgTmV2aWxsZQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIyOTMsMzIwIDI5MywzMjUgIi8+Cjx0ZXh0IHg9IjMyNyIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KR2VyYXJkIFBpcXXDqQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIzMjcsMzIwIDMyNywzMjUgIi8+Cjx0ZXh0IHg9IjM2MiIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KR2lvcmdpbyBDaGllbGxpbmkKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMzYyLDMyMCAzNjIsMzI1ICIvPgo8dGV4dCB4PSIzOTYiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkphdmllciBNYXNjaGVyYW5vCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM5NiwzMjAgMzk2LDMyNSAiLz4KPHRleHQgeD0iNDMxIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpKYXZpZXIgWmFuZXR0aQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0MzEsMzIwIDQzMSwzMjUgIi8+Cjx0ZXh0IHg9IjQ2NSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KSm9yZGkgQWxiYQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0NjUsMzIwIDQ2NSwzMjUgIi8+Cjx0ZXh0IHg9IjQ5OSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KS29sbyBUb3Vyw6kKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDk5LDMyMCA0OTksMzI1ICIvPgo8dGV4dCB4PSI1MzQiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+Ckxlb25hcmRvIEJvbnVjY2kKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTM0LDMyMCA1MzQsMzI1ICIvPgo8dGV4dCB4PSI1NjgiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+Ck1hdHMgSHVtbWVscwo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1NjgsMzIwIDU2OCwzMjUgIi8+Cjx0ZXh0IHg9IjYwMyIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KUGVwZQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2MDMsMzIwIDYwMywzMjUgIi8+Cjx0ZXh0IHg9IjYzNyIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KUGhpbGlwcCBMYWhtCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjYzNywzMjAgNjM3LDMyNSAiLz4KPHRleHQgeD0iNjcxIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpUaGlhZ28gU2lsdmEKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjcxLDMyMCA2NzEsMzI1ICIvPgo8cmVjdCB4PSI3NiIgeT0iMjI1IiB3aWR0aD0iMTAiIGhlaWdodD0iOTQiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI4NyIgeT0iMTk4IiB3aWR0aD0iMTAiIGhlaWdodD0iMTIxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMTExIiB5PSIxOTkiIHdpZHRoPSI5IiBoZWlnaHQ9IjEyMCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjEyMiIgeT0iMjAxIiB3aWR0aD0iOSIgaGVpZ2h0PSIxMTgiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIxNDUiIHk9IjE2NyIgd2lkdGg9IjEwIiBoZWlnaHQ9IjE1MiIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjE1NiIgeT0iMTg1IiB3aWR0aD0iMTAiIGhlaWdodD0iMTM0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMTgwIiB5PSIxODAiIHdpZHRoPSI5IiBoZWlnaHQ9IjEzOSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjE5MSIgeT0iMTcwIiB3aWR0aD0iOSIgaGVpZ2h0PSIxNDkiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIyMTQiIHk9IjEzOSIgd2lkdGg9IjEwIiBoZWlnaHQ9IjE4MCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjIyNSIgeT0iMTcxIiB3aWR0aD0iMTAiIGhlaWdodD0iMTQ4IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMjQ4IiB5PSI4NyIgd2lkdGg9IjEwIiBoZWlnaHQ9IjIzMiIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjI1OSIgeT0iMTcxIiB3aWR0aD0iMTAiIGhlaWdodD0iMTQ4IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMjgzIiB5PSIzMDAiIHdpZHRoPSI5IiBoZWlnaHQ9IjE5IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMjk0IiB5PSIyMDIiIHdpZHRoPSI5IiBoZWlnaHQ9IjExNyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjMxNyIgeT0iMjEwIiB3aWR0aD0iMTAiIGhlaWdodD0iMTA5IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMzI4IiB5PSIxNzQiIHdpZHRoPSIxMCIgaGVpZ2h0PSIxNDUiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIzNTEiIHk9IjE5MiIgd2lkdGg9IjEwIiBoZWlnaHQ9IjEyNyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjM2MiIgeT0iMTk0IiB3aWR0aD0iMTAiIGhlaWdodD0iMTI1IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMzg2IiB5PSIxMzkiIHdpZHRoPSIxMCIgaGVpZ2h0PSIxODAiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIzOTciIHk9IjE2OCIgd2lkdGg9IjEwIiBoZWlnaHQ9IjE1MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjQyMCIgeT0iMzE5IiB3aWR0aD0iMTAiIGhlaWdodD0iMCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjQzMSIgeT0iMjE5IiB3aWR0aD0iMTAiIGhlaWdodD0iMTAwIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNDU1IiB5PSIxODciIHdpZHRoPSI5IiBoZWlnaHQ9IjEzMiIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjQ2NiIgeT0iMTc0IiB3aWR0aD0iOSIgaGVpZ2h0PSIxNDUiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI0ODkiIHk9IjE5MiIgd2lkdGg9IjEwIiBoZWlnaHQ9IjEyNyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjUwMCIgeT0iMTk4IiB3aWR0aD0iMTAiIGhlaWdodD0iMTIxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNTIzIiB5PSIyMDgiIHdpZHRoPSIxMCIgaGVpZ2h0PSIxMTEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI1MzQiIHk9IjE5NSIgd2lkdGg9IjEwIiBoZWlnaHQ9IjEyNCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjU1OCIgeT0iMTA3IiB3aWR0aD0iOSIgaGVpZ2h0PSIyMTIiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI1NjkiIHk9IjE5NCIgd2lkdGg9IjkiIGhlaWdodD0iMTI1IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNTkyIiB5PSIxNjIiIHdpZHRoPSIxMCIgaGVpZ2h0PSIxNTciIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI2MDMiIHk9IjE3MyIgd2lkdGg9IjEwIiBoZWlnaHQ9IjE0NiIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjYyNyIgeT0iMTQ4IiB3aWR0aD0iOSIgaGVpZ2h0PSIxNzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI2MzgiIHk9IjE5NCIgd2lkdGg9IjkiIGhlaWdodD0iMTI1IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNjYxIiB5PSIxNzYiIHdpZHRoPSIxMCIgaGVpZ2h0PSIxNDMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI2NzIiIHk9IjE4MiIgd2lkdGg9IjEwIiBoZWlnaHQ9IjEzNyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+Cjwvc3ZnPg==)

### Leonardo Bonucci: defensive output by season

```rust

// ---- Leonardo Bonucci: defensive actions per 90 by season ----
use plotters::prelude::*;

let pname = "Leonardo Bonucci";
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
        .caption("Leonardo Bonucci: interceptions + duels won per 90 by season", ("sans-serif", 18))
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
Philipp Lahm -> player_id 16423
Ashley Cole -> player_id 16459
Gary Neville -> player_id 16639
Andrea Barzagli -> player_id 14667
Fabio Cannavaro -> player_id 13610
Giorgio Chiellini -> player_id 14665
Leonardo Bonucci -> player_id 14661
Kléper Laveran Lima Ferreira -> player_id 12364
player-match rows for the three players: 1678
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 1498 | bench-listed rows skipped: 180 | unresolved matches: 0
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
| Mats Hummels       | 11   | 10  | 0     | 0       | 0.00    | 1.9               | 2.0           | 61.8       | 86.4       | 67.0       | 0.78      | 0.0         | 2            | 14  |
| Pepe               | 50   | 47  | 4     | 1       | 0.11    | 1.7               | 1.2           | 70.7       | 86.0       | 57.7       | 1.17      | 3.0         | 12           | 63  |
| Philipp Lahm       | 5    | 5   | 1     | 0       | 0.20    | 1.2               | 2.0           | 62.5       | 87.4       | 78.0       | 0.60      | 0.0         | 2            | 4   |
| Thiago Silva       | 39   | 37  | 2     | 1       | 0.08    | 1.7               | 1.0           | 56.5       | 94.0       | 84.5       | 0.77      | 0.0         | 21           | 22  |

| date       | competition | opponent           | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | ----------- | ------------------ | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2015-06-06 | Europe      | H Barcelona        | 1-3   | L   | 90   | 0   | 0-1       | 83.8   | 4     | 0   |     |
| 2015-08-23 | Serie A     | H Udinese          | 0-1   | L   | 90   | 4   | 2-1       | 82.7   | 2     | 0   |     |
| 2015-08-30 | Serie A     | A Roma             | 1-2   | L   | 90   | 1   | 0-0       | 86.4   | 1     | 0   |     |
| 2015-09-12 | Serie A     | H Chievo           | 1-1   | D   | 65   | 1   | 0-0       | 86.3   | 0     | 0   |     |
| 2015-09-23 | Serie A     | H Frosinone        | 1-1   | D   | 45   | 4   | 0-0       | 89.5   | 3     | 0   |     |
| 2015-09-26 | Serie A     | A Napoli           | 1-2   | L   | 90   | 2   | 1-0       | 85.9   | 0     | 1   |     |
| 2015-10-04 | Serie A     | H Bologna          | 3-1   | W   | 90   | 0   | 1-0       | 94.4   | 0     | 0   |     |
| 2015-10-18 | Serie A     | A Inter Milan      | 0-0   | D   | 90   | 0   | 1-0       | 88.9   | 1     | 0   | CS  |
| 2015-10-25 | Serie A     | H Atalanta         | 2-0   | W   | 90   | 3   | 0-2       | 95.5   | 1     | 0   | CS  |
| 2015-10-28 | Serie A     | A Sassuolo         | 0-1   | L   | 40   | 0   | 1-0       | 84.9   | 0     | 0   |     |
| 2015-10-31 | Serie A     | H Torino           | 2-1   | W   | 90   | 2   | 1-2       | 90.9   | 3     | 0   |     |
| 2015-11-08 | Serie A     | A Empoli           | 3-1   | W   | 68   | 1   | 1-0       | 86.2   | 0     | 0   |     |
| 2015-11-21 | Serie A     | H Milan            | 1-0   | W   | 45   | 2   | 1-0       | 80.0   | 0     | 0   | CS  |
| 2015-11-29 | Serie A     | A Palermo          | 3-0   | W   | 90   | 0   | 0-0       | 90.3   | 0     | 0   | CS  |
| 2015-12-04 | Serie A     | A Lazio            | 2-0   | W   | 90   | 0   | 1-0       | 82.1   | 1     | 0   | CS  |
| 2015-12-13 | Serie A     | H Fiorentina       | 3-1   | W   | 90   | 4   | 2-0       | 74.3   | 0     | 0   |     |
| 2015-12-20 | Serie A     | A Carpi            | 3-2   | W   | 90   | 0   | 0-0       | 92.2   | 0     | 0   |     |
| 2016-01-06 | Serie A     | H Hellas Verona    | 3-0   | W   | 90   | 2   | 0-0       | 84.2   | 1     | 0   | CS  |
| 2016-01-10 | Serie A     | A Sampdoria        | 2-1   | W   | 90   | 0   | 0-1       | 85.9   | 3     | 0   |     |
| 2016-01-17 | Serie A     | A Udinese          | 4-0   | W   | 90   | 3   | 0-0       | 92.5   | 3     | 0   | CS  |
| 2016-01-24 | Serie A     | H Roma             | 1-0   | W   | 90   | 0   | 2-0       | 88.1   | 0     | 0   | CS  |
| 2016-01-31 | Serie A     | A Chievo           | 4-0   | W   | 90   | 1   | 0-0       | 92.5   | 0     | 0   | CS  |
| 2016-02-03 | Serie A     | H Genoa            | 1-0   | W   | 90   | 3   | 0-0       | 84.9   | 2     | 0   | CS  |
| 2016-02-07 | Serie A     | A Frosinone        | 2-0   | W   | 61   | 0   | 0-1       | 82.0   | 0     | 0   | CS  |
| 2016-02-13 | Serie A     | H Napoli           | 1-0   | W   | 51   | 4   | 1-1       | 78.3   | 0     | 0   | CS  |
| 2016-02-19 | Serie A     | A Bologna          | 0-0   | D   | 90   | 0   | 0-1       | 84.7   | 2     | 0   | CS  |
| 2016-02-28 | Serie A     | H Inter Milan      | 2-0   | W   | 89   | 1   | 1-0       | 86.2   | 1     | 0   | CS  |
| 2016-03-06 | Serie A     | A Atalanta         | 2-0   | W   | 57   | 0   | 0-1       | 72.7   | 0     | 0   | CS  |
| 2016-03-11 | Serie A     | H Sassuolo         | 1-0   | W   | 89   | 1   | 0-1       | 74.5   | 1     | 0   | CS  |
| 2016-03-20 | Serie A     | A Torino           | 4-1   | W   | 90   | 2   | 0-0       | 75.0   | 4     | 1   |     |
| 2016-04-09 | Serie A     | A Milan            | 2-1   | W   | 90   | 1   | 0-0       | 91.3   | 1     | 0   |     |
| 2016-04-17 | Serie A     | H Palermo          | 4-0   | W   | 90   | 1   | 0-1       | 86.7   | 1     | 0   | CS  |
| 2016-04-20 | Serie A     | H Lazio            | 3-0   | W   | 90   | 0   | 0-2       | 88.4   | 0     | 0   | CS  |
| 2016-04-24 | Serie A     | A Fiorentina       | 2-1   | W   | 90   | 1   | 3-0       | 80.9   | 3     | 0   |     |
| 2016-05-01 | Serie A     | H Carpi            | 2-0   | W   | 90   | 2   | 1-1       | 89.1   | 0     | 1   | CS  |
| 2016-05-08 | Serie A     | A Hellas Verona    | 1-2   | L   | 90   | 0   | 2-0       | 83.1   | 0     | 0   |     |
| 2016-05-14 | Serie A     | H Sampdoria        | 5-0   | W   | 90   | 0   | 1-2       | 87.6   | 1     | 0   | CS  |
| 2017-06-03 | Europe      | H Real Madrid      | 1-4   | L   | 90   | 0   | 2-1       | 80.4   | 1     | 0   |     |
| 2021-06-11 | Other       | A Turkey           | 3-0   | W   | 90   | 1   | 0-0       | 93.2   | 0     | 0   | CS  |
| 2021-06-16 | Other       | H Switzerland      | 3-0   | W   | 78   | 1   | 0-0       | 89.3   | 0     | 0   | CS  |
| 2021-06-20 | Other       | H Wales            | 1-0   | W   | 45   | 0   | 0-1       | 90.0   | 0     | 0   | CS  |
| 2021-06-26 | Other       | H Austria          | 2-1   | W   | 90   | 3   | 0-0       | 89.5   | 0     | 0   |     |
| 2021-07-02 | Other       | A Belgium          | 2-1   | W   | 90   | 0   | 0-1       | 88.7   | 0     | 0   |     |
| 2021-07-06 | Other       | H Spain            | 1-1   | D   | 90   | 5   | 0-0       | 71.2   | 1     | 0   |     |
| 2021-07-11 | Other       | H England          | 1-1   | D   | 90   | 3   | 1-0       | 90.0   | 1     | 0   |     |
| 2023-11-12 | Other       | A Bayer Leverkusen | 0-4   | L   | 23   | 0   | 1-1       | 66.7   | 0     | 0   |     |

| season | competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2014   | Europe      | 1    | 1   | 0.0     | 0.0           | 0.0        | 83.8       | 37.0       | 4.00      | 0   | 3   |
| 2015   | Serie A     | 36   | 33  | 1.4     | 0.7           | 57.5       | 86.6       | 71.3       | 1.07      | 20  | 20  |
| 2016   | Europe      | 1    | 1   | 0.0     | 2.0           | 66.7       | 80.4       | 46.0       | 1.00      | 0   | 4   |
| 2020   | Other       | 7    | 6   | 2.0     | 0.2           | 33.3       | 88.0       | 74.8       | 0.31      | 3   | 4   |
| 2023   | Other       | 1    | 0   | 0.0     | 3.9           | 50.0       | 66.7       | 35.2       | 0.00      | 0   | 4   |

| competition | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| ----------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Europe      | 2    | 2   | 0.0     | 1.0           | 50.0       | 81.9       | 0   | 7   |
| Other       | 8    | 7   | 2.0     | 0.3           | 40.0       | 87.6       | 3   | 8   |
| Serie A     | 36   | 33  | 1.4     | 0.7           | 57.5       | 86.6       | 20  | 20  |

| club     | apps | 90s | INT /90 | duels won /90 | pass acc % | CS  |
| -------- | ---- | --- | ------- | ------------- | ---------- | --- |
| Juventus | 38   | 35  | 1.3     | 0.7           | 86.4       | 20  |
| Italy    | 7    | 6   | 2.0     | 0.2           | 88.0       | 3   |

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
| Mats Hummels       | 11   | 3.97                | 2.35             | +1.63 |
| Pepe               | 50   | 2.95                | 2.74             | +0.21 |
| Philipp Lahm       | 5    | 3.20                | 2.33             | +0.87 |
| Thiago Silva       | 39   | 2.68                | 2.58             | +0.10 |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTIuOTAzMjI1ODA2NDUxNjE0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KRGVmZW5zaXZlIGFjdGlvbnMgcGVyIDkwOiBwbGF5ZXIgdnMgc2FtZSBsZWFndWUtc2Vhc29uIGRlZmVuZGVyIGF2ZXJhZ2UKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzMiIHkxPSIzMTkiIHgyPSI3MyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI4MCIgeTE9IjMxOSIgeDI9IjgwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijg3IiB5MT0iMzE5IiB4Mj0iODciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iOTQiIHkxPSIzMTkiIHgyPSI5NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMDAiIHkxPSIzMTkiIHgyPSIxMDAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTA3IiB5MT0iMzE5IiB4Mj0iMTA3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjExNCIgeTE9IjMxOSIgeDI9IjExNCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMjEiIHkxPSIzMTkiIHgyPSIxMjEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTI4IiB5MT0iMzE5IiB4Mj0iMTI4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEzNSIgeTE9IjMxOSIgeDI9IjEzNSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNDIiIHkxPSIzMTkiIHgyPSIxNDIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTQ5IiB5MT0iMzE5IiB4Mj0iMTQ5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE1NSIgeTE9IjMxOSIgeDI9IjE1NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNjIiIHkxPSIzMTkiIHgyPSIxNjIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTY5IiB5MT0iMzE5IiB4Mj0iMTY5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE3NiIgeTE9IjMxOSIgeDI9IjE3NiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxODMiIHkxPSIzMTkiIHgyPSIxODMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTkwIiB5MT0iMzE5IiB4Mj0iMTkwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE5NyIgeTE9IjMxOSIgeDI9IjE5NyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMDQiIHkxPSIzMTkiIHgyPSIyMDQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjEwIiB5MT0iMzE5IiB4Mj0iMjEwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIxNyIgeTE9IjMxOSIgeDI9IjIxNyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMjQiIHkxPSIzMTkiIHgyPSIyMjQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjMxIiB5MT0iMzE5IiB4Mj0iMjMxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIzOCIgeTE9IjMxOSIgeDI9IjIzOCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNDUiIHkxPSIzMTkiIHgyPSIyNDUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjUyIiB5MT0iMzE5IiB4Mj0iMjUyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI1OSIgeTE9IjMxOSIgeDI9IjI1OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNjYiIHkxPSIzMTkiIHgyPSIyNjYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjcyIiB5MT0iMzE5IiB4Mj0iMjcyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI3OSIgeTE9IjMxOSIgeDI9IjI3OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyODYiIHkxPSIzMTkiIHgyPSIyODYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjkzIiB5MT0iMzE5IiB4Mj0iMjkzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMwMCIgeTE9IjMxOSIgeDI9IjMwMCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMDciIHkxPSIzMTkiIHgyPSIzMDciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzE0IiB5MT0iMzE5IiB4Mj0iMzE0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMyMSIgeTE9IjMxOSIgeDI9IjMyMSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMjciIHkxPSIzMTkiIHgyPSIzMjciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzM0IiB5MT0iMzE5IiB4Mj0iMzM0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM0MSIgeTE9IjMxOSIgeDI9IjM0MSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNDgiIHkxPSIzMTkiIHgyPSIzNDgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzU1IiB5MT0iMzE5IiB4Mj0iMzU1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM2MiIgeTE9IjMxOSIgeDI9IjM2MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNjkiIHkxPSIzMTkiIHgyPSIzNjkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzc2IiB5MT0iMzE5IiB4Mj0iMzc2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM4MiIgeTE9IjMxOSIgeDI9IjM4MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzODkiIHkxPSIzMTkiIHgyPSIzODkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzk2IiB5MT0iMzE5IiB4Mj0iMzk2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQwMyIgeTE9IjMxOSIgeDI9IjQwMyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MTAiIHkxPSIzMTkiIHgyPSI0MTAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDE3IiB5MT0iMzE5IiB4Mj0iNDE3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQyNCIgeTE9IjMxOSIgeDI9IjQyNCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MzEiIHkxPSIzMTkiIHgyPSI0MzEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDM3IiB5MT0iMzE5IiB4Mj0iNDM3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ0NCIgeTE9IjMxOSIgeDI9IjQ0NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NTEiIHkxPSIzMTkiIHgyPSI0NTEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDU4IiB5MT0iMzE5IiB4Mj0iNDU4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ2NSIgeTE9IjMxOSIgeDI9IjQ2NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NzIiIHkxPSIzMTkiIHgyPSI0NzIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDc5IiB5MT0iMzE5IiB4Mj0iNDc5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ4NiIgeTE9IjMxOSIgeDI9IjQ4NiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0OTIiIHkxPSIzMTkiIHgyPSI0OTIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDk5IiB5MT0iMzE5IiB4Mj0iNDk5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwNiIgeTE9IjMxOSIgeDI9IjUwNiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MTMiIHkxPSIzMTkiIHgyPSI1MTMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTIwIiB5MT0iMzE5IiB4Mj0iNTIwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUyNyIgeTE9IjMxOSIgeDI9IjUyNyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MzQiIHkxPSIzMTkiIHgyPSI1MzQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTQxIiB5MT0iMzE5IiB4Mj0iNTQxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU0OCIgeTE9IjMxOSIgeDI9IjU0OCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NTQiIHkxPSIzMTkiIHgyPSI1NTQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTYxIiB5MT0iMzE5IiB4Mj0iNTYxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU2OCIgeTE9IjMxOSIgeDI9IjU2OCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NzUiIHkxPSIzMTkiIHgyPSI1NzUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTgyIiB5MT0iMzE5IiB4Mj0iNTgyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU4OSIgeTE9IjMxOSIgeDI9IjU4OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1OTYiIHkxPSIzMTkiIHgyPSI1OTYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjAzIiB5MT0iMzE5IiB4Mj0iNjAzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYwOSIgeTE9IjMxOSIgeDI9IjYwOSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MTYiIHkxPSIzMTkiIHgyPSI2MTYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjIzIiB5MT0iMzE5IiB4Mj0iNjIzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYzMCIgeTE9IjMxOSIgeDI9IjYzMCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MzciIHkxPSIzMTkiIHgyPSI2MzciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjQ0IiB5MT0iMzE5IiB4Mj0iNjQ0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1MSIgeTE9IjMxOSIgeDI9IjY1MSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NTgiIHkxPSIzMTkiIHgyPSI2NTgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjY0IiB5MT0iMzE5IiB4Mj0iNjY0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY3MSIgeTE9IjMxOSIgeDI9IjY3MSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NzgiIHkxPSIzMTkiIHgyPSI2NzgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjg1IiB5MT0iMzE5IiB4Mj0iNjg1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxNyIgeDI9IjY4OSIgeTI9IjMxNyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTQiIHgyPSI2ODkiIHkyPSIzMTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzExIiB4Mj0iNjg5IiB5Mj0iMzExIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwOSIgeDI9IjY4OSIgeTI9IjMwOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMDYiIHgyPSI2ODkiIHkyPSIzMDYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzAzIiB4Mj0iNjg5IiB5Mj0iMzAzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwMSIgeDI9IjY4OSIgeTI9IjMwMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTgiIHgyPSI2ODkiIHkyPSIyOTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjk1IiB4Mj0iNjg5IiB5Mj0iMjk1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI5MyIgeDI9IjY4OSIgeTI9IjI5MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTAiIHgyPSI2ODkiIHkyPSIyOTAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjg3IiB4Mj0iNjg5IiB5Mj0iMjg3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI4NSIgeDI9IjY4OSIgeTI9IjI4NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODIiIHgyPSI2ODkiIHkyPSIyODIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjc5IiB4Mj0iNjg5IiB5Mj0iMjc5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3NyIgeDI9IjY4OSIgeTI9IjI3NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzQiIHgyPSI2ODkiIHkyPSIyNzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjcxIiB4Mj0iNjg5IiB5Mj0iMjcxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2OSIgeDI9IjY4OSIgeTI9IjI2OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjYiIHgyPSI2ODkiIHkyPSIyNjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjYzIiB4Mj0iNjg5IiB5Mj0iMjYzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2MSIgeDI9IjY4OSIgeTI9IjI2MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNTgiIHgyPSI2ODkiIHkyPSIyNTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjU1IiB4Mj0iNjg5IiB5Mj0iMjU1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI1MyIgeDI9IjY4OSIgeTI9IjI1MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNTAiIHgyPSI2ODkiIHkyPSIyNTAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQ3IiB4Mj0iNjg5IiB5Mj0iMjQ3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0NCIgeDI9IjY4OSIgeTI9IjI0NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNDIiIHgyPSI2ODkiIHkyPSIyNDIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjM5IiB4Mj0iNjg5IiB5Mj0iMjM5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzNiIgeDI9IjY4OSIgeTI9IjIzNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzQiIHgyPSI2ODkiIHkyPSIyMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjMxIiB4Mj0iNjg5IiB5Mj0iMjMxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIyOCIgeDI9IjY4OSIgeTI9IjIyOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjYiIHgyPSI2ODkiIHkyPSIyMjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjIzIiB4Mj0iNjg5IiB5Mj0iMjIzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIyMCIgeDI9IjY4OSIgeTI9IjIyMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTgiIHgyPSI2ODkiIHkyPSIyMTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjE1IiB4Mj0iNjg5IiB5Mj0iMjE1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxMiIgeDI9IjY4OSIgeTI9IjIxMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTAiIHgyPSI2ODkiIHkyPSIyMTAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjA3IiB4Mj0iNjg5IiB5Mj0iMjA3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwNCIgeDI9IjY4OSIgeTI9IjIwNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDIiIHgyPSI2ODkiIHkyPSIyMDIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTk5IiB4Mj0iNjg5IiB5Mj0iMTk5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE5NiIgeDI9IjY4OSIgeTI9IjE5NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxOTQiIHgyPSI2ODkiIHkyPSIxOTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTkxIiB4Mj0iNjg5IiB5Mj0iMTkxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4OCIgeDI9IjY4OSIgeTI9IjE4OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxODYiIHgyPSI2ODkiIHkyPSIxODYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTgzIiB4Mj0iNjg5IiB5Mj0iMTgzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4MCIgeDI9IjY4OSIgeTI9IjE4MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzgiIHgyPSI2ODkiIHkyPSIxNzgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTc1IiB4Mj0iNjg5IiB5Mj0iMTc1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE3MiIgeDI9IjY4OSIgeTI9IjE3MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjkiIHgyPSI2ODkiIHkyPSIxNjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTY3IiB4Mj0iNjg5IiB5Mj0iMTY3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE2NCIgeDI9IjY4OSIgeTI9IjE2NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjEiIHgyPSI2ODkiIHkyPSIxNjEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTU5IiB4Mj0iNjg5IiB5Mj0iMTU5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1NiIgeDI9IjY4OSIgeTI9IjE1NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTMiIHgyPSI2ODkiIHkyPSIxNTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTUxIiB4Mj0iNjg5IiB5Mj0iMTUxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0OCIgeDI9IjY4OSIgeTI9IjE0OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDUiIHgyPSI2ODkiIHkyPSIxNDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQzIiB4Mj0iNjg5IiB5Mj0iMTQzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0MCIgeDI9IjY4OSIgeTI9IjE0MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzciIHgyPSI2ODkiIHkyPSIxMzciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTM1IiB4Mj0iNjg5IiB5Mj0iMTM1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzMiIgeDI9IjY4OSIgeTI9IjEzMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMjkiIHgyPSI2ODkiIHkyPSIxMjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTI3IiB4Mj0iNjg5IiB5Mj0iMTI3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyNCIgeDI9IjY4OSIgeTI9IjEyNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMjEiIHgyPSI2ODkiIHkyPSIxMjEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTE5IiB4Mj0iNjg5IiB5Mj0iMTE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjExNiIgeDI9IjY4OSIgeTI9IjExNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMTMiIHgyPSI2ODkiIHkyPSIxMTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTExIiB4Mj0iNjg5IiB5Mj0iMTExIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEwOCIgeDI9IjY4OSIgeTI9IjEwOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDUiIHgyPSI2ODkiIHkyPSIxMDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTAzIiB4Mj0iNjg5IiB5Mj0iMTAzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEwMCIgeDI9IjY4OSIgeTI9IjEwMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI5NyIgeDI9IjY4OSIgeTI9Ijk3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijk0IiB4Mj0iNjg5IiB5Mj0iOTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTIiIHgyPSI2ODkiIHkyPSI5MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4OSIgeDI9IjY4OSIgeTI9Ijg5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijg2IiB4Mj0iNjg5IiB5Mj0iODYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODQiIHgyPSI2ODkiIHkyPSI4NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4MSIgeDI9IjY4OSIgeTI9IjgxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijc4IiB4Mj0iNjg5IiB5Mj0iNzgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzYiIHgyPSI2ODkiIHkyPSI3NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI3MyIgeDI9IjY4OSIgeTI9IjczIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjcwIiB4Mj0iNjg5IiB5Mj0iNzAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjgiIHgyPSI2ODkiIHkyPSI2OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2NSIgeDI9IjY4OSIgeTI9IjY1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjYyIiB4Mj0iNjg5IiB5Mj0iNjIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjAiIHgyPSI2ODkiIHkyPSI2MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI1NyIgeDI9IjY4OSIgeTI9IjU3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjU0IiB4Mj0iNjg5IiB5Mj0iNTQiLz4KPHRleHQgeD0iMzAiIHk9IjE4NiIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgdHJhbnNmb3JtPSJyb3RhdGUoMjcwLCAzMCwgMTg2KSI+CklOVCArIGR1ZWxzIHdvbiBwZXIgOTAKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iODciIHkxPSIzMTkiIHgyPSI4NyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMjEiIHkxPSIzMTkiIHgyPSIxMjEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTU1IiB5MT0iMzE5IiB4Mj0iMTU1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE5MCIgeTE9IjMxOSIgeDI9IjE5MCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMjQiIHkxPSIzMTkiIHgyPSIyMjQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjU5IiB5MT0iMzE5IiB4Mj0iMjU5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI5MyIgeTE9IjMxOSIgeDI9IjI5MyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMjciIHkxPSIzMTkiIHgyPSIzMjciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzYyIiB5MT0iMzE5IiB4Mj0iMzYyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM5NiIgeTE9IjMxOSIgeDI9IjM5NiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MzEiIHkxPSIzMTkiIHgyPSI0MzEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDY1IiB5MT0iMzE5IiB4Mj0iNDY1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ5OSIgeTE9IjMxOSIgeDI9IjQ5OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MzQiIHkxPSIzMTkiIHgyPSI1MzQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTY4IiB5MT0iMzE5IiB4Mj0iNTY4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYwMyIgeTE9IjMxOSIgeDI9IjYwMyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MzciIHkxPSIzMTkiIHgyPSI2MzciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjcxIiB5MT0iMzE5IiB4Mj0iNjcxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI5MyIgeDI9IjY4OSIgeTI9IjI5MyIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjYiIHgyPSI2ODkiIHkyPSIyNjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjM5IiB4Mj0iNjg5IiB5Mj0iMjM5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxMiIgeDI9IjY4OSIgeTI9IjIxMiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxODYiIHgyPSI2ODkiIHkyPSIxODYiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTU5IiB4Mj0iNjg5IiB5Mj0iMTU5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzMiIgeDI9IjY4OSIgeTI9IjEzMiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDUiIHgyPSI2ODkiIHkyPSIxMDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzgiIHgyPSI2ODkiIHkyPSI3OCIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjksNTIgNjksMzE5ICIvPgo8dGV4dCB4PSI2MCIgeT0iMzE5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMzE5IDY5LDMxOSAiLz4KPHRleHQgeD0iNjAiIHk9IjI5MyIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC41CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDI5MyA2OSwyOTMgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyNjYiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwyNjYgNjksMjY2ICIvPgo8dGV4dCB4PSI2MCIgeT0iMjM5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoxLjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjM5IDY5LDIzOSAiLz4KPHRleHQgeD0iNjAiIHk9IjIxMiIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMi4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDIxMiA2OSwyMTIgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxODYiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxODYgNjksMTg2ICIvPgo8dGV4dCB4PSI2MCIgeT0iMTU5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgozLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMTU5IDY5LDE1OSAiLz4KPHRleHQgeD0iNjAiIHk9IjEzMiIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMy41CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDEzMiA2OSwxMzIgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxMDUiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjQuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxMDUgNjksMTA1ICIvPgo8dGV4dCB4PSI2MCIgeT0iNzgiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjQuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCw3OCA2OSw3OCAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjcwLDMyMCA2ODksMzIwICIvPgo8dGV4dCB4PSI4NyIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KQW5kcmVhIEJhcnphZ2xpCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9Ijg3LDMyMCA4NywzMjUgIi8+Cjx0ZXh0IHg9IjEyMSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KQXNobGV5IENvbGUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTIxLDMyMCAxMjEsMzI1ICIvPgo8dGV4dCB4PSIxNTUiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkJyYW5pc2xhdiBJdmFub3ZpxIcKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTU1LDMyMCAxNTUsMzI1ICIvPgo8dGV4dCB4PSIxOTAiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkNhcmxlcyBQdXlvbAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIxOTAsMzIwIDE5MCwzMjUgIi8+Cjx0ZXh0IHg9IjIyNCIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KRGFuaWVsIEFsdmVzCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjIyNCwzMjAgMjI0LDMyNSAiLz4KPHRleHQgeD0iMjU5IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpGYWJpbyBDYW5uYXZhcm8KPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMjU5LDMyMCAyNTksMzI1ICIvPgo8dGV4dCB4PSIyOTMiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkdhcnkgTmV2aWxsZQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIyOTMsMzIwIDI5MywzMjUgIi8+Cjx0ZXh0IHg9IjMyNyIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KR2VyYXJkIFBpcXXDqQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIzMjcsMzIwIDMyNywzMjUgIi8+Cjx0ZXh0IHg9IjM2MiIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KR2lvcmdpbyBDaGllbGxpbmkKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMzYyLDMyMCAzNjIsMzI1ICIvPgo8dGV4dCB4PSIzOTYiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkphdmllciBNYXNjaGVyYW5vCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM5NiwzMjAgMzk2LDMyNSAiLz4KPHRleHQgeD0iNDMxIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpKYXZpZXIgWmFuZXR0aQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0MzEsMzIwIDQzMSwzMjUgIi8+Cjx0ZXh0IHg9IjQ2NSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KSm9yZGkgQWxiYQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0NjUsMzIwIDQ2NSwzMjUgIi8+Cjx0ZXh0IHg9IjQ5OSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KS29sbyBUb3Vyw6kKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDk5LDMyMCA0OTksMzI1ICIvPgo8dGV4dCB4PSI1MzQiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+Ckxlb25hcmRvIEJvbnVjY2kKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTM0LDMyMCA1MzQsMzI1ICIvPgo8dGV4dCB4PSI1NjgiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+Ck1hdHMgSHVtbWVscwo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1NjgsMzIwIDU2OCwzMjUgIi8+Cjx0ZXh0IHg9IjYwMyIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KUGVwZQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2MDMsMzIwIDYwMywzMjUgIi8+Cjx0ZXh0IHg9IjYzNyIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KUGhpbGlwcCBMYWhtCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjYzNywzMjAgNjM3LDMyNSAiLz4KPHRleHQgeD0iNjcxIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpUaGlhZ28gU2lsdmEKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjcxLDMyMCA2NzEsMzI1ICIvPgo8cmVjdCB4PSI3NiIgeT0iMjI1IiB3aWR0aD0iMTAiIGhlaWdodD0iOTQiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI4NyIgeT0iMTk4IiB3aWR0aD0iMTAiIGhlaWdodD0iMTIxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMTExIiB5PSIxOTkiIHdpZHRoPSI5IiBoZWlnaHQ9IjEyMCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjEyMiIgeT0iMjAxIiB3aWR0aD0iOSIgaGVpZ2h0PSIxMTgiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIxNDUiIHk9IjE2NyIgd2lkdGg9IjEwIiBoZWlnaHQ9IjE1MiIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjE1NiIgeT0iMTg1IiB3aWR0aD0iMTAiIGhlaWdodD0iMTM0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMTgwIiB5PSIxODAiIHdpZHRoPSI5IiBoZWlnaHQ9IjEzOSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjE5MSIgeT0iMTcwIiB3aWR0aD0iOSIgaGVpZ2h0PSIxNDkiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIyMTQiIHk9IjEzOSIgd2lkdGg9IjEwIiBoZWlnaHQ9IjE4MCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjIyNSIgeT0iMTcxIiB3aWR0aD0iMTAiIGhlaWdodD0iMTQ4IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMjQ4IiB5PSI4NyIgd2lkdGg9IjEwIiBoZWlnaHQ9IjIzMiIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjI1OSIgeT0iMTcxIiB3aWR0aD0iMTAiIGhlaWdodD0iMTQ4IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMjgzIiB5PSIzMDAiIHdpZHRoPSI5IiBoZWlnaHQ9IjE5IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMjk0IiB5PSIyMDIiIHdpZHRoPSI5IiBoZWlnaHQ9IjExNyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjMxNyIgeT0iMjEwIiB3aWR0aD0iMTAiIGhlaWdodD0iMTA5IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMzI4IiB5PSIxNzQiIHdpZHRoPSIxMCIgaGVpZ2h0PSIxNDUiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIzNTEiIHk9IjE5MiIgd2lkdGg9IjEwIiBoZWlnaHQ9IjEyNyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjM2MiIgeT0iMTk0IiB3aWR0aD0iMTAiIGhlaWdodD0iMTI1IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMzg2IiB5PSIxMzkiIHdpZHRoPSIxMCIgaGVpZ2h0PSIxODAiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIzOTciIHk9IjE2OCIgd2lkdGg9IjEwIiBoZWlnaHQ9IjE1MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjQyMCIgeT0iMzE5IiB3aWR0aD0iMTAiIGhlaWdodD0iMCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjQzMSIgeT0iMjE5IiB3aWR0aD0iMTAiIGhlaWdodD0iMTAwIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNDU1IiB5PSIxODciIHdpZHRoPSI5IiBoZWlnaHQ9IjEzMiIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjQ2NiIgeT0iMTc0IiB3aWR0aD0iOSIgaGVpZ2h0PSIxNDUiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI0ODkiIHk9IjE5MiIgd2lkdGg9IjEwIiBoZWlnaHQ9IjEyNyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjUwMCIgeT0iMTk4IiB3aWR0aD0iMTAiIGhlaWdodD0iMTIxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNTIzIiB5PSIyMDgiIHdpZHRoPSIxMCIgaGVpZ2h0PSIxMTEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI1MzQiIHk9IjE5NSIgd2lkdGg9IjEwIiBoZWlnaHQ9IjEyNCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjU1OCIgeT0iMTA3IiB3aWR0aD0iOSIgaGVpZ2h0PSIyMTIiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI1NjkiIHk9IjE5NCIgd2lkdGg9IjkiIGhlaWdodD0iMTI1IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNTkyIiB5PSIxNjIiIHdpZHRoPSIxMCIgaGVpZ2h0PSIxNTciIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI2MDMiIHk9IjE3MyIgd2lkdGg9IjEwIiBoZWlnaHQ9IjE0NiIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjYyNyIgeT0iMTQ4IiB3aWR0aD0iOSIgaGVpZ2h0PSIxNzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI2MzgiIHk9IjE5NCIgd2lkdGg9IjkiIGhlaWdodD0iMTI1IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNjYxIiB5PSIxNzYiIHdpZHRoPSIxMCIgaGVpZ2h0PSIxNDMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI2NzIiIHk9IjE4MiIgd2lkdGg9IjEwIiBoZWlnaHQ9IjEzNyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+Cjwvc3ZnPg==)

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KTGVvbmFyZG8gQm9udWNjaTogaW50ZXJjZXB0aW9ucyArIGR1ZWxzIHdvbiBwZXIgOTAgYnkgc2Vhc29uCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjgyIiB5MT0iMzE5IiB4Mj0iODIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTA3IiB5MT0iMzE5IiB4Mj0iMTA3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEzMSIgeTE9IjMxOSIgeDI9IjEzMSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNTYiIHkxPSIzMTkiIHgyPSIxNTYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTgxIiB5MT0iMzE5IiB4Mj0iMTgxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIwNiIgeTE9IjMxOSIgeDI9IjIwNiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMzAiIHkxPSIzMTkiIHgyPSIyMzAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjU1IiB5MT0iMzE5IiB4Mj0iMjU1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI4MCIgeTE9IjMxOSIgeDI9IjI4MCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMDUiIHkxPSIzMTkiIHgyPSIzMDUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzI5IiB5MT0iMzE5IiB4Mj0iMzI5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM1NCIgeTE9IjMxOSIgeDI9IjM1NCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNzkiIHkxPSIzMTkiIHgyPSIzNzkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDA0IiB5MT0iMzE5IiB4Mj0iNDA0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQyOSIgeTE9IjMxOSIgeDI9IjQyOSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NTMiIHkxPSIzMTkiIHgyPSI0NTMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDc4IiB5MT0iMzE5IiB4Mj0iNDc4IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwMyIgeTE9IjMxOSIgeDI9IjUwMyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MjgiIHkxPSIzMTkiIHgyPSI1MjgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUyIiB5MT0iMzE5IiB4Mj0iNTUyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU3NyIgeTE9IjMxOSIgeDI9IjU3NyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MDIiIHkxPSIzMTkiIHgyPSI2MDIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjI3IiB5MT0iMzE5IiB4Mj0iNjI3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1MSIgeTE9IjMxOSIgeDI9IjY1MSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxOSIgeDI9IjY4OSIgeTI9IjMxOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTciIHgyPSI2ODkiIHkyPSIzMTciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE0IiB4Mj0iNjg5IiB5Mj0iMzE0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxMSIgeDI9IjY4OSIgeTI9IjMxMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMDgiIHgyPSI2ODkiIHkyPSIzMDgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzA1IiB4Mj0iNjg5IiB5Mj0iMzA1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwMiIgeDI9IjY4OSIgeTI9IjMwMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTkiIHgyPSI2ODkiIHkyPSIyOTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjk2IiB4Mj0iNjg5IiB5Mj0iMjk2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI5MyIgeDI9IjY4OSIgeTI9IjI5MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTAiIHgyPSI2ODkiIHkyPSIyOTAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjg3IiB4Mj0iNjg5IiB5Mj0iMjg3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI4NCIgeDI9IjY4OSIgeTI9IjI4NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODEiIHgyPSI2ODkiIHkyPSIyODEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjc4IiB4Mj0iNjg5IiB5Mj0iMjc4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3NSIgeDI9IjY4OSIgeTI9IjI3NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzIiIHgyPSI2ODkiIHkyPSIyNzIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjY5IiB4Mj0iNjg5IiB5Mj0iMjY5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2NiIgeDI9IjY4OSIgeTI9IjI2NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjQiIHgyPSI2ODkiIHkyPSIyNjQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjYxIiB4Mj0iNjg5IiB5Mj0iMjYxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI1OCIgeDI9IjY4OSIgeTI9IjI1OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNTUiIHgyPSI2ODkiIHkyPSIyNTUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjUyIiB4Mj0iNjg5IiB5Mj0iMjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0OSIgeDI9IjY4OSIgeTI9IjI0OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNDYiIHgyPSI2ODkiIHkyPSIyNDYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQzIiB4Mj0iNjg5IiB5Mj0iMjQzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0MCIgeDI9IjY4OSIgeTI9IjI0MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzciIHgyPSI2ODkiIHkyPSIyMzciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjM0IiB4Mj0iNjg5IiB5Mj0iMjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzMSIgeDI9IjY4OSIgeTI9IjIzMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjgiIHgyPSI2ODkiIHkyPSIyMjgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjI1IiB4Mj0iNjg5IiB5Mj0iMjI1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIyMiIgeDI9IjY4OSIgeTI9IjIyMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTkiIHgyPSI2ODkiIHkyPSIyMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjE2IiB4Mj0iNjg5IiB5Mj0iMjE2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxMyIgeDI9IjY4OSIgeTI9IjIxMyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTEiIHgyPSI2ODkiIHkyPSIyMTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjA4IiB4Mj0iNjg5IiB5Mj0iMjA4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwNSIgeDI9IjY4OSIgeTI9IjIwNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDIiIHgyPSI2ODkiIHkyPSIyMDIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTk5IiB4Mj0iNjg5IiB5Mj0iMTk5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE5NiIgeDI9IjY4OSIgeTI9IjE5NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxOTMiIHgyPSI2ODkiIHkyPSIxOTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTkwIiB4Mj0iNjg5IiB5Mj0iMTkwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4NyIgeDI9IjY4OSIgeTI9IjE4NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxODQiIHgyPSI2ODkiIHkyPSIxODQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTgxIiB4Mj0iNjg5IiB5Mj0iMTgxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE3OCIgeDI9IjY4OSIgeTI9IjE3OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzUiIHgyPSI2ODkiIHkyPSIxNzUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTcyIiB4Mj0iNjg5IiB5Mj0iMTcyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE2OSIgeDI9IjY4OSIgeTI9IjE2OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjYiIHgyPSI2ODkiIHkyPSIxNjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTYzIiB4Mj0iNjg5IiB5Mj0iMTYzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE2MCIgeDI9IjY4OSIgeTI9IjE2MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTgiIHgyPSI2ODkiIHkyPSIxNTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTU1IiB4Mj0iNjg5IiB5Mj0iMTU1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1MiIgeDI9IjY4OSIgeTI9IjE1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDkiIHgyPSI2ODkiIHkyPSIxNDkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQ2IiB4Mj0iNjg5IiB5Mj0iMTQ2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0MyIgeDI9IjY4OSIgeTI9IjE0MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDAiIHgyPSI2ODkiIHkyPSIxNDAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTM3IiB4Mj0iNjg5IiB5Mj0iMTM3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzNCIgeDI9IjY4OSIgeTI9IjEzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzEiIHgyPSI2ODkiIHkyPSIxMzEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTI4IiB4Mj0iNjg5IiB5Mj0iMTI4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyNSIgeDI9IjY4OSIgeTI9IjEyNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMjIiIHgyPSI2ODkiIHkyPSIxMjIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTE5IiB4Mj0iNjg5IiB5Mj0iMTE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjExNiIgeDI9IjY4OSIgeTI9IjExNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMTMiIHgyPSI2ODkiIHkyPSIxMTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTEwIiB4Mj0iNjg5IiB5Mj0iMTEwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEwNyIgeDI9IjY4OSIgeTI9IjEwNyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDUiIHgyPSI2ODkiIHkyPSIxMDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTAyIiB4Mj0iNjg5IiB5Mj0iMTAyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijk5IiB4Mj0iNjg5IiB5Mj0iOTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTYiIHgyPSI2ODkiIHkyPSI5NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI5MyIgeDI9IjY4OSIgeTI9IjkzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjkwIiB4Mj0iNjg5IiB5Mj0iOTAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODciIHgyPSI2ODkiIHkyPSI4NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4NCIgeDI9IjY4OSIgeTI9Ijg0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjgxIiB4Mj0iNjg5IiB5Mj0iODEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzgiIHgyPSI2ODkiIHkyPSI3OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI3NSIgeDI9IjY4OSIgeTI9Ijc1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjcyIiB4Mj0iNjg5IiB5Mj0iNzIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjkiIHgyPSI2ODkiIHkyPSI2OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2NiIgeDI9IjY4OSIgeTI9IjY2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjYzIiB4Mj0iNjg5IiB5Mj0iNjMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjAiIHgyPSI2ODkiIHkyPSI2MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI1NyIgeDI9IjY4OSIgeTI9IjU3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjU0IiB4Mj0iNjg5IiB5Mj0iNTQiLz4KPHRleHQgeD0iMzAiIHk9IjE4NyIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgdHJhbnNmb3JtPSJyb3RhdGUoMjcwLCAzMCwgMTg3KSI+CnBlciA5MAo8L3RleHQ+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMzEiIHkxPSIzMTkiIHgyPSIxMzEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjU1IiB5MT0iMzE5IiB4Mj0iMjU1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM3OSIgeTE9IjMxOSIgeDI9IjM3OSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MDMiIHkxPSIzMTkiIHgyPSI1MDMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjI3IiB5MT0iMzE5IiB4Mj0iNjI3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI5MCIgeDI9IjY4OSIgeTI9IjI5MCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjEiIHgyPSI2ODkiIHkyPSIyNjEiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjMxIiB4Mj0iNjg5IiB5Mj0iMjMxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwMiIgeDI9IjY4OSIgeTI9IjIwMiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzIiIHgyPSI2ODkiIHkyPSIxNzIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQzIiB4Mj0iNjg5IiB5Mj0iMTQzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjExMyIgeDI9IjY4OSIgeTI9IjExMyIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4NCIgeDI9IjY4OSIgeTI9Ijg0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjU0IiB4Mj0iNjg5IiB5Mj0iNTQiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY5LDU0IDY5LDMxOSAiLz4KPHRleHQgeD0iNjAiIHk9IjMxOSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDMxOSA2OSwzMTkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyOTAiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwyOTAgNjksMjkwICIvPgo8dGV4dCB4PSI2MCIgeT0iMjYxIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoxLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjYxIDY5LDI2MSAiLz4KPHRleHQgeD0iNjAiIHk9IjIzMSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMS41CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDIzMSA2OSwyMzEgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyMDIiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwyMDIgNjksMjAyICIvPgo8dGV4dCB4PSI2MCIgeT0iMTcyIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyLjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMTcyIDY5LDE3MiAiLz4KPHRleHQgeD0iNjAiIHk9IjE0MyIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMy4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDE0MyA2OSwxNDMgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxMTMiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjMuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxMTMgNjksMTEzICIvPgo8dGV4dCB4PSI2MCIgeT0iODQiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjQuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCw4NCA2OSw4NCAiLz4KPHRleHQgeD0iNjAiIHk9IjU0IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgo0LjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsNTQgNjksNTQgIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI3MCwzMjAgNjg5LDMyMCAiLz4KPHRleHQgeD0iMTMxIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDE0CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjEzMSwzMjAgMTMxLDMyNSAiLz4KPHRleHQgeD0iMjU1IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDE1CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjI1NSwzMjAgMjU1LDMyNSAiLz4KPHRleHQgeD0iMzc5IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDE2CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM3OSwzMjAgMzc5LDMyNSAiLz4KPHRleHQgeD0iNTAzIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDIwCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjUwMywzMjAgNTAzLDMyNSAiLz4KPHRleHQgeD0iNjI3IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDIzCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjYyNywzMjAgNjI3LDMyNSAiLz4KPHJlY3QgeD0iODgiIHk9IjMxOSIgd2lkdGg9Ijg3IiBoZWlnaHQ9IjAiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIyMTIiIHk9IjE5NiIgd2lkdGg9Ijg3IiBoZWlnaHQ9IjEyMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjMzNiIgeT0iMjAyIiB3aWR0aD0iODYiIGhlaWdodD0iMTE3IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNDU5IiB5PSIxOTAiIHdpZHRoPSI4NyIgaGVpZ2h0PSIxMjkiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI1ODMiIHk9Ijg5IiB3aWR0aD0iODciIGhlaWdodD0iMjMwIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPC9zdmc+)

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

This study asked how Leonardo Bonucci's per-90 output compared with the other
retired defenders and with the average defender of the same league and season —
and whether the numbers matched his reputation. The per-90 rates, head-to-head
table, benchmark ranking and season charts in the Results section answer that
question directly, within the limits of the coverage the database provides.

The analysis is fully reproducible: every table and figure is generated from the
extracted CSVs by the Rust cells in this notebook, and the same pipeline can be
applied unchanged to any other player in the "A Look Back (Player Edition)"
series.
