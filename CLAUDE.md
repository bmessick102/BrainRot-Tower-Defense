# Notes for agents working on Italian Brainrot Tower Defense

The README is the full reference (every system, file and number). This file holds the rules for things agents add
over and over, starting with the release notes.

## Player text

Every description, perk line, tip, guide and What's New entry follows the rules in README.md, "Writing player text":
short, not over-explained, no parentheses, Bitcoin and Shakes. tests/v018-writingRules.test.js checks them.

## Building stats

A new building, perk tree or stat screen uses the shared stats per category (defense, hero, economy, village) listed in
docs/design/building-stats.md: which stats each category shows, where each number comes from, and a checklist.

## UI that grows (v0.19.8)

- A list, card grid or tab row never assumes how many items it has. Lay it out with src/logic/paging.js (`pageOf`,
  `gridSlot`, `gridRows`) and, when it can outgrow its window, page it with src/objects/Pager.js `addPager` (Brady:
  pages, not scrolling). Never `forEach` straight into fixed rows.
- New windows use the RV Lab / Fuel Station look from src/objects/uiDraw.js: `drawCard`, `drawHeaderBand`, `drawTray`.
- Text that can be long (names, descriptions, numbers) goes through `fitOrTrim` or `clampHeight`, not just `fitWidth`.
- Check it with temporary mock content (0, 1, odd counts, many, very long names) on desktop and at 844 x 390, and keep
  the mock content out of the commit.

## Content that grows (v0.19.9)

SCALABILITY_GUIDE.md says where a new enemy, building, perk tree, hero, spell or asset goes. In short:

- New content starts as a config entry. Type lists come from the config through src/logic/registry.js `orderedKeys`:
  don't add another hand-written list of every enemy or building.
- Perk trees can have 1-3 paths of 1-5 tiers, never more (Brady). Ask `pathKeysOf`, `tierCountOf`, `maxTierOf`; never
  loop over `PATH_KEYS` or up to `MAX_TIER` for a type's tree.
- Never delete an id a save can hold: map it in save.js `RENAMED`, or leave it to `retireUnknownContent`.
- A scene's own listeners (`this.events.on`, `this.game.events.on`, `this.scale.on`, window) come off at shutdown, and a
  new battle list on the state is emptied when a wave starts.
- Keep heroes and abilities as their own logic modules (Brady): no generic ability engine. Register them instead of
  naming them: a hero is a row in src/heroList.js plus its hooks in heroes.js `HERO_LOGIC`; an enemy ability is a row
  in `EVERY_STEP_ABILITIES`, `MOVEMENT_MODES`, `SPECIAL_ATTACKS` (enemies.js) or `ACTION_ABILITIES` (specialEnemies.js).
  Don't write `[state.hero, state.queen, ...]` or `type === 'queenAltar' ? ...` chains.
- Find enemies and buildings by id with src/logic/lookup.js `enemyById` / `buildingById`, not `.find`.

## Patch notes (the in-game "What's New") and CHANGELOG.md

Every release that players will notice updates **both**:

1. `src/patchNotes.js`: the What's New window players see on the title screen (written for players).
2. `CHANGELOG.md`: the developer changelog (written for the team, may name files and config keys).

### Version

- Bump `version` in `package.json` (and the two matching lines in `package-lock.json`) and set the same value as
  `PATCH_NOTES.version` (a test checks they match). Use semver: a new feature or a reworked system is a minor bump
  (0.7.0), fixes and small tweaks are a patch bump (0.7.1).
- Never edit the notes of a version that is already live (pushed to `main`): add a new version instead, or players
  who already saw the window won't see the change (it only reopens when `version` changes).
- `PATCH_NOTES.title` is `What's New in v0.7` for a minor release, `What's New in v0.7.1` for a patch.

### Sections (fixed order, skip empty ones)

| `type` | Heading | What goes there |
| --- | --- | --- |
| `feature` | New Features | Something players couldn't do or meet before: a new building, enemy, screen, mode or system. |
| `change` | Changes | An existing thing that works differently now: a rework, a new look, new effects, a moved unlock. |
| `balance` | Balance | Numbers only: costs, health, damage, limits, wave strength, rewards. |
| `fix` | Bug Fixes | Something that was broken and now works as intended. |

Write the fix as what players saw ("Enemies crossing a destroyed building were drawn under its rubble"), then what it
does now. If an entry could fit two sections, use the first one in the table.

### Order inside a section

1. **Biggest change first**: how much it changes the game for a player (a new online feature or a new enemy before a
   new picture; a rework before a tweak).
2. **Then newest first** among changes of about the same size (0.7.0 before 0.6.3).

A release lists its own changes **and** the entries of the recent patches before it (since the last minor release),
merged into the same sections and sorted by the rules above, so players who skipped a patch still see it.

### One object per minor update (since 0.7.1), shown in era tabs (since 0.20)

The data has an object for each minor update: `PATCH_NOTES` is the latest, `PATCH_HISTORY` holds the older ones,
newest first. The window groups them itself (`patchEras`): the latest alone ("v0.20 · Latest"), then five minor
updates to a tab ("v0.15-0.19"), each patch a heading with its entries under it. Each release has `release` (`'0.7'`),
`version` (its newest patch) and
`sections`; every entry's `version` must belong to its tab's `release` (a test checks this). When a new minor release
ships (0.8.0), move the current `PATCH_NOTES` sections into a new object at the **front** of `PATCH_HISTORY`
(`release: '0.7'`, `version: '0.7.x'`, with the `entries` getter), then start `PATCH_NOTES` fresh with `release: '0.8'`.
Don't edit an older tab's entries afterwards except to fix a mistake.

### Each entry

```js
{ version: '0.7.0', icon: { enemy: 'bicus' }, title: 'New enemy: Bri Bri Bicus Dicus, from Village Hall 5',
  text: 'An armored legionary. Its armor bar must break before it takes health damage. Heavy hitters crack it fastest.' }
```

- `version`: the release the change shipped in (shown as a small tag after the title).
- `icon`: `{ building: type, level }` (that level's picture), `{ enemy: kind }`, `{ spell: kind }`, `{ hero: true }`
  (the Brisket King) or `{ texture: key }`. Pick the thing the entry is about. A building icon above Level 1 is loaded
  up front automatically (src/assetPlan.js).
- `title`: short, says what changed; name the unlock with a comma: "New defense: MultiTurret, from Village Hall 4",
  "New enemy: Steve, wave 42". No parentheses, and no "Fixed:" or "New:" prefix: the section says it.
- `text`: one to three short sentences in plain words for players: what it is or does, and what to do about it. No
  file names, config keys or code terms, and no parentheses. Keep it under 230 characters.

### CHANGELOG.md

Add a `## <version>` section at the top with a one-line summary (and any **Database:** migration to run), then the
same four groups as headings in the same order: `### New Features`, `### Changes`, `### Balance`, `### Bug Fixes`,
each sorted biggest first, then newest first. Unlike the What's New, the changelog is for developers: name the
files, config keys and numbers, and say what an older save or village does.

### Check

`npm test` (tests/v07.test.js checks the What's New format: section order, versions, every entry complete), then open
the title screen and page through What's New to check that nothing overflows.
