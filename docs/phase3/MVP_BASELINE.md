# MVP baseline: what the first commit really contained

*Counted from the code at the first commit and at v0.15.3. Nothing was checked out in the working tree: the first commit was read with `git show` and `git archive` into a temporary folder.*

## Which commit is "the first commit"

`git rev-list --max-parents=0 HEAD` prints **two** root commits, both on November 12, 2026:

| Commit | Time | What it is |
| --- | --- | --- |
| `b8d949d` | 14:18 | "Initial commit": GitHub's own starter commit, one file (README.md). |
| `be87335` | 14:20 | "Italian Brainrot Tower Defense: accounts, villages, achievements, leaderboard": **404 files, 18,602 lines added.** This is the project's first real commit and the MVP baseline used everywhere in Phase 3. |

Two minutes later `2c9a43e` (serve from the `/BrainRot-Tower-Defense/` path) and `f0e743b` (merge of GitHub's initial commit) were added; neither changes the game.

## What the MVP contained (`be87335`)

- **Game:** a playable single-player base-builder tower defense (Phaser 3.90, Vite 7, Vitest 4), `package.json` version 0.1.0. The commit message describes only the online features; the code holds the whole game up to that point (the CHANGELOG's oldest entry is 0.2.0, "Online accounts").
- **Village Halls:** 10 levels, plus a level 0 ruin the game starts in (`CONFIG.townHall.levels` has 10 rows; `rules.maxTownHallLevel` is 10).
- **Building types (14 in `CONFIG`):** Village Hall, Bitcoin Mine, Bitcoin Storage, Villager House, Wall, and nine defenses and traps: Cannon, Locklair Tower (`archer`), Litman Mortar, Gandolf Tower (`wizard`), Firework Launcher, Diddypult (`catapult`), F.L.O.C.K Tower (`flock`), Tower of Rah (`ra`), Mousetrap. Twelve of the 14 have 10 levels; Tower of Rah has 8 and the Diddypult 6.
- **Enemy types (9):** Grunt (Tung Tung Tung Sahur), Slinger (Cappuccino Assasino), Bomber (Bombadillo Crocadillo), Tank (Tripi Tropi Tropi Tripa), Shark (Tralalero Tralala), Thief (Goyum Goblin), Breaker (Boneca Ambalabu), Balloon, Neegy.
- **Heroes:** none (the first hero, the Brisket King, arrived in v0.4.0).
- **Systems:** isometric map with pathfinding around walls, day/night cycle, waves, gnome villagers, a tutorial with a guide, edit mode (move and swap buildings), 25 achievements, six league badges (Bronze to WarLord), leaderboard, up to 5 villages per account, Supabase accounts with an offline fallback, save format version 3, music and sound effects, GitHub Pages deploy workflow that runs the tests first.
- **Tests:** 33 test files, **275 tests, all passing** (run in a scratch copy of the first commit with the repository's Vitest). 3,269 lines of test code.
- **Code size:** 11,977 lines of JavaScript under `src/`.
- **Not in it:** touch support (v0.4.0), RV Lab research (v0.3.0), heroes, merging, Shakes, village visits, patch notes window, the day/night free-running cycle as shipped later, the 40x40 and 52x52 maps (the first map is a 32 x 31 area).

## Comparison

"Charter" is `docs/BUILD_CHARTER.md` (November 10, 2026). "User's account" is what the creator told us: 5 Village Halls, 5 enemy types, 5 upgrade levels and a couple of buildings (stated by the creator, not verified here).

| Item | Charter | User's account | First commit (`be87335`) | v0.15.3 (`692547e`) |
| --- | --- | --- | --- | --- |
| Village Halls | 5 levels | 5 | **10** (+ a level 0 ruin) | **20** |
| Enemy types | 4 | 5 | **9** | **24** |
| Building types (all `CONFIG` building entries) | 7 | "a couple" | **14** | **24** (includes 3 hero altars) |
| Upgrade levels per building | 5 | 5 | **10** for most (Rah 8, Diddypult 6) | 10 for most; Storage 20, Shake Storage 16, hero altars 20, Village Hall 20, Fuel Station 8, RV Lab and DJ Babyface 5, Catapult 5 |
| Defenses and traps | 4 | not stated | 9 | 11 (adds Spear Thrower, KSI Tower), 10 of them mergeable |
| Heroes | 0 | not stated | 0 | **3** (Brisket King, Hatsune Queen, Locklair Mage) |
| Achievements | 0 (no accounts) | not stated | 25 | 29 |
| Online accounts, leaderboard | out of scope | not stated | yes (Supabase) | yes |
| Test files / tests | 9 required modules | not stated | 33 files / 275 tests | **85 files / 910 tests** |
| `src/` JavaScript lines | not applicable | not stated | 11,977 | 37,508 |
| Test code lines | not applicable | not stated | 3,269 | 14,038 |

## Where the numbers differ, plainly

1. **The creator's "5 Village Halls, 5 upgrade levels" matches the charter, not the first commit.** The first commit already had 10 Village Halls and 10 levels for most buildings. The five-level plan appears to be the charter's scope, which the first commit had already doubled.
2. **Enemy types:** the charter says 4 and the creator remembers 5; the first commit has 9.
3. **Buildings:** "a couple" understates it. The charter listed 7 building types; the first commit has 14, including walls, pathfinding and online accounts, which the charter placed out of scope (section 19).
4. **Five-picture art:** each building had 5 pictures in the first commit (one per 2 levels, `bld_<type>_lv1` to `lv5`). That may be the origin of "5 upgrade levels", but the levels themselves go to 10.
5. **The first commit already goes beyond the charter** on: online accounts, walls, pathfinding, music, a day/night cycle, gnome villagers and more enemy and defense types.
6. The charter named GitHub Projects as the task board; Nathan reports using Jira. The Jira board is not available (Phase 3 rebuilt the board from the repository).
7. The repository has **64 commits** from 2026-11-12 to 2026-11-27. The first real one holds the MVP; the CHANGELOG has 48 version sections (0.2.0 to 0.15.3) and there are no git tags.

## Commands used

```
git rev-list --max-parents=0 HEAD
git show --stat --format='%H %ad %s' be87335
git ls-tree -r --name-only be87335                 # files, test files
git archive be87335 | tar -x -C <scratch>/first    # temporary copy, outside the repository
git archive 692547e | tar -x -C <scratch>/head
node count.mjs <scratch>/first                     # imports src/config.js, counts townHall.levels,
node count.mjs <scratch>/head                      #   enemies, building entries and their levels, limits
node c2.mjs                                        # achievements count, merges, wave themes
find <dir>/src -name '*.js' | xargs cat | wc -l    # JavaScript lines (same for tests/)
node node_modules/vitest/vitest.mjs run            # first commit copy: 33 files, 275 tests passed
npm test                                           # HEAD: 85 files, 910 tests passed
git log --reverse --format='%h %ad %s' --date=iso  # sprint boundaries
```

All counting scripts and temporary copies live in the session's scratch folder, not in the repository. The first-commit test run used a link to the repository's `node_modules` (same Vitest 4.1.12 and Phaser 3.90.0 pins in both `package.json` files). Test runs are agent-run, not Nathan's manual testing.
