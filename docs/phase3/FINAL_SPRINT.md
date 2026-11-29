# Final sprint plan: November 25 to December 10, 2026

> **Reconstructed from the repository.** The team planned in Jira (Nathan DiCarlo); that board is not available, so this plan is written from git history, CHANGELOG.md, README.md and the code at the freeze (v0.15.3, commit `692547e`, November 27, 2026, 19:20). Everything marked "agent-run" was run by an automated agent, not by Nathan.

Related: [KANBAN.md](KANBAN.md) | [SPRINTS.md](SPRINTS.md) | [USER_STORIES.md](USER_STORIES.md) | [MVP_BASELINE.md](MVP_BASELINE.md)

## Sprint goal

Hand in a stable, demonstrable project: the live game works end to end for the demo account (Kebahon), the three requests Brady added after the freeze are done as v0.15.4, the tests and manual checklist are run, the repository is clean and runnable from the README, and the report, deck, trailer and ZIP are finished by **December 10, 2026**. **No new features** beyond Brady's three requests.

## Where the project stands

- v0.15.0 to v0.15.3 shipped on November 27 (four releases in 41 minutes, 18:39 to 19:20). Live site: https://bmessick102.github.io/BrainRot-Tower-Defense/.
- `npm test` at the freeze: **85 files, 910 tests, all passing** (agent-run, 2026-11-27). The first commit had 33 files and 275 tests.
- After the freeze, Brady's requests and the fixes from Phase 3 testing shipped as v0.15.4 to v0.15.10 (November 28; v0.15.10 is commit `4cd6196`). At v0.15.10, `npx vitest run`: **89 files, 948 tests, all passing** (agent-run, 2026-11-29). The repository has 71 commits, 54 of them releases.
- Working tree at the start of this plan: only `docs/phase3/` is untracked.

## Prioritized work for agent 2 (app development)

Every player-visible change follows CLAUDE.md: a new patch version (0.15.4 and up; never edit the live 0.15.0-0.15.3 notes), `src/patchNotes.js`, `CHANGELOG.md`, `package.json` and `package-lock.json`, and the tests. Fix only what is listed; no extras.

### P1: must be done

| Id | Work | Why it matters / evidence | Acceptance |
| --- | --- | --- | --- |
| FS-01 | **Animated dots on the connecting screen** (Brady request, v0.15.4, Changes) | The waiting message in `src/scenes/AuthScene.js` `pill(...)` is a static ellipsis. | Dots cycle `.` `..` `...` about every 0.4 s until the screen changes; every waiting message ending in an ellipsis animates (Connecting, Signing in, others); the pill and word do not change width; the timer stops when the message or the scene goes away and nothing keeps running. **Done in v0.15.4** (`AuthScene.animateDots`; agent-run headless checks: dots step, word stays put, timer gone after the scene). |
| FS-02 | **Edit Mode controls in one straight line** (Brady request, v0.15.4, Changes) | Today the controls sit at four heights in `src/scenes/UIScene.js`: Shift pad (`SHIFT_PAD`, y 474), Select Row (`ROW_BTN`, y 474), hint pill with Remove All / Cancel / Save (`HOTBAR.y - 32`), placement buttons (`HOTBAR.y - 90`). | One row just above the building bar, every control the same height (about 40 px) and vertical center; Shift is four small arrow buttons side by side (each arrow still along its diagonal); order: Shift, Select Row, placement buttons (centered, only while carrying), Remove All, Cancel, Save; hint on a slim line above; behavior, visibility rules and colors unchanged; hidden controls leave no gap and do not block clicks; checked on desktop and phone width with the guide bubble and ability bar; nothing overlaps the Edit button at (1062, 650). Full spec: `docs/phase3/team/brady-final-sprint-requests.md`. **Done in v0.15.4** (`UIScene.layoutEditRow`; agent-run headless checks on desktop and phone touch mode: one row at y 570, rises over the guide bubble, no overlaps, clear of the Edit button; Rotate never shows because walls are single tiles). |
| FS-03 | **Hero altars too big and off-center in the upgrade confirmation** (Brady request, v0.15.4, Bug Fixes) | `src/objects/PurchasePreview.js` places the picture by bottom-center (`setOrigin(0.5, 1)` at `tileY + 30`) scaled to a 260 x 186 box (`fitIcon`); the village uses per-picture foot anchors (`bld_mageAltar_lv1: { x: 0.713, y: 0.918 }`), `GROUND_SHARE` and `SPRITE_SCALE` in `src/objects/BuildingView.js`. The cause is to be confirmed before fixing. | Altars of the Brisket King, Hatsune Queen and Locklair Mage stand centered on the tile's top face at a size in proportion to the tile, for every altar picture (they change every 4 levels); other buildings unchanged unless they share the bug, with every building type checked at its first and last picture plus merged ones and any others that were off listed; screenshots of each hero at several levels on desktop and phone sizes. **Done in v0.15.4** (cause: the window stood every picture on its bottom edge and fitted it to a box, ignoring the altars' ground share; fixed with `showcaseFooting`; all 24 types checked, no others off). |
| FS-04 | **Confirm the database migrations for v0.15.0 are applied** | CHANGELOG 0.15.0: run `supabase/migration-2026-11-25-village-achievements.sql` before deploying (achievement earns use `onConflict: 'user_id,base_id,achievement'`, which needs its unique index), and the revised `migration-2026-11-23-village-halls-20.sql` for leaderboard Halls 16-20. The deployed code is already v0.15.3. **Brady confirmed on November 27, 2026 that he ran the village-achievements migration**; whether the revised Village Halls 16-20 migration is applied cannot be checked from the repository. | On the Kebahon account, earn and claim a village achievement and reload: it persists. Leaderboard shows real Village Hall levels above 15. If not applied, tell the creator to run the migrations (do not paste credentials anywhere). |
| FS-05 | **Demo path on the live site** | The route the live demo takes. | Title ("Tap to start") to connecting screen to sign-in as Kebahon, village load, build, the new Upgrade window, Start Wave, a hero, Merge window, save and reload, visit a village. Record anything that fails. Fix only real failures. |
| FS-16 | **RV Lab locked-path note overflows the perk card** (Brady request, v0.15.4, Bug Fixes) | Brady's screenshot: the note ran over the card's bottom border onto Reset path. | The note sits inside the card, centered, clear of the border and button; no other RV Lab overflow on desktop or phone. **Done in v0.15.4** (`AbilityWindow.drawDetails`; agent-run sweep of every node of all 21 trees in several states, desktop and touch: no text outside its card or window). |
| FS-17 | **Info panel matches the upgrade window** (Brady request, v0.15.4, Changes) | Spec section 5 of `team/brady-final-sprint-requests.md`. | All tabs and building types use PurchasePreview's picture tile, stat bars and fact rows; buttons, live updates, `placeInfoPanel` and touch sizes unchanged; no overflow. **Done in v0.15.4** (agent-run sweep of every building type and tab, desktop and phone: panel on screen, no text outside it or overlapping; live health bar checked in a wave). |
| FS-18 | **One device at a time per account** (Brady request, v0.15.4, New Features) | Spec section 6. | Newest login wins, enforced by the server; the old device is told and can't save; a reload takes it back; works as before until the migration runs. **Done in v0.15.4**; Brady runs `supabase/migration-2026-11-28-single-session.sql` after the push (agent-run: unit tests, the SQL in PGlite, the local backend in headless Chrome; not checked against the live Supabase project). |
| FS-19 | **"Opened on another device" message in the game's style** (Brady request, v0.15.4, Changes) | Spec section 7. | The notice uses the game's window, title font, buttons and colors. **Done in v0.15.4** (desktop and phone screenshots). |
| FS-20 | **"Turn your phone" screen in the game's style** (Brady request, v0.15.4, Changes) | Spec section 8. | Lilita One, game colors, window frame, button styling, animation kept; phone portrait sizes. **Done in v0.15.4** (checked at 320x568, 360x740, 390x844, 412x915). |
| FS-21 | **Buy buttons green only when affordable** (Brady request, v0.15.4, Changes) | Spec section 9. | Green only when every cost is covered; otherwise the dark button with the short amount red, updating live. **Done in v0.15.4** (info panel and quick bar Upgrade / Rebuild / Merge; RV Lab and Fuel Station buttons show short amounts red; shop cards already did). |
| FS-23 | **An unreadable village save opened a fresh village with no message** (found by the testing workstream, v0.15.5, Bug Fixes) | TEST_SUMMARY.md known issue 1: garbage text, `{}`, a future version, `buildings: null` opened a new village and the next save replaced the old data. | The save is never replaced on its own; the player is told in the game's window style and can Reload or Start Fresh (asked twice, the old save kept on the device). **Done in v0.15.5** (`Session.unreadableSave` / `startFresh` and a guard in `Session.setItem`, `TitleScene.showUnreadable`; agent-run: unit tests for each of the seven corrupt forms, each form checked in the browser). |
| FS-28 | **One device at a time also for making and deleting villages** (the FS-18 gap, v0.15.5, Bug Fixes) | After v0.15.4 a device the account had moved away from could still create or delete a village; only saves were refused. | The database refuses both from a stale device; the pushed game works as before until the new migration runs. **Done in v0.15.5** (`supabase/migration-2026-11-29-single-session-villages.sql`, also in `schema.sql`; Brady runs it after deploying; agent-run: unit tests, the SQL in PGlite on top of schema.sql and of the v0.15.3 schema, each run twice, and the browser-only backend in headless Chrome; not checked against the live database). |
| FS-24 | **Animated dots on every waiting message** (Brady request, v0.15.5, Changes) | The v0.15.4 dots covered only the login screen; "Opening…", "Loading village…", "Saving…" and others stayed still. | One shared helper (`src/objects/waitingDots.js`) used by every message that ends in "…". **Done in v0.15.5** (agent-run: unit test; title screen Opening and Loading village dots in screenshots). |
| FS-25 | **Buy buttons light grey when short** (Brady request, v0.15.5, Changes) | v0.15.4 turned them dark grey. | The light grey of the upgrade window's button (`COLORS.buttonDisabled`), red amount kept, hover and press kept. **Done in v0.15.5** (desktop and phone screenshots). |
| FS-26 | **"Save and Quit" in the pause menu** (Brady request, v0.15.5, Changes) | The button already saved first. | Renamed; Game Over keeps "Quit to Title" because it does not save. **Done in v0.15.5**. |
| FS-27 | **Credits for Brady and Nathan** (Brady's decision, v0.15.5, Changes) | `src/credits.js` still had Brady as "Programming & game concept" and Nathan as "Testing". | Brady: creator (concept and design, front-end and back-end design, building and enemy ideas); Nathan: testing and business analysis (Jira). **Done in v0.15.5** (Credits tab screenshot). |
| FS-06 | **Startup flow check** | The startup jingle flow changed three times on November 27: 0.15.0 (tap needed when sound is blocked), 0.15.1 (no tap, jingle skipped), 0.15.3 (tap again, connecting screen during the jingle). | First load and a browser refresh (Chrome blocks page sound on a refresh) both reach the main menu; "Tap to start" appears only when sound is blocked; the connecting screen never hangs; mute (Music 0) works. |

### P2: should be done

| Id | Work | Evidence | Acceptance |
| --- | --- | --- | --- |
| FS-07 | **Robert's in-game credit** | `src/credits.js` line 6 reads `{ name: 'Robert', role: 'Code' }`. | Reads "Gameplay ideas, playtesting and balancing" (Brady's decision, 2026-11-27); ship in 0.15.4 or later with the notes, CHANGELOG, version and tests. **Done in v0.15.4.** |
| P2-1 | Input and offline checks on the sign-in and village screens | Part of Testing (workstream 3) | Empty and oversized names, failed or offline sign-in, corrupt or old saves fail gracefully. Fix small problems only. |
| P2-2 | Phone-width pass of the new v0.15.0 windows (Upgrade, Merge, Collect All, RV Lab) | They shipped the same day; desktop and mobile upgrade-preview screenshots were recorded (commit `ef61366`). | Nothing overflows or is unreachable at phone width. |

### P3: if time remains (not required for the demo)

| Id | Work | Evidence |
| --- | --- | --- |
| BL-06 | Move the spawn jitter numbers behind `TODO(design)` into the config | `src/logic/enemies.js` line 62 (the only TODO/FIXME/HACK in the code) |
| BL-07 | Rename internal `gold` / `rp` / `researchPoints` names | Kept on purpose so saves and the database are untouched (CHANGELOG 0.14.0, 0.15.0); changing them risks saves, so only if time allows |

## Status at the end of the sprint (November 29, 2026)

| Story | Status |
| --- | --- |
| FS-01 to FS-03, FS-07, FS-15 to FS-17, FS-19 to FS-37 (Brady's requests, the testing fixes, v0.15.4 to v0.15.10) | Done (agent-run checks; see TEST_SUMMARY.md) |
| FS-09 final report | Done (agent-run): `docs/phase3/report/iBTD_Final_Report.md` built with `build-report.js` into `submission/iBTD_Final_Report.docx` and `.pdf` (23 pages, v0.15.10, every page checked as an image) |
| FS-10 presentation deck | Done (agent-run): `docs/presentation/Italian_Brainrot_TD_v0.15.10.pptx` (24 slides, the trailer embedded on slide 2; build scripts in `docs/presentation/build/`), copy in `submission/` |
| FS-11 trailer | Done (agent-run render, approved by Brady): `trailer/out/iBTD_Trailer.mp4` (90.13 s, 1920 x 1080, 60 fps, 470 MB; opens on a 1-second team-logo card), copied to `submission/` |
| FS-13 demo checklist | Done (agent-run): `DEMO_CHECKLIST.md` for v0.15.10, with the trailer on slide 2 in the script; the rehearsal is the team's |
| FS-12 submission ZIP | Done: submission/iBTD_Final_Project.zip, 1,738 MB, built from the final commit of main by `scripts/make-submission-zip.mjs` (source, resources, configuration, documentation and the whole .git history); unzipped into a fresh folder, `npm install`, `npm test` (89 files, 948 tests), `npm run build` and the dev server all worked |
| FS-14 sprint plan, user stories and Kanban board | In Progress (this document set, kept up to date to the end) |
| FS-08 repository cleanup and README setup | Testing (agent-run checks in CLEANUP_REPORT.md) |
| FS-18 one device at a time (v0.15.4) | Testing: done and agent-run checked on the browser-only backend; Brady ran both database updates on the live database; the two-device check on the live site is in the manual checklist (group M) |

### Still unfinished

1. **The team's manual checklist run:** [MANUAL_TEST_CHECKLIST.md](MANUAL_TEST_CHECKLIST.md) (v0.15.10, 130 numbered cases) is written but not run, and the demo rehearsal in [DEMO_CHECKLIST.md](DEMO_CHECKLIST.md) is the team's to do.
2. **The live checks** (FS-04 to FS-06): the v0.15.0 database updates on the live database, the full demo path on the live site as Kebahon, and the startup flow on first load and on refresh. No agent ran the live site.
3. **The backlog** (BL-01 to BL-08 in [KANBAN.md](KANBAN.md)): late-game design, balance playtesting, one source of balance numbers, stalled waves, internal names, older save versions.

### Final-pass notes (agent 7, November 29)

- **The deck with the trailer is about 143 MB** (the embedded 1080p copy of the trailer is about 119 MB; the deck alone is 19 MB). GitHub refuses any file over 100 MB, so `docs/presentation/Italian_Brainrot_TD_v0.15.10.pptx` cannot be pushed as it is. Before committing, choose one: keep the embedded deck only in `submission/` (git-ignored) and commit a video-free build (`python docs/presentation/build/build_deck.py`, without the embed step), or git-ignore the deck file. The build scripts and their assets (2 MB) can be committed either way.
- The battle screenshot on the Live demo slide still shows the hotbar's ability icons from before v0.15.9; the changelog records no later change to the other screens shown (they were taken on v0.15.5).

## Known bugs

No open bug list exists in the repository: every defect in CHANGELOG.md is recorded as fixed, and the automated tests pass. The only items that can be named from the repository are:

1. **Brady's FS-03 and FS-16** (hero altars in the upgrade window; RV Lab perk card overflow): fixed in v0.15.4, checked again in a browser for v0.15.5.
2. **README open question 2, "Slingers can stall a wave":** raised at the MVP stage. A later rule makes stalled waves enrage 90 seconds after the last enemy spawns (README), so it is mitigated, but the question was never closed in the README.
3. **Risk, not a bug:** v0.15.0 folded in unreleased work by another tool (Codex) that was "reviewed and reworked" (CHANGELOG) and shipped with three patches within 41 minutes; the live demo path (FS-05, FS-06) is the check.
4. **Found in Phase 3 testing and fixed in v0.15.5:** an unreadable village save opened a fresh village with no message (FS-23), and a stale device could still make or delete a village (FS-28). The flaky session test (FS-22) was fixed in the tests only.

Still open from testing (TEST_SUMMARY.md section 6): the one-device rule is not yet checked against the live database; no agent ran the live site, the Kebahon account or a real phone. Anything the manual checklist finds is added here by the testing workstream.

## Technical debt (each point can be found in the repository)

| Item | Where |
| --- | --- |
| One TODO(design) | `src/logic/enemies.js` line 62 |
| Balance sheet is not in the repository, yet the `src/config.js` header says the file is generated from `Game_Balance_Sheet.xlsx` and the numbers have been edited by hand through 48 releases | `src/config.js` header; README open questions 5 and 6 |
| Internal names (`gold`, `rp`, `researchPoints`, `costCurrency: 'rp'`) differ from what players read (Bitcoin, Shakes) | CHANGELOG 0.14.0, 0.15.0 |
| README is partly stale: the Team table still says "Code" for Brady and Robert and "Testing, Kanban board" for Nathan, and the Open questions list dates from the MVP (item 3 "final enemy names", item 1 "every building now has all 5 pictures", no item 9) | `README.md` "Open questions" and "Team" |
| Very large scene files | `src/scenes/UIScene.js` 2,717 lines, `src/scenes/GameScene.js` 2,357 lines, `src/config.js` 1,684 lines |
| Live What's New still shows 0.15.1's "No more Tap to start", reversed by 0.15.3 (correct: live notes are never edited) | `src/patchNotes.js` |
| Repository root has art and audio drop files (ignored by git, not tracked) and `Screenshots/` (ignored); they must stay out of the ZIP | `.gitignore` |

## Features removed, postponed or modified compared with the original charter

Sources: `docs/BUILD_CHARTER.md` (Nov 10), README.md, CHANGELOG.md, commit messages. "Reason not recorded" means the repository does not say why.

| Charter said | What happened | Version | Reason |
| --- | --- | --- | --- |
| No login, accounts, leaderboards, servers or network calls (sections 1 and 19) | Supabase accounts, up to 5 villages, achievements, leaderboard; offline fallback kept | first commit | Reason not recorded (the commit message lists the features) |
| Walls and pathfinding out of scope (section 19) | Both in the MVP | first commit | Reason not recorded (README notes them as out-of-scope additions) |
| Music out of scope | Music tracks in the MVP | first commit | Reason not recorded |
| Mobile and touch out of scope | Touch support (drag, pinch, tap to place) | 0.4.0 | Reason not recorded |
| Sell buildings for a 50% refund | **Selling removed**: no Sell button for any building or wall | 0.8.0 | "(user)": a creator decision; CHANGELOG adds that every type has a per-hall cap and buildings move in edit mode, and the free rebuild after a wave stays as the gold safety net |
| Move a building from the info panel | Moving only in edit mode | MVP | README: "charter section 5 put Move in the info panel"; reason not recorded |
| A wave starts when the Village Hall is upgraded, with a 20 second countdown; then "Next Wave" | The MVP already ran waves every night; Start Wave works any time from 0.3.0 | first commit, 0.3.0 | Reason not recorded |
| Wave difficulty follows the Village Hall | Difficulty follows the wave number; each enemy joins at a set wave | 0.10.0 | CHANGELOG describes the change but gives no reason |
| 5 Village Halls, 5 levels | 10, then 15 (0.8.0), then 20 (0.11.0) Village Halls | first commit, 0.8.0, 0.11.0 | Reason not recorded; later steps are feature-list requests |
| Village Hall 11 "Bonus Slots" (added 0.6.1) | Bonus Slots removed; Village Hall 11 gives fixed extra buildings | 0.8.0 | Reason not recorded |
| 7 building types, 4 enemies | 14 and 9 in the MVP; 24 and 24 at v0.15.3 | first commit onward | Growth from the original backlog (creator's account); reasons per feature are in the feature lists |
| Only `vite` and `vitest` as dev dependencies | `sharp` and `ffmpeg-static` added for art and audio preparation scripts | after MVP | Reason not recorded beyond the scripts (`prepare-art`, `prepare-audio`) |
| Repository `Dragonborn226/TowerDefense`, base path `/TowerDefense/` | Served from `/BrainRot-Tower-Defense/` | 2c9a43e (Nov 12) | "the GitHub repo name" (commit message) |
| Task board on GitHub Projects (Backlog, To Do, In Progress, Review/Testing, Done) | The team used Jira (Nathan); Phase 3 rebuilt the board from the repository | n/a | Jira not available; not recorded why |
| Placeholder art generated at run time; Cole's art for a few buildings | Final art for every building; README: the delivered art had real transparency | MVP | Cole's art replaced placeholders as it arrived |
| Gold (Bitcoin) and Burgers | "Gold" reads Bitcoin everywhere (0.15.0); Burgers became Shakes with their own buildings (0.14.0) | 0.14.0, 0.15.0 | Feature-list requests; the user's supplied Shake pictures and sounds |
| Storage upgrades cost 200 doubling to 51,200 | About half: 100, 200, 400 ... 24,000 for Levels 2-10 | 0.13.0 | CHANGELOG: one Storage to 61,000 capacity cost 102,200 gold, now 48,000 |
| Left waterfall entrance on the 40 x 40 map | Removed (7 entrances) | 0.9.1 | "the user's call" |
| Codex's unreleased 0.15 to 0.17.3 changes | Folded into 0.15.0 with changes: Encore Cloak +1 s became +0.5 s, Archer cap 14 reverted to 15, spawn-pacing formula replaced, Mastery tiers 4-5 rewritten | 0.15.0 | CHANGELOG: Codex's Mastery tiers were +3-20% nudges, not worth their price; the pacing sits halfway between before and after 0.12.5 |
| Startup jingle with "Tap to start" (0.15.0), removed (0.15.1), restored (0.15.3) | Back to "Tap to start", plus a connecting screen during the jingle | 0.15.0 to 0.15.3 | 0.15.1: avoid a pause and a late jingle; 0.15.3: Chrome blocks page sound on a refresh, so the jingle needs a tap to play on every start |
| Late-game questions (lives or free retry, escalation past Village Hall 11, milestone rewards, a Shake sink) | Postponed; still open | README open question 10 | Not decided |
