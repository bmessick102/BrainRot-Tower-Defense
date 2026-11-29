# iBTD Fixes and Features 2

**Italian Brainrot Tower Defense** · Fixes and Features List 2 of 6

Compiled by Brady Messick from team feedback documents.

| | |
| --- | --- |
| **Released in** | v0.6.0 (November 21, 2026), follow-ups in v0.6.1 to v0.7.1 (November 21, 2026) |
| **Items** | 13 |
| **Status** | 11 completed, 2 completed with changes |

**Working method requested.** Ask every clarifying question before starting, then study the codebase and its design principles before implementing. Every addition follows the game's existing interface and feature patterns. When all items are done, update the version number in the corner of the screen and add a patch-notes window in the game's own style that explains each change to players (item 13).

**Types.** *Feature*: something players could not do or meet before. *Change*: an existing part of the game that works differently. *Balance*: numbers only. *Bug Fix*: something broken that now works as intended. *Task*: project work that is not a game change.

## Summary

| # | Item | Type | Status | Version | Date |
| --- | --- | --- | --- | --- | --- |
| 1 | Building limit at the top Village Hall | Feature | Completed with changes | 0.6.0 | Nov 21, 2026 |
| 2 | Select a full row of walls in edit mode | Feature | Completed | 0.6.0 | Nov 21, 2026 |
| 3 | Mortar firing before the game loaded on mobile | Bug Fix | Completed | 0.6.0 | Nov 21, 2026 |
| 4 | KSI Tower | Feature | Completed | 0.6.0 | Nov 21, 2026 |
| 5 | Blue shop page arrows | Change | Completed | 0.6.0 | Nov 21, 2026 |
| 6 | New enemy: John Pork | Feature | Completed | 0.6.0 | Nov 21, 2026 |
| 7 | New enemy: La Vaca Saturno | Feature | Completed | 0.6.0 | Nov 21, 2026 |
| 8 | New enemy: Rahhh Skeleton | Feature | Completed with changes | 0.6.0 | Nov 21, 2026 |
| 9 | Brisket King icon across the interface | Change | Completed | 0.6.0 | Nov 21, 2026 |
| 10 | New enemy: Brr Brr Patapim | Feature | Completed | 0.6.0 | Nov 21, 2026 |
| 11 | New enemy: Big Yahu | Feature | Completed | 0.6.0 | Nov 21, 2026 |
| 12 | Spell sound effects | Change | Completed | 0.6.0 | Nov 21, 2026 |
| 13 | Version number and patch-notes window | Feature | Completed | 0.6.0 | Nov 21, 2026 |

## Items

### 1. Building limit at the top Village Hall
**Type:** Feature · **Status:** Completed with changes · **Version:** 0.6.0, reworked in 0.6.1, 0.6.3 and 0.8.0 · **Date:** November 21, 2026

**Request.** At the top Village Hall, replace the per-type limits with one overall building limit, so a player could build any mix (for example five Towers of Rah). Discuss and agree the design before adding it.

**Outcome.** v0.6.0 added Village Hall 11 with one shared pool of 56 buildings, where copies past a type's usual limit cost 50% more each. Playtesting led to three revisions. v0.6.1 replaced the pool with 5 **Bonus Slots** on top of the usual limits. v0.6.3 limited Bonus Slots to defenses. v0.8.0 removed Bonus Slots: each Village Hall from 11 upward now adds specific buildings instead (see List 4, item 12).

### 2. Select a full row of walls in edit mode
**Type:** Feature · **Status:** Completed · **Version:** 0.6.0 · **Date:** November 21, 2026

**Request.** When editing the base layout, let the player select a whole row of walls and move it at once.

**Outcome.** Edit mode has a **Select Row** toggle. Tapping a wall picks up its whole straight row to move.

### 3. Mortar firing before the game loaded on mobile
**Type:** Bug Fix · **Status:** Completed · **Version:** 0.6.0 (sound silenced in 0.5.1) · **Date:** November 21, 2026

**Request.** On mobile, the title screen's mortar fired several times before the game had finished loading. Fix this.

**Outcome.** The title-screen mortar now waits while the game loads and fires once, when loading is done. Its sound had already been silenced in v0.5.1.

### 4. KSI Tower
**Type:** Feature · **Status:** Completed · **Version:** 0.6.0, effects improved in 0.6.3 · **Date:** November 21, 2026

**Request.** Add the KSI Tower, an ice tower that throws bottles which splash on impact and slow enemies in an area, using the supplied pictures for every level. Show the slow with ice effects and a blue tint on affected enemies. Give it perk paths built around freezing (for example Blizzard, Fully Frozen and Snowball), and choose a suitable unlock level.

**Outcome.** The KSI Tower unlocks at Village Hall 5. It splashes ground and air enemies and chills them 30 to 50% slower with an icy blue tint. Slows never stack (the strongest wins), and bosses take half. Its perk paths are **Blizzard**, **Fully Frozen** and **Snowball**. v0.6.3 added icy trails, frost bursts and snowflakes to its shots.

### 5. Blue shop page arrows
**Type:** Change · **Status:** Completed · **Version:** 0.6.0 · **Date:** November 21, 2026

**Request.** Make the shop's page arrows blue instead of grey.

**Outcome.** The arrows are blue, dimmed on the first and last pages.

### 6. New enemy: John Pork
**Type:** Feature · **Status:** Completed · **Version:** 0.6.0 · **Date:** November 21, 2026

**Request.** Add John Pork, using the supplied pose frames. When he is within range of a F.L.O.C.K Tower he makes a phone call, shown with its pose and sound effect, which disables the tower's effects on enemies for a set time. He repeats this on a timer. Ask clarifying questions before implementing.

**Outcome.** John Pork joins waves from Village Hall 4. His phone call silences nearby F.L.O.C.K Towers for a set time, repeating on a cooldown.

### 7. New enemy: La Vaca Saturno
**Type:** Feature · **Status:** Completed · **Version:** 0.6.0 · **Date:** November 21, 2026

**Request.** Add La Vaca Saturno, a tanky flying ranged enemy, using the supplied pictures. It throws boulders that bounce on to targets behind the first, losing damage with each bounce (three bounces suggested). Balance it to fit.

**Outcome.** La Vaca Saturno joins waves from Village Hall 7 as a tanky flyer whose boulders bounce three times.

### 8. New enemy: Rahhh Skeleton
**Type:** Feature · **Status:** Completed with changes · **Version:** 0.6.0, reworked in 0.6.1 · **Date:** November 21, 2026

**Request.** Add the Rahhh Skeleton, using the supplied pictures and sound. His ability bashes his shield to enrage himself and every enemy near him, switching to the ability picture three times in quick succession. Ask clarifying questions and balance to fit.

**Outcome.** He shipped in v0.6.0 (Village Hall 6) with the shield-bash enrage as requested. In v0.6.1 his bash was reworked to summon three **Skeletons** from the ground, with more every 10 seconds while fewer than six of his are standing. The enrage was removed.

### 9. Brisket King icon across the interface
**Type:** Change · **Status:** Completed · **Version:** 0.6.0 · **Date:** November 21, 2026

**Request.** Show a Brisket King icon on his altar's pages everywhere they appear: the shop, How to Play and others.

**Outcome.** The Brisket King's portrait appears on his altar in the shop card and information, How to Play, the building panel, the edit hotbar and the RV Lab list. His Hero tab was also reorganized, with Brisket Feast shown as its own card.

### 10. New enemy: Brr Brr Patapim
**Type:** Feature · **Status:** Completed · **Version:** 0.6.0 · **Date:** November 21, 2026

**Request.** Add Brr Brr Patapim, a tank enemy using the supplied pictures and sounds. His special trait is an earthquake around him that breaks walls and damages buildings. Choose his stats and when he is introduced.

**Outcome.** Brr Brr Patapim joins waves from Village Hall 9, with earthquakes that hit every building and wall around him. In v0.7.0 the earthquake moved to a new enemy and Patapim was given a new ability (List 3, item 4).

### 11. New enemy: Big Yahu
**Type:** Feature · **Status:** Completed · **Version:** 0.6.0, refined in 0.7.1 · **Date:** November 21, 2026

**Request.** Add Big Yahu, a ranged enemy that drops a missile on its target with an area effect. A red target marker shows where the missile will land.

**Outcome.** Big Yahu joins waves from Village Hall 8 and marks each target with a red ring before the missile lands. In v0.7.1 the missile was changed to hit only the building it was aimed at.

### 12. Spell sound effects
**Type:** Change · **Status:** Completed · **Version:** 0.6.0 · **Date:** November 21, 2026

**Request.** Add the supplied sound effects to all spells.

**Outcome.** Each spell has its own cast sound. Repeat casts within half a second stay quiet, and at most two of the same sound play at once.

### 13. Version number and patch-notes window
**Type:** Feature · **Status:** Completed · **Version:** 0.6.0 · **Date:** November 21, 2026

**Request.** When the list is complete, update the version number in the corner of the screen and add a patch-notes window, in the same style as the rest of the game, that explains every change to players.

**Outcome.** The game was released as v0.6.0. A **What's New** window on the title screen describes each change and appears once per version to returning players.
