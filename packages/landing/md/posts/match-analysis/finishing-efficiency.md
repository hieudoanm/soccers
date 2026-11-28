---
title: 'Finishing efficiency: who converts chances and who wastes them'
description: |
  '207 players with 30+ shots on target: Parris converts 46.7%, Agüero
  44.9%, Messi leads G+A/90 at 1.35 — and forwards outrun midfielders
  and defenders on every efficiency measure.'
author: 'hieudoan'
date: '2026-11-28T12:00'
order: 50
tags: ['football', 'analysis', 'finishing', 'statsbomb', 'mars', 'sqlite']
---

# Finishing efficiency: who converts chances and who wastes them

## Abstract

Who converts chances at an elite rate — and does volume or efficiency matter
more? This study answers it using the player-match statistics drawn from the
Soccers football database. Volume vs efficiency diverge. All computation runs in
Rust inside a `.mars` notebook (polars + plotters — charts as inline SVG), and
every table and figure is generated from the extracted CSVs.

## Keywords

**Keywords:** football, analysis, finishing, statsbomb, mars, sqlite

## Table of contents

- [Abstract](#abstract)
- [Keywords](#keywords)
- [Introduction](#introduction)
- [Methods](#methods)
- [Results](#results)
  - [Top converters: goals per shot on target (min 60 SoT for stability)](#top-converters-goals-per-shot-on-target-min-60-sot-for-stability)
  - [Best goal contributions per 90 (min 800 minutes)](#best-goal-contributions-per-90-min-800-minutes)
  - [Volume leaders: most shots on target](#volume-leaders-most-shots-on-target)
  - [Position-level averages for context](#position-level-averages-for-context)
- [Discussion](#discussion)
- [Conclusion](#conclusion)

## Introduction

`player_match_stat` records every player's shots, shots on target, goals and
assists across ~4,000 matches. This notebook ranks players by **conversion
rate** — goals per shot on target — and by **goal efficiency per 90 minutes**,
separating volume shooters from clinical finishers.

Only players with a meaningful sample (≥30 shots on target) are ranked, so the
table rewards repeatable finishing, not one hot match.

## Methods

Data were extracted from the Soccers football database (`packages/data`) as CSV
snapshots: `player`, `player_match_stat`.

The analysis runs entirely in Rust inside the notebook: **polars** handles table
scans, joins and aggregations; **plotters** renders figures as inline SVG;
`mars_table` renders result tables.

Each code cell is kept to a single output so results can be read top to bottom.

## Results

All figures and tables below are computed directly from the extracted data. Each
code cell produces one output — a table, a chart, or a short text summary.

```rust


use polars::prelude::*;
use std::collections::HashMap;

fn col_str(df: &DataFrame, name: &str) -> Vec<String> {
    df.column(name).unwrap().str().unwrap().iter()
        .map(|o| o.unwrap_or("").to_string()).collect()
}
fn col_i64(df: &DataFrame, name: &str) -> Vec<i64> {
    let c = df.column(name).unwrap().clone();
    let c = if c.dtype() == &DataType::Null { c.cast(&DataType::Int64).unwrap() } else { c };
    match c.dtype() {
        DataType::Int64 => c.i64().unwrap().iter().map(|o| o.unwrap_or(-1)).collect(),
        DataType::Float64 => c.f64().unwrap().iter().map(|o| o.map(|v| v as i64).unwrap_or(-1)).collect(),
        _ => c.str().unwrap().iter().map(|o| o.unwrap_or("").parse().unwrap_or(-1)).collect(),
    }
}
fn col_f64(df: &DataFrame, name: &str) -> Vec<f64> {
    let c = df.column(name).unwrap();
    match c.dtype() {
        DataType::Float64 => c.f64().unwrap().iter().map(|o| o.unwrap_or(0.0)).collect(),
        DataType::Int64 => c.i64().unwrap().iter().map(|o| o.unwrap_or(0) as f64).collect(),
        _ => c.str().unwrap().iter().map(|o| o.unwrap_or("").parse().unwrap_or(0.0)).collect(),
    }
}
fn load(name: &str) -> DataFrame {
    LazyCsvReader::new(&format!("data/{}.csv", name))
        .finish().expect(name).collect().expect("collect")
}
fn d10(s: &str) -> &str { &s[..10.min(s.len())] }
fn days(y: i32, m: i32, d: i32) -> i64 {
    let y = if m <= 2 { y - 1 } else { y } as i64;
    let era = if y >= 0 { y } else { y - 399 } / 400;
    let yoe = y - era * 400;
    let mp = ((m + 9) % 12) as i64;
    let doy = (153 * mp + 2) / 5 + d as i64 - 1;
    let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    era * 146097 + doe - 719468
}
fn day_of(s: &str) -> i64 {
    let b = d10(s).as_bytes();
    if b.len() < 10 { return -1; }
    let y: i32 = s[0..4].parse().unwrap_or(0);
    let m: i32 = s[5..7].parse().unwrap_or(0);
    let d: i32 = s[8..10].parse().unwrap_or(0);
    days(y, m, d)
}

let pms = load("player_match_stat");
let pl = load("player");

let pm_pid = col_i64(&pms, "player_id");
let pm_g = col_f64(&pms, "goals");
let pm_a = col_f64(&pms, "assists");
let pm_sh = col_f64(&pms, "shots");
let pm_sot = col_f64(&pms, "shots_on_target");
let pm_min = col_f64(&pms, "minutes_played");
let pm_tid = col_i64(&pms, "team_id");

let p_id = col_i64(&pl, "id");
let p_name = col_str(&pl, "name");
let p_pos = col_str(&pl, "position");
let mut pname: HashMap<i64,String> = HashMap::new();
let mut ppos: HashMap<i64,String> = HashMap::new();
for i in 0..pl.height() {
    pname.insert(p_id[i], p_name[i].clone());
    ppos.insert(p_id[i], p_pos[i].clone());
}

struct P { pid: i64, apps: i64, g: f64, a: f64, sh: f64, sot: f64, mins: f64 }
let mut agg: HashMap<i64, P> = HashMap::new();
for i in 0..pm_pid.len() {
    if pm_pid[i] <= 0 { continue; }
    let e = agg.entry(pm_pid[i]).or_insert(P{pid:pm_pid[i],apps:0,g:0.0,a:0.0,sh:0.0,sot:0.0,mins:0.0});
    e.apps += 1;
    e.g += pm_g[i]; e.a += pm_a[i];
    e.sh += pm_sh[i]; e.sot += pm_sot[i];
    e.mins += if pm_min[i] > 0.0 { pm_min[i] } else { 90.0 };
}
let players: Vec<P> = agg.into_values().filter(|p| p.sot >= 30.0 && p.apps >= 15).collect();
println!("players with >=30 SoT and >=15 apps: {}", players.len());

let pos_group = |pos: &str| -> &'static str {
    let n = pos.to_lowercase();
    if n.contains("goalkeeper") { "GK" }
    else if n.contains("defen") || n.contains("back") { "DEF" }
    else if n.contains("midf") { "MID" }
    else if n.contains("attack") || n.contains("striker") || n.contains("wing") || n.contains("forward") { "FWD" }
    else { "UNK" }
};
let hdr = ["player","pos","apps","G","A","SoT","conv G/SoT","G+A/90"];
let row_of = |p: &P| -> Vec<String> {
    let mins = if p.mins > 0.0 { p.mins } else { p.apps as f64 * 90.0 };
    vec![
        pname.get(&p.pid).cloned().unwrap_or_default().chars().take(26).collect(),
        pos_group(ppos.get(&p.pid).map(|s| s.as_str()).unwrap_or("")).to_string(),
        p.apps.to_string(),
        format!("{:.0}", p.g),
        format!("{:.0}", p.a),
        format!("{:.0}", p.sot),
        if p.sot > 0.0 { format!("{:.3}", p.g / p.sot) } else { "-".into() },
        format!("{:.2}", (p.g + p.a) * 90.0 / mins),
    ]
};
```

```text
players with >=30 SoT and >=15 apps: 207
```

### Top converters: goals per shot on target (min 60 SoT for stability)

```rust


// top converters: goals per shot on target (min 60 SoT for stability)
let mut conv: Vec<&P> = players.iter().filter(|p| p.sot >= 60.0).collect();
conv.sort_by(|a,b| (b.g/b.sot).partial_cmp(&(a.g/a.sot)).unwrap());
mars_table(&hdr, &conv.iter().take(20).map(|p| row_of(p)).collect::<Vec<_>>());
```

```text
players with >=30 SoT and >=15 apps: 207
```

| player                     | pos | apps | G   | A   | SoT  | conv G/SoT | G+A/90 |
| -------------------------- | --- | ---- | --- | --- | ---- | ---------- | ------ |
| Nikita Parris              | FWD | 55   | 28  | 7   | 60   | 0.467      | 0.73   |
| Sergio Leonel Agüero del C | FWD | 45   | 31  | 3   | 69   | 0.449      | 0.88   |
| Zlatan Ibrahimović         | FWD | 57   | 50  | 20  | 115  | 0.435      | 1.35   |
| Ellen White                | FWD | 55   | 30  | 8   | 69   | 0.435      | 0.80   |
| Rubén Castro Martín        | FWD | 47   | 26  | 5   | 60   | 0.433      | 0.74   |
| Samuel Eto''o Fils         | FWD | 80   | 66  | 16  | 153  | 0.431      | 1.13   |
| Kylian Mbappé Lottin       | FWD | 89   | 64  | 22  | 150  | 0.427      | 1.07   |
| Gonzalo Gerardo Higuaín    | FWD | 50   | 38  | 3   | 90   | 0.422      | 0.88   |
| Samantha May Kerr          | FWD | 53   | 40  | 11  | 95   | 0.421      | 1.07   |
| Caroline Graham Hansen     | MID | 42   | 26  | 20  | 62   | 0.419      | 1.21   |
| Luis Alberto Suárez Díaz   | FWD | 204  | 140 | 64  | 335  | 0.418      | 1.06   |
| Karim Benzema              | FWD | 56   | 35  | 9   | 85   | 0.412      | 0.90   |
| Alessia Russo              | FWD | 46   | 25  | 10  | 61   | 0.410      | 0.87   |
| Vivianne Miedema           | FWD | 81   | 61  | 24  | 150  | 0.407      | 1.13   |
| Harry Kane                 | FWD | 67   | 43  | 4   | 108  | 0.398      | 0.74   |
| Georgia Stanway            | MID | 101  | 31  | 10  | 78   | 0.397      | 0.44   |
| Lauren James               | FWD | 50   | 26  | 5   | 66   | 0.394      | 0.74   |
| Bethany Mead               | FWD | 95   | 29  | 34  | 74   | 0.392      | 0.76   |
| Neymar da Silva Santos Jun | FWD | 158  | 89  | 50  | 229  | 0.389      | 0.96   |
| Lionel Andrés Messi Cuccit | FWD | 603  | 508 | 220 | 1327 | 0.383      | 1.35   |

### Best goal contributions per 90 (min 800 minutes)

```rust


// best goal contributions per 90 (min 800 minutes)
let mut eff: Vec<&P> = players.iter().filter(|p| {
    let m = if p.mins>0.0 {p.mins} else {p.apps as f64*90.0}; m >= 800.0
}).collect();
eff.sort_by(|a,b| {
    let ma = if a.mins>0.0 {a.mins} else {a.apps as f64*90.0};
    let mb = if b.mins>0.0 {b.mins} else {b.apps as f64*90.0};
    (((b.g+b.a)*90.0/mb)).partial_cmp(&((a.g+a.a)*90.0/ma)).unwrap()
});
mars_table(&hdr, &eff.iter().take(20).map(|p| row_of(p)).collect::<Vec<_>>());
```

```text
players with >=30 SoT and >=15 apps: 207
```

| player                     | pos | apps | G   | A   | SoT  | conv G/SoT | G+A/90 |
| -------------------------- | --- | ---- | --- | --- | ---- | ---------- | ------ |
| Nikita Parris              | FWD | 55   | 28  | 7   | 60   | 0.467      | 0.73   |
| Sergio Leonel Agüero del C | FWD | 45   | 31  | 3   | 69   | 0.449      | 0.88   |
| Ellen White                | FWD | 55   | 30  | 8   | 69   | 0.435      | 0.80   |
| Zlatan Ibrahimović         | FWD | 57   | 50  | 20  | 115  | 0.435      | 1.35   |
| Rubén Castro Martín        | FWD | 47   | 26  | 5   | 60   | 0.433      | 0.74   |
| Samuel Eto''o Fils         | FWD | 80   | 66  | 16  | 153  | 0.431      | 1.13   |
| Kylian Mbappé Lottin       | FWD | 89   | 64  | 22  | 150  | 0.427      | 1.07   |
| Gonzalo Gerardo Higuaín    | FWD | 50   | 38  | 3   | 90   | 0.422      | 0.88   |
| Samantha May Kerr          | FWD | 53   | 40  | 11  | 95   | 0.421      | 1.07   |
| Caroline Graham Hansen     | MID | 42   | 26  | 20  | 62   | 0.419      | 1.21   |
| Luis Alberto Suárez Díaz   | FWD | 204  | 140 | 64  | 335  | 0.418      | 1.06   |
| Karim Benzema              | FWD | 56   | 35  | 9   | 85   | 0.412      | 0.90   |
| Alessia Russo              | FWD | 46   | 25  | 10  | 61   | 0.410      | 0.87   |
| Vivianne Miedema           | FWD | 81   | 61  | 24  | 150  | 0.407      | 1.13   |
| Harry Kane                 | FWD | 67   | 43  | 4   | 108  | 0.398      | 0.74   |
| Georgia Stanway            | MID | 101  | 31  | 10  | 78   | 0.397      | 0.44   |
| Lauren James               | FWD | 50   | 26  | 5   | 66   | 0.394      | 0.74   |
| Bethany Mead               | FWD | 95   | 29  | 34  | 74   | 0.392      | 0.76   |
| Neymar da Silva Santos Jun | FWD | 158  | 89  | 50  | 229  | 0.389      | 0.96   |
| Lionel Andrés Messi Cuccit | FWD | 603  | 508 | 220 | 1327 | 0.383      | 1.35   |

| player                     | pos | apps | G   | A   | SoT  | conv G/SoT | G+A/90 |
| -------------------------- | --- | ---- | --- | --- | ---- | ---------- | ------ |
| Khadija Monifa Shaw        | FWD | 24   | 21  | 4   | 45   | 0.467      | 1.44   |
| Lionel Andrés Messi Cuccit | FWD | 603  | 508 | 220 | 1327 | 0.383      | 1.35   |
| Zlatan Ibrahimović         | FWD | 57   | 50  | 20  | 115  | 0.435      | 1.35   |
| Caroline Graham Hansen     | MID | 42   | 26  | 20  | 62   | 0.419      | 1.21   |
| Ewa Pajor                  | MID | 23   | 19  | 5   | 41   | 0.463      | 1.16   |
| Vivianne Miedema           | FWD | 81   | 61  | 24  | 150  | 0.407      | 1.13   |
| Samuel Eto''o Fils         | FWD | 80   | 66  | 16  | 153  | 0.431      | 1.13   |
| Cristiano Ronaldo dos Sant | FWD | 76   | 59  | 14  | 181  | 0.326      | 1.07   |
| Samantha May Kerr          | FWD | 53   | 40  | 11  | 95   | 0.421      | 1.07   |
| Kylian Mbappé Lottin       | FWD | 89   | 64  | 22  | 150  | 0.427      | 1.07   |
| Luis Alberto Suárez Díaz   | FWD | 204  | 140 | 64  | 335  | 0.418      | 1.06   |
| Victor Okoh Boniface       | FWD | 23   | 14  | 8   | 36   | 0.389      | 1.06   |
| Gareth Frank Bale          | FWD | 44   | 25  | 13  | 51   | 0.490      | 1.03   |
| Alexandra Popp             | FWD | 33   | 19  | 8   | 37   | 0.514      | 1.00   |
| Ronaldo de Assis Moreira   | FWD | 59   | 33  | 20  | 99   | 0.333      | 0.99   |
| Bartholomew Owogbalor Ogbe | FWD | 22   | 18  | 1   | 32   | 0.562      | 0.97   |
| Neymar da Silva Santos Jun | FWD | 158  | 89  | 50  | 229  | 0.389      | 0.96   |
| Sophia Olivia Wilson       | FWD | 22   | 13  | 5   | 47   | 0.277      | 0.91   |
| Thierry Henry              | FWD | 105  | 63  | 19  | 199  | 0.317      | 0.90   |
| Karim Benzema              | FWD | 56   | 35  | 9   | 85   | 0.412      | 0.90   |

### Volume leaders: most shots on target

```rust

// volume leaders: most shots on target
let mut vol: Vec<&P> = players.iter().collect();
vol.sort_by(|a,b| b.sot.partial_cmp(&a.sot).unwrap());
mars_table(&hdr, &vol.iter().take(20).map(|p| row_of(p)).collect::<Vec<_>>());
```

```text
players with >=30 SoT and >=15 apps: 207
```

| player                     | pos | apps | G   | A   | SoT  | conv G/SoT | G+A/90 |
| -------------------------- | --- | ---- | --- | --- | ---- | ---------- | ------ |
| Nikita Parris              | FWD | 55   | 28  | 7   | 60   | 0.467      | 0.73   |
| Sergio Leonel Agüero del C | FWD | 45   | 31  | 3   | 69   | 0.449      | 0.88   |
| Zlatan Ibrahimović         | FWD | 57   | 50  | 20  | 115  | 0.435      | 1.35   |
| Ellen White                | FWD | 55   | 30  | 8   | 69   | 0.435      | 0.80   |
| Rubén Castro Martín        | FWD | 47   | 26  | 5   | 60   | 0.433      | 0.74   |
| Samuel Eto''o Fils         | FWD | 80   | 66  | 16  | 153  | 0.431      | 1.13   |
| Kylian Mbappé Lottin       | FWD | 89   | 64  | 22  | 150  | 0.427      | 1.07   |
| Gonzalo Gerardo Higuaín    | FWD | 50   | 38  | 3   | 90   | 0.422      | 0.88   |
| Samantha May Kerr          | FWD | 53   | 40  | 11  | 95   | 0.421      | 1.07   |
| Caroline Graham Hansen     | MID | 42   | 26  | 20  | 62   | 0.419      | 1.21   |
| Luis Alberto Suárez Díaz   | FWD | 204  | 140 | 64  | 335  | 0.418      | 1.06   |
| Karim Benzema              | FWD | 56   | 35  | 9   | 85   | 0.412      | 0.90   |
| Alessia Russo              | FWD | 46   | 25  | 10  | 61   | 0.410      | 0.87   |
| Vivianne Miedema           | FWD | 81   | 61  | 24  | 150  | 0.407      | 1.13   |
| Harry Kane                 | FWD | 67   | 43  | 4   | 108  | 0.398      | 0.74   |
| Georgia Stanway            | MID | 101  | 31  | 10  | 78   | 0.397      | 0.44   |
| Lauren James               | FWD | 50   | 26  | 5   | 66   | 0.394      | 0.74   |
| Bethany Mead               | FWD | 95   | 29  | 34  | 74   | 0.392      | 0.76   |
| Neymar da Silva Santos Jun | FWD | 158  | 89  | 50  | 229  | 0.389      | 0.96   |
| Lionel Andrés Messi Cuccit | FWD | 603  | 508 | 220 | 1327 | 0.383      | 1.35   |

| player                     | pos | apps | G   | A   | SoT  | conv G/SoT | G+A/90 |
| -------------------------- | --- | ---- | --- | --- | ---- | ---------- | ------ |
| Khadija Monifa Shaw        | FWD | 24   | 21  | 4   | 45   | 0.467      | 1.44   |
| Lionel Andrés Messi Cuccit | FWD | 603  | 508 | 220 | 1327 | 0.383      | 1.35   |
| Zlatan Ibrahimović         | FWD | 57   | 50  | 20  | 115  | 0.435      | 1.35   |
| Caroline Graham Hansen     | MID | 42   | 26  | 20  | 62   | 0.419      | 1.21   |
| Ewa Pajor                  | MID | 23   | 19  | 5   | 41   | 0.463      | 1.16   |
| Vivianne Miedema           | FWD | 81   | 61  | 24  | 150  | 0.407      | 1.13   |
| Samuel Eto''o Fils         | FWD | 80   | 66  | 16  | 153  | 0.431      | 1.13   |
| Cristiano Ronaldo dos Sant | FWD | 76   | 59  | 14  | 181  | 0.326      | 1.07   |
| Samantha May Kerr          | FWD | 53   | 40  | 11  | 95   | 0.421      | 1.07   |
| Kylian Mbappé Lottin       | FWD | 89   | 64  | 22  | 150  | 0.427      | 1.07   |
| Luis Alberto Suárez Díaz   | FWD | 204  | 140 | 64  | 335  | 0.418      | 1.06   |
| Victor Okoh Boniface       | FWD | 23   | 14  | 8   | 36   | 0.389      | 1.06   |
| Gareth Frank Bale          | FWD | 44   | 25  | 13  | 51   | 0.490      | 1.03   |
| Alexandra Popp             | FWD | 33   | 19  | 8   | 37   | 0.514      | 1.00   |
| Ronaldo de Assis Moreira   | FWD | 59   | 33  | 20  | 99   | 0.333      | 0.99   |
| Bartholomew Owogbalor Ogbe | FWD | 22   | 18  | 1   | 32   | 0.562      | 0.97   |
| Neymar da Silva Santos Jun | FWD | 158  | 89  | 50  | 229  | 0.389      | 0.96   |
| Sophia Olivia Wilson       | FWD | 22   | 13  | 5   | 47   | 0.277      | 0.91   |
| Thierry Henry              | FWD | 105  | 63  | 19  | 199  | 0.317      | 0.90   |
| Karim Benzema              | FWD | 56   | 35  | 9   | 85   | 0.412      | 0.90   |

| player                     | pos | apps | G   | A   | SoT  | conv G/SoT | G+A/90 |
| -------------------------- | --- | ---- | --- | --- | ---- | ---------- | ------ |
| Lionel Andrés Messi Cuccit | FWD | 603  | 508 | 220 | 1327 | 0.383      | 1.35   |
| Luis Alberto Suárez Díaz   | FWD | 204  | 140 | 64  | 335  | 0.418      | 1.06   |
| Neymar da Silva Santos Jun | FWD | 158  | 89  | 50  | 229  | 0.389      | 0.96   |
| Thierry Henry              | FWD | 105  | 63  | 19  | 199  | 0.317      | 0.90   |
| Cristiano Ronaldo dos Sant | FWD | 76   | 59  | 14  | 181  | 0.326      | 1.07   |
| Pedro Eliezer Rodríguez Le | FWD | 216  | 56  | 34  | 156  | 0.359      | 0.48   |
| Samuel Eto''o Fils         | FWD | 80   | 66  | 16  | 153  | 0.431      | 1.13   |
| Kylian Mbappé Lottin       | FWD | 89   | 64  | 22  | 150  | 0.427      | 1.07   |
| Vivianne Miedema           | FWD | 81   | 61  | 24  | 150  | 0.407      | 1.13   |
| Andrés Iniesta Luján       | MID | 360  | 25  | 59  | 139  | 0.180      | 0.26   |
| Antoine Griezmann          | FWD | 145  | 49  | 23  | 132  | 0.371      | 0.58   |
| Xavier Hernández Creus     | MID | 266  | 36  | 68  | 116  | 0.310      | 0.43   |
| Zlatan Ibrahimović         | FWD | 57   | 50  | 20  | 115  | 0.435      | 1.35   |
| Alexis Alejandro Sánchez S | FWD | 112  | 42  | 18  | 115  | 0.365      | 0.62   |
| Harry Kane                 | FWD | 67   | 43  | 4   | 108  | 0.398      | 0.74   |
| David Villa Sánchez        | FWD | 79   | 33  | 9   | 100  | 0.330      | 0.62   |
| Ronaldo de Assis Moreira   | FWD | 59   | 33  | 20  | 99   | 0.333      | 0.99   |
| Chloe Kelly                | FWD | 85   | 31  | 19  | 97   | 0.320      | 0.66   |
| Philippe Coutinho Correia  | MID | 94   | 20  | 16  | 97   | 0.206      | 0.44   |
| Samantha May Kerr          | FWD | 53   | 40  | 11  | 95   | 0.421      | 1.07   |

### Position-level averages for context

```rust

// position-level averages for context
let mut pos_stats: HashMap<&str,(i64,f64,f64,f64)> = HashMap::new();
for p in &players {
    let g = pos_group(ppos.get(&p.pid).map(|s|s.as_str()).unwrap_or(""));
    let e = pos_stats.entry(g).or_insert((0,0.0,0.0,0.0));
    e.0 += 1; e.1 += p.sot; e.2 += p.g; e.3 += p.g+p.a;
}
let prows: Vec<Vec<String>> = ["FWD","MID","DEF","GK","UNK"].iter().filter_map(|g| {
    pos_stats.get(*g).map(|(n,sot,gl,a)| vec![
        g.to_string(), n.to_string(), format!("{:.0}", sot),
        format!("{:.3}", if *sot>0.0 {*gl/ *sot} else {0.0}),
        format!("{:.1}", *a),
    ])
}).collect();
mars_table(&["pos group","players","total SoT","avg conv","total G+A"], &prows);
```

```text
players with >=30 SoT and >=15 apps: 207
```

| player                     | pos | apps | G   | A   | SoT  | conv G/SoT | G+A/90 |
| -------------------------- | --- | ---- | --- | --- | ---- | ---------- | ------ |
| Nikita Parris              | FWD | 55   | 28  | 7   | 60   | 0.467      | 0.73   |
| Sergio Leonel Agüero del C | FWD | 45   | 31  | 3   | 69   | 0.449      | 0.88   |
| Zlatan Ibrahimović         | FWD | 57   | 50  | 20  | 115  | 0.435      | 1.35   |
| Ellen White                | FWD | 55   | 30  | 8   | 69   | 0.435      | 0.80   |
| Rubén Castro Martín        | FWD | 47   | 26  | 5   | 60   | 0.433      | 0.74   |
| Samuel Eto''o Fils         | FWD | 80   | 66  | 16  | 153  | 0.431      | 1.13   |
| Kylian Mbappé Lottin       | FWD | 89   | 64  | 22  | 150  | 0.427      | 1.07   |
| Gonzalo Gerardo Higuaín    | FWD | 50   | 38  | 3   | 90   | 0.422      | 0.88   |
| Samantha May Kerr          | FWD | 53   | 40  | 11  | 95   | 0.421      | 1.07   |
| Caroline Graham Hansen     | MID | 42   | 26  | 20  | 62   | 0.419      | 1.21   |
| Luis Alberto Suárez Díaz   | FWD | 204  | 140 | 64  | 335  | 0.418      | 1.06   |
| Karim Benzema              | FWD | 56   | 35  | 9   | 85   | 0.412      | 0.90   |
| Alessia Russo              | FWD | 46   | 25  | 10  | 61   | 0.410      | 0.87   |
| Vivianne Miedema           | FWD | 81   | 61  | 24  | 150  | 0.407      | 1.13   |
| Harry Kane                 | FWD | 67   | 43  | 4   | 108  | 0.398      | 0.74   |
| Georgia Stanway            | MID | 101  | 31  | 10  | 78   | 0.397      | 0.44   |
| Lauren James               | FWD | 50   | 26  | 5   | 66   | 0.394      | 0.74   |
| Bethany Mead               | FWD | 95   | 29  | 34  | 74   | 0.392      | 0.76   |
| Neymar da Silva Santos Jun | FWD | 158  | 89  | 50  | 229  | 0.389      | 0.96   |
| Lionel Andrés Messi Cuccit | FWD | 603  | 508 | 220 | 1327 | 0.383      | 1.35   |

| player                     | pos | apps | G   | A   | SoT  | conv G/SoT | G+A/90 |
| -------------------------- | --- | ---- | --- | --- | ---- | ---------- | ------ |
| Khadija Monifa Shaw        | FWD | 24   | 21  | 4   | 45   | 0.467      | 1.44   |
| Lionel Andrés Messi Cuccit | FWD | 603  | 508 | 220 | 1327 | 0.383      | 1.35   |
| Zlatan Ibrahimović         | FWD | 57   | 50  | 20  | 115  | 0.435      | 1.35   |
| Caroline Graham Hansen     | MID | 42   | 26  | 20  | 62   | 0.419      | 1.21   |
| Ewa Pajor                  | MID | 23   | 19  | 5   | 41   | 0.463      | 1.16   |
| Vivianne Miedema           | FWD | 81   | 61  | 24  | 150  | 0.407      | 1.13   |
| Samuel Eto''o Fils         | FWD | 80   | 66  | 16  | 153  | 0.431      | 1.13   |
| Cristiano Ronaldo dos Sant | FWD | 76   | 59  | 14  | 181  | 0.326      | 1.07   |
| Samantha May Kerr          | FWD | 53   | 40  | 11  | 95   | 0.421      | 1.07   |
| Kylian Mbappé Lottin       | FWD | 89   | 64  | 22  | 150  | 0.427      | 1.07   |
| Luis Alberto Suárez Díaz   | FWD | 204  | 140 | 64  | 335  | 0.418      | 1.06   |
| Victor Okoh Boniface       | FWD | 23   | 14  | 8   | 36   | 0.389      | 1.06   |
| Gareth Frank Bale          | FWD | 44   | 25  | 13  | 51   | 0.490      | 1.03   |
| Alexandra Popp             | FWD | 33   | 19  | 8   | 37   | 0.514      | 1.00   |
| Ronaldo de Assis Moreira   | FWD | 59   | 33  | 20  | 99   | 0.333      | 0.99   |
| Bartholomew Owogbalor Ogbe | FWD | 22   | 18  | 1   | 32   | 0.562      | 0.97   |
| Neymar da Silva Santos Jun | FWD | 158  | 89  | 50  | 229  | 0.389      | 0.96   |
| Sophia Olivia Wilson       | FWD | 22   | 13  | 5   | 47   | 0.277      | 0.91   |
| Thierry Henry              | FWD | 105  | 63  | 19  | 199  | 0.317      | 0.90   |
| Karim Benzema              | FWD | 56   | 35  | 9   | 85   | 0.412      | 0.90   |

| player                     | pos | apps | G   | A   | SoT  | conv G/SoT | G+A/90 |
| -------------------------- | --- | ---- | --- | --- | ---- | ---------- | ------ |
| Lionel Andrés Messi Cuccit | FWD | 603  | 508 | 220 | 1327 | 0.383      | 1.35   |
| Luis Alberto Suárez Díaz   | FWD | 204  | 140 | 64  | 335  | 0.418      | 1.06   |
| Neymar da Silva Santos Jun | FWD | 158  | 89  | 50  | 229  | 0.389      | 0.96   |
| Thierry Henry              | FWD | 105  | 63  | 19  | 199  | 0.317      | 0.90   |
| Cristiano Ronaldo dos Sant | FWD | 76   | 59  | 14  | 181  | 0.326      | 1.07   |
| Pedro Eliezer Rodríguez Le | FWD | 216  | 56  | 34  | 156  | 0.359      | 0.48   |
| Samuel Eto''o Fils         | FWD | 80   | 66  | 16  | 153  | 0.431      | 1.13   |
| Kylian Mbappé Lottin       | FWD | 89   | 64  | 22  | 150  | 0.427      | 1.07   |
| Vivianne Miedema           | FWD | 81   | 61  | 24  | 150  | 0.407      | 1.13   |
| Andrés Iniesta Luján       | MID | 360  | 25  | 59  | 139  | 0.180      | 0.26   |
| Antoine Griezmann          | FWD | 145  | 49  | 23  | 132  | 0.371      | 0.58   |
| Xavier Hernández Creus     | MID | 266  | 36  | 68  | 116  | 0.310      | 0.43   |
| Zlatan Ibrahimović         | FWD | 57   | 50  | 20  | 115  | 0.435      | 1.35   |
| Alexis Alejandro Sánchez S | FWD | 112  | 42  | 18  | 115  | 0.365      | 0.62   |
| Harry Kane                 | FWD | 67   | 43  | 4   | 108  | 0.398      | 0.74   |
| David Villa Sánchez        | FWD | 79   | 33  | 9   | 100  | 0.330      | 0.62   |
| Ronaldo de Assis Moreira   | FWD | 59   | 33  | 20  | 99   | 0.333      | 0.99   |
| Philippe Coutinho Correia  | MID | 94   | 20  | 16  | 97   | 0.206      | 0.44   |
| Chloe Kelly                | FWD | 85   | 31  | 19  | 97   | 0.320      | 0.66   |
| Samantha May Kerr          | FWD | 53   | 40  | 11  | 95   | 0.421      | 1.07   |

| pos group | players | total SoT | avg conv | total G+A |
| --------- | ------- | --------- | -------- | --------- |
| FWD       | 135     | 8932      | 0.359    | 4466.0    |
| MID       | 55      | 2642      | 0.319    | 1478.0    |
| DEF       | 17      | 782       | 0.303    | 494.0     |

```rust

use plotters::prelude::*;

fn chart_num(s: &str) -> f64 {
    let t = s.replace(',', "").replace('%', "").replace('−', "-");
    let mult = if t.contains("bn") { 1e9 }
        else if t.contains('€') && t.contains('m') { 1e6 }
        else { 1.0 };
    let cleaned: String = t.chars()
        .filter(|c| c.is_ascii_digit() || *c == '.' || *c == '-')
        .collect();
    cleaned.parse().unwrap_or(0.0) * mult
}

let chart_rows: Vec<Vec<String>> = conv.iter().take(20).map(|p| row_of(p)).collect();
let mut c_items: Vec<(String, f64)> = chart_rows.iter()
    .map(|r| (r[0].clone(), chart_num(&r[6].clone())))
    .collect();
c_items.retain(|(_, v)| v.is_finite());
c_items.sort_by(|a, b| b.1.partial_cmp(&a.1).unwrap());
c_items.truncate(12);
let c_labels: Vec<String> = c_items.iter()
    .map(|(l, _)| l.chars().take(18).collect()).collect();
let c_vals: Vec<f64> = c_items.iter().map(|(_, v)| *v).collect();
let c_ymax = c_vals.iter().cloned().fold(0.0_f64, f64::max) * 1.15 + 1e-9;
let (c_div, c_unit): (f64, &str) = if c_ymax >= 1e9 { (1e9, "bn") }
    else if c_ymax >= 1e6 { (1e6, "m") }
    else if c_ymax >= 1e3 { (1e3, "k") }
    else { (1.0, "") };
let c_n = c_vals.len();
let figure = plotters::evcxr::evcxr_figure((780, 400), |root| {
    root.fill(&WHITE)?;
    let mut chart = ChartBuilder::on(&root)
        .caption("Conversion rate (goals per shot on target) — top 12", ("sans-serif", 18))
        .margin(10)
        .x_label_area_size(45)
        .y_label_area_size(55)
        .build_cartesian_2d(-0.5_f64..(c_n as f64 - 0.5), 0.0..c_ymax)?;
    chart.configure_mesh()
        .x_labels(c_n)
        .x_label_formatter(&|x: &f64| c_labels.get(*x as usize).cloned().unwrap_or_default())
        .y_label_formatter(&|y: &f64| format!("{:.1}{}", y / c_div, c_unit))
        .draw()?;
    chart.draw_series(c_vals.iter().enumerate().map(|(i, &v)| {
        Rectangle::new([(i as f64 - 0.35, 0.0), (i as f64 + 0.35, v)], BLUE.filled())
    }))?;
    Ok(())
});
figure.evcxr_display();
```

```text
players with >=30 SoT and >=15 apps: 207
```

| player                     | pos | apps | G   | A   | SoT  | conv G/SoT | G+A/90 |
| -------------------------- | --- | ---- | --- | --- | ---- | ---------- | ------ |
| Nikita Parris              | FWD | 55   | 28  | 7   | 60   | 0.467      | 0.73   |
| Sergio Leonel Agüero del C | FWD | 45   | 31  | 3   | 69   | 0.449      | 0.88   |
| Zlatan Ibrahimović         | FWD | 57   | 50  | 20  | 115  | 0.435      | 1.35   |
| Ellen White                | FWD | 55   | 30  | 8   | 69   | 0.435      | 0.80   |
| Rubén Castro Martín        | FWD | 47   | 26  | 5   | 60   | 0.433      | 0.74   |
| Samuel Eto''o Fils         | FWD | 80   | 66  | 16  | 153  | 0.431      | 1.13   |
| Kylian Mbappé Lottin       | FWD | 89   | 64  | 22  | 150  | 0.427      | 1.07   |
| Gonzalo Gerardo Higuaín    | FWD | 50   | 38  | 3   | 90   | 0.422      | 0.88   |
| Samantha May Kerr          | FWD | 53   | 40  | 11  | 95   | 0.421      | 1.07   |
| Caroline Graham Hansen     | MID | 42   | 26  | 20  | 62   | 0.419      | 1.21   |
| Luis Alberto Suárez Díaz   | FWD | 204  | 140 | 64  | 335  | 0.418      | 1.06   |
| Karim Benzema              | FWD | 56   | 35  | 9   | 85   | 0.412      | 0.90   |
| Alessia Russo              | FWD | 46   | 25  | 10  | 61   | 0.410      | 0.87   |
| Vivianne Miedema           | FWD | 81   | 61  | 24  | 150  | 0.407      | 1.13   |
| Harry Kane                 | FWD | 67   | 43  | 4   | 108  | 0.398      | 0.74   |
| Georgia Stanway            | MID | 101  | 31  | 10  | 78   | 0.397      | 0.44   |
| Lauren James               | FWD | 50   | 26  | 5   | 66   | 0.394      | 0.74   |
| Bethany Mead               | FWD | 95   | 29  | 34  | 74   | 0.392      | 0.76   |
| Neymar da Silva Santos Jun | FWD | 158  | 89  | 50  | 229  | 0.389      | 0.96   |
| Lionel Andrés Messi Cuccit | FWD | 603  | 508 | 220 | 1327 | 0.383      | 1.35   |

| player                     | pos | apps | G   | A   | SoT  | conv G/SoT | G+A/90 |
| -------------------------- | --- | ---- | --- | --- | ---- | ---------- | ------ |
| Khadija Monifa Shaw        | FWD | 24   | 21  | 4   | 45   | 0.467      | 1.44   |
| Lionel Andrés Messi Cuccit | FWD | 603  | 508 | 220 | 1327 | 0.383      | 1.35   |
| Zlatan Ibrahimović         | FWD | 57   | 50  | 20  | 115  | 0.435      | 1.35   |
| Caroline Graham Hansen     | MID | 42   | 26  | 20  | 62   | 0.419      | 1.21   |
| Ewa Pajor                  | MID | 23   | 19  | 5   | 41   | 0.463      | 1.16   |
| Vivianne Miedema           | FWD | 81   | 61  | 24  | 150  | 0.407      | 1.13   |
| Samuel Eto''o Fils         | FWD | 80   | 66  | 16  | 153  | 0.431      | 1.13   |
| Cristiano Ronaldo dos Sant | FWD | 76   | 59  | 14  | 181  | 0.326      | 1.07   |
| Samantha May Kerr          | FWD | 53   | 40  | 11  | 95   | 0.421      | 1.07   |
| Kylian Mbappé Lottin       | FWD | 89   | 64  | 22  | 150  | 0.427      | 1.07   |
| Luis Alberto Suárez Díaz   | FWD | 204  | 140 | 64  | 335  | 0.418      | 1.06   |
| Victor Okoh Boniface       | FWD | 23   | 14  | 8   | 36   | 0.389      | 1.06   |
| Gareth Frank Bale          | FWD | 44   | 25  | 13  | 51   | 0.490      | 1.03   |
| Alexandra Popp             | FWD | 33   | 19  | 8   | 37   | 0.514      | 1.00   |
| Ronaldo de Assis Moreira   | FWD | 59   | 33  | 20  | 99   | 0.333      | 0.99   |
| Bartholomew Owogbalor Ogbe | FWD | 22   | 18  | 1   | 32   | 0.562      | 0.97   |
| Neymar da Silva Santos Jun | FWD | 158  | 89  | 50  | 229  | 0.389      | 0.96   |
| Sophia Olivia Wilson       | FWD | 22   | 13  | 5   | 47   | 0.277      | 0.91   |
| Thierry Henry              | FWD | 105  | 63  | 19  | 199  | 0.317      | 0.90   |
| Karim Benzema              | FWD | 56   | 35  | 9   | 85   | 0.412      | 0.90   |

| player                     | pos | apps | G   | A   | SoT  | conv G/SoT | G+A/90 |
| -------------------------- | --- | ---- | --- | --- | ---- | ---------- | ------ |
| Lionel Andrés Messi Cuccit | FWD | 603  | 508 | 220 | 1327 | 0.383      | 1.35   |
| Luis Alberto Suárez Díaz   | FWD | 204  | 140 | 64  | 335  | 0.418      | 1.06   |
| Neymar da Silva Santos Jun | FWD | 158  | 89  | 50  | 229  | 0.389      | 0.96   |
| Thierry Henry              | FWD | 105  | 63  | 19  | 199  | 0.317      | 0.90   |
| Cristiano Ronaldo dos Sant | FWD | 76   | 59  | 14  | 181  | 0.326      | 1.07   |
| Pedro Eliezer Rodríguez Le | FWD | 216  | 56  | 34  | 156  | 0.359      | 0.48   |
| Samuel Eto''o Fils         | FWD | 80   | 66  | 16  | 153  | 0.431      | 1.13   |
| Kylian Mbappé Lottin       | FWD | 89   | 64  | 22  | 150  | 0.427      | 1.07   |
| Vivianne Miedema           | FWD | 81   | 61  | 24  | 150  | 0.407      | 1.13   |
| Andrés Iniesta Luján       | MID | 360  | 25  | 59  | 139  | 0.180      | 0.26   |
| Antoine Griezmann          | FWD | 145  | 49  | 23  | 132  | 0.371      | 0.58   |
| Xavier Hernández Creus     | MID | 266  | 36  | 68  | 116  | 0.310      | 0.43   |
| Zlatan Ibrahimović         | FWD | 57   | 50  | 20  | 115  | 0.435      | 1.35   |
| Alexis Alejandro Sánchez S | FWD | 112  | 42  | 18  | 115  | 0.365      | 0.62   |
| Harry Kane                 | FWD | 67   | 43  | 4   | 108  | 0.398      | 0.74   |
| David Villa Sánchez        | FWD | 79   | 33  | 9   | 100  | 0.330      | 0.62   |
| Ronaldo de Assis Moreira   | FWD | 59   | 33  | 20  | 99   | 0.333      | 0.99   |
| Chloe Kelly                | FWD | 85   | 31  | 19  | 97   | 0.320      | 0.66   |
| Philippe Coutinho Correia  | MID | 94   | 20  | 16  | 97   | 0.206      | 0.44   |
| Samantha May Kerr          | FWD | 53   | 40  | 11  | 95   | 0.421      | 1.07   |

| pos group | players | total SoT | avg conv | total G+A |
| --------- | ------- | --------- | -------- | --------- |
| FWD       | 135     | 8932      | 0.359    | 4466.0    |
| MID       | 55      | 2642      | 0.319    | 1478.0    |
| DEF       | 17      | 782       | 0.303    | 494.0     |

![Notebook output](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzgwIiBoZWlnaHQ9IjQwMCIgdmlld0JveD0iMCAwIDc4MCA0MDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSI3ODAiIGhlaWdodD0iNDAwIiBvcGFjaXR5PSIxIiBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMzkwIiB5PSIxNSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQuNTE2MTI5MDMyMjU4MDY0IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KQ29udmVyc2lvbiByYXRlIChnb2FscyBwZXIgc2hvdCBvbiB0YXJnZXQpIOKAlCB0b3AgMTIKPC90ZXh0Pgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzAiIHkxPSIzNDQiIHgyPSI3MCIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI4MiIgeTE9IjM0NCIgeDI9IjgyIiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijk0IiB5MT0iMzQ0IiB4Mj0iOTQiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTA2IiB5MT0iMzQ0IiB4Mj0iMTA2IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjExNyIgeTE9IjM0NCIgeDI9IjExNyIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxMjkiIHkxPSIzNDQiIHgyPSIxMjkiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTQxIiB5MT0iMzQ0IiB4Mj0iMTQxIiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE1MyIgeTE9IjM0NCIgeDI9IjE1MyIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNjQiIHkxPSIzNDQiIHgyPSIxNjQiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMTc2IiB5MT0iMzQ0IiB4Mj0iMTc2IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjE4OCIgeTE9IjM0NCIgeDI9IjE4OCIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxOTkiIHkxPSIzNDQiIHgyPSIxOTkiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjExIiB5MT0iMzQ0IiB4Mj0iMjExIiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjIyMyIgeTE9IjM0NCIgeDI9IjIyMyIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyMzUiIHkxPSIzNDQiIHgyPSIyMzUiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjQ2IiB5MT0iMzQ0IiB4Mj0iMjQ2IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI1OCIgeTE9IjM0NCIgeDI9IjI1OCIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIyNzAiIHkxPSIzNDQiIHgyPSIyNzAiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjgyIiB5MT0iMzQ0IiB4Mj0iMjgyIiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI5MyIgeTE9IjM0NCIgeDI9IjI5MyIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMDUiIHkxPSIzNDQiIHgyPSIzMDUiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzE3IiB5MT0iMzQ0IiB4Mj0iMzE3IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjMyOSIgeTE9IjM0NCIgeDI9IjMyOSIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNDAiIHkxPSIzNDQiIHgyPSIzNDAiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzUyIiB5MT0iMzQ0IiB4Mj0iMzUyIiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM2NCIgeTE9IjM0NCIgeDI9IjM2NCIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzNzUiIHkxPSIzNDQiIHgyPSIzNzUiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzg3IiB5MT0iMzQ0IiB4Mj0iMzg3IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjM5OSIgeTE9IjM0NCIgeDI9IjM5OSIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0MTEiIHkxPSIzNDQiIHgyPSI0MTEiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDIyIiB5MT0iMzQ0IiB4Mj0iNDIyIiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQzNCIgeTE9IjM0NCIgeDI9IjQzNCIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0NDYiIHkxPSIzNDQiIHgyPSI0NDYiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDU4IiB5MT0iMzQ0IiB4Mj0iNDU4IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ2OSIgeTE9IjM0NCIgeDI9IjQ2OSIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI0ODEiIHkxPSIzNDQiIHgyPSI0ODEiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNDkzIiB5MT0iMzQ0IiB4Mj0iNDkzIiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjUwNSIgeTE9IjM0NCIgeDI9IjUwNSIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MTYiIHkxPSIzNDQiIHgyPSI1MTYiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTI4IiB5MT0iMzQ0IiB4Mj0iNTI4IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU0MCIgeTE9IjM0NCIgeDI9IjU0MCIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1NTEiIHkxPSIzNDQiIHgyPSI1NTEiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTYzIiB5MT0iMzQ0IiB4Mj0iNTYzIiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjU3NSIgeTE9IjM0NCIgeDI9IjU3NSIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1ODciIHkxPSIzNDQiIHgyPSI1ODciIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTk4IiB5MT0iMzQ0IiB4Mj0iNTk4IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYxMCIgeTE9IjM0NCIgeDI9IjYxMCIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2MjIiIHkxPSIzNDQiIHgyPSI2MjIiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjM0IiB5MT0iMzQ0IiB4Mj0iNjM0IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY0NSIgeTE9IjM0NCIgeDI9IjY0NSIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NTciIHkxPSIzNDQiIHgyPSI2NTciIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjY5IiB5MT0iMzQ0IiB4Mj0iNjY5IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY4MSIgeTE9IjM0NCIgeDI9IjY4MSIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2OTIiIHkxPSIzNDQiIHgyPSI2OTIiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzA0IiB5MT0iMzQ0IiB4Mj0iNzA0IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjcxNiIgeTE9IjM0NCIgeDI9IjcxNiIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3MjciIHkxPSIzNDQiIHgyPSI3MjciIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzM5IiB5MT0iMzQ0IiB4Mj0iNzM5IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9Ijc1MSIgeTE9IjM0NCIgeDI9Ijc1MSIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI3NjMiIHkxPSIzNDQiIHgyPSI3NjMiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIzNDQiIHgyPSI3NjkiIHkyPSIzNDQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMzQyIiB4Mj0iNzY5IiB5Mj0iMzQyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjMzOSIgeDI9Ijc2OSIgeTI9IjMzOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIzMzYiIHgyPSI3NjkiIHkyPSIzMzYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMzMzIiB4Mj0iNzY5IiB5Mj0iMzMzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjMzMCIgeDI9Ijc2OSIgeTI9IjMzMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIzMjciIHgyPSI3NjkiIHkyPSIzMjciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMzI0IiB4Mj0iNzY5IiB5Mj0iMzI0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjMyMSIgeDI9Ijc2OSIgeTI9IjMyMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIzMTkiIHgyPSI3NjkiIHkyPSIzMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMzE2IiB4Mj0iNzY5IiB5Mj0iMzE2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjMxMyIgeDI9Ijc2OSIgeTI9IjMxMyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIzMTAiIHgyPSI3NjkiIHkyPSIzMTAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMzA3IiB4Mj0iNzY5IiB5Mj0iMzA3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjMwNCIgeDI9Ijc2OSIgeTI9IjMwNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIzMDEiIHgyPSI3NjkiIHkyPSIzMDEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjk4IiB4Mj0iNzY5IiB5Mj0iMjk4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjI5NSIgeDI9Ijc2OSIgeTI9IjI5NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyOTMiIHgyPSI3NjkiIHkyPSIyOTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjkwIiB4Mj0iNzY5IiB5Mj0iMjkwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjI4NyIgeDI9Ijc2OSIgeTI9IjI4NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyODQiIHgyPSI3NjkiIHkyPSIyODQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjgxIiB4Mj0iNzY5IiB5Mj0iMjgxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjI3OCIgeDI9Ijc2OSIgeTI9IjI3OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyNzUiIHgyPSI3NjkiIHkyPSIyNzUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjcyIiB4Mj0iNzY5IiB5Mj0iMjcyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjI2OSIgeDI9Ijc2OSIgeTI9IjI2OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyNjciIHgyPSI3NjkiIHkyPSIyNjciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjY0IiB4Mj0iNzY5IiB5Mj0iMjY0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjI2MSIgeDI9Ijc2OSIgeTI9IjI2MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyNTgiIHgyPSI3NjkiIHkyPSIyNTgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjU1IiB4Mj0iNzY5IiB5Mj0iMjU1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjI1MiIgeDI9Ijc2OSIgeTI9IjI1MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyNDkiIHgyPSI3NjkiIHkyPSIyNDkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjQ2IiB4Mj0iNzY5IiB5Mj0iMjQ2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjI0MyIgeDI9Ijc2OSIgeTI9IjI0MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyNDEiIHgyPSI3NjkiIHkyPSIyNDEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjM4IiB4Mj0iNzY5IiB5Mj0iMjM4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjIzNSIgeDI9Ijc2OSIgeTI9IjIzNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyMzIiIHgyPSI3NjkiIHkyPSIyMzIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjI5IiB4Mj0iNzY5IiB5Mj0iMjI5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjIyNiIgeDI9Ijc2OSIgeTI9IjIyNiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyMjMiIHgyPSI3NjkiIHkyPSIyMjMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjIwIiB4Mj0iNzY5IiB5Mj0iMjIwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjIxOCIgeDI9Ijc2OSIgeTI9IjIxOCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyMTUiIHgyPSI3NjkiIHkyPSIyMTUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjEyIiB4Mj0iNzY5IiB5Mj0iMjEyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjIwOSIgeDI9Ijc2OSIgeTI9IjIwOSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyMDYiIHgyPSI3NjkiIHkyPSIyMDYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjAzIiB4Mj0iNzY5IiB5Mj0iMjAzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjIwMCIgeDI9Ijc2OSIgeTI9IjIwMCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxOTciIHgyPSI3NjkiIHkyPSIxOTciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTk0IiB4Mj0iNzY5IiB5Mj0iMTk0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjE5MiIgeDI9Ijc2OSIgeTI9IjE5MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxODkiIHgyPSI3NjkiIHkyPSIxODkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTg2IiB4Mj0iNzY5IiB5Mj0iMTg2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjE4MyIgeDI9Ijc2OSIgeTI9IjE4MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxODAiIHgyPSI3NjkiIHkyPSIxODAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTc3IiB4Mj0iNzY5IiB5Mj0iMTc3Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjE3NCIgeDI9Ijc2OSIgeTI9IjE3NCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxNzEiIHgyPSI3NjkiIHkyPSIxNzEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTY4IiB4Mj0iNzY5IiB5Mj0iMTY4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjE2NiIgeDI9Ijc2OSIgeTI9IjE2NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxNjMiIHgyPSI3NjkiIHkyPSIxNjMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTYwIiB4Mj0iNzY5IiB5Mj0iMTYwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjE1NyIgeDI9Ijc2OSIgeTI9IjE1NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxNTQiIHgyPSI3NjkiIHkyPSIxNTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTUxIiB4Mj0iNzY5IiB5Mj0iMTUxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjE0OCIgeDI9Ijc2OSIgeTI9IjE0OCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxNDUiIHgyPSI3NjkiIHkyPSIxNDUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTQyIiB4Mj0iNzY5IiB5Mj0iMTQyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjE0MCIgeDI9Ijc2OSIgeTI9IjE0MCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxMzciIHgyPSI3NjkiIHkyPSIxMzciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTM0IiB4Mj0iNzY5IiB5Mj0iMTM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjEzMSIgeDI9Ijc2OSIgeTI9IjEzMSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxMjgiIHgyPSI3NjkiIHkyPSIxMjgiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTI1IiB4Mj0iNzY5IiB5Mj0iMTI1Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjEyMiIgeDI9Ijc2OSIgeTI9IjEyMiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxMTkiIHgyPSI3NjkiIHkyPSIxMTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTE2IiB4Mj0iNzY5IiB5Mj0iMTE2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjExNCIgeDI9Ijc2OSIgeTI9IjExNCIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxMTEiIHgyPSI3NjkiIHkyPSIxMTEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTA4IiB4Mj0iNzY5IiB5Mj0iMTA4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjEwNSIgeDI9Ijc2OSIgeTI9IjEwNSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxMDIiIHgyPSI3NjkiIHkyPSIxMDIiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iOTkiIHgyPSI3NjkiIHkyPSI5OSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSI5NiIgeDI9Ijc2OSIgeTI9Ijk2Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjkzIiB4Mj0iNzY5IiB5Mj0iOTMiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iOTEiIHgyPSI3NjkiIHkyPSI5MSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSI4OCIgeDI9Ijc2OSIgeTI9Ijg4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9Ijg1IiB4Mj0iNzY5IiB5Mj0iODUiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iODIiIHgyPSI3NjkiIHkyPSI4MiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSI3OSIgeDI9Ijc2OSIgeTI9Ijc5Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9Ijc2IiB4Mj0iNzY5IiB5Mj0iNzYiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iNzMiIHgyPSI3NjkiIHkyPSI3MyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSI3MCIgeDI9Ijc2OSIgeTI9IjcwIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjY3IiB4Mj0iNzY5IiB5Mj0iNjciLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iNjUiIHgyPSI3NjkiIHkyPSI2NSIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSI2MiIgeDI9Ijc2OSIgeTI9IjYyIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjU5IiB4Mj0iNzY5IiB5Mj0iNTkiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iNTYiIHgyPSI3NjkiIHkyPSI1NiIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSI1MyIgeDI9Ijc2OSIgeTI9IjUzIi8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjUwIiB4Mj0iNzY5IiB5Mj0iNTAiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iNDciIHgyPSI3NjkiIHkyPSI0NyIvPgo8bGluZSBvcGFjaXR5PSIwLjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSI0NCIgeDI9Ijc2OSIgeTI9IjQ0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjQxIiB4Mj0iNzY5IiB5Mj0iNDEiLz4KPGxpbmUgb3BhY2l0eT0iMC4xIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMzkiIHgyPSI3NjkiIHkyPSIzOSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iOTQiIHkxPSIzNDQiIHgyPSI5NCIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIxNTMiIHkxPSIzNDQiIHgyPSIxNTMiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMjExIiB5MT0iMzQ0IiB4Mj0iMjExIiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjI3MCIgeTE9IjM0NCIgeDI9IjI3MCIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSIzMjkiIHkxPSIzNDQiIHgyPSIzMjkiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iMzg3IiB5MT0iMzQ0IiB4Mj0iMzg3IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjQ0NiIgeTE9IjM0NCIgeDI9IjQ0NiIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI1MDUiIHkxPSIzNDQiIHgyPSI1MDUiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNTYzIiB5MT0iMzQ0IiB4Mj0iNTYzIiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjYyMiIgeTE9IjM0NCIgeDI9IjYyMiIgeTI9IjM0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2ODEiIHkxPSIzNDQiIHgyPSI2ODEiIHkyPSIzNCIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNzM5IiB5MT0iMzQ0IiB4Mj0iNzM5IiB5Mj0iMzQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMzQ0IiB4Mj0iNzY5IiB5Mj0iMzQ0Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjMxNiIgeDI9Ijc2OSIgeTI9IjMxNiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyODciIHgyPSI3NjkiIHkyPSIyODciLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMjU4IiB4Mj0iNzY5IiB5Mj0iMjU4Ii8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjIyOSIgeDI9Ijc2OSIgeTI9IjIyOSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIyMDAiIHgyPSI3NjkiIHkyPSIyMDAiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iMTcxIiB4Mj0iNzY5IiB5Mj0iMTcxIi8+CjxsaW5lIG9wYWNpdHk9IjAuMiIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHgxPSI2NSIgeTE9IjE0MiIgeDI9Ijc2OSIgeTI9IjE0MiIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSIxMTQiIHgyPSI3NjkiIHkyPSIxMTQiLz4KPGxpbmUgb3BhY2l0eT0iMC4yIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgeDE9IjY1IiB5MT0iODUiIHgyPSI3NjkiIHkyPSI4NSIvPgo8bGluZSBvcGFjaXR5PSIwLjIiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiB4MT0iNjUiIHkxPSI1NiIgeDI9Ijc2OSIgeTI9IjU2Ii8+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI2NCwzNCA2NCwzNDQgIi8+Cjx0ZXh0IHg9IjU1IiB5PSIzNDQiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuMAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1OSwzNDQgNjQsMzQ0ICIvPgo8dGV4dCB4PSI1NSIgeT0iMzE2IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowLjEKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTksMzE2IDY0LDMxNiAiLz4KPHRleHQgeD0iNTUiIHk9IjI4NyIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC4xCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU5LDI4NyA2NCwyODcgIi8+Cjx0ZXh0IHg9IjU1IiB5PSIyNTgiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuMgo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1OSwyNTggNjQsMjU4ICIvPgo8dGV4dCB4PSI1NSIgeT0iMjI5IiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowLjIKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTksMjI5IDY0LDIyOSAiLz4KPHRleHQgeD0iNTUiIHk9IjIwMCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC4yCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU5LDIwMCA2NCwyMDAgIi8+Cjx0ZXh0IHg9IjU1IiB5PSIxNzEiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuMwo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1OSwxNzEgNjQsMTcxICIvPgo8dGV4dCB4PSI1NSIgeT0iMTQyIiBkeT0iMC41ZXgiIHRleHQtYW5jaG9yPSJlbmQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgowLjMKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iNTksMTQyIDY0LDE0MiAiLz4KPHRleHQgeD0iNTUiIHk9IjExNCIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC40CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU5LDExNCA2NCwxMTQgIi8+Cjx0ZXh0IHg9IjU1IiB5PSI4NSIgZHk9IjAuNWV4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KMC40CjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjU5LDg1IDY0LDg1ICIvPgo8dGV4dCB4PSI1NSIgeT0iNTYiIGR5PSIwLjVleCIgdGV4dC1hbmNob3I9ImVuZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CjAuNQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1OSw1NiA2NCw1NiAiLz4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY1LDM0NSA3NjksMzQ1ICIvPgo8dGV4dCB4PSI5NCIgeT0iMzU1IiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KTmlraXRhIFBhcnJpcwo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI5NCwzNDUgOTQsMzUwICIvPgo8dGV4dCB4PSIxNTMiIHk9IjM1NSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+ClNlcmdpbyBMZW9uZWwgQWfDvGUKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMTUzLDM0NSAxNTMsMzUwICIvPgo8dGV4dCB4PSIyMTEiIHk9IjM1NSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+ClpsYXRhbiBJYnJhaGltb3ZpxIcKPC90ZXh0Pgo8cG9seWxpbmUgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlPSIjMDAwMDAwIiBzdHJva2Utd2lkdGg9IjEiIHBvaW50cz0iMjExLDM0NSAyMTEsMzUwICIvPgo8dGV4dCB4PSIyNzAiIHk9IjM1NSIgZHk9IjAuNzZlbSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iOS42Nzc0MTkzNTQ4Mzg3MSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDAwMCI+CkVsbGVuIFdoaXRlCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjI3MCwzNDUgMjcwLDM1MCAiLz4KPHRleHQgeD0iMzI5IiB5PSIzNTUiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpSdWLDqW4gQ2FzdHJvIE1hcnTDrQo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIzMjksMzQ1IDMyOSwzNTAgIi8+Cjx0ZXh0IHg9IjM4NyIgeT0iMzU1IiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KU2FtdWVsIEV0byZhcG9zOyZhcG9zO28gRmlscwo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSIzODcsMzQ1IDM4NywzNTAgIi8+Cjx0ZXh0IHg9IjQ0NiIgeT0iMzU1IiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KS3lsaWFuIE1iYXBww6kgTG90dAo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI0NDYsMzQ1IDQ0NiwzNTAgIi8+Cjx0ZXh0IHg9IjUwNSIgeT0iMzU1IiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KR29uemFsbyBHZXJhcmRvIEhpCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjUwNSwzNDUgNTA1LDM1MCAiLz4KPHRleHQgeD0iNTYzIiB5PSIzNTUiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpTYW1hbnRoYSBNYXkgS2Vycgo8L3RleHQ+Cjxwb2x5bGluZSBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2U9IiMwMDAwMDAiIHN0cm9rZS13aWR0aD0iMSIgcG9pbnRzPSI1NjMsMzQ1IDU2MywzNTAgIi8+Cjx0ZXh0IHg9IjYyMiIgeT0iMzU1IiBkeT0iMC43NmVtIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI5LjY3NzQxOTM1NDgzODcxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMDAwIj4KQ2Fyb2xpbmUgR3JhaGFtIEhhCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjYyMiwzNDUgNjIyLDM1MCAiLz4KPHRleHQgeD0iNjgxIiB5PSIzNTUiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpMdWlzIEFsYmVydG8gU3XDoXJlCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjY4MSwzNDUgNjgxLDM1MCAiLz4KPHRleHQgeD0iNzM5IiB5PSIzNTUiIGR5PSIwLjc2ZW0iIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjkuNjc3NDE5MzU0ODM4NzEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwMDAiPgpLYXJpbSBCZW56ZW1hCjwvdGV4dD4KPHBvbHlsaW5lIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSIxIiBwb2ludHM9IjczOSwzNDUgNzM5LDM1MCAiLz4KPHJlY3QgeD0iNzMiIHk9Ijc1IiB3aWR0aD0iNDEiIGhlaWdodD0iMjY5IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMTMyIiB5PSI4NSIgd2lkdGg9IjQxIiBoZWlnaHQ9IjI1OSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjE5MSIgeT0iOTMiIHdpZHRoPSI0MSIgaGVpZ2h0PSIyNTEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSIyNDkiIHk9IjkzIiB3aWR0aD0iNDEiIGhlaWdodD0iMjUxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iMzA4IiB5PSI5NSIgd2lkdGg9IjQxIiBoZWlnaHQ9IjI0OSIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjM2NyIgeT0iOTYiIHdpZHRoPSI0MSIgaGVpZ2h0PSIyNDgiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI0MjUiIHk9Ijk4IiB3aWR0aD0iNDEiIGhlaWdodD0iMjQ2IiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNDg0IiB5PSIxMDEiIHdpZHRoPSI0MSIgaGVpZ2h0PSIyNDMiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI1NDMiIHk9IjEwMSIgd2lkdGg9IjQxIiBoZWlnaHQ9IjI0MyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjYwMSIgeT0iMTAzIiB3aWR0aD0iNDEiIGhlaWdodD0iMjQxIiBvcGFjaXR5PSIxIiBmaWxsPSIjMDAwMEZGIiBzdHJva2U9Im5vbmUiLz4KPHJlY3QgeD0iNjYwIiB5PSIxMDMiIHdpZHRoPSI0MSIgaGVpZ2h0PSIyNDEiIG9wYWNpdHk9IjEiIGZpbGw9IiMwMDAwRkYiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI3MTkiIHk9IjEwNyIgd2lkdGg9IjQxIiBoZWlnaHQ9IjIzNyIgb3BhY2l0eT0iMSIgZmlsbD0iIzAwMDBGRiIgc3Ryb2tlPSJub25lIi8+Cjwvc3ZnPg==)

## Discussion

From 152k player-match stat lines, only **207 players** cleared the bar of ≥30
shots on target and ≥15 appearances — the finishing elite is a small club:

- **Clinical finishers**: Nikita Parris converts 46.7% of her shots on target,
  Agüero 44.9%, Zlatan and Ellen White 43.5%. The NBA-like conversion rates top
  out around 0.45 — nobody sustains 50%.
- **Volume vs efficiency diverge**: Messi leads G+A/90 at 1.35 _and_ converts
  38.3% — the rare two-way outlier. Khadija Shaw tops pure efficiency (1.44/90)
  on a smaller sample.
- **Position gravity holds**: forwards average 0.359 goals per SoT, midfielders
  0.319, defenders 0.303 — defenders who shoot are disproportionately wasteful.
- The 207-player sample is dominated by players in StatsBomb competitions (World
  Cups, Euros, UCL, select leagues) — this is a best-of-the-best leaderboard,
  not a global ranking.

Caveats: `shots_on_target` quality isn't weighted (a 30-yard strike counts the
same as a tap-in); minutes_played is missing on ~10% of rows (approximated at
90); small samples (min 60 SoT for the conversion table) still produce noisy
rates.

**Limitations.** The analysis is limited to the competitions present in the
database; player-level metrics exist only for StatsBomb-covered tournaments, and
underlying event data may contain errors.

## Conclusion

From 152k player-match stat lines, only 207 players cleared the bar of ≥30 shots
on target and ≥15 appearances — the finishing elite is a small club: Clinical
finishers like Nikita Parris convert 46.7% of their shots on target. Together
these results answer the research question posed in the Introduction and
quantify the pattern across 4,000 matches. The notebook provides a fully
reproducible pipeline from raw CSV extracts to published figures.
