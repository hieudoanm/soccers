---
title: 'Best of the UEFA Europa League: a record book'
description: |
  'Sevilla's five titles, Atlético's perfect 2012 run, and the competition where outsiders actually lift trophies.'
author: 'hieudoan'
date: '2026-11-26T00:30'
order: 32
tags: ['football', 'analysis', 'records', 'mars', 'sqlite']
---

# Best of the UEFA Europa League: a record book

## Abstract

This study examines the UEFA Europa League record book using the full match
archive drawn from the Soccers football database. Four of the eight closest
finals went to penalties. All computation runs in Rust inside a `.mars` notebook
(polars + plotters — charts as inline SVG), and every table and figure is
generated from the extracted CSVs.

## Keywords

**Keywords:** football, analysis, records, mars, sqlite

## Table of contents

- [Abstract](#abstract)
- [Keywords](#keywords)
- [Introduction](#introduction)
- [Methods](#methods)
- [Results](#results)
  - [Tournament editions](#tournament-editions)
  - [Every edition — champion, final score, champion's tournament record](#every-edition--champion-final-score-champions-tournament-record)
  - [Records across all editions](#records-across-all-editions)
  - [Champion records: most goals for, fewest against, best GD, most wins](#champion-records-most-goals-for-fewest-against-best-gd-most-wins)
  - [Unbeaten champions](#unbeaten-champions)
  - [Closest finals (smallest margin or draw)](#closest-finals-smallest-margin-or-draw)
  - [Top scorers (latest edition with player data — SCORERS picks best-covered year)](#top-scorers-latest-edition-with-player-data--scorers-picks-best-covered-year)
- [Discussion](#discussion)
- [Conclusion](#conclusion)

## Introduction

A record book of the **UEFA Europa League** — continental club competition
champions, finals and records computed from `data/matches_full.csv`.

Club competition coverage from 2009/10 onward (ESPN import) — the in-progress
2026/27 season is excluded.

**Records covered:** most titles, every edition's champion and final score, the
champion's full tournament record, biggest wins, highest-scoring matches,
champion records (most goals, fewest conceded, best goal difference, most wins,
fewest losses), unbeaten champions, the closest finals, and top scorers where
player-level data exists.

## Methods

Data were extracted from the Soccers football database (`packages/data`) as CSV
snapshots: `matches_full`, `player_goals`.

The analysis runs entirely in Rust inside the notebook: **polars** handles table
scans, joins and aggregations; **plotters** renders figures as inline SVG;
`mars_table` renders result tables.

Each code cell is kept to a single output so results can be read top to bottom.

## Results

All figures and tables below are computed directly from the extracted data. Each
code cell produces one output — a table, a chart, or a short text summary.

```rust

use polars::prelude::*;
use std::collections::BTreeMap;

let df = LazyCsvReader::new("data/matches_full.csv")
    .finish()
    .expect("failed to open data/matches_full.csv — run from the notebook directory")
    .collect()
    .expect("failed to collect CSV into DataFrame");

let df = df
    .lazy()
    .filter(col("league").eq(lit("UEFA Europa League")))
    .collect()
    .expect("filter failed");

// seasons excluded as mislabeled data (e.g. another league's fixtures)
let drop_seasons: &[&str] = &["2026/2027"];

println!("UEFA Europa League matches: {}", df.height());

let s = |name: &str| df.column(name).unwrap_or_else(|_| panic!("missing {name}")).clone();
let col_str = |name: &str| -> Vec<String> {
    s(name).str().unwrap().iter().map(|o| o.unwrap_or("").to_string()).collect()
};
let col_i64 = |name: &str| -> Vec<i64> {
    let c = s(name);
    let c = if c.dtype() == &DataType::Null { c.cast(&DataType::Int64).unwrap() } else { c };
    c.i64().unwrap().iter().map(|o| o.unwrap_or(-1)).collect()
};

let season_v = col_str("season");
let date_v = col_str("date");
let home_v = col_str("home");
let away_v = col_str("away");
let hg_v = col_i64("hg");
let ag_v = col_i64("ag");

fn canon(name: &str) -> &str {
    match name {
        // England
        "Manchester United" | "Man Utd" => "Man United",
        "Manchester City" => "Man City",
        "Newcastle United" => "Newcastle",
        "Tottenham Hotspur" => "Tottenham",
        "West Ham United" => "West Ham",
        "Leicester City" => "Leicester",
        "Norwich City" => "Norwich",
        "Stoke City" => "Stoke",
        "West Bromwich Albion" => "West Brom",
        "Swansea City" => "Swansea",
        "Leeds United" => "Leeds",
        "Wolverhampton Wanderers" => "Wolves",
        "Nott'm Forest" => "Nottingham Forest",
        "Birmingham City" => "Birmingham",
        "Blackburn Rovers" => "Blackburn",
        "Bolton Wanderers" => "Bolton",
        "Charlton Athletic" => "Charlton",
        // Spain
        "Athletic Club" => "Ath Bilbao",
        "Atl\u{e9}tico Madrid" => "Ath Madrid",
        "Real Betis" => "Betis",
        "Celta Vigo" => "Celta",
        "Real Sociedad" => "Sociedad",
        "Real Valladolid" => "Valladolid",
        "Real Zaragoza" => "Zaragoza",
        "Rayo Vallecano" => "Vallecano",
        "CD Numancia de Soria" => "Numancia",
        "Real Murcia CF" => "Murcia",
        "Recreativo Huelva" => "Recreativo",
        "Sporting Gij\u{f3}n" => "Sp Gijon",
        "Espanol" => "Espanyol",
        "Gimn\u{e0}stic Tarragona" => "Gimnastic",
        "Villarreal" | "Villareel" => "Villarreal",
        "Santander" => "Racing Santander",
        // Italy
        "Inter Milan" => "Inter",
        "Verona" => "Hellas Verona",
        // Germany
        "Bayer Leverkusen" => "Leverkusen",
        "Borussia Dortmund" => "Dortmund",
        "Eintracht Frankfurt" => "Ein Frankfurt",
        "FSV Mainz 05" => "Mainz",
        "Hamburger SV" => "Hamburg",
        "Hertha Berlin" => "Hertha",
        "Leipzig" => "RB Leipzig",
        "Borussia M\u{f6}nchengladbach" | "M'gladbach" => "M'Gladbach",
        "Darmstadt 98" => "Darmstadt",
        "Fortuna Dusseldorf" => "Dusseldorf",
        "Hannover 96" => "Hannover",
        // France
        "Olympique de Marseille" => "Marseille",
        "AS Monaco" => "Monaco",
        "OGC Nice" => "Nice",
        "Stade de Reims" => "Reims",
        "Paris Saint-Germain" => "Paris SG",
        "Stade Brestois" => "Brest",
        "Stade Malherbe Caen" => "Caen",
        "Clermont Foot" => "Clermont",
        "CA Bastia" => "Bastia",
        "Saint-\u{c9}tienne" => "St Etienne",
        // Netherlands
        "Roda JC" => "Roda",
        "Sparta Rotterdam" => "Sparta",
        // Portugal
        "Desp. Chaves" => "Chaves",
        "Campomaior" => "Campomaiorense",
        "Madeira" => "Uniao Madeira",
        "AVS" => "Academico Viseu",
        // Belgium
        "Lommel SK" => "Lommel",
        "RWD Molenbeek" => "Molenbeek",
        "Mouscron" | "Mouscron-Peruwelz" => "RAAL La Louviere",
        // Turkiye
        "Antalya" => "Antalyaspor",
        "Gaziantep" => "Gaziantepspor",
        "Kayseri" => "Kayserispor",
        "Malatyaspor" => "Yeni Malatyaspor",

        "AC Milan" => "Milan",
        "Internazionale" => "Inter",
        "FC Inter" => "Inter",
        "Ajax Amsterdam" => "Ajax",
        "FC Porto" => "Porto",
        "Feyenoord Rotterdam" => "Feyenoord",
        "PSV Eindhoven" => "PSV",
        "AS Roma" => "Roma",
        "Olympique Marseille" => "Marseille",
        "LOSC Lille" => "Lille",
        other => other,
    }
}

#[derive(Clone)]
struct Game {
    date: String,
    gf: i64,
    ga: i64,
    home: bool,
}

let mut team_games: BTreeMap<(String, String), Vec<Game>> = BTreeMap::new();
let mut all_matches: Vec<(String, String, String, String, i64, i64)> = Vec::new();
let mut seen: std::collections::HashSet<(String, String, String, String, i64, i64)> = std::collections::HashSet::new();
let mut n_finished = 0usize;
let mut n_dupes = 0usize;
for i in 0..df.height() {
    if hg_v[i] < 0 || ag_v[i] < 0 || drop_seasons.contains(&season_v[i].as_str()) {
        continue;
    }
    let date = date_v[i][..10].to_string();
    let hg = hg_v[i];
    let ag = ag_v[i];
    let h = canon(&home_v[i]).to_string();
    let a = canon(&away_v[i]).to_string();
    let s = season_v[i].clone();
    // the CSV merges two data sources; the same fixture can appear twice
    // under different team-name spellings — keep only the first copy
    if !seen.insert((s.clone(), h.clone(), a.clone(), date.clone(), hg, ag)) {
        n_dupes += 1;
        continue;
    }
    n_finished += 1;
    all_matches.push((s.clone(), h.clone(), a.clone(), date.clone(), hg, ag));
    team_games
        .entry((s.clone(), h.clone()))
        .or_default()
        .push(Game { date: date.clone(), gf: hg, ga: ag, home: true });
    team_games
        .entry((s, a))
        .or_default()
        .push(Game { date, gf: ag, ga: hg, home: false });
}
for games in team_games.values_mut() {
    games.sort_by(|x, y| x.date.cmp(&y.date));
}
println!("finished matches: {} ({} duplicate fixtures dropped) | team-season entries: {}", n_finished, n_dupes, team_games.len());

fn pts(g: &Game) -> i64 {
    if g.gf > g.ga { 3 } else if g.gf == g.ga { 1 } else { 0 }
}

// per team-season record
#[derive(Clone)]
struct Rec {
    season: String,
    team: String,
    played: usize,
    w: i64,
    d: i64,
    l: i64,
    pts: i64,
    gf: i64,
    ga: i64,
    gd: i64,
}

let rec_of = |season: &str, team: &str| -> Option<Rec> {
    let games = team_games.get(&(season.to_string(), team.to_string()))?;
    let mut r = Rec {
        season: season.to_string(),
        team: team.to_string(),
        played: games.len(),
        w: 0, d: 0, l: 0, pts: 0, gf: 0, ga: 0, gd: 0,
    };
    for g in games {
        r.gf += g.gf;
        r.ga += g.ga;
        if g.gf > g.ga { r.w += 1; r.pts += 3; }
        else if g.gf == g.ga { r.d += 1; r.pts += 1; }
        else { r.l += 1; }
    }
    r.gd = r.gf - r.ga;
    Some(r)
};

// season -> sorted standings (rank order)
let standings = |season: &str| -> Vec<Rec> {
    let prefix = season.to_string();
    let mut teams: Vec<String> = Vec::new();
    for ((s, t), _) in &team_games {
        if *s == prefix && !teams.contains(t) {
            teams.push(t.clone());
        }
    }
    let mut recs: Vec<Rec> = teams.iter().filter_map(|t| rec_of(season, t)).collect();
    recs.sort_by(|a, b| b.pts.cmp(&a.pts).then(b.gd.cmp(&a.gd)).then(b.gf.cmp(&a.gf)).then(a.team.cmp(&b.team)));
    recs
};

// complete seasons only: >= 150 total matches (drops the in-progress season)
let mut season_match_count: BTreeMap<String, usize> = BTreeMap::new();
for (s, _, _, _, _, _) in &all_matches {
    *season_match_count.entry(s.clone()).or_insert(0) += 1;
}
let mut complete_seasons: Vec<String> = season_match_count
    .iter()
    .filter(|(_, c)| **c >= 150)
    .map(|(s, _)| s.clone())
    .collect();
complete_seasons.sort();
println!("complete seasons: {} ({} -> {})", complete_seasons.len(), complete_seasons.first().map(|s| s.as_str()).unwrap_or(""), complete_seasons.last().map(|s| s.as_str()).unwrap_or(""));
```

```text
UEFA Europa League matches: 5646
finished matches: 5572 (2 duplicate fixtures dropped) | team-season entries: 2407
complete seasons: 14 (2009/2010 -> 2025/2026)
```

```rust

// top scorers from StatsBomb player_match_stat coverage (recent seasons only)
let sdf = LazyCsvReader::new("data/player_goals.csv")
    .finish()
    .expect("failed to open data/player_goals.csv")
    .collect()
    .expect("collect failed");
let sl = sdf
    .lazy()
    .filter(col("league").eq(lit("UEFA Europa League")))
    .collect()
    .expect("scorer filter failed");
let sc = |name: &str| sl.column(name).unwrap().clone();
let pnames: Vec<String> = sc("player").str().unwrap().iter().map(|o| o.unwrap_or("").to_string()).collect();
let syrs: Vec<i64> = {
    let c = sc("year");
    let c = if c.dtype() == &DataType::Null { c.cast(&DataType::Int64).unwrap() } else { c };
    c.i64().unwrap().iter().map(|o| o.unwrap_or(0)).collect()
};
let sgoals: Vec<i64> = {
    let c = sc("goals");
    let c = if c.dtype() == &DataType::Null { c.cast(&DataType::Int64).unwrap() } else { c };
    c.i64().unwrap().iter().map(|o| o.unwrap_or(0)).collect()
};
// group goals by (player, year)
let mut by_py: BTreeMap<(String, i64), i64> = BTreeMap::new();
for i in 0..sl.height() {
    *by_py.entry((pnames[i].clone(), syrs[i])).or_insert(0) += sgoals[i];
}
// pick the year with the most total goals scored (best coverage)
let mut year_totals: BTreeMap<i64, i64> = BTreeMap::new();
for ((_, y), g) in &by_py {
    *year_totals.entry(*y).or_insert(0) += g;
}
let best_year = year_totals.iter().max_by_key(|(_, t)| *t).map(|(y, _)| *y);
let mut scorer_rows: Vec<(String, i64)> = match best_year {
    Some(y) => by_py
        .iter()
        .filter(|((_, yy), _)| *yy == y)
        .map(|((p, _), g)| (p.clone(), *g))
        .collect(),
    None => Vec::new(),
};
scorer_rows.sort_by(|a, b| b.1.cmp(&a.1));
let scorer_table: Vec<Vec<String>> = scorer_rows
    .iter()
    .take(5)
    .map(|(p, g)| vec![p.clone(), g.to_string()])
    .collect();
match best_year {
    Some(y) => println!("top scorers available for season year {} (StatsBomb coverage)", y),
    None => println!("no player-level scorer data for this competition"),
}
```

```text
UEFA Europa League matches: 5646
finished matches: 5572 (2 duplicate fixtures dropped) | team-season entries: 2407
complete seasons: 14 (2009/2010 -> 2025/2026)
top scorers available for season year 1988 (StatsBomb coverage)
()
```

### Tournament editions

```rust

// ---- tournament editions ----
#[derive(Clone)]
struct TMatch {
    date: String,
    h: String,
    a: String,
    hg: i64,
    ag: i64,
}

struct Edition {
    season: String,
    n: usize,
    matches: Vec<TMatch>,
    champion: String,
    runner_up: String,
    final_hg: i64,
    final_ag: i64,
    pens: bool,
}

let mut by_season: BTreeMap<String, Vec<TMatch>> = BTreeMap::new();
for (s, h, a, d, hg, ag) in &all_matches {
    by_season.entry(s.clone()).or_default().push(TMatch {
        date: d.clone(), h: h.clone(), a: a.clone(), hg: *hg, ag: *ag,
    });
}

let mut editions: Vec<Edition> = Vec::new();
for (sname, mut ms) in by_season {
    if ms.is_empty() {
        continue;
    }
    ms.sort_by(|x, y| x.date.cmp(&y.date));
    let last = ms.last().unwrap();
    // champions are only recorded for editions with substantial coverage;
    // scattered finals/group games can't identify the winner reliably
    let pens_winners: &[(&str, &str)] = &[("2013/2014", "Sevilla"), ("2020/2021", "Villarreal"), ("2021/2022", "Ein Frankfurt"), ("2022/2023", "Sevilla")];
    let (champ, runner, pens) = if ms.len() < 10 {
        (String::new(), String::new(), false)
    } else if last.hg > last.ag {
        (last.h.clone(), last.a.clone(), false)
    } else if last.hg < last.ag {
        (last.a.clone(), last.h.clone(), false)
    } else if let Some((_, w)) = pens_winners.iter().find(|(y, _)| *y == sname) {
        let ru = if last.h == *w { last.a.clone() } else { last.h.clone() };
        (w.to_string(), ru, true)
    } else {
        ("decided on penalties".to_string(), String::new(), true)
    };
    editions.push(Edition {
        season: sname,
        n: ms.len(),
        champion: champ,
        runner_up: runner,
        final_hg: last.hg,
        final_ag: last.ag,
        pens,
        matches: ms,
    });
}
println!("editions: {}", editions.len());
for e in &editions {
    println!("  {}: {} matches, champion-ish: {} (final {}-{}{})", e.season, e.n, e.champion, e.final_hg, e.final_ag, if e.pens { " pens" } else { "" });
}

// T1: most titles per nation
let mut titles: BTreeMap<String, Vec<String>> = BTreeMap::new();
for e in &editions {
    if !e.champion.is_empty() && e.champion != "decided on penalties" {
        titles.entry(e.champion.clone()).or_default().push(e.season.clone());
    }
}
let mut tv: Vec<(String, Vec<String>)> = titles.into_iter().collect();
tv.sort_by(|a, b| b.1.len().cmp(&a.1.len()).then(a.0.cmp(&b.0)));
let title_rows: Vec<Vec<String>> = tv.iter().take(8)
    .map(|(t, ss)| vec![t.clone(), ss.len().to_string(), ss.iter().rev().take(4).cloned().collect::<Vec<_>>().join(", ")])
    .collect();
mars_table(&["nation", "titles", "most recent"], &title_rows);
```

```text
UEFA Europa League matches: 5646
finished matches: 5572 (2 duplicate fixtures dropped) | team-season entries: 2407
complete seasons: 14 (2009/2010 -> 2025/2026)
top scorers available for season year 1988 (StatsBomb coverage)
editions: 18
  1988/1989: 3 matches, champion-ish:  (final 2-1)
  2009/2010: 476 matches, champion-ish: Ath Madrid (final 2-1)
  2010/2011: 385 matches, champion-ish: Porto (final 1-0)
  2011/2012: 410 matches, champion-ish: Ath Madrid (final 3-0)
  2012/2013: 406 matches, champion-ish: Chelsea (final 1-2)
  2013/2014: 417 matches, champion-ish: Sevilla (final 0-0 pens)
  2014/2015: 409 matches, champion-ish: Sevilla (final 2-3)
  2015/2016: 403 matches, champion-ish: Sevilla (final 1-3)
  2016/2017: 420 matches, champion-ish: Man United (final 0-2)
  2017/2018: 401 matches, champion-ish: Ath Madrid (final 0-3)
  2018/2019: 423 matches, champion-ish: Chelsea (final 4-1)
  2019/2020: 415 matches, champion-ish: Sevilla (final 3-2)
  2020/2021: 205 matches, champion-ish: Villarreal (final 1-1 pens)
  2021/2022: 139 matches, champion-ish: Ein Frankfurt (final 1-1 pens)
  2022/2023: 141 matches, champion-ish: Sevilla (final 1-1 pens)
  2023/2024: 141 matches, champion-ish: Atalanta (final 3-0)
  2024/2025: 189 matches, champion-ish: Tottenham (final 1-0)
  2025/2026: 189 matches, champion-ish: Aston Villa (final 0-3)
```

| nation        | titles | most recent                                |
| ------------- | ------ | ------------------------------------------ |
| Sevilla       | 5      | 2022/2023, 2019/2020, 2015/2016, 2014/2015 |
| Ath Madrid    | 3      | 2017/2018, 2011/2012, 2009/2010            |
| Chelsea       | 2      | 2018/2019, 2012/2013                       |
| Aston Villa   | 1      | 2025/2026                                  |
| Atalanta      | 1      | 2023/2024                                  |
| Ein Frankfurt | 1      | 2021/2022                                  |
| Man United    | 1      | 2016/2017                                  |
| Porto         | 1      | 2010/2011                                  |

### Every edition — champion, final score, champion's tournament record

```rust

// T2: every edition — champion, final score, champion's tournament record
let mut ed_rows: Vec<Vec<String>> = Vec::new();
for e in &editions {
    // champion's record across the whole edition
    let mut w = 0i64; let mut d = 0i64; let mut l = 0i64;
    let mut gf = 0i64; let mut ga = 0i64;
    for m in &e.matches {
        let (hg, ag) = if m.h == e.champion {
            (m.hg, m.ag)
        } else if m.a == e.champion {
            (m.ag, m.hg)
        } else { continue };
        gf += hg; ga += ag;
        if hg > ag { w += 1; } else if hg == ag { d += 1; } else { l += 1; }
    }
    let note = if e.n < 10 { " (partial coverage)" } else { "" };
    ed_rows.push(vec![
        format!("{}{}", e.season, note),
        if e.champion.is_empty() { "—".to_string() } else { e.champion.clone() },
        if e.champion.is_empty() { "—".to_string() } else { format!("{}-{}{}", e.final_hg, e.final_ag, if e.pens { " (pens)" } else { "" }) },
        format!("{}W {}D {}L", w, d, l),
        format!("{}/{}", gf, ga),
    ]);
}
mars_table(&["edition", "champion", "final", "tournament record", "gf/ga"], &ed_rows);
```

```text
UEFA Europa League matches: 5646
finished matches: 5572 (2 duplicate fixtures dropped) | team-season entries: 2407
complete seasons: 14 (2009/2010 -> 2025/2026)
top scorers available for season year 1988 (StatsBomb coverage)
editions: 18
  1988/1989: 3 matches, champion-ish:  (final 2-1)
  2009/2010: 476 matches, champion-ish: Ath Madrid (final 2-1)
  2010/2011: 385 matches, champion-ish: Porto (final 1-0)
  2011/2012: 410 matches, champion-ish: Ath Madrid (final 3-0)
  2012/2013: 406 matches, champion-ish: Chelsea (final 1-2)
  2013/2014: 417 matches, champion-ish: Sevilla (final 0-0 pens)
  2014/2015: 409 matches, champion-ish: Sevilla (final 2-3)
  2015/2016: 403 matches, champion-ish: Sevilla (final 1-3)
  2016/2017: 420 matches, champion-ish: Man United (final 0-2)
  2017/2018: 401 matches, champion-ish: Ath Madrid (final 0-3)
  2018/2019: 423 matches, champion-ish: Chelsea (final 4-1)
  2019/2020: 415 matches, champion-ish: Sevilla (final 3-2)
  2020/2021: 205 matches, champion-ish: Villarreal (final 1-1 pens)
  2021/2022: 139 matches, champion-ish: Ein Frankfurt (final 1-1 pens)
  2022/2023: 141 matches, champion-ish: Sevilla (final 1-1 pens)
  2023/2024: 141 matches, champion-ish: Atalanta (final 3-0)
  2024/2025: 189 matches, champion-ish: Tottenham (final 1-0)
  2025/2026: 189 matches, champion-ish: Aston Villa (final 0-3)
```

| nation        | titles | most recent                                |
| ------------- | ------ | ------------------------------------------ |
| Sevilla       | 5      | 2022/2023, 2019/2020, 2015/2016, 2014/2015 |
| Ath Madrid    | 3      | 2017/2018, 2011/2012, 2009/2010            |
| Chelsea       | 2      | 2018/2019, 2012/2013                       |
| Aston Villa   | 1      | 2025/2026                                  |
| Atalanta      | 1      | 2023/2024                                  |
| Ein Frankfurt | 1      | 2021/2022                                  |
| Man United    | 1      | 2016/2017                                  |
| Porto         | 1      | 2010/2011                                  |

| edition                      | champion      | final      | tournament record | gf/ga |
| ---------------------------- | ------------- | ---------- | ----------------- | ----- |
| 1988/1989 (partial coverage) | —             | —          | 0W 0D 0L          | 0/0   |
| 2009/2010                    | Ath Madrid    | 2-1        | 3W 5D 1L          | 11/9  |
| 2010/2011                    | Porto         | 1-0        | 11W 0D 2L         | 34/12 |
| 2011/2012                    | Ath Madrid    | 3-0        | 14W 1D 1L         | 35/10 |
| 2012/2013                    | Chelsea       | 1-2        | 6W 1D 2L          | 17/10 |
| 2013/2014                    | Sevilla       | 0-0 (pens) | 10W 5D 3L         | 38/16 |
| 2014/2015                    | Sevilla       | 2-3        | 9W 3D 0L          | 25/11 |
| 2015/2016                    | Sevilla       | 1-3        | 5W 2D 2L          | 17/8  |
| 2016/2017                    | Man United    | 0-2        | 8W 3D 2L          | 19/8  |
| 2017/2018                    | Ath Madrid    | 0-3        | 7W 1D 1L          | 20/4  |
| 2018/2019                    | Chelsea       | 4-1        | 9W 2D 0L          | 26/7  |
| 2019/2020                    | Sevilla       | 3-2        | 6W 2D 0L          | 13/4  |
| 2020/2021                    | Villarreal    | 1-1 (pens) | 11W 4D 0L         | 28/9  |
| 2021/2022                    | Ein Frankfurt | 1-1 (pens) | 7W 6D 0L          | 21/13 |
| 2022/2023                    | Sevilla       | 1-1 (pens) | 4W 3D 2L          | 14/8  |
| 2023/2024                    | Atalanta      | 3-0        | 8W 4D 1L          | 25/8  |
| 2024/2025                    | Tottenham     | 1-0        | 10W 3D 2L         | 28/13 |
| 2025/2026                    | Aston Villa   | 0-3        | 13W 0D 2L         | 31/8  |

### Records across all editions

```rust

// T3: records across all editions
// biggest wins & highest scoring (all matches)
let mut margins: Vec<(i64, String, i64, i64, String, String)> = Vec::new();
let mut totals: Vec<(i64, String, i64, i64, String, String)> = Vec::new();
for e in &editions {
    for m in &e.matches {
        margins.push((m.hg - m.ag, e.season.clone(), m.hg, m.ag, m.h.clone(), m.a.clone()));
        totals.push((m.hg + m.ag, e.season.clone(), m.hg, m.ag, m.h.clone(), m.a.clone()));
    }
}
margins.sort_by(|a, b| b.0.cmp(&a.0));
totals.sort_by(|a, b| b.0.cmp(&a.0));
let win_rows: Vec<Vec<String>> = margins.iter().take(8)
    .map(|(mg, s, hg, ag, h, a)| vec![format!("{} vs {} ({})", h, a, s), format!("{}-{}", hg, ag), format!("+{}", mg)])
    .collect();
mars_table(&["biggest wins", "score", "margin"], &win_rows);
```

```text
UEFA Europa League matches: 5646
finished matches: 5572 (2 duplicate fixtures dropped) | team-season entries: 2407
complete seasons: 14 (2009/2010 -> 2025/2026)
top scorers available for season year 1988 (StatsBomb coverage)
editions: 18
  1988/1989: 3 matches, champion-ish:  (final 2-1)
  2009/2010: 476 matches, champion-ish: Ath Madrid (final 2-1)
  2010/2011: 385 matches, champion-ish: Porto (final 1-0)
  2011/2012: 410 matches, champion-ish: Ath Madrid (final 3-0)
  2012/2013: 406 matches, champion-ish: Chelsea (final 1-2)
  2013/2014: 417 matches, champion-ish: Sevilla (final 0-0 pens)
  2014/2015: 409 matches, champion-ish: Sevilla (final 2-3)
  2015/2016: 403 matches, champion-ish: Sevilla (final 1-3)
  2016/2017: 420 matches, champion-ish: Man United (final 0-2)
  2017/2018: 401 matches, champion-ish: Ath Madrid (final 0-3)
  2018/2019: 423 matches, champion-ish: Chelsea (final 4-1)
  2019/2020: 415 matches, champion-ish: Sevilla (final 3-2)
  2020/2021: 205 matches, champion-ish: Villarreal (final 1-1 pens)
  2021/2022: 139 matches, champion-ish: Ein Frankfurt (final 1-1 pens)
  2022/2023: 141 matches, champion-ish: Sevilla (final 1-1 pens)
  2023/2024: 141 matches, champion-ish: Atalanta (final 3-0)
  2024/2025: 189 matches, champion-ish: Tottenham (final 1-0)
  2025/2026: 189 matches, champion-ish: Aston Villa (final 0-3)
```

| nation        | titles | most recent                                |
| ------------- | ------ | ------------------------------------------ |
| Sevilla       | 5      | 2022/2023, 2019/2020, 2015/2016, 2014/2015 |
| Ath Madrid    | 3      | 2017/2018, 2011/2012, 2009/2010            |
| Chelsea       | 2      | 2018/2019, 2012/2013                       |
| Aston Villa   | 1      | 2025/2026                                  |
| Atalanta      | 1      | 2023/2024                                  |
| Ein Frankfurt | 1      | 2021/2022                                  |
| Man United    | 1      | 2016/2017                                  |
| Porto         | 1      | 2010/2011                                  |

| edition                      | champion      | final      | tournament record | gf/ga |
| ---------------------------- | ------------- | ---------- | ----------------- | ----- |
| 1988/1989 (partial coverage) | —             | —          | 0W 0D 0L          | 0/0   |
| 2009/2010                    | Ath Madrid    | 2-1        | 3W 5D 1L          | 11/9  |
| 2010/2011                    | Porto         | 1-0        | 11W 0D 2L         | 34/12 |
| 2011/2012                    | Ath Madrid    | 3-0        | 14W 1D 1L         | 35/10 |
| 2012/2013                    | Chelsea       | 1-2        | 6W 1D 2L          | 17/10 |
| 2013/2014                    | Sevilla       | 0-0 (pens) | 10W 5D 3L         | 38/16 |
| 2014/2015                    | Sevilla       | 2-3        | 9W 3D 0L          | 25/11 |
| 2015/2016                    | Sevilla       | 1-3        | 5W 2D 2L          | 17/8  |
| 2016/2017                    | Man United    | 0-2        | 8W 3D 2L          | 19/8  |
| 2017/2018                    | Ath Madrid    | 0-3        | 7W 1D 1L          | 20/4  |
| 2018/2019                    | Chelsea       | 4-1        | 9W 2D 0L          | 26/7  |
| 2019/2020                    | Sevilla       | 3-2        | 6W 2D 0L          | 13/4  |
| 2020/2021                    | Villarreal    | 1-1 (pens) | 11W 4D 0L         | 28/9  |
| 2021/2022                    | Ein Frankfurt | 1-1 (pens) | 7W 6D 0L          | 21/13 |
| 2022/2023                    | Sevilla       | 1-1 (pens) | 4W 3D 2L          | 14/8  |
| 2023/2024                    | Atalanta      | 3-0        | 8W 4D 1L          | 25/8  |
| 2024/2025                    | Tottenham     | 1-0        | 10W 3D 2L         | 28/13 |
| 2025/2026                    | Aston Villa   | 0-3        | 13W 0D 2L         | 31/8  |

| biggest wins                                   | score | margin |
| ---------------------------------------------- | ----- | ------ |
| PSV vs Zeta (2012/2013)                        | 9-0   | +9     |
| Brøndby IF vs Juvenes/Dogana (2015/2016)       | 9-0   | +9     |
| Jagiellonia Bialystok vs FC Kruoja (2015/2016) | 8-0   | +8     |
| Motherwell vs KS Flamurtari Vlorë (2009/2010)  | 8-1   | +7     |
| Crvena Zvezda vs FK Ventspils (2011/2012)      | 7-0   | +7     |
| Metalurg Donetsk vs Celik (2012/2013)          | 7-0   | +7     |
| M'Gladbach vs FK Sarajevo (2014/2015)          | 7-0   | +7     |
| Debrecen vs Skonto Riga (2015/2016)            | 9-2   | +7     |

```rust

let score_rows: Vec<Vec<String>> = totals.iter().take(8)
    .map(|(t, s, hg, ag, h, a)| vec![format!("{} vs {} ({})", h, a, s), format!("{}-{}", hg, ag), t.to_string()])
    .collect();
mars_table(&["highest-scoring", "score", "total goals"], &score_rows);
```

```text
UEFA Europa League matches: 5646
finished matches: 5572 (2 duplicate fixtures dropped) | team-season entries: 2407
complete seasons: 14 (2009/2010 -> 2025/2026)
top scorers available for season year 1988 (StatsBomb coverage)
editions: 18
  1988/1989: 3 matches, champion-ish:  (final 2-1)
  2009/2010: 476 matches, champion-ish: Ath Madrid (final 2-1)
  2010/2011: 385 matches, champion-ish: Porto (final 1-0)
  2011/2012: 410 matches, champion-ish: Ath Madrid (final 3-0)
  2012/2013: 406 matches, champion-ish: Chelsea (final 1-2)
  2013/2014: 417 matches, champion-ish: Sevilla (final 0-0 pens)
  2014/2015: 409 matches, champion-ish: Sevilla (final 2-3)
  2015/2016: 403 matches, champion-ish: Sevilla (final 1-3)
  2016/2017: 420 matches, champion-ish: Man United (final 0-2)
  2017/2018: 401 matches, champion-ish: Ath Madrid (final 0-3)
  2018/2019: 423 matches, champion-ish: Chelsea (final 4-1)
  2019/2020: 415 matches, champion-ish: Sevilla (final 3-2)
  2020/2021: 205 matches, champion-ish: Villarreal (final 1-1 pens)
  2021/2022: 139 matches, champion-ish: Ein Frankfurt (final 1-1 pens)
  2022/2023: 141 matches, champion-ish: Sevilla (final 1-1 pens)
  2023/2024: 141 matches, champion-ish: Atalanta (final 3-0)
  2024/2025: 189 matches, champion-ish: Tottenham (final 1-0)
  2025/2026: 189 matches, champion-ish: Aston Villa (final 0-3)
```

| nation        | titles | most recent                                |
| ------------- | ------ | ------------------------------------------ |
| Sevilla       | 5      | 2022/2023, 2019/2020, 2015/2016, 2014/2015 |
| Ath Madrid    | 3      | 2017/2018, 2011/2012, 2009/2010            |
| Chelsea       | 2      | 2018/2019, 2012/2013                       |
| Aston Villa   | 1      | 2025/2026                                  |
| Atalanta      | 1      | 2023/2024                                  |
| Ein Frankfurt | 1      | 2021/2022                                  |
| Man United    | 1      | 2016/2017                                  |
| Porto         | 1      | 2010/2011                                  |

| edition                      | champion      | final      | tournament record | gf/ga |
| ---------------------------- | ------------- | ---------- | ----------------- | ----- |
| 1988/1989 (partial coverage) | —             | —          | 0W 0D 0L          | 0/0   |
| 2009/2010                    | Ath Madrid    | 2-1        | 3W 5D 1L          | 11/9  |
| 2010/2011                    | Porto         | 1-0        | 11W 0D 2L         | 34/12 |
| 2011/2012                    | Ath Madrid    | 3-0        | 14W 1D 1L         | 35/10 |
| 2012/2013                    | Chelsea       | 1-2        | 6W 1D 2L          | 17/10 |
| 2013/2014                    | Sevilla       | 0-0 (pens) | 10W 5D 3L         | 38/16 |
| 2014/2015                    | Sevilla       | 2-3        | 9W 3D 0L          | 25/11 |
| 2015/2016                    | Sevilla       | 1-3        | 5W 2D 2L          | 17/8  |
| 2016/2017                    | Man United    | 0-2        | 8W 3D 2L          | 19/8  |
| 2017/2018                    | Ath Madrid    | 0-3        | 7W 1D 1L          | 20/4  |
| 2018/2019                    | Chelsea       | 4-1        | 9W 2D 0L          | 26/7  |
| 2019/2020                    | Sevilla       | 3-2        | 6W 2D 0L          | 13/4  |
| 2020/2021                    | Villarreal    | 1-1 (pens) | 11W 4D 0L         | 28/9  |
| 2021/2022                    | Ein Frankfurt | 1-1 (pens) | 7W 6D 0L          | 21/13 |
| 2022/2023                    | Sevilla       | 1-1 (pens) | 4W 3D 2L          | 14/8  |
| 2023/2024                    | Atalanta      | 3-0        | 8W 4D 1L          | 25/8  |
| 2024/2025                    | Tottenham     | 1-0        | 10W 3D 2L         | 28/13 |
| 2025/2026                    | Aston Villa   | 0-3        | 13W 0D 2L         | 31/8  |

| biggest wins                                   | score | margin |
| ---------------------------------------------- | ----- | ------ |
| PSV vs Zeta (2012/2013)                        | 9-0   | +9     |
| Brøndby IF vs Juvenes/Dogana (2015/2016)       | 9-0   | +9     |
| Jagiellonia Bialystok vs FC Kruoja (2015/2016) | 8-0   | +8     |
| Motherwell vs KS Flamurtari Vlorë (2009/2010)  | 8-1   | +7     |
| Crvena Zvezda vs FK Ventspils (2011/2012)      | 7-0   | +7     |
| Metalurg Donetsk vs Celik (2012/2013)          | 7-0   | +7     |
| M'Gladbach vs FK Sarajevo (2014/2015)          | 7-0   | +7     |
| Debrecen vs Skonto Riga (2015/2016)            | 9-2   | +7     |

| highest-scoring                               | score | total goals |
| --------------------------------------------- | ----- | ----------- |
| Tre Penne vs Zrinjski Mostar (2010/2011)      | 2-9   | 11          |
| Debrecen vs Skonto Riga (2015/2016)           | 9-2   | 11          |
| NK Slaven Koprivnica vs FK Milano (2009/2010) | 8-2   | 10          |
| Maritimo vs Bangor City (2010/2011)           | 8-2   | 10          |
| NSI Runavik vs Hibernian (2018/2019)          | 4-6   | 10          |
| Motherwell vs KS Flamurtari Vlorë (2009/2010) | 8-1   | 9           |
| Werder Bremen vs Aktobe (2009/2010)           | 6-3   | 9           |
| PSV vs Zeta (2012/2013)                       | 9-0   | 9           |

### Champion records: most goals for, fewest against, best GD, most wins

```rust

// champion records: most goals for, fewest against, best GD, most wins
let mut champ_stats: Vec<(String, String, i64, i64, i64, i64, i64)> = Vec::new(); // season, champ, gf, ga, w, d, l
for e in &editions {
    if e.champion.is_empty() || e.champion == "decided on penalties" { continue; }
    let mut w = 0i64; let mut d = 0i64; let mut l = 0i64;
    let mut gf = 0i64; let mut ga = 0i64;
    for m in &e.matches {
        let (hg, ag) = if m.h == e.champion { (m.hg, m.ag) }
            else if m.a == e.champion { (m.ag, m.hg) }
            else { continue };
        gf += hg; ga += ag;
        if hg > ag { w += 1; } else if hg == ag { d += 1; } else { l += 1; }
    }
    champ_stats.push((e.season.clone(), e.champion.clone(), gf, ga, w, d, l));
}
let rec_rows: Vec<Vec<String>> = vec![
    ("most goals scored", champ_stats.iter().max_by_key(|c| c.2).unwrap()),
    ("fewest goals conceded", champ_stats.iter().min_by_key(|c| c.3).unwrap()),
    ("best goal difference", champ_stats.iter().max_by_key(|c| c.2 - c.3).unwrap()),
    ("most wins", champ_stats.iter().max_by_key(|c| c.4).unwrap()),
    ("fewest losses", champ_stats.iter().min_by_key(|c| c.6).unwrap()),
]
.iter()
.map(|(label, c)| vec![label.to_string(), format!("{} {}", c.1, c.0), format!("{}W {}D {}L", c.4, c.5, c.6), format!("{}/{}", c.2, c.3), (c.2 - c.3).to_string()])
.collect();
mars_table(&["record", "champion edition", "record", "gf/ga", "gd"], &rec_rows);
```

```text
UEFA Europa League matches: 5646
finished matches: 5572 (2 duplicate fixtures dropped) | team-season entries: 2407
complete seasons: 14 (2009/2010 -> 2025/2026)
top scorers available for season year 1988 (StatsBomb coverage)
editions: 18
  1988/1989: 3 matches, champion-ish:  (final 2-1)
  2009/2010: 476 matches, champion-ish: Ath Madrid (final 2-1)
  2010/2011: 385 matches, champion-ish: Porto (final 1-0)
  2011/2012: 410 matches, champion-ish: Ath Madrid (final 3-0)
  2012/2013: 406 matches, champion-ish: Chelsea (final 1-2)
  2013/2014: 417 matches, champion-ish: Sevilla (final 0-0 pens)
  2014/2015: 409 matches, champion-ish: Sevilla (final 2-3)
  2015/2016: 403 matches, champion-ish: Sevilla (final 1-3)
  2016/2017: 420 matches, champion-ish: Man United (final 0-2)
  2017/2018: 401 matches, champion-ish: Ath Madrid (final 0-3)
  2018/2019: 423 matches, champion-ish: Chelsea (final 4-1)
  2019/2020: 415 matches, champion-ish: Sevilla (final 3-2)
  2020/2021: 205 matches, champion-ish: Villarreal (final 1-1 pens)
  2021/2022: 139 matches, champion-ish: Ein Frankfurt (final 1-1 pens)
  2022/2023: 141 matches, champion-ish: Sevilla (final 1-1 pens)
  2023/2024: 141 matches, champion-ish: Atalanta (final 3-0)
  2024/2025: 189 matches, champion-ish: Tottenham (final 1-0)
  2025/2026: 189 matches, champion-ish: Aston Villa (final 0-3)
```

| nation        | titles | most recent                                |
| ------------- | ------ | ------------------------------------------ |
| Sevilla       | 5      | 2022/2023, 2019/2020, 2015/2016, 2014/2015 |
| Ath Madrid    | 3      | 2017/2018, 2011/2012, 2009/2010            |
| Chelsea       | 2      | 2018/2019, 2012/2013                       |
| Aston Villa   | 1      | 2025/2026                                  |
| Atalanta      | 1      | 2023/2024                                  |
| Ein Frankfurt | 1      | 2021/2022                                  |
| Man United    | 1      | 2016/2017                                  |
| Porto         | 1      | 2010/2011                                  |

| edition                      | champion      | final      | tournament record | gf/ga |
| ---------------------------- | ------------- | ---------- | ----------------- | ----- |
| 1988/1989 (partial coverage) | —             | —          | 0W 0D 0L          | 0/0   |
| 2009/2010                    | Ath Madrid    | 2-1        | 3W 5D 1L          | 11/9  |
| 2010/2011                    | Porto         | 1-0        | 11W 0D 2L         | 34/12 |
| 2011/2012                    | Ath Madrid    | 3-0        | 14W 1D 1L         | 35/10 |
| 2012/2013                    | Chelsea       | 1-2        | 6W 1D 2L          | 17/10 |
| 2013/2014                    | Sevilla       | 0-0 (pens) | 10W 5D 3L         | 38/16 |
| 2014/2015                    | Sevilla       | 2-3        | 9W 3D 0L          | 25/11 |
| 2015/2016                    | Sevilla       | 1-3        | 5W 2D 2L          | 17/8  |
| 2016/2017                    | Man United    | 0-2        | 8W 3D 2L          | 19/8  |
| 2017/2018                    | Ath Madrid    | 0-3        | 7W 1D 1L          | 20/4  |
| 2018/2019                    | Chelsea       | 4-1        | 9W 2D 0L          | 26/7  |
| 2019/2020                    | Sevilla       | 3-2        | 6W 2D 0L          | 13/4  |
| 2020/2021                    | Villarreal    | 1-1 (pens) | 11W 4D 0L         | 28/9  |
| 2021/2022                    | Ein Frankfurt | 1-1 (pens) | 7W 6D 0L          | 21/13 |
| 2022/2023                    | Sevilla       | 1-1 (pens) | 4W 3D 2L          | 14/8  |
| 2023/2024                    | Atalanta      | 3-0        | 8W 4D 1L          | 25/8  |
| 2024/2025                    | Tottenham     | 1-0        | 10W 3D 2L         | 28/13 |
| 2025/2026                    | Aston Villa   | 0-3        | 13W 0D 2L         | 31/8  |

| biggest wins                                   | score | margin |
| ---------------------------------------------- | ----- | ------ |
| PSV vs Zeta (2012/2013)                        | 9-0   | +9     |
| Brøndby IF vs Juvenes/Dogana (2015/2016)       | 9-0   | +9     |
| Jagiellonia Bialystok vs FC Kruoja (2015/2016) | 8-0   | +8     |
| Motherwell vs KS Flamurtari Vlorë (2009/2010)  | 8-1   | +7     |
| Crvena Zvezda vs FK Ventspils (2011/2012)      | 7-0   | +7     |
| Metalurg Donetsk vs Celik (2012/2013)          | 7-0   | +7     |
| M'Gladbach vs FK Sarajevo (2014/2015)          | 7-0   | +7     |
| Debrecen vs Skonto Riga (2015/2016)            | 9-2   | +7     |

| highest-scoring                               | score | total goals |
| --------------------------------------------- | ----- | ----------- |
| Tre Penne vs Zrinjski Mostar (2010/2011)      | 2-9   | 11          |
| Debrecen vs Skonto Riga (2015/2016)           | 9-2   | 11          |
| NK Slaven Koprivnica vs FK Milano (2009/2010) | 8-2   | 10          |
| Maritimo vs Bangor City (2010/2011)           | 8-2   | 10          |
| NSI Runavik vs Hibernian (2018/2019)          | 4-6   | 10          |
| Motherwell vs KS Flamurtari Vlorë (2009/2010) | 8-1   | 9           |
| Werder Bremen vs Aktobe (2009/2010)           | 6-3   | 9           |
| PSV vs Zeta (2012/2013)                       | 9-0   | 9           |

| record                | champion edition     | record    | gf/ga | gd  |
| --------------------- | -------------------- | --------- | ----- | --- |
| most goals scored     | Sevilla 2013/2014    | 10W 5D 3L | 38/16 | 22  |
| fewest goals conceded | Ath Madrid 2017/2018 | 7W 1D 1L  | 20/4  | 16  |
| best goal difference  | Ath Madrid 2011/2012 | 14W 1D 1L | 35/10 | 25  |
| most wins             | Ath Madrid 2011/2012 | 14W 1D 1L | 35/10 | 25  |
| fewest losses         | Sevilla 2014/2015    | 9W 3D 0L  | 25/11 | 14  |

### Unbeaten champions

```rust

// unbeaten champions
let unbeaten: Vec<&(String, String, i64, i64, i64, i64, i64)> = champ_stats.iter().filter(|c| c.6 == 0 && c.4 + c.5 >= 3).collect();
let unb_rows: Vec<Vec<String>> = unbeaten.iter()
    .map(|c| vec![format!("{} {}", c.1, c.0), format!("{}W {}D", c.4, c.5), c.2.to_string(), c.3.to_string()])
    .collect();
mars_table(&["unbeaten champions", "record", "gf", "ga"], &unb_rows);
```

```text
UEFA Europa League matches: 5646
finished matches: 5572 (2 duplicate fixtures dropped) | team-season entries: 2407
complete seasons: 14 (2009/2010 -> 2025/2026)
top scorers available for season year 1988 (StatsBomb coverage)
editions: 18
  1988/1989: 3 matches, champion-ish:  (final 2-1)
  2009/2010: 476 matches, champion-ish: Ath Madrid (final 2-1)
  2010/2011: 385 matches, champion-ish: Porto (final 1-0)
  2011/2012: 410 matches, champion-ish: Ath Madrid (final 3-0)
  2012/2013: 406 matches, champion-ish: Chelsea (final 1-2)
  2013/2014: 417 matches, champion-ish: Sevilla (final 0-0 pens)
  2014/2015: 409 matches, champion-ish: Sevilla (final 2-3)
  2015/2016: 403 matches, champion-ish: Sevilla (final 1-3)
  2016/2017: 420 matches, champion-ish: Man United (final 0-2)
  2017/2018: 401 matches, champion-ish: Ath Madrid (final 0-3)
  2018/2019: 423 matches, champion-ish: Chelsea (final 4-1)
  2019/2020: 415 matches, champion-ish: Sevilla (final 3-2)
  2020/2021: 205 matches, champion-ish: Villarreal (final 1-1 pens)
  2021/2022: 139 matches, champion-ish: Ein Frankfurt (final 1-1 pens)
  2022/2023: 141 matches, champion-ish: Sevilla (final 1-1 pens)
  2023/2024: 141 matches, champion-ish: Atalanta (final 3-0)
  2024/2025: 189 matches, champion-ish: Tottenham (final 1-0)
  2025/2026: 189 matches, champion-ish: Aston Villa (final 0-3)
```

| nation        | titles | most recent                                |
| ------------- | ------ | ------------------------------------------ |
| Sevilla       | 5      | 2022/2023, 2019/2020, 2015/2016, 2014/2015 |
| Ath Madrid    | 3      | 2017/2018, 2011/2012, 2009/2010            |
| Chelsea       | 2      | 2018/2019, 2012/2013                       |
| Aston Villa   | 1      | 2025/2026                                  |
| Atalanta      | 1      | 2023/2024                                  |
| Ein Frankfurt | 1      | 2021/2022                                  |
| Man United    | 1      | 2016/2017                                  |
| Porto         | 1      | 2010/2011                                  |

| edition                      | champion      | final      | tournament record | gf/ga |
| ---------------------------- | ------------- | ---------- | ----------------- | ----- |
| 1988/1989 (partial coverage) | —             | —          | 0W 0D 0L          | 0/0   |
| 2009/2010                    | Ath Madrid    | 2-1        | 3W 5D 1L          | 11/9  |
| 2010/2011                    | Porto         | 1-0        | 11W 0D 2L         | 34/12 |
| 2011/2012                    | Ath Madrid    | 3-0        | 14W 1D 1L         | 35/10 |
| 2012/2013                    | Chelsea       | 1-2        | 6W 1D 2L          | 17/10 |
| 2013/2014                    | Sevilla       | 0-0 (pens) | 10W 5D 3L         | 38/16 |
| 2014/2015                    | Sevilla       | 2-3        | 9W 3D 0L          | 25/11 |
| 2015/2016                    | Sevilla       | 1-3        | 5W 2D 2L          | 17/8  |
| 2016/2017                    | Man United    | 0-2        | 8W 3D 2L          | 19/8  |
| 2017/2018                    | Ath Madrid    | 0-3        | 7W 1D 1L          | 20/4  |
| 2018/2019                    | Chelsea       | 4-1        | 9W 2D 0L          | 26/7  |
| 2019/2020                    | Sevilla       | 3-2        | 6W 2D 0L          | 13/4  |
| 2020/2021                    | Villarreal    | 1-1 (pens) | 11W 4D 0L         | 28/9  |
| 2021/2022                    | Ein Frankfurt | 1-1 (pens) | 7W 6D 0L          | 21/13 |
| 2022/2023                    | Sevilla       | 1-1 (pens) | 4W 3D 2L          | 14/8  |
| 2023/2024                    | Atalanta      | 3-0        | 8W 4D 1L          | 25/8  |
| 2024/2025                    | Tottenham     | 1-0        | 10W 3D 2L         | 28/13 |
| 2025/2026                    | Aston Villa   | 0-3        | 13W 0D 2L         | 31/8  |

| biggest wins                                   | score | margin |
| ---------------------------------------------- | ----- | ------ |
| PSV vs Zeta (2012/2013)                        | 9-0   | +9     |
| Brøndby IF vs Juvenes/Dogana (2015/2016)       | 9-0   | +9     |
| Jagiellonia Bialystok vs FC Kruoja (2015/2016) | 8-0   | +8     |
| Motherwell vs KS Flamurtari Vlorë (2009/2010)  | 8-1   | +7     |
| Crvena Zvezda vs FK Ventspils (2011/2012)      | 7-0   | +7     |
| Metalurg Donetsk vs Celik (2012/2013)          | 7-0   | +7     |
| M'Gladbach vs FK Sarajevo (2014/2015)          | 7-0   | +7     |
| Debrecen vs Skonto Riga (2015/2016)            | 9-2   | +7     |

| highest-scoring                               | score | total goals |
| --------------------------------------------- | ----- | ----------- |
| Tre Penne vs Zrinjski Mostar (2010/2011)      | 2-9   | 11          |
| Debrecen vs Skonto Riga (2015/2016)           | 9-2   | 11          |
| NK Slaven Koprivnica vs FK Milano (2009/2010) | 8-2   | 10          |
| Maritimo vs Bangor City (2010/2011)           | 8-2   | 10          |
| NSI Runavik vs Hibernian (2018/2019)          | 4-6   | 10          |
| Motherwell vs KS Flamurtari Vlorë (2009/2010) | 8-1   | 9           |
| Werder Bremen vs Aktobe (2009/2010)           | 6-3   | 9           |
| PSV vs Zeta (2012/2013)                       | 9-0   | 9           |

| record                | champion edition     | record    | gf/ga | gd  |
| --------------------- | -------------------- | --------- | ----- | --- |
| most goals scored     | Sevilla 2013/2014    | 10W 5D 3L | 38/16 | 22  |
| fewest goals conceded | Ath Madrid 2017/2018 | 7W 1D 1L  | 20/4  | 16  |
| best goal difference  | Ath Madrid 2011/2012 | 14W 1D 1L | 35/10 | 25  |
| most wins             | Ath Madrid 2011/2012 | 14W 1D 1L | 35/10 | 25  |
| fewest losses         | Sevilla 2014/2015    | 9W 3D 0L  | 25/11 | 14  |

| unbeaten champions      | record | gf  | ga  |
| ----------------------- | ------ | --- | --- |
| Sevilla 2014/2015       | 9W 3D  | 25  | 11  |
| Chelsea 2018/2019       | 9W 2D  | 26  | 7   |
| Sevilla 2019/2020       | 6W 2D  | 13  | 4   |
| Villarreal 2020/2021    | 11W 4D | 28  | 9   |
| Ein Frankfurt 2021/2022 | 7W 6D  | 21  | 13  |

### Closest finals (smallest margin or draw)

```rust

println!("unbeaten champions: {}", unbeaten.len());

// closest finals (smallest margin or draw)
let mut finals: Vec<&Edition> = editions.iter().filter(|e| !e.champion.is_empty() && e.champion != "decided on penalties").collect();
finals.sort_by_key(|e| (e.final_hg - e.final_ag).abs());
let fin_rows: Vec<Vec<String>> = finals.iter().take(8)
    .map(|e| vec![e.season.clone(), format!("{} vs {}{}", e.champion, e.runner_up, if e.pens {" (pens)"} else {""}), format!("{}-{}", e.final_hg, e.final_ag)])
    .collect();
mars_table(&["closest finals", "matchup", "score"], &fin_rows);
```

```text
UEFA Europa League matches: 5646
finished matches: 5572 (2 duplicate fixtures dropped) | team-season entries: 2407
complete seasons: 14 (2009/2010 -> 2025/2026)
top scorers available for season year 1988 (StatsBomb coverage)
editions: 18
  1988/1989: 3 matches, champion-ish:  (final 2-1)
  2009/2010: 476 matches, champion-ish: Ath Madrid (final 2-1)
  2010/2011: 385 matches, champion-ish: Porto (final 1-0)
  2011/2012: 410 matches, champion-ish: Ath Madrid (final 3-0)
  2012/2013: 406 matches, champion-ish: Chelsea (final 1-2)
  2013/2014: 417 matches, champion-ish: Sevilla (final 0-0 pens)
  2014/2015: 409 matches, champion-ish: Sevilla (final 2-3)
  2015/2016: 403 matches, champion-ish: Sevilla (final 1-3)
  2016/2017: 420 matches, champion-ish: Man United (final 0-2)
  2017/2018: 401 matches, champion-ish: Ath Madrid (final 0-3)
  2018/2019: 423 matches, champion-ish: Chelsea (final 4-1)
  2019/2020: 415 matches, champion-ish: Sevilla (final 3-2)
  2020/2021: 205 matches, champion-ish: Villarreal (final 1-1 pens)
  2021/2022: 139 matches, champion-ish: Ein Frankfurt (final 1-1 pens)
  2022/2023: 141 matches, champion-ish: Sevilla (final 1-1 pens)
  2023/2024: 141 matches, champion-ish: Atalanta (final 3-0)
  2024/2025: 189 matches, champion-ish: Tottenham (final 1-0)
  2025/2026: 189 matches, champion-ish: Aston Villa (final 0-3)
unbeaten champions: 5
```

| nation        | titles | most recent                                |
| ------------- | ------ | ------------------------------------------ |
| Sevilla       | 5      | 2022/2023, 2019/2020, 2015/2016, 2014/2015 |
| Ath Madrid    | 3      | 2017/2018, 2011/2012, 2009/2010            |
| Chelsea       | 2      | 2018/2019, 2012/2013                       |
| Aston Villa   | 1      | 2025/2026                                  |
| Atalanta      | 1      | 2023/2024                                  |
| Ein Frankfurt | 1      | 2021/2022                                  |
| Man United    | 1      | 2016/2017                                  |
| Porto         | 1      | 2010/2011                                  |

| edition                      | champion      | final      | tournament record | gf/ga |
| ---------------------------- | ------------- | ---------- | ----------------- | ----- |
| 1988/1989 (partial coverage) | —             | —          | 0W 0D 0L          | 0/0   |
| 2009/2010                    | Ath Madrid    | 2-1        | 3W 5D 1L          | 11/9  |
| 2010/2011                    | Porto         | 1-0        | 11W 0D 2L         | 34/12 |
| 2011/2012                    | Ath Madrid    | 3-0        | 14W 1D 1L         | 35/10 |
| 2012/2013                    | Chelsea       | 1-2        | 6W 1D 2L          | 17/10 |
| 2013/2014                    | Sevilla       | 0-0 (pens) | 10W 5D 3L         | 38/16 |
| 2014/2015                    | Sevilla       | 2-3        | 9W 3D 0L          | 25/11 |
| 2015/2016                    | Sevilla       | 1-3        | 5W 2D 2L          | 17/8  |
| 2016/2017                    | Man United    | 0-2        | 8W 3D 2L          | 19/8  |
| 2017/2018                    | Ath Madrid    | 0-3        | 7W 1D 1L          | 20/4  |
| 2018/2019                    | Chelsea       | 4-1        | 9W 2D 0L          | 26/7  |
| 2019/2020                    | Sevilla       | 3-2        | 6W 2D 0L          | 13/4  |
| 2020/2021                    | Villarreal    | 1-1 (pens) | 11W 4D 0L         | 28/9  |
| 2021/2022                    | Ein Frankfurt | 1-1 (pens) | 7W 6D 0L          | 21/13 |
| 2022/2023                    | Sevilla       | 1-1 (pens) | 4W 3D 2L          | 14/8  |
| 2023/2024                    | Atalanta      | 3-0        | 8W 4D 1L          | 25/8  |
| 2024/2025                    | Tottenham     | 1-0        | 10W 3D 2L         | 28/13 |
| 2025/2026                    | Aston Villa   | 0-3        | 13W 0D 2L         | 31/8  |

| biggest wins                                   | score | margin |
| ---------------------------------------------- | ----- | ------ |
| PSV vs Zeta (2012/2013)                        | 9-0   | +9     |
| Brøndby IF vs Juvenes/Dogana (2015/2016)       | 9-0   | +9     |
| Jagiellonia Bialystok vs FC Kruoja (2015/2016) | 8-0   | +8     |
| Motherwell vs KS Flamurtari Vlorë (2009/2010)  | 8-1   | +7     |
| Crvena Zvezda vs FK Ventspils (2011/2012)      | 7-0   | +7     |
| Metalurg Donetsk vs Celik (2012/2013)          | 7-0   | +7     |
| M'Gladbach vs FK Sarajevo (2014/2015)          | 7-0   | +7     |
| Debrecen vs Skonto Riga (2015/2016)            | 9-2   | +7     |

| highest-scoring                               | score | total goals |
| --------------------------------------------- | ----- | ----------- |
| Tre Penne vs Zrinjski Mostar (2010/2011)      | 2-9   | 11          |
| Debrecen vs Skonto Riga (2015/2016)           | 9-2   | 11          |
| NK Slaven Koprivnica vs FK Milano (2009/2010) | 8-2   | 10          |
| Maritimo vs Bangor City (2010/2011)           | 8-2   | 10          |
| NSI Runavik vs Hibernian (2018/2019)          | 4-6   | 10          |
| Motherwell vs KS Flamurtari Vlorë (2009/2010) | 8-1   | 9           |
| Werder Bremen vs Aktobe (2009/2010)           | 6-3   | 9           |
| PSV vs Zeta (2012/2013)                       | 9-0   | 9           |

| record                | champion edition     | record    | gf/ga | gd  |
| --------------------- | -------------------- | --------- | ----- | --- |
| most goals scored     | Sevilla 2013/2014    | 10W 5D 3L | 38/16 | 22  |
| fewest goals conceded | Ath Madrid 2017/2018 | 7W 1D 1L  | 20/4  | 16  |
| best goal difference  | Ath Madrid 2011/2012 | 14W 1D 1L | 35/10 | 25  |
| most wins             | Ath Madrid 2011/2012 | 14W 1D 1L | 35/10 | 25  |
| fewest losses         | Sevilla 2014/2015    | 9W 3D 0L  | 25/11 | 14  |

| unbeaten champions      | record | gf  | ga  |
| ----------------------- | ------ | --- | --- |
| Sevilla 2014/2015       | 9W 3D  | 25  | 11  |
| Chelsea 2018/2019       | 9W 2D  | 26  | 7   |
| Sevilla 2019/2020       | 6W 2D  | 13  | 4   |
| Villarreal 2020/2021    | 11W 4D | 28  | 9   |
| Ein Frankfurt 2021/2022 | 7W 6D  | 21  | 13  |

| closest finals | matchup                          | score |
| -------------- | -------------------------------- | ----- |
| 2013/2014      | Sevilla vs Benfica (pens)        | 0-0   |
| 2020/2021      | Villarreal vs Man United (pens)  | 1-1   |
| 2021/2022      | Ein Frankfurt vs Rangers (pens)  | 1-1   |
| 2022/2023      | Sevilla vs Roma (pens)           | 1-1   |
| 2009/2010      | Ath Madrid vs Fulham             | 2-1   |
| 2010/2011      | Porto vs Braga                   | 1-0   |
| 2012/2013      | Chelsea vs Benfica               | 1-2   |
| 2014/2015      | Sevilla vs Dnipro Dnipropetrovsk | 2-3   |

### Top scorers (latest edition with player data — SCORERS picks best-covered year)

```rust

// T4: top scorers (latest edition with player data — SCORERS picks best-covered year)
// Player-level stats only exist for a handful of StatsBomb-covered
// matches in this competition, so a "top scorers" table would be
// misleading — skipped deliberately.
println!("player-level coverage too sparse for a top-scorers table");
```

```text
UEFA Europa League matches: 5646
finished matches: 5572 (2 duplicate fixtures dropped) | team-season entries: 2407
complete seasons: 14 (2009/2010 -> 2025/2026)
top scorers available for season year 1988 (StatsBomb coverage)
editions: 18
  1988/1989: 3 matches, champion-ish:  (final 2-1)
  2009/2010: 476 matches, champion-ish: Ath Madrid (final 2-1)
  2010/2011: 385 matches, champion-ish: Porto (final 1-0)
  2011/2012: 410 matches, champion-ish: Ath Madrid (final 3-0)
  2012/2013: 406 matches, champion-ish: Chelsea (final 1-2)
  2013/2014: 417 matches, champion-ish: Sevilla (final 0-0 pens)
  2014/2015: 409 matches, champion-ish: Sevilla (final 2-3)
  2015/2016: 403 matches, champion-ish: Sevilla (final 1-3)
  2016/2017: 420 matches, champion-ish: Man United (final 0-2)
  2017/2018: 401 matches, champion-ish: Ath Madrid (final 0-3)
  2018/2019: 423 matches, champion-ish: Chelsea (final 4-1)
  2019/2020: 415 matches, champion-ish: Sevilla (final 3-2)
  2020/2021: 205 matches, champion-ish: Villarreal (final 1-1 pens)
  2021/2022: 139 matches, champion-ish: Ein Frankfurt (final 1-1 pens)
  2022/2023: 141 matches, champion-ish: Sevilla (final 1-1 pens)
  2023/2024: 141 matches, champion-ish: Atalanta (final 3-0)
  2024/2025: 189 matches, champion-ish: Tottenham (final 1-0)
  2025/2026: 189 matches, champion-ish: Aston Villa (final 0-3)
unbeaten champions: 5
player-level coverage too sparse for a top-scorers table
```

| nation        | titles | most recent                                |
| ------------- | ------ | ------------------------------------------ |
| Sevilla       | 5      | 2022/2023, 2019/2020, 2015/2016, 2014/2015 |
| Ath Madrid    | 3      | 2017/2018, 2011/2012, 2009/2010            |
| Chelsea       | 2      | 2018/2019, 2012/2013                       |
| Aston Villa   | 1      | 2025/2026                                  |
| Atalanta      | 1      | 2023/2024                                  |
| Ein Frankfurt | 1      | 2021/2022                                  |
| Man United    | 1      | 2016/2017                                  |
| Porto         | 1      | 2010/2011                                  |

| edition                      | champion      | final      | tournament record | gf/ga |
| ---------------------------- | ------------- | ---------- | ----------------- | ----- |
| 1988/1989 (partial coverage) | —             | —          | 0W 0D 0L          | 0/0   |
| 2009/2010                    | Ath Madrid    | 2-1        | 3W 5D 1L          | 11/9  |
| 2010/2011                    | Porto         | 1-0        | 11W 0D 2L         | 34/12 |
| 2011/2012                    | Ath Madrid    | 3-0        | 14W 1D 1L         | 35/10 |
| 2012/2013                    | Chelsea       | 1-2        | 6W 1D 2L          | 17/10 |
| 2013/2014                    | Sevilla       | 0-0 (pens) | 10W 5D 3L         | 38/16 |
| 2014/2015                    | Sevilla       | 2-3        | 9W 3D 0L          | 25/11 |
| 2015/2016                    | Sevilla       | 1-3        | 5W 2D 2L          | 17/8  |
| 2016/2017                    | Man United    | 0-2        | 8W 3D 2L          | 19/8  |
| 2017/2018                    | Ath Madrid    | 0-3        | 7W 1D 1L          | 20/4  |
| 2018/2019                    | Chelsea       | 4-1        | 9W 2D 0L          | 26/7  |
| 2019/2020                    | Sevilla       | 3-2        | 6W 2D 0L          | 13/4  |
| 2020/2021                    | Villarreal    | 1-1 (pens) | 11W 4D 0L         | 28/9  |
| 2021/2022                    | Ein Frankfurt | 1-1 (pens) | 7W 6D 0L          | 21/13 |
| 2022/2023                    | Sevilla       | 1-1 (pens) | 4W 3D 2L          | 14/8  |
| 2023/2024                    | Atalanta      | 3-0        | 8W 4D 1L          | 25/8  |
| 2024/2025                    | Tottenham     | 1-0        | 10W 3D 2L         | 28/13 |
| 2025/2026                    | Aston Villa   | 0-3        | 13W 0D 2L         | 31/8  |

| biggest wins                                   | score | margin |
| ---------------------------------------------- | ----- | ------ |
| PSV vs Zeta (2012/2013)                        | 9-0   | +9     |
| Brøndby IF vs Juvenes/Dogana (2015/2016)       | 9-0   | +9     |
| Jagiellonia Bialystok vs FC Kruoja (2015/2016) | 8-0   | +8     |
| Motherwell vs KS Flamurtari Vlorë (2009/2010)  | 8-1   | +7     |
| Crvena Zvezda vs FK Ventspils (2011/2012)      | 7-0   | +7     |
| Metalurg Donetsk vs Celik (2012/2013)          | 7-0   | +7     |
| M'Gladbach vs FK Sarajevo (2014/2015)          | 7-0   | +7     |
| Debrecen vs Skonto Riga (2015/2016)            | 9-2   | +7     |

| highest-scoring                               | score | total goals |
| --------------------------------------------- | ----- | ----------- |
| Tre Penne vs Zrinjski Mostar (2010/2011)      | 2-9   | 11          |
| Debrecen vs Skonto Riga (2015/2016)           | 9-2   | 11          |
| NK Slaven Koprivnica vs FK Milano (2009/2010) | 8-2   | 10          |
| Maritimo vs Bangor City (2010/2011)           | 8-2   | 10          |
| NSI Runavik vs Hibernian (2018/2019)          | 4-6   | 10          |
| Motherwell vs KS Flamurtari Vlorë (2009/2010) | 8-1   | 9           |
| Werder Bremen vs Aktobe (2009/2010)           | 6-3   | 9           |
| PSV vs Zeta (2012/2013)                       | 9-0   | 9           |

| record                | champion edition     | record    | gf/ga | gd  |
| --------------------- | -------------------- | --------- | ----- | --- |
| most goals scored     | Sevilla 2013/2014    | 10W 5D 3L | 38/16 | 22  |
| fewest goals conceded | Ath Madrid 2017/2018 | 7W 1D 1L  | 20/4  | 16  |
| best goal difference  | Ath Madrid 2011/2012 | 14W 1D 1L | 35/10 | 25  |
| most wins             | Ath Madrid 2011/2012 | 14W 1D 1L | 35/10 | 25  |
| fewest losses         | Sevilla 2014/2015    | 9W 3D 0L  | 25/11 | 14  |

| unbeaten champions      | record | gf  | ga  |
| ----------------------- | ------ | --- | --- |
| Sevilla 2014/2015       | 9W 3D  | 25  | 11  |
| Chelsea 2018/2019       | 9W 2D  | 26  | 7   |
| Sevilla 2019/2020       | 6W 2D  | 13  | 4   |
| Villarreal 2020/2021    | 11W 4D | 28  | 9   |
| Ein Frankfurt 2021/2022 | 7W 6D  | 21  | 13  |

| closest finals | matchup                          | score |
| -------------- | -------------------------------- | ----- |
| 2013/2014      | Sevilla vs Benfica (pens)        | 0-0   |
| 2020/2021      | Villarreal vs Man United (pens)  | 1-1   |
| 2021/2022      | Ein Frankfurt vs Rangers (pens)  | 1-1   |
| 2022/2023      | Sevilla vs Roma (pens)           | 1-1   |
| 2009/2010      | Ath Madrid vs Fulham             | 2-1   |
| 2010/2011      | Porto vs Braga                   | 1-0   |
| 2012/2013      | Chelsea vs Benfica               | 1-2   |
| 2014/2015      | Sevilla vs Dnipro Dnipropetrovsk | 2-3   |

```rust

use plotters::prelude::*;

let labels_t: Vec<String> = tv.iter().take(8).map(|(t, _)| t.chars().take(12).collect()).collect();
let counts_t: Vec<f64> = tv.iter().take(8).map(|(_, ss)| ss.len() as f64).collect();
let ymax_t = counts_t.iter().cloned().fold(1.0_f64, f64::max) * 1.2;
let n_t = counts_t.len();
let figure1 = plotters::evcxr::evcxr_figure((720, 400), |root| {
    root.fill(&WHITE)?;
    let mut chart = ChartBuilder::on(&root)
        .caption("Most titles", ("sans-serif", 18))
        .margin(10)
        .x_label_area_size(80)
        .y_label_area_size(45)
        .build_cartesian_2d(-0.5_f64..(n_t as f64 - 0.5), 0.0..ymax_t)?;
    chart.configure_mesh().y_desc("titles").x_labels(n_t)
        .x_label_formatter(&|x: &f64| {
            let i = (*x).round() as usize;
            if i < labels_t.len() { labels_t[i].clone() } else { String::new() }
        })
        .draw()?;
    chart.draw_series((0..n_t).map(|i| {
        Rectangle::new([(i as f64 - 0.35, 0.0), (i as f64 + 0.35, counts_t[i])], BLUE.filled())
    }))?;
    Ok(())
});
figure1.evcxr_display();
```

```text
UEFA Europa League matches: 5646
finished matches: 5572 (2 duplicate fixtures dropped) | team-season entries: 2407
complete seasons: 14 (2009/2010 -> 2025/2026)
top scorers available for season year 1988 (StatsBomb coverage)
editions: 18
  1988/1989: 3 matches, champion-ish:  (final 2-1)
  2009/2010: 476 matches, champion-ish: Ath Madrid (final 2-1)
  2010/2011: 385 matches, champion-ish: Porto (final 1-0)
  2011/2012: 410 matches, champion-ish: Ath Madrid (final 3-0)
  2012/2013: 406 matches, champion-ish: Chelsea (final 1-2)
  2013/2014: 417 matches, champion-ish: Sevilla (final 0-0 pens)
  2014/2015: 409 matches, champion-ish: Sevilla (final 2-3)
  2015/2016: 403 matches, champion-ish: Sevilla (final 1-3)
  2016/2017: 420 matches, champion-ish: Man United (final 0-2)
  2017/2018: 401 matches, champion-ish: Ath Madrid (final 0-3)
  2018/2019: 423 matches, champion-ish: Chelsea (final 4-1)
  2019/2020: 415 matches, champion-ish: Sevilla (final 3-2)
  2020/2021: 205 matches, champion-ish: Villarreal (final 1-1 pens)
  2021/2022: 139 matches, champion-ish: Ein Frankfurt (final 1-1 pens)
  2022/2023: 141 matches, champion-ish: Sevilla (final 1-1 pens)
  2023/2024: 141 matches, champion-ish: Atalanta (final 3-0)
  2024/2025: 189 matches, champion-ish: Tottenham (final 1-0)
  2025/2026: 189 matches, champion-ish: Aston Villa (final 0-3)
unbeaten champions: 5
player-level coverage too sparse for a top-scorers table
```

| nation        | titles | most recent                                |
| ------------- | ------ | ------------------------------------------ |
| Sevilla       | 5      | 2022/2023, 2019/2020, 2015/2016, 2014/2015 |
| Ath Madrid    | 3      | 2017/2018, 2011/2012, 2009/2010            |
| Chelsea       | 2      | 2018/2019, 2012/2013                       |
| Aston Villa   | 1      | 2025/2026                                  |
| Atalanta      | 1      | 2023/2024                                  |
| Ein Frankfurt | 1      | 2021/2022                                  |
| Man United    | 1      | 2016/2017                                  |
| Porto         | 1      | 2010/2011                                  |

| edition                      | champion      | final      | tournament record | gf/ga |
| ---------------------------- | ------------- | ---------- | ----------------- | ----- |
| 1988/1989 (partial coverage) | —             | —          | 0W 0D 0L          | 0/0   |
| 2009/2010                    | Ath Madrid    | 2-1        | 3W 5D 1L          | 11/9  |
| 2010/2011                    | Porto         | 1-0        | 11W 0D 2L         | 34/12 |
| 2011/2012                    | Ath Madrid    | 3-0        | 14W 1D 1L         | 35/10 |
| 2012/2013                    | Chelsea       | 1-2        | 6W 1D 2L          | 17/10 |
| 2013/2014                    | Sevilla       | 0-0 (pens) | 10W 5D 3L         | 38/16 |
| 2014/2015                    | Sevilla       | 2-3        | 9W 3D 0L          | 25/11 |
| 2015/2016                    | Sevilla       | 1-3        | 5W 2D 2L          | 17/8  |
| 2016/2017                    | Man United    | 0-2        | 8W 3D 2L          | 19/8  |
| 2017/2018                    | Ath Madrid    | 0-3        | 7W 1D 1L          | 20/4  |
| 2018/2019                    | Chelsea       | 4-1        | 9W 2D 0L          | 26/7  |
| 2019/2020                    | Sevilla       | 3-2        | 6W 2D 0L          | 13/4  |
| 2020/2021                    | Villarreal    | 1-1 (pens) | 11W 4D 0L         | 28/9  |
| 2021/2022                    | Ein Frankfurt | 1-1 (pens) | 7W 6D 0L          | 21/13 |
| 2022/2023                    | Sevilla       | 1-1 (pens) | 4W 3D 2L          | 14/8  |
| 2023/2024                    | Atalanta      | 3-0        | 8W 4D 1L          | 25/8  |
| 2024/2025                    | Tottenham     | 1-0        | 10W 3D 2L         | 28/13 |
| 2025/2026                    | Aston Villa   | 0-3        | 13W 0D 2L         | 31/8  |

| biggest wins                                   | score | margin |
| ---------------------------------------------- | ----- | ------ |
| PSV vs Zeta (2012/2013)                        | 9-0   | +9     |
| Brøndby IF vs Juvenes/Dogana (2015/2016)       | 9-0   | +9     |
| Jagiellonia Bialystok vs FC Kruoja (2015/2016) | 8-0   | +8     |
| Motherwell vs KS Flamurtari Vlorë (2009/2010)  | 8-1   | +7     |
| Crvena Zvezda vs FK Ventspils (2011/2012)      | 7-0   | +7     |
| Metalurg Donetsk vs Celik (2012/2013)          | 7-0   | +7     |
| M'Gladbach vs FK Sarajevo (2014/2015)          | 7-0   | +7     |
| Debrecen vs Skonto Riga (2015/2016)            | 9-2   | +7     |

| highest-scoring                               | score | total goals |
| --------------------------------------------- | ----- | ----------- |
| Tre Penne vs Zrinjski Mostar (2010/2011)      | 2-9   | 11          |
| Debrecen vs Skonto Riga (2015/2016)           | 9-2   | 11          |
| NK Slaven Koprivnica vs FK Milano (2009/2010) | 8-2   | 10          |
| Maritimo vs Bangor City (2010/2011)           | 8-2   | 10          |
| NSI Runavik vs Hibernian (2018/2019)          | 4-6   | 10          |
| Motherwell vs KS Flamurtari Vlorë (2009/2010) | 8-1   | 9           |
| Werder Bremen vs Aktobe (2009/2010)           | 6-3   | 9           |
| PSV vs Zeta (2012/2013)                       | 9-0   | 9           |

| record                | champion edition     | record    | gf/ga | gd  |
| --------------------- | -------------------- | --------- | ----- | --- |
| most goals scored     | Sevilla 2013/2014    | 10W 5D 3L | 38/16 | 22  |
| fewest goals conceded | Ath Madrid 2017/2018 | 7W 1D 1L  | 20/4  | 16  |
| best goal difference  | Ath Madrid 2011/2012 | 14W 1D 1L | 35/10 | 25  |
| most wins             | Ath Madrid 2011/2012 | 14W 1D 1L | 35/10 | 25  |
| fewest losses         | Sevilla 2014/2015    | 9W 3D 0L  | 25/11 | 14  |

| unbeaten champions      | record | gf  | ga  |
| ----------------------- | ------ | --- | --- |
| Sevilla 2014/2015       | 9W 3D  | 25  | 11  |
| Chelsea 2018/2019       | 9W 2D  | 26  | 7   |
| Sevilla 2019/2020       | 6W 2D  | 13  | 4   |
| Villarreal 2020/2021    | 11W 4D | 28  | 9   |
| Ein Frankfurt 2021/2022 | 7W 6D  | 21  | 13  |

| closest finals | matchup                          | score |
| -------------- | -------------------------------- | ----- |
| 2013/2014      | Sevilla vs Benfica (pens)        | 0-0   |
| 2020/2021      | Villarreal vs Man United (pens)  | 1-1   |
| 2021/2022      | Ein Frankfurt vs Rangers (pens)  | 1-1   |
| 2022/2023      | Sevilla vs Roma (pens)           | 1-1   |
| 2009/2010      | Ath Madrid vs Fulham             | 2-1   |
| 2010/2011      | Porto vs Braga                   | 1-0   |
| 2012/2013      | Chelsea vs Benfica               | 1-2   |
| 2014/2015      | Sevilla vs Dnipro Dnipropetrovsk | 2-3   |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjQwMCIgdmlld0JveD0iMCAwIDcyMCA0MDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iNDAwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIxNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KTW9zdCB0aXRsZXMKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjMiIHkxPSIzMDkiIHgyPSI2MyIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3OSIgeTE9IjMwOSIgeDI9Ijc5IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijk1IiB5MT0iMzA5IiB4Mj0iOTUiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTEyIiB5MT0iMzA5IiB4Mj0iMTEyIiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEyOCIgeTE9IjMwOSIgeDI9IjEyOCIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNDQiIHkxPSIzMDkiIHgyPSIxNDQiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTYxIiB5MT0iMzA5IiB4Mj0iMTYxIiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE3NyIgeTE9IjMwOSIgeDI9IjE3NyIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxOTMiIHkxPSIzMDkiIHgyPSIxOTMiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjEwIiB5MT0iMzA5IiB4Mj0iMjEwIiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIyNiIgeTE9IjMwOSIgeDI9IjIyNiIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNDMiIHkxPSIzMDkiIHgyPSIyNDMiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjU5IiB5MT0iMzA5IiB4Mj0iMjU5IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI3NSIgeTE9IjMwOSIgeDI9IjI3NSIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyOTIiIHkxPSIzMDkiIHgyPSIyOTIiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzA4IiB5MT0iMzA5IiB4Mj0iMzA4IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMyNCIgeTE9IjMwOSIgeDI9IjMyNCIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNDEiIHkxPSIzMDkiIHgyPSIzNDEiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzU3IiB5MT0iMzA5IiB4Mj0iMzU3IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM3MyIgeTE9IjMwOSIgeDI9IjM3MyIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzOTAiIHkxPSIzMDkiIHgyPSIzOTAiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDA2IiB5MT0iMzA5IiB4Mj0iNDA2IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQyMiIgeTE9IjMwOSIgeDI9IjQyMiIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MzkiIHkxPSIzMDkiIHgyPSI0MzkiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDU1IiB5MT0iMzA5IiB4Mj0iNDU1IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ3MSIgeTE9IjMwOSIgeDI9IjQ3MSIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0ODgiIHkxPSIzMDkiIHgyPSI0ODgiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTA0IiB5MT0iMzA5IiB4Mj0iNTA0IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUyMCIgeTE9IjMwOSIgeDI9IjUyMCIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MzciIHkxPSIzMDkiIHgyPSI1MzciIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUzIiB5MT0iMzA5IiB4Mj0iNTUzIiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU3MCIgeTE9IjMwOSIgeDI9IjU3MCIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1ODYiIHkxPSIzMDkiIHgyPSI1ODYiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjAyIiB5MT0iMzA5IiB4Mj0iNjAyIiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYxOSIgeTE9IjMwOSIgeDI9IjYxOSIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MzUiIHkxPSIzMDkiIHgyPSI2MzUiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUxIiB5MT0iMzA5IiB4Mj0iNjUxIiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY2OCIgeTE9IjMwOSIgeDI9IjY2OCIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2ODQiIHkxPSIzMDkiIHgyPSI2ODQiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIzMDkiIHgyPSI3MDkiIHkyPSIzMDkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMzA1IiB4Mj0iNzA5IiB5Mj0iMzA1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjMwMCIgeDI9IjcwOSIgeTI9IjMwMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyOTYiIHgyPSI3MDkiIHkyPSIyOTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjkxIiB4Mj0iNzA5IiB5Mj0iMjkxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjI4NyIgeDI9IjcwOSIgeTI9IjI4NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyODIiIHgyPSI3MDkiIHkyPSIyODIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjc3IiB4Mj0iNzA5IiB5Mj0iMjc3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjI3MyIgeDI9IjcwOSIgeTI9IjI3MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyNjgiIHgyPSI3MDkiIHkyPSIyNjgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjY0IiB4Mj0iNzA5IiB5Mj0iMjY0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjI1OSIgeDI9IjcwOSIgeTI9IjI1OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyNTQiIHgyPSI3MDkiIHkyPSIyNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjUwIiB4Mj0iNzA5IiB5Mj0iMjUwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjI0NSIgeDI9IjcwOSIgeTI9IjI0NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyNDEiIHgyPSI3MDkiIHkyPSIyNDEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjM2IiB4Mj0iNzA5IiB5Mj0iMjM2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjIzMiIgeDI9IjcwOSIgeTI9IjIzMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyMjciIHgyPSI3MDkiIHkyPSIyMjciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjIyIiB4Mj0iNzA5IiB5Mj0iMjIyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjIxOCIgeDI9IjcwOSIgeTI9IjIxOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyMTMiIHgyPSI3MDkiIHkyPSIyMTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjA5IiB4Mj0iNzA5IiB5Mj0iMjA5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjIwNCIgeDI9IjcwOSIgeTI9IjIwNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxOTkiIHgyPSI3MDkiIHkyPSIxOTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTk1IiB4Mj0iNzA5IiB5Mj0iMTk1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjE5MCIgeDI9IjcwOSIgeTI9IjE5MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxODYiIHgyPSI3MDkiIHkyPSIxODYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTgxIiB4Mj0iNzA5IiB5Mj0iMTgxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjE3NyIgeDI9IjcwOSIgeTI9IjE3NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxNzIiIHgyPSI3MDkiIHkyPSIxNzIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTY3IiB4Mj0iNzA5IiB5Mj0iMTY3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjE2MyIgeDI9IjcwOSIgeTI9IjE2MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxNTgiIHgyPSI3MDkiIHkyPSIxNTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTU0IiB4Mj0iNzA5IiB5Mj0iMTU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjE0OSIgeDI9IjcwOSIgeTI9IjE0OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxNDQiIHgyPSI3MDkiIHkyPSIxNDQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTQwIiB4Mj0iNzA5IiB5Mj0iMTQwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjEzNSIgeDI9IjcwOSIgeTI9IjEzNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxMzEiIHgyPSI3MDkiIHkyPSIxMzEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTI2IiB4Mj0iNzA5IiB5Mj0iMTI2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjEyMiIgeDI9IjcwOSIgeTI9IjEyMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxMTciIHgyPSI3MDkiIHkyPSIxMTciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTEyIiB4Mj0iNzA5IiB5Mj0iMTEyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjEwOCIgeDI9IjcwOSIgeTI9IjEwOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxMDMiIHgyPSI3MDkiIHkyPSIxMDMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iOTkiIHgyPSI3MDkiIHkyPSI5OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSI5NCIgeDI9IjcwOSIgeTI9Ijk0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9Ijg5IiB4Mj0iNzA5IiB5Mj0iODkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iODUiIHgyPSI3MDkiIHkyPSI4NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSI4MCIgeDI9IjcwOSIgeTI9IjgwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9Ijc2IiB4Mj0iNzA5IiB5Mj0iNzYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iNzEiIHgyPSI3MDkiIHkyPSI3MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSI2NyIgeDI9IjcwOSIgeTI9IjY3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjYyIiB4Mj0iNzA5IiB5Mj0iNjIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iNTciIHgyPSI3MDkiIHkyPSI1NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSI1MyIgeDI9IjcwOSIgeTI9IjUzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjQ4IiB4Mj0iNzA5IiB5Mj0iNDgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iNDQiIHgyPSI3MDkiIHkyPSI0NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIzOSIgeDI9IjcwOSIgeTI9IjM5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjM0IiB4Mj0iNzA5IiB5Mj0iMzQiLz4KPHRleHQgeD0iMTAiIHk9IjE3MiIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgdHJhbnNmb3JtPSJyb3RhdGUoMjcwLCAxMCwgMTcyKSI+CnRpdGxlcwo8L3RleHQ+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI5NSIgeTE9IjMwOSIgeDI9Ijk1IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE3NyIgeTE9IjMwOSIgeDI9IjE3NyIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNTkiIHkxPSIzMDkiIHgyPSIyNTkiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzQxIiB5MT0iMzA5IiB4Mj0iMzQxIiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQyMiIgeTE9IjMwOSIgeDI9IjQyMiIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MDQiIHkxPSIzMDkiIHgyPSI1MDQiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTg2IiB5MT0iMzA5IiB4Mj0iNTg2IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY2OCIgeTE9IjMwOSIgeDI9IjY2OCIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjMwOSIgeDI9IjcwOSIgeTI9IjMwOSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyNjQiIHgyPSI3MDkiIHkyPSIyNjQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjE4IiB4Mj0iNzA5IiB5Mj0iMjE4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjE3MiIgeDI9IjcwOSIgeTI9IjE3MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxMjYiIHgyPSI3MDkiIHkyPSIxMjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iODAiIHgyPSI3MDkiIHkyPSI4MCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIzNCIgeDI9IjcwOSIgeTI9IjM0Ii8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1NCwzNCA1NCwzMDkgIi8+Cjx0ZXh0IHg9IjQ1IiB5PSIzMDkiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0OSwzMDkgNTQsMzA5ICIvPgo8dGV4dCB4PSI0NSIgeT0iMjY0IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoxLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDksMjY0IDU0LDI2NCAiLz4KPHRleHQgeD0iNDUiIHk9IjIxOCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMi4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjQ5LDIxOCA1NCwyMTggIi8+Cjx0ZXh0IHg9IjQ1IiB5PSIxNzIiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjMuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0OSwxNzIgNTQsMTcyICIvPgo8dGV4dCB4PSI0NSIgeT0iMTI2IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgo0LjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDksMTI2IDU0LDEyNiAiLz4KPHRleHQgeD0iNDUiIHk9IjgwIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgo1LjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDksODAgNTQsODAgIi8+Cjx0ZXh0IHg9IjQ1IiB5PSIzNCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KNi4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjQ5LDM0IDU0LDM0ICIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTUsMzEwIDcwOSwzMTAgIi8+Cjx0ZXh0IHg9Ijk1IiB5PSIzMjAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpTZXZpbGxhCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9Ijk1LDMxMCA5NSwzMTUgIi8+Cjx0ZXh0IHg9IjE3NyIgeT0iMzIwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KQXRoIE1hZHJpZAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIxNzcsMzEwIDE3NywzMTUgIi8+Cjx0ZXh0IHg9IjI1OSIgeT0iMzIwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KQ2hlbHNlYQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIyNTksMzEwIDI1OSwzMTUgIi8+Cjx0ZXh0IHg9IjM0MSIgeT0iMzIwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KQXN0b24gVmlsbGEKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMzQxLDMxMCAzNDEsMzE1ICIvPgo8dGV4dCB4PSI0MjIiIHk9IjMyMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkF0YWxhbnRhCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjQyMiwzMTAgNDIyLDMxNSAiLz4KPHRleHQgeD0iNTA0IiB5PSIzMjAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpFaW4gRnJhbmtmdXIKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTA0LDMxMCA1MDQsMzE1ICIvPgo8dGV4dCB4PSI1ODYiIHk9IjMyMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+Ck1hbiBVbml0ZWQKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTg2LDMxMCA1ODYsMzE1ICIvPgo8dGV4dCB4PSI2NjgiIHk9IjMyMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+ClBvcnRvCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY2OCwzMTAgNjY4LDMxNSAiLz4KPHJlY3QgeD0iNjciIHk9IjgwIiB3aWR0aD0iNTciIGhlaWdodD0iMjI5IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMTQ5IiB5PSIxNzIiIHdpZHRoPSI1NyIgaGVpZ2h0PSIxMzciIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIyMzAiIHk9IjIxOCIgd2lkdGg9IjU3IiBoZWlnaHQ9IjkxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMzEyIiB5PSIyNjQiIHdpZHRoPSI1NyIgaGVpZ2h0PSI0NSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjM5NCIgeT0iMjY0IiB3aWR0aD0iNTciIGhlaWdodD0iNDUiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI0NzYiIHk9IjI2NCIgd2lkdGg9IjU3IiBoZWlnaHQ9IjQ1IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNTU3IiB5PSIyNjQiIHdpZHRoPSI1NyIgaGVpZ2h0PSI0NSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjYzOSIgeT0iMjY0IiB3aWR0aD0iNTciIGhlaWdodD0iNDUiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8L3N2Zz4=)

```rust

let n_e = champ_stats.len();
let pts_max_e = champ_stats.iter().map(|c| c.2 - c.3).fold(1i64, |a, b| a.max(b)) as f64 * 1.1;
let figure2 = plotters::evcxr::evcxr_figure((760, 400), |root| {
    root.fill(&WHITE)?;
    let mut chart = ChartBuilder::on(&root)
        .caption("Champion's goal difference per edition", ("sans-serif", 18))
        .margin(10)
        .x_label_area_size(30)
        .y_label_area_size(45)
        .build_cartesian_2d(-0.5_f64..(n_e as f64 - 0.5), 0.0..pts_max_e)?;
    chart.configure_mesh().y_desc("goal diff").x_labels(0).draw()?;
    chart.draw_series(champ_stats.iter().enumerate().map(|(i, c)| {
        Circle::new((i as f64, (c.2 - c.3) as f64), 3, BLUE.filled())
    }))?;
    chart.draw_series(LineSeries::new(
        champ_stats.iter().enumerate().map(|(i, c)| (i as f64, (c.2 - c.3) as f64)),
        BLUE.stroke_width(1),
    ))?;
    Ok(())
});
figure2.evcxr_display();
```

```text
UEFA Europa League matches: 5646
finished matches: 5572 (2 duplicate fixtures dropped) | team-season entries: 2407
complete seasons: 14 (2009/2010 -> 2025/2026)
top scorers available for season year 1988 (StatsBomb coverage)
editions: 18
  1988/1989: 3 matches, champion-ish:  (final 2-1)
  2009/2010: 476 matches, champion-ish: Ath Madrid (final 2-1)
  2010/2011: 385 matches, champion-ish: Porto (final 1-0)
  2011/2012: 410 matches, champion-ish: Ath Madrid (final 3-0)
  2012/2013: 406 matches, champion-ish: Chelsea (final 1-2)
  2013/2014: 417 matches, champion-ish: Sevilla (final 0-0 pens)
  2014/2015: 409 matches, champion-ish: Sevilla (final 2-3)
  2015/2016: 403 matches, champion-ish: Sevilla (final 1-3)
  2016/2017: 420 matches, champion-ish: Man United (final 0-2)
  2017/2018: 401 matches, champion-ish: Ath Madrid (final 0-3)
  2018/2019: 423 matches, champion-ish: Chelsea (final 4-1)
  2019/2020: 415 matches, champion-ish: Sevilla (final 3-2)
  2020/2021: 205 matches, champion-ish: Villarreal (final 1-1 pens)
  2021/2022: 139 matches, champion-ish: Ein Frankfurt (final 1-1 pens)
  2022/2023: 141 matches, champion-ish: Sevilla (final 1-1 pens)
  2023/2024: 141 matches, champion-ish: Atalanta (final 3-0)
  2024/2025: 189 matches, champion-ish: Tottenham (final 1-0)
  2025/2026: 189 matches, champion-ish: Aston Villa (final 0-3)
unbeaten champions: 5
player-level coverage too sparse for a top-scorers table
```

| nation        | titles | most recent                                |
| ------------- | ------ | ------------------------------------------ |
| Sevilla       | 5      | 2022/2023, 2019/2020, 2015/2016, 2014/2015 |
| Ath Madrid    | 3      | 2017/2018, 2011/2012, 2009/2010            |
| Chelsea       | 2      | 2018/2019, 2012/2013                       |
| Aston Villa   | 1      | 2025/2026                                  |
| Atalanta      | 1      | 2023/2024                                  |
| Ein Frankfurt | 1      | 2021/2022                                  |
| Man United    | 1      | 2016/2017                                  |
| Porto         | 1      | 2010/2011                                  |

| edition                      | champion      | final      | tournament record | gf/ga |
| ---------------------------- | ------------- | ---------- | ----------------- | ----- |
| 1988/1989 (partial coverage) | —             | —          | 0W 0D 0L          | 0/0   |
| 2009/2010                    | Ath Madrid    | 2-1        | 3W 5D 1L          | 11/9  |
| 2010/2011                    | Porto         | 1-0        | 11W 0D 2L         | 34/12 |
| 2011/2012                    | Ath Madrid    | 3-0        | 14W 1D 1L         | 35/10 |
| 2012/2013                    | Chelsea       | 1-2        | 6W 1D 2L          | 17/10 |
| 2013/2014                    | Sevilla       | 0-0 (pens) | 10W 5D 3L         | 38/16 |
| 2014/2015                    | Sevilla       | 2-3        | 9W 3D 0L          | 25/11 |
| 2015/2016                    | Sevilla       | 1-3        | 5W 2D 2L          | 17/8  |
| 2016/2017                    | Man United    | 0-2        | 8W 3D 2L          | 19/8  |
| 2017/2018                    | Ath Madrid    | 0-3        | 7W 1D 1L          | 20/4  |
| 2018/2019                    | Chelsea       | 4-1        | 9W 2D 0L          | 26/7  |
| 2019/2020                    | Sevilla       | 3-2        | 6W 2D 0L          | 13/4  |
| 2020/2021                    | Villarreal    | 1-1 (pens) | 11W 4D 0L         | 28/9  |
| 2021/2022                    | Ein Frankfurt | 1-1 (pens) | 7W 6D 0L          | 21/13 |
| 2022/2023                    | Sevilla       | 1-1 (pens) | 4W 3D 2L          | 14/8  |
| 2023/2024                    | Atalanta      | 3-0        | 8W 4D 1L          | 25/8  |
| 2024/2025                    | Tottenham     | 1-0        | 10W 3D 2L         | 28/13 |
| 2025/2026                    | Aston Villa   | 0-3        | 13W 0D 2L         | 31/8  |

| biggest wins                                   | score | margin |
| ---------------------------------------------- | ----- | ------ |
| PSV vs Zeta (2012/2013)                        | 9-0   | +9     |
| Brøndby IF vs Juvenes/Dogana (2015/2016)       | 9-0   | +9     |
| Jagiellonia Bialystok vs FC Kruoja (2015/2016) | 8-0   | +8     |
| Motherwell vs KS Flamurtari Vlorë (2009/2010)  | 8-1   | +7     |
| Crvena Zvezda vs FK Ventspils (2011/2012)      | 7-0   | +7     |
| Metalurg Donetsk vs Celik (2012/2013)          | 7-0   | +7     |
| M'Gladbach vs FK Sarajevo (2014/2015)          | 7-0   | +7     |
| Debrecen vs Skonto Riga (2015/2016)            | 9-2   | +7     |

| highest-scoring                               | score | total goals |
| --------------------------------------------- | ----- | ----------- |
| Tre Penne vs Zrinjski Mostar (2010/2011)      | 2-9   | 11          |
| Debrecen vs Skonto Riga (2015/2016)           | 9-2   | 11          |
| NK Slaven Koprivnica vs FK Milano (2009/2010) | 8-2   | 10          |
| Maritimo vs Bangor City (2010/2011)           | 8-2   | 10          |
| NSI Runavik vs Hibernian (2018/2019)          | 4-6   | 10          |
| Motherwell vs KS Flamurtari Vlorë (2009/2010) | 8-1   | 9           |
| Werder Bremen vs Aktobe (2009/2010)           | 6-3   | 9           |
| PSV vs Zeta (2012/2013)                       | 9-0   | 9           |

| record                | champion edition     | record    | gf/ga | gd  |
| --------------------- | -------------------- | --------- | ----- | --- |
| most goals scored     | Sevilla 2013/2014    | 10W 5D 3L | 38/16 | 22  |
| fewest goals conceded | Ath Madrid 2017/2018 | 7W 1D 1L  | 20/4  | 16  |
| best goal difference  | Ath Madrid 2011/2012 | 14W 1D 1L | 35/10 | 25  |
| most wins             | Ath Madrid 2011/2012 | 14W 1D 1L | 35/10 | 25  |
| fewest losses         | Sevilla 2014/2015    | 9W 3D 0L  | 25/11 | 14  |

| unbeaten champions      | record | gf  | ga  |
| ----------------------- | ------ | --- | --- |
| Sevilla 2014/2015       | 9W 3D  | 25  | 11  |
| Chelsea 2018/2019       | 9W 2D  | 26  | 7   |
| Sevilla 2019/2020       | 6W 2D  | 13  | 4   |
| Villarreal 2020/2021    | 11W 4D | 28  | 9   |
| Ein Frankfurt 2021/2022 | 7W 6D  | 21  | 13  |

| closest finals | matchup                          | score |
| -------------- | -------------------------------- | ----- |
| 2013/2014      | Sevilla vs Benfica (pens)        | 0-0   |
| 2020/2021      | Villarreal vs Man United (pens)  | 1-1   |
| 2021/2022      | Ein Frankfurt vs Rangers (pens)  | 1-1   |
| 2022/2023      | Sevilla vs Roma (pens)           | 1-1   |
| 2009/2010      | Ath Madrid vs Fulham             | 2-1   |
| 2010/2011      | Porto vs Braga                   | 1-0   |
| 2012/2013      | Chelsea vs Benfica               | 1-2   |
| 2014/2015      | Sevilla vs Dnipro Dnipropetrovsk | 2-3   |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjQwMCIgdmlld0JveD0iMCAwIDcyMCA0MDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iNDAwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIxNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KTW9zdCB0aXRsZXMKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjMiIHkxPSIzMDkiIHgyPSI2MyIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3OSIgeTE9IjMwOSIgeDI9Ijc5IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijk1IiB5MT0iMzA5IiB4Mj0iOTUiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTEyIiB5MT0iMzA5IiB4Mj0iMTEyIiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjEyOCIgeTE9IjMwOSIgeDI9IjEyOCIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNDQiIHkxPSIzMDkiIHgyPSIxNDQiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTYxIiB5MT0iMzA5IiB4Mj0iMTYxIiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE3NyIgeTE9IjMwOSIgeDI9IjE3NyIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxOTMiIHkxPSIzMDkiIHgyPSIxOTMiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjEwIiB5MT0iMzA5IiB4Mj0iMjEwIiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIyNiIgeTE9IjMwOSIgeDI9IjIyNiIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNDMiIHkxPSIzMDkiIHgyPSIyNDMiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjU5IiB5MT0iMzA5IiB4Mj0iMjU5IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI3NSIgeTE9IjMwOSIgeDI9IjI3NSIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyOTIiIHkxPSIzMDkiIHgyPSIyOTIiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzA4IiB5MT0iMzA5IiB4Mj0iMzA4IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMyNCIgeTE9IjMwOSIgeDI9IjMyNCIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNDEiIHkxPSIzMDkiIHgyPSIzNDEiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzU3IiB5MT0iMzA5IiB4Mj0iMzU3IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM3MyIgeTE9IjMwOSIgeDI9IjM3MyIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzOTAiIHkxPSIzMDkiIHgyPSIzOTAiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDA2IiB5MT0iMzA5IiB4Mj0iNDA2IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQyMiIgeTE9IjMwOSIgeDI9IjQyMiIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MzkiIHkxPSIzMDkiIHgyPSI0MzkiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDU1IiB5MT0iMzA5IiB4Mj0iNDU1IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ3MSIgeTE9IjMwOSIgeDI9IjQ3MSIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0ODgiIHkxPSIzMDkiIHgyPSI0ODgiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTA0IiB5MT0iMzA5IiB4Mj0iNTA0IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUyMCIgeTE9IjMwOSIgeDI9IjUyMCIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MzciIHkxPSIzMDkiIHgyPSI1MzciIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUzIiB5MT0iMzA5IiB4Mj0iNTUzIiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU3MCIgeTE9IjMwOSIgeDI9IjU3MCIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1ODYiIHkxPSIzMDkiIHgyPSI1ODYiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjAyIiB5MT0iMzA5IiB4Mj0iNjAyIiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYxOSIgeTE9IjMwOSIgeDI9IjYxOSIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MzUiIHkxPSIzMDkiIHgyPSI2MzUiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUxIiB5MT0iMzA5IiB4Mj0iNjUxIiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY2OCIgeTE9IjMwOSIgeDI9IjY2OCIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2ODQiIHkxPSIzMDkiIHgyPSI2ODQiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIzMDkiIHgyPSI3MDkiIHkyPSIzMDkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMzA1IiB4Mj0iNzA5IiB5Mj0iMzA1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjMwMCIgeDI9IjcwOSIgeTI9IjMwMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyOTYiIHgyPSI3MDkiIHkyPSIyOTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjkxIiB4Mj0iNzA5IiB5Mj0iMjkxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjI4NyIgeDI9IjcwOSIgeTI9IjI4NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyODIiIHgyPSI3MDkiIHkyPSIyODIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjc3IiB4Mj0iNzA5IiB5Mj0iMjc3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjI3MyIgeDI9IjcwOSIgeTI9IjI3MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyNjgiIHgyPSI3MDkiIHkyPSIyNjgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjY0IiB4Mj0iNzA5IiB5Mj0iMjY0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjI1OSIgeDI9IjcwOSIgeTI9IjI1OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyNTQiIHgyPSI3MDkiIHkyPSIyNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjUwIiB4Mj0iNzA5IiB5Mj0iMjUwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjI0NSIgeDI9IjcwOSIgeTI9IjI0NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyNDEiIHgyPSI3MDkiIHkyPSIyNDEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjM2IiB4Mj0iNzA5IiB5Mj0iMjM2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjIzMiIgeDI9IjcwOSIgeTI9IjIzMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyMjciIHgyPSI3MDkiIHkyPSIyMjciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjIyIiB4Mj0iNzA5IiB5Mj0iMjIyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjIxOCIgeDI9IjcwOSIgeTI9IjIxOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyMTMiIHgyPSI3MDkiIHkyPSIyMTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjA5IiB4Mj0iNzA5IiB5Mj0iMjA5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjIwNCIgeDI9IjcwOSIgeTI9IjIwNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxOTkiIHgyPSI3MDkiIHkyPSIxOTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTk1IiB4Mj0iNzA5IiB5Mj0iMTk1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjE5MCIgeDI9IjcwOSIgeTI9IjE5MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxODYiIHgyPSI3MDkiIHkyPSIxODYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTgxIiB4Mj0iNzA5IiB5Mj0iMTgxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjE3NyIgeDI9IjcwOSIgeTI9IjE3NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxNzIiIHgyPSI3MDkiIHkyPSIxNzIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTY3IiB4Mj0iNzA5IiB5Mj0iMTY3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjE2MyIgeDI9IjcwOSIgeTI9IjE2MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxNTgiIHgyPSI3MDkiIHkyPSIxNTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTU0IiB4Mj0iNzA5IiB5Mj0iMTU0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjE0OSIgeDI9IjcwOSIgeTI9IjE0OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxNDQiIHgyPSI3MDkiIHkyPSIxNDQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTQwIiB4Mj0iNzA5IiB5Mj0iMTQwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjEzNSIgeDI9IjcwOSIgeTI9IjEzNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxMzEiIHgyPSI3MDkiIHkyPSIxMzEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTI2IiB4Mj0iNzA5IiB5Mj0iMTI2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjEyMiIgeDI9IjcwOSIgeTI9IjEyMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxMTciIHgyPSI3MDkiIHkyPSIxMTciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTEyIiB4Mj0iNzA5IiB5Mj0iMTEyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjEwOCIgeDI9IjcwOSIgeTI9IjEwOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxMDMiIHgyPSI3MDkiIHkyPSIxMDMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iOTkiIHgyPSI3MDkiIHkyPSI5OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSI5NCIgeDI9IjcwOSIgeTI9Ijk0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9Ijg5IiB4Mj0iNzA5IiB5Mj0iODkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iODUiIHgyPSI3MDkiIHkyPSI4NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSI4MCIgeDI9IjcwOSIgeTI9IjgwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9Ijc2IiB4Mj0iNzA5IiB5Mj0iNzYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iNzEiIHgyPSI3MDkiIHkyPSI3MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSI2NyIgeDI9IjcwOSIgeTI9IjY3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjYyIiB4Mj0iNzA5IiB5Mj0iNjIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iNTciIHgyPSI3MDkiIHkyPSI1NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSI1MyIgeDI9IjcwOSIgeTI9IjUzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjQ4IiB4Mj0iNzA5IiB5Mj0iNDgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iNDQiIHgyPSI3MDkiIHkyPSI0NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIzOSIgeDI9IjcwOSIgeTI9IjM5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjM0IiB4Mj0iNzA5IiB5Mj0iMzQiLz4KPHRleHQgeD0iMTAiIHk9IjE3MiIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgdHJhbnNmb3JtPSJyb3RhdGUoMjcwLCAxMCwgMTcyKSI+CnRpdGxlcwo8L3RleHQ+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI5NSIgeTE9IjMwOSIgeDI9Ijk1IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE3NyIgeTE9IjMwOSIgeDI9IjE3NyIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNTkiIHkxPSIzMDkiIHgyPSIyNTkiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzQxIiB5MT0iMzA5IiB4Mj0iMzQxIiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQyMiIgeTE9IjMwOSIgeDI9IjQyMiIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MDQiIHkxPSIzMDkiIHgyPSI1MDQiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTg2IiB5MT0iMzA5IiB4Mj0iNTg2IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY2OCIgeTE9IjMwOSIgeDI9IjY2OCIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjMwOSIgeDI9IjcwOSIgeTI9IjMwOSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyNjQiIHgyPSI3MDkiIHkyPSIyNjQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjE4IiB4Mj0iNzA5IiB5Mj0iMjE4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjE3MiIgeDI9IjcwOSIgeTI9IjE3MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxMjYiIHgyPSI3MDkiIHkyPSIxMjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iODAiIHgyPSI3MDkiIHkyPSI4MCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIzNCIgeDI9IjcwOSIgeTI9IjM0Ii8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1NCwzNCA1NCwzMDkgIi8+Cjx0ZXh0IHg9IjQ1IiB5PSIzMDkiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0OSwzMDkgNTQsMzA5ICIvPgo8dGV4dCB4PSI0NSIgeT0iMjY0IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoxLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDksMjY0IDU0LDI2NCAiLz4KPHRleHQgeD0iNDUiIHk9IjIxOCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMi4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjQ5LDIxOCA1NCwyMTggIi8+Cjx0ZXh0IHg9IjQ1IiB5PSIxNzIiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjMuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0OSwxNzIgNTQsMTcyICIvPgo8dGV4dCB4PSI0NSIgeT0iMTI2IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgo0LjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDksMTI2IDU0LDEyNiAiLz4KPHRleHQgeD0iNDUiIHk9IjgwIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgo1LjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDksODAgNTQsODAgIi8+Cjx0ZXh0IHg9IjQ1IiB5PSIzNCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KNi4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjQ5LDM0IDU0LDM0ICIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTUsMzEwIDcwOSwzMTAgIi8+Cjx0ZXh0IHg9Ijk1IiB5PSIzMjAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpTZXZpbGxhCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9Ijk1LDMxMCA5NSwzMTUgIi8+Cjx0ZXh0IHg9IjE3NyIgeT0iMzIwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KQXRoIE1hZHJpZAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIxNzcsMzEwIDE3NywzMTUgIi8+Cjx0ZXh0IHg9IjI1OSIgeT0iMzIwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KQ2hlbHNlYQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIyNTksMzEwIDI1OSwzMTUgIi8+Cjx0ZXh0IHg9IjM0MSIgeT0iMzIwIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KQXN0b24gVmlsbGEKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMzQxLDMxMCAzNDEsMzE1ICIvPgo8dGV4dCB4PSI0MjIiIHk9IjMyMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkF0YWxhbnRhCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjQyMiwzMTAgNDIyLDMxNSAiLz4KPHRleHQgeD0iNTA0IiB5PSIzMjAiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpFaW4gRnJhbmtmdXIKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTA0LDMxMCA1MDQsMzE1ICIvPgo8dGV4dCB4PSI1ODYiIHk9IjMyMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+Ck1hbiBVbml0ZWQKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTg2LDMxMCA1ODYsMzE1ICIvPgo8dGV4dCB4PSI2NjgiIHk9IjMyMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+ClBvcnRvCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY2OCwzMTAgNjY4LDMxNSAiLz4KPHJlY3QgeD0iNjciIHk9IjgwIiB3aWR0aD0iNTciIGhlaWdodD0iMjI5IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMTQ5IiB5PSIxNzIiIHdpZHRoPSI1NyIgaGVpZ2h0PSIxMzciIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIyMzAiIHk9IjIxOCIgd2lkdGg9IjU3IiBoZWlnaHQ9IjkxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMzEyIiB5PSIyNjQiIHdpZHRoPSI1NyIgaGVpZ2h0PSI0NSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjM5NCIgeT0iMjY0IiB3aWR0aD0iNTciIGhlaWdodD0iNDUiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI0NzYiIHk9IjI2NCIgd2lkdGg9IjU3IiBoZWlnaHQ9IjQ1IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNTU3IiB5PSIyNjQiIHdpZHRoPSI1NyIgaGVpZ2h0PSI0NSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjYzOSIgeT0iMjY0IiB3aWR0aD0iNTciIGhlaWdodD0iNDUiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8L3N2Zz4=)

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzYwIiBoZWlnaHQ9IjQwMCIgdmlld0JveD0iMCAwIDc2MCA0MDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3NjAiIGhlaWdodD0iNDAwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzgwIiB5PSIxNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KQ2hhbXBpb24mYXBvcztzIGdvYWwgZGlmZmVyZW5jZSBwZXIgZWRpdGlvbgo8L3RleHQ+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjM1OSIgeDI9Ijc0OSIgeTI9IjM1OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIzNTQiIHgyPSI3NDkiIHkyPSIzNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMzQ4IiB4Mj0iNzQ5IiB5Mj0iMzQ4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjM0MiIgeDI9Ijc0OSIgeTI9IjM0MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIzMzYiIHgyPSI3NDkiIHkyPSIzMzYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMzMwIiB4Mj0iNzQ5IiB5Mj0iMzMwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjMyNCIgeDI9Ijc0OSIgeTI9IjMyNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIzMTgiIHgyPSI3NDkiIHkyPSIzMTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMzEyIiB4Mj0iNzQ5IiB5Mj0iMzEyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjMwNiIgeDI9Ijc0OSIgeTI9IjMwNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIzMDAiIHgyPSI3NDkiIHkyPSIzMDAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjk0IiB4Mj0iNzQ5IiB5Mj0iMjk0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjI4OSIgeDI9Ijc0OSIgeTI9IjI4OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyODMiIHgyPSI3NDkiIHkyPSIyODMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjc3IiB4Mj0iNzQ5IiB5Mj0iMjc3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjI3MSIgeDI9Ijc0OSIgeTI9IjI3MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyNjUiIHgyPSI3NDkiIHkyPSIyNjUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjU5IiB4Mj0iNzQ5IiB5Mj0iMjU5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjI1MyIgeDI9Ijc0OSIgeTI9IjI1MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyNDciIHgyPSI3NDkiIHkyPSIyNDciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjQxIiB4Mj0iNzQ5IiB5Mj0iMjQxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjIzNSIgeDI9Ijc0OSIgeTI9IjIzNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyMjkiIHgyPSI3NDkiIHkyPSIyMjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjI0IiB4Mj0iNzQ5IiB5Mj0iMjI0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjIxOCIgeDI9Ijc0OSIgeTI9IjIxOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyMTIiIHgyPSI3NDkiIHkyPSIyMTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjA2IiB4Mj0iNzQ5IiB5Mj0iMjA2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjIwMCIgeDI9Ijc0OSIgeTI9IjIwMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxOTQiIHgyPSI3NDkiIHkyPSIxOTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTg4IiB4Mj0iNzQ5IiB5Mj0iMTg4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjE4MiIgeDI9Ijc0OSIgeTI9IjE4MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxNzYiIHgyPSI3NDkiIHkyPSIxNzYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTcwIiB4Mj0iNzQ5IiB5Mj0iMTcwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjE2NCIgeDI9Ijc0OSIgeTI9IjE2NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxNTkiIHgyPSI3NDkiIHkyPSIxNTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTUzIiB4Mj0iNzQ5IiB5Mj0iMTUzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjE0NyIgeDI9Ijc0OSIgeTI9IjE0NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxNDEiIHgyPSI3NDkiIHkyPSIxNDEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTM1IiB4Mj0iNzQ5IiB5Mj0iMTM1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjEyOSIgeDI9Ijc0OSIgeTI9IjEyOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxMjMiIHgyPSI3NDkiIHkyPSIxMjMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTE3IiB4Mj0iNzQ5IiB5Mj0iMTE3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjExMSIgeDI9Ijc0OSIgeTI9IjExMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxMDUiIHgyPSI3NDkiIHkyPSIxMDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iOTkiIHgyPSI3NDkiIHkyPSI5OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSI5NCIgeDI9Ijc0OSIgeTI9Ijk0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9Ijg4IiB4Mj0iNzQ5IiB5Mj0iODgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iODIiIHgyPSI3NDkiIHkyPSI4MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSI3NiIgeDI9Ijc0OSIgeTI9Ijc2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjcwIiB4Mj0iNzQ5IiB5Mj0iNzAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iNjQiIHgyPSI3NDkiIHkyPSI2NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSI1OCIgeDI9Ijc0OSIgeTI9IjU4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjUyIiB4Mj0iNzQ5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iNDYiIHgyPSI3NDkiIHkyPSI0NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSI0MCIgeDI9Ijc0OSIgeTI9IjQwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjM0IiB4Mj0iNzQ5IiB5Mj0iMzQiLz4KPHRleHQgeD0iMTAiIHk9IjE5NyIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCIgdHJhbnNmb3JtPSJyb3RhdGUoMjcwLCAxMCwgMTk3KSI+CmdvYWwgZGlmZgo8L3RleHQ+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjM1OSIgeDI9Ijc0OSIgeTI9IjM1OSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIzMDAiIHgyPSI3NDkiIHkyPSIzMDAiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjQxIiB4Mj0iNzQ5IiB5Mj0iMjQxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjE4MiIgeDI9Ijc0OSIgeTI9IjE4MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxMjMiIHgyPSI3NDkiIHkyPSIxMjMiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iNjQiIHgyPSI3NDkiIHkyPSI2NCIvPgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTQsMzQgNTQsMzU5ICIvPgo8dGV4dCB4PSI0NSIgeT0iMzU5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDksMzU5IDU0LDM1OSAiLz4KPHRleHQgeD0iNDUiIHk9IjMwMCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KNS4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjQ5LDMwMCA1NCwzMDAgIi8+Cjx0ZXh0IHg9IjQ1IiB5PSIyNDEiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEwLjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDksMjQxIDU0LDI0MSAiLz4KPHRleHQgeD0iNDUiIHk9IjE4MiIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMTUuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0OSwxODIgNTQsMTgyICIvPgo8dGV4dCB4PSI0NSIgeT0iMTIzIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoyMC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjQ5LDEyMyA1NCwxMjMgIi8+Cjx0ZXh0IHg9IjQ1IiB5PSI2NCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjUuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0OSw2NCA1NCw2NCAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU1LDM2MCA3NDksMzYwICIvPgo8Y2lyY2xlIGN4PSI3NSIgY3k9IjMzNiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMTE2IiBjeT0iOTkiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjE1NyIgY3k9IjY0IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIxOTciIGN5PSIyNzciIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjIzOCIgY3k9Ijk5IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSIyNzkiIGN5PSIxOTQiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjMyMCIgY3k9IjI1MyIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iMzYxIiBjeT0iMjI5IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI0MDIiIGN5PSIxNzAiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjQ0MiIgY3k9IjEzNSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNDgzIiBjeT0iMjUzIiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI1MjQiIGN5PSIxMzUiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjU2NSIgY3k9IjI2NSIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNjA2IiBjeT0iMjg5IiByPSIzIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIvPgo8Y2lyY2xlIGN4PSI2NDYiIGN5PSIxNTkiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjY4NyIgY3k9IjE4MiIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPGNpcmNsZSBjeD0iNzI4IiBjeT0iODgiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwRkYiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI3NSwzMzYgMTE2LDk5IDE1Nyw2NCAxOTcsMjc3IDIzOCw5OSAyNzksMTk0IDMyMCwyNTMgMzYxLDIyOSA0MDIsMTcwIDQ0MiwxMzUgNDgzLDI1MyA1MjQsMTM1IDU2NSwyNjUgNjA2LDI4OSA2NDYsMTU5IDY4NywxODIgNzI4LDg4ICIvPgo8L3N2Zz4=)

## Discussion

17 completed editions (2009/10 → 2025/26) — every edition's champion is the team
that won the final (the competition's last match each season).

- **Sevilla are the Europa League's kings**: 5 titles (2015, 2016, 2020, 2023,
  plus the competition's first under this branding in 2014) — more than any
  other club. Atlético Madrid (3) and Chelsea (2) follow.
- **The specialist factory**: after Sevilla, six different clubs have won
  exactly once — Porto, Man United, Eintracht Frankfurt, Villarreal, Atalanta
  and Aston Villa — proof this is the tournament where outsiders actually lift
  trophies.
- **Unbeaten champions**: five editions were won without defeat — Sevilla twice
  (2015, 2020), Chelsea 2019, and Villarreal 2021 (who won the final on
  penalties after going unbeaten all tournament).
- **Best champion season**: Atlético 2011/12 went 14W-1D-1L (35/10) — the best
  record and goal difference of any UEL champion.
- **Biggest wins**: PSV 9–0 Zeta and Brøndby 9–0 Juvenes/Dogana —
  qualifying-stage blowouts against minnows.
- **Four of the eight closest finals went to penalties**, including Sevilla's
  2014, 2023 and Villarreal's 2021 shootout wins.

_Source: ESPN import via `dev.db`; player-level stats too sparse for a
top-scorers table._

**Limitations.** Records reflect only the matches present in the database;
coverage varies by competition and era, so 'records' are archive records, not
all-time official marks.

## Conclusion

Four of the eight closest finals went to penalties. Together these results
answer the research question posed in the Introduction and quantify the pattern
across the full match archive. The notebook provides a fully reproducible
pipeline from raw CSV extracts to published figures.
