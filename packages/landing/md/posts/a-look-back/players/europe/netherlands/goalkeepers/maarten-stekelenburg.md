---
title: 'A Look Back: Maarten Stekelenburg'
author: hieudoan
tags: [football, analysis, player, goalkeeper, mars, sqlite]
date: '2026-11-28T16:06'
---

# A Look Back: Maarten Stekelenburg

## Abstract

This study profiles **Maarten Stekelenburg**, using the per-match player
statistics held in the Soccers football database. AZ Alkmaar, Fulham, AS Monaco,
Swansea City and the Netherlands' Dutch goalkeeper, a long-serving shot-stopper
whose consistency made him a fixture of the Eredivisie and Premier League.
Because a goalkeeper's record is not a scoring record, the analysis concentrates
on the metrics that define the position: saves, goals conceded, clean sheets,
shots faced and distribution. Every rate is expressed per 90 minutes, and
Maarten Stekelenburg's 2015/16 Premier League season is benchmarked against
every other qualified goalkeeper in the same league and season. All computation
runs in Rust inside a `.mars` notebook (polars + plotters — charts as inline
SVG), and every table and figure is generated from the extracted CSVs.

## Keywords

**Keywords:** football, analysis, player, goalkeeper, maarten-stekelenburg,
mars, sqlite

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

This edition of the "A Look Back (Player Edition)" series profiles **Maarten
Stekelenburg** — AZ Alkmaar, Fulham, AS Monaco, Swansea City and the
Netherlands' Dutch goalkeeper, a long-serving shot-stopper whose consistency
made him a fixture of the Eredivisie and Premier League. Goalkeepers are the
hardest players to summarise statistically: their counting stats are few, and
the two that matter most — saves and goals conceded — pull in opposite
directions, because a keeper who faces more shots both makes more saves and
concedes more goals.

This notebook therefore asks a narrower, fairer question:

> **In the matches the database covers, how did Maarten Stekelenburg's
> shot-stopping workload, goals-conceded rate and clean-sheet record compare
> with the other Premier League goalkeepers of the benchmark season — and does
> the picture match his reputation as a world-class keeper?**

Three hypotheses follow from the popular narrative:

1. **Volume**: a keeper at a dominant club should face fewer shots per 90 than
   the league average, because his team dominates possession and territory.
2. **Efficiency**: Maarten Stekelenburg's goals-conceded rate should rank among
   the best in the division, and his clean-sheet share should be above average
   for a starting keeper.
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
`player_match_stat` for Maarten Stekelenburg with `minutes_played > 0` (rows
with zero minutes are unused-substitute listings, not appearances). Club and
league come from the player's `team_id` and the match's league; competitions are
grouped into the English divisions and named European leagues where relevant,
with an "Other" bucket for cups and internationals.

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
method. Goalkeepers with fewer than 10 appearances are excluded from the
ranking.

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
coverage. The coverage cell below reports every recorded appearance for Maarten
Stekelenburg: the seasons, competitions and clubs present, and the first and
last date with data. Every later table should be read against that sample: where
coverage is thin, the numbers describe the covered matches, not the whole
career.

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
let pname = "Maarten Stekelenburg";
let pid = {
    let names = players.column("name").unwrap().str().unwrap();
    let ids = players.column("id").unwrap().str().unwrap();
    (0..players.height())
        .find_map(|i| {
            let n = names.get(i)?;
            (n == pname).then(|| ids.get(i).unwrap_or_default().to_string())
        })
        .expect("Maarten Stekelenburg not found in player.csv")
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
        .caption("Maarten Stekelenburg: saves and goals conceded by appearance", ("sans-serif", 18))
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
    .filter(|(_, g)| g.apps >= 10)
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

let maarten_stekelenburg_rank = ranked.iter().position(|(gpid, _)| gpid == &pid);
println!(
    "qualified Premier League goalkeepers (>=10 apps): {}; Maarten Stekelenburg GA/90 rank: {}",
    ranked.len(),
    maarten_stekelenburg_rank.map(|r| (r + 1).to_string()).unwrap_or_else(|| "n/a".to_string())
);
```

### Goals conceded vs saves: the league landscape

```rust

// ---- goals conceded vs saves: the 2015/16 Premier League goalkeeper landscape ----
use plotters::prelude::*;

// gk_map, gname and pid are still in scope from the benchmark cell
let mut gk_pts: Vec<(f64, f64, String, bool)> = Vec::new(); // (saves/90, GA/90, name, is_maarten_stekelenburg)
for (gpid, g) in &gk_map {
    if g.apps < 10 || g.minutes <= 0 {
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
    for (sv, ga, _, is_maarten_stekelenburg) in &gk_pts {
        if *is_maarten_stekelenburg {
            continue;
        }
        chart.draw_series(std::iter::once(Circle::new((*sv, *ga), 3, BLUE.mix(0.6).filled())))?;
    }
    for (sv, ga, _, is_maarten_stekelenburg) in &gk_pts {
        if *is_maarten_stekelenburg {
            chart.draw_series(std::iter::once(Circle::new((*sv, *ga), 7, RED.filled())))?;
        }
    }
    Ok(())
});
figure.evcxr_display();
```

## Discussion

The results are read against the three hypotheses stated in the Introduction.

### 1. Workload: how often was Maarten Stekelenburg tested?

Shots faced per 90 (saves + goals conceded) measures how much shot-stopping a
keeper was asked to do. If Maarten Stekelenburg played for a dominant side, his
workload should sit below the league average; the benchmark table shows where he
ranked on GA/90 and saves/90 among qualified Premier League goalkeepers of the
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
shot-stopper. Where Maarten Stekelenburg's passes-per-90 sits relative to the
goalkeeper pool is a useful check on the "great feet" part of his reputation.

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

This study asked how Maarten Stekelenburg's shot-stopping workload,
goals-conceded rate, clean-sheet record and distribution compared with the other
Premier League goalkeepers of the covered benchmark season, and whether the
numbers matched his reputation as an elite goalkeeper. The per-90 rates,
benchmark ranking and league landscape chart in the Results section answer that
question directly — within the limits of the coverage the database provides.

The analysis is fully reproducible: every table and figure is generated from the
extracted CSVs by the Rust cells in this notebook, and the same pipeline can be
applied unchanged to any other goalkeeper in the "A Look Back (Player Edition)"
series.
