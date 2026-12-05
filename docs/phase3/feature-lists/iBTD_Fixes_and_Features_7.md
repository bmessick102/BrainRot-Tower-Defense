# iBTD Fixes and Features 7

**Italian Brainrot Tower Defense** · Fixes and Features List 7 of 7

Compiled by Brady Messick (creator: concept, design and every item on this list) from team feedback documents.

| | |
| --- | --- |
| **Released in** | v0.16.0 (December 4, 2026) |
| **Items** | 24 |
| **Status** | 24 completed |

**Continues List 6.** Every item shipped together as one minor release, v0.16.0. The design (with every number and the
reasons) is in docs/design/v0.16.0-design.md; the balance numbers, old and new, are in docs/BALANCE_LOG.md.

**Types.** *Feature*: something players could not do or meet before. *Change*: an existing part of the game that works differently. *Balance*: numbers only. *Bug Fix*: something broken that now works as intended. *Task*: project work that is not a game change.

## Summary

| # | Item | Type | Status | Version | Date |
| --- | --- | --- | --- | --- | --- |
| 1 | New enemy: Ballerina Cappuccina and her Pirouette | Feature | Completed | 0.16.0 | Dec 4, 2026 |
| 2 | New enemy: Fruli Frula, the first air swarm | Feature | Completed | 0.16.0 | Dec 4, 2026 |
| 3 | New enemy: Glurbo Fruttodrillo, a pure damage tank | Feature | Completed | 0.16.0 | Dec 4, 2026 |
| 4 | New enemy: Bobrini Cocosini and its Coconut Water | Feature | Completed | 0.16.0 | Dec 4, 2026 |
| 5 | New defense: the MultiTurret | Feature | Completed | 0.16.0 | Dec 4, 2026 |
| 6 | New merge: the Barrage Bastion and its Spin-Up | Feature | Completed | 0.16.0 | Dec 4, 2026 |
| 7 | New building: the Village Bell | Feature | Completed | 0.16.0 | Dec 4, 2026 |
| 8 | Trees, groves and fireflies | Feature | Completed | 0.16.0 | Dec 4, 2026 |
| 9 | Space and capacity-based waves | Change | Completed | 0.16.0 | Dec 4, 2026 |
| 10 | 1 Shake = 10 Bitcoin everywhere | Change | Completed | 0.16.0 | Dec 4, 2026 |
| 11 | Gnomes work Shake Collectors | Change | Completed | 0.16.0 | Dec 4, 2026 |
| 12 | How to Play: category tabs and card grids | Change | Completed | 0.16.0 | Dec 4, 2026 |
| 13 | Every enemy has a niche | Change | Completed | 0.16.0 | Dec 4, 2026 |
| 14 | Green merge partner highlight with arrows | Change | Completed | 0.16.0 | Dec 4, 2026 |
| 15 | Glass spell domes | Change | Completed | 0.16.0 | Dec 4, 2026 |
| 16 | One color for every effect | Change | Completed | 0.16.0 | Dec 4, 2026 |
| 17 | Shake prices, income and storage at 10:1 | Balance | Completed | 0.16.0 | Dec 4, 2026 |
| 18 | John Pork and Brr Brr Patapim debut a wave later | Balance | Completed | 0.16.0 | Dec 4, 2026 |
| 19 | Tutorial and guide text overflowing its box | Bug Fix | Completed | 0.16.0 | Dec 4, 2026 |
| 20 | Enemy death pictures sunk into the ground | Bug Fix | Completed | 0.16.0 | Dec 4, 2026 |
| 21 | Spicy Tornado flashing enemies on every tick | Bug Fix | Completed | 0.16.0 | Dec 4, 2026 |
| 22 | Ability icon prompts and icons | Task | Completed | 0.16.0 | Dec 4, 2026 |
| 23 | Art and sound installation and clean-up | Task | Completed | 0.16.0 | Dec 4, 2026 |
| 24 | Balance log, version and release notes | Task | Completed | 0.16.0 | Dec 4, 2026 |

## Items

### 1. New enemy: Ballerina Cappuccina and her Pirouette
**Type:** Feature · **Status:** Completed · **Version:** 0.16.0 · **Date:** December 4, 2026

**Request.** Add a fast, fragile ground dancer around wave 8 whose spin makes single-target attacks miss her, with a
spin animation, a cream foam swirl, a "MISS!" text, her spin sound and an ability row in How to Play.

**Outcome.** Ballerina Cappuccina joins at wave 8: 140 HP, speed 1.35, 12 damage a second, Space 2, bounty 10 Bitcoin.
Every 5 seconds she spins for 2 seconds (the first spin comes 1 to 3 seconds after she appears, so a crowd doesn't spin
together). While she spins, every attack that hits only her misses with a "MISS!": the Cannon, Locklair arrows, the
Spear Thrower's first target, the Tower of Rah's beam, the MultiTurret's balls and the three heroes' hits. Splash,
chains, the hits past a spear's first target, traps, pools and spells still hit her. She shows her spin pose spinning in
a cream foam swirl and plays her whoosh. Her How to Play page has the Pirouette row with Brady's icon.

### 2. New enemy: Fruli Frula, the first air swarm
**Type:** Feature · **Status:** Completed · **Version:** 0.16.0 · **Date:** December 4, 2026

**Request.** Add a flying melee swarm around wave 9 that comes in packs of 4 to 6, so multi-target anti-air has a job.

**Outcome.** Fruli Frula joins at wave 9: 70 HP, speed 1.5, 9 damage every 0.6 seconds, Space 1, bounty 4 Bitcoin. It
flies over walls and bites the nearest building directly. Each pack has 4 to 6 (set by the wave, so the preview always
matches) that spawn together from one entrance, 0.15 seconds apart. It also joins the Air Raid theme.

### 3. New enemy: Glurbo Fruttodrillo, a pure damage tank
**Type:** Feature · **Status:** Completed · **Version:** 0.16.0 · **Date:** December 4, 2026

**Request.** Add a slow tank around wave 30 that hits for 300 every 2.5 seconds and goes for the nearest building of
any kind, then tune it after a wave 30 to 40 check.

**Outcome.** Glurbo Fruttodrillo joins at wave 31 (wave 30 stays a Boss Wave): 2,400 HP, speed 0.5, 300 damage every
2.5 seconds, Space 15, bounty 60 Bitcoin. It goes for the nearest building, a wall included when one is closest. It joins
the Siege and Goo Parade themes and is never a Boss Wave headliner. The wave 30 to 40 check showed it breaking a wall in
about 10 to 15 seconds after reaching it and dying to a Village Hall 10 ring of defenses without destroying a building
on its own, so no tuning change was needed.

### 4. New enemy: Bobrini Cocosini and its Coconut Water
**Type:** Feature · **Status:** Completed · **Version:** 0.16.0 · **Date:** December 4, 2026

**Request.** Add a ground support healer (a capybara in a coconut) that heals the enemies around it each time it
attacks, with an ability row and icon, the heal color, and existing sounds.

**Outcome.** Bobrini Cocosini joins at wave 16: 650 HP, speed 0.8, 16 damage every 1.5 seconds, Space 5, bounty 20
Bitcoin. **Coconut Water:** each of its attacks heals every enemy within 2.5 tiles, itself included, for 4% of its
maximum health (1% for Da Baby Car), never past full and never restoring armor. A green ring, green flashes and "+"
numbers show the heal, with the heal spell's sound at a lower volume. It joins the Bone March and Iron Legion themes, and
its How to Play page has the Coconut Water row with Brady's icon.

### 5. New defense: the MultiTurret
**Type:** Feature · **Status:** Completed · **Version:** 0.16.0 · **Date:** December 4, 2026

**Request.** Add a defense that fires volleys of 4 small cannonballs, a different target for each ball, at ground and
air, from Village Hall 4 (2, then 3 at Village Hall 8 and 4 at Village Hall 12), with 10 levels, 4 facings, an RV Lab
tree, and a place everywhere defenses appear.

**Outcome.** The MultiTurret fires a volley of 4 cannonballs 0.15 seconds apart every 2.5 seconds, each at the nearest
enemy it hasn't shot yet that volley, and turns to face every ball's target. Range 6.5 tiles; 10 levels from 1,000 to
240,000 Bitcoin, 18 to 134 damage per ball. Huge enemies (Space 10 or more) take half damage, so it beats swarms and
flyers and loses to big tanks. Its RV Lab tree has three paths: *Barrage* (more balls), *Caliber* (damage, knockback,
splash, armor) and *Tracking* (range, flyers, hitting a spinning Ballerina). It appears in the shop, How to Play, the
Info panel, the stats and the upgrade window, and each ball plays its own shot sound.

### 6. New merge: the Barrage Bastion and its Spin-Up
**Type:** Feature · **Status:** Completed · **Version:** 0.16.0 · **Date:** December 4, 2026

**Request.** Let two Level 10 MultiTurrets merge into the Barrage Bastion, whose volleys come faster the longer it keeps
firing, with glowing barrels and 5 Mastery tiers.

**Outcome.** The Barrage Bastion costs 240,000 Bitcoin and 4,500 Shakes and has twice the health and damage (5,216 HP,
268 per ball). **Spin-Up:** every volley fired with an enemy in range cuts the time to the next by 15%, up to 60% after
4 volleys (2.5 seconds down to 1); with nothing in range it loses a step every second. The barrels glow dull orange,
orange, orange-red, then white-hot with a heat shimmer. Mastery: Belt Feed, Hot Start, Incendiary Rounds, Flak Curtain
and Meltdown. Its icon is Brady's Spin-Up icon.

### 7. New building: the Village Bell
**Type:** Feature · **Status:** Completed · **Version:** 0.16.0 · **Date:** December 4, 2026

**Request.** Give every village one bell that starts as a ruin near the Village Hall, is rebuilt at Village Hall 3,
rings between waves to boost Bitcoin Mines and Shake Collectors, pushes enemies back with pulses in waves, and has a
guide and an RV Lab tree.

**Outcome.** Every new and existing village has a Village Bell ruin 2 tiles in front of its Village Hall (an older
village whose spot is taken gets the nearest free spot; nothing else moves). Rebuilding it costs 2,000 Bitcoin at Village
Hall 3, and Levels 2 to 5 open at Village Halls 5, 8, 11 and 14. **Ring the Bell**, once per break between waves, makes
every Bitcoin Mine and Shake Collector produce 1.5 times as much for 60 seconds, up to 2.5 times for 90 seconds at Level
5, with its ringing sound, a swinging bell and a ready icon. **In waves**, while an enemy is near, it pulses every 8
seconds (6 at Level 5): a bronze shockwave that pushes every enemy within 4 tiles (5 at Level 5) about a tile away,
ground and air, with no damage; huge enemies only budge and a Quandale Dingle dash is stopped. A three-step guide follows
the rebuild, and its RV Lab tree has *Louder*, *Faster* and *Richer* paths. Its shop card finds the bell on the map.

### 8. Trees, groves and fireflies
**Type:** Feature · **Status:** Completed · **Version:** 0.16.0 · **Date:** December 4, 2026

**Request.** Scatter single trees, tree groves and night-time fireflies over each village; trees and groves block
building until removed for Bitcoin, with a few Shakes back.

**Outcome.** Each village has 6 to 10 trees, 3 to 5 groves and 4 to 6 firefly groups, placed from the village's own seed
on free grass, away from the entrances (and, in new villages, from the Village Hall). Older villages get theirs on free
tiles the first time they load. A building can't go on a tree or grove ("Clear the tree first"): tapping one offers
Remove for 100 Bitcoin (a grove 300), and it falls over with a sound and gives back 3 Shakes (a grove 8). Removed trees
stay gone. Fireflies glow, flicker and drift only at night, can't be removed and never block.

### 9. Space and capacity-based waves
**Type:** Change · **Status:** Completed · **Version:** 0.16.0 · **Date:** December 4, 2026

**Request.** Give every enemy a Space value and fill each wave by capacity, keeping difficulty about the same.

**Outcome.** Every enemy has a Space (Tung Tung Tung Sahur 1 up to Da Baby Car 30), shown in How to Play. Each wave
has a capacity that grows with the wave number (shown in the next-wave pill as "Capacity N"), and a new enemy takes its
Space out of the regular troops instead of making the wave bigger. Themes, debut waves, Boss Waves, entrances and caps
all still work. Compared wave by wave from 5 to 60, total enemy health and damage stay within 10% of v0.15 (one wave
within 13%).

### 10. 1 Shake = 10 Bitcoin everywhere
**Type:** Change · **Status:** Completed · **Version:** 0.16.0 · **Date:** December 4, 2026

**Request.** Fix the exchange rate at 1 Shake = 10 Bitcoin, keep every Bitcoin number and retune every Shake number
from it; existing saves keep their Shakes up to the new storage.

**Outcome.** Shake Collectors make a tenth of a same-level Bitcoin Mine and fill in minutes, Shake Storages and the
Village Hall hold a tenth of their Bitcoin twins, and each enemy pays a tenth of its Bitcoin bounty in Shakes. Shake
prices went up about 1.5 times. Existing villages keep their Shakes up to their new limit when they load.

### 11. Gnomes work Shake Collectors
**Type:** Change · **Status:** Completed · **Version:** 0.16.0 · **Date:** December 4, 2026

**Request.** Let worker gnomes work Shake Collectors as well as Bitcoin Mines, earning exactly a tenth of what they
would at a Mine, and show it in the Collector's Info.

**Outcome.** Between waves, gnomes split between Bitcoin Mines and Shake Collectors, 2 per building, and carry the extra
Shakes to a Shake Storage or the Village Hall, with the Shake icon over their heads. A Collector's Info shows its gnome
workers. Player text that said gnomes work "by day" now says "between waves", which is what they do.

### 12. How to Play: category tabs and card grids
**Type:** Change · **Status:** Completed · **Version:** 0.16.0 · **Date:** December 4, 2026

**Request.** Redesign How to Play for computers and phones so it can hold any number of enemies and buildings.

**Outcome.** Enemies are in Ground, Air, Ranged, Bosses and Spawned tabs and buildings in Economy, Defenses, Walls and
Heroes, picked from each one's data so new ones land in the right tab. Each tab is a grid of picture cards (name, first
wave or unlock hall, and a Space badge for enemies) that reflows to the screen (8 columns on a computer, 4 on a phone
held sideways, 2 upright) and turns pages with arrows, dots, the mouse wheel or a swipe. A card opens the full detail
page, which has a button back to the grid. It also works from the keyboard.

### 13. Every enemy has a niche
**Type:** Change · **Status:** Completed · **Version:** 0.16.0 · **Date:** December 4, 2026

**Request.** Give all 28 enemies a clear role, counters, debut wave and Space, and change an existing enemy only where
two overlap too much or a debut is badly placed.

**Outcome.** The design's niche table covers all 28 enemies (role, counters, debut, Space). No existing enemy's health,
speed or damage changed; only two debuts moved (item 18). Debuts now arrive steadily: waves 8, 9, 11, 14, 15, 16, 18, 19,
23, 24, 28, 29, 31, 34, 41 and 48, never on a Boss Wave.

### 14. Green merge partner highlight with arrows
**Type:** Change · **Status:** Completed · **Version:** 0.16.0 · **Date:** December 4, 2026

**Request.** While picking a merge partner, make partners glow green instead of orange, with the supplied green arrow
over each, see-through, bobbing and pulsing, above buildings but under windows.

**Outcome.** Partners pulse green on a green tile, and a 70%-opacity green arrow bobs and pulses over each one, above the
buildings and under every window. The arrows disappear when the pick ends (picked, cancelled, Esc or a wave starting).

### 15. Glass spell domes
**Type:** Change · **Status:** Completed · **Version:** 0.16.0 · **Date:** December 4, 2026

**Request.** Show every dropped spell as a glassy dome in its color that rises, pulses and fades; instant spells flash one.

**Outcome.** Every spell zone raises a translucent dome in its color with a rim on the ground, inner layers and a shine.
It rises over a third of a second, pulses while it works and sinks over its last 0.6 seconds. The Energy Drink flashes a
dome for half a second.

### 16. One color for every effect
**Type:** Change · **Status:** Completed · **Version:** 0.16.0 · **Date:** December 4, 2026

**Request.** Tint everything an effect is on with one approved color per effect, game-wide, keeping every picture
recognizable and the domes, tints and particles consistent.

**Outcome.** Each effect has one color everywhere: rage purple, Drop the Beat pink (gnomes near a DJ Babyface too),
healing green, Arcane Aegis white flashes, hidden cocoa, chilled frost blue, stunned and shocked yellow, silenced grey,
frozen ice blue, burning orange-red, oil amber, Sky Net teal, pinned steel grey, goo magenta, the bell's knock bronze and
the Ballerina's spin cream. Other effects found in the code (poison, vulnerable, hacked and more) were mapped to the
nearest color. When several apply, the most important shows, and a tint never covers more than about half the picture's
color (frozen a bit more).

### 17. Shake prices, income and storage at 10:1
**Type:** Balance · **Status:** Completed · **Version:** 0.16.0 · **Date:** December 4, 2026

**Request.** Retune every Shake number to the new rate, with full old and new tables.

**Outcome.** Shake Collectors make 0.2 to 4.8 Shakes a second and hold 12 to 1,015; Shake Storages hold 100 to 13,300;
the Village Hall holds 50 to 950 and makes 6 to 63 Shakes a minute. Beating a wave pays 33 Shakes per wave number (was
22). RV Lab research costs 120 to 4,500, spells 60 to 270, merges 4,500 (the Diddy Trebuchet 5,250), Mastery 1,800 to
8,400, and hero levels went up the same way. Every old and new number is in docs/BALANCE_LOG.md.

### 18. John Pork and Brr Brr Patapim debut a wave later
**Type:** Balance · **Status:** Completed · **Version:** 0.16.0 · **Date:** December 4, 2026

**Request.** Fix badly placed debuts (part of item 13).

**Outcome.** John Pork's debut moved from wave 10 to 11 and Brr Brr Patapim's from 40 to 41. Their debuts used to take
the place of Boss Waves 10 and 40, so a player going in order never met those Boss Waves.

### 19. Tutorial and guide text overflowing its box
**Type:** Bug Fix · **Status:** Completed · **Version:** 0.16.0 · **Date:** December 4, 2026

**Request.** Long tutorial, guide and tip messages ran into the buttons and out of their bubble. Make every bubble fit
its text on computers and phones.

**Outcome.** The guide bubble now grows to fit its text (up to almost twice its old height), with the buttons under the
text, and only uses a smaller font if the text still doesn't fit. The rest of the screen moves up with it. The guide
notes inside the RV Lab and Fuel Station windows fit the same way. A test lays out every tutorial step, guide step and
tip.

### 20. Enemy death pictures sunk into the ground
**Type:** Bug Fix · **Status:** Completed · **Version:** 0.16.0 · **Date:** December 4, 2026

**Request.** Found while building the new enemies: a defeated enemy's picture was drawn halfway into the ground and
under nearby buildings.

**Outcome.** A comment in the code had swallowed the line that stands the picture on its feet and in front of the
ground (since v0.6.1). Death pictures now lie on the ground where the enemy fell, in front of or behind buildings like
the enemy was.

### 21. Spicy Tornado flashing enemies on every tick
**Type:** Bug Fix · **Status:** Completed · **Version:** 0.16.0 · **Date:** December 4, 2026

**Request.** Found while adding the effect colors: enemies in a Spicy Tornado flashed white and played a hit sound on
every damage tick.

**Outcome.** The Spicy Tornado's damage now counts as burning: enemies in it glow orange-red, with one damage number
every half second and no hit sound per tick.

### 22. Ability icon prompts and icons
**Type:** Task · **Status:** Completed · **Version:** 0.16.0 · **Date:** December 4, 2026

**Request.** Write image prompts, in the project's icon style, for the Pirouette, Coconut Water, Spin-Up and Ring the
Bell icons, with stand-ins until the pictures exist.

**Outcome.** Five prompts are in docs/design/v0.16.0-icon-prompts.md, and the README's "Icon style" section
describes the shared style. Brady generated all five icons (Pirouette, Coconut Water, Spin-Up, the Ring the Bell button
and the bell's ready icon), and they are installed.

### 23. Art and sound installation and clean-up
**Type:** Task · **Status:** Completed · **Version:** 0.16.0 · **Date:** December 4, 2026

**Request.** Install the supplied pictures and sounds the project's way and clean up afterwards.

**Outcome.** The 32 supplied pictures and sounds and the 24 MultiTurret pictures are installed under their game names
and prepared for the game; each picture was measured so it stands on its tiles at the right size. The drops were moved
out of the project folder into the unused-assets archive and recorded there, and no extracted files were left behind.

### 24. Balance log, version and release notes
**Type:** Task · **Status:** Completed · **Version:** 0.16.0 · **Date:** December 4, 2026

**Request.** Start a balance log, set the version to 0.16.0 and write the release notes.

**Outcome.** docs/BALANCE_LOG.md records every number this release changed, old and new, with the reason. The game
is version 0.16.0 with a new "v0.16" tab in What's New, a 0.16.0 section in the changelog, and an updated README.
