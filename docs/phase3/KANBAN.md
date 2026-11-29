# Kanban board (reconstructed from the repository)

> **Reconstructed from the repository.** The team planned its priorities and sprints in Jira (Nathan DiCarlo, business analyst), but that board is not available. This board stands in for it. It is rebuilt from git history, CHANGELOG.md, the six feature lists and the code, and it was **not** kept at the time. Snapshot: November 29, 2026, after v0.15.10 (commit 4cd6196), the final trailer, the report and the deck. No dates, assignees or estimates are shown because none were recorded.

How to read it: every shipped card carries the tag **From original backlog** (the creator's statement that these features were always on the backlog; the repository cannot prove it) except Sprint 1, the first commit, which is the MVP. The "Retrospective" tag means the card was written after the work shipped. Open cards (Backlog and Final Sprint) are not retrospective.
The sprint boundaries are in [SPRINTS.md](SPRINTS.md); user stories with acceptance criteria are in [USER_STORIES.md](USER_STORIES.md); the final sprint plan is in [FINAL_SPRINT.md](FINAL_SPRINT.md). The same cards are in [kanban.csv](kanban.csv) (import into Trello, GitHub Projects or Jira) and drawn in [kanban-board.png](kanban-board.png).

Columns: 13. Cards: 123.

## Backlog (8)

| Id | Title | User story | Version | Sprint | Labels |
| --- | --- | --- | --- | --- | --- |
| BL-01 | Slingers can stall a wave (README open question 2) | As a player, I want a wave to end even when some enemies cannot be hit, so that I am never stuck. | - | Not scheduled | Known issue; Design question; Mitigated (stalled waves enrage after 90 s, README) |
| BL-02 | Wall balance is first guesses (README open question 4) | As a player, I want walls priced and sized fairly, so that defending with walls feels balanced. | - | Not scheduled | Balance; Needs playtesting |
| BL-03 | Balance of newer systems is first guesses (README open question 5) | As a player, I want costs, waves and research tuned by playtesting, so that progress feels fair. | - | Not scheduled | Balance; Needs playtesting |
| BL-04 | Late game: lives or free retry, escalation past Village Hall 11, milestone rewards, a Shake sink (README open question 10) | As a player, I want clear long-term goals after everything is built, so that the endless mode stays interesting. | - | Not scheduled | Future improvement; Design question |
| BL-05 | Balance sheet is not in the repository; the config.js header still says it is generated from it | As a developer, I want one source of truth for balance numbers, so that tuning does not mean hand-editing config.js. | - | Not scheduled | Technical debt |
| BL-06 | TODO(design): spawn jitter values not in the balance sheet (src/logic/enemies.js line 62) | As a developer, I want every tunable number in the config, so that nothing is hidden in code. | - | Not scheduled | Technical debt |
| BL-07 | Internal names still say gold, rp and researchPoints while players see Bitcoin and Shakes | As a developer, I want code names that match what players read, so that the code is easier to follow. | - | Not scheduled | Technical debt; Deliberate (saves and database untouched, CHANGELOG 0.14.0 and 0.15.0) |
| BL-08 | Older game versions cannot read the version 9 save format | As a player, I want saves to work on any version, so that I never lose a village. | - | Not scheduled | Known limitation (CHANGELOG 0.13.0) |

## Final Sprint: To Do (3)

| Id | Title | User story | Version | Sprint | Labels |
| --- | --- | --- | --- | --- | --- |
| FS-04 | Confirm the live database has the v0.15.0 migrations applied | As a player, I want my village achievements to save online, so that my progress is kept. | 0.15.x | Final Sprint | Phase 3; P1; achievements migration run by Brady (Nov 27); Halls 16-20 migration still to confirm |
| FS-05 | Demo path check on the live site (title, sign-in, build, upgrade, wave, hero, merge, save, visit) | As a presenter, I want the whole demo route to work on the live site, so that the demo does not fail in front of the class. | 0.15.x | Final Sprint | Phase 3; P1; Stability |
| FS-06 | Startup jingle and Tap to start check (changed three times on Nov 27) | As a player, I want the game to start cleanly on first load and on refresh, so that the first screen never hangs. | 0.15.x | Final Sprint | Phase 3; P1; Stability |

## Final Sprint: In Progress (1)

| Id | Title | User story | Version | Sprint | Labels |
| --- | --- | --- | --- | --- | --- |
| FS-14 | Final sprint plan, user stories and Kanban board (this document set) | As a team, I want the process evidence rebuilt from the repository, so that the report and deck can show it. | - | Final Sprint | Phase 3; Documentation |

## Final Sprint: Testing (2)

| Id | Title | User story | Version | Sprint | Labels |
| --- | --- | --- | --- | --- | --- |
| FS-08 | Repository cleanup and README setup instructions | As a grader, I want to install and run the project from the README alone, so that I can evaluate it. | - | Final Sprint | Phase 3; Documentation; Done (agent-run): README quick start, secrets scan, clean-copy install, test and build verified; see CLEANUP_REPORT.md |
| FS-18 | One device at a time per account (newest login wins) | As a player, I want my account open on only one device at a time, so that two devices never overwrite my village. | 0.15.4 | Final Sprint | Phase 3; Brady request; New feature; Database migration 2026-11-28-single-session to run after deploy; Done in v0.15.4 (agent-run checks) |

## Done - Final Sprint (40)

| Id | Title | User story | Version | Sprint | Labels |
| --- | --- | --- | --- | --- | --- |
| FS-12 | Final project ZIP (submission/iBTD_Final_Project.zip, 1,738 MB, built from the final commit of main with the full .git history) | As a grader, I want one ZIP with source, docs, configuration and history, so that I can review everything. | - | Final Sprint | Phase 3; Submission |
| FS-23 | Fix: an unreadable village save opened a fresh village with no message | As a player, I want to be told when my saved village cannot be read and keep a backup, so that I never silently lose a village. | 0.15.5 | Final Sprint | Phase 3; Testing; Found by the testing workstream (agent-run); Bug fix; Fixed in v0.15.5: the save is kept and never replaced without Start Fresh (asked twice), a game-styled window explains it; agent-run: unit tests for each of the 7 corrupt forms, browser check of each form |
| FS-01 | Animated dots on the connecting screen | As a player, I want the "Connecting..." message to animate its dots, so that I can tell the game is still working while it waits. | 0.15.4 | Final Sprint | Phase 3; Brady request; P1; Change; Done in v0.15.4 (agent-run checks); Verified again by agent 7 (agent-run, local backend, screenshots checked) |
| FS-03 | Hero altars too big and off-center in the upgrade window | As a player, I want each hero altar centered on the grass tile at a sensible size in the upgrade window, so that the preview matches how it looks in my village. | 0.15.4 | Final Sprint | Phase 3; Brady request; P1; Bug fix; Done in v0.15.4 (agent-run checks); Verified again by agent 7 (agent-run, local backend, screenshots checked) |
| FS-16 | RV Lab locked-path note overflows the perk card | As a player, I want every RV Lab perk card to fit its text, so that I can read why a perk is locked and what it needs. | 0.15.4 | Final Sprint | Phase 3; Brady request; P1; Bug fix; Done in v0.15.4 (agent-run checks); Verified again by agent 7 (agent-run, local backend, screenshots checked) |
| FS-02 | Edit Mode controls in one straight line | As a player, I want the Edit Mode controls in one tidy row above the building bar, so that I can reach every control without hunting for it. | 0.15.4 | Final Sprint | Phase 3; Brady request; P1; Change; Done in v0.15.4 (agent-run checks); Verified again in the testing workstream (agent-run, local backend, screenshot checked) |
| FS-07 | In-game credit for Robert: Gameplay ideas, playtesting and balancing | As a team member, I want my credit to say what I did, so that the Credits tab is accurate. | 0.15.4 | Final Sprint | Phase 3; P2; Change; Done in v0.15.4 (agent-run checks); Verified again in the testing workstream (agent-run, local backend, screenshot checked) |
| FS-15 | Final regression testing and the manual test checklist (Nathan) | As a player, I want the game tested end to end before release, so that major bugs are found first. | 0.15.4 | Final Sprint | Phase 3; Testing; agent-run: npm test 85 files, 916 tests, all passing on v0.15.4 and 86 files, 930 tests, all passing on v0.15.5; build succeeds; browser walkthroughs and edge cases run (docs/phase3/TEST_SUMMARY.md); the manual checklist (docs/phase3/MANUAL_TEST_CHECKLIST.md) is with the team, to be run |
| FS-17 | Info panel matches the upgrade window | As a player, I want a building's Info panel to look like the upgrade window, so that the game's windows feel uniform. | 0.15.4 | Final Sprint | Phase 3; Brady request; P1; Change; Done in v0.15.4 (agent-run checks); Verified again in the testing workstream (agent-run, local backend, screenshot checked) |
| FS-19 | "Opened on another device" message in the game's window style | As a player, I want the "opened on another device" message to look like the game, so that it reads as part of it. | 0.15.4 | Final Sprint | Phase 3; Brady request; Change; Done in v0.15.4 (agent-run checks); Verified again in the testing workstream (agent-run, local backend, screenshot checked) |
| FS-20 | "Turn your phone sideways" screen in the game's style | As a phone player, I want the "turn your phone" screen to look like the game, so that the first thing I see matches it. | 0.15.4 | Final Sprint | Phase 3; Brady request; Change; Done in v0.15.4 (agent-run checks); Verified again in the testing workstream (agent-run, local backend, screenshot checked) |
| FS-21 | Buy buttons green only when affordable | As a player, I want buy buttons to show at a glance whether I can afford them, so that I do not tap a green button I cannot pay for. | 0.15.4 | Final Sprint | Phase 3; Brady request; Change; Done in v0.15.4 (agent-run checks); Verified again in the testing workstream (agent-run, local backend, screenshot checked) |
| F-01 | Upgrade window with next-level preview | As a player, I want to see what an upgrade gives before I pay, so that I spend wisely. | 0.15.0 | Final Sprint | From original backlog; Feature; Retrospective |
| F-02 | Merge window and per-village achievements | As a player, I want a merge preview and achievements for each village. | 0.15.0 | Final Sprint | From original backlog; Feature; Retrospective |
| F-03 | Edit Mode wall drawing and Collect All | As a player, I want to draw walls by dragging and collect from every mine with one tap. | 0.15.0 | Final Sprint | From original backlog; Feature; Retrospective |
| F-04 | Shake research, 5 Mastery tiers, visit range circles | As a player, I want deeper late-game research and more detail when visiting. | 0.15.0 | Final Sprint | From original backlog; Feature; Retrospective |
| F-05 | Gold is now Bitcoin; prices with icons; upgrade effects | As a player, I want clear prices and a sparkle when things level up. | 0.15.0 | Final Sprint | From original backlog; Change; Retrospective |
| F-06 | Shake economy rebalance; hero recovery at 2x and 4x | As a player, I want Shakes earned faster and heroes to rest consistently. | 0.15.0 | Final Sprint | From original backlog; Balance; Retrospective |
| F-07 | Viewport, visit audio and leaderboard fixes | As a phone player, I want the screen to fit and visits to have sound. | 0.15.0 | Final Sprint | From original backlog; Fix; Retrospective |
| F-08 | Startup jingle (and its follow-ups 0.15.1 and 0.15.3) | As a player, I want a startup jingle that works whether or not my browser allows sound. | 0.15.0, 0.15.1, 0.15.3 | Final Sprint | From original backlog; Change; Retrospective |
| F-09 | Fuel Station guide and guide sound fix | As a new player, I want a step-by-step Fuel Station guide, so that I learn spells. | 0.15.2 | Final Sprint | From original backlog; Feature; Retrospective |
| FS-22 | Flaky session test: timeouts under load (tests/session.test.js) | As a developer, I want the test suite to pass reliably on a busy machine, so that a red run always means a real problem. | tests only | Final Sprint | Phase 3; Testing; Bug fix (test); no game change, no version bump; test limit raised to 30 s |
| FS-24 | Animated dots on every waiting message | As a player, I want every "please wait" message to show moving dots, so that I can tell the game is still working. | 0.15.5 | Final Sprint | Phase 3; Brady request; Change; Done in v0.15.5 (one shared helper, src/objects/waitingDots.js; agent-run: unit test, title screen Opening and Loading village dots in screenshots) |
| FS-25 | Buy buttons light grey (not dark) when short | As a player, I want a button I cannot afford yet to look like the upgrade window's, so that the game's buttons are consistent. | 0.15.5 | Final Sprint | Phase 3; Brady request; Change; Done in v0.15.5 (COLORS.buttonDisabled; agent-run: desktop and phone screenshots, hover still lightens) |
| FS-26 | Pause menu: "Save and Quit" | As a player, I want the quit button to say that it saves, so that I know my village is kept. | 0.15.5 | Final Sprint | Phase 3; Brady request; Change; Done in v0.15.5 (Game Over keeps "Quit to Title": it does not save); agent-run: desktop and phone screenshots |
| FS-27 | In-game credits for Brady (creator) and Nathan (testing and business analysis) | As a team member, I want my credit to say what I did, so that the Credits tab is accurate. | 0.15.5 | Final Sprint | Phase 3; Brady decision; Change; Done in v0.15.5 (agent-run: Credits tab screenshot) |
| FS-28 | One device at a time also for making and deleting villages | As a player, I want a device my account moved away from to be unable to make or delete villages, so that an old device can never change my village list. | 0.15.5 | Final Sprint | Phase 3; Bug fix (FS-18 gap); Done in v0.15.5; Database migration 2026-11-29-single-session-villages to run after deploy; agent-run: unit tests, the SQL in PGlite (run twice); not checked against the live database |
| FS-29 | Shake production and storage +30% | As a player, I want Shake Collectors and Shake Storages to give more, so that I can afford Shake upgrades sooner. | 0.15.6 | Final Sprint | Phase 3; Brady request; Balance; Done in v0.15.6 (Collector production and stock, Storage capacity x1.3 at every level; agent-run: npm test, Info and upgrade-window screenshots) |
| FS-30 | Fix: visited village name showed the owner twice | As a player visiting a village, I want its title to name the owner once, so that it reads correctly. | 0.15.7 | Final Sprint | Phase 3; Bug fix; found by the deck workstream ("BrainrotBoss’s BrainrotBoss’s Villa"); Done in v0.15.7 (ownedVillageName; agent-run: unit test, visit titles checked in a browser) |
| FS-31 | Collecting into a full storage: message, invalid sound, Collect All greyed | As a player, I want to be told when my Bitcoin or Shake storage is full when I tap a mine, so that I know why nothing was collected. | 0.15.7 | Final Sprint | Phase 3; Brady request; Change; Done in v0.15.7 (agent-run: unit tests, browser screenshots of both building types) |
| FS-32 | Fix: a long username got a cut-off first village name | As a new player with a long username, I want my first village to be offered a whole name, so that it never reads "BrainrotBoss’s Villa". | 0.15.8 | Final Sprint | Phase 3; Bug fix; Done in v0.15.8 (defaultVillageName: "Home Village" when "<name>’s Village" won’t fit; agent-run: unit tests, prefill checked in a browser) |
| FS-33 | New sound for the Hatsune Queen’s Encore Cloak | As a player, I want the Queen’s Encore Cloak to have its own sound, so that her ability feels like hers. | 0.15.8 | Final Sprint | Phase 3; Brady request (sound supplied by Brady); Change; Done in v0.15.8 (sfx_queen_encore, was the Invisibility spell’s sound; agent-run: unit test, sound key logged in a muted browser) |
| FS-34 | New startup jingle (Intro jingle V2) | As a player, I want a clearer startup jingle that plays to its end, so that the game starts well. | 0.15.8 | Final Sprint | Phase 3; Brady request (jingle supplied by Brady); Change; Done in v0.15.8 (copied as supplied, 4.0 s; agent-run: play and end events and scene changes logged) |
| FS-35 | Special enemy abilities in How to Play | As a player, I want each special enemy’s ability shown with a name, an icon and what it does, so that I know how to counter it. | 0.15.8 | Final Sprint | Phase 3; Brady request; Change; Done in v0.15.8 (16 enemies, numbers from the config, drawn like merged abilities; icons still to come from Brady, the enemy picture stands in; agent-run: unit tests, every page screenshot) |
| FS-36 | New ability icons for enemies and heroes | As a player, I want every enemy ability and hero ability to have its own clear icon, so that I can tell them apart at a glance. | 0.15.9 | Final Sprint | Phase 3; Brady request (art by Brady); Change; Done in v0.15.9 (16 enemy ability icons, new Feast, Encore, Aegis and beat icons; agent-run: unit test, How to Play pages, hotbar and ready icons in a wave) |
| FS-37 | Arcane Aegis ready icon over the Locklair Mage | As a player, I want to see over the Locklair Mage when Arcane Aegis is ready, like the other heroes, so that I know when to use it. | 0.15.10 | Final Sprint | Phase 3; Brady request; Change; Done in v0.15.10 (same set-up and bob as the King’s and Queen’s icons; agent-run: ready, during Aegis, used and asleep checked in a browser) |
| FS-09 | Final project report (PDF and DOCX) | As a grader, I want a report covering overview, features, sprint review, testing, process, lessons and future work. | - | Final Sprint | Phase 3; Documentation; Done (agent-run, Nov 29): source docs/phase3/report/iBTD_Final_Report.md and build-report.js, output submission/iBTD_Final_Report.docx and .pdf (23 pages), brought up to v0.15.10 (commits, releases, tests, the final-sprint release table), title page "Created by Tung Tung Tung Team" with the team logo, every PDF page checked as an image; the team reads it before submitting |
| FS-10 | Final presentation deck | As the class, I want a demo-heavy presentation, so that I can see the project working. | - | Final Sprint | Phase 3; Documentation; Done (agent-run, Nov 29): docs/presentation/Italian_Brainrot_TD_v0.15.10.pptx (19 MB), 23 slides from the v0.9.2 deck's theme, numbers at v0.15.10, "Created by Tung Tung Tung Team" and the team logo on the title slide, no video (the trailer is played separately from YouTube), speaker notes on every slide, every slide rendered and checked, QR code decodes; copy in submission/; build script in docs/presentation/build/; old decks v0.5.0 and v0.9.2 removed (in git history); the team reviews it and decides the presenter split |
| FS-11 | Trailer | As a viewer, I want a short trailer, so that I see the game at a glance. | - | Final Sprint | Phase 3; Documentation; Done (agent-run, Nov 29) after Brady approved the v2 preview with two changes (a 1-second team-logo card and the logo over the opening, a steady music level with balanced effects, the Da Baby Car line cut on its last bass hit): trailer/out/iBTD_Trailer.mp4 (90.1 s, 1920x1080, 60 fps, H.264, AAC 320 kbps), copied to submission/; checked (format, peak, frames from every scene, QR decodes); played separately from YouTube, not embedded in the deck (submission/iBTD_Trailer.mp4 is the offline backup); the team watches it |
| FS-13 | Demo checklist and rehearsal (live demo on the Kebahon account) | As a presenter, I want a rehearsed script and a backup plan, so that a network problem does not stop the demo. | - | Final Sprint | Phase 3; Documentation; Done (agent-run, Nov 29): docs/phase3/DEMO_CHECKLIST.md for v0.15.10 (pre-demo setup, the demo script matching the deck's Live demo slide plus playing the trailer from YouTube before the deck, backup plan, rehearsal checklist); the rehearsal itself is the team's to run |

## Done - Sprint 8 (6)

| Id | Title | User story | Version | Sprint | Labels |
| --- | --- | --- | --- | --- | --- |
| S8-01 | Wave entrances open one at a time | As a player, I want many-sided waves to start in turn, so that they are fair. | 0.12.5 | Sprint 8 | From original backlog; Change; Retrospective |
| S8-02 | Fixes: Frequency Jam stuck enemy, sound at 4x, black map edges | As a player, I want waves to end and sound to work at 4x. | 0.12.5 | Sprint 8 | From original backlog; Fix; Retrospective |
| S8-03 | Storage Levels 1-20 and cheaper upgrades | As a player, I want a storage that grows with my hall. | 0.13.0 | Sprint 8 | From original backlog; Feature; Retrospective |
| S8-04 | Storage limits and Village Hall prices | As a player, I want Village Hall costs to fit what I can store. | 0.13.1 | Sprint 8 | From original backlog; Balance; Retrospective |
| S8-05 | Shakes: Shake Collector, Shake Storage, hall income | As a player, I want a research currency I produce and store. | 0.14.0 | Sprint 8 | From original backlog; Feature; Retrospective |
| S8-06 | Heroes tab in the shop | As a player, I want heroes in their own tab. | 0.14.0 | Sprint 8 | From original backlog; Change; Retrospective |

## Done - Sprint 7 (9)

| Id | Title | User story | Version | Sprint | Labels |
| --- | --- | --- | --- | --- | --- |
| S7-01 | New forest-and-mountains map with 7-8 entrances | As a player, I want a new map and enemy entrances, so that attacks come from many sides. | 0.9.0-0.9.2 | Sprint 7 | From original backlog; Feature; Retrospective |
| S7-02 | Wave difficulty follows the wave number; enemies join at set waves | As a player, I want difficulty to depend on how far I get, so that waves are fair at any Village Hall. | 0.10.0 | Sprint 7 | From original backlog; Change; Retrospective |
| S7-03 | Village Halls 16-20 and 10 wall levels | As a player, I want more top-end progression. | 0.11.0 | Sprint 7 | From original backlog; Feature; Retrospective |
| S7-04 | Heroes to Level 20 | As a player, I want my heroes to keep growing. | 0.10.1, 0.11.0 | Sprint 7 | From original backlog; Change; Retrospective |
| S7-05 | Hero: the Locklair Mage | As a player, I want a third hero who heals and shields buildings. | 0.12.0-0.12.2 | Sprint 7 | From original backlog; Feature; Retrospective |
| S7-06 | More merges: Diddy Trebuchet and Great Pyramid of Rah | As a player, I want every mergeable defense to have a merged form. | 0.9.1, 0.10.2 | Sprint 7 | From original backlog; Feature; Retrospective |
| S7-07 | Sharper graphics and a full-detail map; Mastery column for every merge | As a player, I want a crisp picture and to see every Mastery path. | 0.9.3 | Sprint 7 | From original backlog; Change; Retrospective |
| S7-08 | Hero profile window; new sounds and ability icons | As a player, I want to read about each hero before buying. | 0.12.1-0.12.4 | Sprint 7 | From original backlog; Change; Retrospective |
| S7-09 | More defenses at Village Halls 11-15 | As a player, I want higher halls to unlock more defenses. | 0.10.1 | Sprint 7 | From original backlog; Balance; Retrospective |

## Done - Sprint 6 (10)

| Id | Title | User story | Version | Sprint | Labels |
| --- | --- | --- | --- | --- | --- |
| S6-01 | Hero: the Hatsune Queen | As a player, I want a second hero with a ranged style, so that I can field two heroes. | 0.8.0 | Sprint 6 | From original backlog; Feature; Retrospective |
| S6-02 | Defense merging and Mastery | As a player, I want to merge two max-level defenses into a stronger one, so that I have a late-game goal. | 0.8.0-0.8.12 | Sprint 6 | From original backlog; Feature; Retrospective |
| S6-03 | Quandale Dingle and Grimace Golem enemies | As a player, I want two new enemies with special moves. | 0.8.0 | Sprint 6 | From original backlog; Feature; Retrospective |
| S6-04 | Village Halls 12-15 | As a player, I want more Village Hall levels, so that I can keep growing. | 0.8.0 | Sprint 6 | From original backlog; Feature; Retrospective |
| S6-05 | 2x and 4x wave speed | As a player, I want faster waves, so that I save time. | 0.8.0, 0.8.9 | Sprint 6 | From original backlog; Feature; Retrospective |
| S6-06 | Per-village leaderboard; Profile buttons on lists | As a player, I want each village ranked, so that I can compete per village. | 0.8.0 | Sprint 6 | From original backlog; Feature; Retrospective |
| S6-07 | Selling removed | As a player, I want buildings I place to stay, so that I plan my layout (creator decision). | 0.8.0 | Sprint 6 | From original backlog; Change; Retrospective |
| S6-08 | Online safety: spam guards, paging, crash window, friendly server errors | As a player, I want the online parts to fail gracefully. | 0.8.3-0.8.4 | Sprint 6 | From original backlog; Change; Retrospective |
| S6-09 | Credits sections and creator credit; achievement sounds; new app icon | As a team, I want credits to be accurate. | 0.8.1-0.8.3 | Sprint 6 | From original backlog; Change; Retrospective |
| S6-10 | Bug fixes: placeholder blocks, volume at 0, hero health bar, visit problems, shot muzzles | As a player, I want the game to look and sound right. | 0.8.0-0.8.7 | Sprint 6 | From original backlog; Fix; Retrospective |

## Done - Sprint 5 (4)

| Id | Title | User story | Version | Sprint | Labels |
| --- | --- | --- | --- | --- | --- |
| S5-01 | Visit other players villages; Find Players; player cards | As a player, I want to look at other players villages, so that I get ideas and compare. | 0.7.0 | Sprint 5 | From original backlog; Feature; Retrospective |
| S5-02 | Five more enemies and the Patapim rework | As a player, I want new enemies (Bicus, Bombombini, Lirili, Chimpanzini, Frigo Camillo), so that waves keep changing. | 0.7.0 | Sprint 5 | From original backlog; Feature; Retrospective |
| S5-03 | Wave redesign: themed waves | As a player, I want themed waves, so that each wave has a clear character. | 0.7.0 | Sprint 5 | From original backlog; Change; Retrospective |
| S5-04 | Grouped What is New with tabs; Visit buttons; voice lines | As a player, I want clear patch notes and easier visiting. | 0.7.0-0.7.1 | Sprint 5 | From original backlog; Change; Retrospective |

## Done - Sprint 4 (6)

| Id | Title | User story | Version | Sprint | Labels |
| --- | --- | --- | --- | --- | --- |
| S4-01 | KSI Tower | As a player, I want a freezing defense, so that I can slow big waves. | 0.6.0 | Sprint 4 | From original backlog; Feature; Retrospective |
| S4-02 | New enemies: John Pork, La Vaca Saturno, Rahhh Skeleton, Brr Brr Patapim, Big Yahu | As a player, I want five new enemies, so that waves have more variety. | 0.6.0 | Sprint 4 | From original backlog; Feature; Retrospective |
| S4-03 | Village Hall 11 shared building limit (Bonus Slots in 0.6.1, replaced in 0.8.0) | As a player, I want a bigger top-level reward, so that Village Hall 11 matters. | 0.6.0-0.6.3 | Sprint 4 | From original backlog; Feature; Retrospective |
| S4-04 | Select a full row of walls in edit mode | As a player, I want to move a whole wall row at once. | 0.6.0 | Sprint 4 | From original backlog; Feature; Retrospective |
| S4-05 | Version number and What is New window | As a player, I want to see what changed, so that I notice new features. | 0.6.0 | Sprint 4 | From original backlog; Feature; Retrospective |
| S4-06 | Faster loading and phone memory; mobile Mortar fix | As a phone player, I want the game to load fast, so that I can start playing sooner. | 0.6.0-0.6.2 | Sprint 4 | From original backlog; Fix; Retrospective |

## Done - Sprint 3 (8)

| Id | Title | User story | Version | Sprint | Labels |
| --- | --- | --- | --- | --- | --- |
| S3-01 | Fuel Station, spells and the ability hotbar | As a player, I want to brew and cast spells from a hotbar, so that I can act during a wave. | 0.5.0 | Sprint 3 | From original backlog; Feature; Retrospective |
| S3-02 | Burgers (research points) rework and more ways to spend them | As a player, I want one research currency with clear uses, so that I know what to save for. | 0.5.0 | Sprint 3 | From original backlog; Change; Retrospective |
| S3-03 | Spear Thrower defense | As a player, I want a new defense, so that I can try a new playstyle. | 0.5.0 | Sprint 3 | From original backlog; Feature; Retrospective |
| S3-04 | Brisket King polish (bar, pose, knockout, ability button) | As a player, I want my hero to read clearly, so that I can tell his state at a glance. | 0.5.0 | Sprint 3 | From original backlog; Change; Retrospective |
| S3-05 | Uniform shop tiles, shop pages and top bar alignment | As a player, I want a tidy shop, so that I can find buildings quickly. | 0.5.0 | Sprint 3 | From original backlog; Change; Retrospective |
| S3-06 | Full rebalance of buildings and enemies; Diddypult final unlock | As a player, I want fair numbers, so that progress feels balanced. | 0.5.0 | Sprint 3 | From original backlog; Change; Retrospective |
| S3-07 | Walls upgrade all at once; fog only where enemies enter; range drawn above buildings | As a player, I want less clicking and clearer visuals. | 0.5.0 | Sprint 3 | From original backlog; Change; Retrospective |
| S3-08 | Multiple users and villages hardened; edge-case testing; version label | As a player, I want accounts to be safe, so that villages are never mixed up. | 0.5.0-0.5.1 | Sprint 3 | From original backlog; Task; Retrospective |

## Done - Sprint 2 (12)

| Id | Title | User story | Version | Sprint | Labels |
| --- | --- | --- | --- | --- | --- |
| S2-01 | RV Lab and ability trees for every defense | As a player, I want to research perks for my defenses, so that I can specialize them. | 0.3.0 | Sprint 2 | From original backlog; Feature; Retrospective |
| S2-02 | Day/night runs on its own; Start Wave any time; restless nights | As a player, I want to choose when to start a wave, so that I control the pace. | 0.3.0 | Sprint 2 | From original backlog; Change; Retrospective |
| S2-03 | Seven wall levels and cheaper walls | As a player, I want stronger, cheaper walls, so that I can build bigger fences. | 0.3.0 | Sprint 2 | From original backlog; Change; Retrospective |
| S2-04 | A less cluttered village (hover, see-through, chips) | As a player, I want to click the building I mean, so that tall buildings do not get in the way. | 0.3.0 | Sprint 2 | From original backlog; Change; Retrospective |
| S2-05 | Profile, layout editor hotbar, sign-up check, restructured How to Play | As a player, I want a profile and a layout editor, so that I can see my stats and rearrange fast. | 0.3.0 | Sprint 2 | From original backlog; Feature; Retrospective |
| S2-06 | Hero: the Brisket King | As a player, I want a hero that fights beside my defenses, so that I have an active ally. | 0.4.0 | Sprint 2 | From original backlog; Feature; Retrospective |
| S2-07 | DJ Babyface building | As a player, I want a booth that boosts my defenses, so that I can time a big push. | 0.4.0 | Sprint 2 | From original backlog; Feature; Retrospective |
| S2-08 | Economy perk trees (60 perks) | As a player, I want perks for mines, storage and houses, so that my economy can grow in different ways. | 0.4.0 | Sprint 2 | From original backlog; Feature; Retrospective |
| S2-09 | Touch support for phones and tablets | As a player, I want to play on my phone, so that I am not tied to a desktop. | 0.4.0 | Sprint 2 | From original backlog; Feature; Retrospective |
| S2-10 | New enemies: Skibidi Toilet and Da Baby Car boss | As a player, I want new threats, so that late waves surprise me. | 0.4.0 | Sprint 2 | From original backlog; Feature; Retrospective |
| S2-11 | Late-wave performance fix and a 400-enemy crowd cap | As a player, I want late waves to stay smooth, so that the game does not freeze. | 0.4.0 | Sprint 2 | From original backlog; Fix; Retrospective |
| S2-12 | Wave stars, first-time tips and enemy level badges | As a player, I want a rating for each wave and tips on new things, so that I learn and feel progress. | 0.4.0 | Sprint 2 | From original backlog; Feature; Retrospective |

## Done - Sprint 1 (MVP) (14)

| Id | Title | User story | Version | Sprint | Labels |
| --- | --- | --- | --- | --- | --- |
| S1-01 | Village Hall with 10 levels, starting as a ruin | As a player, I want to rebuild my ruined Village Hall and upgrade it, so that I unlock more buildings. | first commit | Sprint 1 (MVP) | Feature; Retrospective |
| S1-02 | Bitcoin Mines, Storage and collecting | As a player, I want mines that fill and storage that holds my Bitcoin, so that I can fund my base. | first commit | Sprint 1 (MVP) | Feature; Retrospective |
| S1-03 | Nine defense and trap types, up to 10 levels each | As a player, I want a range of defenses and traps, so that I can build different strategies. | first commit | Sprint 1 (MVP) | Feature; Retrospective |
| S1-04 | Walls with pathfinding | As a player, I want walls that enemies must break or walk around, so that layout matters. | first commit | Sprint 1 (MVP) | Feature; Retrospective |
| S1-05 | Nine enemy types | As a player, I want different enemies that attack in different ways, so that waves stay varied. | first commit | Sprint 1 (MVP) | Feature; Retrospective |
| S1-06 | Waves and a day/night cycle | As a player, I want a wave to attack at night, so that I must prepare my defenses. | first commit | Sprint 1 (MVP) | Feature; Retrospective |
| S1-07 | Villager houses and gnome workers | As a player, I want gnomes that mine and repair, so that my village feels alive. | first commit | Sprint 1 (MVP) | Feature; Retrospective |
| S1-08 | Tutorial with a guide character | As a new player, I want a guided first game, so that I learn the loop. | first commit | Sprint 1 (MVP) | Feature; Retrospective |
| S1-09 | Edit mode: move and swap buildings | As a player, I want to rearrange my base, so that I can improve my layout. | first commit | Sprint 1 (MVP) | Feature; Retrospective |
| S1-10 | Online accounts and up to 5 villages | As a player, I want to sign in and keep several villages, so that my progress follows me. | first commit | Sprint 1 (MVP) | Feature; Retrospective |
| S1-11 | 25 achievements with Bitcoin rewards | As a player, I want achievements to claim, so that I have goals. | first commit | Sprint 1 (MVP) | Feature; Retrospective |
| S1-12 | Leaderboard and leagues | As a player, I want a leaderboard by furthest wave with league badges, so that I can compare with others. | first commit | Sprint 1 (MVP) | Feature; Retrospective |
| S1-13 | Saves with an offline fallback | As a player, I want my game saved online and on my device, so that I do not lose progress. | first commit | Sprint 1 (MVP) | Feature; Retrospective |
| S1-14 | Music, sound and automated deploy | As a player, I want music and sound effects, and a site that updates when code is pushed. | first commit | Sprint 1 (MVP) | Task; Retrospective |

