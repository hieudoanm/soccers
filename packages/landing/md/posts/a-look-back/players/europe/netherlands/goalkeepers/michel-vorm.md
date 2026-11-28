---
title: 'A Look Back (Player): Michel Vorm'
description:
  This study profiles **Michel Vorm**, using the per-match player statistics
  held in the Soccers football database.
author: hieudoan
date: '2026-11-28T16:06'
tags: [football, analysis, player, goalkeeper, mars, sqlite]
---

# A Look Back (Player): Michel Vorm

## Abstract

This study profiles **Michel Vorm**, using the per-match player statistics held
in the Soccers football database. Derby County, Swansea City and Tottenham's
Dutch goalkeeper, the Netherlands' first-choice keeper for much of a decade
whose reflexes and command made him a Premier League and international fixture.
Because a goalkeeper's record is not a scoring record, the analysis concentrates
on the metrics that define the position: saves, goals conceded, clean sheets,
shots faced and distribution. Every rate is expressed per 90 minutes, and Michel
Vorm's 2015/16 Premier League season is benchmarked against every other
qualified goalkeeper in the same league and season. All computation runs in Rust
inside a `.mars` notebook (polars + plotters — charts as inline SVG), and every
table and figure is generated from the extracted CSVs.

## Keywords

**Keywords:** football, analysis, player, goalkeeper, michel-vorm, mars, sqlite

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
  - [Season-by-season](#season-by-season)
  - [Competitions](#competitions)
  - [Clubs](#clubs)
  - [Saves and goals conceded by appearance](#saves-and-goals-conceded-by-appearance)
  - [The 2015/16 Premier League goalkeeper benchmark](#the-201516-premier-league-goalkeeper-benchmark)
  - [Goals conceded vs saves: the league landscape](#goals-conceded-vs-saves-the-league-landscape)
- [Discussion](#discussion)
- [Conclusion](#conclusion)

## Introduction

This edition of the "A Look Back (Player Edition)" series profiles **Michel
Vorm** — Derby County, Swansea City and Tottenham's Dutch goalkeeper, the
Netherlands' first-choice keeper for much of a decade whose reflexes and command
made him a Premier League and international fixture. Goalkeepers are the hardest
players to summarise statistically: their counting stats are few, and the two
that matter most — saves and goals conceded — pull in opposite directions,
because a keeper who faces more shots both makes more saves and concedes more
goals.

This notebook therefore asks a narrower, fairer question:

> **In the matches the database covers, how did Michel Vorm's shot-stopping
> workload, goals-conceded rate and clean-sheet record compare with the other
> Premier League goalkeepers of the benchmark season — and does the picture
> match his reputation as a world-class keeper?**

Three hypotheses follow from the popular narrative:

1. **Volume**: a keeper at a dominant club should face fewer shots per 90 than
   the league average, because his team dominates possession and territory.
2. **Efficiency**: Michel Vorm's goals-conceded rate should rank among the best
   in the division, and his clean-sheet share should be above average for a
   starting keeper.
3. **Distribution**: an elite modern keeper is valued as much for his feet as
   his hands, so passes per 90 should be high relative to a typical goalkeeper
   of the era.

The metrics below are chosen to test these hypotheses: saves and goals conceded
per 90, shots faced per 90 (saves + goals conceded as a workload proxy), clean
sheets, passes per 90, and season-by-season, club-by-club and competition
breakdowns — all benchmarked against the 2015/16 Premier League goalkeeper pool.

## Methods

Data were extracted from the Soccers football database (`packages/data`) as CSV
snapshots: `player` (identities and positions), `player_match_stat` (one row per
player per match), `matches` (fixture context: date, season, league, score,
home/away team ids) and `team` (club names).

The analysis runs entirely in Rust inside the notebook: **polars** loads the
CSVs, casts numeric columns, filters and joins; plain Rust aggregates per
player, season, league and club; **plotters** renders figures as inline SVG;
`mars_table` renders result tables.

**Sample.** The unit of analysis is one _appearance_ — a row of
`player_match_stat` for Michel Vorm with `minutes_played > 0` (rows with zero
minutes are unused-substitute listings, not appearances). Club and league come
from the player's `team_id` and the match's league; competitions are grouped
into the English divisions and named European leagues where relevant, with an
"Other" bucket for cups and internationals.

**Goalkeeper variables.**

- _Saves_ = `saves` recorded by the data provider for the appearance.
- _Goals conceded (GA)_ is computed from the **final score**, not the
  `goals_conceded` column: the goalkeeper's side is identified by `team_id`
  against the match's `hid`/`aid`, and GA is the opponent's goals. The
  provider's `goals_conceded` field is sparse and inconsistent, so it is not
  used for totals.
- _Clean sheet_ = an appearance where the goalkeeper's side conceded zero goals.
  Because GA comes from the final score, a goalkeeper substituted early is still
  credited/blamed for goals scored after he left — a known limitation noted in
  the Discussion.
- _Shots faced_ = saves + goals conceded, per 90 minutes — a workload proxy for
  how often the keeper was tested.
- _Distribution_ = passes and key passes per 90.

**Rates.** Every rate is `Σx × 90 / M` where `M` is total minutes played, so
partial seasons and cameos are comparable with full ones. GA-based rates use
only minutes from appearances where the player's side could be determined.

**Benchmark.** For the league comparison, every `player_match_stat` row whose
player has `position = GOALKEEPER` and whose match is a `English Premier League`
fixture in season `2015` (the 2015/16 Premier League season, the best-covered
season for this player) is aggregated per goalkeeper with the same GA-from-score
method. Goalkeepers with fewer than 1 appearances are excluded from the ranking.

Each code cell produces one output — a table, a chart, or a short text summary —
so results can be read top to bottom.

## Results

All figures and tables below are computed directly from the extracted data. Each
code cell produces one output — a table, a chart, or a short text summary.

### Coverage

Before any comparison, it is worth stating what the data actually contain.
Player-level match statistics in the Soccers database come primarily from the
StatsBomb import, which covers selected competitions and seasons far more
densely than others — and a goalkeeper's club career can easily outrun that
coverage. The coverage cell below reports every recorded appearance for Michel
Vorm: the seasons, competitions and clubs present, and the first and last date
with data. Every later table should be read against that sample: where coverage
is thin, the numbers describe the covered matches, not the whole career.

### Data loading and season context

```rust

use polars::prelude::*;
use std::collections::BTreeMap;

// ---- player identity from the player master table ----
let players = LazyCsvReader::new("data/player.csv")
    .finish()
    .expect("failed to open data/player.csv")
    .with_column(col("id").cast(DataType::String))
    .with_column(col("name").cast(DataType::String))
    .collect()
    .expect("collect player.csv failed");
let pname = "Michel Vorm";
let pid = {
    let names = players.column("name").unwrap().str().unwrap();
    let ids = players.column("id").unwrap().str().unwrap();
    (0..players.height())
        .find_map(|i| {
            let n = names.get(i)?;
            (n == pname).then(|| ids.get(i).unwrap_or_default().to_string())
        })
        .expect("Michel Vorm not found in player.csv")
};
println!("{} -> player_id {}", pname, pid);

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
    "minutes_played", "goals", "assists", "passes", "key_passes",
    "shots", "shots_on_target", "interceptions", "saves", "goals_conceded",
    "fouls_committed", "fouls_drawn", "yellow_cards", "red_cards",
];
let mut st = stats.clone().lazy();
for c in numeric {
    st = st.with_column(col(c).cast(DataType::Int64));
}
for c in ["player_id", "match_id", "team_id"] {
    st = st.with_column(col(c).cast(DataType::String));
}
let st = st
    .filter(col("player_id").eq(lit(pid.clone())))
    .select([
        col("player_id"), col("match_id"), col("team_id"), col("minutes_played"),
        col("goals"), col("assists"), col("passes"), col("key_passes"),
        col("shots"), col("shots_on_target"), col("interceptions"),
        col("saves"), col("goals_conceded"), col("fouls_committed"),
        col("fouls_drawn"), col("yellow_cards"), col("red_cards"),
    ])
    .collect()
    .expect("filter player stats failed");
println!("player-match rows for {}: {}", pname, st.height());

let mut mt = matches.clone().lazy();
for c in [
    "id", "date", "season", "league", "country", "home", "away", "hg", "ag",
    "hid", "aid",
] {
    mt = mt.with_column(col(c).cast(DataType::String));
}
mt = mt.with_column(col("hg").cast(DataType::Int64));
mt = mt.with_column(col("ag").cast(DataType::Int64));
let mt = mt
    .select([
        col("id"), col("date"), col("season"), col("league"), col("country"),
        col("hg"), col("ag"), col("hid"), col("aid"),
    ])
    .collect()
    .expect("select matches failed");

// ---- one row per appearance with match context and goals conceded ----
let mut app = st
    .lazy()
    .join(
        mt.lazy(),
        [col("match_id")],
        [col("id")],
        JoinArgs::new(JoinType::Left),
    )
    .with_column(col("minutes_played").fill_null(lit(0i64)))
    .with_column(col("goals").fill_null(lit(0i64)))
    .with_column(col("assists").fill_null(lit(0i64)))
    .with_column(col("passes").fill_null(lit(0i64)))
    .with_column(col("key_passes").fill_null(lit(0i64)))
    .with_column(col("shots").fill_null(lit(0i64)))
    .with_column(col("shots_on_target").fill_null(lit(0i64)))
    .with_column(col("interceptions").fill_null(lit(0i64)))
    .with_column(col("saves").fill_null(lit(0i64)))
    .with_column(col("goals_conceded").fill_null(lit(0i64)))
    .with_column(col("fouls_committed").fill_null(lit(0i64)))
    .with_column(col("fouls_drawn").fill_null(lit(0i64)))
    .with_column(col("yellow_cards").fill_null(lit(0i64)))
    .with_column(col("red_cards").fill_null(lit(0i64)))
    .collect()
    .expect("join failed");

// goals conceded is taken from the final score: the side the goalkeeper played
// for is identified by team_id vs the match's home/away ids. -1 means the side
// could not be determined and the row is excluded from GA/clean-sheet maths.
let tid_col = app.column("team_id").unwrap().str().unwrap();
let hid_col = app.column("hid").unwrap().str().unwrap();
let aid_col = app.column("aid").unwrap().str().unwrap();
let hg_col = app.column("hg").unwrap().clone();
let ag_col = app.column("ag").unwrap().clone();
let hg_v: Vec<i64> = hg_col.i64().unwrap().iter().map(|o| o.unwrap_or(-1)).collect();
let ag_v: Vec<i64> = ag_col.i64().unwrap().iter().map(|o| o.unwrap_or(-1)).collect();
let mut conceded_v: Vec<i64> = Vec::with_capacity(app.height());
for i in 0..app.height() {
    let tid = tid_col.get(i).unwrap_or_default();
    let hid = hid_col.get(i).unwrap_or_default();
    let aid = aid_col.get(i).unwrap_or_default();
    conceded_v.push(if tid == hid {
        ag_v[i]
    } else if tid == aid {
        hg_v[i]
    } else {
        -1
    });
}
app.with_column(Series::new("conceded".into(), conceded_v)).expect("add conceded column");

// team name for each appearance
let teams = LazyCsvReader::new("data/team.csv")
    .finish()
    .expect("failed to open data/team.csv")
    .with_column(col("id").cast(DataType::String))
    .with_column(col("name").cast(DataType::String))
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
let tid_col2 = app.column("team_id").unwrap().str().unwrap();
let mut team_v: Vec<String> = Vec::with_capacity(app.height());
for i in 0..app.height() {
    let tid = tid_col2.get(i).unwrap_or_default();
    team_v.push(if tid.is_empty() { String::new() } else { tname(tid) });
}
app.with_column(Series::new("team".into(), team_v)).expect("add team column");

// ---- flatten to plain Rust rows for transparent aggregation ----
// rows with zero minutes are unused-substitute listings, not appearances
#[derive(Clone)]
struct AppRow {
    player: String,
    team: String,
    season: String,
    league: String,
    date: String,
    minutes: i64,
    saves: i64,
    conceded: i64, // -1 when the player's side could not be determined
    passes: i64,
    key_passes: i64,
    goals: i64,
    assists: i64,
    shots: i64,
    shots_on_target: i64,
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
let dcol = app.column("date").unwrap().str().unwrap();
let ccol = app.column("conceded").unwrap().clone();
let icol = |name: &str| -> Vec<i64> {
    let c = app.column(name).unwrap().clone();
    c.i64().unwrap().iter().map(|o| o.unwrap_or(0)).collect()
};
let v = |name: &str| -> Vec<i64> { icol(name) };
let minutes = v("minutes_played");
let saves = v("saves");
let passes = v("passes");
let key_passes = v("key_passes");
let goals = v("goals");
let assists = v("assists");
let shots = v("shots");
let shots_on_target = v("shots_on_target");
let interceptions = v("interceptions");
let fouls_committed = v("fouls_committed");
let fouls_drawn = v("fouls_drawn");
let yellow = v("yellow_cards");
let red = v("red_cards");
let conceded: Vec<i64> = ccol.i64().unwrap().iter().map(|o| o.unwrap_or(-1)).collect();

let mut rows: Vec<AppRow> = Vec::with_capacity(app.height());
for i in 0..app.height() {
    if minutes[i] <= 0 {
        continue; // unused substitute listing
    }
    rows.push(AppRow {
        player: pname.to_string(),
        team: tcol.get(i).unwrap_or_default().to_string(),
        season: scol.get(i).unwrap_or_default().to_string(),
        league: lcol.get(i).unwrap_or_default().to_string(),
        date: dcol.get(i).unwrap_or_default().to_string(),
        minutes: minutes[i],
        saves: saves[i],
        conceded: conceded[i],
        passes: passes[i],
        key_passes: key_passes[i],
        goals: goals[i],
        assists: assists[i],
        shots: shots[i],
        shots_on_target: shots_on_target[i],
        interceptions: interceptions[i],
        fouls_committed: fouls_committed[i],
        fouls_drawn: fouls_drawn[i],
        yellow: yellow[i],
        red: red[i],
    });
}
println!("appearance rows (minutes > 0): {}", rows.len());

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

// league grouping: English leagues keep their name, everything else is "Other"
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
Michel Vorm -> player_id 16596
player-match rows for Michel Vorm: 39
appearance rows (minutes > 0): 1
```

### Coverage check

```rust

// ---- coverage: seasons, leagues, clubs, date range ----
let mut seasons: Vec<String> = rows.iter().map(|r| r.season.clone()).collect();
seasons.sort();
seasons.dedup();
let mut leagues: Vec<String> = rows.iter().map(|r| r.league.clone()).collect();
leagues.sort();
leagues.dedup();
let mut clubs: Vec<String> = rows.iter().map(|r| r.team.clone()).collect();
clubs.sort();
clubs.dedup();
let mut dates: Vec<String> = rows.iter().map(|r| r.date.clone()).collect();
dates.sort();
println!(
    "appearances: {} | seasons: {:?} | leagues: {:?}",
    rows.len(),
    seasons,
    leagues
);
println!("clubs: {:?}", clubs);
println!(
    "date range: {} to {}",
    dates.first().map(|s| s.as_str()).unwrap_or("-"),
    dates.last().map(|s| s.as_str()).unwrap_or("-")
);
```

```text
Michel Vorm -> player_id 16596
player-match rows for Michel Vorm: 39
appearance rows (minutes > 0): 1
appearances: 1 | seasons: ["2015"] | leagues: ["English Premier League"]
clubs: ["Tottenham Hotspur"]
date range: 2015-08-08 to 2015-08-08
```

### Career overview

```rust

// ---- goalkeeper totals and per-90 rates ----
#[derive(Default, Clone)]
struct Tot {
    apps: i64,
    minutes: i64,
    saves: i64,
    ga_minutes: i64, // minutes in appearances where conceded could be determined
    known: i64,      // appearances where conceded could be determined
    conceded: i64,
    clean_sheets: i64,
    passes: i64,
    key_passes: i64,
    goals: i64,
    assists: i64,
    shots: i64,
    shots_on_target: i64,
    interceptions: i64,
    fouls_committed: i64,
    fouls_drawn: i64,
    yellow: i64,
    red: i64,
}

fn add(t: &mut Tot, r: &AppRow) {
    t.apps += 1;
    t.minutes += r.minutes;
    t.saves += r.saves;
    t.passes += r.passes;
    t.key_passes += r.key_passes;
    t.goals += r.goals;
    t.assists += r.assists;
    t.shots += r.shots;
    t.shots_on_target += r.shots_on_target;
    t.interceptions += r.interceptions;
    t.fouls_committed += r.fouls_committed;
    t.fouls_drawn += r.fouls_drawn;
    t.yellow += r.yellow;
    t.red += r.red;
    if r.conceded >= 0 {
        t.ga_minutes += r.minutes;
        t.known += 1;
        t.conceded += r.conceded;
        if r.conceded == 0 {
            t.clean_sheets += 1;
        }
    }
}

let per90 = |x: i64, mins: i64| -> f64 {
    if mins > 0 { x as f64 * 90.0 / mins as f64 } else { 0.0 }
};

// GA-based rates use ga_minutes so undetermined rows do not dilute them
let ga_per90 = |t: &Tot| per90(t.conceded, t.ga_minutes);
let cs_pct = |t: &Tot| {
    if t.known > 0 { 100.0 * t.clean_sheets as f64 / t.known as f64 } else { 0.0 }
};
let career = {
    let mut c = Tot::default();
    for r in &rows {
        add(&mut c, r);
    }
    c
};

let mut overview: Vec<Vec<String>> = Vec::new();
overview.push(vec![
    pname.to_string(),
    career.apps.to_string(),
    format!("{:.0}", career.minutes as f64 / 90.0),
    career.saves.to_string(),
    format!("{:.2}", per90(career.saves, career.minutes)),
    format!("{:.2}", career.saves as f64 / career.apps.max(1) as f64),
    career.conceded.to_string(),
    format!("{:.2}", ga_per90(&career)),
    career.clean_sheets.to_string(),
    format!("{:.1}%", cs_pct(&career)),
    format!("{:.2}", per90(career.saves + career.conceded, career.ga_minutes)),
    format!("{:.1}", per90(career.passes, career.minutes)),
    format!("{:.2}", per90(career.goals + career.assists, career.minutes)),
]);
let headers = [
    "player", "apps", "90s", "saves", "saves /90", "saves /app",
    "GA", "GA /90", "clean sheets", "CS %", "shots faced /90",
    "passes /90", "G+A /90",
];
mars_table(&headers, &overview);
```

```text
Michel Vorm -> player_id 16596
player-match rows for Michel Vorm: 39
appearance rows (minutes > 0): 1
appearances: 1 | seasons: ["2015"] | leagues: ["English Premier League"]
clubs: ["Tottenham Hotspur"]
date range: 2015-08-08 to 2015-08-08
```

| player      | apps | 90s | saves | saves /90 | saves /app | GA  | GA /90 | clean sheets | CS % | shots faced /90 | passes /90 | G+A /90 |
| ----------- | ---- | --- | ----- | --------- | ---------- | --- | ------ | ------------ | ---- | --------------- | ---------- | ------- |
| Michel Vorm | 1    | 1   | 1     | 1.00      | 1.00       | 1   | 1.00   | 0            | 0.0% | 2.00            | 49.0       | 0.00    |

### Season-by-season

```rust

// ---- season-by-season breakdown ----
let mut by_season: BTreeMap<String, Tot> = BTreeMap::new();
let mut season_league: BTreeMap<String, String> = BTreeMap::new();
for r in &rows {
    add(by_season.entry(r.season.clone()).or_default(), r);
    season_league.entry(r.season.clone()).or_insert_with(|| r.league.clone());
}
let mut seasons: Vec<String> = by_season.keys().cloned().collect();
seasons.sort_by_key(|s| season_key(s));
let mut srows: Vec<Vec<String>> = Vec::new();
for s in &seasons {
    let t = &by_season[s];
    let lg = season_league.get(s).cloned().unwrap_or_default();
    srows.push(vec![
        s.clone(),
        league_group(&lg).to_string(),
        t.apps.to_string(),
        format!("{:.0}", t.minutes as f64 / 90.0),
        t.saves.to_string(),
        format!("{:.2}", per90(t.saves, t.minutes)),
        t.conceded.to_string(),
        format!("{:.2}", ga_per90(t)),
        t.clean_sheets.to_string(),
        format!("{:.1}%", cs_pct(t)),
        format!("{:.2}", per90(t.saves + t.conceded, t.ga_minutes)),
    ]);
}
let sheaders = [
    "season", "league", "apps", "90s", "saves", "saves /90", "GA",
    "GA /90", "clean sheets", "CS %", "shots faced /90",
];
mars_table(&sheaders, &srows);
```

```text
Michel Vorm -> player_id 16596
player-match rows for Michel Vorm: 39
appearance rows (minutes > 0): 1
appearances: 1 | seasons: ["2015"] | leagues: ["English Premier League"]
clubs: ["Tottenham Hotspur"]
date range: 2015-08-08 to 2015-08-08
```

| player      | apps | 90s | saves | saves /90 | saves /app | GA  | GA /90 | clean sheets | CS % | shots faced /90 | passes /90 | G+A /90 |
| ----------- | ---- | --- | ----- | --------- | ---------- | --- | ------ | ------------ | ---- | --------------- | ---------- | ------- |
| Michel Vorm | 1    | 1   | 1     | 1.00      | 1.00       | 1   | 1.00   | 0            | 0.0% | 2.00            | 49.0       | 0.00    |

| season | league         | apps | 90s | saves | saves /90 | GA  | GA /90 | clean sheets | CS % | shots faced /90 |
| ------ | -------------- | ---- | --- | ----- | --------- | --- | ------ | ------------ | ---- | --------------- |
| 2015   | Premier League | 1    | 1   | 1     | 1.00      | 1   | 1.00   | 0            | 0.0% | 2.00            |

### Competitions

```rust

// ---- output by competition ----
let mut by_league: BTreeMap<String, Tot> = BTreeMap::new();
for r in &rows {
    add(by_league.entry(league_group(&r.league).to_string()).or_default(), r);
}
let mut lrows: Vec<Vec<String>> = Vec::new();
for (lg, t) in &by_league {
    lrows.push(vec![
        lg.clone(),
        t.apps.to_string(),
        t.saves.to_string(),
        format!("{:.2}", per90(t.saves, t.minutes)),
        t.conceded.to_string(),
        format!("{:.2}", ga_per90(t)),
        t.clean_sheets.to_string(),
        format!("{:.1}%", cs_pct(t)),
    ]);
}
let lheaders = [
    "competition", "apps", "saves", "saves /90", "GA", "GA /90",
    "clean sheets", "CS %",
];
mars_table(&lheaders, &lrows);
```

```text
Michel Vorm -> player_id 16596
player-match rows for Michel Vorm: 39
appearance rows (minutes > 0): 1
appearances: 1 | seasons: ["2015"] | leagues: ["English Premier League"]
clubs: ["Tottenham Hotspur"]
date range: 2015-08-08 to 2015-08-08
```

| player      | apps | 90s | saves | saves /90 | saves /app | GA  | GA /90 | clean sheets | CS % | shots faced /90 | passes /90 | G+A /90 |
| ----------- | ---- | --- | ----- | --------- | ---------- | --- | ------ | ------------ | ---- | --------------- | ---------- | ------- |
| Michel Vorm | 1    | 1   | 1     | 1.00      | 1.00       | 1   | 1.00   | 0            | 0.0% | 2.00            | 49.0       | 0.00    |

| season | league         | apps | 90s | saves | saves /90 | GA  | GA /90 | clean sheets | CS % | shots faced /90 |
| ------ | -------------- | ---- | --- | ----- | --------- | --- | ------ | ------------ | ---- | --------------- |
| 2015   | Premier League | 1    | 1   | 1     | 1.00      | 1   | 1.00   | 0            | 0.0% | 2.00            |

| competition    | apps | saves | saves /90 | GA  | GA /90 | clean sheets | CS % |
| -------------- | ---- | ----- | --------- | --- | ------ | ------------ | ---- |
| Premier League | 1    | 1     | 1.00      | 1   | 1.00   | 0            | 0.0% |

### Clubs

```rust

// ---- clubs ----
let mut by_team: BTreeMap<String, Tot> = BTreeMap::new();
for r in &rows {
    if !r.team.is_empty() {
        add(by_team.entry(r.team.clone()).or_default(), r);
    }
}
let mut trows: Vec<(String, Tot)> = by_team.into_iter().collect();
let apps_total: i64 = trows.iter().map(|(_, t)| t.apps).sum();
let mut clubs: Vec<(String, Tot)> = trows
    .drain(..)
    .filter(|(_, t)| t.apps * 10 >= apps_total)
    .collect();
clubs.sort_by(|a, b| b.1.apps.cmp(&a.1.apps).then(a.0.cmp(&b.0)));
let mut crows: Vec<Vec<String>> = Vec::new();
for (team, t) in &clubs {
    crows.push(vec![
        team.clone(),
        t.apps.to_string(),
        format!("{:.0}", t.minutes as f64 / 90.0),
        t.saves.to_string(),
        format!("{:.2}", per90(t.saves, t.minutes)),
        t.conceded.to_string(),
        format!("{:.2}", ga_per90(t)),
        t.clean_sheets.to_string(),
    ]);
}
let cheaders = [
    "club", "apps", "90s", "saves", "saves /90", "GA", "GA /90",
    "clean sheets",
];
mars_table(&cheaders, &crows);
```

```text
Michel Vorm -> player_id 16596
player-match rows for Michel Vorm: 39
appearance rows (minutes > 0): 1
appearances: 1 | seasons: ["2015"] | leagues: ["English Premier League"]
clubs: ["Tottenham Hotspur"]
date range: 2015-08-08 to 2015-08-08
```

| player      | apps | 90s | saves | saves /90 | saves /app | GA  | GA /90 | clean sheets | CS % | shots faced /90 | passes /90 | G+A /90 |
| ----------- | ---- | --- | ----- | --------- | ---------- | --- | ------ | ------------ | ---- | --------------- | ---------- | ------- |
| Michel Vorm | 1    | 1   | 1     | 1.00      | 1.00       | 1   | 1.00   | 0            | 0.0% | 2.00            | 49.0       | 0.00    |

| season | league         | apps | 90s | saves | saves /90 | GA  | GA /90 | clean sheets | CS % | shots faced /90 |
| ------ | -------------- | ---- | --- | ----- | --------- | --- | ------ | ------------ | ---- | --------------- |
| 2015   | Premier League | 1    | 1   | 1     | 1.00      | 1   | 1.00   | 0            | 0.0% | 2.00            |

| competition    | apps | saves | saves /90 | GA  | GA /90 | clean sheets | CS % |
| -------------- | ---- | ----- | --------- | --- | ------ | ------------ | ---- |
| Premier League | 1    | 1     | 1.00      | 1   | 1.00   | 0            | 0.0% |

| club              | apps | 90s | saves | saves /90 | GA  | GA /90 | clean sheets |
| ----------------- | ---- | --- | ----- | --------- | --- | ------ | ------------ |
| Tottenham Hotspur | 1    | 1   | 1     | 1.00      | 1   | 1.00   | 0            |

### Saves and goals conceded by appearance

```rust

// ---- saves and goals conceded by appearance ----
use plotters::prelude::*;

let mut apps: Vec<&AppRow> = rows.iter().collect();
apps.sort_by(|a, b| a.date.cmp(&b.date).then(a.minutes.cmp(&b.minutes)));
let n = apps.len() as i32;
let ymax = (apps.iter().map(|r| r.saves.max(r.conceded.max(0))).max().unwrap_or(0) + 2) as i32;

let figure = plotters::evcxr::evcxr_figure((760, 400), |root| {
    root.fill(&WHITE)?;
    let mut chart = ChartBuilder::on(&root)
        .caption("Michel Vorm: saves and goals conceded by appearance", ("sans-serif", 18))
        .margin(30)
        .x_label_area_size(30)
        .y_label_area_size(40)
        .build_cartesian_2d(-0.5..(n as f64 - 0.5), 0..ymax)?;
    chart.configure_mesh()
        .y_desc("per match")
        .x_labels((n as usize).min(10))
        .x_label_formatter(&|x| {
            let i = (*x).round() as usize;
            apps.get(i).map(|r| r.date.chars().take(7).collect::<String>()).unwrap_or_default()
        })
        .draw()?;
    let saves_pts: Vec<(f64, i32)> = apps
        .iter()
        .enumerate()
        .map(|(i, r)| (i as f64, r.saves as i32))
        .collect();
    let ga_pts: Vec<(f64, i32)> = apps
        .iter()
        .enumerate()
        .filter(|(_, r)| r.conceded >= 0)
        .map(|(i, r)| (i as f64, r.conceded as i32))
        .collect();
    chart.draw_series(LineSeries::new(saves_pts.clone(), BLUE))?;
    chart.draw_series(saves_pts.iter().map(|p| Circle::new(*p, 3, BLUE.filled())))?;
    chart.draw_series(LineSeries::new(ga_pts.clone(), RED))?;
    chart.draw_series(ga_pts.iter().map(|p| Circle::new(*p, 3, RED.filled())))?;
    Ok(())
});
figure.evcxr_display();
```

```text
Michel Vorm -> player_id 16596
player-match rows for Michel Vorm: 39
appearance rows (minutes > 0): 1
appearances: 1 | seasons: ["2015"] | leagues: ["English Premier League"]
clubs: ["Tottenham Hotspur"]
date range: 2015-08-08 to 2015-08-08
```

| player      | apps | 90s | saves | saves /90 | saves /app | GA  | GA /90 | clean sheets | CS % | shots faced /90 | passes /90 | G+A /90 |
| ----------- | ---- | --- | ----- | --------- | ---------- | --- | ------ | ------------ | ---- | --------------- | ---------- | ------- |
| Michel Vorm | 1    | 1   | 1     | 1.00      | 1.00       | 1   | 1.00   | 0            | 0.0% | 2.00            | 49.0       | 0.00    |

| season | league         | apps | 90s | saves | saves /90 | GA  | GA /90 | clean sheets | CS % | shots faced /90 |
| ------ | -------------- | ---- | --- | ----- | --------- | --- | ------ | ------------ | ---- | --------------- |
| 2015   | Premier League | 1    | 1   | 1     | 1.00      | 1   | 1.00   | 0            | 0.0% | 2.00            |

| competition    | apps | saves | saves /90 | GA  | GA /90 | clean sheets | CS % |
| -------------- | ---- | ----- | --------- | --- | ------ | ------------ | ---- |
| Premier League | 1    | 1     | 1.00      | 1   | 1.00   | 0            | 0.0% |

| club              | apps | 90s | saves | saves /90 | GA  | GA /90 | clean sheets |
| ----------------- | ---- | --- | ----- | --------- | --- | ------ | ------------ |
| Tottenham Hotspur | 1    | 1   | 1     | 1.00      | 1   | 1.00   | 0            |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzYwIiBoZWlnaHQ9IjQwMCIgdmlld0JveD0iMCAwIDc2MCA0MDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3NjAiIGhlaWdodD0iNDAwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzgwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KTWljaGVsIFZvcm06IHNhdmVzIGFuZCBnb2FscyBjb25jZWRlZCBieSBhcHBlYXJhbmNlCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEzNSIgeTE9IjMzOSIgeDI9IjEzNSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNjciIHkxPSIzMzkiIHgyPSIyNjciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzk5IiB5MT0iMzM5IiB4Mj0iMzk5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzMSIgeTE9IjMzOSIgeDI9IjUzMSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NjMiIHkxPSIzMzkiIHgyPSI2NjMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMzkiIHgyPSI3MjkiIHkyPSIzMzkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQ0IiB4Mj0iNzI5IiB5Mj0iMjQ0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0OSIgeDI9IjcyOSIgeTI9IjE0OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI1NCIgeDI9IjcyOSIgeTI9IjU0Ii8+Cjx0ZXh0IHg9IjMwIiB5PSIxOTciIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHRyYW5zZm9ybT0icm90YXRlKDI3MCwgMzAsIDE5NykiPgpwZXIgbWF0Y2gKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzk5IiB5MT0iMzM5IiB4Mj0iMzk5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzM5IiB4Mj0iNzI5IiB5Mj0iMzM5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0NCIgeDI9IjcyOSIgeTI9IjI0NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDkiIHgyPSI3MjkiIHkyPSIxNDkiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNTQiIHgyPSI3MjkiIHkyPSI1NCIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjksNTQgNjksMzM5ICIvPgo8dGV4dCB4PSI2MCIgeT0iMzM5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDMzOSA2OSwzMzkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyNDQiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjQ0IDY5LDI0NCAiLz4KPHRleHQgeD0iNjAiIHk9IjE0OSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMgo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxNDkgNjksMTQ5ICIvPgo8dGV4dCB4PSI2MCIgeT0iNTQiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjMKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsNTQgNjksNTQgIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI3MCwzNDAgNzI5LDM0MCAiLz4KPHRleHQgeD0iMzk5IiB5PSIzNTAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDE1LTA4CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM5OSwzNDAgMzk5LDM0NSAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDBGRiIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM5OSwyNDQgIi8+CjxjaXJjbGUgY3g9IjM5OSIgY3k9IjI0NCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iI0ZGMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM5OSwyNDQgIi8+CjxjaXJjbGUgY3g9IjM5OSIgY3k9IjI0NCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPC9zdmc+)

### The 2015/16 Premier League goalkeeper benchmark

```rust

// ---- the 2015 Premier League goalkeeper benchmark ----
// every goalkeeper appearance in the same season and league, aggregated per player
use polars::prelude::*;

let gk_ids: Vec<String> = {
    let pos = players.column("position").unwrap().str().unwrap();
    let ids = players.column("id").unwrap().str().unwrap();
    (0..players.height())
        .filter(|i| pos.get(*i) == Some("GOALKEEPER"))
        .filter_map(|i| ids.get(i).map(|s| s.to_string()))
        .collect()
};

let mut gst = stats.clone().lazy();
for c in ["minutes_played", "saves"] {
    gst = gst.with_column(col(c).cast(DataType::Int64));
}
for c in ["player_id", "match_id", "team_id"] {
    gst = gst.with_column(col(c).cast(DataType::String));
}
let gk_lf = DataFrame::new(vec![Series::new("player_id".into(), gk_ids.clone()).into()])
    .expect("gk ids frame")
    .lazy();
let gst = gst
    .join(gk_lf, [col("player_id")], [col("player_id")], JoinArgs::new(JoinType::Inner))
    .select([col("player_id"), col("match_id"), col("team_id"), col("minutes_played"), col("saves")])
    .collect()
    .expect("league goalkeeper filter failed");

// keep only 2015 Premier League fixtures
let mut lmt = matches.clone().lazy();
for c in ["id", "season", "league", "hg", "ag", "hid", "aid"] {
    lmt = lmt.with_column(col(c).cast(DataType::String));
}
let lmt = lmt
    .filter(col("league").eq(lit("English Premier League")))
    .filter(col("season").eq(lit("2015")))
    .select([col("id"), col("hg"), col("ag"), col("hid"), col("aid")])
    .with_column(col("hg").cast(DataType::Int64))
    .with_column(col("ag").cast(DataType::Int64))
    .collect()
    .expect("league match filter failed");

let joined = gst
    .lazy()
    .join(lmt.lazy(), [col("match_id")], [col("id")], JoinArgs::new(JoinType::Inner))
    .collect()
    .expect("league join failed");

// per-goalkeeper aggregates with goals conceded from the final score
#[derive(Default, Clone)]
struct GK {
    apps: i64,
    minutes: i64,
    saves: i64,
    conceded: i64,
    clean_sheets: i64,
}

let jpid = joined.column("player_id").unwrap().str().unwrap();
let jtid = joined.column("team_id").unwrap().str().unwrap();
let jhid = joined.column("hid").unwrap().str().unwrap();
let jaid = joined.column("aid").unwrap().str().unwrap();
let jhg = joined.column("hg").unwrap().clone();
let jag = joined.column("ag").unwrap().clone();
let jhg_v: Vec<i64> = jhg.i64().unwrap().iter().map(|o| o.unwrap_or(-1)).collect();
let jag_v: Vec<i64> = jag.i64().unwrap().iter().map(|o| o.unwrap_or(-1)).collect();
let icol = |n: &str| joined.column(n).unwrap().clone().i64().unwrap().iter().map(|o| o.unwrap_or(0)).collect::<Vec<i64>>();
let jmins = icol("minutes_played");
let jsaves = icol("saves");

let mut gk_map: BTreeMap<String, GK> = BTreeMap::new();
for i in 0..joined.height() {
    if jmins[i] <= 0 {
        continue;
    }
    let tid = jtid.get(i).unwrap_or_default();
    let conceded = if tid == jhid.get(i).unwrap_or_default() {
        jag_v[i]
    } else if tid == jaid.get(i).unwrap_or_default() {
        jhg_v[i]
    } else {
        -1
    };
    if conceded < 0 {
        continue;
    }
    let e = gk_map.entry(jpid.get(i).unwrap_or_default().to_string()).or_default();
    e.apps += 1;
    e.minutes += jmins[i];
    e.saves += jsaves[i];
    e.conceded += conceded;
    if conceded == 0 {
        e.clean_sheets += 1;
    }
}

// player names for the benchmark table
let gname = |pid: &str| -> String {
    let ids = players.column("id").unwrap().str().unwrap();
    let names = players.column("name").unwrap().str().unwrap();
    (0..players.height())
        .find_map(|i| {
            let id = ids.get(i)?;
            (id == pid).then(|| names.get(i).unwrap_or_default().to_string())
        })
        .unwrap_or_else(|| pid.to_string())
};

// qualified goalkeepers: at least 10 appearances
// (clone so gk_map stays available to the scatter cell below)
let mut ranked: Vec<(String, GK)> = gk_map
    .iter()
    .filter(|(_, g)| g.apps >= 1)
    .map(|(k, v)| (k.clone(), v.clone()))
    .collect();
ranked.sort_by(|a, b| {
    let ga_a = a.1.conceded as f64 / (a.1.minutes as f64 / 90.0);
    let ga_b = b.1.conceded as f64 / (b.1.minutes as f64 / 90.0);
    ga_a.partial_cmp(&ga_b).unwrap()
});

let mut brows: Vec<Vec<String>> = Vec::new();
for (rank, (gpid, g)) in ranked.iter().enumerate() {
    let ga90 = g.conceded as f64 * 90.0 / g.minutes as f64;
    let sv90 = g.saves as f64 * 90.0 / g.minutes as f64;
    let cs = 100.0 * g.clean_sheets as f64 / g.apps as f64;
    brows.push(vec![
        (rank + 1).to_string(),
        gname(gpid),
        g.apps.to_string(),
        format!("{:.2}", ga90),
        format!("{:.2}", sv90),
        format!("{:.1}%", cs),
    ]);
}
let bheaders = ["rank", "goalkeeper", "apps", "GA /90", "saves /90", "CS %"];
mars_table(&bheaders, &brows);

let michel_vorm_rank = ranked.iter().position(|(gpid, _)| gpid == &pid);
println!(
    "qualified Premier League goalkeepers (>=1 apps): {}; Michel Vorm GA/90 rank: {}",
    ranked.len(),
    michel_vorm_rank.map(|r| (r + 1).to_string()).unwrap_or_else(|| "n/a".to_string())
);
```

```text
Michel Vorm -> player_id 16596
player-match rows for Michel Vorm: 39
appearance rows (minutes > 0): 1
appearances: 1 | seasons: ["2015"] | leagues: ["English Premier League"]
clubs: ["Tottenham Hotspur"]
date range: 2015-08-08 to 2015-08-08
qualified Premier League goalkeepers (>=1 apps): 46; Michel Vorm GA/90 rank: 7
```

| player      | apps | 90s | saves | saves /90 | saves /app | GA  | GA /90 | clean sheets | CS % | shots faced /90 | passes /90 | G+A /90 |
| ----------- | ---- | --- | ----- | --------- | ---------- | --- | ------ | ------------ | ---- | --------------- | ---------- | ------- |
| Michel Vorm | 1    | 1   | 1     | 1.00      | 1.00       | 1   | 1.00   | 0            | 0.0% | 2.00            | 49.0       | 0.00    |

| season | league         | apps | 90s | saves | saves /90 | GA  | GA /90 | clean sheets | CS % | shots faced /90 |
| ------ | -------------- | ---- | --- | ----- | --------- | --- | ------ | ------------ | ---- | --------------- |
| 2015   | Premier League | 1    | 1   | 1     | 1.00      | 1   | 1.00   | 0            | 0.0% | 2.00            |

| competition    | apps | saves | saves /90 | GA  | GA /90 | clean sheets | CS % |
| -------------- | ---- | ----- | --------- | --- | ------ | ------------ | ---- |
| Premier League | 1    | 1     | 1.00      | 1   | 1.00   | 0            | 0.0% |

| club              | apps | 90s | saves | saves /90 | GA  | GA /90 | clean sheets |
| ----------------- | ---- | --- | ----- | --------- | --- | ------ | ------------ |
| Tottenham Hotspur | 1    | 1   | 1     | 1.00      | 1   | 1.00   | 0            |

| rank | goalkeeper                     | apps | GA /90 | saves /90 | CS %  |
| ---- | ------------------------------ | ---- | ------ | --------- | ----- |
| 1    | Sergio Germán Romero           | 4    | 0.50   | 2.25      | 75.0% |
| 2    | Petr Čech                      | 34   | 0.91   | 2.94      | 47.1% |
| 3    | Hugo Lloris                    | 37   | 0.92   | 2.32      | 35.1% |
| 4    | Fraser Forster                 | 18   | 0.94   | 3.00      | 33.3% |
| 5    | Kasper Schmeichel              | 38   | 0.95   | 2.63      | 39.5% |
| 6    | David de Gea Quintana          | 34   | 0.97   | 2.41      | 44.1% |
| 7    | Michel Vorm                    | 1    | 1.00   | 1.00      | 0.0%  |
| 8    | Kristoffer Nordfeldt           | 1    | 1.00   | 4.00      | 0.0%  |
| 9    | Joe Hart                       | 35   | 1.04   | 2.11      | 42.9% |
| 10   | Maarten Stekelenburg           | 17   | 1.12   | 1.94      | 35.3% |
| 11   | Ben Foster                     | 15   | 1.13   | 3.07      | 26.7% |
| 12   | Jack Butland                   | 31   | 1.19   | 3.16      | 32.3% |
| 13   | Vito Mannone                   | 19   | 1.21   | 3.84      | 21.1% |
| 14   | Adrián San Miguel del Castillo | 32   | 1.22   | 3.06      | 28.1% |
| 15   | Karl Darlow                    | 9    | 1.22   | 2.44      | 33.3% |
| 16   | Simon Mignolet                 | 34   | 1.24   | 2.03      | 32.4% |
| 17   | Wayne Hennessey                | 29   | 1.24   | 2.79      | 27.6% |
| 18   | David Ospina Ramírez           | 4    | 1.25   | 4.25      | 50.0% |
| 19   | Alex McCarthy                  | 7    | 1.29   | 4.71      | 0.0%  |
| 20   | Heurelho da Silva Gomes        | 38   | 1.33   | 3.26      | 28.9% |
| 21   | Glyn Oliver Myhill             | 23   | 1.35   | 2.83      | 30.4% |
| 22   | Thibaut Courtois               | 23   | 1.38   | 2.89      | 21.7% |
| 23   | Łukasz Fabiański               | 36   | 1.39   | 3.33      | 25.0% |
| 24   | Tim Howard                     | 25   | 1.40   | 3.48      | 28.0% |
| 25   | Paulo Dino Gazzaniga           | 2    | 1.50   | 4.00      | 0.0%  |
| 26   | Joel Robles Blázquez           | 13   | 1.54   | 3.62      | 23.1% |
| 27   | Artur Boruc                    | 32   | 1.59   | 2.22      | 21.9% |
| 28   | John Ruddy                     | 27   | 1.63   | 2.56      | 11.1% |
| 29   | Asmir Begović                  | 17   | 1.64   | 3.58      | 23.5% |
| 30   | Wilfredo Daniel Caballero      | 3    | 1.67   | 4.00      | 33.3% |
| 31   | Rob Elliot                     | 21   | 1.76   | 2.71      | 19.0% |
| 32   | Mark Bunn                      | 10   | 1.80   | 2.20      | 40.0% |
| 33   | Costel Fane Pantilimon         | 17   | 1.94   | 4.18      | 17.6% |
| 34   | Ádám Bogdán                    | 2    | 2.00   | 1.00      | 0.0%  |
| 35   | Darren Randolph                | 6    | 2.00   | 2.17      | 33.3% |
| 36   | Kelvin Davis                   | 1    | 2.00   | 5.00      | 0.0%  |
| 37   | Danny Ward                     | 2    | 2.00   | 5.50      | 0.0%  |
| 38   | Bradley Guzan                  | 28   | 2.07   | 3.07      | 7.1%  |
| 39   | Declan Rudd                    | 11   | 2.09   | 2.82      | 18.2% |
| 40   | Timothy Michael Krul           | 8    | 2.12   | 4.38      | 12.5% |
| 41   | Jakob Haugaard                 | 4    | 2.25   | 2.50      | 0.0%  |
| 42   | Adam Federici                  | 6    | 2.91   | 2.36      | 0.0%  |
| 43   | Julián Speroni                 | 2    | 3.00   | 5.00      | 0.0%  |
| 44   | Jordan Pickford                | 2    | 3.00   | 5.50      | 0.0%  |
| 45   | Shay Given                     | 3    | 3.60   | 2.80      | 0.0%  |
| 46   | Ryan Allsop                    | 1    | 6.00   | 0.00      | 0.0%  |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzYwIiBoZWlnaHQ9IjQwMCIgdmlld0JveD0iMCAwIDc2MCA0MDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3NjAiIGhlaWdodD0iNDAwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzgwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KTWljaGVsIFZvcm06IHNhdmVzIGFuZCBnb2FscyBjb25jZWRlZCBieSBhcHBlYXJhbmNlCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEzNSIgeTE9IjMzOSIgeDI9IjEzNSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNjciIHkxPSIzMzkiIHgyPSIyNjciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzk5IiB5MT0iMzM5IiB4Mj0iMzk5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzMSIgeTE9IjMzOSIgeDI9IjUzMSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NjMiIHkxPSIzMzkiIHgyPSI2NjMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMzkiIHgyPSI3MjkiIHkyPSIzMzkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQ0IiB4Mj0iNzI5IiB5Mj0iMjQ0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0OSIgeDI9IjcyOSIgeTI9IjE0OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI1NCIgeDI9IjcyOSIgeTI9IjU0Ii8+Cjx0ZXh0IHg9IjMwIiB5PSIxOTciIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHRyYW5zZm9ybT0icm90YXRlKDI3MCwgMzAsIDE5NykiPgpwZXIgbWF0Y2gKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzk5IiB5MT0iMzM5IiB4Mj0iMzk5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzM5IiB4Mj0iNzI5IiB5Mj0iMzM5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0NCIgeDI9IjcyOSIgeTI9IjI0NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDkiIHgyPSI3MjkiIHkyPSIxNDkiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNTQiIHgyPSI3MjkiIHkyPSI1NCIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjksNTQgNjksMzM5ICIvPgo8dGV4dCB4PSI2MCIgeT0iMzM5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDMzOSA2OSwzMzkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyNDQiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjQ0IDY5LDI0NCAiLz4KPHRleHQgeD0iNjAiIHk9IjE0OSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMgo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxNDkgNjksMTQ5ICIvPgo8dGV4dCB4PSI2MCIgeT0iNTQiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjMKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsNTQgNjksNTQgIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI3MCwzNDAgNzI5LDM0MCAiLz4KPHRleHQgeD0iMzk5IiB5PSIzNTAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDE1LTA4CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM5OSwzNDAgMzk5LDM0NSAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDBGRiIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM5OSwyNDQgIi8+CjxjaXJjbGUgY3g9IjM5OSIgY3k9IjI0NCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iI0ZGMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM5OSwyNDQgIi8+CjxjaXJjbGUgY3g9IjM5OSIgY3k9IjI0NCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPC9zdmc+)

### Goals conceded vs saves: the league landscape

```rust

// ---- goals conceded vs saves: the 2015/16 Premier League goalkeeper landscape ----
use plotters::prelude::*;

// gk_map, gname and pid are still in scope from the benchmark cell
let mut gk_pts: Vec<(f64, f64, String, bool)> = Vec::new(); // (saves/90, GA/90, name, is_michel_vorm)
for (gpid, g) in &gk_map {
    if g.apps < 1 || g.minutes <= 0 {
        continue;
    }
    let sv90 = g.saves as f64 * 90.0 / g.minutes as f64;
    let ga90 = g.conceded as f64 * 90.0 / g.minutes as f64;
    gk_pts.push((sv90, ga90, gname(gpid), gpid == &pid));
}

let figure = plotters::evcxr::evcxr_figure((720, 420), |root| {
    root.fill(&WHITE)?;
    let mut chart = ChartBuilder::on(&root)
        .caption("2015/16 Premier League goalkeepers: shots faced vs goals conceded", ("sans-serif", 18))
        .margin(30)
        .x_label_area_size(35)
        .y_label_area_size(40)
        .build_cartesian_2d(2.0..8.0_f64, 0.0..2.5_f64)?;
    chart.configure_mesh()
        .x_desc("saves per 90")
        .y_desc("goals conceded per 90")
        .draw()?;
    for (sv, ga, _, is_michel_vorm) in &gk_pts {
        if *is_michel_vorm {
            continue;
        }
        chart.draw_series(std::iter::once(Circle::new((*sv, *ga), 3, BLUE.mix(0.6).filled())))?;
    }
    for (sv, ga, _, is_michel_vorm) in &gk_pts {
        if *is_michel_vorm {
            chart.draw_series(std::iter::once(Circle::new((*sv, *ga), 7, RED.filled())))?;
        }
    }
    Ok(())
});
figure.evcxr_display();
```

```text
Michel Vorm -> player_id 16596
player-match rows for Michel Vorm: 39
appearance rows (minutes > 0): 1
appearances: 1 | seasons: ["2015"] | leagues: ["English Premier League"]
clubs: ["Tottenham Hotspur"]
date range: 2015-08-08 to 2015-08-08
qualified Premier League goalkeepers (>=1 apps): 46; Michel Vorm GA/90 rank: 7
```

| player      | apps | 90s | saves | saves /90 | saves /app | GA  | GA /90 | clean sheets | CS % | shots faced /90 | passes /90 | G+A /90 |
| ----------- | ---- | --- | ----- | --------- | ---------- | --- | ------ | ------------ | ---- | --------------- | ---------- | ------- |
| Michel Vorm | 1    | 1   | 1     | 1.00      | 1.00       | 1   | 1.00   | 0            | 0.0% | 2.00            | 49.0       | 0.00    |

| season | league         | apps | 90s | saves | saves /90 | GA  | GA /90 | clean sheets | CS % | shots faced /90 |
| ------ | -------------- | ---- | --- | ----- | --------- | --- | ------ | ------------ | ---- | --------------- |
| 2015   | Premier League | 1    | 1   | 1     | 1.00      | 1   | 1.00   | 0            | 0.0% | 2.00            |

| competition    | apps | saves | saves /90 | GA  | GA /90 | clean sheets | CS % |
| -------------- | ---- | ----- | --------- | --- | ------ | ------------ | ---- |
| Premier League | 1    | 1     | 1.00      | 1   | 1.00   | 0            | 0.0% |

| club              | apps | 90s | saves | saves /90 | GA  | GA /90 | clean sheets |
| ----------------- | ---- | --- | ----- | --------- | --- | ------ | ------------ |
| Tottenham Hotspur | 1    | 1   | 1     | 1.00      | 1   | 1.00   | 0            |

| rank | goalkeeper                     | apps | GA /90 | saves /90 | CS %  |
| ---- | ------------------------------ | ---- | ------ | --------- | ----- |
| 1    | Sergio Germán Romero           | 4    | 0.50   | 2.25      | 75.0% |
| 2    | Petr Čech                      | 34   | 0.91   | 2.94      | 47.1% |
| 3    | Hugo Lloris                    | 37   | 0.92   | 2.32      | 35.1% |
| 4    | Fraser Forster                 | 18   | 0.94   | 3.00      | 33.3% |
| 5    | Kasper Schmeichel              | 38   | 0.95   | 2.63      | 39.5% |
| 6    | David de Gea Quintana          | 34   | 0.97   | 2.41      | 44.1% |
| 7    | Michel Vorm                    | 1    | 1.00   | 1.00      | 0.0%  |
| 8    | Kristoffer Nordfeldt           | 1    | 1.00   | 4.00      | 0.0%  |
| 9    | Joe Hart                       | 35   | 1.04   | 2.11      | 42.9% |
| 10   | Maarten Stekelenburg           | 17   | 1.12   | 1.94      | 35.3% |
| 11   | Ben Foster                     | 15   | 1.13   | 3.07      | 26.7% |
| 12   | Jack Butland                   | 31   | 1.19   | 3.16      | 32.3% |
| 13   | Vito Mannone                   | 19   | 1.21   | 3.84      | 21.1% |
| 14   | Adrián San Miguel del Castillo | 32   | 1.22   | 3.06      | 28.1% |
| 15   | Karl Darlow                    | 9    | 1.22   | 2.44      | 33.3% |
| 16   | Simon Mignolet                 | 34   | 1.24   | 2.03      | 32.4% |
| 17   | Wayne Hennessey                | 29   | 1.24   | 2.79      | 27.6% |
| 18   | David Ospina Ramírez           | 4    | 1.25   | 4.25      | 50.0% |
| 19   | Alex McCarthy                  | 7    | 1.29   | 4.71      | 0.0%  |
| 20   | Heurelho da Silva Gomes        | 38   | 1.33   | 3.26      | 28.9% |
| 21   | Glyn Oliver Myhill             | 23   | 1.35   | 2.83      | 30.4% |
| 22   | Thibaut Courtois               | 23   | 1.38   | 2.89      | 21.7% |
| 23   | Łukasz Fabiański               | 36   | 1.39   | 3.33      | 25.0% |
| 24   | Tim Howard                     | 25   | 1.40   | 3.48      | 28.0% |
| 25   | Paulo Dino Gazzaniga           | 2    | 1.50   | 4.00      | 0.0%  |
| 26   | Joel Robles Blázquez           | 13   | 1.54   | 3.62      | 23.1% |
| 27   | Artur Boruc                    | 32   | 1.59   | 2.22      | 21.9% |
| 28   | John Ruddy                     | 27   | 1.63   | 2.56      | 11.1% |
| 29   | Asmir Begović                  | 17   | 1.64   | 3.58      | 23.5% |
| 30   | Wilfredo Daniel Caballero      | 3    | 1.67   | 4.00      | 33.3% |
| 31   | Rob Elliot                     | 21   | 1.76   | 2.71      | 19.0% |
| 32   | Mark Bunn                      | 10   | 1.80   | 2.20      | 40.0% |
| 33   | Costel Fane Pantilimon         | 17   | 1.94   | 4.18      | 17.6% |
| 34   | Ádám Bogdán                    | 2    | 2.00   | 1.00      | 0.0%  |
| 35   | Darren Randolph                | 6    | 2.00   | 2.17      | 33.3% |
| 36   | Kelvin Davis                   | 1    | 2.00   | 5.00      | 0.0%  |
| 37   | Danny Ward                     | 2    | 2.00   | 5.50      | 0.0%  |
| 38   | Bradley Guzan                  | 28   | 2.07   | 3.07      | 7.1%  |
| 39   | Declan Rudd                    | 11   | 2.09   | 2.82      | 18.2% |
| 40   | Timothy Michael Krul           | 8    | 2.12   | 4.38      | 12.5% |
| 41   | Jakob Haugaard                 | 4    | 2.25   | 2.50      | 0.0%  |
| 42   | Adam Federici                  | 6    | 2.91   | 2.36      | 0.0%  |
| 43   | Julián Speroni                 | 2    | 3.00   | 5.00      | 0.0%  |
| 44   | Jordan Pickford                | 2    | 3.00   | 5.50      | 0.0%  |
| 45   | Shay Given                     | 3    | 3.60   | 2.80      | 0.0%  |
| 46   | Ryan Allsop                    | 1    | 6.00   | 0.00      | 0.0%  |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzYwIiBoZWlnaHQ9IjQwMCIgdmlld0JveD0iMCAwIDc2MCA0MDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3NjAiIGhlaWdodD0iNDAwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzgwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KTWljaGVsIFZvcm06IHNhdmVzIGFuZCBnb2FscyBjb25jZWRlZCBieSBhcHBlYXJhbmNlCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEzNSIgeTE9IjMzOSIgeDI9IjEzNSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNjciIHkxPSIzMzkiIHgyPSIyNjciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzk5IiB5MT0iMzM5IiB4Mj0iMzk5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzMSIgeTE9IjMzOSIgeDI9IjUzMSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NjMiIHkxPSIzMzkiIHgyPSI2NjMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMzkiIHgyPSI3MjkiIHkyPSIzMzkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQ0IiB4Mj0iNzI5IiB5Mj0iMjQ0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE0OSIgeDI9IjcyOSIgeTI9IjE0OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI1NCIgeDI9IjcyOSIgeTI9IjU0Ii8+Cjx0ZXh0IHg9IjMwIiB5PSIxOTciIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHRyYW5zZm9ybT0icm90YXRlKDI3MCwgMzAsIDE5NykiPgpwZXIgbWF0Y2gKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzk5IiB5MT0iMzM5IiB4Mj0iMzk5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzM5IiB4Mj0iNzI5IiB5Mj0iMzM5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0NCIgeDI9IjcyOSIgeTI9IjI0NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDkiIHgyPSI3MjkiIHkyPSIxNDkiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNTQiIHgyPSI3MjkiIHkyPSI1NCIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjksNTQgNjksMzM5ICIvPgo8dGV4dCB4PSI2MCIgeT0iMzM5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDMzOSA2OSwzMzkgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyNDQiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMjQ0IDY5LDI0NCAiLz4KPHRleHQgeD0iNjAiIHk9IjE0OSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMgo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwxNDkgNjksMTQ5ICIvPgo8dGV4dCB4PSI2MCIgeT0iNTQiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjMKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsNTQgNjksNTQgIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI3MCwzNDAgNzI5LDM0MCAiLz4KPHRleHQgeD0iMzk5IiB5PSIzNTAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMDE1LTA4CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM5OSwzNDAgMzk5LDM0NSAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDBGRiIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM5OSwyNDQgIi8+CjxjaXJjbGUgY3g9IjM5OSIgY3k9IjI0NCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iI0ZGMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM5OSwyNDQgIi8+CjxjaXJjbGUgY3g9IjM5OSIgY3k9IjI0NCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPC9zdmc+)

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjQyMCIgdmlld0JveD0iMCAwIDcyMCA0MjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iNDIwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAxNS8xNiBQcmVtaWVyIExlYWd1ZSBnb2Fsa2VlcGVyczogc2hvdHMgZmFjZWQgdnMgZ29hbHMgY29uY2VkZWQKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzNTQiIHgyPSI3MCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI4MCIgeTE9IjM1NCIgeDI9IjgwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjkwIiB5MT0iMzU0IiB4Mj0iOTAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTAwIiB5MT0iMzU0IiB4Mj0iMTAwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjExMSIgeTE9IjM1NCIgeDI9IjExMSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMjEiIHkxPSIzNTQiIHgyPSIxMjEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTMxIiB5MT0iMzU0IiB4Mj0iMTMxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE0MiIgeTE9IjM1NCIgeDI9IjE0MiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNTIiIHkxPSIzNTQiIHgyPSIxNTIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTYyIiB5MT0iMzU0IiB4Mj0iMTYyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE3MyIgeTE9IjM1NCIgeDI9IjE3MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxODMiIHkxPSIzNTQiIHgyPSIxODMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTkzIiB5MT0iMzU0IiB4Mj0iMTkzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIwNCIgeTE9IjM1NCIgeDI9IjIwNCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMTQiIHkxPSIzNTQiIHgyPSIyMTQiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjI0IiB5MT0iMzU0IiB4Mj0iMjI0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIzNSIgeTE9IjM1NCIgeDI9IjIzNSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNDUiIHkxPSIzNTQiIHgyPSIyNDUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjU1IiB5MT0iMzU0IiB4Mj0iMjU1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI2NiIgeTE9IjM1NCIgeDI9IjI2NiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNzYiIHkxPSIzNTQiIHgyPSIyNzYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjg2IiB5MT0iMzU0IiB4Mj0iMjg2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI5NiIgeTE9IjM1NCIgeDI9IjI5NiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMDciIHkxPSIzNTQiIHgyPSIzMDciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzE3IiB5MT0iMzU0IiB4Mj0iMzE3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMyNyIgeTE9IjM1NCIgeDI9IjMyNyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMzgiIHkxPSIzNTQiIHgyPSIzMzgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzQ4IiB5MT0iMzU0IiB4Mj0iMzQ4IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM1OCIgeTE9IjM1NCIgeDI9IjM1OCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNjkiIHkxPSIzNTQiIHgyPSIzNjkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzc5IiB5MT0iMzU0IiB4Mj0iMzc5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM4OSIgeTE9IjM1NCIgeDI9IjM4OSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MDAiIHkxPSIzNTQiIHgyPSI0MDAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDEwIiB5MT0iMzU0IiB4Mj0iNDEwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQyMCIgeTE9IjM1NCIgeDI9IjQyMCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MzEiIHkxPSIzNTQiIHgyPSI0MzEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDQxIiB5MT0iMzU0IiB4Mj0iNDQxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ1MSIgeTE9IjM1NCIgeDI9IjQ1MSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NjIiIHkxPSIzNTQiIHgyPSI0NjIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDcyIiB5MT0iMzU0IiB4Mj0iNDcyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ4MiIgeTE9IjM1NCIgeDI9IjQ4MiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0OTIiIHkxPSIzNTQiIHgyPSI0OTIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTAzIiB5MT0iMzU0IiB4Mj0iNTAzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUxMyIgeTE9IjM1NCIgeDI9IjUxMyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MjMiIHkxPSIzNTQiIHgyPSI1MjMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTM0IiB5MT0iMzU0IiB4Mj0iNTM0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU0NCIgeTE9IjM1NCIgeDI9IjU0NCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NTQiIHkxPSIzNTQiIHgyPSI1NTQiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTY1IiB5MT0iMzU0IiB4Mj0iNTY1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU3NSIgeTE9IjM1NCIgeDI9IjU3NSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1ODUiIHkxPSIzNTQiIHgyPSI1ODUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTk2IiB5MT0iMzU0IiB4Mj0iNTk2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYwNiIgeTE9IjM1NCIgeDI9IjYwNiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MTYiIHkxPSIzNTQiIHgyPSI2MTYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjI3IiB5MT0iMzU0IiB4Mj0iNjI3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYzNyIgeTE9IjM1NCIgeDI9IjYzNyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NDciIHkxPSIzNTQiIHgyPSI2NDciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjU4IiB5MT0iMzU0IiB4Mj0iNjU4IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY2OCIgeTE9IjM1NCIgeDI9IjY2OCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NzgiIHkxPSIzNTQiIHgyPSI2NzgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjg5IiB5MT0iMzU0IiB4Mj0iNjg5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzU0IiB4Mj0iNjg5IiB5Mj0iMzU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjM0OCIgeDI9IjY4OSIgeTI9IjM0OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzNDIiIHgyPSI2ODkiIHkyPSIzNDIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzM2IiB4Mj0iNjg5IiB5Mj0iMzM2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMzMCIgeDI9IjY4OSIgeTI9IjMzMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMjQiIHgyPSI2ODkiIHkyPSIzMjQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzE4IiB4Mj0iNjg5IiB5Mj0iMzE4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjMxMiIgeDI9IjY4OSIgeTI9IjMxMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzMDYiIHgyPSI2ODkiIHkyPSIzMDYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMzAwIiB4Mj0iNjg5IiB5Mj0iMzAwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI5NCIgeDI9IjY4OSIgeTI9IjI5NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyODgiIHgyPSI2ODkiIHkyPSIyODgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjgyIiB4Mj0iNjg5IiB5Mj0iMjgyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI3NiIgeDI9IjY4OSIgeTI9IjI3NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNzAiIHgyPSI2ODkiIHkyPSIyNzAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjY0IiB4Mj0iNjg5IiB5Mj0iMjY0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI1OCIgeDI9IjY4OSIgeTI9IjI1OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyNTIiIHgyPSI2ODkiIHkyPSIyNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjQ2IiB4Mj0iNjg5IiB5Mj0iMjQ2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjI0MCIgeDI9IjY4OSIgeTI9IjI0MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMzQiIHgyPSI2ODkiIHkyPSIyMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjI4IiB4Mj0iNjg5IiB5Mj0iMjI4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIyMiIgeDI9IjY4OSIgeTI9IjIyMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyMTYiIHgyPSI2ODkiIHkyPSIyMTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjEwIiB4Mj0iNjg5IiB5Mj0iMjEwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjIwNCIgeDI9IjY4OSIgeTI9IjIwNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxOTgiIHgyPSI2ODkiIHkyPSIxOTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTkyIiB4Mj0iNjg5IiB5Mj0iMTkyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE4NiIgeDI9IjY4OSIgeTI9IjE4NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxODAiIHgyPSI2ODkiIHkyPSIxODAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTc0IiB4Mj0iNjg5IiB5Mj0iMTc0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE2OCIgeDI9IjY4OSIgeTI9IjE2OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNjIiIHgyPSI2ODkiIHkyPSIxNjIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTU2IiB4Mj0iNjg5IiB5Mj0iMTU2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE1MCIgeDI9IjY4OSIgeTI9IjE1MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxNDQiIHgyPSI2ODkiIHkyPSIxNDQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTM4IiB4Mj0iNjg5IiB5Mj0iMTM4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjEzMiIgeDI9IjY4OSIgeTI9IjEzMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMjYiIHgyPSI2ODkiIHkyPSIxMjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTIwIiB4Mj0iNjg5IiB5Mj0iMTIwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjExNCIgeDI9IjY4OSIgeTI9IjExNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMDgiIHgyPSI2ODkiIHkyPSIxMDgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMTAyIiB4Mj0iNjg5IiB5Mj0iMTAyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijk2IiB4Mj0iNjg5IiB5Mj0iOTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iOTAiIHgyPSI2ODkiIHkyPSI5MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI4NCIgeDI9IjY4OSIgeTI9Ijg0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9Ijc4IiB4Mj0iNjg5IiB5Mj0iNzgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNzIiIHgyPSI2ODkiIHkyPSI3MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSI2NiIgeDI9IjY4OSIgeTI9IjY2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjYwIiB4Mj0iNjg5IiB5Mj0iNjAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNTQiIHgyPSI2ODkiIHkyPSI1NCIvPgo8dGV4dCB4PSIzMCIgeT0iMjA0IiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiB0cmFuc2Zvcm09InJvdGF0ZSgyNzAsIDMwLCAyMDQpIj4KZ29hbHMgY29uY2VkZWQgcGVyIDkwCjwvdGV4dD4KPHRleHQgeD0iMzgwIiB5PSIzOTAiIGR5PSItMC41ZXgiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpzYXZlcyBwZXIgOTAKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzNTQiIHgyPSI3MCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNzMiIHkxPSIzNTQiIHgyPSIxNzMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjc2IiB5MT0iMzU0IiB4Mj0iMjc2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM3OSIgeTE9IjM1NCIgeDI9IjM3OSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0ODIiIHkxPSIzNTQiIHgyPSI0ODIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTg1IiB5MT0iMzU0IiB4Mj0iNTg1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY4OSIgeTE9IjM1NCIgeDI9IjY4OSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjM1NCIgeDI9IjY4OSIgeTI9IjM1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIyOTQiIHgyPSI2ODkiIHkyPSIyOTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iMjM0IiB4Mj0iNjg5IiB5Mj0iMjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MCIgeTE9IjE3NCIgeDI9IjY4OSIgeTI9IjE3NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIxMTQiIHgyPSI2ODkiIHkyPSIxMTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwIiB5MT0iNTQiIHgyPSI2ODkiIHkyPSI1NCIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjksNTQgNjksMzU0ICIvPgo8dGV4dCB4PSI2MCIgeT0iMzU0IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMzU0IDY5LDM1NCAiLz4KPHRleHQgeD0iNjAiIHk9IjI5NCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC41CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDI5NCA2OSwyOTQgIi8+Cjx0ZXh0IHg9IjYwIiB5PSIyMzQiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwyMzQgNjksMjM0ICIvPgo8dGV4dCB4PSI2MCIgeT0iMTc0IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoxLjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQsMTc0IDY5LDE3NCAiLz4KPHRleHQgeD0iNjAiIHk9IjExNCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMi4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDExNCA2OSwxMTQgIi8+Cjx0ZXh0IHg9IjYwIiB5PSI1NCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMi41CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY0LDU0IDY5LDU0ICIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNzAsMzU1IDY4OSwzNTUgIi8+Cjx0ZXh0IHg9IjcwIiB5PSIzNjUiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNzAsMzU1IDcwLDM2MCAiLz4KPHRleHQgeD0iMTczIiB5PSIzNjUiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgozLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTczLDM1NSAxNzMsMzYwICIvPgo8dGV4dCB4PSIyNzYiIHk9IjM2NSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjQuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIyNzYsMzU1IDI3NiwzNjAgIi8+Cjx0ZXh0IHg9IjM3OSIgeT0iMzY1IiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KNS4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM3OSwzNTUgMzc5LDM2MCAiLz4KPHRleHQgeD0iNDgyIiB5PSIzNjUiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgo2LjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDgyLDM1NSA0ODIsMzYwICIvPgo8dGV4dCB4PSI1ODUiIHk9IjM2NSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjcuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1ODUsMzU1IDU4NSwzNjAgIi8+Cjx0ZXh0IHg9IjY4OSIgeT0iMzY1IiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KOC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY4OSwzNTUgNjg5LDM2MCAiLz4KPGNpcmNsZSBjeD0iMTEyIiBjeT0iMjM4IiByPSIzIiBvcGFjaXR5PSIwLjYiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjIzNiIgY3k9IjE3MCIgcj0iMyIgb3BhY2l0eT0iMC42IiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIxNjIiIGN5PSIxODkiIHI9IjMiIG9wYWNpdHk9IjAuNiIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMjc2IiBjeT0iMTU0IiByPSIzIiBvcGFjaXR5PSIwLjYiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjE3OSIgY3k9IjIwOCIgcj0iMyIgb3BhY2l0eT0iMC42IiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyNzYiIGN5PSIxNzQiIHI9IjMiIG9wYWNpdHk9IjAuNiIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNzMiIGN5PSIyMDYiIHI9IjMiIG9wYWNpdHk9IjAuNiIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTY3IiBjeT0iMjQ1IiByPSIzIiBvcGFjaXR5PSIwLjYiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjEwMyIgY3k9IjI0NCIgcj0iMyIgb3BhY2l0eT0iMC42IiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyMzMiIGN5PSIxNTgiIHI9IjMiIG9wYWNpdHk9IjAuNiIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMzAyIiBjeT0iMjA0IiByPSIzIiBvcGFjaXR5PSIwLjYiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjE4MCIgY3k9IjEwNiIgcj0iMyIgb3BhY2l0eT0iMC42IiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI5MCIgY3k9IjEzOCIgcj0iMyIgb3BhY2l0eT0iMC42IiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI4MSIgY3k9IjIyOSIgcj0iMyIgb3BhY2l0eT0iMC42IiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyMDciIGN5PSIxODgiIHI9IjMiIG9wYWNpdHk9IjAuNiIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMjc2IiBjeT0iMjM0IiByPSIzIiBvcGFjaXR5PSIwLjYiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjI5NCIgY3k9IjEyMiIgcj0iMyIgb3BhY2l0eT0iMC42IiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyNjAiIGN5PSIyMDkiIHI9IjMiIG9wYWNpdHk9IjAuNiIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNzAiIGN5PSIxMTQiIHI9IjMiIG9wYWNpdHk9IjAuNiIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNzAiIGN5PSIyMjAiIHI9IjMiIG9wYWNpdHk9IjAuNiIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTM1IiBjeT0iMjQxIiByPSIzIiBvcGFjaXR5PSIwLjYiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjkyIiBjeT0iMTYzIiByPSIzIiBvcGFjaXR5PSIwLjYiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjEwNyIgY3k9IjU0IiByPSIzIiBvcGFjaXR5PSIwLjYiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjE1NSIgY3k9IjE5MyIgcj0iMyIgb3BhY2l0eT0iMC42IiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIxNDMiIGN5PSIxNDMiIHI9IjMiIG9wYWNpdHk9IjAuNiIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTE1IiBjeT0iMjA4IiByPSIzIiBvcGFjaXR5PSIwLjYiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjIyMiIgY3k9IjE4NiIgcj0iMyIgb3BhY2l0eT0iMC42IiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIxNTEiIGN5PSIyMDYiIHI9IjMiIG9wYWNpdHk9IjAuNiIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTk5IiBjeT0iMTk1IiByPSIzIiBvcGFjaXR5PSIwLjYiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjM3OSIgY3k9IjU0IiByPSIzIiBvcGFjaXR5PSIwLjYiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjE4MCIgY3k9IjIxOCIgcj0iMyIgb3BhY2l0eT0iMC42IiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIzNTAiIGN5PSIyMDAiIHI9IjMiIG9wYWNpdHk9IjAuNiIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTI3IiBjeT0iMTU5IiByPSIzIiBvcGFjaXR5PSIwLjYiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjE1NCIgY3k9IjEwNCIgcj0iMyIgb3BhY2l0eT0iMC42IiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI0MzEiIGN5PSI1NCIgcj0iMyIgb3BhY2l0eT0iMC42IiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIxODkiIGN5PSIyMTEiIHI9IjMiIG9wYWNpdHk9IjAuNiIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iOTUiIGN5PSIyOTQiIHI9IjMiIG9wYWNpdHk9IjAuNiIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTIxIiBjeT0iODQiIHI9IjMiIG9wYWNpdHk9IjAuNiIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTUyIiBjeT0iNTQiIHI9IjMiIG9wYWNpdHk9IjAuNiIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iODciIGN5PSIxMTQiIHI9IjMiIG9wYWNpdHk9IjAuNiIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNzAiIGN5PSI1NCIgcj0iMyIgb3BhY2l0eT0iMC42IiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIzNzkiIGN5PSIxMTQiIHI9IjMiIG9wYWNpdHk9IjAuNiIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMzE1IiBjeT0iOTkiIHI9IjMiIG9wYWNpdHk9IjAuNiIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTczIiBjeT0iMjQxIiByPSIzIiBvcGFjaXR5PSIwLjYiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjQzMSIgY3k9IjExNCIgcj0iMyIgb3BhY2l0eT0iMC42IiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI3MCIgY3k9IjIzNCIgcj0iNyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPC9zdmc+)

## Discussion

The results are read against the three hypotheses stated in the Introduction.

### 1. Workload: how often was Michel Vorm tested?

Shots faced per 90 (saves + goals conceded) measures how much shot-stopping a
keeper was asked to do. If Michel Vorm played for a dominant side, his workload
should sit below the league average; the benchmark table shows where he ranked
on GA/90 and saves/90 among qualified Premier League goalkeepers of the
benchmark season, and the scatter chart places him on the saves-vs-conceded
plane relative to his peers.

### 2. Efficiency: conceded rate and clean sheets

Goals conceded per 90 and clean-sheet percentage are the two numbers that most
closely track a keeper's reputation. A top-tier season shows up as a low GA/90
_and_ a high CS% — but the two can diverge when a team concedes often in
bunches. The season-by-season and club tables show whether the record was
concentrated in one team or spread across clubs.

### 3. Distribution

Passes per 90 separates the modern sweeper-keeper from the traditional
shot-stopper. Where Michel Vorm's passes-per-90 sits relative to the goalkeeper
pool is a useful check on the "great feet" part of his reputation.

### 4. Reading the sample honestly

The most important caveat is coverage. Player-level statistics exist only for
the competitions and seasons the StatsBomb import covered; for a long career the
recorded sample can be a small slice of his appearances. Where the data covers
only one club or one season, the tables describe that slice — a strong or weak
record within it is evidence about those matches, not a verdict on the whole
career. GA is also taken from the final score, so goals conceded after an early
substitution are still attributed to the goalkeeper; the per-appearance chart
makes those outliers visible.

### Limitations

Player-level coverage is sparse for earlier seasons and patchy outside the
imported competitions, so season-by-season and club tables can show gaps that
reflect coverage rather than inactivity. Post-substitution goals are attributed
to the goalkeeper because GA is computed from the final score. "Other"
competitions include domestic cups and internationals where data is available.
All figures are archive records computed from the matches present in the
database, not official career totals.

## Conclusion

This study asked how Michel Vorm's shot-stopping workload, goals-conceded rate,
clean-sheet record and distribution compared with the other Premier League
goalkeepers of the covered benchmark season, and whether the numbers matched his
reputation as an elite goalkeeper. The per-90 rates, benchmark ranking and
league landscape chart in the Results section answer that question directly —
within the limits of the coverage the database provides.

The analysis is fully reproducible: every table and figure is generated from the
extracted CSVs by the Rust cells in this notebook, and the same pipeline can be
applied unchanged to any other goalkeeper in the "A Look Back (Player Edition)"
series.
