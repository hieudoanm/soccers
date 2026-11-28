---
author: hieudoan
date: '2026-11-28T21:45'
description:
  "How successful were the modern era's most decorated managers, and what
  separated a title machine from a nearly man?"
tags: [football, analysis, manager, a-look-back, mars, sqlite]
title: 'A Look Back (Manager): Pep Guardiola'
---

# A Look Back (Manager): Pep Guardiola

## Abstract

How successful were the modern era's most decorated managers, and what separated
a title machine from a nearly man? This study answers it for **Pep Guardiola** —
head coach, the professor — using the match results recorded in the Soccers
football database. Because the database holds no per-match manager statistics,
each career is reconstructed from the fixtures his clubs played during his
documented tenure, and every rate is expressed per game so that long reigns and
short spells compare fairly. League position and titles are taken from the
standings records, and all eight managers are benchmarked against each other.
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
  - [Head-to-head: the eight managers](#head-to-head-the-eight-managers)
  - [Domestic league points-per-game by season](#domestic-league-points-per-game-by-season)
- [Discussion](#discussion)
- [Conclusion](#conclusion)

## Introduction

This edition of "A Look Back (Player Edition)" turns from players to the men in
the technical area, profiling eight of the most successful managers of the
modern game: **Pep Guardiola** (head coach, the professor), alongside Jürgen
Klopp, Alex Ferguson, Arsène Wenger, Fabio Capello, Louis van Gaal, Vicente del
Bosque and Guus Hiddink. Barcelona, Bayern Munich and Manchester City's
meticulous manager, the architect of positional play whose possession-based
football has reshaped the modern game and collected more league titles than any
manager of his era. He is measured against the other seven on the same terms.

Reputation in management is even harder to quantify than in playing, because a
manager's record is the record of his clubs. This study therefore asks a
narrower, checkable question:

> **Across the matches the database covers, how did Pep Guardiola's teams
> perform — results, scoring rates, league positions and titles — during his
> documented tenure, and how does that compare with the other seven managers?**

The guiding comparisons:

1. **Results efficiency** — win, draw and loss rates plus points per game across
   all recorded competitions.
2. **Scoring profile** — goals for and against per game, and clean sheets, as a
   proxy for control and defensive organisation.
3. **Peak and longevity** — league positions and titles by season, and the
   domestic league points-per-game trajectory across the whole era.

The metrics below are chosen to test these comparisons: per-game rates for
results and goals, season-by-season and club-by-club breakdowns, a
European-competition record, and a head-to-head table against the other seven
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

// ---- the eight managers and their club spells ----
const MANAGERS: [(&str, &str); 8] = [
    ("Jürgen Klopp", "Klopp"),
    ("Pep Guardiola", "Guardiola"),
    ("Alex Ferguson", "Ferguson"),
    ("Arsène Wenger", "Wenger"),
    ("Fabio Capello", "Capello"),
    ("Louis van Gaal", "van Gaal"),
    ("Vicente del Bosque", "del Bosque"),
    ("Guus Hiddink", "Hiddink"),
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
    // Guus Hiddink: PSV 1988-90 (pre-coverage), PSV 2002-06, PSV 2009-10,
    // Chelsea 2009-11, Anzhi 2012-13 (not covered), Chelsea 2015
    Spell { mgr: 7, club: "PSV Eindhoven", lid: 17, tid: 556,
        names: &[("PSV Eindhoven", "556")],
        start: "1988-07-01", end: "1990-06-30" },
    Spell { mgr: 7, club: "PSV Eindhoven", lid: 17, tid: 556,
        names: &[("PSV Eindhoven", "556")],
        start: "2002-07-01", end: "2006-06-30" },
    Spell { mgr: 7, club: "PSV Eindhoven", lid: 17, tid: 556,
        names: &[("PSV Eindhoven", "556")],
        start: "2009-07-01", end: "2010-06-30" },
    Spell { mgr: 7, club: "Chelsea", lid: 1, tid: 5,
        names: &[("Chelsea", "5")],
        start: "2009-07-01", end: "2011-06-30" },
    Spell { mgr: 7, club: "Chelsea", lid: 1, tid: 5,
        names: &[("Chelsea", "5")],
        start: "2015-07-01", end: "2015-12-24" },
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

```text
attributed 4873 matches across 22 spells
Jürgen Klopp (Klopp): 700 matches
Pep Guardiola (Guardiola): 845 matches
Alex Ferguson (Ferguson): 906 matches
Arsène Wenger (Wenger): 1005 matches
Fabio Capello (Capello): 258 matches
Louis van Gaal (van Gaal): 523 matches
Vicente del Bosque (del Bosque): 303 matches
Guus Hiddink (Hiddink): 333 matches
league positions loaded: 17064
```

### Career overview

```rust

// ---- career overview: all eight managers ----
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

```text
attributed 4873 matches across 22 spells
Jürgen Klopp (Klopp): 700 matches
Pep Guardiola (Guardiola): 845 matches
Alex Ferguson (Ferguson): 906 matches
Arsène Wenger (Wenger): 1005 matches
Fabio Capello (Capello): 258 matches
Louis van Gaal (van Gaal): 523 matches
Vicente del Bosque (del Bosque): 303 matches
Guus Hiddink (Hiddink): 333 matches
league positions loaded: 17064
Points use 3/1/0 for every recorded match, cups included.
```

| manager            | clubs                                             | seasons | apps | W-D-L       | GF-GA    | GD    | pts  | PPG  | win % | clean sheets | league titles |
| ------------------ | ------------------------------------------------- | ------- | ---- | ----------- | -------- | ----- | ---- | ---- | ----- | ------------ | ------------- |
| Jürgen Klopp       | Borussia Dortmund, Liverpool                      | 16      | 700  | 416-153-131 | 1448-728 | +720  | 1401 | 2.00 | 59.4% | 101          | 3             |
| Pep Guardiola      | Barcelona, Bayern Munich, Manchester City         | 18      | 845  | 597-135-113 | 2060-720 | +1340 | 1926 | 2.28 | 70.7% | 82           | 12            |
| Alex Ferguson      | Manchester United                                 | 20      | 906  | 582-187-137 | 1800-799 | +1001 | 1933 | 2.13 | 64.2% | 126          | 12            |
| Arsène Wenger      | Arsenal                                           | 22      | 1005 | 569-236-200 | 1862-991 | +871  | 1943 | 1.93 | 56.6% | 165          | 3             |
| Fabio Capello      | AC Milan, AS Roma, Real Madrid                    | 7       | 258  | 127-85-46   | 430-243  | +187  | 466  | 1.81 | 49.2% | 54           | 1             |
| Louis van Gaal     | Ajax, Barcelona, Bayern Munich, Manchester United | 13      | 523  | 330-95-98   | 1139-497 | +642  | 1085 | 2.07 | 63.1% | 70           | 4             |
| Vicente del Bosque | Real Madrid                                       | 7       | 303  | 165-79-59   | 587-353  | +234  | 574  | 1.89 | 54.5% | 45           | 3             |
| Guus Hiddink       | Chelsea, PSV Eindhoven                            | 7       | 333  | 216-61-56   | 703-278  | +425  | 709  | 2.13 | 64.9% | 47           | 1             |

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

```text
attributed 4873 matches across 22 spells
Jürgen Klopp (Klopp): 700 matches
Pep Guardiola (Guardiola): 845 matches
Alex Ferguson (Ferguson): 906 matches
Arsène Wenger (Wenger): 1005 matches
Fabio Capello (Capello): 258 matches
Louis van Gaal (van Gaal): 523 matches
Vicente del Bosque (del Bosque): 303 matches
Guus Hiddink (Hiddink): 333 matches
league positions loaded: 17064
Points use 3/1/0 for every recorded match, cups included.
```

| manager            | clubs                                             | seasons | apps | W-D-L       | GF-GA    | GD    | pts  | PPG  | win % | clean sheets | league titles |
| ------------------ | ------------------------------------------------- | ------- | ---- | ----------- | -------- | ----- | ---- | ---- | ----- | ------------ | ------------- |
| Jürgen Klopp       | Borussia Dortmund, Liverpool                      | 16      | 700  | 416-153-131 | 1448-728 | +720  | 1401 | 2.00 | 59.4% | 101          | 3             |
| Pep Guardiola      | Barcelona, Bayern Munich, Manchester City         | 18      | 845  | 597-135-113 | 2060-720 | +1340 | 1926 | 2.28 | 70.7% | 82           | 12            |
| Alex Ferguson      | Manchester United                                 | 20      | 906  | 582-187-137 | 1800-799 | +1001 | 1933 | 2.13 | 64.2% | 126          | 12            |
| Arsène Wenger      | Arsenal                                           | 22      | 1005 | 569-236-200 | 1862-991 | +871  | 1943 | 1.93 | 56.6% | 165          | 3             |
| Fabio Capello      | AC Milan, AS Roma, Real Madrid                    | 7       | 258  | 127-85-46   | 430-243  | +187  | 466  | 1.81 | 49.2% | 54           | 1             |
| Louis van Gaal     | Ajax, Barcelona, Bayern Munich, Manchester United | 13      | 523  | 330-95-98   | 1139-497 | +642  | 1085 | 2.07 | 63.1% | 70           | 4             |
| Vicente del Bosque | Real Madrid                                       | 7       | 303  | 165-79-59   | 587-353  | +234  | 574  | 1.89 | 54.5% | 45           | 3             |
| Guus Hiddink       | Chelsea, PSV Eindhoven                            | 7       | 333  | 216-61-56   | 703-278  | +425  | 709  | 2.13 | 64.9% | 47           | 1             |

| season | club            | apps | W-D-L    | GF-GA  | GD   | pts | PPG  | league pos | league pts |
| ------ | --------------- | ---- | -------- | ------ | ---- | --- | ---- | ---------- | ---------- |
| 2008   | Barcelona       | 53   | 35-11-7  | 141-49 | +92  | 116 | 2.19 | 1          | 87         |
| 2009   | Barcelona       | 50   | 37-10-3  | 118-34 | +84  | 121 | 2.42 | 1          | 99         |
| 2010   | Barcelona       | 51   | 39-9-3   | 125-30 | +95  | 126 | 2.47 | 1          | 96         |
| 2011   | Barcelona       | 50   | 36-10-4  | 149-39 | +110 | 118 | 2.36 | 2          | 91         |
| 2013   | Bayern Munich   | 46   | 36-5-5   | 118-36 | +82  | 113 | 2.46 | 1          | 90         |
| 2014   | Bayern Munich   | 46   | 33-5-8   | 113-31 | +82  | 104 | 2.26 | 1          | 79         |
| 2015   | Bayern Munich   | 46   | 36-6-4   | 110-28 | +82  | 114 | 2.48 | 1          | 88         |
| 2016   | Manchester City | 48   | 28-12-8  | 104-55 | +49  | 96  | 2.00 | 3          | 78         |
| 2017   | Manchester City | 48   | 38-4-6   | 126-39 | +87  | 118 | 2.46 | 1          | 100        |
| 2018   | Manchester City | 48   | 39-3-6   | 125-35 | +90  | 120 | 2.50 | 1          | 98         |
| 2019   | Manchester City | 47   | 32-5-10  | 123-44 | +79  | 101 | 2.15 | 2          | 81         |
| 2020   | Manchester City | 51   | 38-6-7   | 108-37 | +71  | 120 | 2.35 | 1          | 86         |
| 2021   | Manchester City | 50   | 36-8-6   | 128-42 | +86  | 116 | 2.32 | 1          | 93         |
| 2022   | Manchester City | 51   | 36-10-5  | 126-38 | +88  | 118 | 2.31 | 1          | 89         |
| 2023   | Manchester City | 48   | 36-9-3   | 124-47 | +77  | 117 | 2.44 | 1          | 91         |
| 2024   | Manchester City | 48   | 24-10-14 | 93-64  | +29  | 82  | 1.71 | 3          | 71         |
| 2025   | Manchester City | 48   | 28-10-10 | 93-49  | +44  | 94  | 1.96 | 2          | 78         |
| 2026   | Manchester City | 16   | 10-2-4   | 36-23  | +13  | 32  | 2.00 | 3          | 22         |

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

```text
attributed 4873 matches across 22 spells
Jürgen Klopp (Klopp): 700 matches
Pep Guardiola (Guardiola): 845 matches
Alex Ferguson (Ferguson): 906 matches
Arsène Wenger (Wenger): 1005 matches
Fabio Capello (Capello): 258 matches
Louis van Gaal (van Gaal): 523 matches
Vicente del Bosque (del Bosque): 303 matches
Guus Hiddink (Hiddink): 333 matches
league positions loaded: 17064
Points use 3/1/0 for every recorded match, cups included.
```

| manager            | clubs                                             | seasons | apps | W-D-L       | GF-GA    | GD    | pts  | PPG  | win % | clean sheets | league titles |
| ------------------ | ------------------------------------------------- | ------- | ---- | ----------- | -------- | ----- | ---- | ---- | ----- | ------------ | ------------- |
| Jürgen Klopp       | Borussia Dortmund, Liverpool                      | 16      | 700  | 416-153-131 | 1448-728 | +720  | 1401 | 2.00 | 59.4% | 101          | 3             |
| Pep Guardiola      | Barcelona, Bayern Munich, Manchester City         | 18      | 845  | 597-135-113 | 2060-720 | +1340 | 1926 | 2.28 | 70.7% | 82           | 12            |
| Alex Ferguson      | Manchester United                                 | 20      | 906  | 582-187-137 | 1800-799 | +1001 | 1933 | 2.13 | 64.2% | 126          | 12            |
| Arsène Wenger      | Arsenal                                           | 22      | 1005 | 569-236-200 | 1862-991 | +871  | 1943 | 1.93 | 56.6% | 165          | 3             |
| Fabio Capello      | AC Milan, AS Roma, Real Madrid                    | 7       | 258  | 127-85-46   | 430-243  | +187  | 466  | 1.81 | 49.2% | 54           | 1             |
| Louis van Gaal     | Ajax, Barcelona, Bayern Munich, Manchester United | 13      | 523  | 330-95-98   | 1139-497 | +642  | 1085 | 2.07 | 63.1% | 70           | 4             |
| Vicente del Bosque | Real Madrid                                       | 7       | 303  | 165-79-59   | 587-353  | +234  | 574  | 1.89 | 54.5% | 45           | 3             |
| Guus Hiddink       | Chelsea, PSV Eindhoven                            | 7       | 333  | 216-61-56   | 703-278  | +425  | 709  | 2.13 | 64.9% | 47           | 1             |

| season | club            | apps | W-D-L    | GF-GA  | GD   | pts | PPG  | league pos | league pts |
| ------ | --------------- | ---- | -------- | ------ | ---- | --- | ---- | ---------- | ---------- |
| 2008   | Barcelona       | 53   | 35-11-7  | 141-49 | +92  | 116 | 2.19 | 1          | 87         |
| 2009   | Barcelona       | 50   | 37-10-3  | 118-34 | +84  | 121 | 2.42 | 1          | 99         |
| 2010   | Barcelona       | 51   | 39-9-3   | 125-30 | +95  | 126 | 2.47 | 1          | 96         |
| 2011   | Barcelona       | 50   | 36-10-4  | 149-39 | +110 | 118 | 2.36 | 2          | 91         |
| 2013   | Bayern Munich   | 46   | 36-5-5   | 118-36 | +82  | 113 | 2.46 | 1          | 90         |
| 2014   | Bayern Munich   | 46   | 33-5-8   | 113-31 | +82  | 104 | 2.26 | 1          | 79         |
| 2015   | Bayern Munich   | 46   | 36-6-4   | 110-28 | +82  | 114 | 2.48 | 1          | 88         |
| 2016   | Manchester City | 48   | 28-12-8  | 104-55 | +49  | 96  | 2.00 | 3          | 78         |
| 2017   | Manchester City | 48   | 38-4-6   | 126-39 | +87  | 118 | 2.46 | 1          | 100        |
| 2018   | Manchester City | 48   | 39-3-6   | 125-35 | +90  | 120 | 2.50 | 1          | 98         |
| 2019   | Manchester City | 47   | 32-5-10  | 123-44 | +79  | 101 | 2.15 | 2          | 81         |
| 2020   | Manchester City | 51   | 38-6-7   | 108-37 | +71  | 120 | 2.35 | 1          | 86         |
| 2021   | Manchester City | 50   | 36-8-6   | 128-42 | +86  | 116 | 2.32 | 1          | 93         |
| 2022   | Manchester City | 51   | 36-10-5  | 126-38 | +88  | 118 | 2.31 | 1          | 89         |
| 2023   | Manchester City | 48   | 36-9-3   | 124-47 | +77  | 117 | 2.44 | 1          | 91         |
| 2024   | Manchester City | 48   | 24-10-14 | 93-64  | +29  | 82  | 1.71 | 3          | 71         |
| 2025   | Manchester City | 48   | 28-10-10 | 93-49  | +44  | 94  | 1.96 | 2          | 78         |
| 2026   | Manchester City | 16   | 10-2-4   | 36-23  | +13  | 32  | 2.00 | 3          | 22         |

| club            | first match | last match | apps | W-D-L     | GF-GA    | GD   | pts  | PPG  |
| --------------- | ----------- | ---------- | ---- | --------- | -------- | ---- | ---- | ---- |
| Barcelona       | 2008-08-13  | 2012-05-12 | 204  | 147-40-17 | 533-152  | +381 | 481  | 2.36 |
| Bayern Munich   | 2013-08-09  | 2016-05-14 | 138  | 105-16-17 | 341-95   | +246 | 331  | 2.40 |
| Manchester City | 2016-08-13  | 2026-11-24 | 503  | 345-79-79 | 1186-473 | +713 | 1114 | 2.21 |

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

```text
attributed 4873 matches across 22 spells
Jürgen Klopp (Klopp): 700 matches
Pep Guardiola (Guardiola): 845 matches
Alex Ferguson (Ferguson): 906 matches
Arsène Wenger (Wenger): 1005 matches
Fabio Capello (Capello): 258 matches
Louis van Gaal (van Gaal): 523 matches
Vicente del Bosque (del Bosque): 303 matches
Guus Hiddink (Hiddink): 333 matches
league positions loaded: 17064
Points use 3/1/0 for every recorded match, cups included.
```

| manager            | clubs                                             | seasons | apps | W-D-L       | GF-GA    | GD    | pts  | PPG  | win % | clean sheets | league titles |
| ------------------ | ------------------------------------------------- | ------- | ---- | ----------- | -------- | ----- | ---- | ---- | ----- | ------------ | ------------- |
| Jürgen Klopp       | Borussia Dortmund, Liverpool                      | 16      | 700  | 416-153-131 | 1448-728 | +720  | 1401 | 2.00 | 59.4% | 101          | 3             |
| Pep Guardiola      | Barcelona, Bayern Munich, Manchester City         | 18      | 845  | 597-135-113 | 2060-720 | +1340 | 1926 | 2.28 | 70.7% | 82           | 12            |
| Alex Ferguson      | Manchester United                                 | 20      | 906  | 582-187-137 | 1800-799 | +1001 | 1933 | 2.13 | 64.2% | 126          | 12            |
| Arsène Wenger      | Arsenal                                           | 22      | 1005 | 569-236-200 | 1862-991 | +871  | 1943 | 1.93 | 56.6% | 165          | 3             |
| Fabio Capello      | AC Milan, AS Roma, Real Madrid                    | 7       | 258  | 127-85-46   | 430-243  | +187  | 466  | 1.81 | 49.2% | 54           | 1             |
| Louis van Gaal     | Ajax, Barcelona, Bayern Munich, Manchester United | 13      | 523  | 330-95-98   | 1139-497 | +642  | 1085 | 2.07 | 63.1% | 70           | 4             |
| Vicente del Bosque | Real Madrid                                       | 7       | 303  | 165-79-59   | 587-353  | +234  | 574  | 1.89 | 54.5% | 45           | 3             |
| Guus Hiddink       | Chelsea, PSV Eindhoven                            | 7       | 333  | 216-61-56   | 703-278  | +425  | 709  | 2.13 | 64.9% | 47           | 1             |

| season | club            | apps | W-D-L    | GF-GA  | GD   | pts | PPG  | league pos | league pts |
| ------ | --------------- | ---- | -------- | ------ | ---- | --- | ---- | ---------- | ---------- |
| 2008   | Barcelona       | 53   | 35-11-7  | 141-49 | +92  | 116 | 2.19 | 1          | 87         |
| 2009   | Barcelona       | 50   | 37-10-3  | 118-34 | +84  | 121 | 2.42 | 1          | 99         |
| 2010   | Barcelona       | 51   | 39-9-3   | 125-30 | +95  | 126 | 2.47 | 1          | 96         |
| 2011   | Barcelona       | 50   | 36-10-4  | 149-39 | +110 | 118 | 2.36 | 2          | 91         |
| 2013   | Bayern Munich   | 46   | 36-5-5   | 118-36 | +82  | 113 | 2.46 | 1          | 90         |
| 2014   | Bayern Munich   | 46   | 33-5-8   | 113-31 | +82  | 104 | 2.26 | 1          | 79         |
| 2015   | Bayern Munich   | 46   | 36-6-4   | 110-28 | +82  | 114 | 2.48 | 1          | 88         |
| 2016   | Manchester City | 48   | 28-12-8  | 104-55 | +49  | 96  | 2.00 | 3          | 78         |
| 2017   | Manchester City | 48   | 38-4-6   | 126-39 | +87  | 118 | 2.46 | 1          | 100        |
| 2018   | Manchester City | 48   | 39-3-6   | 125-35 | +90  | 120 | 2.50 | 1          | 98         |
| 2019   | Manchester City | 47   | 32-5-10  | 123-44 | +79  | 101 | 2.15 | 2          | 81         |
| 2020   | Manchester City | 51   | 38-6-7   | 108-37 | +71  | 120 | 2.35 | 1          | 86         |
| 2021   | Manchester City | 50   | 36-8-6   | 128-42 | +86  | 116 | 2.32 | 1          | 93         |
| 2022   | Manchester City | 51   | 36-10-5  | 126-38 | +88  | 118 | 2.31 | 1          | 89         |
| 2023   | Manchester City | 48   | 36-9-3   | 124-47 | +77  | 117 | 2.44 | 1          | 91         |
| 2024   | Manchester City | 48   | 24-10-14 | 93-64  | +29  | 82  | 1.71 | 3          | 71         |
| 2025   | Manchester City | 48   | 28-10-10 | 93-49  | +44  | 94  | 1.96 | 2          | 78         |
| 2026   | Manchester City | 16   | 10-2-4   | 36-23  | +13  | 32  | 2.00 | 3          | 22         |

| club            | first match | last match | apps | W-D-L     | GF-GA    | GD   | pts  | PPG  |
| --------------- | ----------- | ---------- | ---- | --------- | -------- | ---- | ---- | ---- |
| Barcelona       | 2008-08-13  | 2012-05-12 | 204  | 147-40-17 | 533-152  | +381 | 481  | 2.36 |
| Bayern Munich   | 2013-08-09  | 2016-05-14 | 138  | 105-16-17 | 341-95   | +246 | 331  | 2.40 |
| Manchester City | 2016-08-13  | 2026-11-24 | 503  | 345-79-79 | 1186-473 | +713 | 1114 | 2.21 |

| competition            | type               | apps | W-D-L     | GF-GA   | GD   | pts | PPG  |
| ---------------------- | ------------------ | ---- | --------- | ------- | ---- | --- | ---- |
| Champions League       | European club comp | 200  | 123-40-37 | 468-211 | +257 | 409 | 2.04 |
| English Premier League | domestic league    | 391  | 276-59-56 | 926-342 | +584 | 887 | 2.27 |
| German Bundesliga      | domestic league    | 102  | 82-11-9   | 254-58  | +196 | 257 | 2.52 |
| Spanish La Liga        | domestic league    | 152  | 116-25-11 | 412-109 | +303 | 373 | 2.45 |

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

```text
attributed 4873 matches across 22 spells
Jürgen Klopp (Klopp): 700 matches
Pep Guardiola (Guardiola): 845 matches
Alex Ferguson (Ferguson): 906 matches
Arsène Wenger (Wenger): 1005 matches
Fabio Capello (Capello): 258 matches
Louis van Gaal (van Gaal): 523 matches
Vicente del Bosque (del Bosque): 303 matches
Guus Hiddink (Hiddink): 333 matches
league positions loaded: 17064
Points use 3/1/0 for every recorded match, cups included.
()
```

| manager            | clubs                                             | seasons | apps | W-D-L       | GF-GA    | GD    | pts  | PPG  | win % | clean sheets | league titles |
| ------------------ | ------------------------------------------------- | ------- | ---- | ----------- | -------- | ----- | ---- | ---- | ----- | ------------ | ------------- |
| Jürgen Klopp       | Borussia Dortmund, Liverpool                      | 16      | 700  | 416-153-131 | 1448-728 | +720  | 1401 | 2.00 | 59.4% | 101          | 3             |
| Pep Guardiola      | Barcelona, Bayern Munich, Manchester City         | 18      | 845  | 597-135-113 | 2060-720 | +1340 | 1926 | 2.28 | 70.7% | 82           | 12            |
| Alex Ferguson      | Manchester United                                 | 20      | 906  | 582-187-137 | 1800-799 | +1001 | 1933 | 2.13 | 64.2% | 126          | 12            |
| Arsène Wenger      | Arsenal                                           | 22      | 1005 | 569-236-200 | 1862-991 | +871  | 1943 | 1.93 | 56.6% | 165          | 3             |
| Fabio Capello      | AC Milan, AS Roma, Real Madrid                    | 7       | 258  | 127-85-46   | 430-243  | +187  | 466  | 1.81 | 49.2% | 54           | 1             |
| Louis van Gaal     | Ajax, Barcelona, Bayern Munich, Manchester United | 13      | 523  | 330-95-98   | 1139-497 | +642  | 1085 | 2.07 | 63.1% | 70           | 4             |
| Vicente del Bosque | Real Madrid                                       | 7       | 303  | 165-79-59   | 587-353  | +234  | 574  | 1.89 | 54.5% | 45           | 3             |
| Guus Hiddink       | Chelsea, PSV Eindhoven                            | 7       | 333  | 216-61-56   | 703-278  | +425  | 709  | 2.13 | 64.9% | 47           | 1             |

| season | club            | apps | W-D-L    | GF-GA  | GD   | pts | PPG  | league pos | league pts |
| ------ | --------------- | ---- | -------- | ------ | ---- | --- | ---- | ---------- | ---------- |
| 2008   | Barcelona       | 53   | 35-11-7  | 141-49 | +92  | 116 | 2.19 | 1          | 87         |
| 2009   | Barcelona       | 50   | 37-10-3  | 118-34 | +84  | 121 | 2.42 | 1          | 99         |
| 2010   | Barcelona       | 51   | 39-9-3   | 125-30 | +95  | 126 | 2.47 | 1          | 96         |
| 2011   | Barcelona       | 50   | 36-10-4  | 149-39 | +110 | 118 | 2.36 | 2          | 91         |
| 2013   | Bayern Munich   | 46   | 36-5-5   | 118-36 | +82  | 113 | 2.46 | 1          | 90         |
| 2014   | Bayern Munich   | 46   | 33-5-8   | 113-31 | +82  | 104 | 2.26 | 1          | 79         |
| 2015   | Bayern Munich   | 46   | 36-6-4   | 110-28 | +82  | 114 | 2.48 | 1          | 88         |
| 2016   | Manchester City | 48   | 28-12-8  | 104-55 | +49  | 96  | 2.00 | 3          | 78         |
| 2017   | Manchester City | 48   | 38-4-6   | 126-39 | +87  | 118 | 2.46 | 1          | 100        |
| 2018   | Manchester City | 48   | 39-3-6   | 125-35 | +90  | 120 | 2.50 | 1          | 98         |
| 2019   | Manchester City | 47   | 32-5-10  | 123-44 | +79  | 101 | 2.15 | 2          | 81         |
| 2020   | Manchester City | 51   | 38-6-7   | 108-37 | +71  | 120 | 2.35 | 1          | 86         |
| 2021   | Manchester City | 50   | 36-8-6   | 128-42 | +86  | 116 | 2.32 | 1          | 93         |
| 2022   | Manchester City | 51   | 36-10-5  | 126-38 | +88  | 118 | 2.31 | 1          | 89         |
| 2023   | Manchester City | 48   | 36-9-3   | 124-47 | +77  | 117 | 2.44 | 1          | 91         |
| 2024   | Manchester City | 48   | 24-10-14 | 93-64  | +29  | 82  | 1.71 | 3          | 71         |
| 2025   | Manchester City | 48   | 28-10-10 | 93-49  | +44  | 94  | 1.96 | 2          | 78         |
| 2026   | Manchester City | 16   | 10-2-4   | 36-23  | +13  | 32  | 2.00 | 3          | 22         |

| club            | first match | last match | apps | W-D-L     | GF-GA    | GD   | pts  | PPG  |
| --------------- | ----------- | ---------- | ---- | --------- | -------- | ---- | ---- | ---- |
| Barcelona       | 2008-08-13  | 2012-05-12 | 204  | 147-40-17 | 533-152  | +381 | 481  | 2.36 |
| Bayern Munich   | 2013-08-09  | 2016-05-14 | 138  | 105-16-17 | 341-95   | +246 | 331  | 2.40 |
| Manchester City | 2016-08-13  | 2026-11-24 | 503  | 345-79-79 | 1186-473 | +713 | 1114 | 2.21 |

| competition            | type               | apps | W-D-L     | GF-GA   | GD   | pts | PPG  |
| ---------------------- | ------------------ | ---- | --------- | ------- | ---- | --- | ---- |
| Champions League       | European club comp | 200  | 123-40-37 | 468-211 | +257 | 409 | 2.04 |
| English Premier League | domestic league    | 391  | 276-59-56 | 926-342 | +584 | 887 | 2.27 |
| German Bundesliga      | domestic league    | 102  | 82-11-9   | 254-58  | +196 | 257 | 2.52 |
| Spanish La Liga        | domestic league    | 152  | 116-25-11 | 412-109 | +303 | 373 | 2.45 |

| season | competition      | apps | W-D-L  | GF-GA | GD  |
| ------ | ---------------- | ---- | ------ | ----- | --- |
| 2008   | Champions League | 15   | 8-5-2  | 36-14 | +22 |
| 2009   | Champions League | 12   | 6-4-2  | 20-10 | +10 |
| 2010   | Champions League | 13   | 9-3-1  | 30-9  | +21 |
| 2011   | Champions League | 12   | 8-3-1  | 35-10 | +25 |
| 2013   | Champions League | 12   | 7-2-3  | 24-13 | +11 |
| 2014   | Champions League | 12   | 8-1-3  | 33-13 | +20 |
| 2015   | Champions League | 12   | 8-2-2  | 30-11 | +19 |
| 2016   | Champions League | 10   | 5-3-2  | 24-16 | +8  |
| 2017   | Champions League | 10   | 6-0-4  | 20-12 | +8  |
| 2018   | Champions League | 10   | 7-1-2  | 30-12 | +18 |
| 2019   | Champions League | 9    | 6-2-1  | 21-9  | +12 |
| 2020   | Champions League | 13   | 11-1-1 | 25-5  | +20 |
| 2021   | Champions League | 12   | 7-2-3  | 29-16 | +13 |
| 2022   | Champions League | 13   | 8-5-0  | 32-5  | +27 |
| 2023   | Champions League | 10   | 8-2-0  | 28-13 | +15 |
| 2024   | Champions League | 10   | 3-2-5  | 21-20 | +1  |
| 2025   | Champions League | 10   | 5-1-4  | 16-14 | +2  |
| 2026   | Champions League | 5    | 3-1-1  | 14-9  | +5  |

### Head-to-head: the eight managers

```rust

// ---- head-to-head: the eight managers ----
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

```text
attributed 4873 matches across 22 spells
Jürgen Klopp (Klopp): 700 matches
Pep Guardiola (Guardiola): 845 matches
Alex Ferguson (Ferguson): 906 matches
Arsène Wenger (Wenger): 1005 matches
Fabio Capello (Capello): 258 matches
Louis van Gaal (van Gaal): 523 matches
Vicente del Bosque (del Bosque): 303 matches
Guus Hiddink (Hiddink): 333 matches
league positions loaded: 17064
Points use 3/1/0 for every recorded match, cups included.
```

| manager            | clubs                                             | seasons | apps | W-D-L       | GF-GA    | GD    | pts  | PPG  | win % | clean sheets | league titles |
| ------------------ | ------------------------------------------------- | ------- | ---- | ----------- | -------- | ----- | ---- | ---- | ----- | ------------ | ------------- |
| Jürgen Klopp       | Borussia Dortmund, Liverpool                      | 16      | 700  | 416-153-131 | 1448-728 | +720  | 1401 | 2.00 | 59.4% | 101          | 3             |
| Pep Guardiola      | Barcelona, Bayern Munich, Manchester City         | 18      | 845  | 597-135-113 | 2060-720 | +1340 | 1926 | 2.28 | 70.7% | 82           | 12            |
| Alex Ferguson      | Manchester United                                 | 20      | 906  | 582-187-137 | 1800-799 | +1001 | 1933 | 2.13 | 64.2% | 126          | 12            |
| Arsène Wenger      | Arsenal                                           | 22      | 1005 | 569-236-200 | 1862-991 | +871  | 1943 | 1.93 | 56.6% | 165          | 3             |
| Fabio Capello      | AC Milan, AS Roma, Real Madrid                    | 7       | 258  | 127-85-46   | 430-243  | +187  | 466  | 1.81 | 49.2% | 54           | 1             |
| Louis van Gaal     | Ajax, Barcelona, Bayern Munich, Manchester United | 13      | 523  | 330-95-98   | 1139-497 | +642  | 1085 | 2.07 | 63.1% | 70           | 4             |
| Vicente del Bosque | Real Madrid                                       | 7       | 303  | 165-79-59   | 587-353  | +234  | 574  | 1.89 | 54.5% | 45           | 3             |
| Guus Hiddink       | Chelsea, PSV Eindhoven                            | 7       | 333  | 216-61-56   | 703-278  | +425  | 709  | 2.13 | 64.9% | 47           | 1             |

| season | club            | apps | W-D-L    | GF-GA  | GD   | pts | PPG  | league pos | league pts |
| ------ | --------------- | ---- | -------- | ------ | ---- | --- | ---- | ---------- | ---------- |
| 2008   | Barcelona       | 53   | 35-11-7  | 141-49 | +92  | 116 | 2.19 | 1          | 87         |
| 2009   | Barcelona       | 50   | 37-10-3  | 118-34 | +84  | 121 | 2.42 | 1          | 99         |
| 2010   | Barcelona       | 51   | 39-9-3   | 125-30 | +95  | 126 | 2.47 | 1          | 96         |
| 2011   | Barcelona       | 50   | 36-10-4  | 149-39 | +110 | 118 | 2.36 | 2          | 91         |
| 2013   | Bayern Munich   | 46   | 36-5-5   | 118-36 | +82  | 113 | 2.46 | 1          | 90         |
| 2014   | Bayern Munich   | 46   | 33-5-8   | 113-31 | +82  | 104 | 2.26 | 1          | 79         |
| 2015   | Bayern Munich   | 46   | 36-6-4   | 110-28 | +82  | 114 | 2.48 | 1          | 88         |
| 2016   | Manchester City | 48   | 28-12-8  | 104-55 | +49  | 96  | 2.00 | 3          | 78         |
| 2017   | Manchester City | 48   | 38-4-6   | 126-39 | +87  | 118 | 2.46 | 1          | 100        |
| 2018   | Manchester City | 48   | 39-3-6   | 125-35 | +90  | 120 | 2.50 | 1          | 98         |
| 2019   | Manchester City | 47   | 32-5-10  | 123-44 | +79  | 101 | 2.15 | 2          | 81         |
| 2020   | Manchester City | 51   | 38-6-7   | 108-37 | +71  | 120 | 2.35 | 1          | 86         |
| 2021   | Manchester City | 50   | 36-8-6   | 128-42 | +86  | 116 | 2.32 | 1          | 93         |
| 2022   | Manchester City | 51   | 36-10-5  | 126-38 | +88  | 118 | 2.31 | 1          | 89         |
| 2023   | Manchester City | 48   | 36-9-3   | 124-47 | +77  | 117 | 2.44 | 1          | 91         |
| 2024   | Manchester City | 48   | 24-10-14 | 93-64  | +29  | 82  | 1.71 | 3          | 71         |
| 2025   | Manchester City | 48   | 28-10-10 | 93-49  | +44  | 94  | 1.96 | 2          | 78         |
| 2026   | Manchester City | 16   | 10-2-4   | 36-23  | +13  | 32  | 2.00 | 3          | 22         |

| club            | first match | last match | apps | W-D-L     | GF-GA    | GD   | pts  | PPG  |
| --------------- | ----------- | ---------- | ---- | --------- | -------- | ---- | ---- | ---- |
| Barcelona       | 2008-08-13  | 2012-05-12 | 204  | 147-40-17 | 533-152  | +381 | 481  | 2.36 |
| Bayern Munich   | 2013-08-09  | 2016-05-14 | 138  | 105-16-17 | 341-95   | +246 | 331  | 2.40 |
| Manchester City | 2016-08-13  | 2026-11-24 | 503  | 345-79-79 | 1186-473 | +713 | 1114 | 2.21 |

| competition            | type               | apps | W-D-L     | GF-GA   | GD   | pts | PPG  |
| ---------------------- | ------------------ | ---- | --------- | ------- | ---- | --- | ---- |
| Champions League       | European club comp | 200  | 123-40-37 | 468-211 | +257 | 409 | 2.04 |
| English Premier League | domestic league    | 391  | 276-59-56 | 926-342 | +584 | 887 | 2.27 |
| German Bundesliga      | domestic league    | 102  | 82-11-9   | 254-58  | +196 | 257 | 2.52 |
| Spanish La Liga        | domestic league    | 152  | 116-25-11 | 412-109 | +303 | 373 | 2.45 |

| season | competition      | apps | W-D-L  | GF-GA | GD  |
| ------ | ---------------- | ---- | ------ | ----- | --- |
| 2008   | Champions League | 15   | 8-5-2  | 36-14 | +22 |
| 2009   | Champions League | 12   | 6-4-2  | 20-10 | +10 |
| 2010   | Champions League | 13   | 9-3-1  | 30-9  | +21 |
| 2011   | Champions League | 12   | 8-3-1  | 35-10 | +25 |
| 2013   | Champions League | 12   | 7-2-3  | 24-13 | +11 |
| 2014   | Champions League | 12   | 8-1-3  | 33-13 | +20 |
| 2015   | Champions League | 12   | 8-2-2  | 30-11 | +19 |
| 2016   | Champions League | 10   | 5-3-2  | 24-16 | +8  |
| 2017   | Champions League | 10   | 6-0-4  | 20-12 | +8  |
| 2018   | Champions League | 10   | 7-1-2  | 30-12 | +18 |
| 2019   | Champions League | 9    | 6-2-1  | 21-9  | +12 |
| 2020   | Champions League | 13   | 11-1-1 | 25-5  | +20 |
| 2021   | Champions League | 12   | 7-2-3  | 29-16 | +13 |
| 2022   | Champions League | 13   | 8-5-0  | 32-5  | +27 |
| 2023   | Champions League | 10   | 8-2-0  | 28-13 | +15 |
| 2024   | Champions League | 10   | 3-2-5  | 21-20 | +1  |
| 2025   | Champions League | 10   | 5-1-4  | 16-14 | +2  |
| 2026   | Champions League | 5    | 3-1-1  | 14-9  | +5  |

| manager            | apps | seasons | clubs | win % | draw % | loss % | PPG  | GF/game | GA/game | GD/game | league titles |
| ------------------ | ---- | ------- | ----- | ----- | ------ | ------ | ---- | ------- | ------- | ------- | ------------- |
| Jürgen Klopp       | 700  | 16      | 2     | 59.4% | 21.9%  | 18.7%  | 2.00 | 2.07    | 1.04    | +1.03   | 3             |
| Pep Guardiola      | 845  | 18      | 3     | 70.7% | 16.0%  | 13.4%  | 2.28 | 2.44    | 0.85    | +1.59   | 12            |
| Alex Ferguson      | 906  | 20      | 1     | 64.2% | 20.6%  | 15.1%  | 2.13 | 1.99    | 0.88    | +1.10   | 12            |
| Arsène Wenger      | 1005 | 22      | 1     | 56.6% | 23.5%  | 19.9%  | 1.93 | 1.85    | 0.99    | +0.87   | 3             |
| Fabio Capello      | 258  | 7       | 3     | 49.2% | 32.9%  | 17.8%  | 1.81 | 1.67    | 0.94    | +0.72   | 1             |
| Louis van Gaal     | 523  | 13      | 4     | 63.1% | 18.2%  | 18.7%  | 2.07 | 2.18    | 0.95    | +1.23   | 4             |
| Vicente del Bosque | 303  | 7       | 1     | 54.5% | 26.1%  | 19.5%  | 1.89 | 1.94    | 1.17    | +0.77   | 3             |
| Guus Hiddink       | 333  | 7       | 2     | 64.9% | 18.3%  | 16.8%  | 2.13 | 2.11    | 0.83    | +1.28   | 1             |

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

let colors = [RED, BLUE, GREEN, YELLOW, MAGENTA, CYAN, BLACK, RGBColor(255, 165, 0)];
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

```text
attributed 4873 matches across 22 spells
Jürgen Klopp (Klopp): 700 matches
Pep Guardiola (Guardiola): 845 matches
Alex Ferguson (Ferguson): 906 matches
Arsène Wenger (Wenger): 1005 matches
Fabio Capello (Capello): 258 matches
Louis van Gaal (van Gaal): 523 matches
Vicente del Bosque (del Bosque): 303 matches
Guus Hiddink (Hiddink): 333 matches
league positions loaded: 17064
Points use 3/1/0 for every recorded match, cups included.
```

| manager            | clubs                                             | seasons | apps | W-D-L       | GF-GA    | GD    | pts  | PPG  | win % | clean sheets | league titles |
| ------------------ | ------------------------------------------------- | ------- | ---- | ----------- | -------- | ----- | ---- | ---- | ----- | ------------ | ------------- |
| Jürgen Klopp       | Borussia Dortmund, Liverpool                      | 16      | 700  | 416-153-131 | 1448-728 | +720  | 1401 | 2.00 | 59.4% | 101          | 3             |
| Pep Guardiola      | Barcelona, Bayern Munich, Manchester City         | 18      | 845  | 597-135-113 | 2060-720 | +1340 | 1926 | 2.28 | 70.7% | 82           | 12            |
| Alex Ferguson      | Manchester United                                 | 20      | 906  | 582-187-137 | 1800-799 | +1001 | 1933 | 2.13 | 64.2% | 126          | 12            |
| Arsène Wenger      | Arsenal                                           | 22      | 1005 | 569-236-200 | 1862-991 | +871  | 1943 | 1.93 | 56.6% | 165          | 3             |
| Fabio Capello      | AC Milan, AS Roma, Real Madrid                    | 7       | 258  | 127-85-46   | 430-243  | +187  | 466  | 1.81 | 49.2% | 54           | 1             |
| Louis van Gaal     | Ajax, Barcelona, Bayern Munich, Manchester United | 13      | 523  | 330-95-98   | 1139-497 | +642  | 1085 | 2.07 | 63.1% | 70           | 4             |
| Vicente del Bosque | Real Madrid                                       | 7       | 303  | 165-79-59   | 587-353  | +234  | 574  | 1.89 | 54.5% | 45           | 3             |
| Guus Hiddink       | Chelsea, PSV Eindhoven                            | 7       | 333  | 216-61-56   | 703-278  | +425  | 709  | 2.13 | 64.9% | 47           | 1             |

| season | club            | apps | W-D-L    | GF-GA  | GD   | pts | PPG  | league pos | league pts |
| ------ | --------------- | ---- | -------- | ------ | ---- | --- | ---- | ---------- | ---------- |
| 2008   | Barcelona       | 53   | 35-11-7  | 141-49 | +92  | 116 | 2.19 | 1          | 87         |
| 2009   | Barcelona       | 50   | 37-10-3  | 118-34 | +84  | 121 | 2.42 | 1          | 99         |
| 2010   | Barcelona       | 51   | 39-9-3   | 125-30 | +95  | 126 | 2.47 | 1          | 96         |
| 2011   | Barcelona       | 50   | 36-10-4  | 149-39 | +110 | 118 | 2.36 | 2          | 91         |
| 2013   | Bayern Munich   | 46   | 36-5-5   | 118-36 | +82  | 113 | 2.46 | 1          | 90         |
| 2014   | Bayern Munich   | 46   | 33-5-8   | 113-31 | +82  | 104 | 2.26 | 1          | 79         |
| 2015   | Bayern Munich   | 46   | 36-6-4   | 110-28 | +82  | 114 | 2.48 | 1          | 88         |
| 2016   | Manchester City | 48   | 28-12-8  | 104-55 | +49  | 96  | 2.00 | 3          | 78         |
| 2017   | Manchester City | 48   | 38-4-6   | 126-39 | +87  | 118 | 2.46 | 1          | 100        |
| 2018   | Manchester City | 48   | 39-3-6   | 125-35 | +90  | 120 | 2.50 | 1          | 98         |
| 2019   | Manchester City | 47   | 32-5-10  | 123-44 | +79  | 101 | 2.15 | 2          | 81         |
| 2020   | Manchester City | 51   | 38-6-7   | 108-37 | +71  | 120 | 2.35 | 1          | 86         |
| 2021   | Manchester City | 50   | 36-8-6   | 128-42 | +86  | 116 | 2.32 | 1          | 93         |
| 2022   | Manchester City | 51   | 36-10-5  | 126-38 | +88  | 118 | 2.31 | 1          | 89         |
| 2023   | Manchester City | 48   | 36-9-3   | 124-47 | +77  | 117 | 2.44 | 1          | 91         |
| 2024   | Manchester City | 48   | 24-10-14 | 93-64  | +29  | 82  | 1.71 | 3          | 71         |
| 2025   | Manchester City | 48   | 28-10-10 | 93-49  | +44  | 94  | 1.96 | 2          | 78         |
| 2026   | Manchester City | 16   | 10-2-4   | 36-23  | +13  | 32  | 2.00 | 3          | 22         |

| club            | first match | last match | apps | W-D-L     | GF-GA    | GD   | pts  | PPG  |
| --------------- | ----------- | ---------- | ---- | --------- | -------- | ---- | ---- | ---- |
| Barcelona       | 2008-08-13  | 2012-05-12 | 204  | 147-40-17 | 533-152  | +381 | 481  | 2.36 |
| Bayern Munich   | 2013-08-09  | 2016-05-14 | 138  | 105-16-17 | 341-95   | +246 | 331  | 2.40 |
| Manchester City | 2016-08-13  | 2026-11-24 | 503  | 345-79-79 | 1186-473 | +713 | 1114 | 2.21 |

| competition            | type               | apps | W-D-L     | GF-GA   | GD   | pts | PPG  |
| ---------------------- | ------------------ | ---- | --------- | ------- | ---- | --- | ---- |
| Champions League       | European club comp | 200  | 123-40-37 | 468-211 | +257 | 409 | 2.04 |
| English Premier League | domestic league    | 391  | 276-59-56 | 926-342 | +584 | 887 | 2.27 |
| German Bundesliga      | domestic league    | 102  | 82-11-9   | 254-58  | +196 | 257 | 2.52 |
| Spanish La Liga        | domestic league    | 152  | 116-25-11 | 412-109 | +303 | 373 | 2.45 |

| season | competition      | apps | W-D-L  | GF-GA | GD  |
| ------ | ---------------- | ---- | ------ | ----- | --- |
| 2008   | Champions League | 15   | 8-5-2  | 36-14 | +22 |
| 2009   | Champions League | 12   | 6-4-2  | 20-10 | +10 |
| 2010   | Champions League | 13   | 9-3-1  | 30-9  | +21 |
| 2011   | Champions League | 12   | 8-3-1  | 35-10 | +25 |
| 2013   | Champions League | 12   | 7-2-3  | 24-13 | +11 |
| 2014   | Champions League | 12   | 8-1-3  | 33-13 | +20 |
| 2015   | Champions League | 12   | 8-2-2  | 30-11 | +19 |
| 2016   | Champions League | 10   | 5-3-2  | 24-16 | +8  |
| 2017   | Champions League | 10   | 6-0-4  | 20-12 | +8  |
| 2018   | Champions League | 10   | 7-1-2  | 30-12 | +18 |
| 2019   | Champions League | 9    | 6-2-1  | 21-9  | +12 |
| 2020   | Champions League | 13   | 11-1-1 | 25-5  | +20 |
| 2021   | Champions League | 12   | 7-2-3  | 29-16 | +13 |
| 2022   | Champions League | 13   | 8-5-0  | 32-5  | +27 |
| 2023   | Champions League | 10   | 8-2-0  | 28-13 | +15 |
| 2024   | Champions League | 10   | 3-2-5  | 21-20 | +1  |
| 2025   | Champions League | 10   | 5-1-4  | 16-14 | +2  |
| 2026   | Champions League | 5    | 3-1-1  | 14-9  | +5  |

| manager            | apps | seasons | clubs | win % | draw % | loss % | PPG  | GF/game | GA/game | GD/game | league titles |
| ------------------ | ---- | ------- | ----- | ----- | ------ | ------ | ---- | ------- | ------- | ------- | ------------- |
| Jürgen Klopp       | 700  | 16      | 2     | 59.4% | 21.9%  | 18.7%  | 2.00 | 2.07    | 1.04    | +1.03   | 3             |
| Pep Guardiola      | 845  | 18      | 3     | 70.7% | 16.0%  | 13.4%  | 2.28 | 2.44    | 0.85    | +1.59   | 12            |
| Alex Ferguson      | 906  | 20      | 1     | 64.2% | 20.6%  | 15.1%  | 2.13 | 1.99    | 0.88    | +1.10   | 12            |
| Arsène Wenger      | 1005 | 22      | 1     | 56.6% | 23.5%  | 19.9%  | 1.93 | 1.85    | 0.99    | +0.87   | 3             |
| Fabio Capello      | 258  | 7       | 3     | 49.2% | 32.9%  | 17.8%  | 1.81 | 1.67    | 0.94    | +0.72   | 1             |
| Louis van Gaal     | 523  | 13      | 4     | 63.1% | 18.2%  | 18.7%  | 2.07 | 2.18    | 0.95    | +1.23   | 4             |
| Vicente del Bosque | 303  | 7       | 1     | 54.5% | 26.1%  | 19.5%  | 1.89 | 1.94    | 1.17    | +0.77   | 3             |
| Guus Hiddink       | 333  | 7       | 2     | 64.9% | 18.3%  | 16.8%  | 2.13 | 2.11    | 0.83    | +1.28   | 1             |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzYwIiBoZWlnaHQ9IjQyMCIgdmlld0JveD0iMCAwIDc2MCA0MjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3NjAiIGhlaWdodD0iNDIwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzgwIiB5PSIzNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KRG9tZXN0aWMgbGVhZ3VlIHBvaW50cyBwZXIgZ2FtZSBieSBzZWFzb24KPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzYiIHkxPSIzNDkiIHgyPSI3NiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI4MCIgeTE9IjM0OSIgeDI9IjgwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijg0IiB5MT0iMzQ5IiB4Mj0iODQiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iODgiIHkxPSIzNDkiIHgyPSI4OCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI5MiIgeTE9IjM0OSIgeDI9IjkyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijk2IiB5MT0iMzQ5IiB4Mj0iOTYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTAwIiB5MT0iMzQ5IiB4Mj0iMTAwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEwMyIgeTE9IjM0OSIgeDI9IjEwMyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMDciIHkxPSIzNDkiIHgyPSIxMDciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTExIiB5MT0iMzQ5IiB4Mj0iMTExIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjExNSIgeTE9IjM0OSIgeDI9IjExNSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMTkiIHkxPSIzNDkiIHgyPSIxMTkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTIzIiB5MT0iMzQ5IiB4Mj0iMTIzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEyNiIgeTE9IjM0OSIgeDI9IjEyNiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMzAiIHkxPSIzNDkiIHgyPSIxMzAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTM0IiB5MT0iMzQ5IiB4Mj0iMTM0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEzOCIgeTE9IjM0OSIgeDI9IjEzOCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNDIiIHkxPSIzNDkiIHgyPSIxNDIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTQ2IiB5MT0iMzQ5IiB4Mj0iMTQ2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE1MCIgeTE9IjM0OSIgeDI9IjE1MCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNTMiIHkxPSIzNDkiIHgyPSIxNTMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTU3IiB5MT0iMzQ5IiB4Mj0iMTU3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE2MSIgeTE9IjM0OSIgeDI9IjE2MSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNjUiIHkxPSIzNDkiIHgyPSIxNjUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTY5IiB5MT0iMzQ5IiB4Mj0iMTY5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE3MyIgeTE9IjM0OSIgeDI9IjE3MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNzYiIHkxPSIzNDkiIHgyPSIxNzYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTgwIiB5MT0iMzQ5IiB4Mj0iMTgwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE4NCIgeTE9IjM0OSIgeDI9IjE4NCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxODgiIHkxPSIzNDkiIHgyPSIxODgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTkyIiB5MT0iMzQ5IiB4Mj0iMTkyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE5NiIgeTE9IjM0OSIgeDI9IjE5NiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMDAiIHkxPSIzNDkiIHgyPSIyMDAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjAzIiB5MT0iMzQ5IiB4Mj0iMjAzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIwNyIgeTE9IjM0OSIgeDI9IjIwNyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMTEiIHkxPSIzNDkiIHgyPSIyMTEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjE1IiB5MT0iMzQ5IiB4Mj0iMjE1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIxOSIgeTE9IjM0OSIgeDI9IjIxOSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMjMiIHkxPSIzNDkiIHgyPSIyMjMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjI2IiB5MT0iMzQ5IiB4Mj0iMjI2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIzMCIgeTE9IjM0OSIgeDI9IjIzMCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMzQiIHkxPSIzNDkiIHgyPSIyMzQiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjM4IiB5MT0iMzQ5IiB4Mj0iMjM4IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI0MiIgeTE9IjM0OSIgeDI9IjI0MiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNDYiIHkxPSIzNDkiIHgyPSIyNDYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjUwIiB5MT0iMzQ5IiB4Mj0iMjUwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI1MyIgeTE9IjM0OSIgeDI9IjI1MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNTciIHkxPSIzNDkiIHgyPSIyNTciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjYxIiB5MT0iMzQ5IiB4Mj0iMjYxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI2NSIgeTE9IjM0OSIgeDI9IjI2NSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNjkiIHkxPSIzNDkiIHgyPSIyNjkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjczIiB5MT0iMzQ5IiB4Mj0iMjczIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI3NiIgeTE9IjM0OSIgeDI9IjI3NiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyODAiIHkxPSIzNDkiIHgyPSIyODAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjg0IiB5MT0iMzQ5IiB4Mj0iMjg0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI4OCIgeTE9IjM0OSIgeDI9IjI4OCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyOTIiIHkxPSIzNDkiIHgyPSIyOTIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjk2IiB5MT0iMzQ5IiB4Mj0iMjk2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMwMCIgeTE9IjM0OSIgeDI9IjMwMCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMDMiIHkxPSIzNDkiIHgyPSIzMDMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzA3IiB5MT0iMzQ5IiB4Mj0iMzA3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMxMSIgeTE9IjM0OSIgeDI9IjMxMSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMTUiIHkxPSIzNDkiIHgyPSIzMTUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzE5IiB5MT0iMzQ5IiB4Mj0iMzE5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMyMyIgeTE9IjM0OSIgeDI9IjMyMyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMjYiIHkxPSIzNDkiIHgyPSIzMjYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzMwIiB5MT0iMzQ5IiB4Mj0iMzMwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMzNCIgeTE9IjM0OSIgeDI9IjMzNCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMzgiIHkxPSIzNDkiIHgyPSIzMzgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzQyIiB5MT0iMzQ5IiB4Mj0iMzQyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM0NiIgeTE9IjM0OSIgeDI9IjM0NiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNTAiIHkxPSIzNDkiIHgyPSIzNTAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzUzIiB5MT0iMzQ5IiB4Mj0iMzUzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM1NyIgeTE9IjM0OSIgeDI9IjM1NyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNjEiIHkxPSIzNDkiIHgyPSIzNjEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzY1IiB5MT0iMzQ5IiB4Mj0iMzY1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM2OSIgeTE9IjM0OSIgeDI9IjM2OSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNzMiIHkxPSIzNDkiIHgyPSIzNzMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzc2IiB5MT0iMzQ5IiB4Mj0iMzc2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM4MCIgeTE9IjM0OSIgeDI9IjM4MCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzODQiIHkxPSIzNDkiIHgyPSIzODQiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzg4IiB5MT0iMzQ5IiB4Mj0iMzg4IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM5MiIgeTE9IjM0OSIgeDI9IjM5MiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzOTYiIHkxPSIzNDkiIHgyPSIzOTYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDAwIiB5MT0iMzQ5IiB4Mj0iNDAwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQwMyIgeTE9IjM0OSIgeDI9IjQwMyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MDciIHkxPSIzNDkiIHgyPSI0MDciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDExIiB5MT0iMzQ5IiB4Mj0iNDExIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQxNSIgeTE9IjM0OSIgeDI9IjQxNSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MTkiIHkxPSIzNDkiIHgyPSI0MTkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDIzIiB5MT0iMzQ5IiB4Mj0iNDIzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQyNyIgeTE9IjM0OSIgeDI9IjQyNyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MzAiIHkxPSIzNDkiIHgyPSI0MzAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDM0IiB5MT0iMzQ5IiB4Mj0iNDM0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQzOCIgeTE9IjM0OSIgeDI9IjQzOCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NDIiIHkxPSIzNDkiIHgyPSI0NDIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDQ2IiB5MT0iMzQ5IiB4Mj0iNDQ2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ1MCIgeTE9IjM0OSIgeDI9IjQ1MCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NTMiIHkxPSIzNDkiIHgyPSI0NTMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDU3IiB5MT0iMzQ5IiB4Mj0iNDU3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ2MSIgeTE9IjM0OSIgeDI9IjQ2MSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NjUiIHkxPSIzNDkiIHgyPSI0NjUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDY5IiB5MT0iMzQ5IiB4Mj0iNDY5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ3MyIgeTE9IjM0OSIgeDI9IjQ3MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NzciIHkxPSIzNDkiIHgyPSI0NzciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDgwIiB5MT0iMzQ5IiB4Mj0iNDgwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ4NCIgeTE9IjM0OSIgeDI9IjQ4NCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0ODgiIHkxPSIzNDkiIHgyPSI0ODgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDkyIiB5MT0iMzQ5IiB4Mj0iNDkyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ5NiIgeTE9IjM0OSIgeDI9IjQ5NiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MDAiIHkxPSIzNDkiIHgyPSI1MDAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTAzIiB5MT0iMzQ5IiB4Mj0iNTAzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwNyIgeTE9IjM0OSIgeDI9IjUwNyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MTEiIHkxPSIzNDkiIHgyPSI1MTEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTE1IiB5MT0iMzQ5IiB4Mj0iNTE1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUxOSIgeTE9IjM0OSIgeDI9IjUxOSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MjMiIHkxPSIzNDkiIHgyPSI1MjMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTI3IiB5MT0iMzQ5IiB4Mj0iNTI3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUzMCIgeTE9IjM0OSIgeDI9IjUzMCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MzQiIHkxPSIzNDkiIHgyPSI1MzQiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTM4IiB5MT0iMzQ5IiB4Mj0iNTM4IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU0MiIgeTE9IjM0OSIgeDI9IjU0MiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NDYiIHkxPSIzNDkiIHgyPSI1NDYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUwIiB5MT0iMzQ5IiB4Mj0iNTUwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1MyIgeTE9IjM0OSIgeDI9IjU1MyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NTciIHkxPSIzNDkiIHgyPSI1NTciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTYxIiB5MT0iMzQ5IiB4Mj0iNTYxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU2NSIgeTE9IjM0OSIgeDI9IjU2NSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NjkiIHkxPSIzNDkiIHgyPSI1NjkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTczIiB5MT0iMzQ5IiB4Mj0iNTczIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU3NyIgeTE9IjM0OSIgeDI9IjU3NyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1ODAiIHkxPSIzNDkiIHgyPSI1ODAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTg0IiB5MT0iMzQ5IiB4Mj0iNTg0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU4OCIgeTE9IjM0OSIgeDI9IjU4OCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1OTIiIHkxPSIzNDkiIHgyPSI1OTIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTk2IiB5MT0iMzQ5IiB4Mj0iNTk2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYwMCIgeTE9IjM0OSIgeDI9IjYwMCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MDMiIHkxPSIzNDkiIHgyPSI2MDMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjA3IiB5MT0iMzQ5IiB4Mj0iNjA3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYxMSIgeTE9IjM0OSIgeDI9IjYxMSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MTUiIHkxPSIzNDkiIHgyPSI2MTUiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjE5IiB5MT0iMzQ5IiB4Mj0iNjE5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYyMyIgeTE9IjM0OSIgeDI9IjYyMyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MjciIHkxPSIzNDkiIHgyPSI2MjciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjMwIiB5MT0iMzQ5IiB4Mj0iNjMwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYzNCIgeTE9IjM0OSIgeDI9IjYzNCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MzgiIHkxPSIzNDkiIHgyPSI2MzgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjQyIiB5MT0iMzQ5IiB4Mj0iNjQyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY0NiIgeTE9IjM0OSIgeDI9IjY0NiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NTAiIHkxPSIzNDkiIHgyPSI2NTAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUzIiB5MT0iMzQ5IiB4Mj0iNjUzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1NyIgeTE9IjM0OSIgeDI9IjY1NyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NjEiIHkxPSIzNDkiIHgyPSI2NjEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjY1IiB5MT0iMzQ5IiB4Mj0iNjY1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY2OSIgeTE9IjM0OSIgeDI9IjY2OSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NzMiIHkxPSIzNDkiIHgyPSI2NzMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjc3IiB5MT0iMzQ5IiB4Mj0iNjc3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY4MCIgeTE9IjM0OSIgeDI9IjY4MCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2ODQiIHkxPSIzNDkiIHgyPSI2ODQiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjg4IiB5MT0iMzQ5IiB4Mj0iNjg4IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY5MiIgeTE9IjM0OSIgeDI9IjY5MiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2OTYiIHkxPSIzNDkiIHgyPSI2OTYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAwIiB5MT0iMzQ5IiB4Mj0iNzAwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcwMyIgeTE9IjM0OSIgeDI9IjcwMyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MDciIHkxPSIzNDkiIHgyPSI3MDciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzExIiB5MT0iMzQ5IiB4Mj0iNzExIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcxNSIgeTE9IjM0OSIgeDI9IjcxNSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MTkiIHkxPSIzNDkiIHgyPSI3MTkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzIzIiB5MT0iMzQ5IiB4Mj0iNzIzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcyNyIgeTE9IjM0OSIgeDI9IjcyNyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3NSIgeTE9IjM0OSIgeDI9IjcyOSIgeTI9IjM0OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzUiIHkxPSIzNDUiIHgyPSI3MjkiIHkyPSIzNDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijc1IiB5MT0iMzQwIiB4Mj0iNzI5IiB5Mj0iMzQwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3NSIgeTE9IjMzNSIgeDI9IjcyOSIgeTI9IjMzNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzUiIHkxPSIzMzAiIHgyPSI3MjkiIHkyPSIzMzAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijc1IiB5MT0iMzI2IiB4Mj0iNzI5IiB5Mj0iMzI2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3NSIgeTE9IjMyMSIgeDI9IjcyOSIgeTI9IjMyMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzUiIHkxPSIzMTYiIHgyPSI3MjkiIHkyPSIzMTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijc1IiB5MT0iMzExIiB4Mj0iNzI5IiB5Mj0iMzExIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3NSIgeTE9IjMwNiIgeDI9IjcyOSIgeTI9IjMwNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzUiIHkxPSIzMDIiIHgyPSI3MjkiIHkyPSIzMDIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijc1IiB5MT0iMjk3IiB4Mj0iNzI5IiB5Mj0iMjk3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3NSIgeTE9IjI5MiIgeDI9IjcyOSIgeTI9IjI5MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzUiIHkxPSIyODciIHgyPSI3MjkiIHkyPSIyODciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijc1IiB5MT0iMjgyIiB4Mj0iNzI5IiB5Mj0iMjgyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3NSIgeTE9IjI3OCIgeDI9IjcyOSIgeTI9IjI3OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzUiIHkxPSIyNzMiIHgyPSI3MjkiIHkyPSIyNzMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijc1IiB5MT0iMjY4IiB4Mj0iNzI5IiB5Mj0iMjY4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3NSIgeTE9IjI2MyIgeDI9IjcyOSIgeTI9IjI2MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzUiIHkxPSIyNTgiIHgyPSI3MjkiIHkyPSIyNTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijc1IiB5MT0iMjU0IiB4Mj0iNzI5IiB5Mj0iMjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3NSIgeTE9IjI0OSIgeDI9IjcyOSIgeTI9IjI0OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzUiIHkxPSIyNDQiIHgyPSI3MjkiIHkyPSIyNDQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijc1IiB5MT0iMjM5IiB4Mj0iNzI5IiB5Mj0iMjM5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3NSIgeTE9IjIzNCIgeDI9IjcyOSIgeTI9IjIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzUiIHkxPSIyMzAiIHgyPSI3MjkiIHkyPSIyMzAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijc1IiB5MT0iMjI1IiB4Mj0iNzI5IiB5Mj0iMjI1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3NSIgeTE9IjIyMCIgeDI9IjcyOSIgeTI9IjIyMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzUiIHkxPSIyMTUiIHgyPSI3MjkiIHkyPSIyMTUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijc1IiB5MT0iMjExIiB4Mj0iNzI5IiB5Mj0iMjExIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3NSIgeTE9IjIwNiIgeDI9IjcyOSIgeTI9IjIwNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzUiIHkxPSIyMDEiIHgyPSI3MjkiIHkyPSIyMDEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijc1IiB5MT0iMTk2IiB4Mj0iNzI5IiB5Mj0iMTk2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3NSIgeTE9IjE5MSIgeDI9IjcyOSIgeTI9IjE5MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzUiIHkxPSIxODciIHgyPSI3MjkiIHkyPSIxODciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijc1IiB5MT0iMTgyIiB4Mj0iNzI5IiB5Mj0iMTgyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3NSIgeTE9IjE3NyIgeDI9IjcyOSIgeTI9IjE3NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzUiIHkxPSIxNzIiIHgyPSI3MjkiIHkyPSIxNzIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijc1IiB5MT0iMTY3IiB4Mj0iNzI5IiB5Mj0iMTY3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3NSIgeTE9IjE2MyIgeDI9IjcyOSIgeTI9IjE2MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzUiIHkxPSIxNTgiIHgyPSI3MjkiIHkyPSIxNTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijc1IiB5MT0iMTUzIiB4Mj0iNzI5IiB5Mj0iMTUzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3NSIgeTE9IjE0OCIgeDI9IjcyOSIgeTI9IjE0OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzUiIHkxPSIxNDMiIHgyPSI3MjkiIHkyPSIxNDMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijc1IiB5MT0iMTM5IiB4Mj0iNzI5IiB5Mj0iMTM5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3NSIgeTE9IjEzNCIgeDI9IjcyOSIgeTI9IjEzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzUiIHkxPSIxMjkiIHgyPSI3MjkiIHkyPSIxMjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijc1IiB5MT0iMTI0IiB4Mj0iNzI5IiB5Mj0iMTI0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3NSIgeTE9IjExOSIgeDI9IjcyOSIgeTI9IjExOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzUiIHkxPSIxMTUiIHgyPSI3MjkiIHkyPSIxMTUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijc1IiB5MT0iMTEwIiB4Mj0iNzI5IiB5Mj0iMTEwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3NSIgeTE9IjEwNSIgeDI9IjcyOSIgeTI9IjEwNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzUiIHkxPSIxMDAiIHgyPSI3MjkiIHkyPSIxMDAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijc1IiB5MT0iOTYiIHgyPSI3MjkiIHkyPSI5NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzUiIHkxPSI5MSIgeDI9IjcyOSIgeTI9IjkxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3NSIgeTE9Ijg2IiB4Mj0iNzI5IiB5Mj0iODYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijc1IiB5MT0iODEiIHgyPSI3MjkiIHkyPSI4MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzUiIHkxPSI3NiIgeDI9IjcyOSIgeTI9Ijc2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3NSIgeTE9IjcyIiB4Mj0iNzI5IiB5Mj0iNzIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijc1IiB5MT0iNjciIHgyPSI3MjkiIHkyPSI2NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzUiIHkxPSI2MiIgeDI9IjcyOSIgeTI9IjYyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3NSIgeTE9IjU3IiB4Mj0iNzI5IiB5Mj0iNTciLz4KPHRleHQgeD0iMzAiIHk9IjIwMiIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgdHJhbnNmb3JtPSJyb3RhdGUoMjcwLCAzMCwgMjAyKSI+CnBvaW50cyBwZXIgZ2FtZQo8L3RleHQ+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI4NCIgeTE9IjM0OSIgeDI9Ijg0IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEwMyIgeTE9IjM0OSIgeDI9IjEwMyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMjMiIHkxPSIzNDkiIHgyPSIxMjMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTQyIiB5MT0iMzQ5IiB4Mj0iMTQyIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE2MSIgeTE9IjM0OSIgeDI9IjE2MSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxODAiIHkxPSIzNDkiIHgyPSIxODAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjAwIiB5MT0iMzQ5IiB4Mj0iMjAwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIxOSIgeTE9IjM0OSIgeDI9IjIxOSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMzgiIHkxPSIzNDkiIHgyPSIyMzgiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjU3IiB5MT0iMzQ5IiB4Mj0iMjU3IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI3NiIgeTE9IjM0OSIgeDI9IjI3NiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyOTYiIHkxPSIzNDkiIHgyPSIyOTYiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzE1IiB5MT0iMzQ5IiB4Mj0iMzE1IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMzNCIgeTE9IjM0OSIgeDI9IjMzNCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNTMiIHkxPSIzNDkiIHgyPSIzNTMiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzczIiB5MT0iMzQ5IiB4Mj0iMzczIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM5MiIgeTE9IjM0OSIgeDI9IjM5MiIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MTEiIHkxPSIzNDkiIHgyPSI0MTEiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDMwIiB5MT0iMzQ5IiB4Mj0iNDMwIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ1MCIgeTE9IjM0OSIgeDI9IjQ1MCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NjkiIHkxPSIzNDkiIHgyPSI0NjkiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDg4IiB5MT0iMzQ5IiB4Mj0iNDg4IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwNyIgeTE9IjM0OSIgeDI9IjUwNyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MjciIHkxPSIzNDkiIHgyPSI1MjciIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTQ2IiB5MT0iMzQ5IiB4Mj0iNTQ2IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU2NSIgeTE9IjM0OSIgeDI9IjU2NSIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1ODQiIHkxPSIzNDkiIHgyPSI1ODQiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjAzIiB5MT0iMzQ5IiB4Mj0iNjAzIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYyMyIgeTE9IjM0OSIgeDI9IjYyMyIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NDIiIHkxPSIzNDkiIHgyPSI2NDIiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjYxIiB5MT0iMzQ5IiB4Mj0iNjYxIiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY4MCIgeTE9IjM0OSIgeDI9IjY4MCIgeTI9IjU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MDAiIHkxPSIzNDkiIHgyPSI3MDAiIHkyPSI1NCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzE5IiB5MT0iMzQ5IiB4Mj0iNzE5IiB5Mj0iNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijc1IiB5MT0iMzQ5IiB4Mj0iNzI5IiB5Mj0iMzQ5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3NSIgeTE9IjMwMiIgeDI9IjcyOSIgeTI9IjMwMiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzUiIHkxPSIyNTQiIHgyPSI3MjkiIHkyPSIyNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijc1IiB5MT0iMjA2IiB4Mj0iNzI5IiB5Mj0iMjA2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3NSIgeTE9IjE1OCIgeDI9IjcyOSIgeTI9IjE1OCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzUiIHkxPSIxMTAiIHgyPSI3MjkiIHkyPSIxMTAiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijc1IiB5MT0iNjIiIHgyPSI3MjkiIHkyPSI2MiIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNzQsNTQgNzQsMzQ5ICIvPgo8dGV4dCB4PSI2NSIgeT0iMzQ5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjksMzQ5IDc0LDM0OSAiLz4KPHRleHQgeD0iNjUiIHk9IjMwMiIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC41CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY5LDMwMiA3NCwzMDIgIi8+Cjx0ZXh0IHg9IjY1IiB5PSIyNTQiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2OSwyNTQgNzQsMjU0ICIvPgo8dGV4dCB4PSI2NSIgeT0iMjA2IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoxLjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjksMjA2IDc0LDIwNiAiLz4KPHRleHQgeD0iNjUiIHk9IjE1OCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMi4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY5LDE1OCA3NCwxNTggIi8+Cjx0ZXh0IHg9IjY1IiB5PSIxMTAiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2OSwxMTAgNzQsMTEwICIvPgo8dGV4dCB4PSI2NSIgeT0iNjIiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjMuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2OSw2MiA3NCw2MiAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9Ijc1LDM1MCA3MjksMzUwICIvPgo8dGV4dCB4PSI4NCIgeT0iMzYwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KOTMKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iODQsMzUwIDg0LDM1NSAiLz4KPHRleHQgeD0iMTAzIiB5PSIzNjAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTAzLDM1MCAxMDMsMzU1ICIvPgo8dGV4dCB4PSIxMjMiIHk9IjM2MCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+Cjk1CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjEyMywzNTAgMTIzLDM1NSAiLz4KPHRleHQgeD0iMTQyIiB5PSIzNjAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTQyLDM1MCAxNDIsMzU1ICIvPgo8dGV4dCB4PSIxNjEiIHk9IjM2MCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+Cjk3CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjE2MSwzNTAgMTYxLDM1NSAiLz4KPHRleHQgeD0iMTgwIiB5PSIzNjAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTgwLDM1MCAxODAsMzU1ICIvPgo8dGV4dCB4PSIyMDAiIHk9IjM2MCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+Cjk5CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjIwMCwzNTAgMjAwLDM1NSAiLz4KPHRleHQgeD0iMjE5IiB5PSIzNjAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMjE5LDM1MCAyMTksMzU1ICIvPgo8dGV4dCB4PSIyMzgiIHk9IjM2MCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAxCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjIzOCwzNTAgMjM4LDM1NSAiLz4KPHRleHQgeD0iMjU3IiB5PSIzNjAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMjU3LDM1MCAyNTcsMzU1ICIvPgo8dGV4dCB4PSIyNzYiIHk9IjM2MCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAzCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjI3NiwzNTAgMjc2LDM1NSAiLz4KPHRleHQgeD0iMjk2IiB5PSIzNjAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMjk2LDM1MCAyOTYsMzU1ICIvPgo8dGV4dCB4PSIzMTUiIHk9IjM2MCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjA1CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjMxNSwzNTAgMzE1LDM1NSAiLz4KPHRleHQgeD0iMzM0IiB5PSIzNjAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMzM0LDM1MCAzMzQsMzU1ICIvPgo8dGV4dCB4PSIzNTMiIHk9IjM2MCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjA3CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM1MywzNTAgMzUzLDM1NSAiLz4KPHRleHQgeD0iMzczIiB5PSIzNjAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMzczLDM1MCAzNzMsMzU1ICIvPgo8dGV4dCB4PSIzOTIiIHk9IjM2MCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjA5CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjM5MiwzNTAgMzkyLDM1NSAiLz4KPHRleHQgeD0iNDExIiB5PSIzNjAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDExLDM1MCA0MTEsMzU1ICIvPgo8dGV4dCB4PSI0MzAiIHk9IjM2MCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjExCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjQzMCwzNTAgNDMwLDM1NSAiLz4KPHRleHQgeD0iNDUwIiB5PSIzNjAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDUwLDM1MCA0NTAsMzU1ICIvPgo8dGV4dCB4PSI0NjkiIHk9IjM2MCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEzCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjQ2OSwzNTAgNDY5LDM1NSAiLz4KPHRleHQgeD0iNDg4IiB5PSIzNjAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDg4LDM1MCA0ODgsMzU1ICIvPgo8dGV4dCB4PSI1MDciIHk9IjM2MCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjE1CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjUwNywzNTAgNTA3LDM1NSAiLz4KPHRleHQgeD0iNTI3IiB5PSIzNjAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTI3LDM1MCA1MjcsMzU1ICIvPgo8dGV4dCB4PSI1NDYiIHk9IjM2MCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjE3CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU0NiwzNTAgNTQ2LDM1NSAiLz4KPHRleHQgeD0iNTY1IiB5PSIzNjAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTY1LDM1MCA1NjUsMzU1ICIvPgo8dGV4dCB4PSI1ODQiIHk9IjM2MCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjE5CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU4NCwzNTAgNTg0LDM1NSAiLz4KPHRleHQgeD0iNjAzIiB5PSIzNjAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjAzLDM1MCA2MDMsMzU1ICIvPgo8dGV4dCB4PSI2MjMiIHk9IjM2MCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIxCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjYyMywzNTAgNjIzLDM1NSAiLz4KPHRleHQgeD0iNjQyIiB5PSIzNjAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjQyLDM1MCA2NDIsMzU1ICIvPgo8dGV4dCB4PSI2NjEiIHk9IjM2MCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIzCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY2MSwzNTAgNjYxLDM1NSAiLz4KPHRleHQgeD0iNjgwIiB5PSIzNjAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNjgwLDM1MCA2ODAsMzU1ICIvPgo8dGV4dCB4PSI3MDAiIHk9IjM2MCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjI1CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjcwMCwzNTAgNzAwLDM1NSAiLz4KPHRleHQgeD0iNzE5IiB5PSIzNjAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyNgo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI3MTksMzUwIDcxOSwzNTUgIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiNGRjAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIzNzMsMTgzIDM5MiwxODkgNDExLDEzOCA0MzAsMTIxIDQ1MCwxNjMgNDY5LDE0OSA0ODgsMjIwIDUwNywxOTYgNTI3LDE1OCA1NDYsMTYwIDU2NSwxMDUgNTg0LDEwMCA2MDMsMTc1IDYyMywxMTcgNjQyLDE4MSA2NjEsMTQzICIvPgo8Y2lyY2xlIGN4PSIzNzMiIGN5PSIxODMiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjM5MiIgY3k9IjE4OSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDExIiBjeT0iMTM4IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI0MzAiIGN5PSIxMjEiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjQ1MCIgY3k9IjE2MyIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDY5IiBjeT0iMTQ5IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI0ODgiIGN5PSIyMjAiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjUwNyIgY3k9IjE5NiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNTI3IiBjeT0iMTU4IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI1NDYiIGN5PSIxNjAiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjU2NSIgY3k9IjEwNSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNTg0IiBjeT0iMTAwIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI2MDMiIGN5PSIxNzUiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjYyMyIgY3k9IjExNyIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNjQyIiBjeT0iMTgxIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkYwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI2NjEiIGN5PSIxNDMiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwRkYiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIzNzMsMTMwIDM5MiwxMDAgNDExLDEwNyA0MzAsMTIwIDQ2OSw5NiA0ODgsMTI3IDUwNywxMDEgNTI3LDE1MyA1NDYsOTcgNTY1LDEwMiA1ODQsMTQ1IDYwMywxMzMgNjIzLDExNSA2NDIsMTI1IDY2MSwxMjAgNjgwLDE3MCA3MDAsMTUzIDcxOSwxNTggIi8+CjxjaXJjbGUgY3g9IjM3MyIgY3k9IjEzMCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMzkyIiBjeT0iMTAwIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI0MTEiIGN5PSIxMDciIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjQzMCIgY3k9IjEyMCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDY5IiBjeT0iOTYiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjQ4OCIgY3k9IjEyNyIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNTA3IiBjeT0iMTAxIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI1MjciIGN5PSIxNTMiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjU0NiIgY3k9Ijk3IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI1NjUiIGN5PSIxMDIiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjU4NCIgY3k9IjE0NSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNjAzIiBjeT0iMTMzIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI2MjMiIGN5PSIxMTUiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjY0MiIgY3k9IjEyNSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNjYxIiBjeT0iMTIwIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI2ODAiIGN5PSIxNzAiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjcwMCIgY3k9IjE1MyIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNzE5IiBjeT0iMTU4IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDBGRjAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iODQsMTQwIDEwMywxNDkgMTIzLDE0MyAxNDIsMTYwIDE2MSwxNTUgMTgwLDE1MCAyMDAsMTIwIDIxOSwxNDggMjM4LDE1NSAyNTcsMTQwIDI3NiwxNjAgMjk2LDE1NSAzMTUsMTQwIDMzNCwxMjUgMzUzLDEzMCAzNzMsMTIzIDM5MiwxMzUgNDExLDE0OCA0MzAsMTI1IDQ1MCwxMjUgIi8+CjxjaXJjbGUgY3g9Ijg0IiBjeT0iMTQwIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIxMDMiIGN5PSIxNDkiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjEyMyIgY3k9IjE0MyIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTQyIiBjeT0iMTYwIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIxNjEiIGN5PSIxNTUiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjE4MCIgY3k9IjE1MCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMjAwIiBjeT0iMTIwIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyMTkiIGN5PSIxNDgiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjIzOCIgY3k9IjE1NSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMjU3IiBjeT0iMTQwIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyNzYiIGN5PSIxNjAiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjI5NiIgY3k9IjE1NSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMzE1IiBjeT0iMTQwIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIzMzQiIGN5PSIxMjUiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjM1MyIgY3k9IjEzMCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMzczIiBjeT0iMTIzIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIzOTIiIGN5PSIxMzUiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjQxMSIgY3k9IjE0OCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDMwIiBjeT0iMTI1IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI0NTAiIGN5PSIxMjUiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiNGRkZGMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIxNDIsMTgzIDE2MSwxNTMgMTgwLDE1MyAyMDAsMTY1IDIxOSwxNzMgMjM4LDEzMCAyNTcsMTUzIDI3NiwxMjMgMjk2LDE0MCAzMTUsMTgxIDMzNCwxNzggMzUzLDE0MCAzNzMsMTY4IDM5MiwxNjAgNDExLDE3OCA0MzAsMTczIDQ1MCwxNjUgNDY5LDE1MCA0ODgsMTYwIDUwNywxNzAgNTI3LDE2MCA1NDYsMTkxICIvPgo8Y2lyY2xlIGN4PSIxNDIiIGN5PSIxODMiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRkZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjE2MSIgY3k9IjE1MyIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTgwIiBjeT0iMTUzIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyMDAiIGN5PSIxNjUiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRkZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjIxOSIgY3k9IjE3MyIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMjM4IiBjeT0iMTMwIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyNTciIGN5PSIxNTMiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRkZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjI3NiIgY3k9IjEyMyIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMjk2IiBjeT0iMTQwIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIzMTUiIGN5PSIxODEiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRkZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjMzNCIgY3k9IjE3OCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMzUzIiBjeT0iMTQwIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIzNzMiIGN5PSIxNjgiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRkZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjM5MiIgY3k9IjE2MCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDExIiBjeT0iMTc4IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI0MzAiIGN5PSIxNzMiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRkZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjQ1MCIgY3k9IjE2NSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDY5IiBjeT0iMTUwIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI0ODgiIGN5PSIxNjAiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRkZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjUwNyIgY3k9IjE3MCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGRkYwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNTI3IiBjeT0iMTYwIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRjAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI1NDYiIGN5PSIxOTEiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRkZGMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiNGRjAwRkYiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIxNDIsMTMzICIvPgo8Y2lyY2xlIGN4PSIxNDIiIGN5PSIxMzMiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRjAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMEZGRkYiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIxNjEsMTYzIDE4MCwxNTAgMjAwLDE4OCAzOTIsMTUyIDQxMSwxNjYgNDMwLDE0NCA0NTAsOTMgNDg4LDE3MyA1MDcsMTgzICIvPgo8Y2lyY2xlIGN4PSIxNjEiIGN5PSIxNjMiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjE4MCIgY3k9IjE1MCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkZGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMjAwIiBjeT0iMTg4IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRkZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIzOTIiIGN5PSIxNTIiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjQxMSIgY3k9IjE2NiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkZGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDMwIiBjeT0iMTQ0IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRkZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI0NTAiIGN5PSI5MyIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwRkZGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDg4IiBjeT0iMTczIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDBGRkZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI1MDciIGN5PSIxODMiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMEZGRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIxNDIsMTQwIDE2MSwxOTEgMTgwLDE3OCAyMDAsMTkzIDIxOSwxNDggMjM4LDE4MyAyNTcsMTUzICIvPgo8Y2lyY2xlIGN4PSIxNDIiIGN5PSIxNDAiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjE2MSIgY3k9IjE5MSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTgwIiBjeT0iMTc4IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyMDAiIGN5PSIxOTMiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjIxOSIgY3k9IjE0OCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMjM4IiBjeT0iMTgzIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyNTciIGN5PSIxNTMiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiNGRkE1MDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIzOTIsMTMzIDQxMSwxNzAgNTA3LDI0OCAiLz4KPGNpcmNsZSBjeD0iMzkyIiBjeT0iMTMzIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZBNTAwIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI0MTEiIGN5PSIxNzAiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiNGRkE1MDAiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjUwNyIgY3k9IjI0OCIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iI0ZGQTUwMCIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPC9zdmc+)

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
