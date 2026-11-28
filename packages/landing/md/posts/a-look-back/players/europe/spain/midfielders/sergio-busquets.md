---
title: 'A Look Back: Sergio Busquets'
---

# A Look Back: Sergio Busquets

## Abstract

How good were Spain's greatest midfielders, and what separated a goalscoring
midfielder from a playmaker? This study answers it for **Sergio Busquets** — the
anchor — benchmarked against **Andrés Iniesta**, **Cesc Fàbregas**, **Juan
Mata** and **Xabi Alonso** and the big-five league midfielder average, using
per-match player statistics drawn from the Soccers football database. Every rate
is expressed per 90 minutes so that longevity and cameos are not confused with
quality. All computation runs in Rust inside a `.mars` notebook (polars +
plotters — charts as inline SVG), and every table and figure is generated from
the extracted CSVs.

## Keywords

**Keywords:** football, analysis, player, midfielder, spain, busquets, mars,
sqlite

## Table of contents

- [Abstract](#abstract)
- [Keywords](#keywords)
- [Introduction](#introduction)
- [Methods](#methods)
- [Results](#results)
  - [Coverage](#coverage)
  - [Data loading and season context](#data-loading-and-season-context)
  - [Career overview](#career-overview)

-

[ S e r g i o

B u s q u e t s :

s e a s o n
-

b y
-

s e a s o n ] (

#

s e r g i o
-

b u s q u e t s
-

s e a s o n
-

b y
-

s e a s o n )

-

[ S e r g i o

B u s q u e t s :

c o m p e t i t i o n s ] (

#

s e r g i o
-

b u s q u e t s
-

c o m p e t i t i o n s )

-

[ S e r g i o

B u s q u e t s :

c l u b s ] (

#

s e r g i o
-

b u s q u e t s
-

c l u b s )

-

[ S e r g i o

B u s q u e t s :

g o a l s

a n d

a s s i s t s

b y

s e a s o n ] (

#

s e r g i o
-

b u s q u e t s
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

- [Head-to-head: the five midfielders](#head-to-head-the-five-midfielders)
- [Attacking output vs the big-five league midfielder average](#attacking-output-vs-the-big-five-league-midfielder-average)
- [Defensive output by season](#defensive-output-by-season)
- [Discussion](#discussion)
- [Conclusion](#conclusion)

## Introduction

The "A Look Back (Player Edition)" series profiles footballers whose careers
defined an era of the game. This edition profiles five Spanish midfielders who
defined Barcelona's and Spain's golden generation: **Andrés Iniesta** (the ghost
of midfield), **Cesc Fàbregas** (the young conductor), **Juan Mata** (the
big-game winger), **Sergio Busquets** (the anchor) and **Xabi Alonso** (the deep
distributor). Each is remembered differently — but reputation is not evidence.
This study asks a quantitative question:

> **Across their recorded careers, how did each player's chance creation, goal
> involvement, passing and defensive contribution compare with each other and
> with the typical big-league midfielder — and did each profile match the way he
> is remembered?**

Three hypotheses follow from the popular narratives:

1. **Chance creation** should separate the playmakers from the holders: key
   passes per 90 and pass volume should be highest for Iniesta and Fàbregas,
   lower for the destroyers.
2. **Goal involvement** should favour the most advanced players — Mata and
   Fàbregas should outscore Busquets and Alonso per 90.
3. **Defensive output** (tackles, interceptions, duels won per 90) should be
   highest for Busquets and Alonso, who played deepest.

The metrics below are chosen to test these hypotheses: per-90 rates for goals,
assists, key passes, passes, shots, tackles, interceptions, duels won, fouls and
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
`player_match_stat` for one of the five named players. An appearance contributes
its `minutes_played` and counting statistics (goals, assists, passes, key
passes, shots, duels, tackles, interceptions, fouls, cards). Club and league are
taken from the player's `team_id` and the match's league; competitions are
grouped into the major European leagues, European club competition and
international tournaments, with an "Other" bucket for everything else.

**Variables and formulas.**

- _Minutes_ `M` = Σ `minutes_played`; _appearances_ `A` = number of rows.
- Every rate is per 90 minutes: `rate(x) = Σx × 90 / M`, i.e. the statistic
  scaled to a full match. Per-90 rates are used throughout so that long and
  short careers compare on equal terms, and so that cameos do not inflate
  per-match averages.
- _Goal involvement_ = goals + assists; _chance creation_ = key passes (passes
  that directly lead to a shot).
- _Defensive work_ = tackles + interceptions + duels won, reported separately
  and combined.
- _Discipline_ = fouls committed and yellow/red cards per 90.
- _Midfielder benchmark_: for each season, every player whose `position`
  contains `MIDFIELD` and who appeared in one of the five major European leagues
  (Premier League, La Liga, Serie A, Bundesliga, Ligue 1) contributes goals +
  assists per 90; the benchmark is the pooled rate across all such appearances
  in that season.

**Statistical summaries.** Counts and sums per player, season, league and club;
per-90 rates as defined above; season-by-season line charts; no inferential
tests are applied because the sample is five careers, not a random draw.

Each code cell produces one output — a table, a chart, or a short text summary —
so results can be read top to bottom.

## Results

All figures and tables below are computed directly from the extracted data. Each
code cell produces one output — a table, a chart, or a short text summary.

### Coverage

Before any comparison, it is worth stating what the data actually contain.
Player-level match statistics in the Soccers database are densest for recent
seasons and patchier for earlier ones, and they cover domestic league football
far more completely than cup or international competition. Iniesta's and
Busquets's Barcelona years are densely covered in La Liga; Fàbregas adds Premier
League seasons; Alonso's recorded sample is small. The coverage cell below
reports, for each of the five players, the first and last season with recorded
appearances, the number of appearances and total minutes, and the spread across
competitions — so that every later table can be read against the sample it
describes.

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
let wanted = ["Andrés Iniesta Luján", "Francesc Fàbregas i Soler", "Juan Manuel Mata García", "Sergio Busquets i Burgos", "Xabier Alonso Olano"];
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
for c in ["player_id", "match_id", "team_id"] {
    st = st.with_column(col(c).cast(DataType::Utf8));
}
st = st
    .filter(col("player_id").is_in(lit(ids.clone())))
    .select([
        col("player_id"), col("match_id"), col("minutes_played"), col("goals"),
        col("assists"), col("passes"), col("key_passes"), col("shots"),
        col("shots_on_target"), col("duels_won"), col("duels_lost"),
        col("tackles"), col("interceptions"), col("fouls_committed"),
        col("fouls_drawn"), col("yellow_cards"), col("red_cards"),
        col("team_id"),
    ])
    .collect()
    .expect("filter player stats failed");
println!("player-match rows for the five players: {}", st.height());

let mut mt = matches.lazy();
for c in ["date", "season", "league", "country", "home", "away", "hid", "aid"] {
    mt = mt.with_column(col(c).cast(DataType::Utf8));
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
    .with_column(col("player_id").cast(DataType::Utf8))
    .with_column(col("minutes_played").fill_null(lit(0i64)))
    .with_column(col("goals").fill_null(lit(0i64)))
    .with_column(col("assists").fill_null(lit(0i64)))
    .with_column(col("passes").fill_null(lit(0i64)))
    .with_column(col("key_passes").fill_null(lit(0i64)))
    .with_column(col("shots").fill_null(lit(0i64)))
    .with_column(col("shots_on_target").fill_null(lit(0i64)))
    .with_column(col("duels_won").fill_null(lit(0i64)))
    .with_column(col("duels_lost").fill_null(lit(0i64)))
    .with_column(col("tackles").fill_null(lit(0i64)))
    .with_column(col("interceptions").fill_null(lit(0i64)))
    .with_column(col("fouls_committed").fill_null(lit(0i64)))
    .with_column(col("fouls_drawn").fill_null(lit(0i64)))
    .with_column(col("yellow_cards").fill_null(lit(0i64)))
    .with_column(col("red_cards").fill_null(lit(0i64)))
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
let v = |name: &str| -> Vec<i64> { icol(name) };
let minutes = v("minutes_played");
let goals = v("goals");
let assists = v("assists");
let passes = v("passes");
let key_passes = v("key_passes");
let shots = v("shots");
let shots_on_target = v("shots_on_target");
let duels_won = v("duels_won");
let duels_lost = v("duels_lost");
let tackles = v("tackles");
let interceptions = v("interceptions");
let fouls_committed = v("fouls_committed");
let fouls_drawn = v("fouls_drawn");
let yellow = v("yellow_cards");
let red = v("red_cards");

let short = ["Andrés Iniesta", "Cesc Fàbregas", "Juan Mata", "Sergio Busquets", "Xabi Alonso"];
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
        format!("{:.2}", per90(t.key_passes, mins)),
        format!("{:.1}", per90(t.passes, mins)),
        format!("{:.1}", per90(t.duels_won as i64, mins)),
        format!("{:.1}", per90(t.tackles, mins)),
        format!("{:.1}", per90(t.interceptions, mins)),
        format!("{:.2}", per90(t.fouls_committed, mins)),
        format!("{}.{}", t.yellow, t.red),
    ]);
}
let headers = [
    "player", "apps", "90s", "goals", "assists", "G+A /90", "key passes /90",
    "passes /90", "duels won /90", "tackles /90", "interceptions /90",
    "fouls /90", "cards (Y.R)",
];
mars_table(&headers, &overview);
```

### Sergio Busquets: season-by-season

```rust

// ---- Sergio Busquets: season-by-season breakdown ----
let pname = "Sergio Busquets";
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
        format!("{:.1}", per90(t.key_passes, mins)),
        format!("{:.1}", per90(t.passes, mins)),
        format!("{:.1}", per90(t.tackles, mins)),
        format!("{:.1}", per90(t.interceptions, mins)),
    ]);
}
let sheaders = [
    "season", "league", "apps", "90s", "goals", "assists", "G+A /90",
    "key passes /90", "passes /90", "tackles /90", "interceptions /90",
];
mars_table(&sheaders, &srows);
```

### Sergio Busquets: competitions

```rust

// ---- Sergio Busquets: output by competition ----
let pname = "Sergio Busquets";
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
        format!("{:.1}", per90(t.key_passes, mins)),
        format!("{:.1}", per90(t.passes, mins)),
        format!("{:.1}", per90(t.duels_won as i64, mins)),
        format!("{:.1}", per90(t.tackles, mins)),
        format!("{:.1}", per90(t.interceptions, mins)),
    ]);
}
let lheaders = [
    "competition", "apps", "goals", "assists", "G+A /90", "key passes /90",
    "passes /90", "duels won /90", "tackles /90", "interceptions /90",
];
mars_table(&lheaders, &lrows);
```

### Sergio Busquets: clubs

```rust

// ---- Sergio Busquets: clubs ----
let pname = "Sergio Busquets";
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
        format!("{:.1}", per90(t.key_passes, mins)),
        format!("{:.1}", per90(t.passes, mins)),
    ]);
}
let cheaders = [
    "club", "apps", "90s", "goals", "assists", "G+A /90", "key passes /90", "passes /90",
];
mars_table(&cheaders, &crows);
```

### Sergio Busquets: goals and assists by season

```rust

// ---- Sergio Busquets: goals and assists by season ----
use plotters::prelude::*;

let pname = "Sergio Busquets";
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
        .caption("Sergio Busquets: goals and assists by season", ("sans-serif", 18))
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

### Head-to-head: the five midfielders

```rust

// ---- head-to-head: the five midfielders, per 90 ----
let mut comp: Vec<Vec<String>> = Vec::new();
for (name, t) in &career {
    let mins = t.minutes;
    comp.push(vec![
        name.clone(),
        t.apps.to_string(),
        format!("{:.2}", per90(t.goals, mins)),
        format!("{:.2}", per90(t.assists, mins)),
        format!("{:.2}", per90(t.goals + t.assists, mins)),
        format!("{:.2}", per90(t.key_passes, mins)),
        format!("{:.1}", per90(t.passes, mins)),
        format!("{:.1}", per90(t.duels_won as i64, mins)),
        format!("{:.1}", per90(t.tackles, mins)),
        format!("{:.1}", per90(t.interceptions, mins)),
        format!("{:.2}", per90(t.fouls_committed, mins)),
        format!("{:.2}", per90(t.shots, mins)),
        format!("{:.2}", per90(t.shots_on_target, mins)),
    ]);
}
let comp_headers = [
    "player", "apps", "goals /90", "assists /90", "G+A /90", "key passes /90",
    "passes /90", "duels won /90", "tackles /90",
    "interceptions /90", "fouls /90", "shots /90", "SoT /90",
];
mars_table(&comp_headers, &comp);
```

### Attacking output vs the big-five league midfielder average

```rust

// ---- goals + assists per 90 vs big-five league average, by season ----
use plotters::prelude::*;
use std::collections::BTreeMap;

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
                .map(|p| p.contains("MIDFIELD"))
                .unwrap_or(false)
        })
        .filter_map(|i| ids.get(i).map(|s| s.to_string()))
        .collect()
};
let mut lg = league.lazy();
for c in ["minutes_played", "goals", "assists", "player_id", "match_id"] {
    if c == "player_id" || c == "match_id" {
        lg = lg.with_column(col(c).cast(DataType::Utf8));
    } else {
        lg = lg.with_column(col(c).cast(DataType::Int64));
    }
}
let lg = lg
    .filter(col("player_id").is_in(lit(att_ids.clone())))
    .filter(col("minutes_played").gt(lit(0i64)))
    .select([col("player_id"), col("match_id"), col("minutes_played"), col("goals"), col("assists")])
    .collect()
    .expect("league attacker filter failed");

let mut mt = matches.lazy();
for c in ["id", "season", "league"] {
    mt = mt.with_column(col(c).cast(DataType::Utf8));
}
let mt = mt
    .filter(col("league").is_in(lit(Series::new("big5".into(), big5.clone()))))
    .select([col("id"), col("season")])
    .collect()
    .expect("big-five matches failed");

let joined = lg
    .lazy()
    .join(mt.lazy(), vec![col("match_id")], vec![col("id")], JoinArgs::new(JoinType::Inner))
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
        .caption("Big-five league midfielders: goals + assists per 90 by season", ("sans-serif", 18))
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

### Defensive output by season

```rust

// ---- tackles and interceptions per 90 by season ----
use plotters::prelude::*;
use std::collections::BTreeMap;

let mut by_season_player: BTreeMap<(String, String), Tot> = BTreeMap::new();
for r in &rows {
    add(by_season_player.entry((r.player.clone(), r.season.clone())).or_default(), r);
}
let mut seasons: Vec<String> = by_season_player.keys().map(|(_, s)| s.clone()).collect();
seasons.sort_by_key(|s| season_key(s));
seasons.dedup();
let n = seasons.len() as i32;
let label_step = ((n / 10).max(1)) as usize;
let labels: Vec<String> = seasons.iter().map(|s| s.chars().take(7).collect()).collect();

let palette = [RED, GREEN, BLUE];
let player_names: Vec<String> = ids.iter().map(|id| name_of(id)).collect();

let figure = plotters::evcxr::evcxr_figure((720, 380), |root| {
    root.fill(&WHITE)?;
    let mut chart = ChartBuilder::on(&root)
        .caption("Defensive output: tackles and interceptions per 90 by season", ("sans-serif", 18))
        .margin(30)
        .x_label_area_size(30)
        .y_label_area_size(40)
        .build_cartesian_2d(-0.5..(n as f64 - 0.5), 0.0..6.0_f64)?;
    chart.configure_mesh()
        .y_desc("per 90")
        .x_labels((0..n).step_by(label_step).map(|i| i as f64))
        .x_label_formatter(&|x| {
            let i = (*x).round() as usize;
            labels.get(i).cloned().unwrap_or_default()
        })
        .draw()?;
    for (pi, pname) in player_names.iter().enumerate() {
        let color = palette[pi % palette.len()];
        let pts: Vec<(f64, f64)> = seasons
            .iter()
            .enumerate()
            .filter_map(|(i, s)| {
                let t = by_season_player.get(&(pname.clone(), s.clone()))?;
                let mins = t.minutes;
                if mins <= 0 {
                    return None;
                }
                let per90 = (t.tackles + t.interceptions) as f64 * 90.0 / mins as f64;
                Some((i as f64, per90))
            })
            .collect();
        chart.draw_series(LineSeries::new(pts.clone(), color))?;
        chart.draw_series(pts.iter().map(|p| Circle::new(*p, 3, color.filled())))?;
    }
    Ok(())
});
figure.evcxr_display();
```

## Discussion

The results are read against the three hypotheses stated in the Introduction.

### 1. Chance creation: artists versus anchors

If the popular memory is accurate, Iniesta and Fàbregas should lead key passes
per 90 and pass volume, while Busquets and Alonso should show deeper, simpler
distribution. The head-to-head table tests this directly: the player whose
key-pass rate sits highest was the game-breaker the reputation describes.

### 2. Goal involvement

Goals and assists per 90 should favour the most advanced players — Mata and
Fàbregas — over the deepest ones. A midfielder whose G+A per 90 rivals a
forward's is a genuine goal threat; one whose assists far exceed goals is a
creator who let others finish.

### 3. Defensive contribution

Tackles, interceptions and duels won per 90 should be highest for Busquets and
Alonso, who played deepest. A player who operated further forward should not.
The defensive chart tracks this across seasons, showing whether defensive output
was consistent or concentrated in particular years.

### 4. Discipline and context

Fouls and cards per 90, together with total minutes, separate "played a lot"
from "played aggressively". The club tables show whether output was concentrated
at Barcelona or spread across several clubs — Iniesta and Busquets are Barcelona
through and through, while Fàbregas, Alonso and Mata moved between Europe's
elite.

### Limitations

Per-match player statistics in the Soccers database are densest for recent
seasons; earlier seasons may be underrepresented, so season-by-season charts can
show gaps that reflect coverage rather than inactivity. For Alonso the recorded
sample is small and should not be read as a career measure. "Other" competitions
include domestic cups and international fixtures where data is available. All
figures are archive records computed from the matches present in the database,
not official all-time marks.

## Conclusion

This notebook has profiled five Spanish midfielders through the statistics that
define the position: chance creation, goal involvement, passing volume,
defensive contribution, and discipline. By expressing every rate per 90 minutes,
comparing each player against the others and against the big-five league
midfielder average, the analysis separates sustained quality from raw counting
stats.

The reproducible pipeline — from CSV extract to published tables and charts —
means these numbers can be regenerated as the dataset grows, and the same
structure can be applied to any other midfielder in the "A Look Back (Player
Edition)" series.
