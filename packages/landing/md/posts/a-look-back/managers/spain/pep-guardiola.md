---
title: 'A Look Back: Pep Guardiola'
description:
  "How successful were the modern era's most decorated managers, and what
  separated a title machine from a nearly man?"
author: hieudoan
date: '2026-11-28T21:28'
tags: [football, analysis, manager, a-look-back, mars, sqlite]
---

# A Look Back: Pep Guardiola

## Abstract

How successful were the modern era's most decorated managers, and what separated
a title machine from a nearly man? This study answers it for **Pep Guardiola** —
head coach, the professor — using the match results recorded in the Soccers
football database. Because the database holds no per-match manager statistics,
each career is reconstructed from the fixtures his clubs played during his
documented tenure, and every rate is expressed per game so that long reigns and
short spells compare fairly. League position and titles are taken from the
standings records, and all seven managers are benchmarked against each other.
All computation runs in Rust inside a `.mars` notebook (polars + plotters —
charts as inline SVG), and every table and figure is generated from the
extracted CSVs.

## Keywords

**Keywords:** football, analysis, manager, spain, pep-guardiola, mars, sqlite

## Table of contents

- [Abstract](#abstract)
- [Keywords](#keywords)
- [Introduction](#introduction)
- [Methods](#methods)
- [Results](#results)
  - [Coverage](#coverage)
  - [Data loading and match attribution](#data-loading-and-match-attribution)
  - [Career overview](#career-overview)
  - [Pep Guardiola: season-by-season](#pep-guardiola-season-by-season)
  - [Pep Guardiola: by club](#pep-guardiola-by-club)
  - [Pep Guardiola: by competition](#pep-guardiola-by-competition)
  - [Pep Guardiola: European record by season](#pep-guardiola-european-record-by-season)
  - [Head-to-head: the seven managers](#head-to-head-the-seven-managers)
  - [Domestic league points-per-game by season](#domestic-league-points-per-game-by-season)
- [Discussion](#discussion)
- [Conclusion](#conclusion)

## Introduction

This edition of "A Look Back (Player Edition)" turns from players to the men in
the technical area, profiling seven of the most successful managers of the
modern game: **Pep Guardiola** (head coach, the professor), alongside Jürgen
Klopp, Alex Ferguson, Arsène Wenger, Fabio Capello, Louis van Gaal and Vicente
del Bosque. Barcelona, Bayern Munich and Manchester City's meticulous manager,
the architect of positional play whose possession-based football has reshaped
the modern game and collected more league titles than any manager of his era. He
is measured against the other six on the same terms.

Reputation in management is even harder to quantify than in playing, because a
manager's record is the record of his clubs. This study therefore asks a
narrower, checkable question:

> **Across the matches the database covers, how did Pep Guardiola's teams
> perform — results, scoring rates, league positions and titles — during his
> documented tenure, and how does that compare with the other six managers?**

The guiding comparisons:

1. **Results efficiency** — win, draw and loss rates plus points per game across
   all recorded competitions.
2. **Scoring profile** — goals for and against per game, and clean sheets, as a
   proxy for control and defensive organisation.
3. **Peak and longevity** — league positions and titles by season, and the
   domestic league points-per-game trajectory across the whole era.

The metrics below are chosen to test these comparisons: per-game rates for
results and goals, season-by-season and club-by-club breakdowns, a
European-competition record, and a head-to-head table against the other six
managers.

## Methods

Data were extracted from the Soccers football database (`packages/data`) as CSV
snapshots: `matches` (fixture results: date, season, league, teams, score),
`season` and `league` (season/year mapping), `standing` (final league tables:
position and points per team per season) and `team`/`manager` (club and manager
identities).

The analysis runs entirely in Rust inside the notebook. Because the database
holds no manager attribution for matches, each manager's tenure is encoded as
data — a list of club spells with start and end dates taken from the historical
record — and every fixture in `matches.csv` involving those clubs inside those
windows is attributed to him. A fixture counts for a manager if either side is
one of his clubs; when two profiled managers' clubs meet, the match counts for
both, each from his own team's perspective.

**Sample.** The unit of analysis is one _match_ — a `matches.csv` row in which a
profiled club appears during a tenure window. Duplicate fixtures introduced by
the two team-id namespaces in the extract are collapsed by keeping the first row
per (spell, date).

**Variables and formulas.**

- _Result_ from the manager's club perspective: win = 3 points, draw = 1, loss =
  0; _PPG_ = total points / matches.
- _Goals for/against per game_ = Σ goals / matches; _clean sheets_ = matches
  with 0 goals conceded.
- _League position and points_ come from `standing.csv` (already deduplicated),
  joined by league, season year and team — not recomputed from `matches.csv`,
  whose duplicated fixtures would distort tables.
- _Domestic league_ = the club's top-flight league (Premier League, Bundesliga
  or La Liga); _European club competition_ = Champions League, Europa League or
  Conference League; everything else is classed as other.

**Coverage caveats.** League coverage in `matches.csv` begins around 1993 for
England and Germany and 1973 for Spain, so Alex Ferguson's 1986–93 seasons at
Manchester United are absent from the record. Domestic cup competitions (FA Cup,
League Cup, DFB-Pokal, Copa del Rey) are largely missing from the extract, so
the record reflects league and UEFA club football rather than every fixture a
manager oversaw. Tenure dates are historical fact encoded in the notebook, not
derived from the database; `team_manager.csv` was checked and found too sparse
to use. Where a cup was decided by extra time or penalties, the recorded score
is used as-is.

Each code cell produces one output — a table, a chart, or a short text summary —
so results can be read top to bottom.

## Results

All figures and tables below are computed directly from the extracted data. Each
code cell produces one output — a table, a chart, or a short text summary.

### Coverage

Before any comparison, it is worth stating what the data actually contain. The
match extract covers league football and the main UEFA club competitions from
roughly 1993 onwards for England and Germany (La Liga reaches back further), but
domestic cups are largely absent and early-1990s English football is only
partially covered. For Guardiola the record spans three leagues (La Liga,
Bundesliga, Premier League) and two overlapping eras of coverage; the 2008–12
Barcelona seasons include some duplicated fixtures in the extract, which the
attribution step collapses. The coverage cell below reports, for each manager,
the matches actually attributed inside his tenure windows, so that every later
table can be read against the sample it describes.

### Data loading and match attribution

```rust

use polars::prelude::*;
use std::collections::{BTreeMap, HashMap, HashSet};

// ---- the seven managers and their club spells ----
const MANAGERS: [(&str, &str); 7] = [
    ("Jürgen Klopp", "Klopp"),
    ("Pep Guardiola", "Guardiola"),
    ("Alex Ferguson", "Ferguson"),
    ("Arsène Wenger", "Wenger"),
    ("Fabio Capello", "Capello"),
    ("Louis van Gaal", "van Gaal"),
    ("Vicente del Bosque", "del Bosque"),
];

#[derive(Clone)]
struct Spell {
    mgr: usize,
    club: &'static str,
    lid: i64, // domestic league id (league.csv) for standings lookups
    tid: i64, // team id (team.csv) for standings lookups
    names: &'static [(&'static str, &'static str)], // (matches.csv name, team id)
    start: &'static str,
    end: &'static str,
}

const SPELLS: &[Spell] = &[
    Spell { mgr: 0, club: "Borussia Dortmund", lid: 9, tid: 192,
        names: &[("Dortmund", "192"), ("Borussia Dortmund", "1649")],
        start: "2008-07-01", end: "2015-05-23" },
    Spell { mgr: 0, club: "Liverpool", lid: 1, tid: 7,
        names: &[("Liverpool", "7")],
        start: "2015-10-08", end: "2024-05-19" },
    Spell { mgr: 1, club: "Barcelona", lid: 13, tid: 368,
        names: &[("Barcelona", "141"), ("Barcelona", "368")],
        start: "2008-07-01", end: "2012-06-30" },
    Spell { mgr: 1, club: "Bayern Munich", lid: 9, tid: 190,
        names: &[("Bayern Munich", "190")],
        start: "2013-07-01", end: "2016-06-30" },
    Spell { mgr: 1, club: "Manchester City", lid: 1, tid: 9,
        names: &[("Man City", "9"), ("Manchester City", "1664")],
        start: "2016-07-01", end: "2100-01-01" },
    Spell { mgr: 2, club: "Manchester United", lid: 1, tid: 22,
        names: &[("Man United", "22"), ("Manchester United", "1648")],
        start: "1986-11-06", end: "2013-05-19" },
    Spell { mgr: 3, club: "Arsenal", lid: 1, tid: 1,
        names: &[("Arsenal", "1")],
        start: "1996-09-22", end: "2018-05-13" },
    // Fabio Capello: Milan 1987-91 (pre-coverage), Real Madrid 1996-97,
    // Milan return 1997, Roma 1999-2004, Milan 2007
    Spell { mgr: 4, club: "AC Milan", lid: 11, tid: 286,
        names: &[("Milan", "286"), ("AC Milan", "1884")],
        start: "1987-07-01", end: "1991-06-30" },
    Spell { mgr: 4, club: "Real Madrid", lid: 13, tid: 373,
        names: &[("Real Madrid", "146"), ("Real Madrid", "373"), ("Real Madrid", "627")],
        start: "1996-07-01", end: "1997-01-14" },
    Spell { mgr: 4, club: "AC Milan", lid: 11, tid: 286,
        names: &[("Milan", "286"), ("AC Milan", "1884")],
        start: "1997-01-14", end: "1997-06-30" },
    Spell { mgr: 4, club: "AS Roma", lid: 11, tid: 278,
        names: &[("Roma", "278"), ("AS Roma", "1852")],
        start: "1999-07-01", end: "2004-06-30" },
    Spell { mgr: 4, club: "AC Milan", lid: 11, tid: 286,
        names: &[("Milan", "286"), ("AC Milan", "1884")],
        start: "2007-01-01", end: "2007-06-30" },
    // Louis van Gaal: Ajax 1991-97 (coverage from 1993), Barcelona 1997-2000,
    // Bayern 2009-2013, Manchester United 2014-2016
    Spell { mgr: 5, club: "Ajax", lid: 17, tid: 551,
        names: &[("Ajax", "551"), ("Ajax Amsterdam", "1851")],
        start: "1991-07-01", end: "1997-06-30" },
    Spell { mgr: 5, club: "Barcelona", lid: 13, tid: 368,
        names: &[("Barcelona", "141"), ("Barcelona", "368")],
        start: "1997-07-01", end: "2000-06-30" },
    Spell { mgr: 5, club: "Bayern Munich", lid: 9, tid: 190,
        names: &[("Bayern Munich", "190")],
        start: "2009-07-01", end: "2013-06-30" },
    Spell { mgr: 5, club: "Manchester United", lid: 1, tid: 22,
        names: &[("Man United", "22"), ("Manchester United", "1648")],
        start: "2014-07-01", end: "2016-06-30" },
    // Vicente del Bosque: Real Madrid 1996-2003
    Spell { mgr: 6, club: "Real Madrid", lid: 13, tid: 373,
        names: &[("Real Madrid", "146"), ("Real Madrid", "373"), ("Real Madrid", "627")],
        start: "1996-07-01", end: "2003-06-30" },
];

#[derive(Clone)]
struct MRow {
    mgr: usize,
    club: String,
    team: String,
    season: String,
    league: String,
    gf: i64,
    ga: i64,
    comp: u8, // 0 domestic league, 1 European club comp, 2 other
    slid: i64, // spell league id (0 unless comp == 0)
    stid: i64, // spell team id (0 unless comp == 0)
    date: String,
}

fn comp_of(league: &str) -> u8 {
    if ["English Premier League", "German Bundesliga", "Spanish La Liga", "Scottish Premiership"]
        .contains(&league)
    {
        0
    } else if ["Champions League", "UEFA Europa League", "UEFA Conference League"]
        .contains(&league)
    {
        1
    } else {
        2
    }
}

fn result(gf: i64, ga: i64) -> i64 {
    if gf > ga { 3 } else if gf == ga { 1 } else { 0 }
}

// ---- matches.csv: attribute every fixture to a manager spell ----
let m = LazyCsvReader::new("data/matches.csv")
    .finish()
    .expect("failed to open data/matches.csv")
    .select([
        col("date"), col("season"), col("league"), col("home"), col("away"),
        col("hg"), col("ag"), col("hid"), col("aid"),
    ])
    .with_columns([
        col("date").cast(DataType::String),
        col("season").cast(DataType::String),
        col("league").cast(DataType::String),
        col("home").cast(DataType::String),
        col("away").cast(DataType::String),
        col("hg").cast(DataType::String),
        col("ag").cast(DataType::String),
        col("hid").cast(DataType::String),
        col("aid").cast(DataType::String),
    ])
    .collect()
    .expect("collect matches.csv failed");

let dcol = m.column("date").unwrap().str().unwrap();
let scol = m.column("season").unwrap().str().unwrap();
let lcol = m.column("league").unwrap().str().unwrap();
let hcol = m.column("home").unwrap().str().unwrap();
let acol = m.column("away").unwrap().str().unwrap();
let hgcol = m.column("hg").unwrap().str().unwrap();
let agcol = m.column("ag").unwrap().str().unwrap();
let hidcol = m.column("hid").unwrap().str().unwrap();
let aidcol = m.column("aid").unwrap().str().unwrap();

let mut rows: Vec<MRow> = Vec::new();
let mut seen: HashSet<(usize, String)> = HashSet::new();
for i in 0..m.height() {
    let date = dcol.get(i).unwrap_or("");
    let hg: i64 = hgcol.get(i).and_then(|s| s.trim().parse().ok()).unwrap_or(-1);
    let ag: i64 = agcol.get(i).and_then(|s| s.trim().parse().ok()).unwrap_or(-1);
    if hg < 0 || ag < 0 {
        continue;
    }
    let home = hcol.get(i).unwrap_or("");
    let away = acol.get(i).unwrap_or("");
    let hid = hidcol.get(i).unwrap_or("");
    let aid = aidcol.get(i).unwrap_or("");
    for (si, sp) in SPELLS.iter().enumerate() {
        if date < sp.start || date > sp.end {
            continue;
        }
        let home_hit = sp.names.iter().any(|(n, id)| *n == home && *id == hid);
        let away_hit = sp.names.iter().any(|(n, id)| *n == away && *id == aid);
        if !home_hit && !away_hit {
            continue;
        }
        // the same fixture can appear twice under the two team-id namespaces;
        // a club plays at most once per day, so (spell, date) identifies it
        if !seen.insert((si, date.to_string())) {
            continue;
        }
        let comp = comp_of(lcol.get(i).unwrap_or(""));
        rows.push(MRow {
            mgr: sp.mgr,
            club: sp.club.to_string(),
            team: (if home_hit { home } else { away }).to_string(),
            season: scol.get(i).unwrap_or("").to_string(),
            league: lcol.get(i).unwrap_or("").to_string(),
            gf: if home_hit { hg } else { ag },
            ga: if home_hit { ag } else { hg },
            comp,
            slid: if comp == 0 { sp.lid } else { 0 },
            stid: if comp == 0 { sp.tid } else { 0 },
            date: date.to_string(),
        });
    }
}
println!("attributed {} matches across {} spells", rows.len(), SPELLS.len());
for (mi, (full, short)) in MANAGERS.iter().enumerate() {
    let n = rows.iter().filter(|r| r.mgr == mi).count();
    println!("{} ({}): {} matches", full, short, n);
}

// ---- league positions and points from standing.csv ----
// key: (league_id, season_year, team_id) -> (position, points)
let seas = LazyCsvReader::new("data/season.csv")
    .finish()
    .expect("failed to open data/season.csv")
    .select([col("league_id"), col("year"), col("id")])
    .with_columns([
        col("league_id").cast(DataType::Int64),
        col("year").cast(DataType::Int64),
        col("id").cast(DataType::Int64),
    ])
    .collect()
    .expect("collect season.csv failed");
let st = LazyCsvReader::new("data/standing.csv")
    .finish()
    .expect("failed to open data/standing.csv")
    .select([col("league_id"), col("season_id"), col("team_id"), col("position"), col("points")])
    .with_columns([
        col("league_id").cast(DataType::Int64),
        col("season_id").cast(DataType::Int64),
        col("team_id").cast(DataType::Int64),
        col("position").cast(DataType::Int64),
        col("points").cast(DataType::Int64),
    ])
    .collect()
    .expect("collect standing.csv failed");

let i64col = |df: &DataFrame, name: &str| -> Vec<Option<i64>> {
    df.column(name)
        .unwrap()
        .clone()
        .i64()
        .unwrap()
        .iter()
        .collect()
};

let sl = i64col(&seas, "league_id");
let sy = i64col(&seas, "year");
let sid = i64col(&seas, "id");
let mut sid2ly: HashMap<i64, (i64, i64)> = HashMap::new();
for i in 0..seas.height() {
    if let (Some(s), Some(l), Some(y)) = (sid[i], sl[i], sy[i]) {
        sid2ly.insert(s, (l, y));
    }
}

let tl = i64col(&st, "league_id");
let ts = i64col(&st, "season_id");
let tt = i64col(&st, "team_id");
let tp = i64col(&st, "position");
let tpts = i64col(&st, "points");
let mut positions: HashMap<(i64, i64, i64), (i64, i64)> = HashMap::new();
for i in 0..st.height() {
    if let (Some(l), Some(s), Some(t), Some(p), Some(pts)) =
        (tl[i], ts[i], tt[i], tp[i], tpts[i])
    {
        if let Some(&(l2, y)) = sid2ly.get(&s) {
            positions.insert((l2, y, t), (p, pts));
        }
    }
}
println!("league positions loaded: {}", positions.len());
```

### Career overview

```rust

// ---- career overview: all seven managers ----
#[derive(Default, Clone)]
struct Agg {
    apps: i64,
    w: i64,
    d: i64,
    l: i64,
    gf: i64,
    ga: i64,
    cs: i64,
}
fn bump(a: &mut Agg, r: &MRow) {
    a.apps += 1;
    a.gf += r.gf;
    a.ga += r.ga;
    if r.gf == 0 { a.cs += 1; }
    if r.gf > r.ga { a.w += 1; } else if r.gf == r.ga { a.d += 1; } else { a.l += 1; }
}

let mut table: Vec<Vec<String>> = Vec::new();
for (mi, (full, _)) in MANAGERS.iter().enumerate() {
    let mr: Vec<&MRow> = rows.iter().filter(|r| r.mgr == mi).collect();
    let mut a = Agg::default();
    for r in &mr { bump(&mut a, r); }
    let mut seasons: Vec<String> = mr.iter().map(|r| r.season.clone()).collect();
    seasons.sort(); seasons.dedup();
    let mut clubs: Vec<String> = mr.iter().map(|r| r.club.clone()).collect();
    clubs.sort(); clubs.dedup();
    // league titles: unique (league, season, team) standing rows finished 1st
    let mut titles: HashSet<(i64, i64, i64)> = HashSet::new();
    for r in mr.iter().filter(|r| r.comp == 0) {
        let yr: i64 = r.season.parse().unwrap_or(0);
        if positions.get(&(r.slid, yr, r.stid)).map(|p| p.0 == 1).unwrap_or(false) {
            titles.insert((r.slid, yr, r.stid));
        }
    }
    let pts = a.w * 3 + a.d;
    let apps = a.apps.max(1) as f64;
    table.push(vec![
        full.to_string(),
        clubs.join(", "),
        seasons.len().to_string(),
        a.apps.to_string(),
        format!("{}-{}-{}", a.w, a.d, a.l),
        format!("{}-{}", a.gf, a.ga),
        format!("{:+}", a.gf - a.ga),
        pts.to_string(),
        format!("{:.2}", pts as f64 / apps),
        format!("{:.1}%", 100.0 * a.w as f64 / apps),
        a.cs.to_string(),
        titles.len().to_string(),
    ]);
}
let headers = [
    "manager", "clubs", "seasons", "apps", "W-D-L", "GF-GA", "GD",
    "pts", "PPG", "win %", "clean sheets", "league titles",
];
mars_table(&headers, &table);
println!("Points use 3/1/0 for every recorded match, cups included.");
```

### Pep Guardiola: season-by-season

```rust

// ---- Pep Guardiola: season-by-season ----
let pname = "Pep Guardiola";
let mi = MANAGERS.iter().position(|(f, _)| *f == pname).unwrap();

#[derive(Default)]
struct SAgg {
    apps: i64, w: i64, d: i64, l: i64, gf: i64, ga: i64,
}

let mut by_season: BTreeMap<String, SAgg> = BTreeMap::new();
let mut season_clubs: BTreeMap<String, Vec<String>> = BTreeMap::new();
let mut season_league: BTreeMap<String, (i64, i64)> = BTreeMap::new(); // (slid,stid)
for r in rows.iter().filter(|r| r.mgr == mi) {
    let e = by_season.entry(r.season.clone()).or_default();
    e.apps += 1; e.gf += r.gf; e.ga += r.ga;
    if r.gf > r.ga { e.w += 1; } else if r.gf == r.ga { e.d += 1; } else { e.l += 1; }
    let clubs = season_clubs.entry(r.season.clone()).or_default();
    if !clubs.contains(&r.club) { clubs.push(r.club.clone()); }
    if r.comp == 0 && !season_league.contains_key(&r.season) {
        season_league.insert(r.season.clone(), (r.slid, r.stid));
    }
}

let mut table: Vec<Vec<String>> = Vec::new();
for (season, a) in by_season.iter() {
    let pts = a.w * 3 + a.d;
    let ppg = pts as f64 / a.apps.max(1) as f64;
    let (pos, lpts) = season_league
        .get(season)
        .and_then(|&(slid, stid)| {
            let yr: i64 = season.parse().unwrap_or(0);
            positions.get(&(slid, yr, stid)).copied()
        })
        .map(|(p, pts)| (p.to_string(), pts.to_string()))
        .unwrap_or_else(|| ("-".to_string(), "-".to_string()));
    let mut clubs = season_clubs.get(season).cloned().unwrap_or_default();
    clubs.sort();
    table.push(vec![
        season.clone(),
        clubs.join(" / "),
        a.apps.to_string(),
        format!("{}-{}-{}", a.w, a.d, a.l),
        format!("{}-{}", a.gf, a.ga),
        format!("{:+}", a.gf - a.ga),
        pts.to_string(),
        format!("{:.2}", ppg),
        pos,
        lpts,
    ]);
}
let headers = [
    "season", "club", "apps", "W-D-L", "GF-GA", "GD", "pts", "PPG",
    "league pos", "league pts",
];
mars_table(&headers, &table);
```

### Pep Guardiola: by club

```rust

// ---- Pep Guardiola: by club ----
let pname = "Pep Guardiola";
let mi = MANAGERS.iter().position(|(f, _)| *f == pname).unwrap();

#[derive(Default)]
struct A2 { apps: i64, w: i64, d: i64, l: i64, gf: i64, ga: i64 }

let mut by_club: BTreeMap<String, A2> = BTreeMap::new();
let mut club_first: BTreeMap<String, String> = BTreeMap::new();
let mut club_last: BTreeMap<String, String> = BTreeMap::new();
for r in rows.iter().filter(|r| r.mgr == mi) {
    let e = by_club.entry(r.club.clone()).or_default();
    e.apps += 1; e.gf += r.gf; e.ga += r.ga;
    if r.gf > r.ga { e.w += 1; } else if r.gf == r.ga { e.d += 1; } else { e.l += 1; }
    let f = club_first.entry(r.club.clone()).or_insert_with(|| r.date.clone());
    if r.date < *f { *f = r.date.clone(); }
    let l = club_last.entry(r.club.clone()).or_insert_with(|| r.date.clone());
    if r.date > *l { *l = r.date.clone(); }
}

let mut table: Vec<Vec<String>> = Vec::new();
for (club, a) in by_club.iter() {
    let pts = a.w * 3 + a.d;
    table.push(vec![
        club.clone(),
        club_first.get(club).cloned().unwrap_or_default(),
        club_last.get(club).cloned().unwrap_or_default(),
        a.apps.to_string(),
        format!("{}-{}-{}", a.w, a.d, a.l),
        format!("{}-{}", a.gf, a.ga),
        format!("{:+}", a.gf - a.ga),
        pts.to_string(),
        format!("{:.2}", pts as f64 / a.apps.max(1) as f64),
    ]);
}
let headers = [
    "club", "first match", "last match", "apps", "W-D-L", "GF-GA",
    "GD", "pts", "PPG",
];
mars_table(&headers, &table);
```

### Pep Guardiola: by competition

```rust

// ---- Pep Guardiola: by competition ----
let pname = "Pep Guardiola";
let mi = MANAGERS.iter().position(|(f, _)| *f == pname).unwrap();

#[derive(Default)]
struct A3 { apps: i64, w: i64, d: i64, l: i64, gf: i64, ga: i64 }

let mut by_league: BTreeMap<String, A3> = BTreeMap::new();
for r in rows.iter().filter(|r| r.mgr == mi) {
    let e = by_league.entry(r.league.clone()).or_default();
    e.apps += 1; e.gf += r.gf; e.ga += r.ga;
    if r.gf > r.ga { e.w += 1; } else if r.gf == r.ga { e.d += 1; } else { e.l += 1; }
}

let comp_label = |league: &str| -> &'static str {
    if ["English Premier League", "German Bundesliga", "Spanish La Liga", "Scottish Premiership"]
        .contains(&league) { "domestic league" }
    else if ["Champions League", "UEFA Europa League", "UEFA Conference League"]
        .contains(&league) { "European club comp" }
    else { "other" }
};

let mut table: Vec<Vec<String>> = Vec::new();
for (league, a) in by_league.iter() {
    let pts = a.w * 3 + a.d;
    table.push(vec![
        league.clone(),
        comp_label(league).to_string(),
        a.apps.to_string(),
        format!("{}-{}-{}", a.w, a.d, a.l),
        format!("{}-{}", a.gf, a.ga),
        format!("{:+}", a.gf - a.ga),
        pts.to_string(),
        format!("{:.2}", pts as f64 / a.apps.max(1) as f64),
    ]);
}
let headers = [
    "competition", "type", "apps", "W-D-L", "GF-GA", "GD", "pts", "PPG",
];
mars_table(&headers, &table);
```

### Pep Guardiola: European record by season

```rust

// ---- Pep Guardiola: European record by season ----
let pname = "Pep Guardiola";
let mi = MANAGERS.iter().position(|(f, _)| *f == pname).unwrap();

#[derive(Default)]
struct E1 { apps: i64, w: i64, d: i64, l: i64, gf: i64, ga: i64 }

let mut by: BTreeMap<(String, String), E1> = BTreeMap::new();
for r in rows.iter().filter(|r| r.mgr == mi && r.comp == 1) {
    let e = by.entry((r.season.clone(), r.league.clone())).or_default();
    e.apps += 1; e.gf += r.gf; e.ga += r.ga;
    if r.gf > r.ga { e.w += 1; } else if r.gf == r.ga { e.d += 1; } else { e.l += 1; }
}

let mut table: Vec<Vec<String>> = Vec::new();
for ((season, league), a) in by.iter() {
    table.push(vec![
        season.clone(),
        league.clone(),
        a.apps.to_string(),
        format!("{}-{}-{}", a.w, a.d, a.l),
        format!("{}-{}", a.gf, a.ga),
        format!("{:+}", a.gf - a.ga),
    ]);
}
let headers = ["season", "competition", "apps", "W-D-L", "GF-GA", "GD"];
mars_table(&headers, &table);
if table.is_empty() {
    println!("no European club competition matches recorded");
}
```

### Head-to-head: the seven managers

```rust

// ---- head-to-head: the seven managers ----
#[derive(Default, Clone)]
struct H { apps: i64, w: i64, d: i64, l: i64, gf: i64, ga: i64 }

let mut per: Vec<H> = vec![H::default(); MANAGERS.len()];
let mut title_sets: Vec<HashSet<(i64, i64, i64)>> =
    (0..MANAGERS.len()).map(|_| HashSet::new()).collect();
let mut season_sets: Vec<HashSet<String>> =
    (0..MANAGERS.len()).map(|_| HashSet::new()).collect();
let mut club_sets: Vec<HashSet<String>> =
    (0..MANAGERS.len()).map(|_| HashSet::new()).collect();

for r in rows.iter() {
    let h = &mut per[r.mgr];
    h.apps += 1; h.gf += r.gf; h.ga += r.ga;
    if r.gf > r.ga { h.w += 1; } else if r.gf == r.ga { h.d += 1; } else { h.l += 1; }
    season_sets[r.mgr].insert(r.season.clone());
    club_sets[r.mgr].insert(r.club.clone());
    if r.comp == 0 {
        let yr: i64 = r.season.parse().unwrap_or(0);
        if positions.get(&(r.slid, yr, r.stid)).map(|p| p.0 == 1).unwrap_or(false) {
            title_sets[r.mgr].insert((r.slid, yr, r.stid));
        }
    }
}

let mut table: Vec<Vec<String>> = Vec::new();
for (mi, (full, _)) in MANAGERS.iter().enumerate() {
    let h = &per[mi];
    let apps = h.apps.max(1) as f64;
    let pts = h.w * 3 + h.d;
    table.push(vec![
        full.to_string(),
        h.apps.to_string(),
        season_sets[mi].len().to_string(),
        club_sets[mi].len().to_string(),
        format!("{:.1}%", 100.0 * h.w as f64 / apps),
        format!("{:.1}%", 100.0 * h.d as f64 / apps),
        format!("{:.1}%", 100.0 * h.l as f64 / apps),
        format!("{:.2}", pts as f64 / apps),
        format!("{:.2}", h.gf as f64 / apps),
        format!("{:.2}", h.ga as f64 / apps),
        format!("{:+.2}", (h.gf - h.ga) as f64 / apps),
        title_sets[mi].len().to_string(),
    ]);
}
let headers = [
    "manager", "apps", "seasons", "clubs", "win %", "draw %", "loss %",
    "PPG", "GF/game", "GA/game", "GD/game", "league titles",
];
mars_table(&headers, &table);
```

### Domestic league points-per-game by season

```rust

// ---- domestic league points-per-game by season ----
use plotters::prelude::*;

#[derive(Default)]
struct PA { pts: i64, apps: i64 }

// season -> (points, apps) per manager, domestic league matches only
let mut dom: Vec<BTreeMap<String, PA>> =
    (0..MANAGERS.len()).map(|_| BTreeMap::new()).collect();
for r in rows.iter().filter(|r| r.comp == 0) {
    let e = dom[r.mgr].entry(r.season.clone()).or_default();
    e.pts += result(r.gf, r.ga);
    e.apps += 1;
}

let mut seasons: Vec<String> = dom
    .iter()
    .flat_map(|m| m.keys().cloned())
    .collect::<HashSet<_>>()
    .into_iter()
    .collect();
seasons.sort();
let n = seasons.len();
let sidx: HashMap<&str, usize> =
    seasons.iter().enumerate().map(|(i, s)| (s.as_str(), i)).collect();

let colors = [RED, BLUE, GREEN, YELLOW, MAGENTA, CYAN, BLACK];
let ymax = dom
    .iter()
    .flat_map(|m| m.values().map(|a| a.pts as f64 / a.apps.max(1) as f64))
    .fold(0.0_f64, f64::max)
    * 1.15
    + 1e-9;

let figure = plotters::evcxr::evcxr_figure((760, 420), |root| {
    root.fill(&WHITE)?;
    let mut chart = ChartBuilder::on(&root)
        .caption("Domestic league points per game by season", ("sans-serif", 18))
        .margin(30)
        .x_label_area_size(40)
        .y_label_area_size(45)
        .build_cartesian_2d(-0.5..(n as f64 - 0.5), 0.0..ymax)?;
    let label_step = ((n / 12).max(1)) as usize;
    let labels: Vec<String> = seasons
        .iter()
        .enumerate()
        .map(|(i, s)| {
            if i % label_step == 0 || i == n - 1 {
                s.chars().rev().take(2).collect::<String>().chars().rev().collect()
            } else {
                String::new()
            }
        })
        .collect();
    chart
        .configure_mesh()
        .y_desc("points per game")
        .x_labels(n)
        .x_label_formatter(&move |x: &f64| {
            labels.get(*x as usize).cloned().unwrap_or_default()
        })
        .draw()?;
    for (mi, m) in dom.iter().enumerate() {
        let pts: Vec<(f64, f64)> = m
            .iter()
            .filter_map(|(s, a)| {
                sidx.get(s.as_str()).map(|&i| {
                    (i as f64, a.pts as f64 / a.apps.max(1) as f64)
                })
            })
            .collect();
        if pts.is_empty() {
            continue;
        }
        let color = colors[mi % colors.len()];
        chart.draw_series(LineSeries::new(pts.clone(), color))?;
        chart.draw_series(
            pts.iter().map(|p| Circle::new(*p, 3, color.filled())),
        )?;
    }
    Ok(())
});
figure.evcxr_display();
```

## Discussion

The results are read against the comparisons stated in the Introduction.

### 1. Results efficiency

Points per game and the win/draw/loss split measure how often the team took
maximum value from each fixture. Because every manager is measured on the same
per-game basis across all recorded competitions, the head-to-head table compares
like with like even though the tenures span different eras and leagues — a
Bundesliga schedule and a Premier League schedule are both just matches won,
drawn and lost.

### 2. Scoring profile

Goals for and against per game, plus clean sheets, describe the style of
football each manager produced: high-scoring dominance, controlled containment,
or reactive football. These rates are computed only from recorded matches, so
they reflect the competitions the extract covers — league and UEFA club football
— rather than the full fixture list.

### 3. Peak, longevity and context

The season-by-season tables and the points-per-game trajectory show how each
record was built: sustained excellence across a long reign, or peaks separated
by rebuilding years. League positions and titles come from the official
standings records, so they are not distorted by the duplicate fixtures present
in the match extract.

### Limitations

This is a results-only reconstruction: the database holds no manager
attribution, so tenure windows are encoded from the historical record and any
boundary match on an appointment or departure day could be marginally
misattributed. Domestic cups are missing from the extract, which flatters or
flatters-no-one depending on how cup-heavy a manager's success was. Early
coverage gaps (pre-1993 England, patchy European data) mean the record is a
lower bound on each manager's true career, and per-game rates over a handful of
matches should be read with care. All figures are computed from the matches
present in the database, not official career records.

## Conclusion

This study asked how Pep Guardiola's teams performed — results, scoring rates,
league positions and titles — during his documented tenure, and how that
compares with the other managers in the edition. The per-game rates,
season-by-season tables, club and competition breakdowns, European record and
head-to-head table in the Results section answer that question directly, within
the limits of the coverage the database provides.

The analysis is fully reproducible: every table and figure is generated from the
extracted CSVs by the Rust cells in this notebook, and the same pipeline can be
applied to any other manager by adding his club spells to the tenure table.
