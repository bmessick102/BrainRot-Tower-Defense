# Repository cleanup report (Phase 3, workstream 4)

Agent-run, 2026-11-28, against v0.15.4 (commit 78ad862) plus the uncommitted Phase 3 changes. No email address or secret value is quoted in this document.

## 1. Secrets and personal data scan

**Method**

- Working tree: searched every file that would be packaged (tracked files, untracked files, `docs/phase3/`), skipping only `node_modules/`, `dist/` and `.git/`, for JWTs (`eyJ...`), `service_role`, `sk-` / `sk_live` / `pk_live` / `ghp_` / `github_pat_` / `AKIA` / `xox` / `AIza` prefixes, `sb_secret_`, private-key headers, `postgres://user:pass@` strings, and Gmail, Outlook, Yahoo, iCloud and `.edu` addresses.
- Git history: `git grep` over all 65 commits (`git rev-list --all`, every text blob in each commit) for the same key patterns, plus case-insensitive `service_role`, `password`, `api key`, `secret`; the list of every file name ever committed (looking for `.env`, `.pem`, `.key`, `id_rsa`, credentials, `.sqlite`, `.db`, `.log`); every email-shaped string in history, grouped by domain; every author and committer identity. Binary blobs (images, audio, PDF, PPTX) were not text-searched.

**Findings (classified)**

| Finding | Where | Class |
| --- | --- | --- |
| Supabase project URL and anon / publishable key (`sb_publishable_...`) | `src/backendConfig.js`, every commit that has the file | **Public by design.** Shipped to every player's browser; Row Level Security in `supabase/schema.sql` limits what it can do. Kept. Now explained in the README. |
| Cloudflare Turnstile **site** key | `src/backendConfig.js` | **Public by design** (its secret half lives only inside Supabase). Kept. |
| The words `service_role` and "secret key" | comments in `src/backendConfig.js` and README text | Warnings telling people never to paste such a key. No key. |
| Test passwords such as `secret123` with addresses at example.com | `tests/*.test.js` | Fake test data. Kept. |
| One email address (a font author's) | `public/assets/fonts/OFL.txt` (the Lilita One font's license, required to ship with the font) | Third-party license text. Kept. |
| Author identity of the first commit is a public Gmail address; the other 64 commits use the GitHub no-reply address | git history | **Known decision:** `.git` stays unchanged in the ZIP. History not rewritten. |
| Service-role key, database password, private key, API token, `.env` file, certificate or database file | anywhere in the tree or history | **None found.** No file with a sensitive name was ever committed. |

No real secret exists in the tree or in history, so nothing was escalated. (One caveat: this scan covers text. Anyone wanting certainty about binary files would have to inspect them separately.)

## 2. README changes

`README.md` (the deep reference sections are untouched):

- New **Quick start** section above "Running it": what the project is, the live URL, prerequisites (Node 22 or newer; 20.19+ also works; npm; a modern browser), `npm install`, `npm run dev` (with the URL to open), `npm test`, `npm run build`, `npm run preview`, how the `/BrainRot-Tower-Defense/` path works, and the optional ~80 MB `sharp` / `ffmpeg-static` download (`--ignore-scripts` skips it).
- **Configuration**: the Supabase settings are three constants in `src/backendConfig.js` (no environment variables); that the values in the repo are public by design and that no secret is stored; how to play without any account (`?backend=local` on the dev server, or offline play in a build without keys); how to point the game at your own Supabase project (`schema.sql`, then the 11 migrations in date order if starting from an older database).
- **Deployment**: GitHub Pages from `main` through `.github/workflows/deploy.yml` (`npm ci --ignore-scripts`, test, build, publish `dist/`).
- **Project documents**: pointer to `docs/phase3/` (sprint plan, Kanban, user stories, test summary, feature lists), with the "reconstructed from the repository, the team planned in Jira" note.
- **Team** table now matches the agreed credits (Brady Messick: creator, concept and design, front-end and back-end design, building and enemy ideas; Robert: gameplay ideas, playtesting and balancing; Cole Martin: game art, sound effects, UI/UX; Nathan DiCarlo: testing and business analysis (Jira)), plus a line pointing to `src/credits.js` for third-party credits.
- **Open questions**: only question 2 changed (a note that stalled waves now enrage after 90 s, which the README already documents). The rest stay open.

Not changed (outside this task): the in-game credits in `src/credits.js` still list Brady and Nathan with their older role wording (Brady "Programming & game concept", Nathan "Testing"); only Robert's was updated in v0.15.4.

## 3. Cleanup: removed, changed, kept

**Removed: nothing.** Every candidate checked turned out to be used or protected:

- Temp, log, backup and editor leftovers: none tracked (`git ls-files` has no `.log`, `.tmp`, `.bak`, `.orig`, `.swp`, `Thumbs.db`, `.DS_Store`). The root drops (Grimace Shake / Shake Storage / Village Hall PNGs, the confirmation-screen JPGs, the Collect Shake MP3), `Screenshots/`, `dist/`, `node_modules/` and `unused-assets/root/` are untracked and git-ignored; they are not in the clean copy, and the ZIP script must leave them out.
- Debug code in `src/`: no `console.log` / `debugger` / debug flag. Kept deliberately: `window.__IBTD__` and `window.__IBTD_SESSION__` (only set when `import.meta.env.DEV`, never in a build), the `G` grid-overlay key (`src/gridConfig.js`, `GridOverlay.js`), and `window.__ibtdJingle` (the startup jingle's real state, used by `index.html` and `src/audio.js`).
- Assets: all 540 files in `public/assets` are in the generated `src/assetManifest.js` or loaded by pattern (`src/mapDetail.js` for `map-detail/`, the font by CSS). Keys that look unreferenced are built dynamically (`bld_<type>_lv<n>`, `ui_stat_<kind>`, `ui_medal_<rank>`, `sfx_ra_beam`, and so on), so none can be called unused with certainty. None removed.
- Scripts: `prepare-art`, `prepare-audio` (in `package.json`), `cut-sheets.mjs` and `draw-map-tiles.mjs` (both documented in the README). None dead.
- Kept on purpose: `art-source/`, `supabase/` (schema and all migrations), `docs/` (including `docs/archive/` and the old decks in `docs/presentation/` for the deck agent), `unused-assets/` (7 tracked files; the rest ignored), `docs/phase3/`, the trailer brief.

**Changed**

| File | Change |
| --- | --- |
| `README.md` | Quick start, configuration, deployment, project documents, Team table, open question 2 note (section 2). |
| `.gitignore` | Added `/submission/`, `/trailer/node_modules/`, `/trailer/out/`, `.vite/`, `.cache/`, `coverage/`, `*.log`, `npm-debug.log*`, `Thumbs.db`, `*.tmp`, `*.swp`. Existing rules kept. No tracked file matches the new patterns. |
| `docs/phase3/KANBAN.md`, `docs/phase3/kanban.csv` | FS-08 moved to "Final Sprint: Testing" with a note; section counts 9 to 8 and 11 to 12. The board image was not regenerated. |
| `docs/phase3/CLEANUP_REPORT.md` | This file. |

`CHANGELOG.md`, `src/patchNotes.js` and every file under `src/` and `tests/` were not touched (this work changes no game behavior, so no version bump).

## 4. Clean-copy verification (agent-run)

Copy: `git ls-files` plus untracked non-ignored files (1,425 files, 765 MB, no `.git`, no `node_modules`, no `dist`) into a fresh folder in the scratchpad, then the README steps in order, on Node v24.19.0 and npm 11.17.0:

| Step | Result |
| --- | --- |
| `npm install` | Succeeded in about 16 s (84 packages). npm printed a note that three packages have install scripts not yet approved (`esbuild`, `ffmpeg-static`, `sharp`) and `npm audit` reports 1 high severity advisory; neither stopped anything. |
| `npm test` | Three runs. The first run had **1 failed test of 916** (a session test near line 299 of a test file, while the machine was busy with other agents; not diagnosed here). The two reruns were clean: **85 files passed, 916 tests passed**. Workstream 3 should look at that test for timing sensitivity. |
| `npm run build` | Succeeded in about 26 s: `dist/` 50 MB, 549 files, main script 2,370 kB (697 kB gzip). One Vite message that the font path "didn't resolve at build time" (it is resolved at runtime; harmless). |
| `npm run dev` | Port 5173 was already taken by another process, so Vite used 5174. The page (`/BrainRot-Tower-Defense/`), `src/main.js` and the font all answered HTTP 200. Headless Chrome (muted) on `...?backend=local` created the game canvas, with no errors on its stderr. The server and browser were stopped afterwards. |

Not run: `npm run preview`, `npm run prepare-art`, `npm run prepare-audio`, and a live login against Supabase.

## 5. Projected ZIP contents and size (for the ZIP agent)

- Files to include: the 1,425 above (tracked 1,401 plus the 24 new files in `docs/phase3/`, and the `.gitignore` / README edits), plus `.git`.
- Tracked file size: **760.7 MB** across 1,401 files (the PNG and WebP art compresses little, so the ZIP of the working files will be close to that).
- `git count-objects -vH`: **size-pack 922.21 MiB** (3,795 objects in 2 packs), 48 loose objects (584 KiB), no garbage. Because the history holds old versions of the large art, `.git` is bigger than the working tree. A `git gc` may shrink it; this was not run.
- **Projected ZIP: roughly 1.6 to 1.7 GB** (working files about 0.76 GB plus `.git` about 0.9 GB, both mostly already-compressed images). This is large for a course upload; see the decision below.
- Biggest tracked folders: `art-source/buildings` 313.4 MB (260 files), `art-source/enemies` 84.4 MB, `art-source/ui` 72.3 MB, `docs/archive` 71.1 MB, `docs/presentation` 50.3 MB (the two old decks, to be replaced), `public/assets` 44.0 MB (540 files), `art-source/audio` 33.5 MB, `art-source/heroes` 19.7 MB, `art-source/map` 15.4 MB, `art-source/title` 11.4 MB, `unused-assets` 7.7 MB, `docs/update-5.1` 7.5 MB.
- Must be left out of the ZIP (present on disk, ignored by git): `node_modules/`, `dist/`, `Screenshots/`, the root-level PNG / JPG / MP3 drops, `unused-assets/root/`, and later `submission/`, `trailer/node_modules/`, `trailer/out/`.
- Decision for the user: the course says to leave out "large generated build folders" and unneeded files. `art-source/` (about 570 MB of original full-size art) is source material, not generated, and the build does not need it, but `npm run prepare-art` does. Dropping it would cut the ZIP to roughly 1 GB; keeping it keeps the project reproducible. Also `docs/archive/` (71 MB) and the old decks go away or shrink as the deck agent works.

## 6. Submission ZIP (agent-run, 2026-11-29)

- **File:** `submission/iBTD_Final_Project.zip` (git-ignored), **1,738.4 MB**, built from the final commit of main (the one that contains this report; first built from 4830f31 and verified there, rebuilt after two small follow-up commits: the ZIP record and keeping the trailer's Play Now voice in trailer/assets) by `node scripts/make-submission-zip.mjs` (about 2 minutes). It holds every file `git ls-files` lists (1,560 files) plus the whole `.git` folder, with no top folder (unzip into an empty folder). It was made with Windows' built-in `tar.exe` (ZIP64). The script refuses to run with uncommitted changes to tracked files and asserts that `node_modules/`, `dist/`, `trailer/node_modules/`, `trailer/out/`, `trailer/public/clips/`, `trailer/public/game/`, `Screenshots/`, `submission/`, `unused-assets/root/`, root-level image / audio / zip drops, `.env` files, logs and caches are not in the list.
- **History size:** `git gc` was run first (history unchanged); `git count-objects -vH` then showed size-pack 980.72 MiB, 4,162 objects, no loose objects, no garbage.
- **Biggest top-level folders (uncompressed):** `.git` 981.0 MB, `art-source` 595.4 MB, `docs` 123.4 MB, `public` 46.5 MB, `unused-assets` 7.7 MB, `src` 2.0 MB, `tests` 0.7 MB, `trailer` 0.6 MB, root files 0.4 MB, `supabase` 0.1 MB (1,757.8 MB in all). All of `art-source/` is included (Brady's decision).
- **The deck has no video:** the trailer is played separately from YouTube, so the ZIP carries the one 23-slide deck (`docs/presentation/`, about 19 MB); `submission/` holds an identical copy and the trailer video (offline backup).
- **Verification (agent-run):** unzipped into a fresh empty folder, then the README steps on Node v24.19.0: `npm install` succeeded (only npm's note about unapproved install scripts for esbuild, ffmpeg-static and sharp); `npm test` **89 files, 948 tests, all passed**; `npm run build` succeeded (main script 2,382.94 kB, 700.46 kB gzip); the dev server answered HTTP 200 for the page and `src/main.js` (then stopped). Inside the copy `git status` was clean, `git log` showed 4830f31 on top, `git rev-list --count HEAD` gave 72, and `git fsck --connectivity-only` reported only two dangling blobs (harmless leftovers, not corruption). `npm run preview` was not run.
- **Secrets and personal data re-scan (all 71 commits before the Phase 3 commit, and the files to be zipped):** no JWTs, API-key prefixes, service-role or secret keys, private-key headers, database URLs with passwords, or sensitive file names (`.env`, `.pem`, `.key`, `.sqlite`, `.log`) anywhere. `service_role` appears only in warning text (README, `src/backendConfig.js`); the publishable key only in `src/backendConfig.js` (public by design). Email-shaped strings in file contents: only `example.com` / `example.invalid` test data and the font license's address. The first commit's author address (a public Gmail address) is in commit metadata only, kept by decision. Binary files were not text-searched.
