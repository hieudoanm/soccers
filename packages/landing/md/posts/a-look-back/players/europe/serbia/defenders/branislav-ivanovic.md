---
author: hieudoan
date: '2026-11-28T21:17'
tags: [football, analysis, player, defender, mars, sqlite]
title: 'A Look Back: Branislav Ivanović'
---

# A Look Back: Branislav Ivanović

## Abstract

How good were the era's most celebrated retired defenders, and what separated a
goalscorer from a creator, a stopper from a distributor? This study answers it
for **Branislav Ivanović** — centre-back, the Serbian wall — using per-match
player statistics drawn from the Soccers football database. Every rate is
expressed per 90 minutes so that longevity and cameos are not confused with
quality, and each player is benchmarked against the average defender in the same
league and season he played. All computation runs in Rust inside a `.mars`
notebook (polars + plotters — charts as inline SVG), and every table and figure
is generated from the extracted CSVs.

## Keywords

**Keywords:** football, analysis, player, defender, branislav-ivanovic, mars,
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
  - [Branislav Ivanović: season-by-season](#branislav-ivanović-season-by-season)
  - [Branislav Ivanović: competitions](#branislav-ivanović-competitions)
  - [Branislav Ivanović: clubs](#branislav-ivanović-clubs)
  - [Branislav Ivanović: goals and assists by season](#branislav-ivanović-goals-and-assists-by-season)
  - [Head-to-head: the retired defenders](#head-to-head-the-retired-defenders)
  - [Defensive output vs the defender average](#defensive-output-vs-the-defender-average)
  - [Benchmark comparison](#benchmark-comparison)
- [Discussion](#discussion)
- [Conclusion](#conclusion)

## Introduction

This edition of the "A Look Back (Player Edition)" series profiles 16 retired
defenders — Carles Puyol, Gerard Piqué, Javier Zanetti, Mats Hummels, Jordi
Alba, Daniel Alves, Javier Mascherano, Kolo Touré, Branislav Ivanović, Philipp
Lahm, Ashley Cole, Gary Neville, Andrea Barzagli, Fabio Cannavaro, Giorgio
Chiellini, Leonardo Bonucci — whose careers defined European football across
three decades.

This edition turns to **Branislav Ivanović** (centre-back, the Serbian wall) —
Red Star, Chelsea, Zenit and Serbia's commanding centre-back, a Champions League
winner whose aerial dominance and long-range goals made him one of the most
feared defenders of his generation before retiring in 2019. He is profiled
alongside Carles Puyol, Gerard Piqué, Javier Zanetti, Mats Hummels, Jordi Alba,
Daniel Alves, Javier Mascherano, Kolo Touré, Philipp Lahm, Ashley Cole, Gary
Neville, Andrea Barzagli, Fabio Cannavaro, Giorgio Chiellini and Leonardo
Bonucci.

Where a striker's record is measured in goals and a midfielder's in chances
created, every career is measured in what the numbers can and cannot prove. This
notebook focuses on the statistics that define the position and benchmarks each
player against the average defender from the same league and season — the
fairest comparison available when the careers span different leagues and eras.

The guiding question:

> **Across the matches the database covers, how did Branislav Ivanović's per-90
> output compare with the other retired defenders and with the typical defender
> of his league and season — and did the numbers match the way he is
> remembered?**

## Introduction

**Branislav Ivanović** is Red Star, Chelsea, Zenit and Serbia's commanding
centre-back, a Champions League winner whose aerial dominance and long-range
goals made him one of the most feared defenders of his generation before
retiring in 2019. He is one of the retired defenders profiled in this edition of
the "A Look Back (Player Edition)" series, alongside Carles Puyol, Gerard Piqué,
Javier Zanetti, Mats Hummels, Jordi Alba, Daniel Alves, Javier Mascherano, Kolo
Touré, Philipp Lahm, Ashley Cole, Gary Neville, Andrea Barzagli, Fabio
Cannavaro, Giorgio Chiellini and Leonardo Bonucci.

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
CSVs and filters the 16 players' rows; plain Rust joins match context by fixture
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
sample it describes. For Branislav Ivanović in particular the recorded sample
may be only a handful of matches; treat thin samples as illustrations of the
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
let wanted = ["Carles Puyol i Saforcada", "Gerard Piqué Bernabéu", "Javier Aldemar Zanetti", "Mats Hummels", "Jordi Alba Ramos", "Daniel Alves da Silva", "Javier Alejandro Mascherano", "Kolo Habib Touré", "Branislav Ivanović", "Philipp Lahm", "Ashley Cole", "Gary Neville", "Andrea Barzagli", "Fabio Cannavaro", "Giorgio Chiellini", "Leonardo Bonucci"];
let short = ["Carles Puyol", "Gerard Piqué", "Javier Zanetti", "Mats Hummels", "Jordi Alba", "Daniel Alves", "Javier Mascherano", "Kolo Touré", "Branislav Ivanović", "Philipp Lahm", "Ashley Cole", "Gary Neville", "Andrea Barzagli", "Fabio Cannavaro", "Giorgio Chiellini", "Leonardo Bonucci"];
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
Philipp Lahm -> player_id 16423
Ashley Cole -> player_id 16459
Gary Neville -> player_id 16639
Andrea Barzagli -> player_id 14667
Fabio Cannavaro -> player_id 13610
Giorgio Chiellini -> player_id 14665
Leonardo Bonucci -> player_id 14661
player-match rows for the three players: 1577
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 1409 | bench-listed rows skipped: 168 | unresolved matches: 0
  Carles Puyol i Saforcada: 0 appearances
  Gerard Piqué Bernabéu: 0 appearances
  Javier Aldemar Zanetti: 0 appearances
  Mats Hummels: 11 appearances
  Jordi Alba Ramos: 0 appearances
  Daniel Alves da Silva: 0 appearances
  Javier Alejandro Mascherano: 0 appearances
  Kolo Habib Touré: 0 appearances
  Branislav Ivanović: 35 appearances
  Philipp Lahm: 5 appearances
  Ashley Cole: 33 appearances
  Gary Neville: 3 appearances
  Andrea Barzagli: 33 appearances
  Fabio Cannavaro: 3 appearances
  Giorgio Chiellini: 31 appearances
  Leonardo Bonucci: 46 appearances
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
Philipp Lahm -> player_id 16423
Ashley Cole -> player_id 16459
Gary Neville -> player_id 16639
Andrea Barzagli -> player_id 14667
Fabio Cannavaro -> player_id 13610
Giorgio Chiellini -> player_id 14665
Leonardo Bonucci -> player_id 14661
player-match rows for the three players: 1577
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 1409 | bench-listed rows skipped: 168 | unresolved matches: 0
  Carles Puyol i Saforcada: 0 appearances
  Gerard Piqué Bernabéu: 0 appearances
  Javier Aldemar Zanetti: 0 appearances
  Mats Hummels: 11 appearances
  Jordi Alba Ramos: 0 appearances
  Daniel Alves da Silva: 0 appearances
  Javier Alejandro Mascherano: 0 appearances
  Kolo Habib Touré: 0 appearances
  Branislav Ivanović: 35 appearances
  Philipp Lahm: 5 appearances
  Ashley Cole: 33 appearances
  Gary Neville: 3 appearances
  Andrea Barzagli: 33 appearances
  Fabio Cannavaro: 3 appearances
  Giorgio Chiellini: 31 appearances
  Leonardo Bonucci: 46 appearances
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
| Philipp Lahm       | 5    | 5   | 1     | 0       | 0.20    | 1.2               | 2.0           | 62.5       | 87.4       | 78.0       | 0.60      | 0.0         | 2            | 4   |

### Branislav Ivanović: match-by-match

```rust

// ---- Branislav Ivanović: match-by-match record ----
let pname = "Branislav Ivanović";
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
Philipp Lahm -> player_id 16423
Ashley Cole -> player_id 16459
Gary Neville -> player_id 16639
Andrea Barzagli -> player_id 14667
Fabio Cannavaro -> player_id 13610
Giorgio Chiellini -> player_id 14665
Leonardo Bonucci -> player_id 14661
player-match rows for the three players: 1577
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 1409 | bench-listed rows skipped: 168 | unresolved matches: 0
  Carles Puyol i Saforcada: 0 appearances
  Gerard Piqué Bernabéu: 0 appearances
  Javier Aldemar Zanetti: 0 appearances
  Mats Hummels: 11 appearances
  Jordi Alba Ramos: 0 appearances
  Daniel Alves da Silva: 0 appearances
  Javier Alejandro Mascherano: 0 appearances
  Kolo Habib Touré: 0 appearances
  Branislav Ivanović: 35 appearances
  Philipp Lahm: 5 appearances
  Ashley Cole: 33 appearances
  Gary Neville: 3 appearances
  Andrea Barzagli: 33 appearances
  Fabio Cannavaro: 3 appearances
  Giorgio Chiellini: 31 appearances
  Leonardo Bonucci: 46 appearances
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
| Philipp Lahm       | 5    | 5   | 1     | 0       | 0.20    | 1.2               | 2.0           | 62.5       | 87.4       | 78.0       | 0.60      | 0.0         | 2            | 4   |

| date       | competition    | opponent               | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | -------------- | ---------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2015-08-08 | Premier League | H Swansea City         | 2-2   | D   | 90   | 1   | 2-0       | 73.2   | 2     | 0   |     |
| 2015-08-16 | Premier League | A Manchester City      | 0-3   | L   | 90   | 1   | 5-0       | 76.1   | 1     | 0   |     |
| 2015-08-23 | Premier League | A West Bromwich Albion | 3-2   | W   | 90   | 0   | 0-0       | 78.9   | 2     | 0   |     |
| 2015-08-29 | Premier League | H Crystal Palace       | 1-2   | L   | 90   | 0   | 1-2       | 85.9   | 0     | 0   |     |
| 2015-09-12 | Premier League | A Everton              | 1-3   | L   | 90   | 1   | 1-1       | 78.1   | 2     | 0   |     |
| 2015-09-19 | Premier League | H Arsenal              | 2-0   | W   | 90   | 1   | 1-1       | 80.4   | 4     | 0   | CS  |
| 2015-09-26 | Premier League | A Newcastle United     | 2-2   | D   | 90   | 1   | 3-2       | 77.0   | 3     | 0   |     |
| 2015-10-03 | Premier League | H Southampton          | 1-3   | L   | 90   | 1   | 0-1       | 87.5   | 1     | 0   |     |
| 2015-11-21 | Premier League | H Norwich City         | 1-0   | W   | 90   | 1   | 1-1       | 77.3   | 0     | 0   | CS  |
| 2015-11-29 | Premier League | A Tottenham Hotspur    | 0-0   | D   | 90   | 1   | 0-0       | 67.3   | 1     | 0   | CS  |
| 2015-12-05 | Premier League | H Bournemouth          | 0-1   | L   | 83   | 1   | 4-0       | 75.0   | 0     | 0   |     |
| 2015-12-14 | Premier League | A Leicester City       | 1-2   | L   | 52   | 2   | 2-0       | 80.0   | 0     | 0   |     |
| 2015-12-19 | Premier League | H Sunderland           | 3-1   | W   | 90   | 2   | 1-1       | 90.7   | 2     | 0   |     |
| 2015-12-26 | Premier League | H Watford              | 2-2   | D   | 90   | 0   | 0-0       | 88.6   | 0     | 0   |     |
| 2015-12-28 | Premier League | A Manchester United    | 0-0   | D   | 90   | 1   | 2-4       | 81.6   | 1     | 0   | CS  |
| 2016-01-03 | Premier League | A Crystal Palace       | 3-0   | W   | 90   | 1   | 1-0       | 78.6   | 1     | 0   | CS  |
| 2016-01-13 | Premier League | H West Bromwich Albion | 2-2   | D   | 90   | 3   | 1-2       | 82.0   | 1     | 0   |     |
| 2016-01-16 | Premier League | H Everton              | 3-3   | D   | 90   | 1   | 2-1       | 87.8   | 1     | 0   |     |
| 2016-01-24 | Premier League | A Arsenal              | 1-0   | W   | 90   | 3   | 1-0       | 90.9   | 2     | 0   | CS  |
| 2016-02-03 | Premier League | A Watford              | 0-0   | D   | 90   | 2   | 2-1       | 73.3   | 2     | 0   | CS  |
| 2016-02-07 | Premier League | H Manchester United    | 1-1   | D   | 90   | 3   | 4-5       | 66.7   | 1     | 0   |     |
| 2016-02-13 | Premier League | H Newcastle United     | 5-1   | W   | 39   | 1   | 0-0       | 87.5   | 1     | 0   |     |
| 2016-02-27 | Premier League | A Southampton          | 2-1   | W   | 90   | 2   | 1-0       | 93.9   | 2     | 0   |     |
| 2016-03-01 | Premier League | A Norwich City         | 2-1   | W   | 90   | 1   | 0-2       | 84.8   | 0     | 0   |     |
| 2016-03-05 | Premier League | H Stoke City           | 1-1   | D   | 90   | 1   | 1-1       | 88.5   | 0     | 0   |     |
| 2016-03-19 | Premier League | H West Ham United      | 2-2   | D   | 90   | 2   | 1-0       | 71.7   | 1     | 0   |     |
| 2016-04-02 | Premier League | A Aston Villa          | 4-0   | W   | 90   | 1   | 0-0       | 91.3   | 0     | 0   | CS  |
| 2016-04-09 | Premier League | A Swansea City         | 0-1   | L   | 90   | 2   | 1-0       | 85.7   | 1     | 0   |     |
| 2016-04-16 | Premier League | H Manchester City      | 0-3   | L   | 90   | 1   | 1-0       | 84.8   | 1     | 0   |     |
| 2016-04-23 | Premier League | A Bournemouth          | 4-1   | W   | 90   | 4   | 2-0       | 89.7   | 1     | 0   |     |
| 2016-05-02 | Premier League | H Tottenham Hotspur    | 2-2   | D   | 90   | 1   | 2-1       | 68.2   | 4     | 0   |     |
| 2016-05-07 | Premier League | A Sunderland           | 2-3   | L   | 67   | 0   | 1-0       | 86.5   | 1     | 0   |     |
| 2016-05-15 | Premier League | H Leicester City       | 1-1   | D   | 59   | 1   | 3-0       | 88.2   | 0     | 0   |     |
| 2018-06-17 | Other          | A Costa Rica           | 1-0   | W   | 90   | 1   | 0-2       | 72.1   | 1     | 0   | CS  |
| 2018-06-22 | Other          | H Switzerland          | 1-2   | L   | 90   | 2   | 1-1       | 78.0   | 1     | 0   |     |

### Branislav Ivanović: season-by-season

```rust

// ---- Branislav Ivanović: season-by-season defensive record ----
let pname = "Branislav Ivanović";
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
Philipp Lahm -> player_id 16423
Ashley Cole -> player_id 16459
Gary Neville -> player_id 16639
Andrea Barzagli -> player_id 14667
Fabio Cannavaro -> player_id 13610
Giorgio Chiellini -> player_id 14665
Leonardo Bonucci -> player_id 14661
player-match rows for the three players: 1577
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 1409 | bench-listed rows skipped: 168 | unresolved matches: 0
  Carles Puyol i Saforcada: 0 appearances
  Gerard Piqué Bernabéu: 0 appearances
  Javier Aldemar Zanetti: 0 appearances
  Mats Hummels: 11 appearances
  Jordi Alba Ramos: 0 appearances
  Daniel Alves da Silva: 0 appearances
  Javier Alejandro Mascherano: 0 appearances
  Kolo Habib Touré: 0 appearances
  Branislav Ivanović: 35 appearances
  Philipp Lahm: 5 appearances
  Ashley Cole: 33 appearances
  Gary Neville: 3 appearances
  Andrea Barzagli: 33 appearances
  Fabio Cannavaro: 3 appearances
  Giorgio Chiellini: 31 appearances
  Leonardo Bonucci: 46 appearances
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
| Philipp Lahm       | 5    | 5   | 1     | 0       | 0.20    | 1.2               | 2.0           | 62.5       | 87.4       | 78.0       | 0.60      | 0.0         | 2            | 4   |

| date       | competition    | opponent               | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | -------------- | ---------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2015-08-08 | Premier League | H Swansea City         | 2-2   | D   | 90   | 1   | 2-0       | 73.2   | 2     | 0   |     |
| 2015-08-16 | Premier League | A Manchester City      | 0-3   | L   | 90   | 1   | 5-0       | 76.1   | 1     | 0   |     |
| 2015-08-23 | Premier League | A West Bromwich Albion | 3-2   | W   | 90   | 0   | 0-0       | 78.9   | 2     | 0   |     |
| 2015-08-29 | Premier League | H Crystal Palace       | 1-2   | L   | 90   | 0   | 1-2       | 85.9   | 0     | 0   |     |
| 2015-09-12 | Premier League | A Everton              | 1-3   | L   | 90   | 1   | 1-1       | 78.1   | 2     | 0   |     |
| 2015-09-19 | Premier League | H Arsenal              | 2-0   | W   | 90   | 1   | 1-1       | 80.4   | 4     | 0   | CS  |
| 2015-09-26 | Premier League | A Newcastle United     | 2-2   | D   | 90   | 1   | 3-2       | 77.0   | 3     | 0   |     |
| 2015-10-03 | Premier League | H Southampton          | 1-3   | L   | 90   | 1   | 0-1       | 87.5   | 1     | 0   |     |
| 2015-11-21 | Premier League | H Norwich City         | 1-0   | W   | 90   | 1   | 1-1       | 77.3   | 0     | 0   | CS  |
| 2015-11-29 | Premier League | A Tottenham Hotspur    | 0-0   | D   | 90   | 1   | 0-0       | 67.3   | 1     | 0   | CS  |
| 2015-12-05 | Premier League | H Bournemouth          | 0-1   | L   | 83   | 1   | 4-0       | 75.0   | 0     | 0   |     |
| 2015-12-14 | Premier League | A Leicester City       | 1-2   | L   | 52   | 2   | 2-0       | 80.0   | 0     | 0   |     |
| 2015-12-19 | Premier League | H Sunderland           | 3-1   | W   | 90   | 2   | 1-1       | 90.7   | 2     | 0   |     |
| 2015-12-26 | Premier League | H Watford              | 2-2   | D   | 90   | 0   | 0-0       | 88.6   | 0     | 0   |     |
| 2015-12-28 | Premier League | A Manchester United    | 0-0   | D   | 90   | 1   | 2-4       | 81.6   | 1     | 0   | CS  |
| 2016-01-03 | Premier League | A Crystal Palace       | 3-0   | W   | 90   | 1   | 1-0       | 78.6   | 1     | 0   | CS  |
| 2016-01-13 | Premier League | H West Bromwich Albion | 2-2   | D   | 90   | 3   | 1-2       | 82.0   | 1     | 0   |     |
| 2016-01-16 | Premier League | H Everton              | 3-3   | D   | 90   | 1   | 2-1       | 87.8   | 1     | 0   |     |
| 2016-01-24 | Premier League | A Arsenal              | 1-0   | W   | 90   | 3   | 1-0       | 90.9   | 2     | 0   | CS  |
| 2016-02-03 | Premier League | A Watford              | 0-0   | D   | 90   | 2   | 2-1       | 73.3   | 2     | 0   | CS  |
| 2016-02-07 | Premier League | H Manchester United    | 1-1   | D   | 90   | 3   | 4-5       | 66.7   | 1     | 0   |     |
| 2016-02-13 | Premier League | H Newcastle United     | 5-1   | W   | 39   | 1   | 0-0       | 87.5   | 1     | 0   |     |
| 2016-02-27 | Premier League | A Southampton          | 2-1   | W   | 90   | 2   | 1-0       | 93.9   | 2     | 0   |     |
| 2016-03-01 | Premier League | A Norwich City         | 2-1   | W   | 90   | 1   | 0-2       | 84.8   | 0     | 0   |     |
| 2016-03-05 | Premier League | H Stoke City           | 1-1   | D   | 90   | 1   | 1-1       | 88.5   | 0     | 0   |     |
| 2016-03-19 | Premier League | H West Ham United      | 2-2   | D   | 90   | 2   | 1-0       | 71.7   | 1     | 0   |     |
| 2016-04-02 | Premier League | A Aston Villa          | 4-0   | W   | 90   | 1   | 0-0       | 91.3   | 0     | 0   | CS  |
| 2016-04-09 | Premier League | A Swansea City         | 0-1   | L   | 90   | 2   | 1-0       | 85.7   | 1     | 0   |     |
| 2016-04-16 | Premier League | H Manchester City      | 0-3   | L   | 90   | 1   | 1-0       | 84.8   | 1     | 0   |     |
| 2016-04-23 | Premier League | A Bournemouth          | 4-1   | W   | 90   | 4   | 2-0       | 89.7   | 1     | 0   |     |
| 2016-05-02 | Premier League | H Tottenham Hotspur    | 2-2   | D   | 90   | 1   | 2-1       | 68.2   | 4     | 0   |     |
| 2016-05-07 | Premier League | A Sunderland           | 2-3   | L   | 67   | 0   | 1-0       | 86.5   | 1     | 0   |     |
| 2016-05-15 | Premier League | H Leicester City       | 1-1   | D   | 59   | 1   | 3-0       | 88.2   | 0     | 0   |     |
| 2018-06-17 | Other          | A Costa Rica           | 1-0   | W   | 90   | 1   | 0-2       | 72.1   | 1     | 0   | CS  |
| 2018-06-22 | Other          | H Switzerland          | 1-2   | L   | 90   | 2   | 1-1       | 78.0   | 1     | 0   |     |

| season | competition    | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | -------------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2015   | Premier League | 33   | 31  | 1.4     | 1.5           | 64.4       | 81.3       | 50.1       | 1.24      | 8   | 46  |
| 2018   | Other          | 2    | 2   | 1.5     | 0.5           | 25.0       | 74.5       | 51.0       | 1.00      | 1   | 2   |

### Branislav Ivanović: competitions

```rust

// ---- Branislav Ivanović: output by competition ----
let pname = "Branislav Ivanović";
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
Philipp Lahm -> player_id 16423
Ashley Cole -> player_id 16459
Gary Neville -> player_id 16639
Andrea Barzagli -> player_id 14667
Fabio Cannavaro -> player_id 13610
Giorgio Chiellini -> player_id 14665
Leonardo Bonucci -> player_id 14661
player-match rows for the three players: 1577
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 1409 | bench-listed rows skipped: 168 | unresolved matches: 0
  Carles Puyol i Saforcada: 0 appearances
  Gerard Piqué Bernabéu: 0 appearances
  Javier Aldemar Zanetti: 0 appearances
  Mats Hummels: 11 appearances
  Jordi Alba Ramos: 0 appearances
  Daniel Alves da Silva: 0 appearances
  Javier Alejandro Mascherano: 0 appearances
  Kolo Habib Touré: 0 appearances
  Branislav Ivanović: 35 appearances
  Philipp Lahm: 5 appearances
  Ashley Cole: 33 appearances
  Gary Neville: 3 appearances
  Andrea Barzagli: 33 appearances
  Fabio Cannavaro: 3 appearances
  Giorgio Chiellini: 31 appearances
  Leonardo Bonucci: 46 appearances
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
| Philipp Lahm       | 5    | 5   | 1     | 0       | 0.20    | 1.2               | 2.0           | 62.5       | 87.4       | 78.0       | 0.60      | 0.0         | 2            | 4   |

| date       | competition    | opponent               | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | -------------- | ---------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2015-08-08 | Premier League | H Swansea City         | 2-2   | D   | 90   | 1   | 2-0       | 73.2   | 2     | 0   |     |
| 2015-08-16 | Premier League | A Manchester City      | 0-3   | L   | 90   | 1   | 5-0       | 76.1   | 1     | 0   |     |
| 2015-08-23 | Premier League | A West Bromwich Albion | 3-2   | W   | 90   | 0   | 0-0       | 78.9   | 2     | 0   |     |
| 2015-08-29 | Premier League | H Crystal Palace       | 1-2   | L   | 90   | 0   | 1-2       | 85.9   | 0     | 0   |     |
| 2015-09-12 | Premier League | A Everton              | 1-3   | L   | 90   | 1   | 1-1       | 78.1   | 2     | 0   |     |
| 2015-09-19 | Premier League | H Arsenal              | 2-0   | W   | 90   | 1   | 1-1       | 80.4   | 4     | 0   | CS  |
| 2015-09-26 | Premier League | A Newcastle United     | 2-2   | D   | 90   | 1   | 3-2       | 77.0   | 3     | 0   |     |
| 2015-10-03 | Premier League | H Southampton          | 1-3   | L   | 90   | 1   | 0-1       | 87.5   | 1     | 0   |     |
| 2015-11-21 | Premier League | H Norwich City         | 1-0   | W   | 90   | 1   | 1-1       | 77.3   | 0     | 0   | CS  |
| 2015-11-29 | Premier League | A Tottenham Hotspur    | 0-0   | D   | 90   | 1   | 0-0       | 67.3   | 1     | 0   | CS  |
| 2015-12-05 | Premier League | H Bournemouth          | 0-1   | L   | 83   | 1   | 4-0       | 75.0   | 0     | 0   |     |
| 2015-12-14 | Premier League | A Leicester City       | 1-2   | L   | 52   | 2   | 2-0       | 80.0   | 0     | 0   |     |
| 2015-12-19 | Premier League | H Sunderland           | 3-1   | W   | 90   | 2   | 1-1       | 90.7   | 2     | 0   |     |
| 2015-12-26 | Premier League | H Watford              | 2-2   | D   | 90   | 0   | 0-0       | 88.6   | 0     | 0   |     |
| 2015-12-28 | Premier League | A Manchester United    | 0-0   | D   | 90   | 1   | 2-4       | 81.6   | 1     | 0   | CS  |
| 2016-01-03 | Premier League | A Crystal Palace       | 3-0   | W   | 90   | 1   | 1-0       | 78.6   | 1     | 0   | CS  |
| 2016-01-13 | Premier League | H West Bromwich Albion | 2-2   | D   | 90   | 3   | 1-2       | 82.0   | 1     | 0   |     |
| 2016-01-16 | Premier League | H Everton              | 3-3   | D   | 90   | 1   | 2-1       | 87.8   | 1     | 0   |     |
| 2016-01-24 | Premier League | A Arsenal              | 1-0   | W   | 90   | 3   | 1-0       | 90.9   | 2     | 0   | CS  |
| 2016-02-03 | Premier League | A Watford              | 0-0   | D   | 90   | 2   | 2-1       | 73.3   | 2     | 0   | CS  |
| 2016-02-07 | Premier League | H Manchester United    | 1-1   | D   | 90   | 3   | 4-5       | 66.7   | 1     | 0   |     |
| 2016-02-13 | Premier League | H Newcastle United     | 5-1   | W   | 39   | 1   | 0-0       | 87.5   | 1     | 0   |     |
| 2016-02-27 | Premier League | A Southampton          | 2-1   | W   | 90   | 2   | 1-0       | 93.9   | 2     | 0   |     |
| 2016-03-01 | Premier League | A Norwich City         | 2-1   | W   | 90   | 1   | 0-2       | 84.8   | 0     | 0   |     |
| 2016-03-05 | Premier League | H Stoke City           | 1-1   | D   | 90   | 1   | 1-1       | 88.5   | 0     | 0   |     |
| 2016-03-19 | Premier League | H West Ham United      | 2-2   | D   | 90   | 2   | 1-0       | 71.7   | 1     | 0   |     |
| 2016-04-02 | Premier League | A Aston Villa          | 4-0   | W   | 90   | 1   | 0-0       | 91.3   | 0     | 0   | CS  |
| 2016-04-09 | Premier League | A Swansea City         | 0-1   | L   | 90   | 2   | 1-0       | 85.7   | 1     | 0   |     |
| 2016-04-16 | Premier League | H Manchester City      | 0-3   | L   | 90   | 1   | 1-0       | 84.8   | 1     | 0   |     |
| 2016-04-23 | Premier League | A Bournemouth          | 4-1   | W   | 90   | 4   | 2-0       | 89.7   | 1     | 0   |     |
| 2016-05-02 | Premier League | H Tottenham Hotspur    | 2-2   | D   | 90   | 1   | 2-1       | 68.2   | 4     | 0   |     |
| 2016-05-07 | Premier League | A Sunderland           | 2-3   | L   | 67   | 0   | 1-0       | 86.5   | 1     | 0   |     |
| 2016-05-15 | Premier League | H Leicester City       | 1-1   | D   | 59   | 1   | 3-0       | 88.2   | 0     | 0   |     |
| 2018-06-17 | Other          | A Costa Rica           | 1-0   | W   | 90   | 1   | 0-2       | 72.1   | 1     | 0   | CS  |
| 2018-06-22 | Other          | H Switzerland          | 1-2   | L   | 90   | 2   | 1-1       | 78.0   | 1     | 0   |     |

| season | competition    | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | -------------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2015   | Premier League | 33   | 31  | 1.4     | 1.5           | 64.4       | 81.3       | 50.1       | 1.24      | 8   | 46  |
| 2018   | Other          | 2    | 2   | 1.5     | 0.5           | 25.0       | 74.5       | 51.0       | 1.00      | 1   | 2   |

| competition    | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| -------------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Other          | 2    | 2   | 1.5     | 0.5           | 25.0       | 74.5       | 1   | 2   |
| Premier League | 33   | 31  | 1.4     | 1.5           | 64.4       | 81.3       | 8   | 46  |

### Branislav Ivanović: clubs

```rust

// ---- Branislav Ivanović: clubs ----
let pname = "Branislav Ivanović";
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
Philipp Lahm -> player_id 16423
Ashley Cole -> player_id 16459
Gary Neville -> player_id 16639
Andrea Barzagli -> player_id 14667
Fabio Cannavaro -> player_id 13610
Giorgio Chiellini -> player_id 14665
Leonardo Bonucci -> player_id 14661
player-match rows for the three players: 1577
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 1409 | bench-listed rows skipped: 168 | unresolved matches: 0
  Carles Puyol i Saforcada: 0 appearances
  Gerard Piqué Bernabéu: 0 appearances
  Javier Aldemar Zanetti: 0 appearances
  Mats Hummels: 11 appearances
  Jordi Alba Ramos: 0 appearances
  Daniel Alves da Silva: 0 appearances
  Javier Alejandro Mascherano: 0 appearances
  Kolo Habib Touré: 0 appearances
  Branislav Ivanović: 35 appearances
  Philipp Lahm: 5 appearances
  Ashley Cole: 33 appearances
  Gary Neville: 3 appearances
  Andrea Barzagli: 33 appearances
  Fabio Cannavaro: 3 appearances
  Giorgio Chiellini: 31 appearances
  Leonardo Bonucci: 46 appearances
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
| Philipp Lahm       | 5    | 5   | 1     | 0       | 0.20    | 1.2               | 2.0           | 62.5       | 87.4       | 78.0       | 0.60      | 0.0         | 2            | 4   |

| date       | competition    | opponent               | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | -------------- | ---------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2015-08-08 | Premier League | H Swansea City         | 2-2   | D   | 90   | 1   | 2-0       | 73.2   | 2     | 0   |     |
| 2015-08-16 | Premier League | A Manchester City      | 0-3   | L   | 90   | 1   | 5-0       | 76.1   | 1     | 0   |     |
| 2015-08-23 | Premier League | A West Bromwich Albion | 3-2   | W   | 90   | 0   | 0-0       | 78.9   | 2     | 0   |     |
| 2015-08-29 | Premier League | H Crystal Palace       | 1-2   | L   | 90   | 0   | 1-2       | 85.9   | 0     | 0   |     |
| 2015-09-12 | Premier League | A Everton              | 1-3   | L   | 90   | 1   | 1-1       | 78.1   | 2     | 0   |     |
| 2015-09-19 | Premier League | H Arsenal              | 2-0   | W   | 90   | 1   | 1-1       | 80.4   | 4     | 0   | CS  |
| 2015-09-26 | Premier League | A Newcastle United     | 2-2   | D   | 90   | 1   | 3-2       | 77.0   | 3     | 0   |     |
| 2015-10-03 | Premier League | H Southampton          | 1-3   | L   | 90   | 1   | 0-1       | 87.5   | 1     | 0   |     |
| 2015-11-21 | Premier League | H Norwich City         | 1-0   | W   | 90   | 1   | 1-1       | 77.3   | 0     | 0   | CS  |
| 2015-11-29 | Premier League | A Tottenham Hotspur    | 0-0   | D   | 90   | 1   | 0-0       | 67.3   | 1     | 0   | CS  |
| 2015-12-05 | Premier League | H Bournemouth          | 0-1   | L   | 83   | 1   | 4-0       | 75.0   | 0     | 0   |     |
| 2015-12-14 | Premier League | A Leicester City       | 1-2   | L   | 52   | 2   | 2-0       | 80.0   | 0     | 0   |     |
| 2015-12-19 | Premier League | H Sunderland           | 3-1   | W   | 90   | 2   | 1-1       | 90.7   | 2     | 0   |     |
| 2015-12-26 | Premier League | H Watford              | 2-2   | D   | 90   | 0   | 0-0       | 88.6   | 0     | 0   |     |
| 2015-12-28 | Premier League | A Manchester United    | 0-0   | D   | 90   | 1   | 2-4       | 81.6   | 1     | 0   | CS  |
| 2016-01-03 | Premier League | A Crystal Palace       | 3-0   | W   | 90   | 1   | 1-0       | 78.6   | 1     | 0   | CS  |
| 2016-01-13 | Premier League | H West Bromwich Albion | 2-2   | D   | 90   | 3   | 1-2       | 82.0   | 1     | 0   |     |
| 2016-01-16 | Premier League | H Everton              | 3-3   | D   | 90   | 1   | 2-1       | 87.8   | 1     | 0   |     |
| 2016-01-24 | Premier League | A Arsenal              | 1-0   | W   | 90   | 3   | 1-0       | 90.9   | 2     | 0   | CS  |
| 2016-02-03 | Premier League | A Watford              | 0-0   | D   | 90   | 2   | 2-1       | 73.3   | 2     | 0   | CS  |
| 2016-02-07 | Premier League | H Manchester United    | 1-1   | D   | 90   | 3   | 4-5       | 66.7   | 1     | 0   |     |
| 2016-02-13 | Premier League | H Newcastle United     | 5-1   | W   | 39   | 1   | 0-0       | 87.5   | 1     | 0   |     |
| 2016-02-27 | Premier League | A Southampton          | 2-1   | W   | 90   | 2   | 1-0       | 93.9   | 2     | 0   |     |
| 2016-03-01 | Premier League | A Norwich City         | 2-1   | W   | 90   | 1   | 0-2       | 84.8   | 0     | 0   |     |
| 2016-03-05 | Premier League | H Stoke City           | 1-1   | D   | 90   | 1   | 1-1       | 88.5   | 0     | 0   |     |
| 2016-03-19 | Premier League | H West Ham United      | 2-2   | D   | 90   | 2   | 1-0       | 71.7   | 1     | 0   |     |
| 2016-04-02 | Premier League | A Aston Villa          | 4-0   | W   | 90   | 1   | 0-0       | 91.3   | 0     | 0   | CS  |
| 2016-04-09 | Premier League | A Swansea City         | 0-1   | L   | 90   | 2   | 1-0       | 85.7   | 1     | 0   |     |
| 2016-04-16 | Premier League | H Manchester City      | 0-3   | L   | 90   | 1   | 1-0       | 84.8   | 1     | 0   |     |
| 2016-04-23 | Premier League | A Bournemouth          | 4-1   | W   | 90   | 4   | 2-0       | 89.7   | 1     | 0   |     |
| 2016-05-02 | Premier League | H Tottenham Hotspur    | 2-2   | D   | 90   | 1   | 2-1       | 68.2   | 4     | 0   |     |
| 2016-05-07 | Premier League | A Sunderland           | 2-3   | L   | 67   | 0   | 1-0       | 86.5   | 1     | 0   |     |
| 2016-05-15 | Premier League | H Leicester City       | 1-1   | D   | 59   | 1   | 3-0       | 88.2   | 0     | 0   |     |
| 2018-06-17 | Other          | A Costa Rica           | 1-0   | W   | 90   | 1   | 0-2       | 72.1   | 1     | 0   | CS  |
| 2018-06-22 | Other          | H Switzerland          | 1-2   | L   | 90   | 2   | 1-1       | 78.0   | 1     | 0   |     |

| season | competition    | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | -------------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2015   | Premier League | 33   | 31  | 1.4     | 1.5           | 64.4       | 81.3       | 50.1       | 1.24      | 8   | 46  |
| 2018   | Other          | 2    | 2   | 1.5     | 0.5           | 25.0       | 74.5       | 51.0       | 1.00      | 1   | 2   |

| competition    | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| -------------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Other          | 2    | 2   | 1.5     | 0.5           | 25.0       | 74.5       | 1   | 2   |
| Premier League | 33   | 31  | 1.4     | 1.5           | 64.4       | 81.3       | 8   | 46  |

| club    | apps | 90s | INT /90 | duels won /90 | pass acc % | CS  |
| ------- | ---- | --- | ------- | ------------- | ---------- | --- |
| Chelsea | 33   | 31  | 1.4     | 1.5           | 81.3       | 8   |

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
Philipp Lahm -> player_id 16423
Ashley Cole -> player_id 16459
Gary Neville -> player_id 16639
Andrea Barzagli -> player_id 14667
Fabio Cannavaro -> player_id 13610
Giorgio Chiellini -> player_id 14665
Leonardo Bonucci -> player_id 14661
player-match rows for the three players: 1577
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 1409 | bench-listed rows skipped: 168 | unresolved matches: 0
  Carles Puyol i Saforcada: 0 appearances
  Gerard Piqué Bernabéu: 0 appearances
  Javier Aldemar Zanetti: 0 appearances
  Mats Hummels: 11 appearances
  Jordi Alba Ramos: 0 appearances
  Daniel Alves da Silva: 0 appearances
  Javier Alejandro Mascherano: 0 appearances
  Kolo Habib Touré: 0 appearances
  Branislav Ivanović: 35 appearances
  Philipp Lahm: 5 appearances
  Ashley Cole: 33 appearances
  Gary Neville: 3 appearances
  Andrea Barzagli: 33 appearances
  Fabio Cannavaro: 3 appearances
  Giorgio Chiellini: 31 appearances
  Leonardo Bonucci: 46 appearances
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
| Philipp Lahm       | 5    | 5   | 1     | 0       | 0.20    | 1.2               | 2.0           | 62.5       | 87.4       | 78.0       | 0.60      | 0.0         | 2            | 4   |

| date       | competition    | opponent               | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | -------------- | ---------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2015-08-08 | Premier League | H Swansea City         | 2-2   | D   | 90   | 1   | 2-0       | 73.2   | 2     | 0   |     |
| 2015-08-16 | Premier League | A Manchester City      | 0-3   | L   | 90   | 1   | 5-0       | 76.1   | 1     | 0   |     |
| 2015-08-23 | Premier League | A West Bromwich Albion | 3-2   | W   | 90   | 0   | 0-0       | 78.9   | 2     | 0   |     |
| 2015-08-29 | Premier League | H Crystal Palace       | 1-2   | L   | 90   | 0   | 1-2       | 85.9   | 0     | 0   |     |
| 2015-09-12 | Premier League | A Everton              | 1-3   | L   | 90   | 1   | 1-1       | 78.1   | 2     | 0   |     |
| 2015-09-19 | Premier League | H Arsenal              | 2-0   | W   | 90   | 1   | 1-1       | 80.4   | 4     | 0   | CS  |
| 2015-09-26 | Premier League | A Newcastle United     | 2-2   | D   | 90   | 1   | 3-2       | 77.0   | 3     | 0   |     |
| 2015-10-03 | Premier League | H Southampton          | 1-3   | L   | 90   | 1   | 0-1       | 87.5   | 1     | 0   |     |
| 2015-11-21 | Premier League | H Norwich City         | 1-0   | W   | 90   | 1   | 1-1       | 77.3   | 0     | 0   | CS  |
| 2015-11-29 | Premier League | A Tottenham Hotspur    | 0-0   | D   | 90   | 1   | 0-0       | 67.3   | 1     | 0   | CS  |
| 2015-12-05 | Premier League | H Bournemouth          | 0-1   | L   | 83   | 1   | 4-0       | 75.0   | 0     | 0   |     |
| 2015-12-14 | Premier League | A Leicester City       | 1-2   | L   | 52   | 2   | 2-0       | 80.0   | 0     | 0   |     |
| 2015-12-19 | Premier League | H Sunderland           | 3-1   | W   | 90   | 2   | 1-1       | 90.7   | 2     | 0   |     |
| 2015-12-26 | Premier League | H Watford              | 2-2   | D   | 90   | 0   | 0-0       | 88.6   | 0     | 0   |     |
| 2015-12-28 | Premier League | A Manchester United    | 0-0   | D   | 90   | 1   | 2-4       | 81.6   | 1     | 0   | CS  |
| 2016-01-03 | Premier League | A Crystal Palace       | 3-0   | W   | 90   | 1   | 1-0       | 78.6   | 1     | 0   | CS  |
| 2016-01-13 | Premier League | H West Bromwich Albion | 2-2   | D   | 90   | 3   | 1-2       | 82.0   | 1     | 0   |     |
| 2016-01-16 | Premier League | H Everton              | 3-3   | D   | 90   | 1   | 2-1       | 87.8   | 1     | 0   |     |
| 2016-01-24 | Premier League | A Arsenal              | 1-0   | W   | 90   | 3   | 1-0       | 90.9   | 2     | 0   | CS  |
| 2016-02-03 | Premier League | A Watford              | 0-0   | D   | 90   | 2   | 2-1       | 73.3   | 2     | 0   | CS  |
| 2016-02-07 | Premier League | H Manchester United    | 1-1   | D   | 90   | 3   | 4-5       | 66.7   | 1     | 0   |     |
| 2016-02-13 | Premier League | H Newcastle United     | 5-1   | W   | 39   | 1   | 0-0       | 87.5   | 1     | 0   |     |
| 2016-02-27 | Premier League | A Southampton          | 2-1   | W   | 90   | 2   | 1-0       | 93.9   | 2     | 0   |     |
| 2016-03-01 | Premier League | A Norwich City         | 2-1   | W   | 90   | 1   | 0-2       | 84.8   | 0     | 0   |     |
| 2016-03-05 | Premier League | H Stoke City           | 1-1   | D   | 90   | 1   | 1-1       | 88.5   | 0     | 0   |     |
| 2016-03-19 | Premier League | H West Ham United      | 2-2   | D   | 90   | 2   | 1-0       | 71.7   | 1     | 0   |     |
| 2016-04-02 | Premier League | A Aston Villa          | 4-0   | W   | 90   | 1   | 0-0       | 91.3   | 0     | 0   | CS  |
| 2016-04-09 | Premier League | A Swansea City         | 0-1   | L   | 90   | 2   | 1-0       | 85.7   | 1     | 0   |     |
| 2016-04-16 | Premier League | H Manchester City      | 0-3   | L   | 90   | 1   | 1-0       | 84.8   | 1     | 0   |     |
| 2016-04-23 | Premier League | A Bournemouth          | 4-1   | W   | 90   | 4   | 2-0       | 89.7   | 1     | 0   |     |
| 2016-05-02 | Premier League | H Tottenham Hotspur    | 2-2   | D   | 90   | 1   | 2-1       | 68.2   | 4     | 0   |     |
| 2016-05-07 | Premier League | A Sunderland           | 2-3   | L   | 67   | 0   | 1-0       | 86.5   | 1     | 0   |     |
| 2016-05-15 | Premier League | H Leicester City       | 1-1   | D   | 59   | 1   | 3-0       | 88.2   | 0     | 0   |     |
| 2018-06-17 | Other          | A Costa Rica           | 1-0   | W   | 90   | 1   | 0-2       | 72.1   | 1     | 0   | CS  |
| 2018-06-22 | Other          | H Switzerland          | 1-2   | L   | 90   | 2   | 1-1       | 78.0   | 1     | 0   |     |

| season | competition    | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | -------------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2015   | Premier League | 33   | 31  | 1.4     | 1.5           | 64.4       | 81.3       | 50.1       | 1.24      | 8   | 46  |
| 2018   | Other          | 2    | 2   | 1.5     | 0.5           | 25.0       | 74.5       | 51.0       | 1.00      | 1   | 2   |

| competition    | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| -------------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Other          | 2    | 2   | 1.5     | 0.5           | 25.0       | 74.5       | 1   | 2   |
| Premier League | 33   | 31  | 1.4     | 1.5           | 64.4       | 81.3       | 8   | 46  |

| club    | apps | 90s | INT /90 | duels won /90 | pass acc % | CS  |
| ------- | ---- | --- | ------- | ------------- | ---------- | --- |
| Chelsea | 33   | 31  | 1.4     | 1.5           | 81.3       | 8   |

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
| Philipp Lahm       | 5    | 5   | 1.2     | 2.0           | 62.5       | 87.4       | 78.0       | 0.60      | 0.0         | 2   | 4   |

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
Philipp Lahm -> player_id 16423
Ashley Cole -> player_id 16459
Gary Neville -> player_id 16639
Andrea Barzagli -> player_id 14667
Fabio Cannavaro -> player_id 13610
Giorgio Chiellini -> player_id 14665
Leonardo Bonucci -> player_id 14661
player-match rows for the three players: 1577
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 1409 | bench-listed rows skipped: 168 | unresolved matches: 0
  Carles Puyol i Saforcada: 0 appearances
  Gerard Piqué Bernabéu: 0 appearances
  Javier Aldemar Zanetti: 0 appearances
  Mats Hummels: 11 appearances
  Jordi Alba Ramos: 0 appearances
  Daniel Alves da Silva: 0 appearances
  Javier Alejandro Mascherano: 0 appearances
  Kolo Habib Touré: 0 appearances
  Branislav Ivanović: 35 appearances
  Philipp Lahm: 5 appearances
  Ashley Cole: 33 appearances
  Gary Neville: 3 appearances
  Andrea Barzagli: 33 appearances
  Fabio Cannavaro: 3 appearances
  Giorgio Chiellini: 31 appearances
  Leonardo Bonucci: 46 appearances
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
| Philipp Lahm       | 5    | 5   | 1     | 0       | 0.20    | 1.2               | 2.0           | 62.5       | 87.4       | 78.0       | 0.60      | 0.0         | 2            | 4   |

| date       | competition    | opponent               | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | -------------- | ---------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2015-08-08 | Premier League | H Swansea City         | 2-2   | D   | 90   | 1   | 2-0       | 73.2   | 2     | 0   |     |
| 2015-08-16 | Premier League | A Manchester City      | 0-3   | L   | 90   | 1   | 5-0       | 76.1   | 1     | 0   |     |
| 2015-08-23 | Premier League | A West Bromwich Albion | 3-2   | W   | 90   | 0   | 0-0       | 78.9   | 2     | 0   |     |
| 2015-08-29 | Premier League | H Crystal Palace       | 1-2   | L   | 90   | 0   | 1-2       | 85.9   | 0     | 0   |     |
| 2015-09-12 | Premier League | A Everton              | 1-3   | L   | 90   | 1   | 1-1       | 78.1   | 2     | 0   |     |
| 2015-09-19 | Premier League | H Arsenal              | 2-0   | W   | 90   | 1   | 1-1       | 80.4   | 4     | 0   | CS  |
| 2015-09-26 | Premier League | A Newcastle United     | 2-2   | D   | 90   | 1   | 3-2       | 77.0   | 3     | 0   |     |
| 2015-10-03 | Premier League | H Southampton          | 1-3   | L   | 90   | 1   | 0-1       | 87.5   | 1     | 0   |     |
| 2015-11-21 | Premier League | H Norwich City         | 1-0   | W   | 90   | 1   | 1-1       | 77.3   | 0     | 0   | CS  |
| 2015-11-29 | Premier League | A Tottenham Hotspur    | 0-0   | D   | 90   | 1   | 0-0       | 67.3   | 1     | 0   | CS  |
| 2015-12-05 | Premier League | H Bournemouth          | 0-1   | L   | 83   | 1   | 4-0       | 75.0   | 0     | 0   |     |
| 2015-12-14 | Premier League | A Leicester City       | 1-2   | L   | 52   | 2   | 2-0       | 80.0   | 0     | 0   |     |
| 2015-12-19 | Premier League | H Sunderland           | 3-1   | W   | 90   | 2   | 1-1       | 90.7   | 2     | 0   |     |
| 2015-12-26 | Premier League | H Watford              | 2-2   | D   | 90   | 0   | 0-0       | 88.6   | 0     | 0   |     |
| 2015-12-28 | Premier League | A Manchester United    | 0-0   | D   | 90   | 1   | 2-4       | 81.6   | 1     | 0   | CS  |
| 2016-01-03 | Premier League | A Crystal Palace       | 3-0   | W   | 90   | 1   | 1-0       | 78.6   | 1     | 0   | CS  |
| 2016-01-13 | Premier League | H West Bromwich Albion | 2-2   | D   | 90   | 3   | 1-2       | 82.0   | 1     | 0   |     |
| 2016-01-16 | Premier League | H Everton              | 3-3   | D   | 90   | 1   | 2-1       | 87.8   | 1     | 0   |     |
| 2016-01-24 | Premier League | A Arsenal              | 1-0   | W   | 90   | 3   | 1-0       | 90.9   | 2     | 0   | CS  |
| 2016-02-03 | Premier League | A Watford              | 0-0   | D   | 90   | 2   | 2-1       | 73.3   | 2     | 0   | CS  |
| 2016-02-07 | Premier League | H Manchester United    | 1-1   | D   | 90   | 3   | 4-5       | 66.7   | 1     | 0   |     |
| 2016-02-13 | Premier League | H Newcastle United     | 5-1   | W   | 39   | 1   | 0-0       | 87.5   | 1     | 0   |     |
| 2016-02-27 | Premier League | A Southampton          | 2-1   | W   | 90   | 2   | 1-0       | 93.9   | 2     | 0   |     |
| 2016-03-01 | Premier League | A Norwich City         | 2-1   | W   | 90   | 1   | 0-2       | 84.8   | 0     | 0   |     |
| 2016-03-05 | Premier League | H Stoke City           | 1-1   | D   | 90   | 1   | 1-1       | 88.5   | 0     | 0   |     |
| 2016-03-19 | Premier League | H West Ham United      | 2-2   | D   | 90   | 2   | 1-0       | 71.7   | 1     | 0   |     |
| 2016-04-02 | Premier League | A Aston Villa          | 4-0   | W   | 90   | 1   | 0-0       | 91.3   | 0     | 0   | CS  |
| 2016-04-09 | Premier League | A Swansea City         | 0-1   | L   | 90   | 2   | 1-0       | 85.7   | 1     | 0   |     |
| 2016-04-16 | Premier League | H Manchester City      | 0-3   | L   | 90   | 1   | 1-0       | 84.8   | 1     | 0   |     |
| 2016-04-23 | Premier League | A Bournemouth          | 4-1   | W   | 90   | 4   | 2-0       | 89.7   | 1     | 0   |     |
| 2016-05-02 | Premier League | H Tottenham Hotspur    | 2-2   | D   | 90   | 1   | 2-1       | 68.2   | 4     | 0   |     |
| 2016-05-07 | Premier League | A Sunderland           | 2-3   | L   | 67   | 0   | 1-0       | 86.5   | 1     | 0   |     |
| 2016-05-15 | Premier League | H Leicester City       | 1-1   | D   | 59   | 1   | 3-0       | 88.2   | 0     | 0   |     |
| 2018-06-17 | Other          | A Costa Rica           | 1-0   | W   | 90   | 1   | 0-2       | 72.1   | 1     | 0   | CS  |
| 2018-06-22 | Other          | H Switzerland          | 1-2   | L   | 90   | 2   | 1-1       | 78.0   | 1     | 0   |     |

| season | competition    | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | -------------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2015   | Premier League | 33   | 31  | 1.4     | 1.5           | 64.4       | 81.3       | 50.1       | 1.24      | 8   | 46  |
| 2018   | Other          | 2    | 2   | 1.5     | 0.5           | 25.0       | 74.5       | 51.0       | 1.00      | 1   | 2   |

| competition    | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| -------------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Other          | 2    | 2   | 1.5     | 0.5           | 25.0       | 74.5       | 1   | 2   |
| Premier League | 33   | 31  | 1.4     | 1.5           | 64.4       | 81.3       | 8   | 46  |

| club    | apps | 90s | INT /90 | duels won /90 | pass acc % | CS  |
| ------- | ---- | --- | ------- | ------------- | ---------- | --- |
| Chelsea | 33   | 31  | 1.4     | 1.5           | 81.3       | 8   |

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
| Philipp Lahm       | 5    | 5   | 1.2     | 2.0           | 62.5       | 87.4       | 78.0       | 0.60      | 0.0         | 2   | 4   |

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
| Philipp Lahm       | 5    | 3.20                | 2.33             | +0.87 |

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
Philipp Lahm -> player_id 16423
Ashley Cole -> player_id 16459
Gary Neville -> player_id 16639
Andrea Barzagli -> player_id 14667
Fabio Cannavaro -> player_id 13610
Giorgio Chiellini -> player_id 14665
Leonardo Bonucci -> player_id 14661
player-match rows for the three players: 1577
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 1409 | bench-listed rows skipped: 168 | unresolved matches: 0
  Carles Puyol i Saforcada: 0 appearances
  Gerard Piqué Bernabéu: 0 appearances
  Javier Aldemar Zanetti: 0 appearances
  Mats Hummels: 11 appearances
  Jordi Alba Ramos: 0 appearances
  Daniel Alves da Silva: 0 appearances
  Javier Alejandro Mascherano: 0 appearances
  Kolo Habib Touré: 0 appearances
  Branislav Ivanović: 35 appearances
  Philipp Lahm: 5 appearances
  Ashley Cole: 33 appearances
  Gary Neville: 3 appearances
  Andrea Barzagli: 33 appearances
  Fabio Cannavaro: 3 appearances
  Giorgio Chiellini: 31 appearances
  Leonardo Bonucci: 46 appearances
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
| Philipp Lahm       | 5    | 5   | 1     | 0       | 0.20    | 1.2               | 2.0           | 62.5       | 87.4       | 78.0       | 0.60      | 0.0         | 2            | 4   |

| date       | competition    | opponent               | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | -------------- | ---------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2015-08-08 | Premier League | H Swansea City         | 2-2   | D   | 90   | 1   | 2-0       | 73.2   | 2     | 0   |     |
| 2015-08-16 | Premier League | A Manchester City      | 0-3   | L   | 90   | 1   | 5-0       | 76.1   | 1     | 0   |     |
| 2015-08-23 | Premier League | A West Bromwich Albion | 3-2   | W   | 90   | 0   | 0-0       | 78.9   | 2     | 0   |     |
| 2015-08-29 | Premier League | H Crystal Palace       | 1-2   | L   | 90   | 0   | 1-2       | 85.9   | 0     | 0   |     |
| 2015-09-12 | Premier League | A Everton              | 1-3   | L   | 90   | 1   | 1-1       | 78.1   | 2     | 0   |     |
| 2015-09-19 | Premier League | H Arsenal              | 2-0   | W   | 90   | 1   | 1-1       | 80.4   | 4     | 0   | CS  |
| 2015-09-26 | Premier League | A Newcastle United     | 2-2   | D   | 90   | 1   | 3-2       | 77.0   | 3     | 0   |     |
| 2015-10-03 | Premier League | H Southampton          | 1-3   | L   | 90   | 1   | 0-1       | 87.5   | 1     | 0   |     |
| 2015-11-21 | Premier League | H Norwich City         | 1-0   | W   | 90   | 1   | 1-1       | 77.3   | 0     | 0   | CS  |
| 2015-11-29 | Premier League | A Tottenham Hotspur    | 0-0   | D   | 90   | 1   | 0-0       | 67.3   | 1     | 0   | CS  |
| 2015-12-05 | Premier League | H Bournemouth          | 0-1   | L   | 83   | 1   | 4-0       | 75.0   | 0     | 0   |     |
| 2015-12-14 | Premier League | A Leicester City       | 1-2   | L   | 52   | 2   | 2-0       | 80.0   | 0     | 0   |     |
| 2015-12-19 | Premier League | H Sunderland           | 3-1   | W   | 90   | 2   | 1-1       | 90.7   | 2     | 0   |     |
| 2015-12-26 | Premier League | H Watford              | 2-2   | D   | 90   | 0   | 0-0       | 88.6   | 0     | 0   |     |
| 2015-12-28 | Premier League | A Manchester United    | 0-0   | D   | 90   | 1   | 2-4       | 81.6   | 1     | 0   | CS  |
| 2016-01-03 | Premier League | A Crystal Palace       | 3-0   | W   | 90   | 1   | 1-0       | 78.6   | 1     | 0   | CS  |
| 2016-01-13 | Premier League | H West Bromwich Albion | 2-2   | D   | 90   | 3   | 1-2       | 82.0   | 1     | 0   |     |
| 2016-01-16 | Premier League | H Everton              | 3-3   | D   | 90   | 1   | 2-1       | 87.8   | 1     | 0   |     |
| 2016-01-24 | Premier League | A Arsenal              | 1-0   | W   | 90   | 3   | 1-0       | 90.9   | 2     | 0   | CS  |
| 2016-02-03 | Premier League | A Watford              | 0-0   | D   | 90   | 2   | 2-1       | 73.3   | 2     | 0   | CS  |
| 2016-02-07 | Premier League | H Manchester United    | 1-1   | D   | 90   | 3   | 4-5       | 66.7   | 1     | 0   |     |
| 2016-02-13 | Premier League | H Newcastle United     | 5-1   | W   | 39   | 1   | 0-0       | 87.5   | 1     | 0   |     |
| 2016-02-27 | Premier League | A Southampton          | 2-1   | W   | 90   | 2   | 1-0       | 93.9   | 2     | 0   |     |
| 2016-03-01 | Premier League | A Norwich City         | 2-1   | W   | 90   | 1   | 0-2       | 84.8   | 0     | 0   |     |
| 2016-03-05 | Premier League | H Stoke City           | 1-1   | D   | 90   | 1   | 1-1       | 88.5   | 0     | 0   |     |
| 2016-03-19 | Premier League | H West Ham United      | 2-2   | D   | 90   | 2   | 1-0       | 71.7   | 1     | 0   |     |
| 2016-04-02 | Premier League | A Aston Villa          | 4-0   | W   | 90   | 1   | 0-0       | 91.3   | 0     | 0   | CS  |
| 2016-04-09 | Premier League | A Swansea City         | 0-1   | L   | 90   | 2   | 1-0       | 85.7   | 1     | 0   |     |
| 2016-04-16 | Premier League | H Manchester City      | 0-3   | L   | 90   | 1   | 1-0       | 84.8   | 1     | 0   |     |
| 2016-04-23 | Premier League | A Bournemouth          | 4-1   | W   | 90   | 4   | 2-0       | 89.7   | 1     | 0   |     |
| 2016-05-02 | Premier League | H Tottenham Hotspur    | 2-2   | D   | 90   | 1   | 2-1       | 68.2   | 4     | 0   |     |
| 2016-05-07 | Premier League | A Sunderland           | 2-3   | L   | 67   | 0   | 1-0       | 86.5   | 1     | 0   |     |
| 2016-05-15 | Premier League | H Leicester City       | 1-1   | D   | 59   | 1   | 3-0       | 88.2   | 0     | 0   |     |
| 2018-06-17 | Other          | A Costa Rica           | 1-0   | W   | 90   | 1   | 0-2       | 72.1   | 1     | 0   | CS  |
| 2018-06-22 | Other          | H Switzerland          | 1-2   | L   | 90   | 2   | 1-1       | 78.0   | 1     | 0   |     |

| season | competition    | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | -------------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2015   | Premier League | 33   | 31  | 1.4     | 1.5           | 64.4       | 81.3       | 50.1       | 1.24      | 8   | 46  |
| 2018   | Other          | 2    | 2   | 1.5     | 0.5           | 25.0       | 74.5       | 51.0       | 1.00      | 1   | 2   |

| competition    | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| -------------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Other          | 2    | 2   | 1.5     | 0.5           | 25.0       | 74.5       | 1   | 2   |
| Premier League | 33   | 31  | 1.4     | 1.5           | 64.4       | 81.3       | 8   | 46  |

| club    | apps | 90s | INT /90 | duels won /90 | pass acc % | CS  |
| ------- | ---- | --- | ------- | ------------- | ---------- | --- |
| Chelsea | 33   | 31  | 1.4     | 1.5           | 81.3       | 8   |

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
| Philipp Lahm       | 5    | 5   | 1.2     | 2.0           | 62.5       | 87.4       | 78.0       | 0.60      | 0.0         | 2   | 4   |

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
| Philipp Lahm       | 5    | 3.20                | 2.33             | +0.87 |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTIuOTAzMjI1ODA2NDUxNjE0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KRGVmZW5zaXZlIGFjdGlvbnMgcGVyIDkwOiBwbGF5ZXIgdnMgc2FtZSBsZWFndWUtc2Vhc29uIGRlZmVuZGVyIGF2ZXJhZ2UKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzMiIHkxPSIzMTkiIHgyPSI3MyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI4MSIgeTE9IjMxOSIgeDI9IjgxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijg5IiB5MT0iMzE5IiB4Mj0iODkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iOTciIHkxPSIzMTkiIHgyPSI5NyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMDQiIHkxPSIzMTkiIHgyPSIxMDQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTEyIiB5MT0iMzE5IiB4Mj0iMTEyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEyMCIgeTE9IjMxOSIgeDI9IjEyMCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMjgiIHkxPSIzMTkiIHgyPSIxMjgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTM1IiB5MT0iMzE5IiB4Mj0iMTM1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE0MyIgeTE9IjMxOSIgeDI9IjE0MyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNTEiIHkxPSIzMTkiIHgyPSIxNTEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTU4IiB5MT0iMzE5IiB4Mj0iMTU4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE2NiIgeTE9IjMxOSIgeDI9IjE2NiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNzQiIHkxPSIzMTkiIHgyPSIxNzQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTgyIiB5MT0iMzE5IiB4Mj0iMTgyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE4OSIgeTE9IjMxOSIgeDI9IjE4OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxOTciIHkxPSIzMTkiIHgyPSIxOTciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjA1IiB5MT0iMzE5IiB4Mj0iMjA1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIxMyIgeTE9IjMxOSIgeDI9IjIxMyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMjAiIHkxPSIzMTkiIHgyPSIyMjAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjI4IiB5MT0iMzE5IiB4Mj0iMjI4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIzNiIgeTE9IjMxOSIgeDI9IjIzNiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNDQiIHkxPSIzMTkiIHgyPSIyNDQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjUxIiB5MT0iMzE5IiB4Mj0iMjUxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI1OSIgeTE9IjMxOSIgeDI9IjI1OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNjciIHkxPSIzMTkiIHgyPSIyNjciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjc1IiB5MT0iMzE5IiB4Mj0iMjc1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI4MiIgeTE9IjMxOSIgeDI9IjI4MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyOTAiIHkxPSIzMTkiIHgyPSIyOTAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjk4IiB5MT0iMzE5IiB4Mj0iMjk4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMwNSIgeTE9IjMxOSIgeDI9IjMwNSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMTMiIHkxPSIzMTkiIHgyPSIzMTMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzIxIiB5MT0iMzE5IiB4Mj0iMzIxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMyOSIgeTE9IjMxOSIgeDI9IjMyOSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMzYiIHkxPSIzMTkiIHgyPSIzMzYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzQ0IiB5MT0iMzE5IiB4Mj0iMzQ0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM1MiIgeTE9IjMxOSIgeDI9IjM1MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNjAiIHkxPSIzMTkiIHgyPSIzNjAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzY3IiB5MT0iMzE5IiB4Mj0iMzY3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM3NSIgeTE9IjMxOSIgeDI9IjM3NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzODMiIHkxPSIzMTkiIHgyPSIzODMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzkxIiB5MT0iMzE5IiB4Mj0iMzkxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM5OCIgeTE9IjMxOSIgeDI9IjM5OCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MDYiIHkxPSIzMTkiIHgyPSI0MDYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDE0IiB5MT0iMzE5IiB4Mj0iNDE0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQyMiIgeTE9IjMxOSIgeDI9IjQyMiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MjkiIHkxPSIzMTkiIHgyPSI0MjkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDM3IiB5MT0iMzE5IiB4Mj0iNDM3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ0NSIgeTE9IjMxOSIgeDI9IjQ0NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NTMiIHkxPSIzMTkiIHgyPSI0NTMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDYwIiB5MT0iMzE5IiB4Mj0iNDYwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ2OCIgeTE9IjMxOSIgeDI9IjQ2OCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NzYiIHkxPSIzMTkiIHgyPSI0NzYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDgzIiB5MT0iMzE5IiB4Mj0iNDgzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ5MSIgeTE9IjMxOSIgeDI9IjQ5MSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0OTkiIHkxPSIzMTkiIHgyPSI0OTkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTA3IiB5MT0iMzE5IiB4Mj0iNTA3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUxNCIgeTE9IjMxOSIgeDI9IjUxNCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MjIiIHkxPSIzMTkiIHgyPSI1MjIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTMwIiB5MT0iMzE5IiB4Mj0iNTMwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzOCIgeTE9IjMxOSIgeDI9IjUzOCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NDUiIHkxPSIzMTkiIHgyPSI1NDUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUzIiB5MT0iMzE5IiB4Mj0iNTUzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU2MSIgeTE9IjMxOSIgeDI9IjU2MSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NjkiIHkxPSIzMTkiIHgyPSI1NjkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTc2IiB5MT0iMzE5IiB4Mj0iNTc2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU4NCIgeTE9IjMxOSIgeDI9IjU4NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1OTIiIHkxPSIzMTkiIHgyPSI1OTIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjAwIiB5MT0iMzE5IiB4Mj0iNjAwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYwNyIgeTE9IjMxOSIgeDI9IjYwNyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MTUiIHkxPSIzMTkiIHgyPSI2MTUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjIzIiB5MT0iMzE5IiB4Mj0iNjIzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYzMCIgeTE9IjMxOSIgeDI9IjYzMCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MzgiIHkxPSIzMTkiIHgyPSI2MzgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjQ2IiB5MT0iMzE5IiB4Mj0iNjQ2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1NCIgeTE9IjMxOSIgeDI9IjY1NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NjEiIHkxPSIzMTkiIHgyPSI2NjEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjY5IiB5MT0iMzE5IiB4Mj0iNjY5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY3NyIgeTE9IjMxOSIgeDI9IjY3NyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2ODUiIHkxPSIzMTkiIHgyPSI2ODUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTkiIHgyPSI2ODkiIHkyPSIzMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE3IiB4Mj0iNjg5IiB5Mj0iMzE3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxNCIgeDI9IjY4OSIgeTI9IjMxNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTEiIHgyPSI2ODkiIHkyPSIzMTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzA5IiB4Mj0iNjg5IiB5Mj0iMzA5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwNiIgeDI9IjY4OSIgeTI9IjMwNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMDMiIHgyPSI2ODkiIHkyPSIzMDMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzAxIiB4Mj0iNjg5IiB5Mj0iMzAxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI5OCIgeDI9IjY4OSIgeTI9IjI5OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTUiIHgyPSI2ODkiIHkyPSIyOTUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjkzIiB4Mj0iNjg5IiB5Mj0iMjkzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI5MCIgeDI9IjY4OSIgeTI9IjI5MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODciIHgyPSI2ODkiIHkyPSIyODciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjg1IiB4Mj0iNjg5IiB5Mj0iMjg1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI4MiIgeDI9IjY4OSIgeTI9IjI4MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzkiIHgyPSI2ODkiIHkyPSIyNzkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjc3IiB4Mj0iNjg5IiB5Mj0iMjc3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3NCIgeDI9IjY4OSIgeTI9IjI3NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzEiIHgyPSI2ODkiIHkyPSIyNzEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjY5IiB4Mj0iNjg5IiB5Mj0iMjY5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2NiIgeDI9IjY4OSIgeTI9IjI2NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjMiIHgyPSI2ODkiIHkyPSIyNjMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjYxIiB4Mj0iNjg5IiB5Mj0iMjYxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI1OCIgeDI9IjY4OSIgeTI9IjI1OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNTUiIHgyPSI2ODkiIHkyPSIyNTUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjUzIiB4Mj0iNjg5IiB5Mj0iMjUzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI1MCIgeDI9IjY4OSIgeTI9IjI1MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNDciIHgyPSI2ODkiIHkyPSIyNDciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQ0IiB4Mj0iNjg5IiB5Mj0iMjQ0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0MiIgeDI9IjY4OSIgeTI9IjI0MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzkiIHgyPSI2ODkiIHkyPSIyMzkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjM2IiB4Mj0iNjg5IiB5Mj0iMjM2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzNCIgeDI9IjY4OSIgeTI9IjIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzEiIHgyPSI2ODkiIHkyPSIyMzEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjI4IiB4Mj0iNjg5IiB5Mj0iMjI4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIyNiIgeDI9IjY4OSIgeTI9IjIyNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjMiIHgyPSI2ODkiIHkyPSIyMjMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjIwIiB4Mj0iNjg5IiB5Mj0iMjIwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxOCIgeDI9IjY4OSIgeTI9IjIxOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTUiIHgyPSI2ODkiIHkyPSIyMTUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjEyIiB4Mj0iNjg5IiB5Mj0iMjEyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxMCIgeDI9IjY4OSIgeTI9IjIxMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDciIHgyPSI2ODkiIHkyPSIyMDciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjA0IiB4Mj0iNjg5IiB5Mj0iMjA0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwMiIgeDI9IjY4OSIgeTI9IjIwMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxOTkiIHgyPSI2ODkiIHkyPSIxOTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTk2IiB4Mj0iNjg5IiB5Mj0iMTk2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE5NCIgeDI9IjY4OSIgeTI9IjE5NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxOTEiIHgyPSI2ODkiIHkyPSIxOTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTg4IiB4Mj0iNjg5IiB5Mj0iMTg4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4NiIgeDI9IjY4OSIgeTI9IjE4NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxODMiIHgyPSI2ODkiIHkyPSIxODMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTgwIiB4Mj0iNjg5IiB5Mj0iMTgwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE3OCIgeDI9IjY4OSIgeTI9IjE3OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzUiIHgyPSI2ODkiIHkyPSIxNzUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTcyIiB4Mj0iNjg5IiB5Mj0iMTcyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE2OSIgeDI9IjY4OSIgeTI9IjE2OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjciIHgyPSI2ODkiIHkyPSIxNjciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTY0IiB4Mj0iNjg5IiB5Mj0iMTY0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE2MSIgeDI9IjY4OSIgeTI9IjE2MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTkiIHgyPSI2ODkiIHkyPSIxNTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTU2IiB4Mj0iNjg5IiB5Mj0iMTU2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1MyIgeDI9IjY4OSIgeTI9IjE1MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTEiIHgyPSI2ODkiIHkyPSIxNTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQ4IiB4Mj0iNjg5IiB5Mj0iMTQ4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0NSIgeDI9IjY4OSIgeTI9IjE0NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDMiIHgyPSI2ODkiIHkyPSIxNDMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQwIiB4Mj0iNjg5IiB5Mj0iMTQwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzNyIgeDI9IjY4OSIgeTI9IjEzNyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzUiIHgyPSI2ODkiIHkyPSIxMzUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTMyIiB4Mj0iNjg5IiB5Mj0iMTMyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyOSIgeDI9IjY4OSIgeTI9IjEyOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMjciIHgyPSI2ODkiIHkyPSIxMjciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTI0IiB4Mj0iNjg5IiB5Mj0iMTI0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyMSIgeDI9IjY4OSIgeTI9IjEyMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMTkiIHgyPSI2ODkiIHkyPSIxMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTE2IiB4Mj0iNjg5IiB5Mj0iMTE2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjExMyIgeDI9IjY4OSIgeTI9IjExMyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMTEiIHgyPSI2ODkiIHkyPSIxMTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTA4IiB4Mj0iNjg5IiB5Mj0iMTA4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEwNSIgeDI9IjY4OSIgeTI9IjEwNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDMiIHgyPSI2ODkiIHkyPSIxMDMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTAwIiB4Mj0iNjg5IiB5Mj0iMTAwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijk3IiB4Mj0iNjg5IiB5Mj0iOTciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTQiIHgyPSI2ODkiIHkyPSI5NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI5MiIgeDI9IjY4OSIgeTI9IjkyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijg5IiB4Mj0iNjg5IiB5Mj0iODkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODYiIHgyPSI2ODkiIHkyPSI4NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4NCIgeDI9IjY4OSIgeTI9Ijg0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjgxIiB4Mj0iNjg5IiB5Mj0iODEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzgiIHgyPSI2ODkiIHkyPSI3OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI3NiIgeDI9IjY4OSIgeTI9Ijc2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjczIiB4Mj0iNjg5IiB5Mj0iNzMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzAiIHgyPSI2ODkiIHkyPSI3MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2OCIgeDI9IjY4OSIgeTI9IjY4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjY1IiB4Mj0iNjg5IiB5Mj0iNjUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjIiIHgyPSI2ODkiIHkyPSI2MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2MCIgeDI9IjY4OSIgeTI9IjYwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjU3IiB4Mj0iNjg5IiB5Mj0iNTciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNTQiIHgyPSI2ODkiIHkyPSI1NCIvPgo8dGV4dCB4PSIzMCIgeT0iMTg2IiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiB0cmFuc2Zvcm09InJvdGF0ZSgyNzAsIDMwLCAxODYpIj4KSU5UICsgZHVlbHMgd29uIHBlciA5MAo8L3RleHQ+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI4OSIgeTE9IjMxOSIgeDI9Ijg5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEyOCIgeTE9IjMxOSIgeDI9IjEyOCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNjYiIHkxPSIzMTkiIHgyPSIxNjYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjA1IiB5MT0iMzE5IiB4Mj0iMjA1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI0NCIgeTE9IjMxOSIgeDI9IjI0NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyODIiIHkxPSIzMTkiIHgyPSIyODIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzIxIiB5MT0iMzE5IiB4Mj0iMzIxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM2MCIgeTE9IjMxOSIgeDI9IjM2MCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzOTgiIHkxPSIzMTkiIHgyPSIzOTgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDM3IiB5MT0iMzE5IiB4Mj0iNDM3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ3NiIgeTE9IjMxOSIgeDI9IjQ3NiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MTQiIHkxPSIzMTkiIHgyPSI1MTQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUzIiB5MT0iMzE5IiB4Mj0iNTUzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU5MiIgeTE9IjMxOSIgeDI9IjU5MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MzAiIHkxPSIzMTkiIHgyPSI2MzAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjY5IiB5MT0iMzE5IiB4Mj0iNjY5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI5MyIgeDI9IjY4OSIgeTI9IjI5MyIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjYiIHgyPSI2ODkiIHkyPSIyNjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjM5IiB4Mj0iNjg5IiB5Mj0iMjM5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxMiIgeDI9IjY4OSIgeTI9IjIxMiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxODYiIHgyPSI2ODkiIHkyPSIxODYiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTU5IiB4Mj0iNjg5IiB5Mj0iMTU5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzMiIgeDI9IjY4OSIgeTI9IjEzMiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDUiIHgyPSI2ODkiIHkyPSIxMDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzgiIHgyPSI2ODkiIHkyPSI3OCIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjksNTIgNjksMzE5ICIvPgo8dGV4dCB4PSI2MCIgeT0iMzE5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMzE5IDY5LDMxOSAiLz4KPHRleHQgeD0iNjAiIHk9IjI5MyIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC41CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDI5MyA2OSwyOTMgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyNjYiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwyNjYgNjksMjY2ICIvPgo8dGV4dCB4PSI2MCIgeT0iMjM5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoxLjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjM5IDY5LDIzOSAiLz4KPHRleHQgeD0iNjAiIHk9IjIxMiIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMi4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDIxMiA2OSwyMTIgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxODYiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxODYgNjksMTg2ICIvPgo8dGV4dCB4PSI2MCIgeT0iMTU5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgozLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMTU5IDY5LDE1OSAiLz4KPHRleHQgeD0iNjAiIHk9IjEzMiIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMy41CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDEzMiA2OSwxMzIgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxMDUiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjQuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxMDUgNjksMTA1ICIvPgo8dGV4dCB4PSI2MCIgeT0iNzgiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjQuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCw3OCA2OSw3OCAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjcwLDMyMCA2ODksMzIwICIvPgo8dGV4dCB4PSI4OSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KQW5kcmVhIEJhcnphZ2xpCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9Ijg5LDMyMCA4OSwzMjUgIi8+Cjx0ZXh0IHg9IjEyOCIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KQXNobGV5IENvbGUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTI4LDMyMCAxMjgsMzI1ICIvPgo8dGV4dCB4PSIxNjYiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkJyYW5pc2xhdiBJdmFub3ZpxIcKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTY2LDMyMCAxNjYsMzI1ICIvPgo8dGV4dCB4PSIyMDUiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkNhcmxlcyBQdXlvbAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIyMDUsMzIwIDIwNSwzMjUgIi8+Cjx0ZXh0IHg9IjI0NCIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KRGFuaWVsIEFsdmVzCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjI0NCwzMjAgMjQ0LDMyNSAiLz4KPHRleHQgeD0iMjgyIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpGYWJpbyBDYW5uYXZhcm8KPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMjgyLDMyMCAyODIsMzI1ICIvPgo8dGV4dCB4PSIzMjEiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkdhcnkgTmV2aWxsZQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIzMjEsMzIwIDMyMSwzMjUgIi8+Cjx0ZXh0IHg9IjM2MCIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KR2VyYXJkIFBpcXXDqQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIzNjAsMzIwIDM2MCwzMjUgIi8+Cjx0ZXh0IHg9IjM5OCIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KR2lvcmdpbyBDaGllbGxpbmkKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMzk4LDMyMCAzOTgsMzI1ICIvPgo8dGV4dCB4PSI0MzciIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkphdmllciBNYXNjaGVyYW5vCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjQzNywzMjAgNDM3LDMyNSAiLz4KPHRleHQgeD0iNDc2IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpKYXZpZXIgWmFuZXR0aQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0NzYsMzIwIDQ3NiwzMjUgIi8+Cjx0ZXh0IHg9IjUxNCIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KSm9yZGkgQWxiYQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1MTQsMzIwIDUxNCwzMjUgIi8+Cjx0ZXh0IHg9IjU1MyIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KS29sbyBUb3Vyw6kKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTUzLDMyMCA1NTMsMzI1ICIvPgo8dGV4dCB4PSI1OTIiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+Ckxlb25hcmRvIEJvbnVjY2kKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTkyLDMyMCA1OTIsMzI1ICIvPgo8dGV4dCB4PSI2MzAiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+Ck1hdHMgSHVtbWVscwo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2MzAsMzIwIDYzMCwzMjUgIi8+Cjx0ZXh0IHg9IjY2OSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KUGhpbGlwcCBMYWhtCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY2OSwzMjAgNjY5LDMyNSAiLz4KPHJlY3QgeD0iNzciIHk9IjIyNSIgd2lkdGg9IjExIiBoZWlnaHQ9Ijk0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iOTAiIHk9IjE5OCIgd2lkdGg9IjEwIiBoZWlnaHQ9IjEyMSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjExNiIgeT0iMTk5IiB3aWR0aD0iMTEiIGhlaWdodD0iMTIwIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMTI4IiB5PSIyMDEiIHdpZHRoPSIxMSIgaGVpZ2h0PSIxMTgiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIxNTUiIHk9IjE2NyIgd2lkdGg9IjEwIiBoZWlnaHQ9IjE1MiIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjE2NyIgeT0iMTg1IiB3aWR0aD0iMTEiIGhlaWdodD0iMTM0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMTkzIiB5PSIxODAiIHdpZHRoPSIxMSIgaGVpZ2h0PSIxMzkiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIyMDYiIHk9IjE3MCIgd2lkdGg9IjExIiBoZWlnaHQ9IjE0OSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjIzMiIgeT0iMTM5IiB3aWR0aD0iMTEiIGhlaWdodD0iMTgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMjQ0IiB5PSIxNzEiIHdpZHRoPSIxMSIgaGVpZ2h0PSIxNDgiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIyNzEiIHk9Ijg3IiB3aWR0aD0iMTEiIGhlaWdodD0iMjMyIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMjgzIiB5PSIxNzEiIHdpZHRoPSIxMSIgaGVpZ2h0PSIxNDgiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIzMDkiIHk9IjMwMCIgd2lkdGg9IjExIiBoZWlnaHQ9IjE5IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMzIyIiB5PSIyMDIiIHdpZHRoPSIxMSIgaGVpZ2h0PSIxMTciIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIzNDgiIHk9IjIxMCIgd2lkdGg9IjExIiBoZWlnaHQ9IjEwOSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjM2MCIgeT0iMTc0IiB3aWR0aD0iMTEiIGhlaWdodD0iMTQ1IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMzg3IiB5PSIxOTIiIHdpZHRoPSIxMSIgaGVpZ2h0PSIxMjciIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIzOTkiIHk9IjE5NCIgd2lkdGg9IjExIiBoZWlnaHQ9IjEyNSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjQyNSIgeT0iMTM5IiB3aWR0aD0iMTEiIGhlaWdodD0iMTgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNDM4IiB5PSIxNjgiIHdpZHRoPSIxMSIgaGVpZ2h0PSIxNTEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI0NjQiIHk9IjMxOSIgd2lkdGg9IjExIiBoZWlnaHQ9IjAiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI0NzYiIHk9IjIxOSIgd2lkdGg9IjExIiBoZWlnaHQ9IjEwMCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjUwMyIgeT0iMTg3IiB3aWR0aD0iMTEiIGhlaWdodD0iMTMyIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNTE1IiB5PSIxNzQiIHdpZHRoPSIxMSIgaGVpZ2h0PSIxNDUiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI1NDEiIHk9IjE5MiIgd2lkdGg9IjExIiBoZWlnaHQ9IjEyNyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjU1NCIgeT0iMTk4IiB3aWR0aD0iMTEiIGhlaWdodD0iMTIxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNTgwIiB5PSIyMDgiIHdpZHRoPSIxMSIgaGVpZ2h0PSIxMTEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI1OTMiIHk9IjE5NSIgd2lkdGg9IjEwIiBoZWlnaHQ9IjEyNCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjYxOSIgeT0iMTA3IiB3aWR0aD0iMTEiIGhlaWdodD0iMjEyIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNjMxIiB5PSIxOTQiIHdpZHRoPSIxMSIgaGVpZ2h0PSIxMjUiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI2NTgiIHk9IjE0OCIgd2lkdGg9IjEwIiBoZWlnaHQ9IjE3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjY3MCIgeT0iMTk0IiB3aWR0aD0iMTEiIGhlaWdodD0iMTI1IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPC9zdmc+)

### Branislav Ivanović: defensive output by season

```rust

// ---- Branislav Ivanović: defensive actions per 90 by season ----
use plotters::prelude::*;

let pname = "Branislav Ivanović";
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
        .caption("Branislav Ivanović: interceptions + duels won per 90 by season", ("sans-serif", 18))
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
Philipp Lahm -> player_id 16423
Ashley Cole -> player_id 16459
Gary Neville -> player_id 16639
Andrea Barzagli -> player_id 14667
Fabio Cannavaro -> player_id 13610
Giorgio Chiellini -> player_id 14665
Leonardo Bonucci -> player_id 14661
player-match rows for the three players: 1577
match context loaded: 313022 fixtures
appearance rows (minutes > 0): 1409 | bench-listed rows skipped: 168 | unresolved matches: 0
  Carles Puyol i Saforcada: 0 appearances
  Gerard Piqué Bernabéu: 0 appearances
  Javier Aldemar Zanetti: 0 appearances
  Mats Hummels: 11 appearances
  Jordi Alba Ramos: 0 appearances
  Daniel Alves da Silva: 0 appearances
  Javier Alejandro Mascherano: 0 appearances
  Kolo Habib Touré: 0 appearances
  Branislav Ivanović: 35 appearances
  Philipp Lahm: 5 appearances
  Ashley Cole: 33 appearances
  Gary Neville: 3 appearances
  Andrea Barzagli: 33 appearances
  Fabio Cannavaro: 3 appearances
  Giorgio Chiellini: 31 appearances
  Leonardo Bonucci: 46 appearances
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
| Philipp Lahm       | 5    | 5   | 1     | 0       | 0.20    | 1.2               | 2.0           | 62.5       | 87.4       | 78.0       | 0.60      | 0.0         | 2            | 4   |

| date       | competition    | opponent               | score | res | mins | INT | duels W-L | pass % | fouls | Y   | CS  |
| ---------- | -------------- | ---------------------- | ----- | --- | ---- | --- | --------- | ------ | ----- | --- | --- |
| 2015-08-08 | Premier League | H Swansea City         | 2-2   | D   | 90   | 1   | 2-0       | 73.2   | 2     | 0   |     |
| 2015-08-16 | Premier League | A Manchester City      | 0-3   | L   | 90   | 1   | 5-0       | 76.1   | 1     | 0   |     |
| 2015-08-23 | Premier League | A West Bromwich Albion | 3-2   | W   | 90   | 0   | 0-0       | 78.9   | 2     | 0   |     |
| 2015-08-29 | Premier League | H Crystal Palace       | 1-2   | L   | 90   | 0   | 1-2       | 85.9   | 0     | 0   |     |
| 2015-09-12 | Premier League | A Everton              | 1-3   | L   | 90   | 1   | 1-1       | 78.1   | 2     | 0   |     |
| 2015-09-19 | Premier League | H Arsenal              | 2-0   | W   | 90   | 1   | 1-1       | 80.4   | 4     | 0   | CS  |
| 2015-09-26 | Premier League | A Newcastle United     | 2-2   | D   | 90   | 1   | 3-2       | 77.0   | 3     | 0   |     |
| 2015-10-03 | Premier League | H Southampton          | 1-3   | L   | 90   | 1   | 0-1       | 87.5   | 1     | 0   |     |
| 2015-11-21 | Premier League | H Norwich City         | 1-0   | W   | 90   | 1   | 1-1       | 77.3   | 0     | 0   | CS  |
| 2015-11-29 | Premier League | A Tottenham Hotspur    | 0-0   | D   | 90   | 1   | 0-0       | 67.3   | 1     | 0   | CS  |
| 2015-12-05 | Premier League | H Bournemouth          | 0-1   | L   | 83   | 1   | 4-0       | 75.0   | 0     | 0   |     |
| 2015-12-14 | Premier League | A Leicester City       | 1-2   | L   | 52   | 2   | 2-0       | 80.0   | 0     | 0   |     |
| 2015-12-19 | Premier League | H Sunderland           | 3-1   | W   | 90   | 2   | 1-1       | 90.7   | 2     | 0   |     |
| 2015-12-26 | Premier League | H Watford              | 2-2   | D   | 90   | 0   | 0-0       | 88.6   | 0     | 0   |     |
| 2015-12-28 | Premier League | A Manchester United    | 0-0   | D   | 90   | 1   | 2-4       | 81.6   | 1     | 0   | CS  |
| 2016-01-03 | Premier League | A Crystal Palace       | 3-0   | W   | 90   | 1   | 1-0       | 78.6   | 1     | 0   | CS  |
| 2016-01-13 | Premier League | H West Bromwich Albion | 2-2   | D   | 90   | 3   | 1-2       | 82.0   | 1     | 0   |     |
| 2016-01-16 | Premier League | H Everton              | 3-3   | D   | 90   | 1   | 2-1       | 87.8   | 1     | 0   |     |
| 2016-01-24 | Premier League | A Arsenal              | 1-0   | W   | 90   | 3   | 1-0       | 90.9   | 2     | 0   | CS  |
| 2016-02-03 | Premier League | A Watford              | 0-0   | D   | 90   | 2   | 2-1       | 73.3   | 2     | 0   | CS  |
| 2016-02-07 | Premier League | H Manchester United    | 1-1   | D   | 90   | 3   | 4-5       | 66.7   | 1     | 0   |     |
| 2016-02-13 | Premier League | H Newcastle United     | 5-1   | W   | 39   | 1   | 0-0       | 87.5   | 1     | 0   |     |
| 2016-02-27 | Premier League | A Southampton          | 2-1   | W   | 90   | 2   | 1-0       | 93.9   | 2     | 0   |     |
| 2016-03-01 | Premier League | A Norwich City         | 2-1   | W   | 90   | 1   | 0-2       | 84.8   | 0     | 0   |     |
| 2016-03-05 | Premier League | H Stoke City           | 1-1   | D   | 90   | 1   | 1-1       | 88.5   | 0     | 0   |     |
| 2016-03-19 | Premier League | H West Ham United      | 2-2   | D   | 90   | 2   | 1-0       | 71.7   | 1     | 0   |     |
| 2016-04-02 | Premier League | A Aston Villa          | 4-0   | W   | 90   | 1   | 0-0       | 91.3   | 0     | 0   | CS  |
| 2016-04-09 | Premier League | A Swansea City         | 0-1   | L   | 90   | 2   | 1-0       | 85.7   | 1     | 0   |     |
| 2016-04-16 | Premier League | H Manchester City      | 0-3   | L   | 90   | 1   | 1-0       | 84.8   | 1     | 0   |     |
| 2016-04-23 | Premier League | A Bournemouth          | 4-1   | W   | 90   | 4   | 2-0       | 89.7   | 1     | 0   |     |
| 2016-05-02 | Premier League | H Tottenham Hotspur    | 2-2   | D   | 90   | 1   | 2-1       | 68.2   | 4     | 0   |     |
| 2016-05-07 | Premier League | A Sunderland           | 2-3   | L   | 67   | 0   | 1-0       | 86.5   | 1     | 0   |     |
| 2016-05-15 | Premier League | H Leicester City       | 1-1   | D   | 59   | 1   | 3-0       | 88.2   | 0     | 0   |     |
| 2018-06-17 | Other          | A Costa Rica           | 1-0   | W   | 90   | 1   | 0-2       | 72.1   | 1     | 0   | CS  |
| 2018-06-22 | Other          | H Switzerland          | 1-2   | L   | 90   | 2   | 1-1       | 78.0   | 1     | 0   |     |

| season | competition    | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | passes /90 | fouls /90 | CS  | GA  |
| ------ | -------------- | ---- | --- | ------- | ------------- | ---------- | ---------- | ---------- | --------- | --- | --- |
| 2015   | Premier League | 33   | 31  | 1.4     | 1.5           | 64.4       | 81.3       | 50.1       | 1.24      | 8   | 46  |
| 2018   | Other          | 2    | 2   | 1.5     | 0.5           | 25.0       | 74.5       | 51.0       | 1.00      | 1   | 2   |

| competition    | apps | 90s | INT /90 | duels won /90 | duel win % | pass acc % | CS  | GA  |
| -------------- | ---- | --- | ------- | ------------- | ---------- | ---------- | --- | --- |
| Other          | 2    | 2   | 1.5     | 0.5           | 25.0       | 74.5       | 1   | 2   |
| Premier League | 33   | 31  | 1.4     | 1.5           | 64.4       | 81.3       | 8   | 46  |

| club    | apps | 90s | INT /90 | duels won /90 | pass acc % | CS  |
| ------- | ---- | --- | ------- | ------------- | ---------- | --- |
| Chelsea | 33   | 31  | 1.4     | 1.5           | 81.3       | 8   |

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
| Philipp Lahm       | 5    | 5   | 1.2     | 2.0           | 62.5       | 87.4       | 78.0       | 0.60      | 0.0         | 2   | 4   |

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
| Philipp Lahm       | 5    | 3.20                | 2.33             | +0.87 |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTIuOTAzMjI1ODA2NDUxNjE0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KRGVmZW5zaXZlIGFjdGlvbnMgcGVyIDkwOiBwbGF5ZXIgdnMgc2FtZSBsZWFndWUtc2Vhc29uIGRlZmVuZGVyIGF2ZXJhZ2UKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzMiIHkxPSIzMTkiIHgyPSI3MyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI4MSIgeTE9IjMxOSIgeDI9IjgxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijg5IiB5MT0iMzE5IiB4Mj0iODkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iOTciIHkxPSIzMTkiIHgyPSI5NyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMDQiIHkxPSIzMTkiIHgyPSIxMDQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTEyIiB5MT0iMzE5IiB4Mj0iMTEyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEyMCIgeTE9IjMxOSIgeDI9IjEyMCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMjgiIHkxPSIzMTkiIHgyPSIxMjgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTM1IiB5MT0iMzE5IiB4Mj0iMTM1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE0MyIgeTE9IjMxOSIgeDI9IjE0MyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNTEiIHkxPSIzMTkiIHgyPSIxNTEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTU4IiB5MT0iMzE5IiB4Mj0iMTU4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE2NiIgeTE9IjMxOSIgeDI9IjE2NiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNzQiIHkxPSIzMTkiIHgyPSIxNzQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTgyIiB5MT0iMzE5IiB4Mj0iMTgyIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE4OSIgeTE9IjMxOSIgeDI9IjE4OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxOTciIHkxPSIzMTkiIHgyPSIxOTciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjA1IiB5MT0iMzE5IiB4Mj0iMjA1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIxMyIgeTE9IjMxOSIgeDI9IjIxMyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMjAiIHkxPSIzMTkiIHgyPSIyMjAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjI4IiB5MT0iMzE5IiB4Mj0iMjI4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIzNiIgeTE9IjMxOSIgeDI9IjIzNiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNDQiIHkxPSIzMTkiIHgyPSIyNDQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjUxIiB5MT0iMzE5IiB4Mj0iMjUxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI1OSIgeTE9IjMxOSIgeDI9IjI1OSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNjciIHkxPSIzMTkiIHgyPSIyNjciIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjc1IiB5MT0iMzE5IiB4Mj0iMjc1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI4MiIgeTE9IjMxOSIgeDI9IjI4MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyOTAiIHkxPSIzMTkiIHgyPSIyOTAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjk4IiB5MT0iMzE5IiB4Mj0iMjk4IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMwNSIgeTE9IjMxOSIgeDI9IjMwNSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMTMiIHkxPSIzMTkiIHgyPSIzMTMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzIxIiB5MT0iMzE5IiB4Mj0iMzIxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMyOSIgeTE9IjMxOSIgeDI9IjMyOSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMzYiIHkxPSIzMTkiIHgyPSIzMzYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzQ0IiB5MT0iMzE5IiB4Mj0iMzQ0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM1MiIgeTE9IjMxOSIgeDI9IjM1MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNjAiIHkxPSIzMTkiIHgyPSIzNjAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzY3IiB5MT0iMzE5IiB4Mj0iMzY3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM3NSIgeTE9IjMxOSIgeDI9IjM3NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzODMiIHkxPSIzMTkiIHgyPSIzODMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzkxIiB5MT0iMzE5IiB4Mj0iMzkxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM5OCIgeTE9IjMxOSIgeDI9IjM5OCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MDYiIHkxPSIzMTkiIHgyPSI0MDYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDE0IiB5MT0iMzE5IiB4Mj0iNDE0IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQyMiIgeTE9IjMxOSIgeDI9IjQyMiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MjkiIHkxPSIzMTkiIHgyPSI0MjkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDM3IiB5MT0iMzE5IiB4Mj0iNDM3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ0NSIgeTE9IjMxOSIgeDI9IjQ0NSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NTMiIHkxPSIzMTkiIHgyPSI0NTMiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDYwIiB5MT0iMzE5IiB4Mj0iNDYwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ2OCIgeTE9IjMxOSIgeDI9IjQ2OCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NzYiIHkxPSIzMTkiIHgyPSI0NzYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDgzIiB5MT0iMzE5IiB4Mj0iNDgzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ5MSIgeTE9IjMxOSIgeDI9IjQ5MSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0OTkiIHkxPSIzMTkiIHgyPSI0OTkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTA3IiB5MT0iMzE5IiB4Mj0iNTA3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUxNCIgeTE9IjMxOSIgeDI9IjUxNCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MjIiIHkxPSIzMTkiIHgyPSI1MjIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTMwIiB5MT0iMzE5IiB4Mj0iNTMwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzOCIgeTE9IjMxOSIgeDI9IjUzOCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NDUiIHkxPSIzMTkiIHgyPSI1NDUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUzIiB5MT0iMzE5IiB4Mj0iNTUzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU2MSIgeTE9IjMxOSIgeDI9IjU2MSIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NjkiIHkxPSIzMTkiIHgyPSI1NjkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTc2IiB5MT0iMzE5IiB4Mj0iNTc2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU4NCIgeTE9IjMxOSIgeDI9IjU4NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1OTIiIHkxPSIzMTkiIHgyPSI1OTIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjAwIiB5MT0iMzE5IiB4Mj0iNjAwIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYwNyIgeTE9IjMxOSIgeDI9IjYwNyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MTUiIHkxPSIzMTkiIHgyPSI2MTUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjIzIiB5MT0iMzE5IiB4Mj0iNjIzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYzMCIgeTE9IjMxOSIgeDI9IjYzMCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MzgiIHkxPSIzMTkiIHgyPSI2MzgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjQ2IiB5MT0iMzE5IiB4Mj0iNjQ2IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1NCIgeTE9IjMxOSIgeDI9IjY1NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NjEiIHkxPSIzMTkiIHgyPSI2NjEiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjY5IiB5MT0iMzE5IiB4Mj0iNjY5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY3NyIgeTE9IjMxOSIgeDI9IjY3NyIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2ODUiIHkxPSIzMTkiIHgyPSI2ODUiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTkiIHgyPSI2ODkiIHkyPSIzMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE3IiB4Mj0iNjg5IiB5Mj0iMzE3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxNCIgeDI9IjY4OSIgeTI9IjMxNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTEiIHgyPSI2ODkiIHkyPSIzMTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzA5IiB4Mj0iNjg5IiB5Mj0iMzA5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwNiIgeDI9IjY4OSIgeTI9IjMwNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMDMiIHgyPSI2ODkiIHkyPSIzMDMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzAxIiB4Mj0iNjg5IiB5Mj0iMzAxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI5OCIgeDI9IjY4OSIgeTI9IjI5OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTUiIHgyPSI2ODkiIHkyPSIyOTUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjkzIiB4Mj0iNjg5IiB5Mj0iMjkzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI5MCIgeDI9IjY4OSIgeTI9IjI5MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODciIHgyPSI2ODkiIHkyPSIyODciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjg1IiB4Mj0iNjg5IiB5Mj0iMjg1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI4MiIgeDI9IjY4OSIgeTI9IjI4MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzkiIHgyPSI2ODkiIHkyPSIyNzkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjc3IiB4Mj0iNjg5IiB5Mj0iMjc3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3NCIgeDI9IjY4OSIgeTI9IjI3NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzEiIHgyPSI2ODkiIHkyPSIyNzEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjY5IiB4Mj0iNjg5IiB5Mj0iMjY5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2NiIgeDI9IjY4OSIgeTI9IjI2NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjMiIHgyPSI2ODkiIHkyPSIyNjMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjYxIiB4Mj0iNjg5IiB5Mj0iMjYxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI1OCIgeDI9IjY4OSIgeTI9IjI1OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNTUiIHgyPSI2ODkiIHkyPSIyNTUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjUzIiB4Mj0iNjg5IiB5Mj0iMjUzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI1MCIgeDI9IjY4OSIgeTI9IjI1MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNDciIHgyPSI2ODkiIHkyPSIyNDciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQ0IiB4Mj0iNjg5IiB5Mj0iMjQ0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0MiIgeDI9IjY4OSIgeTI9IjI0MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzkiIHgyPSI2ODkiIHkyPSIyMzkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjM2IiB4Mj0iNjg5IiB5Mj0iMjM2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzNCIgeDI9IjY4OSIgeTI9IjIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzEiIHgyPSI2ODkiIHkyPSIyMzEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjI4IiB4Mj0iNjg5IiB5Mj0iMjI4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIyNiIgeDI9IjY4OSIgeTI9IjIyNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjMiIHgyPSI2ODkiIHkyPSIyMjMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjIwIiB4Mj0iNjg5IiB5Mj0iMjIwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxOCIgeDI9IjY4OSIgeTI9IjIxOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTUiIHgyPSI2ODkiIHkyPSIyMTUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjEyIiB4Mj0iNjg5IiB5Mj0iMjEyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxMCIgeDI9IjY4OSIgeTI9IjIxMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDciIHgyPSI2ODkiIHkyPSIyMDciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjA0IiB4Mj0iNjg5IiB5Mj0iMjA0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwMiIgeDI9IjY4OSIgeTI9IjIwMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxOTkiIHgyPSI2ODkiIHkyPSIxOTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTk2IiB4Mj0iNjg5IiB5Mj0iMTk2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE5NCIgeDI9IjY4OSIgeTI9IjE5NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxOTEiIHgyPSI2ODkiIHkyPSIxOTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTg4IiB4Mj0iNjg5IiB5Mj0iMTg4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4NiIgeDI9IjY4OSIgeTI9IjE4NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxODMiIHgyPSI2ODkiIHkyPSIxODMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTgwIiB4Mj0iNjg5IiB5Mj0iMTgwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE3OCIgeDI9IjY4OSIgeTI9IjE3OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzUiIHgyPSI2ODkiIHkyPSIxNzUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTcyIiB4Mj0iNjg5IiB5Mj0iMTcyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE2OSIgeDI9IjY4OSIgeTI9IjE2OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjciIHgyPSI2ODkiIHkyPSIxNjciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTY0IiB4Mj0iNjg5IiB5Mj0iMTY0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE2MSIgeDI9IjY4OSIgeTI9IjE2MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTkiIHgyPSI2ODkiIHkyPSIxNTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTU2IiB4Mj0iNjg5IiB5Mj0iMTU2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1MyIgeDI9IjY4OSIgeTI9IjE1MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNTEiIHgyPSI2ODkiIHkyPSIxNTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQ4IiB4Mj0iNjg5IiB5Mj0iMTQ4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0NSIgeDI9IjY4OSIgeTI9IjE0NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDMiIHgyPSI2ODkiIHkyPSIxNDMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQwIiB4Mj0iNjg5IiB5Mj0iMTQwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzNyIgeDI9IjY4OSIgeTI9IjEzNyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzUiIHgyPSI2ODkiIHkyPSIxMzUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTMyIiB4Mj0iNjg5IiB5Mj0iMTMyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyOSIgeDI9IjY4OSIgeTI9IjEyOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMjciIHgyPSI2ODkiIHkyPSIxMjciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTI0IiB4Mj0iNjg5IiB5Mj0iMTI0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyMSIgeDI9IjY4OSIgeTI9IjEyMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMTkiIHgyPSI2ODkiIHkyPSIxMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTE2IiB4Mj0iNjg5IiB5Mj0iMTE2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjExMyIgeDI9IjY4OSIgeTI9IjExMyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMTEiIHgyPSI2ODkiIHkyPSIxMTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTA4IiB4Mj0iNjg5IiB5Mj0iMTA4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEwNSIgeDI9IjY4OSIgeTI9IjEwNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDMiIHgyPSI2ODkiIHkyPSIxMDMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTAwIiB4Mj0iNjg5IiB5Mj0iMTAwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijk3IiB4Mj0iNjg5IiB5Mj0iOTciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTQiIHgyPSI2ODkiIHkyPSI5NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI5MiIgeDI9IjY4OSIgeTI9IjkyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijg5IiB4Mj0iNjg5IiB5Mj0iODkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODYiIHgyPSI2ODkiIHkyPSI4NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4NCIgeDI9IjY4OSIgeTI9Ijg0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjgxIiB4Mj0iNjg5IiB5Mj0iODEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzgiIHgyPSI2ODkiIHkyPSI3OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI3NiIgeDI9IjY4OSIgeTI9Ijc2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjczIiB4Mj0iNjg5IiB5Mj0iNzMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzAiIHgyPSI2ODkiIHkyPSI3MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2OCIgeDI9IjY4OSIgeTI9IjY4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjY1IiB4Mj0iNjg5IiB5Mj0iNjUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjIiIHgyPSI2ODkiIHkyPSI2MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2MCIgeDI9IjY4OSIgeTI9IjYwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjU3IiB4Mj0iNjg5IiB5Mj0iNTciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNTQiIHgyPSI2ODkiIHkyPSI1NCIvPgo8dGV4dCB4PSIzMCIgeT0iMTg2IiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiB0cmFuc2Zvcm09InJvdGF0ZSgyNzAsIDMwLCAxODYpIj4KSU5UICsgZHVlbHMgd29uIHBlciA5MAo8L3RleHQ+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI4OSIgeTE9IjMxOSIgeDI9Ijg5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEyOCIgeTE9IjMxOSIgeDI9IjEyOCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNjYiIHkxPSIzMTkiIHgyPSIxNjYiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjA1IiB5MT0iMzE5IiB4Mj0iMjA1IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI0NCIgeTE9IjMxOSIgeDI9IjI0NCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyODIiIHkxPSIzMTkiIHgyPSIyODIiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzIxIiB5MT0iMzE5IiB4Mj0iMzIxIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM2MCIgeTE9IjMxOSIgeDI9IjM2MCIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzOTgiIHkxPSIzMTkiIHgyPSIzOTgiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDM3IiB5MT0iMzE5IiB4Mj0iNDM3IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ3NiIgeTE9IjMxOSIgeDI9IjQ3NiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MTQiIHkxPSIzMTkiIHgyPSI1MTQiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUzIiB5MT0iMzE5IiB4Mj0iNTUzIiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU5MiIgeTE9IjMxOSIgeDI9IjU5MiIgeTI9IjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MzAiIHkxPSIzMTkiIHgyPSI2MzAiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjY5IiB5MT0iMzE5IiB4Mj0iNjY5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE5IiB4Mj0iNjg5IiB5Mj0iMzE5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI5MyIgeDI9IjY4OSIgeTI9IjI5MyIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjYiIHgyPSI2ODkiIHkyPSIyNjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjM5IiB4Mj0iNjg5IiB5Mj0iMjM5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxMiIgeDI9IjY4OSIgeTI9IjIxMiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxODYiIHgyPSI2ODkiIHkyPSIxODYiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTU5IiB4Mj0iNjg5IiB5Mj0iMTU5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzMiIgeDI9IjY4OSIgeTI9IjEzMiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDUiIHgyPSI2ODkiIHkyPSIxMDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzgiIHgyPSI2ODkiIHkyPSI3OCIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjksNTIgNjksMzE5ICIvPgo8dGV4dCB4PSI2MCIgeT0iMzE5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMzE5IDY5LDMxOSAiLz4KPHRleHQgeD0iNjAiIHk9IjI5MyIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC41CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDI5MyA2OSwyOTMgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyNjYiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwyNjYgNjksMjY2ICIvPgo8dGV4dCB4PSI2MCIgeT0iMjM5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoxLjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjM5IDY5LDIzOSAiLz4KPHRleHQgeD0iNjAiIHk9IjIxMiIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMi4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDIxMiA2OSwyMTIgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxODYiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxODYgNjksMTg2ICIvPgo8dGV4dCB4PSI2MCIgeT0iMTU5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgozLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMTU5IDY5LDE1OSAiLz4KPHRleHQgeD0iNjAiIHk9IjEzMiIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMy41CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDEzMiA2OSwxMzIgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxMDUiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjQuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxMDUgNjksMTA1ICIvPgo8dGV4dCB4PSI2MCIgeT0iNzgiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjQuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCw3OCA2OSw3OCAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjcwLDMyMCA2ODksMzIwICIvPgo8dGV4dCB4PSI4OSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KQW5kcmVhIEJhcnphZ2xpCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9Ijg5LDMyMCA4OSwzMjUgIi8+Cjx0ZXh0IHg9IjEyOCIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KQXNobGV5IENvbGUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTI4LDMyMCAxMjgsMzI1ICIvPgo8dGV4dCB4PSIxNjYiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkJyYW5pc2xhdiBJdmFub3ZpxIcKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTY2LDMyMCAxNjYsMzI1ICIvPgo8dGV4dCB4PSIyMDUiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkNhcmxlcyBQdXlvbAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIyMDUsMzIwIDIwNSwzMjUgIi8+Cjx0ZXh0IHg9IjI0NCIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KRGFuaWVsIEFsdmVzCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjI0NCwzMjAgMjQ0LDMyNSAiLz4KPHRleHQgeD0iMjgyIiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpGYWJpbyBDYW5uYXZhcm8KPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMjgyLDMyMCAyODIsMzI1ICIvPgo8dGV4dCB4PSIzMjEiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkdhcnkgTmV2aWxsZQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIzMjEsMzIwIDMyMSwzMjUgIi8+Cjx0ZXh0IHg9IjM2MCIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KR2VyYXJkIFBpcXXDqQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIzNjAsMzIwIDM2MCwzMjUgIi8+Cjx0ZXh0IHg9IjM5OCIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KR2lvcmdpbyBDaGllbGxpbmkKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMzk4LDMyMCAzOTgsMzI1ICIvPgo8dGV4dCB4PSI0MzciIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkphdmllciBNYXNjaGVyYW5vCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjQzNywzMjAgNDM3LDMyNSAiLz4KPHRleHQgeD0iNDc2IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpKYXZpZXIgWmFuZXR0aQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0NzYsMzIwIDQ3NiwzMjUgIi8+Cjx0ZXh0IHg9IjUxNCIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KSm9yZGkgQWxiYQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1MTQsMzIwIDUxNCwzMjUgIi8+Cjx0ZXh0IHg9IjU1MyIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KS29sbyBUb3Vyw6kKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTUzLDMyMCA1NTMsMzI1ICIvPgo8dGV4dCB4PSI1OTIiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+Ckxlb25hcmRvIEJvbnVjY2kKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTkyLDMyMCA1OTIsMzI1ICIvPgo8dGV4dCB4PSI2MzAiIHk9IjMzMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+Ck1hdHMgSHVtbWVscwo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2MzAsMzIwIDYzMCwzMjUgIi8+Cjx0ZXh0IHg9IjY2OSIgeT0iMzMwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KUGhpbGlwcCBMYWhtCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY2OSwzMjAgNjY5LDMyNSAiLz4KPHJlY3QgeD0iNzciIHk9IjIyNSIgd2lkdGg9IjExIiBoZWlnaHQ9Ijk0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iOTAiIHk9IjE5OCIgd2lkdGg9IjEwIiBoZWlnaHQ9IjEyMSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjExNiIgeT0iMTk5IiB3aWR0aD0iMTEiIGhlaWdodD0iMTIwIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMTI4IiB5PSIyMDEiIHdpZHRoPSIxMSIgaGVpZ2h0PSIxMTgiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIxNTUiIHk9IjE2NyIgd2lkdGg9IjEwIiBoZWlnaHQ9IjE1MiIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjE2NyIgeT0iMTg1IiB3aWR0aD0iMTEiIGhlaWdodD0iMTM0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMTkzIiB5PSIxODAiIHdpZHRoPSIxMSIgaGVpZ2h0PSIxMzkiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIyMDYiIHk9IjE3MCIgd2lkdGg9IjExIiBoZWlnaHQ9IjE0OSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjIzMiIgeT0iMTM5IiB3aWR0aD0iMTEiIGhlaWdodD0iMTgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMjQ0IiB5PSIxNzEiIHdpZHRoPSIxMSIgaGVpZ2h0PSIxNDgiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIyNzEiIHk9Ijg3IiB3aWR0aD0iMTEiIGhlaWdodD0iMjMyIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMjgzIiB5PSIxNzEiIHdpZHRoPSIxMSIgaGVpZ2h0PSIxNDgiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIzMDkiIHk9IjMwMCIgd2lkdGg9IjExIiBoZWlnaHQ9IjE5IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMzIyIiB5PSIyMDIiIHdpZHRoPSIxMSIgaGVpZ2h0PSIxMTciIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIzNDgiIHk9IjIxMCIgd2lkdGg9IjExIiBoZWlnaHQ9IjEwOSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjM2MCIgeT0iMTc0IiB3aWR0aD0iMTEiIGhlaWdodD0iMTQ1IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMzg3IiB5PSIxOTIiIHdpZHRoPSIxMSIgaGVpZ2h0PSIxMjciIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIzOTkiIHk9IjE5NCIgd2lkdGg9IjExIiBoZWlnaHQ9IjEyNSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjQyNSIgeT0iMTM5IiB3aWR0aD0iMTEiIGhlaWdodD0iMTgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNDM4IiB5PSIxNjgiIHdpZHRoPSIxMSIgaGVpZ2h0PSIxNTEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI0NjQiIHk9IjMxOSIgd2lkdGg9IjExIiBoZWlnaHQ9IjAiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI0NzYiIHk9IjIxOSIgd2lkdGg9IjExIiBoZWlnaHQ9IjEwMCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjUwMyIgeT0iMTg3IiB3aWR0aD0iMTEiIGhlaWdodD0iMTMyIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNTE1IiB5PSIxNzQiIHdpZHRoPSIxMSIgaGVpZ2h0PSIxNDUiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI1NDEiIHk9IjE5MiIgd2lkdGg9IjExIiBoZWlnaHQ9IjEyNyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjU1NCIgeT0iMTk4IiB3aWR0aD0iMTEiIGhlaWdodD0iMTIxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNTgwIiB5PSIyMDgiIHdpZHRoPSIxMSIgaGVpZ2h0PSIxMTEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI1OTMiIHk9IjE5NSIgd2lkdGg9IjEwIiBoZWlnaHQ9IjEyNCIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjYxOSIgeT0iMTA3IiB3aWR0aD0iMTEiIGhlaWdodD0iMjEyIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNjMxIiB5PSIxOTQiIHdpZHRoPSIxMSIgaGVpZ2h0PSIxMjUiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI2NTgiIHk9IjE0OCIgd2lkdGg9IjEwIiBoZWlnaHQ9IjE3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjY3MCIgeT0iMTk0IiB3aWR0aD0iMTEiIGhlaWdodD0iMTI1IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiLz4KPC9zdmc+)

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjM4MCIgdmlld0JveD0iMCAwIDcyMCAzODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iMzgwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KQnJhbmlzbGF2IEl2YW5vdmnEhzogaW50ZXJjZXB0aW9ucyArIGR1ZWxzIHdvbiBwZXIgOTAgYnkgc2Vhc29uCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEwMCIgeTE9IjMxOSIgeDI9IjEwMCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNjIiIHkxPSIzMTkiIHgyPSIxNjIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjI0IiB5MT0iMzE5IiB4Mj0iMjI0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI4NiIgeTE9IjMxOSIgeDI9IjI4NiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNDgiIHkxPSIzMTkiIHgyPSIzNDgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDEwIiB5MT0iMzE5IiB4Mj0iNDEwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ3MiIgeTE9IjMxOSIgeDI9IjQ3MiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MzQiIHkxPSIzMTkiIHgyPSI1MzQiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTk2IiB5MT0iMzE5IiB4Mj0iNTk2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1OCIgeTE9IjMxOSIgeDI9IjY1OCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxOSIgeDI9IjY4OSIgeTI9IjMxOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMTYiIHgyPSI2ODkiIHkyPSIzMTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzEyIiB4Mj0iNjg5IiB5Mj0iMzEyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMwOCIgeDI9IjY4OSIgeTI9IjMwOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMDQiIHgyPSI2ODkiIHkyPSIzMDQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzAwIiB4Mj0iNjg5IiB5Mj0iMzAwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI5NiIgeDI9IjY4OSIgeTI9IjI5NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTIiIHgyPSI2ODkiIHkyPSIyOTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjg4IiB4Mj0iNjg5IiB5Mj0iMjg4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI4NCIgeDI9IjY4OSIgeTI9IjI4NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODAiIHgyPSI2ODkiIHkyPSIyODAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjc2IiB4Mj0iNjg5IiB5Mj0iMjc2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3MiIgeDI9IjY4OSIgeTI9IjI3MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNjgiIHgyPSI2ODkiIHkyPSIyNjgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjY0IiB4Mj0iNjg5IiB5Mj0iMjY0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI2MCIgeDI9IjY4OSIgeTI9IjI2MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNTYiIHgyPSI2ODkiIHkyPSIyNTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjUyIiB4Mj0iNjg5IiB5Mj0iMjUyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0OCIgeDI9IjY4OSIgeTI9IjI0OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNDQiIHgyPSI2ODkiIHkyPSIyNDQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQwIiB4Mj0iNjg5IiB5Mj0iMjQwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIzNiIgeDI9IjY4OSIgeTI9IjIzNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzIiIHgyPSI2ODkiIHkyPSIyMzIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjI4IiB4Mj0iNjg5IiB5Mj0iMjI4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIyNCIgeDI9IjY4OSIgeTI9IjIyNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMjAiIHgyPSI2ODkiIHkyPSIyMjAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjE2IiB4Mj0iNjg5IiB5Mj0iMjE2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIxMiIgeDI9IjY4OSIgeTI9IjIxMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMDgiIHgyPSI2ODkiIHkyPSIyMDgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjA0IiB4Mj0iNjg5IiB5Mj0iMjA0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwMCIgeDI9IjY4OSIgeTI9IjIwMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxOTciIHgyPSI2ODkiIHkyPSIxOTciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTkzIiB4Mj0iNjg5IiB5Mj0iMTkzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4OSIgeDI9IjY4OSIgeTI9IjE4OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxODUiIHgyPSI2ODkiIHkyPSIxODUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTgxIiB4Mj0iNjg5IiB5Mj0iMTgxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE3NyIgeDI9IjY4OSIgeTI9IjE3NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNzMiIHgyPSI2ODkiIHkyPSIxNzMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTY5IiB4Mj0iNjg5IiB5Mj0iMTY5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE2NSIgeDI9IjY4OSIgeTI9IjE2NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjEiIHgyPSI2ODkiIHkyPSIxNjEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTU3IiB4Mj0iNjg5IiB5Mj0iMTU3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1MyIgeDI9IjY4OSIgeTI9IjE1MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDkiIHgyPSI2ODkiIHkyPSIxNDkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTQ1IiB4Mj0iNjg5IiB5Mj0iMTQ1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0MSIgeDI9IjY4OSIgeTI9IjE0MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMzciIHgyPSI2ODkiIHkyPSIxMzciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTMzIiB4Mj0iNjg5IiB5Mj0iMTMzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEyOSIgeDI9IjY4OSIgeTI9IjEyOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMjUiIHgyPSI2ODkiIHkyPSIxMjUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTIxIiB4Mj0iNjg5IiB5Mj0iMTIxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjExNyIgeDI9IjY4OSIgeTI9IjExNyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMTMiIHgyPSI2ODkiIHkyPSIxMTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTA5IiB4Mj0iNjg5IiB5Mj0iMTA5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEwNSIgeDI9IjY4OSIgeTI9IjEwNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDEiIHgyPSI2ODkiIHkyPSIxMDEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTciIHgyPSI2ODkiIHkyPSI5NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI5MyIgeDI9IjY4OSIgeTI9IjkzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijg5IiB4Mj0iNjg5IiB5Mj0iODkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iODUiIHgyPSI2ODkiIHkyPSI4NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4MSIgeDI9IjY4OSIgeTI9IjgxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijc4IiB4Mj0iNjg5IiB5Mj0iNzgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzQiIHgyPSI2ODkiIHkyPSI3NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI3MCIgeDI9IjY4OSIgeTI9IjcwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjY2IiB4Mj0iNjg5IiB5Mj0iNjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNjIiIHgyPSI2ODkiIHkyPSI2MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI1OCIgeDI9IjY4OSIgeTI9IjU4Ii8+Cjx0ZXh0IHg9IjMwIiB5PSIxODciIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHRyYW5zZm9ybT0icm90YXRlKDI3MCwgMzAsIDE4NykiPgpwZXIgOTAKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjI0IiB5MT0iMzE5IiB4Mj0iMjI0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzNCIgeTE9IjMxOSIgeDI9IjUzNCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxOSIgeDI9IjY4OSIgeTI9IjMxOSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODAiIHgyPSI2ODkiIHkyPSIyODAiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQwIiB4Mj0iNjg5IiB5Mj0iMjQwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwMCIgeDI9IjY4OSIgeTI9IjIwMCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjEiIHgyPSI2ODkiIHkyPSIxNjEiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTIxIiB4Mj0iNjg5IiB5Mj0iMTIxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjgxIiB4Mj0iNjg5IiB5Mj0iODEiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY5LDU0IDY5LDMxOSAiLz4KPHRleHQgeD0iNjAiIHk9IjMxOSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDMxOSA2OSwzMTkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyODAiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwyODAgNjksMjgwICIvPgo8dGV4dCB4PSI2MCIgeT0iMjQwIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoxLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjQwIDY5LDI0MCAiLz4KPHRleHQgeD0iNjAiIHk9IjIwMCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMS41CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDIwMCA2OSwyMDAgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIxNjEiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxNjEgNjksMTYxICIvPgo8dGV4dCB4PSI2MCIgeT0iMTIxIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyLjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMTIxIDY5LDEyMSAiLz4KPHRleHQgeD0iNjAiIHk9IjgxIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgozLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsODEgNjksODEgIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI3MCwzMjAgNjg5LDMyMCAiLz4KPHRleHQgeD0iMjI0IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDE1CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjIyNCwzMjAgMjI0LDMyNSAiLz4KPHRleHQgeD0iNTM0IiB5PSIzMzAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDE4CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjUzNCwzMjAgNTM0LDMyNSAiLz4KPHJlY3QgeD0iMTE2IiB5PSI4OSIgd2lkdGg9IjIxNyIgaGVpZ2h0PSIyMzAiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI0MjUiIHk9IjE2MSIgd2lkdGg9IjIxNyIgaGVpZ2h0PSIxNTgiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8L3N2Zz4=)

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

This study asked how Branislav Ivanović's per-90 output compared with the other
retired defenders and with the average defender of the same league and season —
and whether the numbers matched his reputation. The per-90 rates, head-to-head
table, benchmark ranking and season charts in the Results section answer that
question directly, within the limits of the coverage the database provides.

The analysis is fully reproducible: every table and figure is generated from the
extracted CSVs by the Rust cells in this notebook, and the same pipeline can be
applied unchanged to any other player in the "A Look Back (Player Edition)"
series.
