# User stories (retrospective, reconstructed from the repository)

> **Reconstructed from the repository.** The team planned in Jira (Nathan DiCarlo); that board is not available. These stories were written after the work shipped, one per feature group, so they are **retrospective**. Acceptance criteria are taken from the README, CHANGELOG.md and the automated tests; the test file that checks each group is named. The three final-sprint stories at the end are new and not yet built. Card ids refer to [KANBAN.md](KANBAN.md). Tests: 85 files, 910 passing at v0.15.3 (agent-run). The "Checked by" files were matched by topic and file name; individual assertions were not audited.

## Sprint 1: the MVP (first commit)

| Card | Story | Acceptance criteria | Checked by |
| --- | --- | --- | --- |
| S1-01 | As a player, I want to rebuild my ruined Village Hall and upgrade it, so that I unlock more buildings. | The game starts with the hall in ruins (level 0) where nothing else can be built; rebuilding costs gold; the hall has 10 levels; a building's level never exceeds the hall's (README, `CONFIG.townHall`). | `tests/hall0.test.js`, `tests/buildings.test.js` |
| S1-02 | As a player, I want mines that fill and storage that holds my Bitcoin, so that I can fund my base. | A mine fills its own stock up to its cap; clicking collects only what fits under the storage capacity; a hit storage drains gold (README, charter section 9). | `tests/economy.test.js` |
| S1-03 | As a player, I want a range of defenses and traps, so that I can build different strategies. | Nine types (Cannon, Locklair Tower, Litman Mortar, Gandolf Tower, Firework Launcher, Diddypult, F.L.O.C.K Tower, Tower of Rah, Mousetrap) each with its own targets and behavior; limits per Village Hall level. | `tests/combat.test.js`, `tests/catapult.test.js`, `tests/flock.test.js`, `tests/towerOfRah.test.js`, `tests/mousetrap.test.js` |
| S1-04 | As a player, I want walls that enemies must break or walk around, so that layout matters. | Walls join into fences; enemies path around them or break through; wall levels and counts follow the Village Hall (README "Walls and pathfinding"). | `tests/pathfinding.test.js`, `tests/wallJoins.test.js` |
| S1-05 | As a player, I want different enemies that attack in different ways, so that waves stay varied. | Nine enemy kinds (ground, ranged, air, wall-jumper, invisible thief, wall-breaker, balloon, summoned Neegy); each behaves as described in How to Play. | `tests/enemies.test.js`, `tests/thief.test.js`, `tests/breaker.test.js`, `tests/balloon.test.js` |
| S1-06 | As a player, I want a wave to attack at night, so that I must prepare. | A day/night clock runs; waves grow with the Village Hall; the game is over when the Village Hall is destroyed (README). | `tests/waves.test.js`, `tests/dayNight.test.js` |
| S1-07 | As a player, I want gnomes that mine and repair. | Houses hold gnomes; by day they work mines; in raids they repair damaged buildings. | `tests/villagers.test.js`, `tests/houses.test.js` |
| S1-08 | As a new player, I want a guided first game. | The guide walks mine, storage, cannon, Village Hall upgrade and the first wave; each step advances only on its event; it can be skipped. | `tests/tutorial.test.js` |
| S1-09 | As a player, I want to rearrange my base. | Edit mode opens from the Edit button; a carried building drops on a valid spot or swaps with one other building when both fit; not during a wave. | `tests/swap.test.js`, `tests/grid.test.js` |
| S1-10 | As a player, I want to sign in and keep several villages. | Email and password sign-up and login; up to 5 villages per account, each with its own save; delete asks for confirmation; accounts never see each other's villages. | `tests/session.test.js`, `tests/saveTypes.test.js` |
| S1-11 | As a player, I want achievements to claim. | 25 achievements with gold rewards, claimed in game; progress is kept per account. | `tests/achievements.test.js` |
| S1-12 | As a player, I want to compare with others. | Leaderboard by furthest wave; league badges Bronze to WarLord. | `tests/leagues.test.js` |
| S1-13 | As a player, I do not want to lose progress. | Saves upload in the background with a device copy; a change that never reached the server is recovered at the next login; invalid or corrupt saves are refused without crashing. | `tests/session.test.js`, `tests/save.test.js` |
| S1-14 | As a player, I want music, sound and a site that stays current. | Music tracks and sound effects play; pushing to `main` runs the tests, builds and publishes to GitHub Pages (`.github/workflows/deploy.yml`). | (workflow; `npm test`) |

## Sprints 2 to 8 (v0.3.0 to v0.14.0)

| Card | Story | Acceptance criteria | Checked by |
| --- | --- | --- | --- |
| S2-01 | As a player, I want to research perks for my defenses. | Three paths of five tiers per defense, one pick per tier made in the RV Lab, applied to every building of that type at the right level; research costs Burgers (now Shakes); older villages are converted automatically (CHANGELOG 0.3.0). | `tests/abilities.test.js` |
| S2-02 | As a player, I want to choose when a wave starts. | Day/night runs on its own (about 8 minutes); Start Wave works at any time; at night enemies hit harder and pay more (restless nights). | `tests/dayNight.test.js`, `tests/restless.test.js` |
| S2-06 | As a player, I want a hero. | The Brisket King guards his altar, naps after raids, and uses Brisket Feast once per wave. | `tests/hero.test.js` |
| S2-07 | As a player, I want a booth that boosts defenses. | DJ Babyface fills a hype meter from kills; Drop the Beat speeds defenses in range for a few seconds. | `tests/dj.test.js` |
| S2-08 | As a player, I want economy perks. | Mines, Storage, Houses and DJ Babyface have 3 paths x 5 tiers in the RV Lab. | `tests/economyPerks.test.js` |
| S2-09 | As a phone player, I want to play by touch. | Drag to pan, pinch to zoom, tap to place; a prompt asks to turn the phone sideways. | `tests/hudLayout.test.js`, `tests/renderScale.test.js` |
| S2-11 | As a player, I want late waves smooth. | A wave never sends more than 400 enemies; past that each enemy is tougher; the worst frame at wave 128 stays under 30 ms (CHANGELOG 0.4.0). | `tests/crowdCap.test.js`, `tests/pathfindingPerf.test.js`, `tests/highWaves.test.js` |
| S2-12 | As a player, I want waves rated and first-time tips. | 1 to 3 stars by how much survives; 3 stars pays +50%, 2 stars +20%; tips appear once with a "No more tips" option. | `tests/waveStars.test.js`, `tests/tips.test.js` |
| S3-01 | As a player, I want to cast spells. | The Fuel Station brews spells with Burgers; the hotbar casts them in a wave; spell slots follow its level. | `tests/spells.test.js`, `tests/hotbar.test.js` |
| S3-03 | As a player, I want the Spear Thrower. | A new defense with its own targeting and perks. | `tests/spearThrower.test.js` |
| S3-06 | As a player, I want fair numbers. | Every cost fits what storage can hold at the hall where it opens (README "Every cost fits in storage"). | `tests/costs.test.js` |
| S3-08 | As a player, I want accounts to be safe. | Multiple users and villages stay separate; sync failures do not lose data. | `tests/syncSafety.test.js`, `tests/edgeCases.test.js` |
| S4-01 | As a player, I want a freezing defense. | The KSI Tower slows and freezes enemies in range. | `tests/v06.test.js` |
| S4-02 | As a player, I want five new enemies. | John Pork, La Vaca Saturno, Rahhh Skeleton, Brr Brr Patapim, Big Yahu appear from their set waves. | `tests/v06.test.js`, `tests/v063.test.js` |
| S4-05 | As a player, I want to see what changed. | What's New opens on the title screen when the version changes; the version shows in the corner. | `tests/v07.test.js` (format, versions, entries) |
| S5-01 | As a player, I want to see other villages. | Find Players by name, league and hall; player cards show league, rank and villages; a visit is read-only with pan, zoom and perks; "Let others view my villages" setting. | `tests/session.test.js`, `tests/paging.test.js` |
| S5-03 | As a player, I want themed waves. | Waves rotate through themes (for example a Dash Gang or Goo Parade); every 10th wave is a Boss Wave. | `tests/waves.test.js` |
| S6-01 | As a player, I want a second hero. | The Hatsune Queen: crossbow hits ground and air; Encore Cloak once per wave; sleeps after raids. | `tests/queen.test.js` |
| S6-02 | As a player, I want to merge two max-level defenses. | Two Level 10 copies merge for gold plus Shakes; the merged one counts as 2; about 2x stats plus an ability; a Mastery path of tiers is researched in the RV Lab. | `tests/merge.test.js` |
| S6-05 | As a player, I want faster waves. | 1x, 2x, 4x toggle; the game runs normal-size steps several times per frame. | `tests/fastForward.test.js` |
| S6-06 | As a player, I want each village ranked. | One leaderboard row per village, ranked by best wave then time reached; only server-verified numbers. | `tests/leagues.test.js`, `tests/session.test.js` |
| S6-08 | As a player, I want online parts to fail gracefully. | Spam guards limit rapid server calls; lists are paged; a crash shows a window instead of freezing; server errors are readable. | `tests/spamGuard.test.js`, `tests/gracefulFail.test.js`, `tests/paging.test.js` |
| S7-01 | As a player, I want attacks from many sides. | The 52 x 52 map has playable grass tiles and up to 7 entrances; older saves are moved onto the new grid. | `tests/spawnAndDepth.test.js`, `tests/spawnSpread.test.js`, `tests/accountsAndSaves.test.js` |
| S7-02 | As a player, I want fair difficulty at any hall. | The wave number, not the Village Hall, picks the base wave; each enemy joins at its set wave. | `tests/waves.test.js`, `tests/babycar.test.js` |
| S7-03 | As a player, I want more top-end progression. | Village Halls 16 to 20 each fit the gold the hall before can hold; walls have 10 levels, unlocked every 2 halls; a full Village Hall 20 village fits the map. | `tests/townHalls.test.js`, `tests/wallUpgrade.test.js` |
| S7-05 | As a player, I want a third hero. | The Locklair Mage: staff zap, Sanctuary Aura heal, Arcane Aegis once per wave; stays as a statue when knocked out. | `tests/mage.test.js` |
| S7-07 | As a player, I want a crisp picture. | The canvas renders at the screen's real resolution; map detail pieces load when zoomed in. | `tests/renderScale.test.js`, `tests/quality.test.js` |
| S8-01 | As a player, I want many-sided waves to start in turn. | A wave opens one or two entrances and another every 8 seconds, with a warning for each new side. | `tests/spawnSpread.test.js`, `tests/waveMarkers.test.js` |
| S8-02 | As a player, I want waves to end and sound to work at 4x. | A Frequency Jam disarms only bombers; at most 18 sound effects play at once. | `tests/frequencyJam.test.js`, `tests/audioCrowd.test.js` |
| S8-03 | As a player, I want a storage that grows with my hall. | The Storage has 20 levels; older saves convert (save version 9) and hold at least as much. | `tests/storageLevels.test.js` |
| S8-05 | As a player, I want a currency I produce and store. | Shake Collectors fill and are collected; Shake Storages hold them; the cap is the hall plus Storages; older villages keep every Shake. | `tests/shakes.test.js`, `tests/burgerText.test.js` |

## Final sprint: shipped (v0.15.0 to v0.15.3)

| Card | Story | Acceptance criteria | Checked by |
| --- | --- | --- | --- |
| F-01 | As a player, I want to see what an upgrade gives before I pay. | The Upgrade button opens "Upgrade to level N?" with the next picture, stat bars, facts and a price; a missing requirement shows a red note and a grey price; confirming a stale window is refused. | `tests/update51.test.js`, `tests/townHalls.test.js` |
| F-02 | As a player, I want a merge preview and achievements per village. | The merge window opens even without a partner and says what is missing; each village earns and claims its own achievements, shown in the Profile and on player cards. | `tests/merge.test.js`, `tests/session.test.js`, `tests/achievements.test.js` |
| F-03 | As a player, I want to draw walls and collect everything with one tap. | Dragging with walls picked draws a connected line or corner; one tap on a ready mine collects from every mine up to the room left; Collect All in Info. | `tests/update51.test.js`, `tests/shakes.test.js` |
| F-04 | As a player, I want deeper research and visit detail. | Mastery has 5 tiers paid in Shakes and Bitcoin; Shake buildings have perk trees; visited villages show range circles and Mastery. | `tests/merge.test.js`, `tests/abilities.test.js` |
| F-05 | As a player, I want clear prices. | Every player-facing "gold" reads Bitcoin; costs show currency icons, red when short; saves and database unchanged. | `tests/burgerText.test.js` (text scan), `tests/update51.test.js` |
| F-06 | As a player, I want heroes to rest consistently and Shakes earned faster. | Hero naps run on the real clock at 2x and 4x; a wave pays 22 Shakes per wave number; Shake Collectors make 3 times as much. | `tests/raidRecovery.test.js`, `tests/shakes.test.js` |
| F-07 | As a phone player, I want the screen to fit. | Window, orientation and fullscreen changes refit the canvas; visits play the village's ambience; the leaderboard shows real Village Hall levels (database update). | `tests/renderScale.test.js` |
| F-08 | As a player, I want a startup jingle that never hangs the start. | The jingle plays as the page loads when sound is allowed; otherwise the loading bar reads "Tap to start" and the tap plays it, then the connecting screen runs while it plays and the menu opens after it. | `tests/startupJingle.test.js` |
| F-09 | As a new player, I want a Fuel Station guide. | From Village Hall 2 the guide walks build, open, brew the free Karuba Coffee, cast it in a wave; Skip ends it; a village saved mid-guide carries on at the same step. | `tests/spells.test.js` |

## Final sprint: planned (v0.15.4), requested by Brady Messick after the freeze

Source: `docs/phase3/team/brady-final-sprint-requests.md`. Not yet built; acceptance criteria are copied from that file.

### FS-01 Animated dots on the connecting screen (P1)

**As a player, I want the "Connecting..." message to animate its dots, so that I can tell the game is still working while it waits.**

- After the start button is pressed, the waiting message animates its dots `.` to `..` to `...` and back to `.`, about every 0.4 seconds, until the screen changes.
- **Every** waiting message on that screen animates the same way (Connecting, Signing in and any other message that ends in an ellipsis), not only "Connecting".
- The text width does not jump while the dots change: the pill and the word stay fixed and only the dots change.
- The timer stops when the message or the scene goes away; nothing keeps running after the scene changes.
- Shipped as 0.15.4 with the What's New entry (Changes), CHANGELOG, version bump and tests.

### FS-02 Edit Mode controls in one straight line (P1)

**As a player, I want the Edit Mode controls in one tidy row above the building bar, so that I can reach every control without hunting for it.**

- One row just above the building bar; every control has the same modest height (about 40 px, smaller than today's 46 to 52 px) and the same vertical center.
- Shift becomes a compact "Shift" group of four small arrow buttons side by side, each still pointing along its diagonal grid direction.
- Left to right: the Shift group, Select Row, the placement buttons for a carried building (centered, only while carrying), then Remove All, Cancel and Save on the right.
- The hint text moves to a slim line above the row.
- Each control keeps its behavior, visibility rules (Shift only while something is placed, Select Row only while walls are placed) and colors; only layout and size change. Hidden controls leave no gaps and do not block clicks.
- Checked at desktop and phone width (touch mode), with the guide bubble and the ability bar, and nothing overlaps the Edit button at (1062, 650).

### FS-03 Hero altars too big and off-center in the upgrade confirmation (P1, Bug Fix)

**As a player, I want each hero altar centered on the grass tile at a sensible size in the upgrade window, so that the preview matches how it looks in my village.**

- The altars of all three heroes (Brisket King, Hatsune Queen, Locklair Mage) stand centered on the tile's top face, at a size in proportion to the tile, the way they stand on their tiles in the village, for every altar level picture (they change every 4 levels).
- Other buildings do not change unless they share the same bug; every building type at its first and last picture, plus merged ones, is checked and any others that were off are listed.
- Verified with screenshots of the window for each hero at several levels, on desktop and phone sizes.
- Shipped in 0.15.4 under Bug Fixes in What's New, with CHANGELOG, version bump and tests.
