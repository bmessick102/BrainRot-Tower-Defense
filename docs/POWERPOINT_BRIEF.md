# The final presentation deck (v0.15.10)

This file describes the deck for the CSC 3070 final presentation: what is on each slide, where every number comes from,
how the deck was made and how to rebuild it, and how to embed the trailer. The deck itself is
`docs/presentation/Italian_Brainrot_TD_v0.15.10.pptx` (a copy goes in `submission/`), with the trailer embedded on slide 2.
The scripts that build it are in [docs/presentation/build/](presentation/build/README.md). Older decks (v0.5.0 to v0.9.2)
are in git history only; the v0.15.6 draft of this deck was replaced before it was ever committed.

## Ground rules for anyone editing it

- **Facts only.** Every number and claim on a slide comes from the repository, git history, a test run or the team's
  decisions in the Phase 3 documents. If something can't be checked, leave it out.
- **No date, time of day or total length anywhere** (slides, notes, screenshots). The presentation date and slot are
  not part of the deck.
- **Credits:** "Created by Tung Tung Tung Team" with the team logo on the title slide (Brady's decision; it replaced
  "Created by Brady Messick"); "Front-end and back-end design by Brady Messick" on the
  tech stack slide and Brady's slide; "Building ideas by Brady Messick" where buildings are shown; "Enemy ideas by Brady
  Messick, with input from Robert" where enemies are shown; art by Brady Messick and Cole Martin; the AI assistant
  (Claude) worked under Brady's direction. Roles: Brady Messick, creator (concept and design); Robert, gameplay ideas,
  playtesting and balancing; Cole Martin, game art, sound effects, UI/UX; Nathan DiCarlo, testing and business analysis.
- **Process material is reconstructed.** User stories, the sprints and the Kanban board were rebuilt from the repository;
  the team planned in Jira (Nathan), which is not available. Every slide that shows them says so.
- **Manual testing:** the 130-case checklist is the team's to run; nothing on the slides presents agent-run checks as the
  team's. Agent-run work is labeled agent-run.
- Plain, professional English; no file names, config keys or code terms on the slides. Speaker notes on every slide,
  written by section with no presenter names (the team decides who presents what; every member presents).
- No email address in any screenshot or note.

## Slide by slide

Section marker: content slides carry the old deck's gold "stage" pill at the top right, now naming the course section
(Overview, Scope, Tech Stack, Live Demo, Process, Team, Lessons, Future), with one dot per section filled up to the
current one.

| No. | Title | What is on it | Numbers and their sources |
| --- | --- | --- | --- |
| 1 | Title | Game logo over the title art, tagline "Memes are coming for your village.", the Tung Tung Tung Team logo on a dark gold-rimmed card beside "Created by Tung Tung Tung Team", "CSC 3070 Software Engineering" and the four team names (the logo and the three lines are centered as one group between the two cut-outs). | Logo: `docs/branding/Tung_Tung_Tung_Team_Logo.png` (white lettering with black outlines, hence the dark card). |
| 2 | Trailer | The trailer, embedded in the 16:9 gold frame (shape `TrailerScreen`, video shape `Trailer video`), with a poster frame from 8 s in (the enemy crowd on the title art). It plays on click. | 90.13 s, 1920 x 1080, 60 fps: a lighter copy of the final trailer (see "Embedding the trailer"). PowerPoint (COM) reports one embedded movie of 90,134 ms at 1920 x 1080. |
| 3 | Build a village. Survive the brainrot. | What it is, what it solves, who it is for (three icon rows), and a framed screenshot of a fully built Village Hall 20 village on the whole map. | Audience wording matches the report's Target audience section. |
| 4 | From plan to v0.15.10 | Scope table: Charter / First commit (MVP) / v0.15.10 for Village Halls, enemy types, building types, levels per building, defenses and traps, heroes, online accounts, automated tests. Subtitle: every addition came from the original backlog (the team's statement). | Charter: `docs/BUILD_CHARTER.md`. First commit: `docs/phase3/MVP_BASELINE.md` (commit be87335: 10 halls, 9 enemies, 14 building types, 275 tests). v0.15.10: counted from `src/config.js` (20 halls, 24 enemies, 24 building types, 11 defenses, 10 merges), `src/logic/achievements.js` (29), `npx vitest run` (89 files, 948 tests, agent-run Nov 29). Matches the report's Table 3. |
| 5 | Build defenses. Stop the brainrot. | Four enemy cards (red) and four defense cards (green) with cut-outs; credit line for enemy ideas, building ideas and art. | 24 enemy types and 11 defenses and traps: `src/config.js`. |
| 6 | Heroes and spells join the fight. | Brisket King (Village Hall 4), Hatsune Queen (8), Locklair Mage (10) and the Fuel Station with its six spells. | Hero altars have 20 levels (`src/config.js`); unlock halls from `CONFIG.limits`; spells from `art-source/spells` and the README. |
| 7 | Two maxed towers. One giant. | Ten gold cards: every merged defense and its ability. | 10 merges: `CONFIG.merges`; names and abilities: README "Merging defenses"; 5 Mastery tiers since v0.15.0 (README). |
| 8 | Climb the leagues. Visit any village. | Leaderboard and player card screenshots, the six leagues with their waves. | Up to 5 villages (`MAX_BASES` in `src/net/session.js`), 29 achievements, league waves 5/20/40/70/110/160 (`src/logic/leagues.js`), one device at a time since v0.15.4 (CHANGELOG). |
| 9 | Technology stack | Phaser 3, Vite + Vitest, Supabase, GitHub Actions + Pages; band "How we built it" with the front-end and back-end credit and the AI-assistant line. | `package.json`, README Quick start, report Table 1. |
| 10 | Live demo | The ten-step demo script on the real account Kebahon, a framed wave screenshot, and two backup chips. | Script matches `docs/phase3/DEMO_CHECKLIST.md`; the notes say the version should read v0.15.10. |
| 11 | User stories | Three example stories (S1-10, S6-02, FS-18) with acceptance criteria; 57 stories, 123 cards; "Reconstructed from the repository; the team planned in Jira." | `docs/phase3/USER_STORIES.md` (54 table rows + 3 detailed final-sprint stories = 57); `docs/phase3/KANBAN.md` (123 cards, 13 columns); 75 merging tests: `docs/phase3/TEST_SUMMARY.md`. |
| 12 | Kanban board | The final board image (snapshot after v0.15.10, the trailer, the report and the deck; title strip cropped and FS-06's date left out for the no-date rule) with the reconstruction label; 13 columns, 123 cards; three chips explaining the columns. | `docs/phase3/kanban-board.html` through `build/kanban_image.py`; `docs/phase3/KANBAN.md`. |
| 13 | Nine sprints, one release at a time | Timeline of Sprint 1 (MVP) to the Final sprint with version ranges, feature lists and highlights; "Each sprint" loop (feedback, feature list, build and test, release from main); reconstruction label. | `docs/phase3/SPRINTS.md`, the six feature lists in `docs/phase3/feature-lists/`. |
| 14 | Final sprint: polish and proof | Subtitle "v0.15.0 to v0.15.10"; Upgrade window, Merge window and Info panel screenshots; "Also shipped" band in four lines (one device at a time, unreadable saves kept safe, Edit Mode row; buy buttons, 30% more Shakes, storage-full alerts; enemy abilities in How to Play, the new startup jingle, hero sound and ability icons; the Phase 3 work). The notes walk through v0.15.4 to v0.15.10. | CHANGELOG 0.15.0 to 0.15.10, `docs/phase3/FINAL_SPRINT.md`. |
| 15 | Version control: trunk-based | 71 commits, 54 release commits, 55 changelog versions, 1 branch (main, the trunk). | `git rev-list --count HEAD` (71 at 4cd6196, v0.15.10; the Phase 3 documents commit will add one), `git log --format=%s` starting "vX.Y.Z:" (54), `## 0.x` sections in CHANGELOG.md (55, 0.2.0 to 0.15.10), `git branch -a` (main only). The team's method (trunk-based) is Brady's statement; the history matches it. |
| 16 | Testing | Native column chart 275 / 910 / 930 / 948 tests; 130-case manual checklist "to be run by the team"; chips for the agent-run browser walkthroughs, edge cases and the bugs found in testing (fixed in v0.15.5 to v0.15.8). | 275 at the first commit (MVP_BASELINE.md), 910 at the v0.15.3 freeze (FINAL_SPRINT.md), 930 in 86 files at v0.15.6 and 948 in 89 files at v0.15.10 (`npx vitest run`, agent-run, Nov 28 and Nov 29); 130 numbered cases (the version check plus 129 in groups A to O): `docs/phase3/MANUAL_TEST_CHECKLIST.md`. |
| 17 | Brady Messick | Initials card with his role; "What he did": concept and design, front-end and back-end design, building and enemy ideas, the six feature lists, directing the AI-assisted development. | Phase 3 context (credits) and `docs/phase3/feature-lists/`. Brady wrote no paragraph. |
| 18 | Robert | His own paragraph, with the missing word fixed ("My main role was helping playtest..."). | `docs/phase3/team/member-paragraphs.md`. |
| 19 | Cole Martin | His own paragraph, as written. | Same file. |
| 20 | Nathan DiCarlo | His own paragraph (a double space removed). | Same file. |
| 21 | Challenges | New features brought new bugs (twelve patches after v0.8.0), balancing, reviewing a second AI tool's work before v0.15.0, the startup jingle changed in three releases in a row. | CHANGELOG (0.8.0 to 0.8.12; 0.15.0 to 0.15.3), README open questions 4 and 5, report "Challenges recorded in the repository". |
| 22 | Lessons learned | Brady's six lessons in short form, every point he made. | `docs/phase3/team/brady-reflection-notes.md` (the notes give the full wording). |
| 23 | Future improvements | Late-game goals (BL-04), playtest the balance (BL-02, BL-03), one source of numbers (BL-05, BL-06), run the manual checklist. Notes add BL-07 and BL-08. | Backlog column of `docs/phase3/KANBAN.md`, `docs/phase3/FINAL_SPRINT.md`. |
| 24 | Play Now | Large QR code for https://bmessick102.github.io/BrainRot-Tower-Defense/, the address, "Sign up for a free account to play. Desktop, phones and tablets.", the Supercell disclaimer, every enemy around the panel. | The QR code was generated with the Python `qrcode` package and decoded back to the exact URL with OpenCV, both from the PNG and from the rendered slide. |

## Pictures

- **Screenshots** (fresh, v0.15.5 build; the only later change they show is the hotbar's ability icons at the bottom edge
  of the battle picture on slide 10, which are the art from before v0.15.9): the local
  development server with `?backend=local` (accounts kept in the browser, never the live database) and headless Chrome
  with sound muted, at 1280 x 720 with a 1.5 device scale. Two test accounts with made-up names were created (BrainrotBoss,
  a Village Hall 20 village built through the game's own actions: every building at its limit and top level, every
  defense merged once with full Mastery, two wall rings; TungTungTitan, a Village Hall 9 village with Level 6 buildings).
  The names in the leaderboard and player card are these test accounts, not real players. Screenshots were cropped to
  leave out the version label, the in-game clock, the Shake storage numbers and one date line ("Playing since ...").
- **Cut-outs:** `art-source/` (enemies, buildings, heroes, spells, league badges), trimmed and downsized; the app icon
  from `docs/branding/`.
- **Kanban image:** the final board (`docs/phase3/kanban-board.html`, the same snapshot as `kanban-board.png`), made by
  `build/kanban_image.py`.
- **Team logo:** `docs/branding/Tung_Tung_Tung_Team_Logo.png`, trimmed and shrunk by the script.

## Style

Kept from the v0.9.2 deck (same masters, layouts, theme, embedded Lilita One font and slide backgrounds): white Lilita One
titles with a dark outline, gold Calibri subtitles, dark rounded cards with colored rims (red enemy, green building,
orange hero, purple feature, gold merged or highlight, blue backlog), soft glows behind cut-outs, gold-rimmed screenshot
frames with rounded corners, gold pills and chips, the footer and slide number from the layout. Colors from
`src/theme.js`: gold `#FFD84A`, red `#E2442F`, green `#6CBF2C`, purple `#9B59E8`, orange `#F2A227`, blue `#3D8FE0`, dark
`#1B1712`.

## How to rebuild it

The deck is generated by Python scripts (python-pptx and Pillow) in [docs/presentation/build/](presentation/build/README.md):
`build_deck.py` opens the v0.9.2 deck from git history, keeps its masters, layouts, theme, font and backgrounds, draws the
24 slides with the same shape styles, adds the speaker notes and drops the old slides; `kanban_image.py` makes the board
picture; `embed_trailer.py` adds the video. From the repository root:

```
python docs/presentation/build/kanban_image.py
python docs/presentation/build/build_deck.py
python docs/presentation/build/embed_trailer.py --copy-to-submission
```

Every number on the slides is written in `build_deck.py`; change it there (and in this brief) when the project changes.
Check the result: render every slide (`build/render_slides.ps1`, or PowerPoint: File, Export, PNG), look at each one for
overflow and overlap, and decode the QR code from the rendered last slide.

## Embedding the trailer

The final trailer (`trailer/out/iBTD_Trailer.mp4`: 90.13 s, 1920 x 1080, 60 fps, H.264 CRF 18, AAC 320 kbps, 470 MB) is
too heavy to embed, so the deck holds a lighter copy, `trailer/out/iBTD_Trailer_deck.mp4`: the same 1920 x 1080 at 60 fps,
re-encoded with the repository's `ffmpeg-static` (H.264 High CRF 25, AAC 192 kbps; about 119 MB; the command is at the
top of `embed_trailer.py`). The full-quality file stays the separate submission video (`submission/iBTD_Trailer.mp4`).
`embed_trailer.py` finds the shape named `TrailerScreen` on slide 2, adds the MP4 exactly over it with a poster frame
grabbed at the `--poster-at` time (the deck uses 8 s: the enemy crowd on the title art; no game clock on screen), removes the `TrailerHint-*` shapes, and saves; running it
again replaces the video. PowerPoint (COM) opened the result and reported one embedded movie on slide 2, 90,134 ms long,
1920 x 1080, and rendered the poster frame inside the gold frame. The video plays on click; set "Start: Automatically" in
PowerPoint's Playback tab if the team prefers. With the video the deck is about 143 MB (about 23 MB without it, the copy in docs/presentation/). That is over
GitHub's 100 MB limit for a single file, so the embedded deck cannot be pushed to GitHub as it is (see the final-pass
notes in `docs/phase3/FINAL_SPRINT.md`).

## Two copies of the deck

There are two files with the same name. `submission/Italian_Brainrot_TD_v0.15.10.pptx` (about 143 MB) has the trailer
embedded and is what the team presents from; it is not in git. `docs/presentation/Italian_Brainrot_TD_v0.15.10.pptx`
(about 23 MB) is the same deck with the video removed: slide 2 shows the poster frame as a picture in the gold frame
with a caption saying the trailer is played from the presentation copy, so the file fits under GitHub's 100 MB limit.
Everything else is identical. `build/make_repo_copy.py` makes the small copy from the embedded one.
