// The sound-effect cue table. Every effect is one of the game's own sounds (or one Brady supplied), pinned to the
// moment on screen it belongs to, and played to the end of its file (src/audioMeta.json, measured by
// scripts/measure_audio.py), whatever the cut; the one exception is Da Baby Car's voice line, cut on purpose right
// after its last bass hit (with a short fade) where the battle music drops back in.
//
// Balance: the music plays at one steady level per track (levels.ts, no ducking). Each effect is set so its
// loudness while it sounds (its active RMS) sits at the music's loudness in that part of the trailer, or a little
// under it, and its peak never above PEAK_CAP. Each file's first hit (`onset`) is lined up on its moment.
import META from './audioMeta.json';
import { SPECIAL_GROUPS } from './enemies';
import { MUSIC_RMS } from './levels';
import { BABYCAR, CLIP_FRAMES, FPS, JINGLE, SCENES, SHOTS, TITLE_BEATS, beatsIn, f, secondBeat } from './timing';

export type Cue = { name: string; src: string; at: number; from: number; len: number; volume: number; fadeOut: number; target: number; soundEnd: number };
type Meta = { duration: number; onset: number; peakDb: number; soundEnd: number; activeRmsDb: number };
const meta = META as Record<string, Meta>;

/** No effect peaks above this on its own (dBFS). */
export const PEAK_CAP = -4.5;

/**
 * A cue whose first hit lands at trailer time `at`. `target`: the loudness it is brought to (dB, active RMS);
 * `cut`: seconds into the file where it stops (with a `fade`-second fade), else it plays to its end.
 */
const cue = (name: string, src: string, at: number, target: number, { cut, fade = 0 }: { cut?: number; fade?: number } = {}): Cue => {
  const m = meta[src];
  if (!m) throw new Error('no audio meta for ' + src + ' (run scripts/measure_audio.py)');
  const start = at - m.onset;
  const volume = Math.min(Math.pow(10, (target - m.activeRmsDb) / 20), Math.pow(10, (PEAK_CAP - m.peakDb) / 20));
  const len = cut ? Math.round(cut * FPS) : Math.ceil(m.duration * FPS) + 2;
  return { name, src, at, from: f(start), len, volume, fadeOut: Math.round(fade * FPS), target, soundEnd: start + (cut ?? m.soundEnd) };
};
/** Trailer time of frame `fr` of a clip that starts at shot time t0 with `from` frames trimmed. */
const ct = (t0: number, fr: number, from = 0) => t0 + (fr - from) / FPS;

const R = SHOTS.reveal, A = SHOTS.action, EN = SHOTS.enemies;
const heroHit = (t0: number, t1: number) => t0 + secondBeat(t0, t1) / FPS;
/** Loudness targets: the music's own loudness in each part (levels.ts), and a little under it for small sounds. */
const T = { jingle: MUSIC_RMS.jingle, title: MUSIC_RMS.title, battle: MUSIC_RMS.attack, under: MUSIC_RMS.attack - 3 };
/** The game's own sound for each special enemy's ability (src/assetKeys.js), where it has one. */
const TILE_SFX: Record<string, string> = {
  lirili: 'sfx_patapim_quake.mp3', toilet: 'sfx_toilet_surface.mp3', pork: 'sfx_pork_call.mp3', quandale: 'sfx_quandale_dash.mp3',
  balloon: 'sfx_balloon_died.mp3', vaca: 'sfx_vaca_impact.mp3', bicus: 'sfx_bicus_armor_break.mp3', skeleton: 'sfx_skeleton_rage.mp3',
  breaker: 'sfx_breaker_blast.ogg'
};

export const SFX: Cue[] = [
  // opening: the mortar fires on the jingle's hit (well under the jingle)
  cue('Mortar fires (opening)', 'sfx_mortar_fire.mp3', JINGLE.hit, T.jingle - 6),
  // the four title-screen characters step in (scene 2), each with its own game sound, under the title theme
  cue('Litman steps in (the mortar fires)', 'sfx_mortar_fire.mp3', TITLE_BEATS[13] + 0.05, T.title - 3),
  cue('Gandolf steps in (his voice)', 'sfx_wizard_voice_1.mp3', TITLE_BEATS[14] + 0.05, T.title - 2),
  cue('Locklair steps in (an arrow)', 'sfx_arrow_fire.mp3', TITLE_BEATS[15] + 0.05, T.title - 3),
  cue('Blade Gnome steps in (Bitcoin collected)', 'sfx_coin_collect.mp3', TITLE_BEATS[16] + 0.05, T.title - 3),
  // into battle
  cue('START GAME pressed', 'sfx_ui_click.mp3', SCENES.battle[0] + 0.58, T.title),
  cue('Village: first hit', 'sfx_mortar_impact.mp3', SCENES.battle[0] + 2.12, T.under),
  // gameplay reveal (clip frames from the capture sessions)
  cue('Edit Mode: building dropped', 'sfx_building_placed.mp3', ct(R.build, CLIP_FRAMES.editDrop), T.battle),
  cue('Upgrade button', 'sfx_ui_click.mp3', ct(R.upgrade, 12), T.under),
  cue('Defense upgraded', 'sfx_upgrade.mp3', ct(R.upgrade, CLIP_FRAMES.upgradeBuy), T.battle),
  cue('Village Hall: Upgrade button', 'sfx_ui_click.mp3', ct(R.hall, 12), T.under),
  cue('Village Hall upgraded', 'sfx_upgrade.mp3', ct(R.hall, CLIP_FRAMES.hallBuy), T.battle),
  cue('Merge button', 'sfx_ui_click.mp3', ct(R.merge, 10), T.under),
  cue('Merge confirmed', 'sfx_ui_click.mp3', ct(R.merge, 60), T.under),
  cue('Merged', 'sfx_merge.mp3', ct(R.merge, CLIP_FRAMES.mergeTap), T.battle),
  cue('Bitcoin collected', 'sfx_coin_collect.mp3', ct(R.collect, CLIP_FRAMES.mineTap), T.battle),
  cue('Shakes collected', 'sfx_shake_collect.mp3', ct(R.collect, CLIP_FRAMES.collectorTap), T.battle),
  // the break: Da Baby Car's own voice line, cut right after its last bass hit, where the music drops back in
  cue('Da Baby Car voice line', 'sfx_babycar_voice.mp3', BABYCAR.start + 0.714, T.battle + 5, { cut: BABYCAR.cut, fade: BABYCAR.cut - BABYCAR.lastBassHit - 0.05 }),
  // the drop
  cue('The drop: Da Baby Car crashes in', 'sfx_mortar_impact.mp3', A.boss, T.under),
  cue('RV Lab: Research', 'sfx_ui_click.mp3', ct(A.rvlab, 15), T.under),
  cue('RV Lab: perk picked', 'sfx_ui_click.mp3', ct(A.rvlab, 60), T.under),
  cue('RV Lab: perk researched', 'sfx_ability_unlocked.mp3', ct(A.rvlab, CLIP_FRAMES.perkBuy), T.battle),
  cue('Brisket Feast', 'sfx_hero_feast.mp3', heroHit(A.feast, A.encore), T.battle),
  cue('Encore Cloak (Hatsune Queen ability)', 'sfx_queen_encore.mp3', heroHit(A.encore, A.aegis), T.battle - 3),
  cue('Arcane Aegis (Locklair Mage)', 'sfx_mage_attack.mp3', heroHit(A.aegis, A.fuel), T.battle),
  cue('Fuel Station: Brew', 'sfx_ui_click.mp3', ct(A.fuel, 50, CLIP_FRAMES.brew1 - secondBeat(A.fuel, A.lightning)), T.under),
  cue('Spell brewed (Energy Drink)', 'sfx_spell_brewed.mp3', ct(A.fuel, CLIP_FRAMES.brew1, CLIP_FRAMES.brew1 - secondBeat(A.fuel, A.lightning)), T.battle),
  cue('Spell brewed (Ice Bag)', 'sfx_spell_brewed.mp3', ct(A.fuel, CLIP_FRAMES.brew2, CLIP_FRAMES.brew1 - secondBeat(A.fuel, A.lightning)), T.battle),
  cue('Lightning Strike', 'sfx_spell_lightning.mp3', ct(A.lightning, CLIP_FRAMES.lightning, CLIP_FRAMES.lightning - 10), T.battle),
  cue('Ice Bag: Freeze', 'sfx_spell_freeze.mp3', ct(A.freeze, CLIP_FRAMES.freeze, CLIP_FRAMES.freeze - 8), T.battle),
  cue('Drop the Beat', 'sfx_beat_drop.mp3', heroHit(A.dj, A.night), T.battle),
  // the 8 normal enemies pop in on the beat (soft)
  ...beatsIn(EN.normal, EN.quad1).slice(0, 8).map((b, i) => cue(`Enemy pops in ${i + 1}/8`, 'sfx_enemy_big_hit.mp3', b + 2 / FPS, T.under - 2)),
  // the 16 special enemies: as each tile pops in, its own sound from the game where it has one
  ...[EN.quad1, EN.quad2, EN.quad3, EN.quad4].flatMap((t0, q) => {
    const t1 = [EN.quad2, EN.quad3, EN.quad4, EN.end][q];
    const beats = beatsIn(t0, t1);
    return SPECIAL_GROUPS[q].flatMap((e, i) => (TILE_SFX[e.kind] ? [cue(`${e.name} (tile)`, TILE_SFX[e.kind], (beats[i] ?? beats[0]) + 3 / FPS, T.under)] : []));
  }),
  // the end card: the "Play Now" voice as the card appears
  cue('"Play Now" voice', 'play_now_voice.mp3', SCENES.playNow[0] + 4 / FPS + 0.08, T.battle)
];
