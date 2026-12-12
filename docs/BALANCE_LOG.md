# Balance log

A running record of the game's balance numbers: what changed, from what to what, and why. Newest release first. Each
release gets one section with a table per area (old -> new, and the reason). The numbers are read from the code
(`src/config.js`, `src/abilityConfig.js`, `src/logic/*.js`) at the time of the release; the code is always the source
of truth, and this file explains how it got there. The player-facing summary is the What's New (`src/patchNotes.js`),
the developer summary is [CHANGELOG.md](../CHANGELOG.md).

How to add a release: put a `## <version>` section above the last one, keep the same areas (economy, enemies, waves,
defenses, buildings, decor), write every changed number as old -> new with its reason, and list anything that shipped
differently from its design under "Deviations".


## 0.18.0

Capacity, selling and the fourth hero. Design: docs/design/v0.18.0-design-capacity.md (weights, capacities and prices,
simulated there) and docs/design/astronaut-hero-draft.md (Captain Case-O). Simulations: `scripts/sim-maxed-base.mjs
--mode=live --waves=150`, seeds 7 / 14 / 4 = 1 / 4 / 8 entrances.

### Economy: Storage upgrades cost more (Brady: too cheap)

At Village Halls 1-8 a Storage upgrade cost 5-22% of the Bitcoin it added and a third of a same-level Mine. Brady
chose to match the Mine on Levels 2-10, then an even rise to 192,000 (+11,520 a level). Shake Storage keeps 1.5x a
same-level Bitcoin Storage. The shop prices (100 and 150) stay. Every price still fits the most Bitcoin a village holds
at the hall that opens it (tests/costs.test.js); the tightest is Level 10 at VH10, 76,800 of 309,500.

| Upgrade to level | Bitcoin Storage, before -> now | Shake Storage, before -> now |
| --- | --- | --- |
| 2 / 3 / 4 / 5 | 100 / 200 / 400 / 800 -> 300 / 600 / 1,200 / 2,400 | 200 / 300 / 600 / 1,200 -> 450 / 900 / 1,800 / 3,600 |
| 6 / 7 / 8 | 1,500 / 3,000 / 6,000 -> 4,800 / 9,600 / 19,200 | 2,300 / 4,500 / 9,000 -> 7,200 / 14,400 / 28,800 |
| 9 / 10 | 12,000 / 24,000 -> 38,400 / 76,800 | 18,000 / 36,000 -> 57,600 / 115,200 |
| 11 / 12 / 13 | 36,000 / 48,000 / 60,000 -> 88,320 / 99,840 / 111,360 | 54,000 / 72,000 / 90,000 -> 132,480 / 149,760 / 167,040 |
| 14 / 15 / 16 | 72,000 / 84,000 / 96,000 -> 122,880 / 134,400 / 145,920 | 108,000 / 126,000 / 144,000 -> 184,320 / 201,600 / 218,880 |
| 17 / 18 / 19 / 20 | 108,000 / 120,000 / 135,000 / 150,000 -> 157,440 / 168,960 / 180,480 / 192,000 | (16 levels) |

### Enemies: 25% more health (Brady: too easy with the new defenses)

`rules.enemyHealth` 1.25 on every wave's `hpMultiplier` (Brady chose a flat raise over a steeper ramp, for every wave,
Siege and Endless, with bounties unchanged). Damage spells divide it out. Live sim on the top-level legacy village,
buildings lost for seeds 7 / 14 / 4 (1 / 4 / 8 entrances):

| Wave | Played, before | Played, now | Hands-off, before | Hands-off, now |
| --- | --- | --- | --- | --- |
| 50 The First Siege | cleared, 0 lost | cleared 0 / 0 / 0 | cleared, 0 lost | cleared 0 / 0 / 0 |
| 100 The Second Siege | cleared, 0 lost | cleared 0 / 0 / 1 | cleared, 0 lost | cleared 0 / 0 / 0 |
| 150 The Final Siege | cleared 1 / 2 / 3 | cleared 5 / 5 / 4 | cleared 2 / 33 / 6 | cleared 16, lost, lost |

A played maxed village still wins every Siege; left alone it now loses the Final Siege from 4 or more entrances, so
it needs spells and hero abilities.

### RV Lab: 10 levels, Fuel Station: 12 levels (Brady)

| Number | Old (v0.17) | New | Why |
| --- | --- | --- | --- |
| RV Lab levels | 5 (VH4-VH8) | 10 (VH4-VH13, one per hall) | Brady: double the lab levels; perks locked behind lab level |
| RV Lab upgrade Shakes (Lv2 ->) | 450 / 1,200 / 1,800 / 5,000 | 500 / 900 / 1,400 / 2,500 / 4,000 / 6,000 / 8,000 / 10,000 / 12,000 | each fits the Shake cap of its hall (VH5 1,000 ... VH13 20,000) |
| Path tier T needs lab level | T | 2T - 1 (Tier 5 at Level 9, VH12) | a Level 1-2 lab researches Tier 1 only |
| Mastery tier needs lab level | 3 / 4 / 5 / 5 / 5 | 2 / 4 / 6 / 8 / 10 | every even lab level opens something |
| Fuel Station levels | 8 (VH2-VH10) | 12 (VH2-VH13, one per hall) | Brady |
| Fuel Station upgrade Shakes (Lv2 ->) | 150 / 300 / 500 / 900 / 1,500 / 2,700 / 4,500 | 150 / 300 / 500 / 800 / 1,200 / 1,800 / 2,700 / 3,600 / 4,500 / 6,000 / 7,500 | fits each hall's Shake cap |
| Spell opens at station level | 1 / 2 / 3 / 4 / 5 / 7 | 1 / 3 / 5 / 7 / 9 / 11 | a new spell every odd level |
| Spell strength | +8% every level (+56% at 8) | +12% every even level (+72% at 12) | power every even level |

Deviation: spells and tiers now open later by Village Hall (Freeze VH4 -> VH6, Lightning VH8 -> VH12; Tier 5 VH8 ->
VH12). Villages from v0.17 keep what they had (save 14 moves their levels up).

### Waves: a Siege every 25 waves (Brady)

| Wave | Before | Now | Capacity (Space, VH12) |
| --- | --- | --- | --- |
| 20, 30 | Boss Wave | a rotating theme, next to The Vanguard | |
| 25 | themed wave | The Vanguard: 2 Da Baby Cars featured, escort 1.25x, bonus 1.5x bounty | 900 (wave 24: 683) |
| 50 | Boss Wave | The First Siege: Da Baby Car + 4 giants featured, escort 1.5x, bonus 2x bounty | 3,176 (wave 49: 2,033) |
| 70, 80 | Boss Wave | a rotating theme, next to The Onslaught | |
| 75 | themed wave | The Onslaught: Da Baby Car, Tropy + 4 giants, escort 1.75x, bonus 1.5x bounty | 5,913 (wave 74: 3,252) |
| 100 | Boss Wave | The Second Siege: 2 Da Baby Cars, Tropy + 4 giants, escort 2x, bonus 2x bounty | 8,954 (wave 99: 4,367) |
| 120, 130 | Boss Wave | a rotating theme, next to The Warpath | |
| 125 | themed wave | The Warpath: 2 Da Baby Cars, 2 Tropies + 4 giants, escort 2.5x, bonus 1.5x bounty | 13,662 (wave 124: 5,420) |
| 150 | The Final Siege (3x) | unchanged | 19,370 (wave 149: 6,343) |

Each Siege is bigger than the last and a bigger step over the wave before it: 1.3x, 1.6x, 1.8x, 2.0x, 2.5x, 3.1x.
Hands-off live sim on the top-level village cleared 25, 50, 75 and 100 with no building lost, 125 with 3 and 150 with 4;
a village at those waves is far weaker, so they're meant as hard checks before the Final Siege, retried like any lost
wave.

### Buildings: capacity replaces per-type limits

| Village Hall | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Defense Capacity | 2 | 4 | 11 | 16 | 22 | 31 | 37 | 43 | 49 | 54 | 67 | 79 | 90 | 101 | 111 | 121 | 129 | 136 | 142 | 147 |
| Economy Capacity | 3 | 4 | 8 | 9 | 11 | 12 | 15 | 16 | 18 | 19 | 22 | 23 | 24 | 25 | 26 | 27 | 28 | 29 | 30 | 32 |
| Trap Capacity | 0 | 0 | 0 | 0 | 0 | 3 | 4 | 4 | 5 | 5 | 5 | 5 | 6 | 6 | 6 | 6 | 6 | 6 | 7 | 7 |

Weights: Cannon, Locklair Tower, Litman Mortar, Gandolf Tower, Spear Thrower, MultiTurret 1; Firework Launcher, KSI
Tower, F.L.O.C.K Tower 2; Tower of Rah 3; the Diddypult 4; Mousetrap 1; Bitcoin Mine, Shake Collector 1; Villager House
2. A merged defense counts twice. Why: every hall's capacity is at least v0.17's maximum village counted in these
weights (tests/townHalls.test.js), and Hall 20's 147 Defense / 32 Economy points are exactly v0.17's maximum, so the
waves stay fair for a village built the old way; the weights make each point worth about the same.

### Buildings: unlock halls

| Type | v0.17 | v0.18 |
| --- | --- | --- |
| Locklair Tower | 2 | 1 |
| Firework Launcher | 3 | 5 |
| Mousetrap (Trap Capacity) | 2 | 6 |
| DJ Babyface | 5 | 6 |
| Gandolf Tower | 3 | 7 |
| Spear Thrower | 3 | 9 |
| MultiTurret | 4 | 11 |
| KSI Tower | 5 | 12 |
| Tower of Rah | 6 | 13 |
| The Diddypult | 10 | 14 |

Why (design doc section 4): counters first, power late, something new on every hall up to VH14 and VH15 kept for the
fourth hero; buildings already owned stay.

### Defenses: prices by capacity point

Top level = 115,200 Bitcoin per point; each level below is half the one above. Merge fee (Bitcoin) = the top level.

| Type (points) | v0.17 Level 1 -> top | v0.18 Level 1 -> top | v0.17 merge | v0.18 merge |
| --- | --- | --- | --- | --- |
| Cannon (1) | 150 -> 76,800 | 225 -> 115,200 | 76,800 | 115,200 |
| Locklair Tower (1) | 250 -> 128,000 | 225 -> 115,200 | 128,000 | 115,200 |
| Litman Mortar (1) | 400 -> 204,800 | 225 -> 115,200 | 204,800 | 115,200 |
| Gandolf Tower (1) | 600 -> 307,200 | 225 -> 115,200 | 307,200 | 115,200 |
| Spear Thrower (1) | 900 -> 280,000 | 225 -> 115,200 | 280,000 | 115,200 |
| MultiTurret (1) | 1,000 -> 240,000 | 225 -> 115,200 | 240,000 | 115,200 |
| Firework Launcher (2) | 500 -> 256,000 | 450 -> 230,400 | 256,000 | 230,400 |
| KSI Tower (2) | 3,000 -> 120,000 | 450 -> 230,400 | 120,000 | 230,400 |
| F.L.O.C.K Tower (2) | 600 -> 150,000 | 450 -> 230,400 | 150,000 | 230,400 |
| Tower of Rah (3, 8 levels) | 5,000 -> 50,000 | 2,700 -> 345,600 | 50,000 | 345,600 |
| The Diddypult (4, 5 levels) | 30,000 -> 170,000 | 28,800 -> 460,800 | 170,000 | 460,800 |

Unchanged: Mousetrap, Bitcoin Mine, Shake Collector, Villager House. Selling refunds 50% of what was really paid
(`paid`; older buildings from the v0.17 column).

### Heroes: Captain Case-O (new)

| Level | Health | Damage / bullet | DPS cold (2/s) | DPS full spin (10/s) | Queen DPS | Full / Queen | Zero-G |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 4,000 | 32 | 64 | 320 | 200 | 1.60 | 3 s |
| 5 | 5,012 | 41 | 82 | 410 | 260 | 1.58 | 3.25 s |
| 10 | 6,644 | 57 | 114 | 570 | 360 | 1.58 | 3.5 s |
| 15 | 8,808 | 79 | 158 | 790 | 498 | 1.59 | 3.75 s |
| 20 | 11,676 | 110 | 220 | 1,100 | 688 | 1.60 | 4 s |

Pad: 300,000 Bitcoin, then 4,000 -> 15,000 Shakes (Levels 2-15 at VH15; 16-20 15,000 each at VH16-20); pad health =
the Queen's altar x 1.3. Minigun: spin-up 2.5 s, wind-down 0.5/s, 1 heat a bullet, overheat at 100 for 3 s, cools 20/s
after 0.5 s. Zero-G: radius 3, +25% damage taken, bosses slowed 40%. Why: full spin out-damages the Queen by 1.6x
(the spec's target) but cold he does 0.32x, so he pays off only when he can keep firing, and the overheat after 100
shots (10 s at full spin) forces breaks.

### Waves: the Final Siege (wave 150) with capacity and Case-O

| Village | Play | v0.18 without Case-O (buildings lost, seeds 7 / 14 / 4) | v0.18 with Case-O |
| --- | --- | --- | --- |
| legacy (v0.17's maximum) | played | cleared 7 / 5 / 0 | cleared 1 / 2 / 3 |
| legacy | hands-off | cleared 1, lost (33), cleared 7 | cleared 2 / 33 (Hall 78%) / 6 |
| value mix | played | cleared 9 / 15 / 7 | cleared 8 / 14 / 10 |
| value mix | hands-off | lost all 3 | lost all 3 |

(v0.17 for comparison: played 4 / 2 / 2 lost, hands-off 2 of 3 cleared.) The Siege needs no retuning for capacity.
With Case-O the hands-off legacy village clears seed 14 too, barely (33 buildings lost, the Hall at 78%): flagged for
Brady, not retuned.

### Deviations

- Mission Control (Case-O's path C) shipped as a self-support path (Target Lock mark, Thrusters, Heat Shield, Supply
  Drop, Orbital Strike) instead of the draft's air-defense range aura and invisible-enemy spotting: always-on village
  boosts swing the hands-off Siege, so his power stays in his gun and in Zero-G.

## 0.17.0

The late game (Fixes and Features 8). Designs: docs/design/v0.17.0-design-bosses.md (bosses and schedule) and
docs/design/v0.17.0-design-lategame.md (Siege, Endless, Overdrive, with the simulation tables). The test village
for every simulated number below is `scripts/sim-maxed-base.mjs`'s maxed VH20 base (93 buildings, 46 merged, no
Overdrive), seeds 7 / 14 / 4 = 1 / 4 / 8 entrances.

### Enemies: a new boss (`boss: true`)

Brief's starting values, all kept. Boss hits don't grow with the wave (like Da Baby Car); their health does.

| Boss | HP | Speed | Space | Bounty | Debut | Ability |
| --- | --- | --- | --- | --- | --- | --- |
| Tropy (`tropy`, air; built as the Brainrot Blimp) | 7,000 (71,890 at wave 60) | 0.35 | 35 | 200 | wave 60 | Bombs the hall 250 / 2.5 s; crash 500 within 2 tiles, then Da Baby Car's army (6, +1 per 5 waves past 10, up to 24) |

### Enemies: two supports

| Enemy (key) | Layer | HP | Speed | Damage / interval | Space | Debut | `baseCount` | Bounty | Shakes per kill | Ability |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Steve (`steve`) | ground | 320 | 0.8 | 18 / 1.2 s (melee) | 3 | 42 | 1 | 15 | 1.5 | Level Up: every 8 s, non-boss enemies within 3 tiles (himself too) +1 level, max 3; per level +20% HP (healed), +15% damage, +5% speed |
| Rizzler (`rizzler`) | ranged (5.5) | 280 | 0.9 | 25 / 1.6 s | 3 | 45 | 1 | 15 | 1.5 | Dazzle: after 9 s attacking, his defense target shoots other defenses for 5 s with its base attack x 0.4 |

Why: Brady asked for supports, not tanks. First draft Steve 1,000 HP / Space 6 and Rizzler 520 / 5 read as tanks
(167 HP per Space, beside the Tank's 180) and, as Boss Wave headliners, pushed wave 40's DPS to +31% of v0.15. Now
107 and 93 HP per Space, under Bobrini's 130 (the other support): their worth is the ability, and a defense that
picks them out removes it. Dazzled shots use base attacks only (Brady): perks never make a tower a worse traitor.
Debuts: wave 42 and 45; at 37 (any of 34-39, wave stage 9) Steve's Space rounding took the stage 5.1% over its
capacity (the band is 5%). Wave strength stays within 10% of v0.15 at waves 5-60 (tests/v016enemies.test.js).
Sims after (live, seeds 7 / 14 / 4): wave 100 cleared on all three with 0 buildings lost, played and hands-off; wave
150 played cleared 1 / 4 / 8 entrances (4 / 2 / 2 buildings lost), hands-off cleared 1 and 4 (4 and 12 lost) and
fell on 8 (42 lost): the same outcomes as before them.

### Waves

| What | Old | New | Reason |
| --- | --- | --- | --- |
| 2nd regular boss slot (from wave 34) | Da Baby Car | the met new bosses in turn (`floor(n / 2) mod met`); Da Baby Car until Tropy is met (then always Tropy, the only new boss) | New bosses replace a Da Baby Car, so meeting one adds no boss pressure. |
| Boss Wave bosses | 3 Da Baby Cars (90 Space on top) | + 1 of each met new boss (Tropy): 125 Space from wave 60 | Brief: one of each unlocked boss. |
| Air Raid boss | none | 1 Tropy once met | Brief. |
| Wave 150 | a Boss Wave (3 Da Baby Cars in v0.16) | The Final Siege: every boss in How to Play's Bosses tab, 2 each (Da Baby Car, Tropy, Grimace, Glurbo, Patapim, Lirili; 224 Space, the giants featured on top of the escort's own, unpacked, at the front of their entrances), escort Space x3 (capacity 19,370), spawned at the 1x cadence | With 2 Da Baby Cars and 2 Tropys: active play cleared 1/4/8 entrances (1/5/4 buildings lost), hands-off cleared 1 (0 lost) and fell on 4 and 8; at 4x active still cleared all three (2/3/12 lost) and hands-off fell on all three. With every boss (Brady; the real wave, `--mode=live`): active cleared all three (3/7/1 lost), hands-off cleared 1 and 4 (3 and 20 lost) and fell on 8 (48 lost). 3.5x: active 4/4/7 lost, hands-off cleared 1 and 4 (3 and 15 lost) and fell on 8, so 3x stays: the hands-off result on 4 entrances doesn't follow the escort size. |
| Health past the Siege | linear +0.05 a wave (x8.50 at 151, x9.70 at 175, x10.95 at 200) | x8.45 (wave 150's) x 1.03 a wave (x8.70, x17.69, x37.04) | Endless needs real escalation; counts, packing and bosses unchanged. Waves 151, 160 and 175 cleared with 0 buildings lost (active). |
| Endless retry | the wave just lost | the last checkpoint: the Siege clear, then every 10 clears | Brief: a loss ends the run, the furthest wave stays the score. |
| Replayed wave pay | full | 25% of wave Bitcoin and Shakes | No farming; new waves and mine/collector income at full. |
| Spawn rate from 1-3 entrances (from wave 5) | 1 every 0.8 s from one entrance (0.8 + 0.1 per extra open entrance) | at least 3.6 a second over the planned entrances: 1 entrance 3 every 0.83 s; 2 entrances 1 every 0.56 s (one open), then 2 every 1.1 s each; 3 entrances 1 every 0.83 s each (two or more open) | Brady: one-sided waves trickled in. 4+ entrances unchanged; the crowd-cap pack still stretches every gap. |

### Late game: Overdrive

| Level | 1 | 10 | 25 | 50 | 100 |
| --- | --- | --- | --- | --- | --- |
| Damage and HP bonus (`0.5 x (1 - 0.97^level)`) | +1.50% | +13.13% | +26.65% | +39.10% | +47.62% |

Price 50,000 Bitcoin + 1,500 Shakes at Level 1, x1.1 a level, capped at 900,000 / 25,000 (from levels 32 / 31): both fit
an unresearched VH20's 1,095,500 Bitcoin and 27,550 Shakes. 15 tracks (12 defense types, 3 heroes at Level 20).

### Late game: Village Hall perks

New tree (`registerPerkTree('townHall')`), no Overdrive for the hall. The question for every path: does it change who
wins the Final Siege (wave 150, 3x escort) on the maxed test village? Played clears and hands-off falls on 4 and 8 is
the target ("play decides"). `node scripts/sim-maxed-base.mjs --mode=siege --waves=150 --seeds=7,14,4 --escorts=3
--hall=<path> [--hands-off]`; buildings lost per seed (1 / 4 / 8 entrances), L = lost the wave (Hall at 0%).

| Hall path | Played | Hands-off |
| --- | --- | --- |
| none | 1 / 5 / 4 | 0 / 43 L / 60 L |
| A Command, always-on aura, first build (5+5+10% fire rate, 10 tiles, +10% damage) | 3 / 6 / 6 | 3 / 5 / 16 (clears all) |
| A Command, always-on aura (3+3+4% fire rate, 9 tiles, +5% damage) | 3 / 2 / 3 | 0 / 11 / 14 (clears all) |
| A Command, always-on aura at a flat 2% fire rate (4 and 8 entrances only) | | - / 39 L / 5 |
| A Command, always-on aura at a flat 5% fire rate (4 and 8 entrances only) | | - / 41 L / 47 L |
| **A Command, rally for 10 s after a spell cast (shipped: 10+10+10% fire rate, 9 tiles, +15% damage)** | 1 / 5 / 4 | 0 / 43 L / 60 L |
| B Treasury | 1 / 5 / 4 | 0 / 43 L / 60 L |
| C Bulwark | 1 / 5 / 4 | 0 / 45 L / 64 L |

Hands-off sits on a knife edge: any always-on boost from the hall flips it, and not in step with its size (2% cleared
8 entrances, 5% lost both, 10% cleared both). Tying Command to spell casts keeps hands-off exactly where it was; the
sim's player only casts under pressure (4+ enemies within 10 tiles, or the hall under 87%), which never happened, so
its played runs show no rally either. Bulwark's stomp and armor only act below 40% / 30%, too late to save the
hands-off runs, and the played runs never got the hall below 100%.

### Villager Houses

| What | Old | New | Reason |
| --- | --- | --- | --- |
| Brave Gnomes under fire | repair at half speed, always | stop once the wave enrages | A lone packed enemy out of every defense's reach could never out-damage the repairs, so the wave never ended. |

### Deviations

- **Skibidi Drill, Tung Tung Tronco and Crocadillo Catapult cut** (Brady, after the build): only the Blimp ships,
  renamed **Tropy** (a flying cat lobster, new pictures, same numbers), so the Siege has 4 bosses (130 Space), not 10.
  Underground waves have no theme boss.
- **Bosses tab:** the brief moved the old giants to Ground; Brady kept the pre-v0.17 tab (Space 10+) plus every boss.
- **Tropy's army:** the brief said "8, +1 every 5 waves"; Da Baby Car's real rule is 6, +1 every 5 waves past wave 10.
  Tropy shares that config.
- **Siege escort:** the starting design had 4x with two Da Baby Cars only (`singleBossEscortMultiplier`, still used if
  Da Baby Car is the only boss installed); with the final roster it is 3x.


## 0.16.1

### Buildings: the Village Bell (10 levels)

Brady: 10 levels instead of 5, stats adjusted per level, and every upgrade costs Bitcoin and Shakes. The old Levels 1-5
become 1, 3, 5, 7, 9 (save version 11 moves a saved bell there), keeping their picture, hall and HP, with the same or
better ring and pulse; Level 10 is new.

| Level | Cost | Needs | HP | Ring boost | Ring time | Pulse every | Pulse radius | Was |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 (rebuild) | 2,000 Bitcoin | VH3 | 1,000 | x1.5 | 60 s | 8 s | 4 | old 1, unchanged |
| 2 | 6,000 + 200 Shakes | VH4 | 1,120 | x1.6 | 60 s | 8 s | 4 | new |
| 3 | 10,000 + 300 | VH5 | 1,250 | x1.75 | 60 s | 8 s | 4 | old 2 (10,000 Bitcoin) |
| 4 | 20,000 + 600 | VH6 | 1,400 | x1.85 | 65 s | 8 s | 4 | new |
| 5 | 40,000 + 1,200 | VH8 | 1,563 | x2.0 | 70 s | 7 s | 4 | old 3 (60 s, 8 s) |
| 6 | 70,000 + 2,000 | VH9 | 1,750 | x2.1 | 70 s | 7 s | 4.5 | new |
| 7 | 120,000 + 3,500 | VH11 | 1,953 | x2.25 | 75 s | 7 s | 4.5 | old 4 (60 s, 8 s, 4 tiles) |
| 8 | 180,000 + 5,000 | VH12 | 2,200 | x2.35 | 80 s | 6.5 s | 4.5 | new |
| 9 | 250,000 + 7,500 | VH14 | 2,441 | x2.5 | 90 s | 6 s | 5 | old 5, unchanged |
| 10 | 350,000 + 10,000 | VH16 | 2,750 | x2.75 | 100 s | 6 s | 5 | new |

Why: the Bitcoin prices keep the old levels' prices at their old halls; the new levels sit between them. The Shakes are
about a third of the Bitcoin's value at 10 Bitcoin a Shake, and each fits the Shake cap of its hall (VH4 700 ... VH16
27,350; tests/bell.test.js). The rebuild stays Bitcoin only (it is a rebuild, and a VH3 village holds at most 450
Shakes). Pulses per minute go 7.5 -> 10 and the radius 4 -> 5 over the 10 levels.

## 0.16.0 (iBTD Fixes and Features 7)

Design: [docs/design/v0.16.0-design.md](design/v0.16.0-design.md) (sections 1-15, and its "As built" section).

### Economy: 1 Shake = 10 Bitcoin

**Why:** Shakes had no fixed value against Bitcoin (prices were set as if a Shake were 15 Bitcoin, incomes had no rule).
The brief fixed the rate at 10:1. Every Bitcoin number stays; every Shake number comes from its Bitcoin twin / 10.
Shake prices, which have no Bitcoin twin, were valued at the old 15 Bitcoin per Shake (so x1.5), then trimmed where they
wouldn't fit the largest Shake cap at the hall where they open (`tests/shakes.test.js` checks every price fits).

| Item (config key) | v0.15.11 | v0.16.0 | Rule |
| --- | --- | --- | --- |
| `rules.shakeGoldValue` | 15 | 10 | the brief |
| Shake Collector production, Shakes/s, L1-10 (`shakeCollector.levels[].production`) | 0.078, 0.117, 0.156, 0.195, 0.254, 0.312, 0.39, 0.468, 0.566, 0.663 | 0.2, 0.4, 0.6, 0.9, 1.2, 1.8, 2.4, 3.1, 3.9, 4.8 | same-level Bitcoin Mine / 10 |
| Shake Collector stock, L1-10 (`stockCap`) | 160, 230, 310, 420, 550, 680, 830, 1,010, 1,220, 1,460 | 12, 30, 54, 90, 144, 242, 361, 522, 736, 1,015 | Mine stock / 10 (fills in about 1-3.5 min, like a mine) |
| Shake Storage capacity, L1-16 | 1,050, 1,700, 2,100, 3,250, 4,400, 5,050, 6,500, 7,000, 7,650, 9,100, 10,000, 11,300, 12,350, 13,650, 14,950, 16,250 | 100, 200, 350, 550, 800, 1,200, 1,800, 2,700, 4,050, 6,100, 7,300, 8,500, 9,700, 10,900, 12,100, 13,300 | Bitcoin Storage same level / 10 |
| Village Hall `shakeCapacity`, ruin and VH1-20 | ruin 100, then 100 x level (VH20 2,000) | ruin 50, VH1 50, VH2 75, VH3 100, VH4 150, VH5 200, then +50 per hall to VH20 950 | hall Bitcoin capacity / 10 |
| `rules.hallShakeIncome` | 1 a minute at VH1 + 0.5 per level (1 to 10.5 a minute) | `{ base: 0.1, perLevel: 0.05, batch: 1 }` a second (6 to 63 a minute) | hall Bitcoin income / 10 |
| Shakes per kill | per-kind `researchPoints` (grunt 1 ... Da Baby Car 50) | bounty / 10 (grunt 0.3, tank 2.5, Da Baby Car 15), fractions carried in `state.rpFrac` | bounty / 10 |
| `rules.researchPointsPerWave` (x wave number) | 22 | 33 | the old value at 15 Bitcoin, now at 10 (the wave pays no base Bitcoin to divide) |
| Largest Shake cap (hall + allowed Shake Storages at top level) | VH20 34,500 | VH3 450, VH4 700, VH5 1,000, VH6 1,450, VH7 2,100, VH8 5,750, VH9 8,500, VH10 12,650, VH11 15,100, VH12 17,550, VH13 20,000, VH14 22,450, VH15 24,900, VH20 27,550 | follows from the rows above |

| Shake price | v0.15.11 | v0.16.0 | Notes |
| --- | --- | --- | --- |
| RV Lab research T1-5 (`ABILITY_COSTS.research`) | 80, 240, 600, 1,400, 3,000 | 120, 360, 900, 1,800, 4,500 | T4 trimmed (1.5x = 2,100, the whole VH7 cap) |
| Path reset | 50% of the picks' cost | 50% of the picks' cost | formula kept (`rules.respecShare`) |
| RV Lab L2-5 | 300, 800, 2,000, 4,000 | 450, 1,200, 1,800, 5,000 | L4 (VH7) and L5 (VH8) trimmed to fit |
| Fuel Station L2-8 | 100, 200, 350, 600, 1,000, 1,800, 3,000 | 150, 300, 500, 900, 1,500, 2,700, 4,500 | L2 needs the VH3 Shake Storage (a bare VH3 hall holds 100) |
| Brewing: rage, heal, freeze, heat, invisibility, lightning | 40, 50, 80, 100, 120, 180 | 60, 75, 120, 150, 180, 270 | perks' % discounts kept |
| Merges (Shake part) | 3,000 (Diddy Trebuchet 3,500) | 4,500 (Diddy Trebuchet 5,250) | Bitcoin part unchanged |
| Mastery T1-5 (`masteryPrices.costs`) | 1,200, 2,000, 3,000, 4,200, 5,600 | 1,800, 3,000, 4,500, 6,300, 8,400 | Bitcoin part unchanged; the Great Pyramid of Rah: 1,800, 3,000, 4,500, 4,750, 5,000 (see Deviations) |
| Brisket King L2-20 | 150, 250, 400, 650, 1,000, 1,600, 2,500, 4,000, 6,000, 7,000, 7,500, 8,500, 9,000, then 10,000 x6 | 225, 375, 600, 900, 1,300, 1,850, 3,750, 6,000, 9,000, 10,500, 11,250, 12,750, 13,500, then 15,000 x6 | L5-7 trimmed to fit VH5-7 |
| Hatsune Queen L2-20 | 1,500 ... 4,500 (L2-8), 5,000, 5,500, 6,000, 7,000, 8,000, 9,000, then 10,000 x6 | 2,250, 2,750, 3,250, 3,750, 4,250, 4,750, 5,000 (L2-8), 7,500, 8,250, 9,000, 10,500, 12,000, 13,500, then 15,000 x6 | L3-8 trimmed to the VH8 cap |
| Locklair Mage L2-20 | 2,000 ... 10,000 (+500 a level), 10,000 x2 | 3,000 ... 15,000 (+750 a level), 15,000 x2 | |
| Rebuilding a Shake-priced level (Bitcoin) | max(build, cost x 15) x 0.3 | max(build, cost x 10) x 0.3 | about the same Bitcoin, since the costs are 1.5x |

**What it does to income** (computed for the design, from the numbers above):

| | v0.15.11 | v0.16.0 |
| --- | --- | --- |
| VH10, 3 Shake Collectors at Level 10, per hour | 7,160 + hall 330 | 51,840 + hall 1,980 |
| Wave 20 (plain): kills + clear | 755 + 440 = 1,195 | 226 + 660 = 886 |
| Wave 40 (plain): kills + clear | 2,276 + 880 = 3,156 | 689 + 1,320 = 2,009 |

So Shake income moves from raids to Shake Collectors, and Collectors fill in minutes instead of about half an hour.

**Gnomes at Shake Collectors** (new): 2 per Mine or Collector, one round at a time, closest home first. A gnome at a
Collector makes the Collector's base production x its house share x DJ boost and perks, so exactly 1/10 of what it would
mine at a same-level Mine, carried to a Shake Storage or the Village Hall.

**Older saves:** the Shake balance is cut to the new cap on every load (a VH10 village with 19,000 Shakes keeps 12,650),
and each Shake Collector's stock to its new stock cap.

### Enemies

New enemies (`CONFIG.enemies`):

| Enemy (key) | Layer | HP | Speed | Damage / interval | Space | Debut wave (`fromWave`) | `baseCount` | Bounty | Shakes per kill | Ability |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Ballerina Cappuccina (`ballerina`) | ground | 140 | 1.35 | 12 / 1 s (range 0.5) | 2 | 8 | 2 | 10 | 1 | Pirouette: every 5 s she spins for 2 s (first spin 1-3 s after spawning); single-target hits aimed at her miss |
| Fruli Frula (`fruli`) | air, melee | 70 | 1.5 | 9 / 0.6 s | 1 | 9 | 5 (whole packs) | 4 | 0.4 | packs of 4-6, 0.15 s apart from one entrance |
| Glurbo Fruttodrillo (`glurbo`) | ground | 2,400 | 0.5 | 300 / 2.5 s (range 0.6) | 15 | 31 | 1 | 60 | 6 | targets the nearest building, walls included |
| Bobrini Cocosini (`bobrini`) | ground | 650 | 0.8 | 16 / 1.5 s (range 0.5) | 5 | 16 | 1 | 20 | 2 | Coconut Water: each attack heals every enemy within 2.5 tiles (itself too) 4% of max HP (bosses 1%); never armor |

Why: the Ballerina is a fragile fast dodger like Cappuccino Assasino (150 HP, bounty 10) and Tralalero (180 HP, 12) that
punishes single-target defenses; Fruli is the first air swarm (the Bombadillo Crocadillo is a single bomber), so multi-target anti-air
has a job; Glurbo is a pure damage tank and wall opener (120 DPS, about 4x Lirili); Bobrini is a support healer sturdy
enough (Big Yahu's 650 HP) to reach the fight. Bounties sit beside the enemies of the same weight (Lirili / Patapim 60,
Rahhh Skeleton 20).

Debut changes (existing enemies):

| Enemy | `fromWave` v0.15.11 | v0.16.0 | Why |
| --- | --- | --- | --- |
| John Pork (`pork`) | 10 | 11 | a debut took the place of Boss Wave 10, so a player going in order never met it |
| Brr Brr Patapim (`patapim`) | 40 | 41 | the same for Boss Wave 40 |

No other existing enemy's HP, speed or damage changed. Debuts in a full playthrough (waves 1-60, tested): Ballerina 8,
Fruli 9, John Pork 11, Skibidi Toilet 14, Bri Bri Bicus Dicus 15, Bobrini 16, Rahhh Skeleton 18, Frigo Camillo 19, La
Vaca Saturno 23, Quandale Dingle 24, Big Yahu 28, Bombombini Gusini 29, Glurbo 31, Lirili Larila 34, Brr Brr Patapim
41, Grimace Golem 48; Boss Waves at 10, 20, 30, 40, 50. When two debuts fall on one wave the second moves to the next.

**Space** (new, `space` on every enemy: how much wave capacity it takes, roughly by toughness):

| Enemy | Space | Enemy | Space | Enemy | Space |
| --- | --- | --- | --- | --- | --- |
| Tung Tung Tung Sahur (grunt) | 1 | John Pork (pork) | 4 | Big Yahu (yahu) | 6 |
| Cappuccino Assasino (slinger) | 2 | Skibidi Toilet (toilet) | 3 | Bombombini Gusini (bombo) | 8 |
| Mr. Least (thief) | 1 | Bri Bri Bicus Dicus (bicus) | 4 | Lirili Larila (lirili) | 10 |
| Bombadillo Crocadillo (bomber) | 3 | Bobrini Cocosini (bobrini) | 5 | Brr Brr Patapim (patapim) | 10 |
| Tralalero Tralala (shark) | 2 | Rahhh Skeleton (skeleton) | 5 | Grimace Golem (grimace) | 12 |
| Boneca Ambalabu (breaker) | 2 | Frigo Camillo (frigo) | 6 | Glurbo Fruttodrillo (glurbo) | 15 |
| Neegy Balloon (balloon) | 6 | Da Baby Car (babycar) | 30 | Neegy (neegy, spawned) | 2 |
| Ballerina Cappuccina (ballerina) | 2 | La Vaca Saturno (vaca) | 8 | Skeleton (bones, spawned) | 1 |
| Fruli Frula (fruli) | 1 | Quandale Dingle (quandale) | 4 | Chimpanzini Bananini (chimp, spawned) | 1 |
| Tripi Tropi Tropi Tripa (tank) | 5 | | | | |

Spawned troops show their Space in How to Play but never use wave capacity.

### Waves: capacity by Space

**Why:** waves were sized by enemy counts; with Space they're sized by what they hold, so a new kind never makes a wave
bigger (it takes its Space out of the regular troops), and the brief asked to keep difficulty the same at each wave.

- `waveCapacity(n)` = round(`rules.waveCapacity[stage - 1]` x (1 + 0.08 (n - 1))), the 8%-a-wave count ramp of
  `rules.waveRamp.countPerWave`. HP keeps the `hpPerWave` ramp. Da Baby Cars add 30 each on top.
- `rules.waveCapacity` = each stage's v0.15 base wave measured in Space:

| Stage (from wave) | 1 (1) | 2 (4) | 3 (7) | 4 (10) | 5 (14) | 6 (18) | 7 (23) | 8 (28) | 9 (34) | 10 (40) | 11 (48) | 12 (56) | 13 (65) | 14 (75) | 15 (85) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| v0.15 base count | 7 | 15 | 33 | 40 | 87 | 97 | 108 | 116 | 128 | 134 | 158 | 167 | 173 | 179 | 186 |
| Capacity | 7 | 17 | 50 | 71 | 162 | 193 | 230 | 265 | 311 | 351 | 420 | 443 | 466 | 479 | 494 |

- A later kind takes its base Space (`baseCount` x `space`, grown per stage) out of `rules.lateKindPool` (grunt,
  slinger, bomber, tank, shark, thief) in proportion, each cut at most `lateKindMaxCut` (0.55). This replaced
  `lateKindOffset` (70% of its HP taken back).
- Theme mixes changed for the new enemies (shares): Air Raid bomber .45, fruli .08, balloon .24, vaca .1, bombo .13;
  Bone March skeleton .5, bicus .3, bobrini .2; Iron Legion bicus .6, tank .25, bobrini .15; Goo Parade grimace .45,
  glurbo .15, grunt .25, tank .15; Siege tank .7, lirili .1, glurbo .12, breaker .065. `headlinerCap.kinds` adds
  ballerina, bobrini and glurbo. Boss Waves: `skip: ['glurbo']` (he's never the boss headliner), `capMult` 3.5.

**Difficulty check** (total HP and DPS of the wave, v0.16 against a baseline of the v0.15 algorithm with the new debut
waves; pinned by `tests/v016enemies.test.js` against `tests/fixtures/wave-strength-v0.15.json`):

| Wave | Type | Raw v0.15 HP / DPS | Baseline HP / DPS | v0.16 HP / DPS | HP x | DPS x |
| --- | --- | --- | --- | --- | --- | --- |
| 5 | plain | 2,106 / 180 | 2,106 / 180 | 2,106 / 180 | 1.000 | 1.000 |
| 10 | plain | 15,740 / 940 | 14,892 / 934 | 15,769 / 1,057 | 1.059 | 1.132 |
| 10 | boss | 17,639 / 675 | 17,320 / 751 | 17,929 / 819 | 1.035 | 1.091 |
| 15 | plain | 58,237 / 2,509 | same | 59,153 / 2,651 | 1.016 | 1.057 |
| 20 | plain | 128,495 / 3,570 | same | 128,354 / 3,719 | 0.999 | 1.042 |
| 20 | boss | 151,508 / 2,241 | same | 151,661 / 2,051 | 1.001 | 0.915 |
| 30 | plain | 370,192 / 6,047 | same | 372,298 / 6,108 | 1.006 | 1.010 |
| 40 | plain | 1,071,301 / 9,241 | 1,062,974 / 9,642 | 1,061,608 / 9,869 | 0.999 | 1.024 |
| 40 | siege | 1,005,645 / 9,063 | same | 1,004,015 / 8,501 | 0.998 | 0.938 |
| 50 | plain | 2,101,259 / 13,031 | same | 2,060,583 / 13,823 | 0.981 | 1.061 |
| 50 | skyFire | 2,083,749 / 13,139 | same | 2,087,154 / 14,393 | 1.002 | 1.095 |
| 60 | plain | 2,969,610 / 15,731 | same | 2,999,625 / 17,170 | 1.010 | 1.091 |
| 60 | boss | 3,231,852 / 10,090 | same | 3,295,458 / 10,512 | 1.020 | 1.042 |

Every wave and theme at waves 5-60 is within +/-10% except wave 10 plain's DPS (+13%: one Fruli pack is the smallest
Fruli group, and in a normal playthrough wave 10 is always a Boss Wave; the test allows +/-15% DPS on that row).

**Glurbo check (waves 30-40).** Glurbos per wave: 3 at waves 31-36 and 4 at 37-42 in plain waves, 8 in the wave 40
Siege and 12 at wave 50, 2-3 in Boss Waves; about 6-8% of a plain wave's HP and 5-6% of its DPS. A small simulation (a
VH10 village with a ring of walls and 6 defenses: 2 Cannons, 2 Locklair Towers, a Mortar, a Spear Thrower) against 3
Glurbos, the same Space of Tanks (9) and about the same of Grimace (4):

| Wave (wall level, defense level) | Glurbo x3: first wall down / all dead | Tank x9 | Grimace x4: first wall down |
| --- | --- | --- | --- |
| 31 (5, 8) | 27.6 s / 99 s | never breached | 77 s |
| 35 (6, 9) | 30.2 s / 88 s | never breached | 90 s |
| 40 (7, 10) | 32.7 s / 73 s | never breached | 102 s |

He chews through a wall in about 10-15 s after reaching it and, alone, dies to the defenses without destroying a
building: the wall-opener role the design asked for, so no tuning change.

### Defenses: MultiTurret and Barrage Bastion

MultiTurret (`CONFIG.defenses.multiTurret`): VH4, limits 2 at VH4-7, 3 at VH8-11, 4 at VH12-20. Range 6.5, a volley of 4
balls 0.15 s apart every 2.5 s (volley start to volley start), ground and air, no splash. Light Shot: huge enemies (Space
10+, or Lirili, Patapim, Grimace, Glurbo, Da Baby Car) take x0.5 per ball.

| Level | Cost (Bitcoin) | HP | Damage per ball | DPS (4 balls / 2.5 s) | Needs |
| --- | --- | --- | --- | --- | --- |
| 1 | 1,000 | 350 | 18 | 29 | VH4 |
| 2 | 2,000 | 438 | 23 | 37 | VH4 |
| 3 | 4,000 | 547 | 28 | 45 | VH4 |
| 4 | 8,000 | 684 | 35 | 56 | VH4 |
| 5 | 16,000 | 854 | 44 | 70 | VH5 |
| 6 | 30,000 | 1,068 | 55 | 88 | VH6 |
| 7 | 55,000 | 1,335 | 69 | 110 | VH7 |
| 8 | 100,000 | 1,669 | 86 | 138 | VH8 |
| 9 | 160,000 | 2,086 | 107 | 171 | VH9 |
| 10 | 240,000 | 2,608 | 134 | 214 | VH10 |

Why: HP and damage x1.25 a level like every defense; DPS just under a same-level Cannon (221 at Level 10) and above
Locklair (158), but spread over 4 targets with no splash, so it beats a swarm and loses to one big tank. Costs follow the
Firework (256,000) / Spear (280,000) tier.

Perks (3 paths x 5 tiers, research prices as every defense): *Barrage* 5 balls / gap x0.7 and -10% cooldown / 6 balls
/ +1 ball per kill (up to +3) / every 4th volley 12 balls; *Caliber* +20% / 0.25-tile knockback / 0.5-tile splash at
30% / no Light Shot penalty and +50% vs armor / +40% and a 0.5 s stun on the last ball; *Tracking* +1 range / +30% vs
flyers / +1 range / hits spinning and hidden targets / flyers slowed 30% for 2 s and +15% damage taken.

Barrage Bastion (`CONFIG.merges.multiTurret`): 240,000 Bitcoin + 4,500 Shakes; x2 HP and damage, +0.5 range, same fire
interval (5,216 HP, 268 per ball, about 429 DPS before Spin-Up). Spin-Up: 4 steps of -15% cooldown (2.125 / 1.75 / 1.375 /
1.0 s; 1,072 DPS at full spin), losing a step a second with nothing in range. Mastery (shared prices): 6 balls; start
at 2 steps and cool a step per 2 s; burn 10%/s for 3 s at full spin; ground flyers for 2 s at full spin; a 12-ball
sweep every 6 s at full spin.

Per-hall defense totals (`tests/townHalls.test.js`) rise by the MultiTurret count: 43 at VH10; 50, 58, 63, 69, 77 at
VH11-15; 81, 86, 90, 95, 100 at VH16-20.

### Buildings: the Village Bell

| Level | Cost (Bitcoin) | Needs | HP | Ring boost | Ring time | Pulse every | Pulse radius |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0 (ruin) | - | - | not a target | - | - | - | - |
| 1 (rebuild) | 2,000 | VH3 | 1,000 | x1.5 | 60 s | 8 s | 4 tiles |
| 2 | 10,000 | VH5 | 1,250 | x1.75 | 60 s | 8 s | 4 tiles |
| 3 | 40,000 | VH8 | 1,563 | x2.0 | 60 s | 8 s | 4 tiles |
| 4 | 120,000 | VH11 | 1,953 | x2.25 | 60 s | 8 s | 4 tiles |
| 5 | 250,000 | VH14 | 2,441 | x2.5 | 90 s | 6 s | 5 tiles |

Why: costs sit beside DJ Babyface (3,000-70,000 at VH5-9) and a Level 10 Shake Collector (120,000) for the hall each
level needs; HP x1.25 a level like every building. The ring boost multiplies Bitcoin Mine and Shake Collector production
(not gnome trips, unless Worker's Chime). A pulse pushes enemies 1 tile (`pushTiles`), big ones (Space 10+ or the
`bigKinds`) 0.25 as far (`bigShare`), no damage. Perks: *Louder* +0.5 radius / push 1.25 / +0.5 radius / 30% slow for
2 s / +1 radius and big share 0.5; *Faster* -1 s / timer starts 1 tile further out / -1 s / a 0.5-tile echo push 0.6 s
later / -1 s (never under 1 s); *Richer* +15 s / +0.25x / gnome trips boosted / +15 s / +0.25x.

### Decor

| Kind | Size | Per village | Remove (Bitcoin) | Shakes back | Blocks building |
| --- | --- | --- | --- | --- | --- |
| Tree (`deco_tree`) | 1x1 | 6-10 | 100 | 3 | yes |
| Tree grove (`deco_grove`) | 2x2 | 3-5 | 300 | 8 | yes |
| Fireflies (`deco_fireflies`) | 1x1 | 4-6 | can't be removed | - | no |

Placed at least 3 tiles from entrances (`entranceGap`) and, in new villages, 6 from the Village Hall (`hallGap`). Why
fireflies don't block: they can't be removed, so blocking would lock land forever. The Shakes back go through the cap
like any other Shakes.

### Deviations from the design

- **Mastery for the Great Pyramid of Rah:** tiers 4-5 cost 4,750 and 5,000 Shakes (not 6,300 / 8,400): it is the only
  merge open at VH8 and the design's numbers don't fit the VH8 cap of 5,750.
- **Fruli pays 0.4 Shakes per kill** (bounty 4 / 10, carried as a fraction), not a minimum of 1. The per-kind
  `researchPoints` fields are removed from `src/config.js`.
- **Fuel Station Level 2** (150 Shakes) no longer fits a VH3 hall alone (100); it fits once the VH3 Shake Storage is
  built (cap 450).
- **Themed waves keep their HP budget**; only plain waves fill by Space. Filling themes by Space put 77 of about 120
  wave and theme combinations outside +/-10% (Siege +87% HP, Heist -30%).
- **Theme shares changed to stay in the band:** Air Raid fruli .2 -> .08 and balloon .12 -> .24; Siege breaker .08 ->
  .065; Boss Waves skip Glurbo as a headliner and use a cap multiplier of 3.5.
- **Wave 10 plain DPS is +13%** (the test allows +/-15% on that row).
- **Bell pulses:** the 8 s timer only fills while an enemy is within the radius (+ Quick Ears); Echo Toll pushes only
  (no slow); the ruin's HP 1000 is a placeholder (it is never targeted).
- **Decor in older villages** is placed without the 6-tile gap around the hall (new villages only).
- **Hot Start** holds its 2 steps until the wave's first volley, otherwise they would cool away before enemies arrive.
