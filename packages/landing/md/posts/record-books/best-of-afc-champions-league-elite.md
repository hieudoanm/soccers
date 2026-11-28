---
title: 'Best of the AFC Champions League Elite: a record book'
description: |
  'Al Ahli's back-to-back titles and the new era of Asian club football, from the ESPN import.'
author: 'hieudoan'
date: '2026-11-26T01:30'
order: 34
tags: ['football', 'analysis', 'records', 'mars', 'sqlite']
---

# Best of the AFC Champions League Elite: a record book

## Abstract

This study examines the AFC Champions League Elite record book using the full
match archive drawn from the Soccers football database. Al Ahli 2024/25 was the
most dominant season. All computation runs in Rust inside a `.mars` notebook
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

A record book of the **AFC Champions League Elite** — continental club
competition champions, finals and records computed from `data/matches_full.csv`.

The Elite rebrand started in 2024/25 — three seasons covered; 2026/27 is in
progress and excluded. (The old AFC Champions League is a different competition
and is not included.)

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
    .filter(col("league").eq(lit("AFC Champions League Elite")))
    .collect()
    .expect("filter failed");

// seasons excluded as mislabeled data (e.g. another league's fixtures)
let drop_seasons: &[&str] = &["2026/2027"];

println!("AFC Champions League Elite matches: {}", df.height());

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
AFC Champions League Elite matches: 306
finished matches: 227 (0 duplicate fixtures dropped) | team-season entries: 48
complete seasons: 0 ( -> )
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
    .filter(col("league").eq(lit("AFC Champions League Elite")))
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
AFC Champions League Elite matches: 306
finished matches: 227 (0 duplicate fixtures dropped) | team-season entries: 48
complete seasons: 0 ( -> )
no player-level scorer data for this competition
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
    let pens_winners: &[(&str, &str)] = &[];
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
AFC Champions League Elite matches: 306
finished matches: 227 (0 duplicate fixtures dropped) | team-season entries: 48
complete seasons: 0 ( -> )
no player-level scorer data for this competition
editions: 2
  2024/2025: 112 matches, champion-ish: Al Ahli (final 2-0)
  2025/2026: 115 matches, champion-ish: Al Ahli (final 1-0)
```

| nation  | titles | most recent          |
| ------- | ------ | -------------------- |
| Al Ahli | 2      | 2025/2026, 2024/2025 |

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
AFC Champions League Elite matches: 306
finished matches: 227 (0 duplicate fixtures dropped) | team-season entries: 48
complete seasons: 0 ( -> )
no player-level scorer data for this competition
editions: 2
  2024/2025: 112 matches, champion-ish: Al Ahli (final 2-0)
  2025/2026: 115 matches, champion-ish: Al Ahli (final 1-0)
```

| nation  | titles | most recent          |
| ------- | ------ | -------------------- |
| Al Ahli | 2      | 2025/2026, 2024/2025 |

| edition   | champion | final | tournament record | gf/ga |
| --------- | -------- | ----- | ----------------- | ----- |
| 2024/2025 | Al Ahli  | 2-0   | 12W 1D 0L         | 34/10 |
| 2025/2026 | Al Ahli  | 1-0   | 9W 2D 1L          | 27/11 |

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
AFC Champions League Elite matches: 306
finished matches: 227 (0 duplicate fixtures dropped) | team-season entries: 48
complete seasons: 0 ( -> )
no player-level scorer data for this competition
editions: 2
  2024/2025: 112 matches, champion-ish: Al Ahli (final 2-0)
  2025/2026: 115 matches, champion-ish: Al Ahli (final 1-0)
```

| nation  | titles | most recent          |
| ------- | ------ | -------------------- |
| Al Ahli | 2      | 2025/2026, 2024/2025 |

| edition   | champion | final | tournament record | gf/ga |
| --------- | -------- | ----- | ----------------- | ----- |
| 2024/2025 | Al Ahli  | 2-0   | 12W 1D 0L         | 34/10 |
| 2025/2026 | Al Ahli  | 1-0   | 9W 2D 1L          | 27/11 |

| biggest wins                                      | score | margin |
| ------------------------------------------------- | ----- | ------ |
| Al Hilal vs Gwangju FC (2024/2025)                | 7-0   | +7     |
| Al Ittihad vs Al-Gharafa (2025/2026)              | 7-0   | +7     |
| Al Hilal vs Al-Shorta SC (2024/2025)              | 5-0   | +5     |
| Yokohama F. Marinos vs Buriram United (2024/2025) | 5-0   | +5     |
| Gwangju FC vs Yokohama F. Marinos (2024/2025)     | 7-3   | +4     |
| Yokohama F. Marinos vs Ulsan HD (2024/2025)       | 4-0   | +4     |
| Al Ahli vs Al-Shorta SC (2024/2025)               | 5-1   | +4     |
| Al Nassr vs Al Ain (2024/2025)                    | 5-1   | +4     |

```rust

let score_rows: Vec<Vec<String>> = totals.iter().take(8)
    .map(|(t, s, hg, ag, h, a)| vec![format!("{} vs {} ({})", h, a, s), format!("{}-{}", hg, ag), t.to_string()])
    .collect();
mars_table(&["highest-scoring", "score", "total goals"], &score_rows);
```

```text
AFC Champions League Elite matches: 306
finished matches: 227 (0 duplicate fixtures dropped) | team-season entries: 48
complete seasons: 0 ( -> )
no player-level scorer data for this competition
editions: 2
  2024/2025: 112 matches, champion-ish: Al Ahli (final 2-0)
  2025/2026: 115 matches, champion-ish: Al Ahli (final 1-0)
```

| nation  | titles | most recent          |
| ------- | ------ | -------------------- |
| Al Ahli | 2      | 2025/2026, 2024/2025 |

| edition   | champion | final | tournament record | gf/ga |
| --------- | -------- | ----- | ----------------- | ----- |
| 2024/2025 | Al Ahli  | 2-0   | 12W 1D 0L         | 34/10 |
| 2025/2026 | Al Ahli  | 1-0   | 9W 2D 1L          | 27/11 |

| biggest wins                                      | score | margin |
| ------------------------------------------------- | ----- | ------ |
| Al Hilal vs Gwangju FC (2024/2025)                | 7-0   | +7     |
| Al Ittihad vs Al-Gharafa (2025/2026)              | 7-0   | +7     |
| Al Hilal vs Al-Shorta SC (2024/2025)              | 5-0   | +5     |
| Yokohama F. Marinos vs Buriram United (2024/2025) | 5-0   | +5     |
| Gwangju FC vs Yokohama F. Marinos (2024/2025)     | 7-3   | +4     |
| Yokohama F. Marinos vs Ulsan HD (2024/2025)       | 4-0   | +4     |
| Al Ahli vs Al-Shorta SC (2024/2025)               | 5-1   | +4     |
| Al Nassr vs Al Ain (2024/2025)                    | 5-1   | +4     |

| highest-scoring                                   | score | total goals |
| ------------------------------------------------- | ----- | ----------- |
| Gwangju FC vs Yokohama F. Marinos (2024/2025)     | 7-3   | 10          |
| Al Ain vs Al Hilal (2024/2025)                    | 4-5   | 9           |
| Johor Darul Ta'zim vs Pohang Steelers (2024/2025) | 5-2   | 7           |
| Al Hilal vs Gwangju FC (2024/2025)                | 7-0   | 7           |
| Sharjah vs Al-Gharafa (2025/2026)                 | 4-3   | 7           |
| Gangwon FC vs Vissel Kobe (2025/2026)             | 4-3   | 7           |
| Al Ittihad vs Al-Gharafa (2025/2026)              | 7-0   | 7           |
| Al Ahli vs Shabab Al Ahli (2025/2026)             | 4-3   | 7           |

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
AFC Champions League Elite matches: 306
finished matches: 227 (0 duplicate fixtures dropped) | team-season entries: 48
complete seasons: 0 ( -> )
no player-level scorer data for this competition
editions: 2
  2024/2025: 112 matches, champion-ish: Al Ahli (final 2-0)
  2025/2026: 115 matches, champion-ish: Al Ahli (final 1-0)
```

| nation  | titles | most recent          |
| ------- | ------ | -------------------- |
| Al Ahli | 2      | 2025/2026, 2024/2025 |

| edition   | champion | final | tournament record | gf/ga |
| --------- | -------- | ----- | ----------------- | ----- |
| 2024/2025 | Al Ahli  | 2-0   | 12W 1D 0L         | 34/10 |
| 2025/2026 | Al Ahli  | 1-0   | 9W 2D 1L          | 27/11 |

| biggest wins                                      | score | margin |
| ------------------------------------------------- | ----- | ------ |
| Al Hilal vs Gwangju FC (2024/2025)                | 7-0   | +7     |
| Al Ittihad vs Al-Gharafa (2025/2026)              | 7-0   | +7     |
| Al Hilal vs Al-Shorta SC (2024/2025)              | 5-0   | +5     |
| Yokohama F. Marinos vs Buriram United (2024/2025) | 5-0   | +5     |
| Gwangju FC vs Yokohama F. Marinos (2024/2025)     | 7-3   | +4     |
| Yokohama F. Marinos vs Ulsan HD (2024/2025)       | 4-0   | +4     |
| Al Ahli vs Al-Shorta SC (2024/2025)               | 5-1   | +4     |
| Al Nassr vs Al Ain (2024/2025)                    | 5-1   | +4     |

| highest-scoring                                   | score | total goals |
| ------------------------------------------------- | ----- | ----------- |
| Gwangju FC vs Yokohama F. Marinos (2024/2025)     | 7-3   | 10          |
| Al Ain vs Al Hilal (2024/2025)                    | 4-5   | 9           |
| Johor Darul Ta'zim vs Pohang Steelers (2024/2025) | 5-2   | 7           |
| Al Hilal vs Gwangju FC (2024/2025)                | 7-0   | 7           |
| Sharjah vs Al-Gharafa (2025/2026)                 | 4-3   | 7           |
| Gangwon FC vs Vissel Kobe (2025/2026)             | 4-3   | 7           |
| Al Ittihad vs Al-Gharafa (2025/2026)              | 7-0   | 7           |
| Al Ahli vs Shabab Al Ahli (2025/2026)             | 4-3   | 7           |

| record                | champion edition  | record    | gf/ga | gd  |
| --------------------- | ----------------- | --------- | ----- | --- |
| most goals scored     | Al Ahli 2024/2025 | 12W 1D 0L | 34/10 | 24  |
| fewest goals conceded | Al Ahli 2024/2025 | 12W 1D 0L | 34/10 | 24  |
| best goal difference  | Al Ahli 2024/2025 | 12W 1D 0L | 34/10 | 24  |
| most wins             | Al Ahli 2024/2025 | 12W 1D 0L | 34/10 | 24  |
| fewest losses         | Al Ahli 2024/2025 | 12W 1D 0L | 34/10 | 24  |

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
AFC Champions League Elite matches: 306
finished matches: 227 (0 duplicate fixtures dropped) | team-season entries: 48
complete seasons: 0 ( -> )
no player-level scorer data for this competition
editions: 2
  2024/2025: 112 matches, champion-ish: Al Ahli (final 2-0)
  2025/2026: 115 matches, champion-ish: Al Ahli (final 1-0)
```

| nation  | titles | most recent          |
| ------- | ------ | -------------------- |
| Al Ahli | 2      | 2025/2026, 2024/2025 |

| edition   | champion | final | tournament record | gf/ga |
| --------- | -------- | ----- | ----------------- | ----- |
| 2024/2025 | Al Ahli  | 2-0   | 12W 1D 0L         | 34/10 |
| 2025/2026 | Al Ahli  | 1-0   | 9W 2D 1L          | 27/11 |

| biggest wins                                      | score | margin |
| ------------------------------------------------- | ----- | ------ |
| Al Hilal vs Gwangju FC (2024/2025)                | 7-0   | +7     |
| Al Ittihad vs Al-Gharafa (2025/2026)              | 7-0   | +7     |
| Al Hilal vs Al-Shorta SC (2024/2025)              | 5-0   | +5     |
| Yokohama F. Marinos vs Buriram United (2024/2025) | 5-0   | +5     |
| Gwangju FC vs Yokohama F. Marinos (2024/2025)     | 7-3   | +4     |
| Yokohama F. Marinos vs Ulsan HD (2024/2025)       | 4-0   | +4     |
| Al Ahli vs Al-Shorta SC (2024/2025)               | 5-1   | +4     |
| Al Nassr vs Al Ain (2024/2025)                    | 5-1   | +4     |

| highest-scoring                                   | score | total goals |
| ------------------------------------------------- | ----- | ----------- |
| Gwangju FC vs Yokohama F. Marinos (2024/2025)     | 7-3   | 10          |
| Al Ain vs Al Hilal (2024/2025)                    | 4-5   | 9           |
| Johor Darul Ta'zim vs Pohang Steelers (2024/2025) | 5-2   | 7           |
| Al Hilal vs Gwangju FC (2024/2025)                | 7-0   | 7           |
| Sharjah vs Al-Gharafa (2025/2026)                 | 4-3   | 7           |
| Gangwon FC vs Vissel Kobe (2025/2026)             | 4-3   | 7           |
| Al Ittihad vs Al-Gharafa (2025/2026)              | 7-0   | 7           |
| Al Ahli vs Shabab Al Ahli (2025/2026)             | 4-3   | 7           |

| record                | champion edition  | record    | gf/ga | gd  |
| --------------------- | ----------------- | --------- | ----- | --- |
| most goals scored     | Al Ahli 2024/2025 | 12W 1D 0L | 34/10 | 24  |
| fewest goals conceded | Al Ahli 2024/2025 | 12W 1D 0L | 34/10 | 24  |
| best goal difference  | Al Ahli 2024/2025 | 12W 1D 0L | 34/10 | 24  |
| most wins             | Al Ahli 2024/2025 | 12W 1D 0L | 34/10 | 24  |
| fewest losses         | Al Ahli 2024/2025 | 12W 1D 0L | 34/10 | 24  |

| unbeaten champions | record | gf  | ga  |
| ------------------ | ------ | --- | --- |
| Al Ahli 2024/2025  | 12W 1D | 34  | 10  |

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
AFC Champions League Elite matches: 306
finished matches: 227 (0 duplicate fixtures dropped) | team-season entries: 48
complete seasons: 0 ( -> )
no player-level scorer data for this competition
editions: 2
  2024/2025: 112 matches, champion-ish: Al Ahli (final 2-0)
  2025/2026: 115 matches, champion-ish: Al Ahli (final 1-0)
unbeaten champions: 1
```

| nation  | titles | most recent          |
| ------- | ------ | -------------------- |
| Al Ahli | 2      | 2025/2026, 2024/2025 |

| edition   | champion | final | tournament record | gf/ga |
| --------- | -------- | ----- | ----------------- | ----- |
| 2024/2025 | Al Ahli  | 2-0   | 12W 1D 0L         | 34/10 |
| 2025/2026 | Al Ahli  | 1-0   | 9W 2D 1L          | 27/11 |

| biggest wins                                      | score | margin |
| ------------------------------------------------- | ----- | ------ |
| Al Hilal vs Gwangju FC (2024/2025)                | 7-0   | +7     |
| Al Ittihad vs Al-Gharafa (2025/2026)              | 7-0   | +7     |
| Al Hilal vs Al-Shorta SC (2024/2025)              | 5-0   | +5     |
| Yokohama F. Marinos vs Buriram United (2024/2025) | 5-0   | +5     |
| Gwangju FC vs Yokohama F. Marinos (2024/2025)     | 7-3   | +4     |
| Yokohama F. Marinos vs Ulsan HD (2024/2025)       | 4-0   | +4     |
| Al Ahli vs Al-Shorta SC (2024/2025)               | 5-1   | +4     |
| Al Nassr vs Al Ain (2024/2025)                    | 5-1   | +4     |

| highest-scoring                                   | score | total goals |
| ------------------------------------------------- | ----- | ----------- |
| Gwangju FC vs Yokohama F. Marinos (2024/2025)     | 7-3   | 10          |
| Al Ain vs Al Hilal (2024/2025)                    | 4-5   | 9           |
| Johor Darul Ta'zim vs Pohang Steelers (2024/2025) | 5-2   | 7           |
| Al Hilal vs Gwangju FC (2024/2025)                | 7-0   | 7           |
| Sharjah vs Al-Gharafa (2025/2026)                 | 4-3   | 7           |
| Gangwon FC vs Vissel Kobe (2025/2026)             | 4-3   | 7           |
| Al Ittihad vs Al-Gharafa (2025/2026)              | 7-0   | 7           |
| Al Ahli vs Shabab Al Ahli (2025/2026)             | 4-3   | 7           |

| record                | champion edition  | record    | gf/ga | gd  |
| --------------------- | ----------------- | --------- | ----- | --- |
| most goals scored     | Al Ahli 2024/2025 | 12W 1D 0L | 34/10 | 24  |
| fewest goals conceded | Al Ahli 2024/2025 | 12W 1D 0L | 34/10 | 24  |
| best goal difference  | Al Ahli 2024/2025 | 12W 1D 0L | 34/10 | 24  |
| most wins             | Al Ahli 2024/2025 | 12W 1D 0L | 34/10 | 24  |
| fewest losses         | Al Ahli 2024/2025 | 12W 1D 0L | 34/10 | 24  |

| unbeaten champions | record | gf  | ga  |
| ------------------ | ------ | --- | --- |
| Al Ahli 2024/2025  | 12W 1D | 34  | 10  |

| closest finals | matchup                      | score |
| -------------- | ---------------------------- | ----- |
| 2025/2026      | Al Ahli vs Machida Zelvia    | 1-0   |
| 2024/2025      | Al Ahli vs Kawasaki Frontale | 2-0   |

### Top scorers (latest edition with player data — SCORERS picks best-covered year)

```rust

// T4: top scorers (latest edition with player data — SCORERS picks best-covered year)
// Player-level stats only exist for a handful of StatsBomb-covered
// matches in this competition, so a "top scorers" table would be
// misleading — skipped deliberately.
println!("player-level coverage too sparse for a top-scorers table");
```

```text
AFC Champions League Elite matches: 306
finished matches: 227 (0 duplicate fixtures dropped) | team-season entries: 48
complete seasons: 0 ( -> )
no player-level scorer data for this competition
editions: 2
  2024/2025: 112 matches, champion-ish: Al Ahli (final 2-0)
  2025/2026: 115 matches, champion-ish: Al Ahli (final 1-0)
unbeaten champions: 1
player-level coverage too sparse for a top-scorers table
```

| nation  | titles | most recent          |
| ------- | ------ | -------------------- |
| Al Ahli | 2      | 2025/2026, 2024/2025 |

| edition   | champion | final | tournament record | gf/ga |
| --------- | -------- | ----- | ----------------- | ----- |
| 2024/2025 | Al Ahli  | 2-0   | 12W 1D 0L         | 34/10 |
| 2025/2026 | Al Ahli  | 1-0   | 9W 2D 1L          | 27/11 |

| biggest wins                                      | score | margin |
| ------------------------------------------------- | ----- | ------ |
| Al Hilal vs Gwangju FC (2024/2025)                | 7-0   | +7     |
| Al Ittihad vs Al-Gharafa (2025/2026)              | 7-0   | +7     |
| Al Hilal vs Al-Shorta SC (2024/2025)              | 5-0   | +5     |
| Yokohama F. Marinos vs Buriram United (2024/2025) | 5-0   | +5     |
| Gwangju FC vs Yokohama F. Marinos (2024/2025)     | 7-3   | +4     |
| Yokohama F. Marinos vs Ulsan HD (2024/2025)       | 4-0   | +4     |
| Al Ahli vs Al-Shorta SC (2024/2025)               | 5-1   | +4     |
| Al Nassr vs Al Ain (2024/2025)                    | 5-1   | +4     |

| highest-scoring                                   | score | total goals |
| ------------------------------------------------- | ----- | ----------- |
| Gwangju FC vs Yokohama F. Marinos (2024/2025)     | 7-3   | 10          |
| Al Ain vs Al Hilal (2024/2025)                    | 4-5   | 9           |
| Johor Darul Ta'zim vs Pohang Steelers (2024/2025) | 5-2   | 7           |
| Al Hilal vs Gwangju FC (2024/2025)                | 7-0   | 7           |
| Sharjah vs Al-Gharafa (2025/2026)                 | 4-3   | 7           |
| Gangwon FC vs Vissel Kobe (2025/2026)             | 4-3   | 7           |
| Al Ittihad vs Al-Gharafa (2025/2026)              | 7-0   | 7           |
| Al Ahli vs Shabab Al Ahli (2025/2026)             | 4-3   | 7           |

| record                | champion edition  | record    | gf/ga | gd  |
| --------------------- | ----------------- | --------- | ----- | --- |
| most goals scored     | Al Ahli 2024/2025 | 12W 1D 0L | 34/10 | 24  |
| fewest goals conceded | Al Ahli 2024/2025 | 12W 1D 0L | 34/10 | 24  |
| best goal difference  | Al Ahli 2024/2025 | 12W 1D 0L | 34/10 | 24  |
| most wins             | Al Ahli 2024/2025 | 12W 1D 0L | 34/10 | 24  |
| fewest losses         | Al Ahli 2024/2025 | 12W 1D 0L | 34/10 | 24  |

| unbeaten champions | record | gf  | ga  |
| ------------------ | ------ | --- | --- |
| Al Ahli 2024/2025  | 12W 1D | 34  | 10  |

| closest finals | matchup                      | score |
| -------------- | ---------------------------- | ----- |
| 2025/2026      | Al Ahli vs Machida Zelvia    | 1-0   |
| 2024/2025      | Al Ahli vs Kawasaki Frontale | 2-0   |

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
AFC Champions League Elite matches: 306
finished matches: 227 (0 duplicate fixtures dropped) | team-season entries: 48
complete seasons: 0 ( -> )
no player-level scorer data for this competition
editions: 2
  2024/2025: 112 matches, champion-ish: Al Ahli (final 2-0)
  2025/2026: 115 matches, champion-ish: Al Ahli (final 1-0)
unbeaten champions: 1
player-level coverage too sparse for a top-scorers table
```

| nation  | titles | most recent          |
| ------- | ------ | -------------------- |
| Al Ahli | 2      | 2025/2026, 2024/2025 |

| edition   | champion | final | tournament record | gf/ga |
| --------- | -------- | ----- | ----------------- | ----- |
| 2024/2025 | Al Ahli  | 2-0   | 12W 1D 0L         | 34/10 |
| 2025/2026 | Al Ahli  | 1-0   | 9W 2D 1L          | 27/11 |

| biggest wins                                      | score | margin |
| ------------------------------------------------- | ----- | ------ |
| Al Hilal vs Gwangju FC (2024/2025)                | 7-0   | +7     |
| Al Ittihad vs Al-Gharafa (2025/2026)              | 7-0   | +7     |
| Al Hilal vs Al-Shorta SC (2024/2025)              | 5-0   | +5     |
| Yokohama F. Marinos vs Buriram United (2024/2025) | 5-0   | +5     |
| Gwangju FC vs Yokohama F. Marinos (2024/2025)     | 7-3   | +4     |
| Yokohama F. Marinos vs Ulsan HD (2024/2025)       | 4-0   | +4     |
| Al Ahli vs Al-Shorta SC (2024/2025)               | 5-1   | +4     |
| Al Nassr vs Al Ain (2024/2025)                    | 5-1   | +4     |

| highest-scoring                                   | score | total goals |
| ------------------------------------------------- | ----- | ----------- |
| Gwangju FC vs Yokohama F. Marinos (2024/2025)     | 7-3   | 10          |
| Al Ain vs Al Hilal (2024/2025)                    | 4-5   | 9           |
| Johor Darul Ta'zim vs Pohang Steelers (2024/2025) | 5-2   | 7           |
| Al Hilal vs Gwangju FC (2024/2025)                | 7-0   | 7           |
| Sharjah vs Al-Gharafa (2025/2026)                 | 4-3   | 7           |
| Gangwon FC vs Vissel Kobe (2025/2026)             | 4-3   | 7           |
| Al Ittihad vs Al-Gharafa (2025/2026)              | 7-0   | 7           |
| Al Ahli vs Shabab Al Ahli (2025/2026)             | 4-3   | 7           |

| record                | champion edition  | record    | gf/ga | gd  |
| --------------------- | ----------------- | --------- | ----- | --- |
| most goals scored     | Al Ahli 2024/2025 | 12W 1D 0L | 34/10 | 24  |
| fewest goals conceded | Al Ahli 2024/2025 | 12W 1D 0L | 34/10 | 24  |
| best goal difference  | Al Ahli 2024/2025 | 12W 1D 0L | 34/10 | 24  |
| most wins             | Al Ahli 2024/2025 | 12W 1D 0L | 34/10 | 24  |
| fewest losses         | Al Ahli 2024/2025 | 12W 1D 0L | 34/10 | 24  |

| unbeaten champions | record | gf  | ga  |
| ------------------ | ------ | --- | --- |
| Al Ahli 2024/2025  | 12W 1D | 34  | 10  |

| closest finals | matchup                      | score |
| -------------- | ---------------------------- | ----- |
| 2025/2026      | Al Ahli vs Machida Zelvia    | 1-0   |
| 2024/2025      | Al Ahli vs Kawasaki Frontale | 2-0   |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjQwMCIgdmlld0JveD0iMCAwIDcyMCA0MDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iNDAwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIxNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KTW9zdCB0aXRsZXMKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTIwIiB5MT0iMzA5IiB4Mj0iMTIwIiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI1MSIgeTE9IjMwOSIgeDI9IjI1MSIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzODIiIHkxPSIzMDkiIHgyPSIzODIiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTEyIiB5MT0iMzA5IiB4Mj0iNTEyIiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY0MyIgeTE9IjMwOSIgeDI9IjY0MyIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjMwOSIgeDI9IjcwOSIgeTI9IjMwOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIzMDQiIHgyPSI3MDkiIHkyPSIzMDQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjk4IiB4Mj0iNzA5IiB5Mj0iMjk4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjI5MiIgeDI9IjcwOSIgeTI9IjI5MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyODciIHgyPSI3MDkiIHkyPSIyODciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjgxIiB4Mj0iNzA5IiB5Mj0iMjgxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjI3NSIgeDI9IjcwOSIgeTI9IjI3NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyNjkiIHgyPSI3MDkiIHkyPSIyNjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjY0IiB4Mj0iNzA5IiB5Mj0iMjY0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjI1OCIgeDI9IjcwOSIgeTI9IjI1OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyNTIiIHgyPSI3MDkiIHkyPSIyNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjQ2IiB4Mj0iNzA5IiB5Mj0iMjQ2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjI0MSIgeDI9IjcwOSIgeTI9IjI0MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyMzUiIHgyPSI3MDkiIHkyPSIyMzUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjI5IiB4Mj0iNzA5IiB5Mj0iMjI5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjIyNCIgeDI9IjcwOSIgeTI9IjIyNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyMTgiIHgyPSI3MDkiIHkyPSIyMTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjEyIiB4Mj0iNzA5IiB5Mj0iMjEyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjIwNiIgeDI9IjcwOSIgeTI9IjIwNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyMDEiIHgyPSI3MDkiIHkyPSIyMDEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTk1IiB4Mj0iNzA5IiB5Mj0iMTk1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjE4OSIgeDI9IjcwOSIgeTI9IjE4OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxODMiIHgyPSI3MDkiIHkyPSIxODMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTc4IiB4Mj0iNzA5IiB5Mj0iMTc4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjE3MiIgeDI9IjcwOSIgeTI9IjE3MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxNjYiIHgyPSI3MDkiIHkyPSIxNjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTYxIiB4Mj0iNzA5IiB5Mj0iMTYxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjE1NSIgeDI9IjcwOSIgeTI9IjE1NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxNDkiIHgyPSI3MDkiIHkyPSIxNDkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTQzIiB4Mj0iNzA5IiB5Mj0iMTQzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjEzOCIgeDI9IjcwOSIgeTI9IjEzOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxMzIiIHgyPSI3MDkiIHkyPSIxMzIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTI2IiB4Mj0iNzA5IiB5Mj0iMTI2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjEyMCIgeDI9IjcwOSIgeTI9IjEyMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxMTUiIHgyPSI3MDkiIHkyPSIxMTUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTA5IiB4Mj0iNzA5IiB5Mj0iMTA5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjEwMyIgeDI9IjcwOSIgeTI9IjEwMyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSI5OCIgeDI9IjcwOSIgeTI9Ijk4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjkyIiB4Mj0iNzA5IiB5Mj0iOTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iODYiIHgyPSI3MDkiIHkyPSI4NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSI4MCIgeDI9IjcwOSIgeTI9IjgwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9Ijc1IiB4Mj0iNzA5IiB5Mj0iNzUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iNjkiIHgyPSI3MDkiIHkyPSI2OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSI2MyIgeDI9IjcwOSIgeTI9IjYzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjU3IiB4Mj0iNzA5IiB5Mj0iNTciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iNTIiIHgyPSI3MDkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSI0NiIgeDI9IjcwOSIgeTI9IjQ2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjQwIiB4Mj0iNzA5IiB5Mj0iNDAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMzQiIHgyPSI3MDkiIHkyPSIzNCIvPgo8dGV4dCB4PSIxMCIgeT0iMTcyIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiB0cmFuc2Zvcm09InJvdGF0ZSgyNzAsIDEwLCAxNzIpIj4KdGl0bGVzCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM4MiIgeTE9IjMwOSIgeDI9IjM4MiIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjMwOSIgeDI9IjcwOSIgeTI9IjMwOSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyNTIiIHgyPSI3MDkiIHkyPSIyNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTk1IiB4Mj0iNzA5IiB5Mj0iMTk1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjEzOCIgeDI9IjcwOSIgeTI9IjEzOCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSI4MCIgeDI9IjcwOSIgeTI9IjgwIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1NCwzNCA1NCwzMDkgIi8+Cjx0ZXh0IHg9IjQ1IiB5PSIzMDkiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0OSwzMDkgNTQsMzA5ICIvPgo8dGV4dCB4PSI0NSIgeT0iMjUyIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowLjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDksMjUyIDU0LDI1MiAiLz4KPHRleHQgeD0iNDUiIHk9IjE5NSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMS4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjQ5LDE5NSA1NCwxOTUgIi8+Cjx0ZXh0IHg9IjQ1IiB5PSIxMzgiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0OSwxMzggNTQsMTM4ICIvPgo8dGV4dCB4PSI0NSIgeT0iODAiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0OSw4MCA1NCw4MCAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU1LDMxMCA3MDksMzEwICIvPgo8dGV4dCB4PSIzODIiIHk9IjMyMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkFsIEFobGkKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMzgyLDMxMCAzODIsMzE1ICIvPgo8cmVjdCB4PSIxNTMiIHk9IjgwIiB3aWR0aD0iNDU3IiBoZWlnaHQ9IjIyOSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+Cjwvc3ZnPg==)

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
AFC Champions League Elite matches: 306
finished matches: 227 (0 duplicate fixtures dropped) | team-season entries: 48
complete seasons: 0 ( -> )
no player-level scorer data for this competition
editions: 2
  2024/2025: 112 matches, champion-ish: Al Ahli (final 2-0)
  2025/2026: 115 matches, champion-ish: Al Ahli (final 1-0)
unbeaten champions: 1
player-level coverage too sparse for a top-scorers table
```

| nation  | titles | most recent          |
| ------- | ------ | -------------------- |
| Al Ahli | 2      | 2025/2026, 2024/2025 |

| edition   | champion | final | tournament record | gf/ga |
| --------- | -------- | ----- | ----------------- | ----- |
| 2024/2025 | Al Ahli  | 2-0   | 12W 1D 0L         | 34/10 |
| 2025/2026 | Al Ahli  | 1-0   | 9W 2D 1L          | 27/11 |

| biggest wins                                      | score | margin |
| ------------------------------------------------- | ----- | ------ |
| Al Hilal vs Gwangju FC (2024/2025)                | 7-0   | +7     |
| Al Ittihad vs Al-Gharafa (2025/2026)              | 7-0   | +7     |
| Al Hilal vs Al-Shorta SC (2024/2025)              | 5-0   | +5     |
| Yokohama F. Marinos vs Buriram United (2024/2025) | 5-0   | +5     |
| Gwangju FC vs Yokohama F. Marinos (2024/2025)     | 7-3   | +4     |
| Yokohama F. Marinos vs Ulsan HD (2024/2025)       | 4-0   | +4     |
| Al Ahli vs Al-Shorta SC (2024/2025)               | 5-1   | +4     |
| Al Nassr vs Al Ain (2024/2025)                    | 5-1   | +4     |

| highest-scoring                                   | score | total goals |
| ------------------------------------------------- | ----- | ----------- |
| Gwangju FC vs Yokohama F. Marinos (2024/2025)     | 7-3   | 10          |
| Al Ain vs Al Hilal (2024/2025)                    | 4-5   | 9           |
| Johor Darul Ta'zim vs Pohang Steelers (2024/2025) | 5-2   | 7           |
| Al Hilal vs Gwangju FC (2024/2025)                | 7-0   | 7           |
| Sharjah vs Al-Gharafa (2025/2026)                 | 4-3   | 7           |
| Gangwon FC vs Vissel Kobe (2025/2026)             | 4-3   | 7           |
| Al Ittihad vs Al-Gharafa (2025/2026)              | 7-0   | 7           |
| Al Ahli vs Shabab Al Ahli (2025/2026)             | 4-3   | 7           |

| record                | champion edition  | record    | gf/ga | gd  |
| --------------------- | ----------------- | --------- | ----- | --- |
| most goals scored     | Al Ahli 2024/2025 | 12W 1D 0L | 34/10 | 24  |
| fewest goals conceded | Al Ahli 2024/2025 | 12W 1D 0L | 34/10 | 24  |
| best goal difference  | Al Ahli 2024/2025 | 12W 1D 0L | 34/10 | 24  |
| most wins             | Al Ahli 2024/2025 | 12W 1D 0L | 34/10 | 24  |
| fewest losses         | Al Ahli 2024/2025 | 12W 1D 0L | 34/10 | 24  |

| unbeaten champions | record | gf  | ga  |
| ------------------ | ------ | --- | --- |
| Al Ahli 2024/2025  | 12W 1D | 34  | 10  |

| closest finals | matchup                      | score |
| -------------- | ---------------------------- | ----- |
| 2025/2026      | Al Ahli vs Machida Zelvia    | 1-0   |
| 2024/2025      | Al Ahli vs Kawasaki Frontale | 2-0   |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIwIiBoZWlnaHQ9IjQwMCIgdmlld0JveD0iMCAwIDcyMCA0MDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3MjAiIGhlaWdodD0iNDAwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzYwIiB5PSIxNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KTW9zdCB0aXRsZXMKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTIwIiB5MT0iMzA5IiB4Mj0iMTIwIiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI1MSIgeTE9IjMwOSIgeDI9IjI1MSIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzODIiIHkxPSIzMDkiIHgyPSIzODIiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTEyIiB5MT0iMzA5IiB4Mj0iNTEyIiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY0MyIgeTE9IjMwOSIgeDI9IjY0MyIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjMwOSIgeDI9IjcwOSIgeTI9IjMwOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIzMDQiIHgyPSI3MDkiIHkyPSIzMDQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjk4IiB4Mj0iNzA5IiB5Mj0iMjk4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjI5MiIgeDI9IjcwOSIgeTI9IjI5MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyODciIHgyPSI3MDkiIHkyPSIyODciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjgxIiB4Mj0iNzA5IiB5Mj0iMjgxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjI3NSIgeDI9IjcwOSIgeTI9IjI3NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyNjkiIHgyPSI3MDkiIHkyPSIyNjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjY0IiB4Mj0iNzA5IiB5Mj0iMjY0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjI1OCIgeDI9IjcwOSIgeTI9IjI1OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyNTIiIHgyPSI3MDkiIHkyPSIyNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjQ2IiB4Mj0iNzA5IiB5Mj0iMjQ2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjI0MSIgeDI9IjcwOSIgeTI9IjI0MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyMzUiIHgyPSI3MDkiIHkyPSIyMzUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjI5IiB4Mj0iNzA5IiB5Mj0iMjI5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjIyNCIgeDI9IjcwOSIgeTI9IjIyNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyMTgiIHgyPSI3MDkiIHkyPSIyMTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjEyIiB4Mj0iNzA5IiB5Mj0iMjEyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjIwNiIgeDI9IjcwOSIgeTI9IjIwNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyMDEiIHgyPSI3MDkiIHkyPSIyMDEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTk1IiB4Mj0iNzA5IiB5Mj0iMTk1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjE4OSIgeDI9IjcwOSIgeTI9IjE4OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxODMiIHgyPSI3MDkiIHkyPSIxODMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTc4IiB4Mj0iNzA5IiB5Mj0iMTc4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjE3MiIgeDI9IjcwOSIgeTI9IjE3MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxNjYiIHgyPSI3MDkiIHkyPSIxNjYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTYxIiB4Mj0iNzA5IiB5Mj0iMTYxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjE1NSIgeDI9IjcwOSIgeTI9IjE1NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxNDkiIHgyPSI3MDkiIHkyPSIxNDkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTQzIiB4Mj0iNzA5IiB5Mj0iMTQzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjEzOCIgeDI9IjcwOSIgeTI9IjEzOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxMzIiIHgyPSI3MDkiIHkyPSIxMzIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTI2IiB4Mj0iNzA5IiB5Mj0iMTI2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjEyMCIgeDI9IjcwOSIgeTI9IjEyMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxMTUiIHgyPSI3MDkiIHkyPSIxMTUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTA5IiB4Mj0iNzA5IiB5Mj0iMTA5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjEwMyIgeDI9IjcwOSIgeTI9IjEwMyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSI5OCIgeDI9IjcwOSIgeTI9Ijk4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjkyIiB4Mj0iNzA5IiB5Mj0iOTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iODYiIHgyPSI3MDkiIHkyPSI4NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSI4MCIgeDI9IjcwOSIgeTI9IjgwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9Ijc1IiB4Mj0iNzA5IiB5Mj0iNzUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iNjkiIHgyPSI3MDkiIHkyPSI2OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSI2MyIgeDI9IjcwOSIgeTI9IjYzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjU3IiB4Mj0iNzA5IiB5Mj0iNTciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iNTIiIHgyPSI3MDkiIHkyPSI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSI0NiIgeDI9IjcwOSIgeTI9IjQ2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjQwIiB4Mj0iNzA5IiB5Mj0iNDAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMzQiIHgyPSI3MDkiIHkyPSIzNCIvPgo8dGV4dCB4PSIxMCIgeT0iMTcyIiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIiB0cmFuc2Zvcm09InJvdGF0ZSgyNzAsIDEwLCAxNzIpIj4KdGl0bGVzCjwvdGV4dD4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM4MiIgeTE9IjMwOSIgeDI9IjM4MiIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjMwOSIgeDI9IjcwOSIgeTI9IjMwOSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyNTIiIHgyPSI3MDkiIHkyPSIyNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTk1IiB4Mj0iNzA5IiB5Mj0iMTk1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjEzOCIgeDI9IjcwOSIgeTI9IjEzOCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSI4MCIgeDI9IjcwOSIgeTI9IjgwIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1NCwzNCA1NCwzMDkgIi8+Cjx0ZXh0IHg9IjQ1IiB5PSIzMDkiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0OSwzMDkgNTQsMzA5ICIvPgo8dGV4dCB4PSI0NSIgeT0iMjUyIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowLjUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDksMjUyIDU0LDI1MiAiLz4KPHRleHQgeD0iNDUiIHk9IjE5NSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMS4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjQ5LDE5NSA1NCwxOTUgIi8+Cjx0ZXh0IHg9IjQ1IiB5PSIxMzgiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjEuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0OSwxMzggNTQsMTM4ICIvPgo8dGV4dCB4PSI0NSIgeT0iODAiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjIuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0OSw4MCA1NCw4MCAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU1LDMxMCA3MDksMzEwICIvPgo8dGV4dCB4PSIzODIiIHk9IjMyMCIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkFsIEFobGkKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMzgyLDMxMCAzODIsMzE1ICIvPgo8cmVjdCB4PSIxNTMiIHk9IjgwIiB3aWR0aD0iNDU3IiBoZWlnaHQ9IjIyOSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+Cjwvc3ZnPg==)

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzYwIiBoZWlnaHQ9IjQwMCIgdmlld0JveD0iMCAwIDc2MCA0MDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3NjAiIGhlaWdodD0iNDAwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzgwIiB5PSIxNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KQ2hhbXBpb24mYXBvcztzIGdvYWwgZGlmZmVyZW5jZSBwZXIgZWRpdGlvbgo8L3RleHQ+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjM1OSIgeDI9Ijc0OSIgeTI9IjM1OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIzNTMiIHgyPSI3NDkiIHkyPSIzNTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMzQ3IiB4Mj0iNzQ5IiB5Mj0iMzQ3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjM0MSIgeDI9Ijc0OSIgeTI9IjM0MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIzMzUiIHgyPSI3NDkiIHkyPSIzMzUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMzI5IiB4Mj0iNzQ5IiB5Mj0iMzI5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjMyMyIgeDI9Ijc0OSIgeTI9IjMyMyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIzMTYiIHgyPSI3NDkiIHkyPSIzMTYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMzEwIiB4Mj0iNzQ5IiB5Mj0iMzEwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjMwNCIgeDI9Ijc0OSIgeTI9IjMwNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyOTgiIHgyPSI3NDkiIHkyPSIyOTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjkyIiB4Mj0iNzQ5IiB5Mj0iMjkyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjI4NiIgeDI9Ijc0OSIgeTI9IjI4NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyNzkiIHgyPSI3NDkiIHkyPSIyNzkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjczIiB4Mj0iNzQ5IiB5Mj0iMjczIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjI2NyIgeDI9Ijc0OSIgeTI9IjI2NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyNjEiIHgyPSI3NDkiIHkyPSIyNjEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjU1IiB4Mj0iNzQ5IiB5Mj0iMjU1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjI0OSIgeDI9Ijc0OSIgeTI9IjI0OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyNDMiIHgyPSI3NDkiIHkyPSIyNDMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjM2IiB4Mj0iNzQ5IiB5Mj0iMjM2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjIzMCIgeDI9Ijc0OSIgeTI9IjIzMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyMjQiIHgyPSI3NDkiIHkyPSIyMjQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjE4IiB4Mj0iNzQ5IiB5Mj0iMjE4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjIxMiIgeDI9Ijc0OSIgeTI9IjIxMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIyMDYiIHgyPSI3NDkiIHkyPSIyMDYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTk5IiB4Mj0iNzQ5IiB5Mj0iMTk5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjE5MyIgeDI9Ijc0OSIgeTI9IjE5MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxODciIHgyPSI3NDkiIHkyPSIxODciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTgxIiB4Mj0iNzQ5IiB5Mj0iMTgxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjE3NSIgeDI9Ijc0OSIgeTI9IjE3NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxNjkiIHgyPSI3NDkiIHkyPSIxNjkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTYzIiB4Mj0iNzQ5IiB5Mj0iMTYzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjE1NiIgeDI9Ijc0OSIgeTI9IjE1NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxNTAiIHgyPSI3NDkiIHkyPSIxNTAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTQ0IiB4Mj0iNzQ5IiB5Mj0iMTQ0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjEzOCIgeDI9Ijc0OSIgeTI9IjEzOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxMzIiIHgyPSI3NDkiIHkyPSIxMzIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTI2IiB4Mj0iNzQ5IiB5Mj0iMTI2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjExOSIgeDI9Ijc0OSIgeTI9IjExOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxMTMiIHgyPSI3NDkiIHkyPSIxMTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTA3IiB4Mj0iNzQ5IiB5Mj0iMTA3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjEwMSIgeDI9Ijc0OSIgeTI9IjEwMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSI5NSIgeDI9Ijc0OSIgeTI9Ijk1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9Ijg5IiB4Mj0iNzQ5IiB5Mj0iODkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iODMiIHgyPSI3NDkiIHkyPSI4MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSI3NiIgeDI9Ijc0OSIgeTI9Ijc2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjcwIiB4Mj0iNzQ5IiB5Mj0iNzAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iNjQiIHgyPSI3NDkiIHkyPSI2NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSI1OCIgeDI9Ijc0OSIgeTI9IjU4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjUyIiB4Mj0iNzQ5IiB5Mj0iNTIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iNDYiIHgyPSI3NDkiIHkyPSI0NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIzOSIgeDI9Ijc0OSIgeTI9IjM5Ii8+Cjx0ZXh0IHg9IjEwIiB5PSIxOTciIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiIHRyYW5zZm9ybT0icm90YXRlKDI3MCwgMTAsIDE5NykiPgpnb2FsIGRpZmYKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIzNTkiIHgyPSI3NDkiIHkyPSIzNTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMjk4IiB4Mj0iNzQ5IiB5Mj0iMjk4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjIzNiIgeDI9Ijc0OSIgeTI9IjIzNiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTUiIHkxPSIxNzUiIHgyPSI3NDkiIHkyPSIxNzUiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU1IiB5MT0iMTEzIiB4Mj0iNzQ5IiB5Mj0iMTEzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NSIgeTE9IjUyIiB4Mj0iNzQ5IiB5Mj0iNTIiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU0LDM0IDU0LDM1OSAiLz4KPHRleHQgeD0iNDUiIHk9IjM1OSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjQ5LDM1OSA1NCwzNTkgIi8+Cjx0ZXh0IHg9IjQ1IiB5PSIyOTgiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjUuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0OSwyOTggNTQsMjk4ICIvPgo8dGV4dCB4PSI0NSIgeT0iMjM2IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgoxMC4wCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjQ5LDIzNiA1NCwyMzYgIi8+Cjx0ZXh0IHg9IjQ1IiB5PSIxNzUiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjE1LjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDksMTc1IDU0LDE3NSAiLz4KPHRleHQgeD0iNDUiIHk9IjExMyIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMjAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0OSwxMTMgNTQsMTEzICIvPgo8dGV4dCB4PSI0NSIgeT0iNTIiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjI1LjAKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNDksNTIgNTQsNTIgIi8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1NSwzNjAgNzQ5LDM2MCAiLz4KPGNpcmNsZSBjeD0iMjI4IiBjeT0iNjQiIHI9IjMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIi8+CjxjaXJjbGUgY3g9IjU3NSIgY3k9IjE2MyIgcj0iMyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIiBzdHJva2Utd2lkdGg9IjEiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDBGRiIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjIyOCw2NCA1NzUsMTYzICIvPgo8L3N2Zz4=)

## Discussion

Three seasons exist (2024/25 → 2026/27 in progress); the two completed editions
are covered in full.

- **Al Ahli are back-to-back champions**: winners of both the 2025 and 2026
  editions — the only club to lift the new Elite trophy, and the first dynasty
  of the competition's new era.
- **Al Ahli 2024/25 was the most dominant season**: 12W-1D-0L (34/10), unbeaten,
  sweeping every champion record in the dataset.
- **The 2026 final was a one-goal game**: Al Ahli 1–0 Machida Zelvia — tighter
  than their 2–0 win over Kawasaki Frontale in 2025.
- **Biggest wins**: Al Hilal 7–0 Gwangju and Al Ittihad 7–0 Al-Gharafa — Saudi
  clubs set the margin record.
- **Highest-scoring match**: Gwangju 7–3 Yokohama F. Marinos (10 goals) — the
  tournament's wildest game.

_Source: ESPN import via `dev.db`; only the Elite era (2024/25 onward) is
included — the old AFC Champions League is a different competition. Player-level
stats too sparse for a top-scorers table._

**Limitations.** Records reflect only the matches present in the database;
coverage varies by competition and era, so 'records' are archive records, not
all-time official marks.

## Conclusion

Al Ahli 2024/25 was the most dominant season. Together these results answer the
research question posed in the Introduction and quantify the pattern across the
full match archive. The notebook provides a fully reproducible pipeline from raw
CSV extracts to published figures.
