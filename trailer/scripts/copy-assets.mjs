// Copy the game's own art, music, sounds and font that the trailer uses into trailer/public/game/ (Remotion serves
// public/ through staticFile()). The game's files are only read, never changed. Run automatically by `npm run dev`
// and `npm run render` (see package.json); public/game/ is a generated copy and is gitignored (trailer/.gitignore).
// Character and UI pictures are trimmed to their visible pixels on the way (as the game's prepare-art does), so the
// title-screen layout numbers from the game's TitleBackdropScene.js (sizes of trimmed pictures) apply unchanged.
import fs from 'node:fs';
import sharp from 'sharp';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..', '..');
const DEST = path.resolve(HERE, '..', 'public', 'game');

/** [source in the repo, destination under public/game] */
const FILES = [
  // music (played unaltered; the startup jingle is Brady's V2, installed in the game as music_startup_jingle.mp3)
  // and the day ambience under the end card
  ['public/assets/audio/music_startup_jingle.mp3', 'audio/music_startup_jingle.mp3'],
  ['public/assets/audio/music_title.mp3', 'audio/music_title.mp3'],
  ['public/assets/audio/music_attack.mp3', 'audio/music_attack.mp3'],
  ['public/assets/audio/ambient_day.mp3', 'audio/ambient_day.mp3'],
  // the font
  ['public/assets/fonts/LilitaOne-Regular.ttf', 'fonts/LilitaOne-Regular.ttf'],
  // logo and title-screen art (full-size originals)
  ['art-source/title/title_logo.png', 'title/title_logo.png'],
  // the team's logo (the card before the opening)
  ['docs/branding/Tung_Tung_Tung_Team_Logo.png', 'title/team_logo.png'],
  ['art-source/title/title_bg.png', 'title/title_bg.png'],
  ['art-source/title/title_wizard.png', 'title/title_wizard.png'],
  ['art-source/title/title_archer.png', 'title/title_archer.png'],
  ['art-source/title/title_mortar_fire.png', 'title/title_mortar_fire.png'],
  ['art-source/title/title_flyer.png', 'title/title_flyer.png'],
  ['art-source/title/title_flyer_pose.png', 'title/title_flyer_pose.png'],
  ['art-source/buildings/bld_mortar_lv4_r.png', 'title/bld_mortar_lv4_r.png'],
  ['art-source/villagers/villager_gnome.png', 'title/villager_gnome.png'],
  ['art-source/buildings/bld_mortar_lv5.png', 'title/bld_mortar_lv5.png'],
  ['art-source/buildings/bld_wizard_lv5.png', 'title/bld_wizard_lv5.png'],
  ['art-source/buildings/bld_archer_lv5.png', 'title/bld_archer_lv5.png'],
  ['art-source/buildings/bld_mine_lv5.png', 'title/bld_mine_lv5.png'],
  ['art-source/ui/ui_start_button.png', 'ui/ui_start_button.png'],
  ['art-source/ui/ui_feast_ready.png', 'ui/ui_feast_ready.png'],
  ['art-source/ui/ui_encore_ready.png', 'ui/ui_encore_ready.png'],
  ['art-source/ui/ui_aegis_ready.png', 'ui/ui_aegis_ready.png'],
  ['art-source/ui/ui_beat_ready.png', 'ui/ui_beat_ready.png'],
  // heroes
  ['art-source/heroes/hero_brisket.png', 'heroes/hero_brisket.png'],
  ['art-source/heroes/hero_brisket_attack.png', 'heroes/hero_brisket_attack.png'],
  ['art-source/heroes/hero_queen.png', 'heroes/hero_queen.png'],
  ['art-source/heroes/hero_queen_attack.png', 'heroes/hero_queen_attack.png'],
  ['art-source/buildings/bld_mageAltar_lv5.png', 'heroes/bld_mageAltar_lv5.png']
];
// the game's own sound effects, placed on the matching moments (src/Soundtrack.tsx)
for (const s of ['sfx_mortar_fire', 'sfx_mortar_impact', 'sfx_ui_click', 'sfx_upgrade', 'sfx_merge', 'sfx_building_placed', 'sfx_babycar_voice',
  'sfx_hero_feast', 'sfx_spell_lightning', 'sfx_spell_freeze', 'sfx_beat_drop', 'sfx_enemy_big_hit', 'sfx_mage_attack',
  'sfx_coin_collect', 'sfx_shake_collect', 'sfx_shark_voice', 'sfx_lirili_voice', 'sfx_pork_call', 'sfx_balloon_died', 'sfx_spell_brewed',
  'sfx_ability_unlocked', 'sfx_bicus_armor_break', 'sfx_quandale_dash', 'sfx_patapim_quake', 'sfx_toilet_surface', 'sfx_skeleton_rage',
  'sfx_vaca_impact', 'sfx_enemy_frozen', 'sfx_grunt_voice', 'sfx_wizard_voice_1', 'sfx_arrow_fire', 'sfx_guide_message', 'sfx_bomber_bomb_impact', 'sfx_wave_clear', 'sfx_achievement']) {
  FILES.push([`public/assets/audio/${s}.mp3`, `audio/${s}.mp3`]);
}
FILES.push(['public/assets/audio/sfx_breaker_blast.ogg', 'audio/sfx_breaker_blast.ogg']);
// The Hatsune Queen's Encore Cloak sound (supplied by Brady Messick; in the game since v0.15.8).
FILES.push(['public/assets/audio/sfx_queen_encore.mp3', 'audio/sfx_queen_encore.mp3']);
// The "Play Now" voice for the end card (supplied by Brady Messick; trailer only, kept in trailer/assets/).
FILES.push(['trailer/assets/play_now_voice.mp3', 'audio/play_now_voice.mp3']);
// every enemy's standing picture (the roster)
for (const k of ['grunt', 'slinger', 'shark', 'thief', 'bicus', 'frigo', 'quandale', 'bomber', 'balloon', 'vaca', 'bombo', 'tank', 'lirili',
  'patapim', 'grimace', 'babycar', 'breaker', 'toilet', 'pork', 'skeleton', 'yahu', 'neegy', 'bones', 'chimp']) {
  FILES.push([`art-source/enemies/enemy_${k}.png`, `enemies/enemy_${k}.png`]);
}

/** Pictures used as they are (backgrounds, and the button whose soft glow is part of it). */
const NO_TRIM = new Set(['art-source/title/title_bg.png', 'art-source/ui/ui_start_button.png']);

// the 16 special enemies' ability icons (v0.15.9)
for (const k of ['thief', 'breaker', 'babycar', 'toilet', 'balloon', 'pork', 'skeleton', 'vaca', 'yahu', 'lirili', 'patapim', 'bicus',
  'frigo', 'bombo', 'quandale', 'grimace']) {
  FILES.push([`art-source/ui/ui_enemy_ability_${k}.png`, `ui/ui_enemy_ability_${k}.png`]);
}
// the 10 merges' ability icons (config.merges abilityIcon), for the merge shots
for (const k of ['rolling_thunder', 'ballista_bolt', 'triple_strike', 'sky_net', 'shall_not_pass', 'triple_zap', 'reel_in', 'shatter',
  'barrel_burst', 'solar_lance']) {
  FILES.push([`art-source/ui/ui_ability_${k}.png`, `ui/ui_ability_${k}.png`]);
}

let copied = 0, kept = 0;
for (const [src, dst] of FILES) {
  const from = path.join(REPO, src), to = path.join(DEST, dst);
  if (!fs.existsSync(from)) { console.error('missing in the game: ' + src); process.exitCode = 1; continue; }
  fs.mkdirSync(path.dirname(to), { recursive: true });
  const a = fs.statSync(from);
  if (fs.existsSync(to) && fs.statSync(to).mtimeMs >= a.mtimeMs) { kept++; continue; }
  if (/\.png$/.test(src) && !NO_TRIM.has(src)) await sharp(from).trim({ threshold: 4 }).png().toFile(to);
  else fs.copyFileSync(from, to);
  copied++;
}
console.log(`game assets: ${copied} copied, ${kept} up to date -> ${path.relative(process.cwd(), DEST) || DEST}`);
