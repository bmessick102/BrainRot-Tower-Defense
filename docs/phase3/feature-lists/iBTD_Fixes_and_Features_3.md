# iBTD Fixes and Features 3

**Italian Brainrot Tower Defense** · Fixes and Features List 3 of 6

Compiled by Brady Messick from team feedback documents.

| | |
| --- | --- |
| **Released in** | v0.7.0 (November 21, 2026), follow-up in v0.7.1 (November 21, 2026) |
| **Items** | 7 |
| **Status** | 6 completed, 1 completed with changes |

**Working method requested.** Ask clarifying questions before starting the larger items (village viewing and the wave redesign). Follow the game's existing design structure and interface style. When everything is done, document it in the patch notes, then commit and push the changes (item 7).

**Types.** *Feature*: something players could not do or meet before. *Change*: an existing part of the game that works differently. *Balance*: numbers only. *Bug Fix*: something broken that now works as intended. *Task*: project work that is not a game change.

## Summary

| # | Item | Type | Status | Version | Date |
| --- | --- | --- | --- | --- | --- |
| 1 | View other players' villages | Feature | Completed with changes | 0.7.0 | Nov 21, 2026 |
| 2 | New enemy: Bri Bri Bicus Dicus | Feature | Completed | 0.7.0 | Nov 21, 2026 |
| 3 | New enemy: Bombombini Gusini | Feature | Completed | 0.7.0 | Nov 21, 2026 |
| 4 | Lirili Larila, Brr Brr Patapim rework and Chimpanzini Bananini | Feature | Completed | 0.7.0 | Nov 21, 2026 |
| 5 | New enemy: Frigo Camillo | Feature | Completed | 0.7.0 | Nov 21, 2026 |
| 6 | Wave redesign | Change | Completed | 0.7.0 | Nov 21, 2026 |
| 7 | Organized patch notes and a format guide | Change | Completed | 0.7.0 | Nov 21, 2026 |

## Items

### 1. View other players' villages
**Type:** Feature · **Status:** Completed with changes · **Version:** 0.7.0, refined in 0.7.1 and 0.8.0 · **Date:** November 21, 2026

**Request.** Let players view other players' villages. A round button with an eye icon opens a player's village. It appears on the leaderboard and in a player search in Settings, with suitable filters (such as league). Selecting a player shows their stats, achievements and league, with an option to view their village. Use the same design and interface style as the rest of the game, and ask questions before starting.

**Outcome.** Leaderboard rows open a **player card** (league, join date, furthest wave, Village Hall, rank, recent achievements and their villages). Settings has **Find Players**, which searches by name and filters by league and Village Hall, with sorting. A visit draws the other player's village read-only: pan, zoom, inspect buildings and switch between their villages. Players can hide their villages with a setting. The eye buttons became green **Visit** buttons in v0.7.1, and the list rows became **Profile** buttons in v0.8.0, with visiting done from the player card. A database update is required.

### 2. New enemy: Bri Bri Bicus Dicus
**Type:** Feature · **Status:** Completed · **Version:** 0.7.0, refined in 0.7.1 · **Date:** November 21, 2026

**Request.** Add Bri Bri Bicus Dicus, a ground unit with an armor bar, using the supplied pictures and sounds (the existing sword sound for attacks, the supplied sound for armor breaking). Its armor must be broken before it takes health damage, and its health display shows a shield while the armor holds. Choose the balance numbers.

**Outcome.** Bri Bri Bicus Dicus joins waves from Village Hall 5 with 450 armor (scaled like health). Its health bar shows a steel armor bar and a shield. The hit that breaks the armor does no health damage and plays the armor-break sound with steel shards. In v0.7.1 its armor was also given a 30% damage reduction.

### 3. New enemy: Bombombini Gusini
**Type:** Feature · **Status:** Completed · **Version:** 0.7.0 · **Date:** November 21, 2026

**Request.** Add Bombombini Gusini, a flying ranged enemy in the style of a dragon, using the supplied pictures. It breathes fire that hits one target, while buildings right next to the target take small area damage. Balance to fit.

**Outcome.** Bombombini Gusini joins waves from Village Hall 8. Its fire breath reaches 2.5 tiles and deals full damage to its target and 35% to every building and wall within one tile of it.

### 4. Lirili Larila, Brr Brr Patapim rework and Chimpanzini Bananini
**Type:** Feature · **Status:** Completed · **Version:** 0.7.0 · **Date:** November 21, 2026

**Request.** Add Lirili Larila, who takes over Brr Brr Patapim's earthquake ability and uses Patapim's sounds and the supplied pictures. Rework Brr Brr Patapim so that he spawns troops named Chimpanzini Bananini as he walks toward the base. Chimpanzinis move toward buildings only, jump over walls, damage the building they reach and then die.

**Outcome.** **Lirili Larila** joins waves from Village Hall 9 with the earthquake, its numbers and its sound unchanged. **Brr Brr Patapim** moved to Village Hall 10 and drops a Chimpanzini every 3 seconds while walking in, up to 8 alive at a time. **Chimpanzini Bananini** targets the nearest building (never walls), jumps walls, hits once and is gone.

### 5. New enemy: Frigo Camillo
**Type:** Feature · **Status:** Completed · **Version:** 0.7.0 · **Date:** November 21, 2026

**Request.** Add Frigo Camillo, a ground enemy with a surrounding aura that slows buildings and heroes attacking near it. Use the supplied pictures, and the Freeze spell's sound while it walks.

**Outcome.** Frigo Camillo joins waves from Village Hall 6. Its cold aura makes defenses within 2.5 tiles fire 35% slower and slows the Tower of Rah's burn and the Brisket King's swings. Slowed defenses shimmer icy blue, and its footsteps play the Freeze spell's sound.

### 6. Wave redesign
**Type:** Change · **Status:** Completed · **Version:** 0.7.0 · **Date:** November 21, 2026

**Request.** With many more enemies in the game, redesign waves to be more varied. Ask questions first.

**Outcome.** From wave 2 every wave has a **theme**, rotating through the 16 the village has unlocked. Every 10th wave is a **Boss Wave**. A **debut wave** introduces each new enemy the first time the village can meet it. Enemies with stacking abilities are capped per theme so no wave floods the map with them.

### 7. Organized patch notes and a format guide
**Type:** Change · **Status:** Completed · **Version:** 0.7.0 · **Date:** November 21, 2026

**Request.** Add these features to the patch notes. Organize the notes by type of change (feature, bug fix and so on), ordered within each section by how big each change is and when it was made. Write a guide so that future agents add notes in the same format. Then commit and push the changes.

**Outcome.** The What's New window is grouped into **New Features**, **Changes**, **Balance** and **Bug Fixes**, each entry tagged with its version. The project's agent guide (CLAUDE.md) holds the format rules, and the developer changelog uses the same groups. The release was committed and pushed as v0.7.0.
