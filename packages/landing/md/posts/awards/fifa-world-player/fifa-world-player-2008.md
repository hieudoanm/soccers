---
author: hieudoan
date: '2026-11-28T21:30'
description:
  "The 2008 FIFA World Player of the Year went to Cristiano Ronaldo. The
  official ballot, the runner-up and a verdict on the season's honours record."
tags: [football, analysis, awards, fifa-world-player, 2008, mars, sqlite]
title: 'FIFA World Player of the Year 2008: Cristiano Ronaldo'
---

# FIFA World Player of the Year 2008: Cristiano Ronaldo

## Abstract

This study examines the 2008 FIFA World Player of the Year through the lens of
its own record: the official result table below reproduces the award exactly as
recorded in the Soccers award data, and the verdict section assesses the winner
against the award's criteria — the voters' preference for the most complete
season — honours first, individual influence second. This notebook reproduces
the official top three from the Soccers award records and evaluates the winner
on the season's honours and individual record. All computation runs in Rust
inside a `.mars` notebook (polars — tables via `mars_table`), and every row is
generated from the extracted CSVs.

## Keywords

**Keywords:** football, analysis, awards, fifa-world-player-of-the-year, 2008,
mars, sqlite

## Table of contents

- [Abstract](#abstract)
- [Keywords](#keywords)
- [Introduction](#introduction)
- [Methods](#methods)
- [Results](#results)
  - [The ballot](#the-ballot)
  - [Verdict](#verdict)
- [Conclusion](#conclusion)

## Introduction

The FIFA World Player of the Year (1991-2009) was voted by the captains and
coaches of the world's national teams alongside journalists — the only award in
this cabinet chosen primarily by peers on the pitch rather than by club form
alone. This notebook reproduces each year's official top three and weighs the
winner against the season's honours record.

> **Did the 2008 winner satisfy the voters better than any other candidate that
> season?**

## Methods

Data were extracted from the Soccers football database (`packages/data`) as CSV
snapshots: `award_winner` (the official finishers, places, points/goals and
season labels), `player` (names where the award record resolves a player id) and
`team` (club names).

The analysis runs entirely in Rust inside the notebook: **polars** loads the
CSVs and filters the FIFA World Player of the Year rows (`award_id = 36`) for
award year 2008; plain Rust resolves player and club names — falling back to the
award record's slug for players not present in `player.csv` (the pre-StatsBomb
generation) — and `mars_table` renders the ballot.

**Criteria.** The verdict section weighs the winner's season on two axes used
throughout this awards series: individual performances (decisive output,
consistency, influence) and collective achievements (league titles, domestic
cups, continental and international honours). For the Golden Shoe the primary
measure is the goal tally itself, with the coefficient system and shared awards
noted where relevant.

**Coverage caveat.** Player-level match statistics in `player_match_stat`/`goal`
exist only for StatsBomb-covered competitions and recent seasons; for most award
years they cannot adjudicate the verdict, so the analysis relies on the honour
record and contemporary standing.

Each code cell produces one output — a table or a short text summary — so
results can be read top to bottom.

## Results

All figures and tables below are computed directly from the extracted data. Each
code cell produces one output — a table, a chart, or a short text summary.

### The ballot

```rust

// ---- FIFA World Player of the Year finishers for the award year ----
use polars::prelude::*;
use std::collections::HashMap;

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
fn col_str(df: &DataFrame, name: &str) -> Vec<String> {
    df.column(name).unwrap().str().unwrap().iter()
        .map(|o| o.unwrap_or("").to_string()).collect()
}
fn load(name: &str) -> DataFrame {
    LazyCsvReader::new(&format!("data/{}.csv", name))
        .finish().expect(name).collect().expect("collect")
}

fn slug_name(external_id: &str) -> String {
    external_id
        .rsplit(':')
        .next()
        .unwrap_or("")
        .split('-')
        .map(|w| {
            let mut c = w.chars();
            match c.next() {
                Some(f) => f.to_uppercase().collect::<String>() + c.as_str(),
                None => String::new(),
            }
        })
        .collect::<Vec<_>>()
        .join(" ")
}

let awd = LazyCsvReader::new("data/award_winner.csv")
    .with_infer_schema_length(Some(100000))
    .finish().expect("award_winner").collect().expect("collect");
let pl = load("player");
let tm = load("team");

let w_award = col_i64(&awd, "award_id");
let w_year = col_i64(&awd, "year");
let w_place = col_i64(&awd, "place");
let w_pid = col_i64(&awd, "player_id");
let w_tid = col_i64(&awd, "team_id");
let w_pts = col_f64(&awd, "points");
let w_goals = col_i64(&awd, "goals");
let w_season = col_str(&awd, "season");
let w_ext = col_str(&awd, "external_id");

let p_id = col_i64(&pl, "id");
let p_name = col_str(&pl, "name");
let mut pmap: HashMap<i64, String> = HashMap::new();
for i in 0..pl.height() {
    pmap.insert(p_id[i], p_name[i].clone());
}

let t_id = col_i64(&tm, "id");
let t_name = col_str(&tm, "name");
let mut tmap: HashMap<i64, String> = HashMap::new();
for i in 0..tm.height() {
    tmap.insert(t_id[i], t_name[i].clone());
}

let year: i64 = 2008;
let mut rows_out: Vec<Vec<String>> = Vec::new();
for i in 0..awd.height() {
    if w_award[i] != 36 || w_year[i] != year {
        continue;
    }
    let name = pmap
        .get(&w_pid[i])
        .cloned()
        .unwrap_or_else(|| slug_name(&w_ext[i]));
    let club = tmap.get(&w_tid[i]).cloned().unwrap_or_else(|| "-".to_string());
    rows_out.push(vec![
        w_place[i].to_string(),
        name,
        club,
        w_pts[i].to_string(),
    ]);
}
rows_out.sort_by_key(|r| r[0].parse::<i64>().unwrap_or(99));

let headers = ["place", "player", "club", "points"];
let table: Vec<Vec<String>> = rows_out;
mars_table(&headers, &table);
println!("award_id 36, year {} — {} row(s)", year, table.len());
```

```text
award_id 36, year 2008 — 3 row(s)
```

| place | player                              | club              | points |
| ----- | ----------------------------------- | ----------------- | ------ |
| 1     | Cristiano Ronaldo dos Santos Aveiro | Manchester United | 935    |
| 2     | Lionel Andrés Messi Cuccittini      | Barcelona         | 678    |
| 3     | Fernando Llorente Torres            | Liverpool         | 203    |

### Verdict

**Verdict: deserved.** Ronaldo's Manchester United won the Premier League and
Champions League double in 2007-08, and he won the Ballon d'Or — a coronation
season. Messi finished second (678 points) despite winning La Liga and the
European Golden Shoe; his Champions League final loss to United was the decisive
collective difference. Ronaldo's edge was the double.

## Conclusion

The 2008 FIFA World Player of the Year ballot is reproduced above exactly as
recorded, and the verdict section weighs Cristiano Ronaldo's season against the
award's own criteria rather than deferring to reputation. The same pipeline can
be re-run for any award year by changing the year filter.
