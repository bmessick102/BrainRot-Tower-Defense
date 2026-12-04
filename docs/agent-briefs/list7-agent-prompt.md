# Agent prompt: iBTD Fixes and Features 7 (v0.16.0)

Copy everything below the line into a new Claude Code session opened on this project.

---

You are building **"iBTD Fixes and Features 7"** for Italian Brainrot Tower Defense (iBTD), a Phaser 3 + Vite + Vitest
browser tower-defense game with Supabase accounts, deployed to GitHub Pages from `main`. The repo is the current
folder. The live game is **v0.15.11**. This work ships as **one minor release, v0.16.0**.

Brady Messick (the creator) has already answered every design question; the decisions below are final. Where something
is marked **(you design)**, you propose it in the design document (Phase A) for Brady to approve. Don't ask Brady
questions that this prompt already answers.

## 0. Read first, and the rules

1. Read `CLAUDE.md` (the release-notes rules: version bump in `package.json` + both `package-lock.json` lines +
   `PATCH_NOTES`, the What's New sections and ordering, `CHANGELOG.md`; follow them exactly). This is a **minor**
   release: start a new What's New tab `release: '0.16'` and move the current `PATCH_NOTES` (0.15) into the front of
   `PATCH_HISTORY` as CLAUDE.md describes. Never edit notes of a version already pushed.
2. Read `README.md` (the full reference: every system, file and number), the existing enemy, defense, merge, RV Lab,
   Mastery, spell, wave, decor, villager and economy code you'll touch, and `docs/phase3/feature-lists/` (the list
   format).
3. Rules:
   - **Never invent facts** in docs or patch notes: every number comes from the code you wrote.
   - **Mute every browser** you launch (`--mute-audio`): headless Chrome otherwise plays through Brady's speakers.
     Use your own dev-server port (not 5173), and stop every server and browser you start.
   - Other Claude sessions may share this working tree: run `git status` before editing and stage only your files.
   - **Existing saves must load** and keep their progress (only rebalanced numbers change). Bump the save version
     and migrate old saves where the format changes. A Supabase migration is allowed only if truly needed; if so,
     write `supabase/migration-<date>-<name>.sql`, add it to `schema.sql`, make the game work before it runs, and
     tell Brady to run it.
   - **Don't touch**: `submission/`, the class deck/report/trailer (`docs/presentation/`, including Brady's untracked
     "DONE Italian_Brainrot_TD_v0.15.10 Class Presentation.pptx", `docs/phase3/report/`, `trailer/`). Don't change
     existing enemies' art, names or abilities (balance and debut numbers may change, see item 7).
   - No secrets or email addresses in anything you write.

## 1. Workflow

**Phase A: design document, then STOP.** Write `docs/design/v0.16.0-design.md` with every table marked (you design)
below, plus your proposed numbers for each new enemy, building and system, with the reasons. Then stop and send
Brady a short summary with the file path. Wait for Brady's OK or changes before writing game code. (Installing the art
and audio files in Phase A is fine.)

**Phase B: build everything as one release v0.16.0.** Implement, test (`npm test` must pass; add tests for every new
rule), and verify in the real running game in a muted headless browser at desktop (1280x720) and phone (844x390 and
390x844) sizes, with screenshots you look at. Then update the docs (section 5) and report to Brady: what you built,
how you verified it (screenshot paths), test counts, and anything you couldn't do. **Commit and push to `main` only
after Brady's OK** on the report. (The push deploys the live site.) End the commit message with the attribution line
your harness gives you.

## 2. The assets (supplied by Brady)

In the **repo root** (install them the project's way: originals into `art-source/...` named like the existing keys,
game copies via `npm run prepare-art` / `npm run prepare-audio`, entries in `src/assetManifest.js` / `assetKeys.js`;
then move each root drop into `unused-assets/root/` and record it in `unused-assets/README.md`):

- **Ballerina Cappuccina**: `ballerina cappuccina idle pose.png`, `... attack pose.png`, `... spin ability pose.png`,
  `... death pose.png`; spin sound `Ballerina Cappuchina Woosh.mp3`.
- **Fruli Frula**: `Fruli Frula Idle Image.png`, `Fruli Frula Attack pose.png`, `Fruli Frula Death Pose.png`.
- **Glurbo Fruttodrillo**: `Glorbo Fruttodrillo Idle Pose.png`, `Glorbo Futtodrillo Enemy attack pose.png`,
  `Glorbo Fruttodrillo enemy death pose.png` (Brady's file names have typos; the enemy's name is **Glurbo Fruttodrillo**).
- **Village Bell**: `Village Bell Level 0(Ruined Image).png`, `Village Bell level 1 image.png`, `Village Bell Level 2
  Image.png` ... `Level 5 Image.png`, and the ringing versions `Bell Swung Level 1.png` ... `Bell Swung Level 5.png`;
  sound `Bell Rung Sound.mp3`.
- **Decor**: `Tree.png`, `Tree Grove(group) Image.png`, `Firefly Group Decor for Nightime.png`; sound
  `Tree Removed Sound.mp3`.
- **Merge arrow**: `Down Facing Green Arrow UI.png`.
- **MultiTurret shot**: `Multiturret Attack Sound(per projectile).mp3` (plays once per cannonball).

**MultiTurret art** is in a zip in Brady's Downloads folder:
`C:\Users\messi\Downloads\Multi_Turret and merged multiturret assets.zip` (extract it into a new empty scratch folder,
not the repo). It holds `Multi_Turret/Multi_Turret_level_{1..5}_{left,right,left_back,right_back}.png` (5 pictures in 4
diagonal facings) and `Multi_Turret/Multi_Turret_Merged_{left,right,left_back,right_back}.png`. Map the 4 facings the
same way the Cannon's `_dl/_dr/_ul/_ur` pictures are used, and install them into `art-source/buildings/` with the
project's naming. Don't leave the zip or the extracted files in the repo.

Measure every new picture (trim, foot anchor, ground share, scale) the way `src/objects/BuildingView.js` and the enemy
views do, so each stands correctly on its tiles and is sized consistently with the existing art; check with
screenshots.

## 3. The items

### 1. New enemy: Ballerina Cappuccina, ability "Pirouette"
- **Profile:** fast, fragile ground dancer. **Debut around wave 8.** 140 HP, speed 1.35, 12 damage every 1 s, targets
  the nearest building. Bounty/Shakes in line with similar early enemies (you design). Space (item 8): you design (~2).
- **Pirouette:** every 5 s she spins for 2 s. While spinning, **every attack that hits exactly one target misses her**:
  Cannon, Locklair arrows, Spear Thrower, the Tower of Rah's beam, the Brisket King's hits, the Hatsune Queen's bolts and
  the Locklair Mage's zap. **Area and multi-target damage still hits:** Litman Mortar, Gandolf's fireball burst, KSI
  bottles/chill, F.L.O.C.K zaps, Diddypult oil, traps, every spell, and any splash / chain / pierce extra hits. Merged
  abilities follow the same rule (the Barrage Bastion's cannonballs are single-target and miss).
- **Visual:** she plays her spin pose with a fast spin animation and a swirl of cream coffee foam; a "MISS!" floating
  text pops when a shot passes through her. Her spin plays `Ballerina Cappuchina Woosh.mp3`.
- Ability row in How to Play with the name "Pirouette", the rule above in one line, and her icon (item 13).

### 2. Fix tutorial text overflowing its box
Audit **every** guide/tutorial bubble (the first-village tutorial, the RV Lab and Fuel Station guides, the new Bell
guide, tips, anything else that shows guide text) at desktop and phone sizes, and make each bubble size to its text:
wrap, grow the bubble, and shrink the text slightly only if it still doesn't fit. Nothing may spill out. Screenshot every
step.

### 3. New defense: MultiTurret
- Fires a volley of **4 small cannonballs in quick succession, switching to a different target for each shot** when
  there's more than one enemy in range, then a cooldown. Hits **ground and air**.
- **Unlocks at Village Hall 4.** Count: 2 at VH4, 3 at VH8, 4 at VH12 (fit it into `limits` like the others).
- **10 levels, a new picture every 2 levels** (pictures 1-5). It **turns to face each target** (the 4 facings), switching
  as each shot picks a new target, like the Cannon.
- Damage, range, volley spacing, cooldown, costs and HP: **(you design)**, positioned as a swarm/flyer killer that is
  weak against big tanks and against Ballerina's Pirouette.
- **RV Lab perk tree, 3 paths x 5 tiers (you design)**, following the existing perk rules and patterns (for example a
  "Volley" path for more shots, "Caliber" for damage/knockback, "Tracking" for range/air).
- Add it to the shop, How to Play (buildings) and everywhere other defenses appear (Info panel, upgrade window, stats).

### 4. Merged MultiTurret: "Barrage Bastion", ability "Spin-Up"
- Merge of two Level 10 MultiTurrets, using the merged pictures (4 facings). Merged stats follow the other merges
  (about 2x).
- **Spin-Up:** each volley fired while enemies stay in range cuts the cooldown by **15%**, up to **60%** faster after 4
  volleys. With nothing in range it cools back down, losing one step per second. Its barrels visibly glow hotter with
  each step.
- **Mastery: 5 tiers (you design)**, in the existing Mastery format (costs Shakes + Bitcoin like the others).
- Ability row in the merge UI / How to Play, and its ability icon (item 13).

### 5. New enemy: Fruli Frula
Flying melee **air swarm** (like Clash minions), a **plain enemy (no ability row, no icon)**. **Debut around wave 9.**
Arrives in **packs of 4-6**; each 70 HP, speed 1.5, 9 damage every 0.6 s, flies over walls, targets the nearest
building. Space 1. The first air swarm (Bombardillo is a single bomber), so multi-target anti-air shines.

### 6. New enemy: Glurbo Fruttodrillo
**Pure damage tank** (like a P.E.K.K.A), a **plain enemy (no ability row, no icon)**. **Debut around wave 30.**
2,400 HP, speed 0.5, **300 damage every 2.5 s**, targets the nearest building of any kind. Space 15. Bounty/Shakes in
line with Lirili/Patapim. Tune after a wave 30-40 playtest.

### 6b. New enemy: Bobrini Cocosini (added by Brady on 2026-12-04)
A capybara in a coconut shell. **Ground support healer**: each time it attacks, it **heals every enemy in a radius
around it** (itself included). It has an **ability row and an ability icon** like the other special enemies (ability
name, heal amount, radius, HP, speed, damage, debut wave, Space and bounty: you design). Pictures (repo root):
`Bobrini Cocosini idle pose.png`, `Bobrini Cocosini Attack pose.png`, `Bobrini Cocosini death pose.png` (key
`bobrini`). It has no sound of its own: reuse existing sounds that fit (for example the heal sound for its heal
pulse). Its heal shows the Heal color (green) from item 11 + 15 on the enemies it heals. Add it to the niche table
(item 7), the Space table (item 8) and How to Play.

### 7. Every enemy has a niche, the right debut, and a better How to Play
- **(you design)** A niche table for all 28 enemies (24 existing + 4 new): role, what counters it, debut wave, Space.
  Spread debut waves so new enemies arrive steadily, including the 4 new ones. Only change an existing enemy's numbers
  or debut where two overlap too much or a debut is badly placed; list every change.
- **How to Play redesign** for PC and phone, built to hold any number of future enemies: **category tabs** (Ground,
  Air, Ranged, Bosses, Spawned = troops other enemies create), each showing a **grid of enemy cards** (picture, name,
  debut wave, Space) that **reflows to the screen width** (more columns on PC, 2-3 on phones) and **pages/scrolls**
  when full. Tapping a card opens the existing detail page (stats, ability row, defenses that hit it). Reuse the same
  pattern for the buildings section so new buildings (MultiTurret, Village Bell) fit too.

### 8. Housing space: capacity-based waves
- Give **every enemy a "Space" stat** (**you design**; e.g. Tung Tung 1, Fruli 1, Ballerina 2, Tralalero 2, Tripi Tropi
  5, Lirili/Patapim 10, Glurbo 15, Da Baby Car 30).
- **Rework waves:** each wave has a **capacity** that grows with the wave number, filled with the wave theme's enemies
  by Space. Keep difficulty about the same as today at the same wave number (check by comparing a few waves'
  total HP and DPS before and after). Keep themes, debut waves, boss waves, entrances and the existing per-theme caps
  working.
- Show Space in How to Play (cards and detail page).

### 9. Bitcoin : Shakes = 10 : 1 everywhere
- **Fixed exchange rate: 1 Shake = 10 Bitcoin.** Keep every **Bitcoin** number as it is and **retune every Shake
  number** from it: Shake Collector production and stock (a top Bitcoin Mine's rate / 10), Shake Storage and the
  Village Hall's Shake capacity (Storage / hall Bitcoin capacity / 10), Shakes per wave and per enemy (Bitcoin
  rewards / 10), and every Shake-priced cost (RV Lab research, Fuel Station brewing, merges, Mastery, hero upgrades)
  set to the Bitcoin-equivalent value / 10. Update `rules.shakeGoldValue` to 10.
- **(you design)** the full old -> new tables.
- Existing saves keep their current Shakes (capped to the new storage).
- **Worker gnomes also boost Shake Collectors:** gnomes work Shake Collectors by day as well as Bitcoin Mines, adding
  the same % boost, so the extra Shakes are exactly 1/10 of what the same gnomes add in Bitcoin. They split between
  nearby mines and collectors. Show it in each collector's Info.

### 10. Merge partner highlight: green + see-through arrow
While picking a merge partner (after tapping Merge on a Level 10 defense), every valid partner **glows green instead
of today's orange** and gets the **`Down Facing Green Arrow UI.png` arrow** over it: **about 70% opacity** (see-through
so it never hides the building), **gently bobbing up and down and pulsing** in brightness, drawn above buildings but
under windows. Nothing shows outside partner-picking.

### 11 + 15. Spell domes and one color per effect, game-wide
- Every dropped spell shows a **glassy 3D dome** (a translucent half-sphere in the spell's color, the spell's radius,
  soft shine, a rim on the ground) that rises when cast, pulses gently while active and fades when the spell ends.
  Instant spells (Energy Drink lightning) flash a dome for ~0.5 s.
- Every effect tints whatever it's on, **game-wide, for all existing and new effects**, with this approved table:

  | Effect | Color |
  | --- | --- |
  | Rage (Karuba Coffee), on defenses and heroes | purple |
  | Haste: DJ Babyface's Drop the Beat boost, on defenses and gnomes | pink |
  | Heal (Donut) | green |
  | Invincible (Arcane Aegis) | **white flashes** |
  | Hidden (Chocolate Milk, Encore Cloak) | see-through + cocoa shimmer |
  | Chilled (Frigo's aura on defenses; KSI bottles on enemies) | pale frost blue |
  | Stunned (Quandale's dash on buildings) | electric yellow |
  | Silenced (John Pork's call on F.L.O.C.K) | grey |
  | Frozen (Ice Bag) | ice blue, solid |
  | Burning (Tower of Rah, Spicy Tornado) | orange-red |
  | Shocked (Energy Drink) | electric yellow |
  | Oiled (Diddypult pools) | amber |
  | Netted (Sky Net) | teal |
  | Pinned / Reeled (Locklair Citadel, Harpoon Ballista) | steel grey |
  | Goo-enraged (Grimace) | magenta |
  | Knocked back (Village Bell pulse) | bronze flash |
  | Spinning (Ballerina's Pirouette) | cream foam swirl |

  Map any other existing effect you find (poison, weaken, marks...) to the nearest fitting color and list it in the
  design doc. Keep tints readable (no effect may hide an enemy's or building's identity) and consistent between the
  dome, the tint and any particles.

### 12. New defense/economy building: the Village Bell
- **One per village**, like Clash's Clan Castle. It **starts as a Level 0 ruin, already placed** near the village
  center (a fixed free spot a few tiles from the starting Village Hall, in every new **and existing** village; in an old
  village where that spot is taken, the nearest free spot). Once rebuilt it can be moved in Edit Mode. (Nothing can be
  sold.)
- **Rebuild = Level 1:** needs Village Hall 3 and about 2,000 Bitcoin. **Levels 2-5** need Village Halls 5, 8, 11 and
  14; costs in line with the other utility buildings (you design).
- **Bell guide:** after rebuilding, a short guide (styled like the Fuel Station / RV Lab guides) shows how to ring it
  and what the pulses do.
- **"Ring the Bell" (between waves only):** a button in its Info panel. Ringing multiplies **Bitcoin Mine and Shake
  Collector production** for **60 s (90 s at Level 5)**: **x1.5 at Level 1 rising to x2.5 at Level 5**. Usable **once per
  break** (recharges when a wave is cleared). A **"ring the bell" indicator** floats over the bell when it's ready
  (icon from item 13), like the heroes' ready icons. Ringing plays `Bell Rung Sound.mp3` at full volume and swings the
  bell (its "swung" picture).
- **During waves, pulses ONLY while an enemy is in range:** every **8 s (6 s at Level 5)**, radius **4 tiles (5 at
  Level 5)**, a bronze shockwave ring that pushes enemies about **1 tile outward**, **air and ground**, **no damage**.
  Bosses (Da Baby Car) and huge tanks (Glurbo, Lirili, Patapim, Grimace) are only nudged a little; a Quandale dash is
  interrupted. Each pulse swings the bell and plays a **shorter, quieter** version of the Bell sound.
- **RV Lab perk tree, 3 paths (you design)**, e.g. Louder (radius), Faster (pulse rate), Richer (ring boost).
- Add it to the shop flow (rebuild instead of buy), How to Play (buildings), the Info panel and the upgrade window.

### 13. Image prompts (write them, Brady generates the pictures)
Write `docs/design/v0.16.0-icon-prompts.md` in the exact style of `docs/phase3/team/enemy-ability-icon-prompts.md`
(the same shared style line, a table, then one detailed prompt per icon with its file name):
- the Ballerina's **"Pirouette"** ability icon (`ui_enemy_ability_ballerina.png`);
- Bobrini Cocosini's ability icon (`ui_enemy_ability_bobrini.png`), once its ability is decided (item 6b), and give
  Brady that prompt in the Phase A summary and the final report;
- the Barrage Bastion's **"Spin-Up"** ability icon (named like the other `ui_ability_*` merge icons);
- the Village Bell's **"Ring the Bell"** ready indicator (floats over the bell, like `ui_feast_ready.png`) and its
  **"Ring the Bell"** button/ability icon.
Until Brady supplies them, draw a clean stand-in (the enemy/building picture in the icon frame), and make the real
files drop in by name with no code change.

### 14. New decor: single Tree, Tree Grove, Firefly Group
- Scatter them per village from the village's own decor seed (like the grass tufts): about **6-10 single trees, 3-5
  groves and 4-6 firefly groups**, on free land only (never on buildings, walls, entrances/paths or water). Existing
  villages get them on free tiles.
- **Fireflies** glow, flicker and drift at **night** and **disappear by day**; they can't be removed.
- **Removing decor (trees and groves):** tap one, then a Remove button, like Clash obstacles: **single tree 100 Bitcoin,
  grove 300 Bitcoin**, plus a small Shake reward as a thank-you (a few Shakes, you design). Plays
  `Tree Removed Sound.mp3`. Removed decor stays gone (saved). **Buildings can no longer be placed on decor**: it must
  be cleared first. Grass tufts stay automatic (they never block).

### 16. Clean up
Once done: every installed drop moved from the repo root to `unused-assets/root/` (recorded in its README), no
extracted zip leftovers, no temp files or debug code, and any game asset that nothing loads anymore removed only after
checking every reference (never delete `art-source/` originals, audio the game loads, or database migrations).

### 17. Balance log and version
- New `docs/BALANCE_LOG.md`: a running balance log, newest first. For v0.16.0, one table per area (enemies incl. the
  niche/debut changes and Space, defenses incl. the MultiTurret, economy/Shakes at 10:1, waves, the Bell, decor) with
  **old -> new** values and the reason. Future releases add to it.
- Version **0.16.0** everywhere (CLAUDE.md), the **What's New** entries for every player-visible item (new 0.16 tab),
  and a `## 0.16.0` **CHANGELOG** section (with a **Database:** line if you add a migration).

## 4. Verification (Phase B)
- `npm test` passes with new tests for: Pirouette's hit/miss rule, the MultiTurret volley targeting and Spin-Up ramp,
  Space-based wave building, the 10:1 economy, gnome collector boost, the Bell's ring and pulse rules, decor placement
  and removal, merge highlighting, effect colors, and old-save migration.
- `npm run build` succeeds.
- Muted headless browser checks with screenshots you look at (desktop and phone): each new enemy in a wave (the
  Ballerina's spin + "MISS!"), the MultiTurret firing and turning, a Barrage Bastion merge + Spin-Up glow, the merge
  arrows, every spell's dome and each effect color, the Bell ruin -> rebuild -> guide -> ring -> pulses, decor by day
  and night and its removal, How to Play on PC and phone, and every tutorial bubble.
- Load an old v0.15 save (local backend) and check it migrates cleanly.

## 5. Docs to update (Phase B)
- `README.md` (every new system, file and number), `CHANGELOG.md`, `src/patchNotes.js`, `docs/BALANCE_LOG.md`.
- **Feature list 7:** `docs/phase3/feature-lists/iBTD_Fixes_and_Features_7.md` in the same format as Lists 1-6 (title,
  the key/value table, the Types legend, the Summary table, then each item with **Type / Status / Version / Date**,
  **Request** and **Outcome**), plus a matching `.docx` if the converter is available (it was at
  `C:\Users\messi\AppData\Local\Temp\claude\67ec2a9ba669a396\8834e69e-dae0-4284-a556-399d84ebd125\scratchpad\md2docx.js`,
  run with `NODE_PATH` pointing at a folder with the `docx` package; if it's gone, write the Markdown only and say so).
- The design doc and the icon-prompts doc.

## 6. Report to Brady (end of Phase B)
Files changed, how each item was verified (screenshot paths), test and build counts, the final numbers (or a pointer
to BALANCE_LOG.md), anything left out or uncertain, any migration Brady must run, and the icon prompts. Then wait for
Brady's OK and push.
