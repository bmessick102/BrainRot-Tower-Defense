# Testing summary (v0.15.10)

Written by the testing workstream of Phase 3 on November 28, 2026, for the final report and the deck. Version tested: **v0.15.4, commit `78ad862`** (the build that was live at the time on https://bmessick102.github.io/BrainRot-Tower-Defense/), then **v0.15.5** (commit `bfc8967`), the final bug-fix release made from these results (agent 7, November 28; section 4b), **v0.15.6** (commit `1eb06be`), a balance patch (Shake Collectors and Shake Storages give 30% more), **v0.15.7** (commit `67af258`: full-storage feedback when collecting, no doubled owner name when visiting) and **v0.15.8** (commit `8aab9bb`: enemy abilities in How to Play, a new startup jingle, a new Encore Cloak sound, the first village's suggested name never cuts a word), **v0.15.9** (commit `9185c48`: Brady's new ability icons) and **v0.15.10** (commit `4cd6196`: the Arcane Aegis ready icon over the Locklair Mage), the final version.

Everything marked **agent-run** was run by an automated AI agent (Claude) in a development browser or at the command line. None of it was run by Nathan DiCarlo or another team member. The team's manual checklist ([MANUAL_TEST_CHECKLIST.md](MANUAL_TEST_CHECKLIST.md)) is written but **to be run by the team**: it has no results yet and none are claimed here.

## 1. What was tested and how

| Layer | How | Who | Status |
| --- | --- | --- | --- |
| Automated unit and integration tests (`npm test`, Vitest) | 86 test files in `tests/`, run on every change | Developers and the AI assistant, rerun by the testing workstream | Run: all pass |
| Production build (`npm run build`) | Vite build | Agent-run | Succeeds |
| Browser walkthroughs of the major workflows | Headless Chrome driven over the DevTools protocol against the local development server and the browser-only test backend (accounts kept in the browser) | **Agent-run** | Run (section 4) |
| Edge cases and invalid input | Same browser setup, plus direct edits of the browser's stored data | **Agent-run** | Run (section 4) |
| Manual test checklist on the live site with the real account Kebahon and a real phone | Printable sheet, 130 numbered cases (a version check and 129 cases in groups A to O, v0.15.10) | **To be run by the team** (Nathan DiCarlo, Testing) | Not run yet |

## 2. Automated tests: real results

Command: `npm test`. Result on v0.15.10, **agent-run** on November 28, 2026, and again (`npx vitest run`, about 36 s) on November 29 for the final report and deck: **89 files, 948 tests, 948 passed, 0 failed** (v0.15.10 added no test: its icon is Phaser drawing, like the King's and Queen's, and its rule is `checkAegis`, already tested). v0.15.9 added one test to `enemyAbilities` (every icon is in the manifest). On v0.15.8: 89 files, 947 tests, all passed, about 34 s (v0.15.8 added 4 tests to `villageName`, the new `enemyAbilities` (3) and `queenEncoreSound` (4) files; one earlier full run while the machine was heavily loaded (a production build took 1 m 34 s instead of about 15 s) failed 6 timing- and load-sensitive tests (`highWaves`, `pathfindingPerf`, `syncSafety` and three others); they passed on their own and in the full rerun once the load was gone, with no code change; v0.15.7 had 87 files and 936 tests, v0.15.5 and v0.15.6 86 and 930). `npm run build` on v0.15.8: 216 modules. `npm run build` succeeded (215 modules transformed, built in about 10 to 17 s). On v0.15.4 (`78ad862`) the same day: 85 files, 916 tests, all passed; build 214 modules. The build prints one warning that the font path `assets/fonts/LilitaOne-Regular.ttf` "didn't resolve at build time" and is left to resolve at run time; the font loaded correctly in every browser run below.

Tests by area (grouping by file name; counts are the tests in those files):

| Area | Files | Tests |
| --- | --- | --- |
| Waves, enemies, combat, pathfinding, day and night, wave speed, special enemies and their How to Play abilities | 28 | 237 |
| Heroes, abilities, spells, Fuel Station, RV Lab, Shakes | 10 | 190 |
| Buildings, economy, grid, walls, Village Halls, layout and the edit hotbar | 18 | 161 |
| Accounts, saves, sync, one device per account, unreadable saves, spam guard, graceful failure, paging, edge cases | 12 | 148 |
| Startup jingle, audio and hero sounds, graphics quality, waiting dots, village names, tutorial, tips, achievements, leagues, patch notes and release checks | 20 | 137 |
| Merging and Mastery | 1 | 75 |
| **Total** | **89** | **948** |

The 14 tests added in v0.15.5: 9 in `accountsAndSaves` (each of the seven corrupt save forms is refused and kept; a readable save is not flagged; the Supabase calls for new and deleted villages, mocked), 1 in `session` (a stale device can't make or delete a village), and 4 in the new `waitingDots`.

Examples of what the automated tests cover: the save format and its old-version migrations (`save`, `saveTypes`), the sign-up rules and the one-device rule (`session`: takeover, a refused save, a reload takes the account back, tabs share a device, a server without the migration), the Supabase calls with a mocked server (`accountsAndSaves`), failed and offline requests (`gracefulFail`, `syncSafety`), the spam guard (`spamGuard`), the What's New format (`v07`), and the startup flow (`startupJingle`). The v0.15.4 one-device SQL was also run (agent-run) in an in-memory Postgres (PGlite) on top of `schema.sql`, as recorded in the changelog.

### A flaky test, found and fixed in this phase

Workstream 4 saw `tests/session.test.js` fail once in three runs on a busy machine (reruns passed). Cause (agent-run analysis): the tests in that file sign up and log in through the browser-only backend, which waits about 120 ms per call, so single tests take 1 to 2 s on an idle machine (the slowest, "a change that never reached the server is recovered...", about 2.2 s); under load the default 5 s Vitest limit can be exceeded. It was a test-timing problem, not a code bug. Fix: `vi.setConfig({ testTimeout: 30000 })` at the top of `tests/session.test.js` (test-only change; no game change, so no version bump). After the fix the file passed in four parallel runs (24 of 24 each) and in the full suite. The failing run's exact message was not captured, so the cause is the best explanation found, not a reproduction.

## 3. How testing was used through the project

- **Growth of the automated suite.** The first commit (MVP, November 12, 2026) had **275 tests in 33 files** (count reported by the coordinator from that commit). At the Phase 3 freeze (v0.15.3, `692547e`) the suite was **85 files and 910 tests** (recorded in `FINAL_SPRINT.md`, agent-run on November 27). With v0.15.4 it was **85 files and 916 tests**, with v0.15.5 and v0.15.6 **86 files and 930 tests**, with v0.15.7 **87 files and 936 tests**, with v0.15.8 **89 files and 947 tests**, and with v0.15.9 it is **89 files and 948 tests**: a growth of 673 tests and 56 files since the MVP. The repository has 71 commits between November 12 and November 28 (54 of them releases, up to v0.15.10).
- **Tests with every release.** `CLAUDE.md` makes `npm test` the check for every release, and `tests/v07.test.js` checks the What's New window's format, sections, versions and tab names so a release cannot ship with a broken patch-notes entry.
- **Edge cases as a release theme.** The changelog records dedicated hardening and edge-case testing (version 0.5.0-0.5.1, "multiple users and villages hardened; edge-case testing"), and the online safety work (0.8.3-0.8.4: spam guards, paging, crash window, friendly server errors) has its own tests.
- **Bugs fixed by finding them in play.** The team's feedback lists (`docs/phase3/feature-lists/`) show bug reports from play-testing turned into fixes release after release; the Kanban board lists them as Fix cards (S2-11, S6-10, S8-02, F-07).

## 4. Agent-run browser walkthroughs: real results

Setup (agent-run, November 28, 2026): the development server on its own port, headless Chrome with sound muted, the browser-only test backend (accounts kept in the browser, **no connection to the live Supabase project**; the live database was never written to), screenshots read back and checked. A Village Hall 20 test village with about 50 buildings was built through the game's own actions for the heavier checks. All steps were run on v0.15.4.

| Workflow | Result | What was seen |
| --- | --- | --- |
| Title screen and startup | Pass | Fresh profile shows "Click to start" (sound blocked) and one click reaches the menu; with a saved login it reaches the title menu; reloads (three in a row, 9 to 15 s each in headless software rendering) always reached it; Music 0 starts without a hang |
| Sign up and log in (test backend) | Pass | Valid sign-up reaches the title; wrong password, duplicate username (any capitals), duplicate email and the "too many tries, wait 4 s" guard all show clear messages |
| Invalid sign-up input | Pass | Empty, 2-character, space, 17-character, emoji and HTML names refused with the username rule; bad email, short password, password without a letter or number, mismatched confirm all refused; typing is cut at 16 (name) and 72 (password) characters by the field |
| First village and names | Pass | "Your First Village" window; a 45-character name with markup, an accent and an emoji was cut to 20 characters and shown as plain text |
| Village, tutorial, upgrade window | Pass | Ruined hall, Rebuild opens the upgrade window with the next-level picture and unlocked buildings; six fast clicks charged 100 Bitcoin once (hall level 1, gold 250 to 150) |
| Shop and building limits | Pass | Shop tabs and cards show prices, "Built x/y", "Limit reached" and the required Village Hall; placing past the limit, on an occupied tile or off the map is refused with no cost |
| Upgrading (real clicks) | Pass | Cannon upgraded through the window; Upgrade button dark with the amount when short (v0.15.4) |
| Edit Mode (v0.15.4 row) | Pass | One row above the building bar, hint above, Edit toggles on and off (screenshot checked) |
| Info panel (v0.15.4) | Pass | Picture on the grass tile, stat bars, Collect all in Info collected from every stocked mine |
| Waves | Pass | Countdown, Cancel, Start Now, 1x to 2x to 4x to 1x speed buttons (saved in settings), a wave and a new-enemy wave beaten at 4x with no script errors; Defeat screen and Retry (village restored to Village Hall 20, 50 buildings) |
| Heroes | Partial | The Brisket King altar's Hero tab opens with level and status; hero ability use in a wave was not exercised by a walkthrough |
| Fuel Station and spells | Pass | Brew window opened, Karuba Coffee brewed (40 Shakes) |
| RV Lab | Pass | Perk window, confirm dialog, research recorded (`cannon` path A); Esc closes only the top window |
| Merging | Pass | Merge window shows Mega Cannon with stats and a red note when Bitcoin is short; the merge itself ran through the game's action: one merged Mega Cannon, cost charged |
| Collect | Pass | Collect all from four mines (gold 100 to 655) |
| Saving and reloading | Pass | Changes persist across page reloads; with the browser closed, saves were kept once the page had been idle a few seconds (headless Chrome loses the last seconds of browser storage if killed at once, a test-harness effect, not a game bug) |
| What's New, How to Play, Settings | Pass | v0.15 tab first with all tabs; six How to Play tabs; Settings: Low graphics and both volume sliders saved to settings and kept after reload; Credits tab shows Robert's new credit |
| One device at a time (test backend, v0.15.4) | Pass | After another device took the account, the old tab showed "Your village was opened on another device" in the game's style within about 9 s, a stale save did not change the stored village, Reload took the account back |
| Phone width, 844x390 landscape and 390x844 portrait, touch | Pass | Landscape: HUD and quick bar fit, no overlap; portrait: "Turn your phone" window in the game's style; rotating back shows the game paused (Pause window) |
| Window resize | Pass | 1920x1080, 1280x720, 800x600, 320x480: canvas scales, no scrollbars |
| Corrupt and old saves | Mixed (fixed in v0.15.5, section 4b) | On v0.15.4: unreadable saves opened a fresh village without a message (FS-23); a save labelled version 3 (with a version 9 body) opened normally; real old-format saves are covered by the migration tests in `save` |
| Failed or offline sign-in | Partial | With the live sign-in service blocked, the login screen showed "Couldn't load the I'm human check" or "Tick the I'm human box first"; Retry and Play Offline did not appear because the human check blocks any attempt first. The offline path itself is covered by automated tests only |
| Two real browser profiles on one account | Not run | The test backend keeps its data inside one browser, so two profiles cannot share an account; the rule was checked by changing the account's active device inside one profile |
| Screenshots | | Saved in the agent's working folder (not part of the repository) |

## 4b. v0.15.5 checks (agent-run by agent 7, November 28, 2026)

Same setup as section 4 (own development server, headless Chrome with sound muted, the browser-only test backend, a fresh test account with a Village Hall 20 test village built through the game's actions). Screenshots were read back and checked; they are in the agent's working folder, not in the repository.

| Check | Result | What was seen |
| --- | --- | --- |
| FS-23: each corrupt save form (garbage text, `{}`, only `version: 9`, `buildings: null`, gold as text, gold -5000, version 99), written into the stored village while the game was closed | Pass | Title caption "save can't be read · kept safe"; Start Game opens "Village Can't Be Opened" in the game's window style (version 99: "saved by a newer version ... Reload to update the game"); closing it leaves the stored village byte-for-byte unchanged, for all seven forms |
| FS-23: Start Fresh | Pass | Asks "Start Over?" (Cancel changes nothing); Start Over opens a fresh village, the next save replaces the stored one, and the unreadable save (version 99) is kept on the device (`ibtd.unreadable.<village>`) |
| FS-28: a stale device makes or deletes a village (test backend; another device set as the account's) | Pass | New Village and Delete are refused: the "Your village was opened on another device" notice appears, the village list is unchanged |
| FS-28: the SQL (PGlite, in-memory Postgres) | Pass | On top of `schema.sql`, of the v0.15.3 schema plus both one-device migrations, and of the v0.15.3 schema with only the new migration: inserts and deletes from a stale device or with no device id are refused, the account's device works, another player's `delete_base` deletes nothing, the SQL editor is never refused; with only the v0.15.4 migration, a v0.15.5 game's new village keeps its device id until its first save clears it and deletes fall back to the plain delete; `schema.sql` and the new migration each ran twice without error. Not run against the live database |
| FS-24: waiting dots | Pass | Dots step (. .. ...) with the word in place on "Connecting…", "Creating…", "Working…", "Opening…", "Loading village…" (two screenshots each with different dots) and "Saving…" |
| FS-25: buy buttons when short | Pass | Quick bar and Info panel Upgrade light grey (`#9a958c`, the upgrade window's) with the red amount readable thanks to its black outline, green when affordable; hover still lightens it; pressing it still opens the upgrade window; desktop and 844 x 390 touch |
| FS-26: "Save and Quit" | Pass | The label fits the 290 px button at 24 px on desktop and phone width; Game Over keeps "Quit to Title" (it does not save) |
| Credits | Pass | Brady on three lines (Creator: concept and design / Front-end and back-end design / Building and enemy ideas), Robert, Cole, Nathan "Testing and business analysis (Jira)"; nothing overlaps, no shrinking needed |
| FS-01, FS-03, FS-16 (cards left in Testing) | Pass | Connecting dots step on a page load; the three hero altars centered on the tile at several levels (King 1, 12, 19; Queen 8, 19; Mage 4, 19); the RV Lab "locked to Path A" note sits inside its card, clear of Reset path |
| Short pass: startup, village, Info panel, Edit Mode, upgrade, wave, What's New, Credits | Pass | Edit Mode row as in v0.15.4; a wave started and was beaten (waves cleared 0 to 1) with no script errors; What's New v0.15 tab paged through (11 pages), no text outside the window, the new entries fit their rows |

## 4c. v0.15.6 check (agent-run by agent 7, November 28, 2026)

| Check | Result | What was seen |
| --- | --- | --- |
| Shake Collector Info and Stats (Level 1) | Pass | "Stock now 0 / 160 · 4.7 Shakes a minute"; bars "Production: 4.7 / min" and "Stock capacity: 160"; nothing outside the panel |
| Shake Storage Info and Stats (Levels 1 and 16) | Pass | "Holds 1,050 Shakes of your cap" (Level 1, cap 3,050 with the Hall 20's 2,000) and 16,250 at Level 16 (cap 18,250) |
| Upgrade previews (Collector 9 to 10, Storage 15 to 16) | Pass | Collector "Stock capacity: 1,220 +240", 39.8 Shakes a minute at Level 10; Storage "Shake capacity: 14,950 +1,300"; the bars and text fit the window |

## 4d. v0.15.7 checks (agent-run by agent 7, November 28, 2026)

| Check | Result | What was seen |
| --- | --- | --- |
| A ready Bitcoin Mine tapped with Bitcoin storage full | Pass | "Bitcoin storage full!" in red over the mine, the invalid sound then the select sound, nothing collected (stock 120 stayed 120), the quick bar opened as before |
| A ready Shake Collector tapped with Shakes at the cap | Pass | "Shake storage full!" over it, the invalid sound, nothing collected, the quick bar opened |
| Collect All while full, then with room | Pass | Greyed with "Bitcoin storage full" / "Shake storage full" under it and 0; a tap plays the invalid sound and collects nothing; after spending 30 it turned green at once (live) and offered the room |
| Visiting villages named "tester7's Village", "TESTER7’S Long Hall", "A Very Long Name Here", "tester7s Farm" (owner tester7) | Pass | Titles "tester7's Village", "TESTER7’S Long Hall" (no doubled owner), "tester7's A Very Long Name Here", "tester7's tester7s Farm"; all at full size inside the 560 px limit, nothing cut |
| What's New | Pass | 12 pages, no text outside the window; the two v0.15.7 entries fit their rows |

## 4e. v0.15.8 check (agent-run by agent 7, November 28, 2026)

| Check | Result | What was seen |
| --- | --- | --- |
| Startup jingle (FS-34), page load with sound allowed, events logged | Pass | The new jingle (3.99 s) played from 0.46 s to 4.67 s after the page started and ended at its end; the login and title screens followed it (title at about 10 s in headless software rendering); nothing cut it off |
| Encore Cloak sound (FS-33), logged (the browser was muted) | Pass | Encore played `sfx_queen_encore` at the effects volume (0.70); a second Encore 0.12 s later added nothing (one at a time); selecting the Queen's altar and the King's played `sfx_altar_select` as before |
| Enemy abilities in How to Play (FS-35), all 16 special enemies plus two plain ones, desktop; four on 844 x 390 touch | Pass | Each special page shows the "Special ability" tag, the enemy's picture in the gold icon box (no `ui_enemy_ability_*` icons exist yet) and "Name: text" in one line (shrunk to at least 0.88); no text outside the content box; tags, defenses row and stats unchanged; plain troops show no row; the Cannon's merge row is unchanged |
| What's New (v0.15.8) | Pass | 13 pages, no text outside the window; the five v0.15.8 entries fit their rows |
| "Your First Village" prefill for new accounts (fresh browser profile, test backend) | Pass | BrainrotBoss (12 letters): "Home Village" (was "BrainrotBoss's Villa"); ABCDEFGHIJK (11): "Home Village"; ABCDEFGHIJ (10, exactly 20 characters): "ABCDEFGHIJ's Village"; Kim7: "Kim7's Village" |

## 4f. v0.15.9 check (agent-run by agent 7, November 28, 2026)

| Check | Result | What was seen |
| --- | --- | --- |
| The 16 enemy ability icons in How to Play | Pass | All 16 load at startup (texture present) and show in the gold box on each special enemy's page instead of the enemy's picture; no text outside the content box |
| The ability hotbar in a wave with the King, the Queen, the Mage and DJ Babyface | Pass | Four slots with the new Feast, Encore, Aegis and beat art, all ready; after using all four, each slot greyed with its meter empty |
| Ready icons over the heroes and the DJ booth | Pass | The new Feast icon bobs over the Brisket King, the Encore icon over the Hatsune Queen, the beat icon over DJ Babyface (the Locklair Mage has no floating icon, as before) |

## 4g. v0.15.10 check (agent-run by agent 7, November 28, 2026)

| Check | Result | What was seen |
| --- | --- | --- |
| Arcane Aegis ready icon over the Locklair Mage | Pass | Hidden before the wave; in the wave it bobs over his statue (32 px wide, its bottom 17-20 px above his health bar), beside DJ Babyface's beat icon with no overlap; hidden while Aegis lasted, after it was used, and while he slept |

## 5. Bugs found and fixed

| Where | Bug | Fix |
| --- | --- | --- |
| This phase (testing workstream) | `tests/session.test.js` timed out now and then under load (test problem) | `testTimeout` raised to 30 s in that file |
| This phase (testing workstream, then agent 7) | FS-23: an unreadable village save opened a fresh village with no message, and the next save replaced it | Fixed in **v0.15.5**: the save is never replaced on its own, a window explains it, Start Fresh asks twice and keeps the old save on the device |
| This phase (seen with FS-30) | FS-32: a long username's first village was offered a cut-off name ("BrainrotBoss's Villa") | Fixed in **v0.15.8** (`defaultVillageName`: "Home Village" when "<name>'s Village" won't fit) |
| This phase (deck workstream, fixed by agent 7) | FS-30: visiting a village whose name already starts with its owner's name showed the owner twice ("BrainrotBoss's BrainrotBoss's Villa") | Fixed in **v0.15.7** (`ownedVillageName`) |
| This phase (agent 7) | FS-28: a device the account moved away from could still make or delete a village | Fixed in **v0.15.5** with `migration-2026-11-29-single-session-villages.sql` (Brady runs it after deploying) |
| v0.15.4 (from Brady's reports, FS-01 to FS-21) | FS-03 hero altars too big and off-center in the upgrade window; FS-16 RV Lab locked-path note ran over the perk card border and the Reset path button | Fixed in v0.15.4 (agent-run checks of every building type and every RV Lab perk) |
| v0.15.4 (Brady's requests) | FS-01 animated connecting dots, FS-02 Edit Mode controls in one row, FS-17 Info panel in the upgrade window's look, FS-18 one device per account, FS-19 and FS-20 notices and the "turn your phone" screen in the game's style, FS-21 buy buttons green only when affordable, FS-07 Robert's credit | Shipped in v0.15.4 and checked again here (sections 2 and 4) |

## 6. Known issues and limitations

Not fixed, listed honestly:

1. **Fixed in v0.15.5 (was: unreadable village saves started a fresh village without a message).** When the stored save of a village was garbage text, `{}`, missing its buildings, or from a future version (99), v0.15.4 opened a new ruined village (250 Bitcoin) and the next save would replace the old data. Since v0.15.5 it is kept and explained (section 4b). Remaining limit: the Start Fresh backup stays on that one device only.
2. **The one-device rule is checked only against the test backend and PGlite.** The live migrations (`migration-2026-11-28-single-session.sql`, and for v0.15.5 `migration-2026-11-29-single-session-villages.sql`, which also stops a stale device making or deleting a village) are Brady's to run; the live behavior is unverified (checklist group M). After the new migration, a v0.15.4 game still open somewhere can't make or delete a village until it reloads.
3. **No live Supabase run, no live Kebahon run, no real phone** by any agent: the demo path (FS-05), startup on the live site (FS-06), a village visit, achievements saving online, leaderboard Village Hall levels above 15 (FS-04) and the real-phone checks are in the manual checklist for the team.
4. **Failed and offline sign-in was only partly checked in a browser** (section 4).
5. **Hero abilities in a wave, boss wave and the long-wave performance checks were not walked through.** The wave 10 and wave 20 runs both opened with a new-enemy theme (John Pork, Skibidi Toilet), which takes the place of the Boss Wave on those numbers, so a plain Boss Wave was not seen; wave 20 at Village Hall 20 with level 1 defenses ended in Defeat, which exercised the Retry path.
6. **Credits tab:** fixed in v0.15.5 (Brady as creator, Nathan "Testing and business analysis (Jira)", Brady's decision).
7. **Village names are cut at 20 characters by code unit.** By reading the code (`slice` on a string), a name that ends in the middle of an emoji could leave half of it. Not reproduced.
8. **The build warns about the Lilita One font path** (resolved at run time; fine in tests).
9. **`npm audit` reports 1 high-severity advisory in `sharp`,** a development-only image tool used by the art scripts, not shipped to players. The fix is a breaking major upgrade, so it was left as it is (note from workstream 4).
10. **Inherited and design limits** (from `FINAL_SPRINT.md` and the Kanban backlog): "Slingers can stall a wave" (mitigated by the 90 s enrage), balance of newer systems and walls is first guesses, older game versions cannot read the version 9 save format, one TODO(design) in `src/logic/enemies.js`.

## 7. What is left for the team

The whole of [MANUAL_TEST_CHECKLIST.md](MANUAL_TEST_CHECKLIST.md), run by Nathan and the team: the live Kebahon demo path, startup and refresh, a village visit, two real devices for the one-device rule after the migration is run, achievements saving online, leaderboard Village Hall levels above 15, a real phone in portrait and landscape, the v0.15.4 visual changes, and the v0.15.5 cases (A5b waiting dots, D6 light grey buttons, I2 Save and Quit, I5 credits, M8 to M10 stale-device villages after the new migration, O8 and O9 an unreadable save on a spare test account), the v0.15.7 cases (D11 to D13 collecting into a full storage, L5b visited village names) and the v0.15.8 cases (B8b the first village's suggested name, A7 the new jingle, G7 the Encore Cloak sound, I4b enemy abilities in How to Play), the v0.15.9 case (G8 the new ability icons) and the v0.15.10 case (G9 the Aegis ready icon over the Mage). Results are to be filled in on the sheet and the totals added here.
