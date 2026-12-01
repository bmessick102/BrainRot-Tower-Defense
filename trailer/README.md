# Italian Brainrot Tower Defense: trailer

A 90.1-second cinematic trailer for the game, built with [Remotion](https://www.remotion.dev) (React) from the game's
own art, music, sound effects and recorded gameplay. It is a separate project: its own `package.json` and
`node_modules`, nothing shared with the game. Output: 1920 x 1080, 60 fps, H.264 MP4 with AAC audio.

The game's look and sound, as documented for the trailer: [GAME_VISUAL_REFERENCE.md](GAME_VISUAL_REFERENCE.md).

## The final video

`out/iBTD_Trailer.mp4` (copied to `submission/iBTD_Trailer.mp4`), rendered Nov 30, 2026 (evening) with `npm run render` after
Brady approved the preview:

- 90.000 s (exactly 1:30), 1920 x 1080, 60 fps (5,400 frames), H.264 High (CRF 18, about 38 Mbit/s), AAC stereo 48 kHz at
  320 kbps, also exactly 90.000 s (see Render), 431 MB. It opens on a 1-second card (the Tung Tung Tung Team logo on black,
  silent); the opening scene fades in behind the logo, which stays put and fades out as the camera follows the mortar's
  flyer. The sound fades to silence on the last frame.
- Checked: the format with ffprobe (5,400 frames; both streams 90.000 s); the music's placement in the render's own audio
  against the source tracks (`scripts/check_sync.py`: every point within 4 ms); the three full-screen merges (each
  merge sound's impact 4-8 ms after its beat, as placed on whole frames, and the merge flash on the beat's frame, within
  5 ms); the mix's peak (-1.98 dBFS overall; nothing above -1 dBFS); the rank-up and the boss lead-in on the beat (each event within 8 ms of its beat); frames from every scene, from the logo card to the
  last frame of the Play Now card; and the end card's QR code, decoded
  from a frame of the video (https://bmessick102.github.io/BrainRot-Tower-Defense/).
- The trailer is not embedded in the presentation deck: it is played separately from YouTube, with this file as the
  offline backup (`submission/iBTD_Trailer.mp4`). `docs/presentation/build/embed_trailer.py` is an optional leftover from an
  earlier draft that embedded a lighter copy.

## Shot list (times in the finished video)

| Time (s) | Scene | What's on screen |
| --- | --- | --- |
| 0 - 1.0 | Team logo card | The Tung Tung Tung Team logo on black (silent) |
| 1.0 - 5.1 | S1 Opening | The V2 jingle; the title world before dawn; the logo stays as the scene fades in; the mortar fires on the jingle's hit and the camera follows its flyer |
| 5.1 - 9.8 | S2 Enter the world | The title screen rebuilt: a wide dolly ("Welcome to the village"), then the enemy crowd with name plates on the beat |
| 9.8 - 13.0 | S2 The intro cards | Five cards in two rows, popping in one per beat (9.85, 10.2, 10.55, 10.9, 11.25 s): the Litman Mortar, Gandolf Tower and Locklair Tower (their Level 5 pictures, named as in the game) on top, then the Bitcoin Mine and the Blade Gnome below. Each has its name, a line from the game's building text and its own game sound (the mortar firing, the wizard's voice, an arrow, the coin collect, the guide's message pop-up) |
| 13.0 - 16.2 | S3 Into battle | The START GAME button pressed; the recorded countdown; "DEFEND THE VILLAGE" |
| 16.2 - 27.8 | S4 Gameplay reveal | Recorded, one shot per idea, cut on the beat: build (Edit Mode, 16.2), upgrade a defense (17.8), upgrade the Village Hall (19.4), open the Shop and buy a new Cannon ("BUILD NEW DEFENSES", 22.0), collect Bitcoin and Shakes (24.1), "SURVIVE ENDLESS WAVES" (25.6) |
| 27.8 - 30.5 | S4 Rank up | Recorded: wave 160 cleared and the game's "New league!" toast for the WarLord League, framed on the toast (the game's top banner is kept out of frame: the wave was cleared by removing its enemies, so its reward would read +0); then the Leaderboard with the WarLord badge at wave 160 (29.4); "CLIMB THE LEAGUES". On the music: the toast, the fanfare and the chime on beat 85 (28.31 s), CLIMB on beat 86, LEAGUES and the cut on beat 87 |
| 30.5 - 31.9 | S4 Boss wave lead-in | Recorded: a slow push-in on the boss wave's next entrance as it opens: the game's red "!" marker showing the Da Baby Car and its horn (on beat 90, 30.98 s), the picture darkening into the break; "BOSS WAVE INCOMING", "Led by the raid boss" |
| 31.9 - 35.7 | Boss break | Da Baby Car in slow motion, "BOSS WAVE", its voice line |
| 35.7 - 53.9 | S5 Action | The drop; the RV Lab; Brisket Feast, Encore Cloak, Arcane Aegis; the Fuel Station; two spells; Drop the Beat; night raids |
| 53.9 - 58.7 | S6 Enemies | The 8 wave enemies on one screen, two rows of four, one per beat: Tung Tung Tung Sahur, Cappuccino Assasino, Tripi Tropi Tropi Tripa, Bombadillo Crocadillo, Tralalero Tralala, Bombombini Gusini, Neegy Balloon, La Vaca Saturno |
| 58.7 - 62.4 | S6 Merge your towers | Mega Cannon, Gandolf the Grand and Litman Triple Mortar full screen, recorded merging in the game: each merge's flash and its merge sound's impact land on a strong beat (59.18, 60.27, 61.33 s), then its name, ability and icon |
| 62.4 - 66.9 | S6 Merge your towers | The other 7 merges in a grid, one per beat (each with the enemy pop sound) |
| 66.9 - 72.9 | S6 Special enemies | Three side-by-side pairs, each with its recorded ability, icon and line: Skibidi Toilet + Brr Brr Patapim, Quandale Dingle + Grimace Golem, Rahhh Skeleton + Big Yahu |
| 72.9 - 75.0 | S7 Gnomes repair | Night, during an attack: a close-up of the gnomes repairing a damaged vault (green "+" marks, its health bar climbing); "GNOMES REPAIR YOUR BASE" |
| 75.0 - 80.2 | S7 Climax | "HOLD THE LINE" at the walls, the pull-out at 4x |
| 80.2 - 85.1 | S8 Title reveal | The jingle again; the logo drop on its notes; "Created by Tung Tung Tung Team" |
| 85.1 - 90.0 | S9 Play Now | The "Play Now" voice, the address, the QR code, the credits |

## Preview and edit

```bash
cd trailer
npm install          # once
npm run dev          # copies the game's assets into public/game/, then opens Remotion Studio
```

In the Studio, `iBTD-Trailer` is the whole trailer; the `Scenes` folder has every scene as its own composition
(S1 Opening ... S9 Play Now), so each one can be previewed and edited on its own. Edits to `src/` show up live.

- `src/timing.ts` is the one timeline: the music layout, the beat lists (from `analysis/beat_data.json`), and every
  scene's start and end in seconds. Moving a scene or a cut means changing it there.
- `src/scenes/*.tsx` are the scenes; `src/components/` the shared parts (`TitleWorld` rebuilds the game's title
  screen from its own layout numbers; `ui.tsx` has the game-styled text, caption, name plate, button and clip
  player; `fx.tsx` the embers, flashes, shake, rays and particle bursts; `QR.tsx` the QR code).
- `src/Soundtrack.tsx` places the music (levels in `src/levels.ts`); `src/sfx.ts` is the sound-effect cue table. Every
  cue lasts its file's full length (`src/audioMeta.json`, measured by `scripts/measure_audio.py`), so no effect is
  ever cut; `npx tsx scripts/sfx-table.ts` prints the table (start, length, end, gain, peak).
- `src/enemies.ts` holds the 5 wave enemies, the 10 merges (names, abilities and icons from config.merges) and the 6
  highlighted special enemies, with where each line comes from.
- `src/theme.ts` holds the game's colors, Lilita One and the outline / shadow text style.

## Render

```bash
npm run draft        # quick check: out/draft/iBTD_Trailer_draft.mp4 (960 x 540, 60 fps)
npm run render       # final: out/iBTD_Trailer.mp4 (1920 x 1080, 60 fps, H.264 CRF 18, AAC 320 kbps)
npm run stills       # QA stills and a contact sheet in out/qa/ (scripts/qa-stills.mjs)
```

`npm run render` renders the picture (`out/iBTD_Trailer_render.mp4`) and the soundtrack as a lossless WAV
(`out/iBTD_Trailer_audio.wav`), then `scripts/finalize.mjs` joins them: the picture copied as rendered, the sound encoded
once to AAC 320 kbps and trimmed so both streams are exactly 90.000 s (an AAC stream is otherwise padded to whole
1024-sample packets, 90.005 s). `out/` and `node_modules/` are not committed (gitignored).

## The recorded gameplay (public/clips/)

The gameplay clips were recorded from the game itself by `scripts/capture/` and are not committed (about 30-50 MB
each; `public/clips/` is gitignored). To make them again:

1. From the repo root, start the game's dev server without a file watcher:
   `npx vite --config trailer/scripts/capture/vite.capture.config.mjs --port 5350 --strictPort`
2. From `trailer/`: `node scripts/capture/run.mjs start` starts a **muted** headless Chrome (`--mute-audio`, port
   9350); its profile and the raw frames go outside the repo (`CAPTURE_DIR`, default `<temp>/ibtd-trailer-capture`).
3. Run the steps in order with `node scripts/capture/run.mjs <step>`: `steps/01_open.mjs` (a local in-browser
   account, `?backend=local`: no server, no real account, no address on screen), `steps/02_village.mjs`,
   `steps/03_build.mjs` (the test village: Village Hall 20, two wall rings, every defense at its top level, one
   merged copy of each mergeable defense), then for each session `steps/10_reset.mjs` (`PHASE=day` or
   `PHASE=night`) followed by `steps/20_sessionA.mjs` (daytime boss wave: countdown, battle, raid boss, the three
   heroes' abilities, spells, DJ), `steps/21_sessionB.mjs` (the boss wave at night), `steps/22_sessionC.mjs`
   (Edit Mode, the upgrade window, a merge, the Info panel; run `03_build.mjs` again before repeating it),
   `steps/23_sessionD.mjs` (collecting from a Bitcoin Mine and a Shake Collector, the gnomes at the mines (no longer in the trailer), a Village
   Hall upgrade 4 -> 5), `steps/24_sessionE.mjs` (each of the 16 special enemies on its own, spawned by the game's
   `spawnEnemy()` with spawning paused, its ability on camera), `steps/25_sessionF.mjs` (the RV Lab: a perk researched;
   the Fuel Station: two spells brewed), `steps/26_sessionG.mjs` (night: the Great Pyramid of Rah close up; no longer in the trailer), and
   `steps/28_prep_merges.mjs` + `10_reset.mjs` + `steps/29_sessionH.mjs` (the Shop: a Cannon bought and placed,
   `h_shop`; all 10 merges, `h_merge_<type>`: the game's merge pick started on one top-level copy, then its glowing
   partner clicked on screen). `28_prep_merges.mjs` places and levels a second top-level copy of any mergeable defense
   that has only one left. `24_sessionE.mjs` was run again for Brr Brr Patapim (`ONLY=patapim`, further out, 5.5 s) so
   his Chimpanzini drops show. `steps/30_sessionI.mjs`: `ONLY=i_rankup` after `PHASE=day 10_reset.mjs` (the account's
   furthest wave set to 159, wave 160 started and cleared by emptying it, so the game shows its "New league!" toast for
   the WarLord league, `i_rankup`; a real win at 4x was tried, but the capture browser's page crashed both times with
   150+ enemies on the map, so the trailer frames out the banner instead; then its Leaderboard window, `i_leader`), and `ONLY=i_gnomes` after `PHASE=night 10_reset.mjs`
   (a wave on with its spawning paused, three buildings by a Villager House hurt, the camera close on a gnome repairing,
   `i_gnomes`). `steps/31_sessionJ.mjs` (`PHASE=day 10_reset.mjs` first): the boss wave (wave 30) started, its second
   Da Baby Car moved to lead the next entrance's queue, and that side's opening timed for the shot, `j_leadin` (the game's
   marker and horn, the car leading its troops in).
4. `node scripts/capture/run.mjs stop`, then `node scripts/encode-clips.mjs` writes `public/clips/*.mp4`.

How it stays smooth: the capture stops the game's own animation loop and steps it by hand, exactly 1/60 s per frame
(with `Date.now` / `performance.now` following the same virtual clock), and screenshots every step. However slow the
browser is, every recorded frame is one game frame, so the clips play back perfectly smooth at 60 fps.

## Music sync

`scripts/analyze_music.py` (librosa) writes `analysis/beat_data.json`: beat times, kick / snare onsets and the energy
curve of the three tracks. The cuts and hits are placed on those beats (`ATTACK_BEATS`, `TITLE_BEATS`, `JINGLE` in
`src/timing.ts`; its times count from the opening scene, and `INTRO` (1.0 s, the silent logo card) shifts the whole
trailer, picture and sound, in `src/Trailer.tsx`). Times below are in the finished video.

| Time | Music |
| --- | --- |
| 0 - 1.0 s | Silence: the team logo card |
| 1.0 - 5.0 s | `music_startup_jingle.mp3` (Brady's V2), whole and unaltered (the mortar fires on its hit, 2.02 s) |
| 5.05 - 16 s | `music_title.mp3` ("Bomboclat Wallahi" by TR3N TEN), crossfading out over 13 - 16 s |
| 13 - 32.2 s | `music_attack.mp3` from 30.0 s into the track; it fades out as its own quiet break starts (31.85 s) |
| 31.75 - 35.70 s | Da Baby Car's voice line (`sfx_babycar_voice.mp3`) in the break, cut right after its last bass hit (3.855 s into the file) with a 0.05 s fade |
| 35.59 - 81.5 s | `music_attack.mp3` again from 51.02 s into the track: its drop lands on the scene change at 35.655 s, right after the line's last bass hit; it fades out through its last break from 80.2 s |
| 81.52 - 85.5 s | `music_startup_jingle.mp3` again, whole: the logo's three bounces land on its hit and the two notes after it (82.54, 83.01, 83.23 s) |
| 84.5 - 90.0 s | `ambient_day.mp3` (the game's day ambience), soft, under the end card, and Brady's "Play Now" voice at 85.0 s |

The tracks are used as they are (only volume fades; the attack music is used in two stretches, cut inside its own
quiet break); the output audio is AAC at 320 kbps.

**The mix** (`src/levels.ts`, `src/sfx.ts`; `npx tsx scripts/sfx-table.ts` prints it): every music track plays at one
steady gain for its whole run (no ducking; only crossfades and fades): jingle x1.0, title theme x0.75, attack music
x0.5, ambience x0.3, then a master trim of x0.76 on everything. Each effect is brought to the music's own loudness in
its part of the trailer (its loudness while it sounds, active RMS, matched to the music's), or 2-6 dB under it for
small or busy sounds, with its own peak never above -4.5 dBFS before the master trim. So no effect is louder than
the music, except Da Baby Car's voice line, raised to x0.45 (-6.9 dB, about 2.7 dB above the battle music's
loudness) because it is the focus of the boss break, where the music itself is in its quiet section. The rendered mix peaks at about -2.0 dBFS (`scripts/check_sync.py` prints the levels of a render).

## Assets and sounds used, with their sources

Everything on screen and every sound is the game's own (this repository); two sounds were supplied by Brady Messick
for the trailer and the game (below). Nothing comes from outside the project.

- **Art** (copied by `scripts/copy-assets.mjs` from `art-source/` and `public/assets/`): the logo, the title-screen
  pictures (`title_bg`, `title_wizard`, `title_archer`, `title_mortar_fire`, `title_flyer`, `title_flyer_pose`), the
  Level 4 mortar, the Level 5 Litman Mortar, Gandolf Tower, Locklair Tower and Bitcoin Mine (`bld_mortar_lv5`, `bld_wizard_lv5`,
  `bld_archer_lv5`, `bld_mine_lv5`, the intro cards), the worker gnome, `ui_start_button`, the hero ability icons (`ui_feast_ready`, `ui_encore_ready`,
  `ui_aegis_ready`, `ui_beat_ready`), the special enemies' ability icons (`ui_enemy_ability_<kind>`, v0.15.9), the 10 merges' ability icons (`ui_ability_<ability>`), the heroes (`hero_brisket`, `hero_brisket_attack`, `hero_queen`, `hero_queen_attack`,
  `bld_mageAltar_lv5`), the enemies' standing pictures and the Lilita One font (SIL Open Font License).
- **Team logo:** `docs/branding/Tung_Tung_Tung_Team_Logo.png`, on the 1-second black card at the start and centered
  over the opening while the mortar fires
  (copied as `public/game/title/team_logo.png`).
- **Recorded gameplay:** the game itself (v0.15.5 to v0.15.9 over the capture sessions), on a local test village (see above).
- **Music:** `music_startup_jingle.mp3` (Brady's V2 jingle, supplied by Brady Messick, installed in the game in v0.15.8), `music_title.mp3` ("Bomboclat Wallahi" by TR3N TEN, credited on the end
  card), `music_attack.mp3`, `ambient_day.mp3`.
- **Sound effects** (all from `public/assets/audio/`, the game's own; the game credits Supercell and Pixabay for its
  sound effects, see `src/credits.js`): `sfx_mortar_fire`, `sfx_ui_click`, `sfx_mortar_impact`,
  `sfx_building_placed`, `sfx_upgrade`, `sfx_merge` (the 3 full-screen merges, its impact at 0.226 s on a strong beat), `sfx_babycar_voice` (Da Baby Car's voice line, from "Suge" by
  DaBaby, 2019), `sfx_hero_feast`, `sfx_wizard_voice_1` (Gandolf's voice), `sfx_arrow_fire`, `sfx_guide_message` (the Blade Gnome's pop-in; `sfx_coin_collect` is the Bitcoin Mine's), `sfx_bomber_bomb_impact` (Big Yahu's missile),
  `sfx_mage_attack`, `sfx_spell_lightning`, `sfx_spell_freeze`, `sfx_beat_drop`, `sfx_enemy_big_hit` (each wave-enemy card and each merge-grid tile as it pops in),
  `sfx_wave_clear` and `sfx_achievement` (wave 160 cleared and the "New league!" toast, as the game plays them),
  `sfx_wave_countdown` (the horn a new side opens with, in the boss-wave lead-in),
  `sfx_shake_collect`, `sfx_ability_unlocked`, `sfx_spell_brewed`, and the highlighted special enemies' own sounds
  `sfx_toilet_surface`, `sfx_quandale_dash`, `sfx_skeleton_rage` (Brr Brr Patapim's only sound is a 10.5 s chant and
  Grimace Golem's ability has none, so their panels are quiet); and `sfx_queen_encore` (the Hatsune Queen's Encore Cloak sound,
  supplied by Brady Messick, installed in the game in v0.15.8).
- **Hatsune Queen voice effects** (`sfx_queen_encore`, her Encore Cloak shot): Hatsune Miku (Crypton Future Media).
- **Trailer-only sound:** `trailer/assets/play_now_voice.mp3` (Brady's "Play Now Voice Trailer Sound Effect.mp3"), the "Play Now" voice on the end card:
  'Play Now' voice: generated with ElevenLabs text-to-speech, supplied by Brady Messick (copied as
  `public/game/audio/play_now_voice.mp3`).
- **Non-game sounds from elsewhere:** none. (The video-shotcraft library's music and sound effects were not used.)

## Credits on screen

"Created by Tung Tung Tung Team" with "Members: Brady, Cole, Rob, Nathan" (title reveal and end card) and the menu-music
credit on the end card. The end card's QR
code opens https://bmessick102.github.io/BrainRot-Tower-Defense/ (checked by decoding a rendered still).
