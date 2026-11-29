# Sprint history (reconstructed from the repository)

> **Reconstructed from the repository.** The team planned its priorities and sprints in Jira (Nathan DiCarlo, business analyst). That board is not available, so the sprints below are grouped after the fact from git history, CHANGELOG.md and the six feature lists in `docs/phase3/feature-lists/`. They were not time-boxed at the time: development ran fast, with several releases a day, so a "sprint" here is a group of releases, not a fixed number of days. Every date and time comes from the git commit log (author dates, as recorded).

Snapshot: after v0.15.3 (commit `692547e`, 2026-11-27 19:20). Board: [KANBAN.md](KANBAN.md). Stories: [USER_STORIES.md](USER_STORIES.md).

## Summary

| Sprint | Boundaries (first to last commit) | Releases | Commits | Feature list | Delivered |
| --- | --- | --- | --- | --- | --- |
| 1 (MVP) | Nov 12, 14:18 to 14:22 (`be87335` is the MVP) | first commit (package 0.1.0; CHANGELOG 0.2.0) | 4 (the MVP commit, GitHub's initial commit, a base-path fix, a merge) | before list 1 | The playable game: 10 Village Halls, 14 building types, 9 enemies, accounts, achievements, leaderboard, 275 tests |
| 2 | Nov 13, 18:12 to Nov 15, 01:59 | 0.3.0, 0.4.0, 0.4.1 | 3 | before list 1 | RV Lab and ability trees, free-running day/night, first hero, DJ Babyface, economy perks, touch support, new enemies, wave stars |
| 3 | Nov 20, 15:33 to 16:14 | 0.5.0, 0.5.1 | 2 | List 1 (37 items) | Fuel Station spells, ability hotbar, Spear Thrower, Burgers rework, full rebalance, shop and hero polish, safer accounts |
| 4 | Nov 21, 12:21 to 15:41 | 0.6.0 to 0.6.3 | 4 | List 2 (13 items) | KSI Tower, five enemies, Village Hall 11, What's New window, faster loading |
| 5 | Nov 21, 17:30 to 19:05 | 0.7.0, 0.7.1 | 2 | List 3 (7 items) | Visit other players' villages, five more enemies, wave redesign, tabbed patch notes |
| 6 | Nov 22, 15:23 to Nov 23, 02:10 | 0.8.0 to 0.8.12 | 15 | List 4 (28 items) | Second hero, defense merging and Mastery, Village Halls 12-15, 2x and 4x speed, per-village leaderboard, selling removed |
| 7 | Nov 23, 11:22 to Nov 24, 02:09 | 0.9.0 to 0.12.4 | 17 | List 5 (22 items) | New maps and entrances, wave difficulty by wave number, Village Halls 16-20, third hero, more merges, sharper graphics |
| 8 | Nov 24, 12:15 to 14:38 | 0.12.5 to 0.14.0 | 4 | List 6, items up to v0.14.0 | Entrances in turn, Storage Levels 1-20, Shakes economy, Heroes shop tab |
| Final | **Nov 25 to Dec 10, 2026** (due date) | 0.15.0 to 0.15.3 (shipped Nov 27, 18:39 to 19:20), then 0.15.4 and later | 13 so far (9 on Nov 25, 4 on Nov 27) | List 6, items from v0.15.0 | See below, plus the open Phase 3 work |

Totals: 64 commits (4 + 3 + 2 + 4 + 2 + 15 + 17 + 4 + 13). Sprints 1 to 8 end on November 24; the final sprint starts on November 25. There were no git tags, so releases are identified by the version in each commit message.

## Sprint 1: the MVP (November 12)

One commit, `be87335`, 14:20: 404 files, 18,602 lines. Contents are inventoried in [MVP_BASELINE.md](MVP_BASELINE.md). Two minutes later `2c9a43e` set the GitHub Pages path and `f0e743b` merged GitHub's one-file starter commit (README kept as ours).

## Sprint 2: v0.3.0 to v0.4.1 (November 13 to 15)

- `da0a2af` v0.3.0 (Nov 13): RV Lab and ability trees for every defense, free-running day/night with restless nights, Start Wave any time, 7 wall levels, a less cluttered village, Profile, layout editor hotbar, Turnstile sign-up check.
- `e245fd7` v0.4.0 and `0c0601a` v0.4.1 (Nov 15): Brisket King hero, DJ Babyface, 60 economy perks, touch support, Skibidi Toilet and Da Baby Car, wave stars, late-wave performance fix with a 400-enemy crowd cap.

## Sprint 3: v0.5.0 and v0.5.1 (November 20), feature list 1

37 items: Fuel Station and spells, ability hotbar, Spear Thrower, Burgers and the RV Lab rework, full rebalance, Diddypult as the final unlock, hero polish, uniform shop, wall upgrade-all, multiple users and villages, edge-case testing, version indicator. 33 completed and 4 completed with changes (feature list 1).

## Sprint 4: v0.6.0 to v0.6.3 (November 21), feature list 2

13 items: KSI Tower, John Pork, La Vaca Saturno, Rahhh Skeleton, Brr Brr Patapim, Big Yahu, Village Hall 11 shared limit (Bonus Slots version in 0.6.1, replaced by fixed unlocks in 0.8.0), wall row select, mobile Mortar fix, patch-notes window. 11 completed and 2 completed with changes.

## Sprint 5: v0.7.0 and v0.7.1 (November 21), feature list 3

7 items: visit other players' villages, Find Players and player cards, five new enemies, Patapim rework, themed waves, grouped and tabbed What's New. 6 completed and 1 completed with changes.

## Sprint 6: v0.8.0 to v0.8.12 (November 22 to 23), feature list 4

28 items: Hatsune Queen, defense merging and Mastery with eight merged forms by 0.8.12, Quandale Dingle, Grimace Golem, Village Halls 12-15, 2x and 4x speed, per-village leaderboard, selling removed, online safety, credits, bug fixes, deck updates. 26 completed and 2 completed with changes.

## Sprint 7: v0.9.0 to v0.12.4 (November 23 to 24), feature list 5

22 items: 40x40 then 52x52 forest-and-mountains map with 7 to 8 entrances, wave difficulty by wave number, enemies join at set waves, Village Halls 16-20, 10 wall levels, heroes to Level 20, Locklair Mage, Diddy Trebuchet and Great Pyramid of Rah merges, hero profile window, sharper graphics, new sounds. 22 completed.

## Sprint 8: v0.12.5 to v0.14.0 (November 24), feature list 6 (first part)

Entrances open one at a time, three fixes (Frequency Jam, 4x audio, black map edges), Storage Levels 1-20 and cheaper upgrades, Storage limits and dearer halls, Shakes (Shake Collector, Shake Storage, hall income), Heroes shop tab. 7 items completed in feature list 6.

## Final sprint: November 25 to December 10, 2026

**Boundaries.** Starts with the first commit of November 25 (`29c1358`, 16:09) and ends on the due date, December 10. **Code freeze:** v0.15.3, commit `692547e`, November 27, 19:20. Every later game change is a new patch (0.15.4 and up).

**Shipped (git history):**

| Commit | Date and time | What |
| --- | --- | --- |
| `29c1358`, `24ca94e`, `57fb62e`, `be749b4`, `6a4b765` | Nov 25, 16:09 to 16:32 | Viewport fitting, visit audio, leaderboard Hall levels, raid recovery, collection, visit inspection, larger touch controls (unreleased, later folded into 0.15.0) |
| `ca053fa`, `55ed482`, `ef61366`, `fdf6956` | Nov 25, 21:29 to 21:36 | New Shake Storage and Village Hall pictures, upgrade previews, layout tools, upgrade artwork screenshots (unreleased, later folded into 0.15.0) |
| `6432ed1` v0.15.0 | Nov 27, 18:39 | Upgrade and merge windows, per-village achievements, Edit Mode wall drawing, Collect All, Shake research and Mastery tiers 4 and 5, Bitcoin wording, upgrade effects, startup jingle, rebalance, viewport and visit-audio fixes. Database: run `migration-2026-11-25-village-achievements.sql` first |
| `ad838b8` v0.15.1 | Nov 27, 18:47 | Startup jingle no longer waits for a tap |
| `c268ff5` v0.15.2 | Nov 27, 19:02 | Fuel Station guide; guide sound without delay |
| `692547e` v0.15.3 | Nov 27, 19:20 | "Tap to start" back; connecting screen while the jingle plays |

The CHANGELOG records that 0.15.0 "folds in the never-released 0.15.0-0.17.3 work (Codex), reviewed and reworked".

**Goal.** A stable, demonstrable project: verify, fix only what matters, test, clean the repository, and finish the report, deck, trailer and submission ZIP. No new features beyond Brady's three requests for v0.15.4.

**Open work.** See [FINAL_SPRINT.md](FINAL_SPRINT.md) and the Final Sprint columns of [KANBAN.md](KANBAN.md).

## How the sprints were grouped, and what is not known

- Boundaries are the release commits and their timestamps. Feature-list boundaries are used where a list covers a release range.
- Sprint lengths were not planned in days; Sprints 3 to 5 each fit within one working day. Velocity and capacity were not recorded, so none is shown.
- Which items were planned in Jira, and in what order, is not recorded in the repository.
