<!--
Source of the Final Project Report. Build the .docx with build-report.js (same folder); see the comment at its top.
Layout markers used by the build script (HTML comments, invisible on GitHub):
  <!- - toc - ->              table of contents            <!- - pagebreak - ->     page break
  <!- - widths: 2,3,5 - ->    relative column widths of the next table
  <!- - caption: text - ->    caption under the table or picture above
  <!- - image: path | width in inches - ->                 a picture (path relative to this file)
  <!- - landscape - -> / <!- - portrait - ->               start a new page in that orientation
Everything before the "toc" marker is the title page (an image marker there draws the team logo on a dark card).
-->

# Italian Brainrot Tower Defense: Final Project Report

**CSC 3070 Software Engineering**

**Professor Kellogg**

**Team:** Brady Messick, Robert, Cole Martin, Nathan DiCarlo

<!-- image: ../../branding/Tung_Tung_Tung_Team_Logo.png | 1.6 -->

**Created by Tung Tung Tung Team**

**Version reported:** v0.15.10

**Play it:** https://bmessick102.github.io/BrainRot-Tower-Defense/

<!-- toc -->

<!-- pagebreak -->

## Project Overview

### Purpose

Italian Brainrot Tower Defense (iBTD) is the team's project for CSC 3070 Software Engineering. Its purpose was to build a complete, playable browser game while practising the software engineering process taught in the course: requirements, user stories, sprints, a Kanban board, version control, testing and regular releases. The original requirements are the team's Build Charter of November 10, 2026, which describes the game as a hybrid of Clash of Clans (build and upgrade a village on an isometric grid) and Bloons TD (deep upgrade paths for every tower and endless waves that keep getting harder).

### Target audience

The game is made for players who enjoy base-building and tower defense games in the style of Clash of Clans and Bloons TD, and for fans of the "Italian Brainrot" internet memes that its enemies and heroes are based on. It is free, runs in any modern browser on desktop computers and on phones and tablets by touch, and needs no installation. For the course, the audience of this report and of the live demonstration is the instructor and the class.

### The final application

The final version, v0.15.10, is live on GitHub Pages. Every new game starts with the player's Village Hall in ruins. The player rebuilds it, mines Bitcoin (the gold currency), builds and upgrades defenses, walls and economy buildings on an isometric map, and survives waves of meme enemies for as long as possible. A wave only starts when the player presses Start Wave, and every wave is harder than the last. Defeated enemies and beaten waves also pay Shakes, the second currency, which is spent on research, hero levels, spells and merges.

The main parts of the finished game are:

- **Progression:** 20 Village Hall levels; 24 building types (11 defenses and traps, 3 hero altars, walls and the economy and utility buildings), most with 10 upgrade levels.
- **Enemies and waves:** 24 enemy types, each joining at a set wave; themed waves and boss waves; up to 7 enemy entrances that open in turn; a day and night cycle; 1x, 2x and 4x wave speed.
- **Depth:** three heroes (the Brisket King, the Hatsune Queen and the Locklair Mage); perk research in the RV Lab; spells brewed at the Fuel Station and cast from a hotbar; and merging, where two top-level copies of one of 10 defenses become one stronger building with its own ability and Mastery tiers.
- **Online features:** accounts with email and password, up to 5 villages per account saved in the cloud with a copy on the device, 29 achievements, leagues, a leaderboard of every village, player search, visits to other players' villages, and one device at a time per account, which covers saving, creating and deleting villages.
- **Player support:** a guided tutorial, a Fuel Station guide, How to Play pages (including every special enemy's ability), a What's New window for every release, and touch controls for phones and tablets.

### Technology stack

<!-- widths: 3,3,7 -->
| Layer | Technology | How it is used |
| --- | --- | --- |
| Language | JavaScript (ES modules) | All game, test and tool code. |
| Game engine | Phaser 3 (version 3.90.0) | Drawing, scenes, input, camera and sound. |
| Build tool | Vite (version 7.3.8) | Development server with live reload, and the production build of the static site. |
| Testing | Vitest (version 4.1.12) | Automated unit and integration tests, run with `npm test`. |
| Backend | Supabase | Accounts and sign-in, cloud saves, achievements and the leaderboard, stored in a Postgres database protected by row-level security rules. |
| Hosting and deployment | GitHub Actions and GitHub Pages | Every push to the main branch runs the tests, builds the site and publishes it. |
| Supporting services and tools | Cloudflare Turnstile; sharp and ffmpeg-static | An "I'm human" check on sign-up and login; development-only tools that prepare the art and audio files. |
<!-- caption: Table 1. Technology stack (versions from package.json). -->

Following the charter, every game rule lives in plain JavaScript modules that do not depend on the game engine (56 modules, none of which import Phaser). The engine code only draws the game and passes input to those rules, so the automated tests can check the rules without a browser. At v0.15.10 the source holds 38,348 lines of JavaScript, and the tests a further 14,558 lines.

<!-- pagebreak -->

## Final Features

### Completed features

Every part of the charter's core loop was delivered: collecting Bitcoin from mines, buying and placing buildings on an isometric grid, instant upgrades, a Village Hall that unlocks more buildings, enemies that attack the nearest building, waves that grow without end, free repairs after a beaten wave, a game-over screen with Retry, a skippable tutorial with a guide, and saving. The team then went well beyond the charter. The table below lists the main feature groups of the final game and the release that first delivered each one.

<!-- widths: 3,8,2 -->
| Feature group | What the final game has | First release |
| --- | --- | --- |
| Village and economy | Ruined Village Hall to rebuild; Bitcoin Mines, Storages and Villager Houses with gnome workers who mine and repair; the Village Hall's own income | First commit |
| Defenses and walls | Cannon, Locklair Tower, Litman Mortar, Gandolf Tower, Firework Launcher, Diddypult, F.L.O.C.K Tower, Tower of Rah and Mousetrap; walls with enemy pathfinding | First commit |
| Online accounts | Sign-up and login, up to 5 villages per account, achievements, leagues, leaderboard | First commit |
| Research | RV Lab with three perk paths of five tiers for every defense, later for the economy buildings too | v0.3.0 |
| Heroes | Brisket King (v0.4.0), Hatsune Queen (v0.8.0), Locklair Mage (v0.12.0) | v0.4.0 |
| Touch play | Drag to pan, pinch to zoom, tap to place; "turn your phone" screen | v0.4.0 |
| Spells | Fuel Station brews spells; an ability hotbar casts them during a wave | v0.5.0 |
| Patch notes | Version number on screen and a What's New window, grouped and tabbed from v0.7 | v0.6.0 |
| Social | Visit other players' villages; Find Players; player cards | v0.7.0 |
| Merging | Two top-level defenses merge into one stronger building with an ability and Mastery tiers; 10 defenses can merge | v0.8.0 |
| Bigger game | Village Halls 11 to 20, the 52 x 52 forest-and-mountains map, wave difficulty by wave number, heroes to Level 20 | v0.6.0 to v0.11.0 |
| Shakes economy | Shake Collectors, Shake Storages and hall income for the second currency | v0.14.0 |
| Final-sprint additions | Upgrade and merge preview windows, per-village achievements, wall drawing, Collect All, startup jingle (v0.15.0); one device at a time per account (v0.15.4); unreadable saves kept safe (v0.15.5); 30% more Shakes (v0.15.6); storage-full alerts when collecting (v0.15.7); enemy abilities in How to Play and a new startup jingle (v0.15.8); new ability icons (v0.15.9, v0.15.10) | v0.15.0 to v0.15.10 |
<!-- caption: Table 2. Main feature groups of the final game. -->

### Comparison with the original requirements

The table compares the original scope with the first real commit (the minimum viable product, November 12, 2026) and the final version. "Charter" is the Build Charter of November 10, 2026. "Creator's account" is what Brady Messick remembered of the original plan. The first-commit and v0.15.10 columns were counted from the code at those commits.

<!-- widths: 4,3,3,4,6 -->
| Item | Charter | Creator's account | First commit | v0.15.10 |
| --- | --- | --- | --- | --- |
| Village Hall levels | 5 | 5 | 10 (plus a level 0 ruin) | 20 |
| Enemy types | 4 | 5 | 9 | 24 |
| Building types | 7 | "a couple" | 14 | 24 (including 3 hero altars) |
| Upgrade levels per building | 5 | 5 | 10 for most (Tower of Rah 8, Diddypult 6) | 10 for most; Village Hall, Storage and hero altars 20; Shake Storage 16; Fuel Station and Tower of Rah 8; RV Lab, DJ Babyface and Diddypult 5 |
| Defenses and traps | 4 | not stated | 9 | 11 (10 can merge) |
| Heroes | 0 | not stated | 0 | 3 |
| Achievements | 0 (no accounts) | not stated | 25 | 29 |
| Online accounts and leaderboard | Out of scope | not stated | Yes | Yes |
| Automated tests | 9 required test modules | not stated | 33 files, 275 tests | 89 files, 948 tests |
| Lines of JavaScript in the source | n/a | n/a | 11,977 | 38,348 |
<!-- caption: Table 3. Original scope compared with the first commit and the final version. -->

Two points in this comparison need to be stated plainly:

- **The "5 Village Halls, 5 levels" plan matches the charter, not the first commit.** The creator remembered an original scope of 5 Village Halls, 5 enemy types, 5 upgrade levels and a couple of buildings. That is the charter's scope. The first commit had already doubled it: 10 Village Halls, 10 levels for most buildings, 14 building types and 9 enemies. Each building had 5 pictures, one for every two levels, which may be where the memory of "5 levels" comes from.
- **The first commit already went beyond the charter** with online accounts, walls, pathfinding, music, a day and night cycle and gnome villagers, all of which the charter had placed out of scope or did not mention.

The team's statement is that the growth after the minimum viable product came from the original backlog: the heroes, research, spells, merging, the higher Village Halls and the online features were ideas the team had from the start, delivered release by release rather than added as new scope. The repository records when each feature shipped but cannot itself prove when each idea was first planned.

### Features removed, postponed or modified

<!-- widths: 4,5,5 -->
| Original plan | What happened | Reason |
| --- | --- | --- |
| No accounts, leaderboards or network calls | Supabase accounts, up to 5 villages, achievements and a leaderboard, with offline play kept (first commit) | Not recorded; the first commit's message lists these features |
| Walls, pathfinding and music out of scope | All three were in the first commit | Not recorded; the README lists them as approved changes from the charter |
| Desktop and mouse only | Touch support for phones and tablets (v0.4.0) | Not recorded |
| Sell buildings for a 50% refund | Selling removed for every building and wall (v0.8.0) | A decision by the creator: buildings can be moved instead, every type has a limit per Village Hall, and everything is rebuilt for free after a wave |
| Move a building from its info panel | Buildings are moved only in Edit Mode | Not recorded |
| A wave starts when the Village Hall is upgraded, then a Next Wave button | Waves run on a day and night clock in the first commit; from v0.3.0 Start Wave works at any time | Not recorded |
| Wave difficulty follows the Village Hall | Difficulty follows the wave number, and each enemy joins at a set wave (v0.10.0) | The changelog describes the change but gives no reason |
| 5 Village Halls | 10 in the first commit, 15 in v0.8.0, 20 in v0.11.0 | Later steps came from the team's feature lists |
| Village Hall 11 "Bonus Slots" (v0.6.1) | Replaced by fixed extra buildings (v0.8.0) | Not recorded |
| Storage upgrades doubling from 200 to 51,200 | About half the price (v0.13.0) | Upgrading one Storage to 61,000 capacity cost 102,200 gold; it now costs 48,000 |
| A left waterfall entrance on the 40 x 40 map | Removed, leaving 7 entrances (v0.9.1) | The creator's decision |
| Gold called Bitcoin, and later Burgers as the research currency | Burgers became Shakes, with their own buildings (v0.14.0); "gold" reads Bitcoin everywhere (v0.15.0) | Feature-list requests, using the art and sounds supplied by the team |
| Unreleased work prepared with Codex (versions 0.15 to 0.17.3) | Folded into v0.15.0 with changes: Mastery tiers 4 and 5 rewritten, one building limit reverted, the spawn-pacing formula replaced | The changelog says the original Mastery tiers were small nudges that were not worth their price |
| Startup jingle with "Tap to start" (v0.15.0) | Removed in v0.15.1 and restored in v0.15.3, with a connecting screen during the jingle | Chrome blocks page sound after a refresh, so the jingle needs a tap to play on every start |
| Late-game rules: lives or a free retry, escalation past Village Hall 11, milestone rewards, something to spend Shakes on | Postponed; still open questions | Not decided |
<!-- caption: Table 4. Features removed, postponed or modified compared with the charter and earlier releases. "Not recorded" means the repository does not say why. -->

<!-- pagebreak -->

## Sprint Review

> The sprints, the user stories and the Kanban board in this report are **reconstructed from the repository**. The team planned its priorities and sprints in Jira (Nathan DiCarlo, as business analyst), and that board is not available. The sprints below are grouped after the fact from the git history, the changelog and the team's six feature lists.

### Final sprint goals

The final sprint runs from **November 25 to December 10, 2026**, the due date. Its goal was to hand in a stable, demonstrable project: the live game working end to end for the demonstration account, the creator's last requests built and released, the automated tests and the manual checklist run, the repository clean and runnable from the README, and the report, presentation, trailer and submission archive finished. The code was frozen at v0.15.3 on November 27; every later change to the game had to be a new patch release with its own patch notes, changelog entry and tests. No new features were planned beyond the creator's requests.

### Completed work

The final sprint has 20 commits up to v0.15.10: 9 on November 25, 4 on November 27 and 7 on November 28. The November 25 commits carried no version of their own and were released as part of v0.15.0.

<!-- widths: 2,3,9 -->
| Release | Date | What it delivered |
| --- | --- | --- |
| v0.15.0 | Nov 27 | Upgrade and merge preview windows, achievements for each village, wall drawing in Edit Mode, Collect All, deeper Shake research and Mastery tiers 4 and 5, "Bitcoin" wording everywhere, upgrade effects, the startup jingle, a rebalance, and screen-fitting and visit-audio fixes |
| v0.15.1 | Nov 27 | The startup jingle no longer waits for a tap |
| v0.15.2 | Nov 27 | A step-by-step Fuel Station guide; the guide's sound plays without delay |
| v0.15.3 | Nov 27 | "Tap to start" restored, with a connecting screen while the jingle plays (code freeze) |
| v0.15.4 | Nov 28 | The creator's requests: one device at a time per account (the newest login wins, enforced by the database), buy buttons that are green only when affordable, the building Info panel in the upgrade window's style, Edit Mode controls in one row, game-styled notices and "turn your phone" screen, animated connecting dots, hero altars centered in the upgrade window, RV Lab perk cards that fit their text, and Robert's credit |
| v0.15.5 | Nov 28 | Fixes from Phase 3 testing: an unreadable village save is kept and explained instead of silently replaced; one device at a time also covers making and deleting villages; moving dots on every waiting message; light grey buy buttons when short; "Save and Quit" in the pause menu; updated credits for Brady and Nathan |
| v0.15.6 | Nov 28 | Balance: Shake Collectors make and hold 30% more, and Shake Storages hold 30% more, at every level |
| v0.15.7 | Nov 28 | Tapping a mine or collector whose storage is full now says so (a message and the invalid sound; Collect All stays grey until there is room); a visited village's title no longer shows the owner's name twice |
| v0.15.8 | Nov 28 | Every special enemy's ability in How to Play; a new startup jingle; a new Encore Cloak sound for the Hatsune Queen; a whole first village name for long usernames instead of a cut-off one |
| v0.15.9 | Nov 28 | New ability icons: 16 for the special enemies, and redesigned Brisket Feast, Encore Cloak, Arcane Aegis and Drop the Beat icons |
| v0.15.10 | Nov 28 | An Arcane Aegis ready icon over the Locklair Mage, like the other heroes' icons |
<!-- caption: Table 5. Releases in the final sprint (dates from the git log). -->

Brady Messick's requests after the freeze became Kanban cards (FS-01 to FS-03, FS-07, FS-16 to FS-21, FS-24 to FS-27, FS-29, FS-31 and FS-33 to FS-37), joined by four bugs found in Phase 3 (FS-23, FS-28, FS-30 and FS-32). Each was written with acceptance criteria, built, released in one of v0.15.4 to v0.15.10, and checked by an automated agent in a development browser. Alongside the code, the sprint produced:

- **Testing:** a full rerun of the automated tests, browser walkthroughs of the major workflows and edge cases (agent-run), the test summary, and a 130-case manual checklist for the team. A flaky test that timed out on a busy machine was found and fixed.
- **Cleanup:** a scan of the files and the full git history for secrets (none found), a new Quick start section in the README with install, configuration and deployment steps, and a check that a clean copy installs, tests and builds from the README alone.
- **Documentation:** the sprint history, the final sprint plan, the user stories, the Kanban board and this report.
- **Presentation and submission:** the presentation deck (23 slides; the trailer is played separately from YouTube), the 90-second trailer made from the game's own art, music and recorded gameplay, the live demonstration checklist, and the submission archive, which is included in the submission.

### Unfinished work

At the time of writing (board snapshot of November 29, 2026), these items were still open:

- **The team's manual test checklist and the demonstration rehearsal** have not been run yet. It covers the live site with the real demonstration account, two real devices and a real phone.
- **Live checks** (FS-04 to FS-06): that the live database has the v0.15.0 database updates applied, the full demonstration path on the live site, and the startup flow on first load and on refresh.
- **One device at a time** (FS-18, in Testing): Brady ran both of its database updates on the live database on November 28, so the rule is live for saves, new villages and deleted villages. It was checked against the test backend and an in-memory copy of the database; the check with two real devices on the live site is in the team's manual checklist.
- **The backlog** (eight cards), described under Future Improvements.

### Earlier sprints

<!-- widths: 2,3,3,3,9 -->
| Sprint | Dates (2026) | Releases | Commits | Main deliveries |
| --- | --- | --- | --- | --- |
| 1 (MVP) | Nov 12 | First commit | 4 | The playable game: 10 Village Halls, 14 building types, 9 enemies, accounts, achievements, leaderboard, 275 tests |
| 2 | Nov 13 to 15 | 0.3.0 to 0.4.1 | 3 | RV Lab research, free-running day and night, the first hero, DJ Babyface, economy perks, touch support, new enemies, wave stars |
| 3 | Nov 20 | 0.5.0, 0.5.1 | 2 | Fuel Station spells, ability hotbar, Spear Thrower, Burgers rework, full rebalance, safer accounts (feature list 1, 37 items) |
| 4 | Nov 21 | 0.6.0 to 0.6.3 | 4 | KSI Tower, five enemies, Village Hall 11, What's New window, faster loading (list 2, 13 items) |
| 5 | Nov 21 | 0.7.0, 0.7.1 | 2 | Visiting other villages, five more enemies, themed waves, tabbed patch notes (list 3, 7 items) |
| 6 | Nov 22 to 23 | 0.8.0 to 0.8.12 | 15 | Second hero, merging and Mastery, Village Halls 12 to 15, 2x and 4x speed, per-village leaderboard, selling removed (list 4, 28 items) |
| 7 | Nov 23 to 24 | 0.9.0 to 0.12.4 | 17 | New maps and entrances, difficulty by wave number, Village Halls 16 to 20, third hero, more merges, sharper graphics (list 5, 22 items) |
| 8 | Nov 24 | 0.12.5 to 0.14.0 | 4 | Entrances that open in turn, Storage Levels 1 to 20, the Shakes economy, Heroes shop tab (list 6, first part) |
<!-- caption: Table 6. Sprints 1 to 8, reconstructed from the repository. -->

The sprints were not time-boxed: development moved quickly, with several releases on some days, so a sprint here is a group of releases rather than a fixed number of days. Velocity and capacity were not recorded, so none are shown.

<!-- pagebreak -->

## Testing Summary

Testing used four layers. Results marked **agent-run** were produced by an automated AI agent (Claude) at the command line or in a development browser, not by a team member. The manual checklist is **to be run by the team**, and no results are claimed for it.

<!-- widths: 4,6,3,3 -->
| Layer | How | Who | Status |
| --- | --- | --- | --- |
| Automated unit and integration tests | 89 Vitest test files, run on every change and before every deploy | Developers and the AI assistant; rerun agent-run | All pass |
| Production build | Vite build of the static site | Agent-run | Succeeds |
| Browser walkthroughs and edge cases | Headless Chrome against the development server and a browser-only test backend | Agent-run | Run; results below |
| Manual checklist | 130 numbered cases in 15 groups on the live site, with the real account and a real phone | To be run by the team (Nathan DiCarlo, Testing) | Not run yet |
<!-- caption: Table 7. Testing layers. -->

### Automated tests

On v0.15.10, `npm test` ran **89 test files with 948 tests: 948 passed and 0 failed** (agent-run on November 29, 2026, for this report). The deployment workflow also runs every test before it publishes the site, so a failing test stops a release.

<!-- widths: 9,2,2 -->
| Area | Files | Tests |
| --- | --- | --- |
| Waves, enemies, combat, pathfinding, day and night, wave speed, special enemies and their How to Play abilities | 28 | 237 |
| Heroes, abilities, spells, Fuel Station, RV Lab, Shakes | 10 | 190 |
| Buildings, economy, grid, walls, Village Halls, layout and the edit hotbar | 18 | 161 |
| Accounts, saves, sync, one device per account, unreadable saves, spam guard, graceful failure, paging, edge cases | 12 | 148 |
| Startup jingle, audio and hero sounds, graphics quality, waiting dots, village names, tutorial, tips, achievements, leagues, patch notes and release checks | 20 | 137 |
| Merging and Mastery | 1 | 75 |
| **Total** | **89** | **948** |
<!-- caption: Table 8. Automated tests by area at v0.15.10 (grouped by test file). -->

The suite grew with the game. The first commit had 275 tests in 33 files. At the code freeze (v0.15.3) there were 910 tests in 85 files, at v0.15.4 there were 916 in 85 files, at v0.15.5 and v0.15.6 930 in 86 files, at v0.15.7 936 in 87 files, at v0.15.8 947 in 89 files, and at v0.15.9 and v0.15.10 there are 948 in 89 files: 673 more tests and 56 more files than the minimum viable product. The tests cover, among other things, the save format and its conversions from older versions, the sign-up rules, the one-device rule, the online calls with a simulated server, failed and offline requests, the spam guard, the startup flow, and the format of the What's New window, so a release cannot ship with a broken patch-notes entry.

### Agent-run browser testing

On November 28, 2026 an automated agent drove the game in headless Chrome with sound muted, against the local development server and a browser-only test backend (no connection to the live database). It built a Village Hall 20 test village through the game's own actions and checked screenshots of every step. All the walkthroughs were run on v0.15.4; the v0.15.5 fixes and each later patch (v0.15.6 to v0.15.10: the new Shake numbers, the storage-full messages, visited village names, the startup jingle and Encore Cloak sound, the enemy abilities in How to Play and the new icons) were then checked the same way.

<!-- widths: 4,2,8 -->
| Workflow | Result | Notes |
| --- | --- | --- |
| Startup, sign-up, login and invalid input | Pass | Every invalid username, email and password was refused with a clear message; repeated wrong passwords triggered the wait message |
| Villages, tutorial, shop, building limits, upgrades | Pass | Six fast clicks on Rebuild charged once; placing past a limit, on an occupied tile or off the map was refused at no cost |
| Edit Mode, Info panel, Collect All | Pass | The new one-row Edit Mode controls and restyled Info panel showed correctly |
| Waves, speed, Defeat and Retry | Pass | Waves beaten at 4x speed with no script errors; Retry restored the village |
| Fuel Station, RV Lab, merging | Pass | A spell brewed, a perk researched and a Mega Cannon merged, each charging the right cost |
| Saving and reloading; What's New; Settings | Pass | Changes and settings kept across reloads; the What's New window paged through with no overflow |
| One device at a time (test backend) | Pass | The old tab showed "Your village was opened on another device" in about 9 seconds and could not save |
| Phone sizes and window resizing | Pass | Landscape and portrait phone sizes and four window sizes fit without overlap |
| Heroes | Partial | The hero panel opened; hero abilities in a wave were not walked through |
| Failed or offline sign-in | Partial | The login check blocked the attempt first, so the offline path is covered by automated tests only |
| Corrupt saves | Fixed in v0.15.5 | On v0.15.4 an unreadable save opened a fresh village with no message; on v0.15.5 all seven corrupt forms are kept and explained |
<!-- caption: Table 9. Agent-run browser walkthroughs (November 28, 2026). -->

### Manual test checklist

A printable checklist of **130 numbered cases in 15 groups** (startup, sign-up and login, villages, shop and upgrades, Edit Mode, waves, heroes and spells, research and merging, saving, settings, the live demonstration path, online features, one device at a time, a real phone, and edge cases) is written for Nathan DiCarlo and the team to run on the live site with the demonstration account. **It has not been run yet, and no results are reported here.** The team fills in the Pass / Fail boxes and adds the totals to the test summary.

### Bugs found and fixed

<!-- widths: 4,6,6 -->
| Found by | Bug | Fix |
| --- | --- | --- |
| Brady Messick (his reports after the freeze) | The three hero altars looked too big and off-center in the upgrade window; an RV Lab "locked path" note ran over the edge of its card | Fixed in v0.15.4; every building type and every RV Lab perk card was checked (agent-run) |
| Phase 3 testing (agent-run) | An unreadable village save opened a fresh village with no message, and the next save replaced the old data | Fixed in v0.15.5: the save is never replaced on its own, a window explains it, and starting fresh asks twice and keeps a copy on the device |
| Phase 3 (agent-run) | A device the account had moved away from could still create or delete a village | Fixed in v0.15.5 with a new database update |
| Phase 3 (agent-run, while taking the deck's screenshots) | A visited village's title showed the owner's name twice ("BrainrotBoss's BrainrotBoss's Villa") | Fixed in v0.15.7: a name that already starts with the owner's name is shown as it is |
| Phase 3 (agent-run) | A long username's first village was offered a cut-off name ("BrainrotBoss's Villa") | Fixed in v0.15.8: "Home Village" is offered when the full name does not fit |
| Phase 3 testing (agent-run) | One test file sometimes timed out on a busy machine (a test problem, not a game bug) | The time limit for that file was raised to 30 seconds |
<!-- caption: Table 10. Bugs found and fixed in the final sprint. -->

Throughout the project, bugs found in play-testing were reported in the team's feedback lists and fixed release by release; the changelog records every defect it mentions as fixed.

### Known issues and limitations

- The one-device rule is live (Brady ran both of its database updates on November 28), but no agent tested it on the live database; the check with two real devices is in the manual checklist.
- No agent ran the live site, the real demonstration account or a real phone. The demonstration path, the startup on the live site, village visits, achievements saving online and the leaderboard above Village Hall 15 are in the manual checklist.
- Failed and offline sign-in were only partly checked in a browser; hero abilities in a wave, a plain boss wave and long-wave performance were not walked through.
- When a player starts fresh after an unreadable save, the backup copy stays on that one device only.
- By reading the code, a village name cut at 20 characters could split an emoji in half. This was not reproduced.
- The build prints a harmless warning about the font path, and a security audit reports one high-severity advisory in sharp, a development-only image tool that is not shipped to players. The fix is a breaking upgrade, so it was left as it is.
- Design limits carried over from earlier sprints: Slingers could stall a wave (now mitigated, because a stalled wave enrages after 90 seconds), the balance of walls and newer systems is still first guesses, and older game versions cannot read the newest save format.

<!-- pagebreak -->

## Development Process

> As in the Sprint Review, the user stories and the board are **reconstructed from the repository**; the team planned in Jira (Nathan DiCarlo), which is not available.

### User stories

Every feature group has a user story with acceptance criteria. The stories for shipped work were written after the fact from the README, the changelog and the tests, and each names the test files that check it. The stories for the creator's final-sprint requests were written before the work and copied from his written requests. Three examples:

**Defense merging (Sprint 6, v0.8.0).** *As a player, I want to merge two max-level defenses into a stronger one, so that I have a late-game goal.* Acceptance criteria: two Level 10 copies merge for gold plus Shakes; the merged building counts as two toward the building limit; it has about twice the stats plus an ability; a Mastery path of tiers is researched in the RV Lab. Checked by the merging tests (75 tests).

**Upgrade preview (final sprint, v0.15.0).** *As a player, I want to see what an upgrade gives before I pay.* Acceptance criteria: the Upgrade button opens an "Upgrade to level N?" window with the next picture, stat bars, facts and a price; a missing requirement shows a red note and a grey price; confirming a window that has gone out of date is refused.

**One device at a time (final sprint, v0.15.4, card FS-18).** *As a player, I want my account open on only one device at a time, so that two devices never overwrite my village.* Acceptance criteria: the newest login wins, enforced by the server and not only on screen; the old device is told in the game's own window style and can no longer save; a reload takes the account back; the game works exactly as before until the database update is run.

### Kanban board

The board has 13 columns and 123 cards: a Backlog, four Final Sprint columns (To Do, In Progress, Testing, Done) and one Done column for each earlier sprint. Every shipped card carries a user story, its release and its labels, and the same cards are kept as a spreadsheet file that can be imported into Jira, Trello or GitHub Projects. The board image on the next page is the final snapshot, taken after v0.15.10, the trailer, this report and the deck; only the submission archive (FS-12), built last, is still in To Do on it.

<!-- landscape -->

<!-- image: ../kanban-board.png | 9 -->
<!-- caption: Figure 1. Kanban board, reconstructed from the repository (snapshot after v0.15.10, November 29, 2026). Red edge: priority 1; amber edge: priority 2. -->

<!-- portrait -->

### Version control

The team used **trunk-based development**. The project is one Git repository on GitHub with a single branch, main (the trunk), and the team committed small, releasable changes straight to it instead of keeping long-lived feature branches. The git history shows this: main is the only branch, and its 71 commits include just one merge, made on the first day to join GitHub's own starter commit.

- **Releases from the trunk:** each release is a version commit on main whose message starts with its version ("vX.Y.Z: ..."). 54 commits are such releases, from v0.3.0 to v0.15.10, and the changelog records 55 versions (0.2.0, the first commit, to 0.15.10). The repository uses no Git tags.
- **Checks before each push:** the project's rules require the automated tests (`npm test`) to pass before every push: the charter says never to push with a failing test, and the release guide makes `npm test` the check for every release.
- **Deployment from main:** the repository has one GitHub Actions workflow. It runs on every push to main (and can also be started by hand): it installs the dependencies, runs `npm test`, builds the site and publishes it to GitHub Pages. If a test fails, the site is not published, so the live game always matches the newest commit on main that passed its tests.
- **History:** 71 commits from November 12 to November 28, 2026. The first real commit (the minimum viable product) added 404 files and 18,602 lines.
- **Release practice:** every release that players notice bumps the version number, adds an entry to the in-game What's New window (written for players, grouped into New Features, Changes, Balance and Bug Fixes) and a section to the developer changelog (which names files, settings and any database update to run). A test checks that the version numbers match and that every patch-notes entry is complete. Notes of a version that is already live are never edited; a change gets a new version instead.

Examples from the git history:

- **v0.8.0** (commit ab0a03e, November 22): the Hatsune Queen, defense merging, two new enemies, Village Halls 12 to 15 and 2x speed, in one release of 149 changed files. Twelve patch releases (v0.8.1 to v0.8.12) followed within eleven hours, each fixing or extending part of it.
- **A small correction:** commit 4dce81a ("Ignore Office lock files") removed a temporary file from the presentation that had been committed by mistake in v0.8.7 and added a rule so it could not happen again.
- **v0.15.5** (commit bfc8967, November 28): the main bug-fix release made from the Phase 3 test results, 30 files changed, including 14 new tests and a database update recorded in the changelog.

### Iterative development

After the minimum viable product, the work was driven by six "Fixes and Features" lists. Brady Messick compiled each list from the team's feedback documents (play-testing notes, bug reports and feature ideas), and each list was built and released as a group of versions:

<!-- widths: 2,5,2,6 -->
| List | Released in | Items | Status |
| --- | --- | --- | --- |
| 1 | v0.5.0 to v0.5.1 (Nov 20) | 37 | 33 completed, 4 completed with changes |
| 2 | v0.6.0 to v0.7.1 (Nov 21) | 13 | 11 completed, 2 completed with changes |
| 3 | v0.7.0 to v0.7.1 (Nov 21) | 7 | 6 completed, 1 completed with changes |
| 4 | v0.8.0 to v0.8.12 (Nov 22 to 23) | 28 | 26 completed, 2 completed with changes |
| 5 | v0.9.0 to v0.12.4 (Nov 23 to 24) | 22 | 22 completed |
| 6 | v0.12.5 to v0.15.3 (Nov 24 to 27) | 38 | 38 completed |
<!-- caption: Table 11. The six feature lists (145 items in total). -->

Each list also set a working method. List 1 asked for several rounds of clarifying questions with the team until every detail was settled, then an implementation plan with related tasks grouped together and each group assigned to its own AI agent. List 2 asked that every addition follow the game's existing interface and feature patterns and that the release end with patch notes. Some requests left a design choice open: list 4 asked for the Grimace Golem enemy with one of two proposed abilities, whichever worked better, and the goo trail was chosen. Each release was then played, and what the team found went into the next list, so the game grew in small, tested steps: build, release, play, collect feedback, and plan the next list.

### AI-assisted development

The code was written with AI coding assistants under Brady Messick's direction. Brady owned the charter, compiled the feature lists and made the design decisions; the assistants implemented the changes and wrote the tests. The tools used were:

- **Claude (Anthropic):** the main coding assistant, also used for the Phase 3 testing, cleanup and documentation work. Separate agents were given separate tasks (for example testing, cleanup and documentation), with shared written instructions and the project's own guide for release notes.
- **Codex (OpenAI):** used for a block of work that was never released on its own; the changelog records that it was reviewed, reworked and folded into v0.15.0.
- **ChatGPT image generation:** used for game images (credited in the game as "AI-generated images").
- **Nano Banana and GPT Image 2.5:** used by Cole Martin to design and develop the game's visual items.

The project's written guides (the charter, the README and the release-notes rules) gave every assistant the same reference, which is one of the lessons Brady describes below.

### How the team worked

Each member had a clear role (see Team Contributions). Brady Messick led the project as its creator and directed the development. Robert contributed gameplay ideas and characters, playtested and helped balance the game. Cole Martin was responsible for the art, sound effects and UI/UX and kept the visual style consistent with the Italian Brainrot theme. Nathan DiCarlo tested the game and, as business analyst, kept the priority list and sprint plans in Jira. The team's feedback was gathered into the feature lists, which became the work of the next sprint. The resulting changes went straight to the main branch in small, releasable steps (trunk-based development), each release tested and published from main.

<!-- pagebreak -->

## Lessons Learned

### Brady Messick's reflection

The following is Brady Messick's own reflection on the project, given as spoken notes, lightly edited for written English and grouped by theme.

#### Planning, communication and a clear foundation

The most valuable part of a software engineering project is good communication and good planning before you start working on it. Having a good foundation, and knowing what the project is about and what needs to get done, is very important for getting something done on time and presenting it to stakeholders or to your consumers.

#### Working with AI

One of the major things I learned from this project is how much more work you can get done with AI. I also learned how important it is to be specific and clear when prompting your agents. If you don't give your agents a good direction and a good base, your product ends up being poor as well. So it is very important to keep good context, give examples, make prompts clear, and have a project charter and other documents for your agent to reference before it makes any changes. Without these, the project will fall apart, and I learned that very early in the project.

I learned how to use multiple agents for separate tasks, to manage tokens and to use context to make my products better and more consistent. I learned how to use plugins to get my agent to do more specific things, like making a trailer for this project based on how I wanted it. I also learned how to use multiple AI agents in sync to create prompts, improve prompts, create assets, improve assets, and review each other's changes, through Codex, Claude and ChatGPT image generation.

#### Software engineering is more than programming

I saw what we learned in class in action: when you implement a feature, the product afterwards regresses quite a bit. For every new feature, you end up having to fix many more bugs, which makes scaling a project hard to predict. Software engineering is much more than programming. It is about planning, implementing and maintaining software over an extended period of time, in an optimal way that prevents outages.

#### Game balancing

Within game production specifically, I learned how important balancing is and how hard it is to balance a game by yourself. Balancing is a big part of creating video games, and it is something many companies still struggle with. I saw that firsthand while trying to balance this game's enemies, buildings and upgrade costs.

#### Project structure, documentation and version control

I also learned how important project structure, proper documentation and version control are to projects like this. For a big project, version control is what lets you implement changes, see how they work, and revert if something goes wrong. Without it, there could have been many points in this project where I implemented something that I was unable to revert. Documentation is also important, so that other developers know what you are doing and what is going on, and so that your users know what is going on as well.

### Challenges recorded in the repository

Separately from Brady's reflection, the repository itself shows several of the challenges the team met. New features often needed quick follow-up releases: v0.8.0 was followed by twelve patches in eleven hours, and the startup jingle changed three times within 41 minutes on November 27 (v0.15.0, v0.15.1 and v0.15.3) as the team worked out how browsers block sound after a refresh. Some designs were replaced after release, such as the Village Hall 11 "Bonus Slots", which were swapped for fixed extra buildings in v0.8.0. Balancing remained hard: the README still lists the balance of walls and of the newer systems as first guesses, and the balance spreadsheet named in the charter is not in the repository, so the numbers were tuned by hand in the configuration file. Work prepared with a second AI tool had to be reviewed and partly reworked before it could ship in v0.15.0. Finally, the Phase 3 browser testing found a data-safety bug that the earlier releases had not caught: an unreadable save could be silently replaced.

<!-- pagebreak -->

## Future Improvements

The Backlog column of the Kanban board and the final sprint plan list the work that is still open:

- **Late-game design (BL-04):** decide whether Retry stays free and unlimited or a run gets lives, how difficulty keeps rising past Village Hall 11, what milestone rewards to give, and what players can spend Shakes on once every research tree is full.
- **Balance through playtesting (BL-02, BL-03):** wall costs, health and counts, and the numbers of the newer systems (levels 6 to 10, the day and night cycle, wave stars, research costs) are still first guesses and need structured playtesting.
- **One source of truth for balance (BL-05, BL-06):** bring the balance spreadsheet back into the repository, or update the configuration file's note that says it is generated from it, and move the last hidden spawn numbers into the configuration.
- **Stalled waves (BL-01):** Slingers that stop out of reach of every defense could stall a wave. A wave now enrages 90 seconds after its last enemy appears, so the problem is mitigated, but the design question is still open.
- **Code quality (BL-07):** rename internal names (gold, research points) to match what players see (Bitcoin, Shakes). This was left alone on purpose so that saves and the database stay untouched, and it needs careful migration. The largest screen files (2,857 and 2,359 lines) could also be split.
- **Save compatibility (BL-08):** older game versions cannot read the newest save format.
- **Testing and operations:** run the manual checklist on the live site and a real phone, check the one-device rule with two real devices, confirm the remaining v0.15.0 database updates on the live database, keep the "start fresh" backup online rather than on one device only, and upgrade the development image tool to clear its security advisory.

<!-- pagebreak -->

## Team Contributions

The roles below are the credits the team agreed on. Each member's description is their own paragraph, with only obvious slips fixed.

<!-- widths: 3,4,9 -->
| Member | Credited role | Contribution in their own words |
| --- | --- | --- |
| Brady Messick | Creator (concept, design and direction of the whole project); front-end and back-end design; building ideas; enemy ideas, with input from Robert; art, with Cole Martin | Owner of the Build Charter; compiled the six feature lists from the team's feedback, made the design decisions and directed the AI assistants that wrote the code. His own words are his reflection under Lessons Learned. |
| Robert | Gameplay ideas, playtesting and balancing | "My main role was helping playtest the game, coming up with gameplay ideas and characters and helping with balancing. I helped come up with ideas that would make the game fun for players. I also put in time testing the game and making sure it played well." |
| Cole Martin | Game art, sound effects, UI/UX | "I was in charge of the UI/UX for this project. This included designing the aesthetics and gameplay of the game. I designed and developed numerous aesthetic and 3D items in Nano Banana and GPT Image 2.5. I made sure that all of the items including the towers, characters and enemies were appropriate for and adhered to the Italian Brainrot theme, and that there was an overall uniform aesthetic. Furthermore, I analysed how these items would work within the game and how the player would engage with them. I aimed to design a game that was not only visually appealing but was also clear and fun to play and furthermore had aesthetics in line with our project theme." |
| Nathan DiCarlo | Testing and business analysis (Jira) | "The main thing I did was to test the game to make sure that no huge errors came up. I was also a business analyst, using Jira to help make a priority list of what needed to be done and to make a plan for each of our sprints." |
<!-- caption: Table 12. Team contributions. -->

**About the commit history.** `git shortlog -sn` lists all 71 commits under one GitHub account, Brady Messick's (bmessick102). The commit counts are therefore supporting evidence of the project's history only. They do not measure each member's work: art, sound, ideas, playtesting, balancing, testing and planning all reached the repository through that one account or were done outside it.

## Resources and Acknowledgements

The game's Credits tab lists these third-party resources:

- **Supercell:** inspiration for the game, and sound effects. The game shows Supercell's required notice: this content is unofficial and is not endorsed by Supercell (Supercell's Fan Content Policy).
- **Pixabay:** sound effects (pixabay.com).
- **ChatGPT:** AI-generated images.
- **Menu music:** "Bomboclat Wallahi" by TR3N TEN (produced by Tren Tenovic).
- **Da Baby Car voice line:** from "Suge" by DaBaby (2019).
- **Hatsune Queen voice effects:** Hatsune Miku (Crypton Future Media).
- **Font:** Lilita One by Juan Montoreano, under the SIL Open Font License.
- **Engine:** made with Phaser.

Development tools and services: Vite, Vitest, Supabase, GitHub and GitHub Pages, and Cloudflare Turnstile. AI tools used under Brady Messick's direction: Claude (Anthropic) and Codex (OpenAI) for development, ChatGPT image generation for images, and Nano Banana and GPT Image 2.5, which Cole Martin used for art.

## Appendix: Source Documents

Every number in this report comes from the repository, its git history or a test run. The supporting documents are in the project archive:

<!-- widths: 5,9 -->
| Document | Contents |
| --- | --- |
| docs/BUILD_CHARTER.md | The original requirements (November 10, 2026) |
| docs/phase3/MVP_BASELINE.md | What the first commit contained, and the scope comparison |
| docs/phase3/SPRINTS.md, FINAL_SPRINT.md | Sprint history and the final sprint plan |
| docs/phase3/USER_STORIES.md, KANBAN.md, kanban.csv | User stories with acceptance criteria, and the Kanban board |
| docs/phase3/TEST_SUMMARY.md, MANUAL_TEST_CHECKLIST.md | Test results and the team's manual checklist |
| docs/phase3/feature-lists/ | The six Fixes and Features lists |
| docs/presentation/ | The presentation deck (23 slides, no video) and, in build/, the script that builds it |
| trailer/ | The trailer's source project; the finished video is submitted as iBTD_Trailer.mp4 |
| CHANGELOG.md, README.md | Every release in detail; install, configuration and run instructions |
