---
title: A Look Back — Players
description: **A Look Back — Players Edition** is a series of data-driven player studies computed live from the Soccers football database.
author: hieudoan
date: '2026-11-28T20:17'
tags: ['player-analysis']
---

# A Look Back — Players

## Abstract

**A Look Back — Players Edition** is a series of data-driven player studies
computed live from the Soccers football database. Each notebook profiles one
player (or a small positional group) through the match statistics recorded for
them: goals, assists, creative output, defensive actions, discipline and
availability — benchmarked against players in the same position and competition.

This page is the series index. Every notebook below is self-contained: open it,
run the cells, and every table and chart is regenerated from the extracted CSV
snapshots in `mars/posts/data/`.

## Contents

- [Europe](#europe)
- [North America](#north-america)
- [How to read the notebooks](#how-to-read-the-notebooks)

## Europe

### England

**Attackers**

- [Alan Shearer](players/europe/england/attackers/alan-shearer.mars)
- [David Beckham](players/europe/england/attackers/david-beckham.mars)
- [Michael Owen](players/europe/england/attackers/michael-owen.mars)
- [Wayne Rooney](players/europe/england/attackers/wayne-rooney.mars)

**Defenders**

- [Ashley Cole & Gary Neville](players/europe/england/defenders/ashley-cole.mars)
  _(group study; also at `gary-neville.mars`)_
- [Jamie Carragher](players/europe/england/defenders/jamie-carragher.mars)
- [John Terry](players/europe/england/defenders/john-terry.mars)
- [Rio Ferdinand](players/europe/england/defenders/rio-ferdinand.mars)

**Goalkeepers**

- [Joe Hart](players/europe/england/goalkeepers/joe-hart.mars)

**Midfielders**

- [Frank Lampard](players/europe/england/midfielders/frank-lampard.mars)
- [Paul Scholes](players/europe/england/midfielders/paul-scholes.mars)
- [Steven Gerrard](players/europe/england/midfielders/steven-gerrard.mars)

### France

- [Karim Benzema](players/europe/france/attackers/karim-benzema.mars) — attacker
- [Zinedine Zidane](players/europe/france/midfielders/zinedine-zidane.mars) —
  midfielder

### Germany

- [Miroslav Klose](players/europe/germany/attackers/miroslav-klose.mars) —
  attacker
- [Philipp Lahm](players/europe/germany/defenders/philipp-lahm.mars) — defender
- [Mats Hummels](players/europe/germany/defenders/mats-hummels.mars) — defender
- [Bastian Schweinsteiger](players/europe/germany/midfielders/bastian-schweinsteiger.mars)
  — midfielder
- [Toni Kroos](players/europe/germany/midfielders/toni-kroos.mars) — midfielder
- [Mesut Özil](players/europe/germany/midfielders/mesut-ozil.mars) — midfielder

### Italy

- [Andrea Barzagli](players/europe/italy/defenders/andrea-barzagli.mars) —
  defender _(group study)_
- [Fabio Cannavaro](players/europe/italy/defenders/fabio-cannavaro.mars) —
  defender _(group study)_
- [Giorgio Chiellini](players/europe/italy/defenders/giorgio-chiellini.mars) —
  defender _(group study)_
- [Leonardo Bonucci](players/europe/italy/defenders/leonardo-bonucci.mars) —
  defender _(group study)_

### Portugal

- [Cristiano Ronaldo](players/europe/portugal/attackers/cristiano-ronaldo.mars)
  — attacker
- [Luís Figo](players/europe/portugal/attackers/luis-figo.mars) — attacker

### Spain

- [Andrés Iniesta](players/europe/spain/midfielders/andres-iniesta.mars) —
  midfielder
- [Cesc Fàbregas](players/europe/spain/midfielders/cesc-fabregas.mars) —
  midfielder
- [Juan Mata](players/europe/spain/midfielders/juan-mata.mars) — midfielder
- [Sergio Busquets](players/europe/spain/midfielders/sergio-busquets.mars) —
  midfielder
- [Xabi Alonso](players/europe/spain/midfielders/xabi-alonso.mars) — midfielder
- [Xavi](players/europe/spain/midfielders/xavi-hernandez.mars) — midfielder

## North America

### Argentina

- [Lionel Messi](players/north-america/argentina/attackers/leo-messi.mars) —
  attacker _(group study)_
- [Carlos Tevez](players/north-america/argentina/attackers/carlo-tevez.mars) —
  attacker _(group study)_
- [Ángel Di María](players/north-america/argentina/attackers/angel-di-maria.mars)
  — attacker _(group study)_
- [Sergio Agüero](players/north-america/argentina/attackers/kun-aguero.mars) —
  attacker _(group study)_

### Brazil

- [Kaká](players/north-america/brazil/attackers/kaka.mars) — attacker
- [Ronaldinho](players/north-america/brazil/attackers/ronaldinho.mars) —
  attacker
- [Ronaldo](players/north-america/brazil/attackers/ronaldo.mars) — attacker

## How to read the notebooks

Each notebook follows the same structure:

1. **Abstract & Introduction** — the question the study answers.
2. **Methods** — which CSV snapshots are used and how players are identified.
3. **Coverage** — how many recorded appearances the database actually holds for
   the player(s). Sparse coverage is stated explicitly rather than hidden.
4. **Results** — per-match rates (per-90 where relevant), positional benchmarks,
   and head-to-head comparisons for group studies.
5. **Discussion & Conclusion** — interpretation and caveats.

Group studies (marked above) put two or more players in the same notebook so
they can be compared directly; each player still gets a dedicated section, and
every file in the group carries the same analysis under its own title.

**Data note:** player-level coverage in the database varies widely by era and
competition. Notebooks state their sample sizes; treat rates from very small
samples as indicative rather than definitive.
