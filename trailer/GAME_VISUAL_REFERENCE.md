# Game visual reference (for the trailer)

What Italian Brainrot Tower Defense (v0.15.5/0.15.6) looks and sounds like, taken from the game's own files, so the
trailer reuses the game instead of inventing a look. Paths are relative to the repository root. The trailer copies
what it uses into `trailer/public/game/` (`npm run assets`, `scripts/copy-assets.mjs`); the game's files are never
changed.

## 1. Where the assets are

| What | Game copy (served) | Full-size original |
| --- | --- | --- |
| Logo | `public/assets/images/title/title_logo.webp` (560 x 298) | `art-source/title/title_logo.png`, `docs/branding/Italian_Brainrot_TD_Logo.png` (1646 x 879, transparent) |
| Title screen art | `public/assets/images/title/` | `art-source/title/`: `title_bg` (painted landscape, no characters), `title_wizard` (Gandolf), `title_archer`, `title_mortar_fire`, `title_flyer`, `title_flyer_pose` (the man shot out of the mortar) |
| Buildings (every type and level, merged versions, rubble) | `public/assets/images/buildings/` (260 files) | `art-source/buildings/` |
| Enemies (standing, attack and death poses) | `public/assets/images/enemies/` (61) | `art-source/enemies/` |
| Heroes | `public/assets/images/heroes/` | `art-source/heroes/`: `hero_brisket*` (7 poses), `hero_queen*` (6 poses); the Locklair Mage is a statue-hero building, `bld_mageAltar_lv1`-`lv5` |
| UI icons (ability slots, the 16 special enemies' ability icons `ui_enemy_ability_<kind>` (v0.15.9), stats, leagues, currencies, buttons) | `public/assets/images/ui/` (52) | `art-source/ui/` (e.g. `ui_start_button`, `ui_feast_ready`, `ui_encore_ready`, `ui_aegis_ready`, `ui_coin`, `ui_shake`) |
| Spells | `public/assets/images/spells/` (6) | `art-source/spells/` |
| Map paintings | `public/assets/images/map/game_map_grid` + `_dusk`, `_night`, `_dawn` (2672 x 1507) | `art-source/map/` |
| Villagers | `public/assets/images/villagers/` (gnome, gnome working) | `art-source/villagers/` |
| Font | `public/assets/fonts/LilitaOne-Regular.ttf` (Lilita One, SIL Open Font License) | |
| Music and sounds | `public/assets/audio/` (MP3, 96 kbps or lower) | `art-source/audio/` |

## 2. Characters (names as players see them, from `src/config.js`)

- **Heroes:** the Brisket King (melee, a brisket club; Brisket Feast), the Hatsune Queen (crossbow, ground and air;
  Encore Cloak), the Locklair Mage (a statue on a pedestal that never moves; staff zap, Sanctuary Aura, Arcane Aegis).
- **Enemies (24 kinds):** Tung Tung Tung Sahur, Cappuccino Assasino, Bombadillo Crocadillo, Tripi Tropi Tropi Tripa,
  Tralalero Tralala, Mr. Least, Boneca Ambalabu, Da Baby Car (role: Raid Boss), Skibidi Toilet, Neegy Balloon, Neegy,
  John Pork, Rahhh Skeleton, Skeleton, La Vaca Saturno, Big Yahu, Lirili Larila, Brr Brr Patapim, Chimpanzini Bananini,
  Bri Bri Bicus Dicus, Frigo Camillo, Bombombini Gusini, Quandale Dingle, Grimace Golem.
- **Defenses:** Cannon, Locklair Tower, Litman Mortar, Gandolf Tower, Firework Launcher, Spear Thrower, KSI Tower,
  Mousetrap, F.L.O.C.K Tower, Tower of Rah, The Diddypult; merged: Mega Cannon, Locklair Citadel, Litman Triple
  Mortar, Missile Silo, F.L.O.C.K Mothership, Gandolf the Grand, Harpoon Ballista, KSI Frost Fortress, Diddy
  Trebuchet, Great Pyramid of Rah.
- **Other buildings:** Village Hall (20 levels), Bitcoin Mine and Storage, Shake Collector and Storage, Villager
  House, RV Lab, Fuel Station (a Kwik Trip; brews spells), DJ Babyface (Drop the Beat), walls (10 levels).
- **Character design:** painted, glossy cartoon art with thick dark outlines and saturated color; meme characters
  drawn as chunky mobile-strategy units. Buildings are isometric with gold trim, dark stone and red banners at high
  levels; merged buildings are bigger versions with purple crystals or gold.

## 3. UI design language (`src/theme.js`)

"Chunky mobile-strategy UI": light stone windows with a dark frame and a slate header, glossy beveled buttons,
blue "available" / grey "locked" shop cards, white text with a heavy black outline. The HUD has translucent black
pills (wave status), a purple Shakes bar and a yellow Bitcoin bar with their icons, round icon buttons (Settings,
Edit, Shop), a hotbar of ability slots during waves, the quick bar and the upgrade window (picture on a grass tile,
stat bars with icons, fact rows, a green price button).

## 4. Color palette (from `COLORS` in `src/theme.js`)

| Role | Hex |
| --- | --- |
| Window frame / outlines | `#1b1712` |
| Window body, lower body | `#efe9dc`, `#dcd4c3` |
| Header band | `#3b434c` (light `#4d5762`) |
| Buttons: orange, green, red, blue | `#f2a227`, `#6cbf2c`, `#e2442f`, `#3d8fe0` |
| Shop card top / bottom / edge | `#9be2ff`, `#2a8cd4`, `#0f3a5c` |
| Gold text / selection | `#ffd84a` |
| Bad / good text | `#ff6b5b`, `#9bf07a` |
| Shakes purple (fill, light, dark) | `#9b4dff`, `#d2a6ff`, `#6420b8` |
| Title embers | `#ffb347`, `#ffd27a`, `#fff1b0`, `#d9a0ff` |
| Wizard orb glow | `#b45cff` |

## 5. Typography

Lilita One for everything on screen (display face). `textStyle(size)`: white fill, black outline of size / 5.5,
a drop shadow of size / 12 at 65% black. Paragraphs on light windows use a bold Trebuchet MS in ink brown
`#3a2e22`. The trailer uses Lilita One with the same outline and shadow ratios (`gameText()` in `src/theme.ts`).

## 6. Animation styles (the game's own tweens)

- **Title backdrop** (`src/scenes/TitleBackdropScene.js`): background drifts +-10 px over 9 s; every character
  "breathes" (scaleY 1.03, Sine.easeInOut, 1-1.6 s each way); the logo drops in with **Bounce.easeOut** over 1.3 s
  then pulses 1.03 every 1.5 s; the crocodile plane crosses the top in 6.5 s; the balloon and La Vaca Saturno bob;
  the mortar fires once (flash, smoke, sparks, a squash-and-spring recoil with **Back.easeOut**, a small camera
  shake) and its man flies a thrown arc to hover arms out; rising embers; a vignette.
- **In game:** upgrade burst with "Level N!", "MERGED!" text, building bounce on upgrade, Aegis dome with white
  flashes, Encore music notes, Feast red tint and slam, lightning bolts, freeze zones, DJ party ring and
  "DROP THE BEAT!", beams that heat up (x3, x8) into the Solar Lance, day/dusk/night/dawn map crossfades with light
  pools at night, banners ("Wave 30: Boss Wave in 30s!"), wave stars.
- Motion character: energetic and playful (overshoot pops, bounces), never slick or corporate.

## 7. Audio (`public/assets/audio/`)

| File | Length | Use in the game | Use in the trailer |
| --- | --- | --- | --- |
| `music_startup_jingle.mp3` (Brady's V2 since v0.15.9; 3.74 s before) | 4.02 s | Once as the page loads | 1.0-5.0 s, whole (after the 1 s silent logo card); again at 81.52 s under the logo |
| `music_title.mp3` ("Bomboclat Wallahi" by TR3N TEN) | 43.1 s | Title screen | 5.05-16 s (crossfade out 13-16 s) |
| `music_attack.mp3` | 165.6 s | During a wave | 13-32.2 s from 30.0 s into the track, then 35.59-81.5 s from 51.02 s (its own break, with Da Baby Car's line, in between) |
| `music_planning.mp3`, `music_village.mp3`, `ambient_day.mp3`, `ambient_night.mp3` | | Countdown, between waves | `ambient_day.mp3` under the end card |
| `sfx_queen_encore.mp3` (supplied by Brady, v0.15.9) | 0.95 s | Encore Cloak | the Encore Cloak shot |
| 90+ `sfx_*.mp3` | | Every tower, enemy, hero, spell and UI action | The game's own effects on matching moments (see `trailer/README.md`) |

Beat analysis of the three tracks (librosa): `trailer/analysis/beat_data.json` (`scripts/analyze_music.py`). The
attack music runs at about 116 BPM (beat tracker; it isn't a strict machine grid, so cuts snap to the detected beats)
with a near-silent break at 24.55-26.0 s and a drop at 26.03 s, quieter breaks at 48.85-51.07 s and 95.65-97.97 s, and
its own ending at about 160 s. The V2 jingle's phrase starts at 0.30 s and its hit and the two notes after it land at
1.022, 1.486 and 1.707 s (the logo's bounces land on them).
