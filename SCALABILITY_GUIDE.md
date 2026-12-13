# Scalability guide

How to add content and UI to Italian Brainrot Tower Defense without breaking what is there. Written for developers and
coding agents. README.md is the full reference for every system and number; CLAUDE.md holds the release rules (What's
New, CHANGELOG, version). This guide is the "where does a new thing go" map, written after the scalability audit of
v0.19.8 and v0.19.9.

## The rules in one screen

1. **Content is data.** A new enemy, defense or spell starts as a config entry. The type lists build themselves from
   the config (src/logic/registry.js `orderedKeys`), so nothing else has to name it for it to exist.
2. **Behavior stays in modules.** A new ability is code in its own logic module, switched on by a config field. There
   is no generic ability engine, by choice.
3. **UI never assumes a count.** Lists, grids and tab rows are laid out with src/logic/paging.js and paged with
   src/objects/Pager.js `addPager` when they can outgrow their window. Pages, not scrolling.
4. **Text can be long.** Names, descriptions and numbers go through `fitOrTrim` or `clampHeight`.
5. **Saves outlive content.** Never delete an id that a save can hold. Rename it with save.js `RENAMED`, or let
   `retireUnknownContent` set it aside.
6. **Test with mock content**: 0, 1, an odd count, many, very long names. Check desktop and 844 x 390. Keep the mock
   content out of the commit.

## Adding an enemy

| Step | Where |
| --- | --- |
| Stats: `name`, `role`, `space`, `radius`, `type` (ground, ranged, air...), `hp`, `speed`, `damage`, `attackInterval`, `attackRange`, `bounty`, and `fromWave` for its first wave | `CONFIG.enemies.<kind>` in src/config.js |
| Description for How to Play | `ENEMY_DESCRIPTIONS` in src/enemyText.js |
| How to Play tab | automatic from the config: `droppedBy` makes it Spawned, `boss` or a big `space` makes it a Boss, `type: 'air'` Air, else Ground (src/howToPlayGrid.js `fallbackEnemyCategory`); `enemyCategory` in src/enemyText.js overrides it |
| Picture | `art-source/enemies/enemy_<kind>.png`, then `npm run prepare-art`. Optional poses `enemy_<kind>_attack.png`, `_death.png` |
| Size on screen | `DISPLAY_HEIGHT` in src/objects/EnemyView.js (40 px if not listed); add the kind to `FACES_LEFT` if its picture faces left |
| A special ability | a config field (`spawn`, `call`, `summon`, `quake` are read by src/logic/specialEnemies.js `stepEnemyAbility`) and its code in a logic module |

What happens on its own: it joins `ENEMY_KINDS` after the existing kinds (the old order decides wave rounding, so it
never changes), the wave queue order `QUEUE_ORDER` (unless `droppedBy`: it only comes with the enemy that drops it),
How to Play, and the placeholder pictures BootScene draws until the art exists. tests/v0199-registry.test.js adds 100
mock enemies to prove it, and checks that every shipped enemy has a name, a description and a tab.

## Adding a defense or another building

| Step | Where |
| --- | --- |
| Stats and levels: `name`, `hitsGround`, `hitsAir`, `fireInterval`, `range`, `minRange`, `splashRadius`, `unlockTownHall`, `levels: [{ cost, hp, damage }]` | `CONFIG.defenses.<type>` in src/config.js (other buildings have their own top-level section) |
| Capacity points | `CONFIG.capacity.weights.<type>` (its group: defense, economy or trap) |
| Projectile | `DEFENSE_PROJECTILE` in src/logic/combat.js and `CONFIG.projectiles.<kind>` (`speed` or `flightTime`) |
| Description | src/buildingText.js |
| Pictures | `bld_<type>_lv<n>.png` (picture n covers levels 2n-1 and 2n), or `bld_<type>.png` for every level; `npm run prepare-art`. A missing picture falls back to the closest lower one |
| Perk tree | `registerPerkTree(type, tree, group)` in src/abilityConfig.js, icons `ui_perk_<type>_<path><tier>` |
| Stat bars | its category in docs/design/building-stats.md |

`DEFENSE_TYPES` and `BUILDING_TYPES` pick up a new `CONFIG.defenses` key on their own. A non-defense building is added
to its category list in src/logic/buildings.js (`ECONOMY_TYPES`, `UTILITY_TYPES`...): the registry test checks every
building has exactly one category.

## Adding a perk tree or changing its size

`registerPerkTree(type, { a: { name, tiers: [...] }, b: ..., c: ... }, 'defense' | 'economy')`. Each tier needs `name`,
`desc` and `fx` (`...Pct` and `...Add` keys add up down a path, other keys keep the largest value: abilities.js
`mergeFx`). It throws on a malformed tree, so a typo fails the tests and not the game.

Since v0.19.9 a tree may have **one to three paths** (`a`, `b`, `c`) of **1 to 5 tiers** each. Code that needs the size
asks `pathKeysOf(type)`, `tierCountOf(type, path)` and `maxTierOf(type)` (src/abilityConfig.js, re-exported by
src/logic/abilities.js), never `PATH_KEYS` or `MAX_TIER`: research, saves, stat bars, the RV Lab window and the pips
over buildings already do. tests/v0199-perkTrees.test.js swaps in a 3-and-2-tier tree.

More than three paths or five tiers is a design call first: the RV Lab level gate (`labMaxTier`: tier T needs lab
level 2T-1, so five tiers at Level 9-10) and the room in the research window.

## Adding a hero

Heroes are code, one module each, wired by hand in a few known places (Brady chose modules over a generic engine):

- the altar: a building type in `HERO_TYPES` (src/logic/buildings.js) and `HERO_OF_ALTAR` (src/logic/heroes.js);
- the hero: a logic module like src/logic/queen.js with `ensure`, `step`, `waveStarted`, `afterWave`, `stats` and, if
  enemies can hit it, `damage` and `targetable`, each called from src/logic/heroes.js;
- the view: a class like src/objects/HeroView.js;
- its perk tree (`registerPerkTree`), its stats as the hero category (docs/design/building-stats.md), and
  `ART_LEVELS` in src/assetPlan.js (hero altars change picture every 4 levels).

## Adding a spell, decor, achievement or patch-notes release

- **Spell**: `CONFIG.fuelStation.spells.<kind>` joins `SPELL_KINDS` on its own; its effect goes in src/logic/spells.js,
  its icon is `ui_spell_<kind>.png`.
- **Decor**: `DECOR` and `DECOR_KINDS` in src/logic/decor.js (the list's order is the placing order).
- **Achievement**: an entry in `ACHIEVEMENTS` (src/logic/achievements.js) with a unique `id` and an existing `group`.
  The window pages them, so any number fits.
- **Release**: CLAUDE.md. The What's New window pages its tabs past 14 releases.

## Assets

Every file is named after the key the code uses (README.md, "Art and audio naming"). Originals are PNGs in
`art-source/`; `npm run prepare-art` makes the WebP copies and src/assetManifest.js. src/assetPlan.js decides what
loads when: the UI, enemies, heroes, spells and every building's Level 1 picture load at start, higher levels on
demand. Code asks for a picture by key and draws a fallback while it isn't there, so a missing file never crashes.

## UI components

| Need | Use |
| --- | --- |
| A window | src/objects/Modal.js; the RV Lab / Fuel Station look from src/objects/uiDraw.js: `drawCard`, `drawHeaderBand`, `drawTray` |
| A grid or list | `pageOf(items, perPage, page)` gives `{ items, page, pages }`; `gridSlot(i, cols)` gives `{ col, row }`; `gridRows(count, cols)`; `fitCount(room, item, gap)` for how many fit (src/logic/paging.js) |
| Page arrows | `addPager(scene, { x, y, page, pages, onPage })` (src/objects/Pager.js): the shared arrows and "n / m" |
| Long text | `fitOrTrim(text, maxW)` shrinks to 72% then trims with an ellipsis; `clampHeight(text, maxH)` drops words from the end of wrapped text until it fits, with an ellipsis (uiDraw.js) |
| Stat bars | the rows from src/logic/perkStats.js, drawn by `drawStatBars` (src/objects/PurchasePreview.js); one bar is uiDraw.js `drawStatBar` |

A window keeps its page in a field (`this.page`), redraws on `onPage`, and resets the page when its tab changes. Open
it on the page that matters (the Achievements window opens on the first reward to claim).

## Collections and performance

- The battle lists on the state (`projectiles`, `pools`, `strikes`, `nets`, `jugs`, `barriers`...) are emptied at the
  start of every wave (src/logic/waves.js); a new one must be too.
- Phaser keeps a scene's own listeners (`this.events.on`, `this.game.events.on`, `this.scale.on`, window listeners)
  when the scene restarts. Remove each one in `this.events.once('shutdown', ...)`. Input and keyboard listeners are
  cleared for you. Window listeners on the GameState use a context and come off with it (`gs.on(name, fn, ctx)`).
- In per-step code, don't build strings or arrays per call. `abilityFx` and `getNav` are cached (v0.19.9); measure
  with `node --cpu-prof scripts/sim-maxed-base.mjs --mode=live --waves=150 --seeds=7`, a maxed Village Hall 20 village
  at wave 150 (about 2 ms of logic per step).

## Saves

- `SAVE_VERSION` and the `migrateV<n>` chain in src/logic/save.js upgrade older saves; add a migration when the shape
  changes.
- **Renaming an id**: add `old -> new` to `RENAMED` (buildings, spells, decor). **Removing content**: nothing to do;
  `retireUnknownContent` moves what this version doesn't know into the save's `retired` record, kept and written back,
  so the village still loads and nothing is lost if the content returns.
- tests/v0199-saveCompat.test.js; also load an older save in the browser after a change.

## Checklist for a change that adds content

1. Config entry, text, pictures, `npm run prepare-art`.
2. `npm test` (the registry, writing-rules and save tests catch most gaps) and `npm run build`.
3. Look at every screen that lists it, with mock counts, on desktop and at 844 x 390.
4. What's New and CHANGELOG as CLAUDE.md says.
