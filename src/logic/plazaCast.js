// Who stands on the main menu's plaza (v0.21, Brady: a live plaza instead of a fixed lineup). Your heroes on the left,
// a parade of the enemies you've met on the right, a few at a time, and a dark silhouette of the next enemy you'll
// meet. It all follows the config, so a new hero or enemy shows up here by itself. Pure (no Phaser): the backdrop
// (TitleBackdropScene) draws it.
import { CONFIG } from '../config.js';
import { HEROES } from '../heroList.js';
import { ENEMY_KINDS } from './enemies.js';
import { enemyDebutWave } from '../enemyText.js';
import { SFX, ENEMY_VOICE } from '../assetKeys.js';
import { TAP_LOUDNESS } from './tapLoudness.js';

/** At least this many kinds take turns in the parade, even before you've met that many (the first ones to come). */
export const PARADE_MIN_KINDS = 5;

/** The heroes whose altar stands in `buildings` (a save's list), in HEROES order; none built: the Brisket King. */
export function plazaHeroes(buildings) {
  const built = new Set((buildings || []).map((b) => b && b.type));
  const kinds = HEROES.filter((h) => built.has(h.altar)).map((h) => h.kind);
  return kinds.length ? kinds : [HEROES[0].kind];
}

/** Enemies that walk in on their own (not troops another enemy brings), with their debut wave, earliest first. */
function paradeKinds() {
  return ENEMY_KINDS
    .filter((k) => !CONFIG.enemies[k].droppedBy)
    .map((k) => ({ kind: k, wave: enemyDebutWave(k) }))
    .filter((e) => e.wave != null)
    .sort((a, b) => a.wave - b.wave || ENEMY_KINDS.indexOf(a.kind) - ENEMY_KINDS.indexOf(b.kind));
}

/** The enemies met by wave `wave` (their debut wave reached), earliest first; at least the first PARADE_MIN_KINDS. */
export function metEnemies(wave) {
  const all = paradeKinds();
  const met = all.filter((e) => e.wave <= (wave || 0));
  return (met.length >= PARADE_MIN_KINDS ? met : all.slice(0, PARADE_MIN_KINDS)).map((e) => e.kind);
}

/** The next enemy to meet after wave `wave`, not already in the parade: { kind, wave }, or null once you've met them all. */
export function nextEnemy(wave) {
  const shown = new Set(metEnemies(wave));
  return paradeKinds().find((e) => e.wave > (wave || 0) && !shown.has(e.kind)) || null;
}

/**
 * The next parade group: `size` kinds from `kinds`, none of them from `previous` when there are enough to choose
 * from, in random order (`rand` returns 0..1).
 */
export function paradeGroup(kinds, size, previous = [], rand = Math.random) {
  const take = (list, n) => {
    const left = [...list], out = [];
    while (out.length < n && left.length) out.push(left.splice(Math.min(left.length - 1, Math.floor(rand() * left.length)), 1)[0]);
    return out;
  };
  const fresh = take(kinds.filter((k) => !previous.includes(k)), size);
  return [...fresh, ...take(kinds.filter((k) => previous.includes(k)), size - fresh.length)];
}

/**
 * Where a parade group stands (v0.21.5, Brady: flyers above the group's heads). Walkers take the ground `slots`
 * (x, y = feet), spread out over them when there are fewer walkers than slots; flyers hover in a row above them, from
 * `air.x0` to `air.x1` at feet height `air.y`, every other one `air.lift` higher so neighbors never hide each other
 * (v0.21.6). Returns { kind, air, x, y } per kind, walkers first.
 */
export function paradeSpots(kinds, isAir, slots, air) {
  const walkers = kinds.filter((k) => !isAir(k)), flyers = kinds.filter((k) => isAir(k)), n = slots.length;
  const slotOf = (i) => slots[Math.min(n - 1, Math.round((i + 0.5) * n / walkers.length - 0.5))];
  const xOf = (j) => (flyers.length === 1 ? (air.x0 + air.x1) / 2 : air.x0 + (air.x1 - air.x0) * j / (flyers.length - 1));
  return [
    ...walkers.slice(0, n).map((kind, i) => ({ kind, air: false, x: slotOf(i).x, y: slotOf(i).y })),
    ...flyers.map((kind, j) => ({ kind, air: true, x: xOf(j), y: air.y - (j % 2 ? air.lift || 0 : 0) }))
  ];
}

// ---------- what a tapped menu character sounds like (v0.21.5, Brady) ----------
/** Enemies with no voice line but a sound of their own (in game). */
const ENEMY_SIGNATURE_SFX = {
  pork: SFX.porkCall, skeleton: SFX.skeletonRage, sixseven: SFX.sixSeven, steve: SFX.steveLevelUp,
  rizzler: SFX.rizzlerDazzle, tropy: SFX.tropyArrive, nick: SFX.nickArrive, keys: SFX.keysPack,
  breaker: SFX.breakerDeployed, toilet: SFX.toiletSurface, neegy: SFX.neegyHit, cheese: SFX.cheeseDefuse, // (v0.22.2: Tim Cheese)
  balloon: SFX.neegyHit, // v0.21.6 (Brady): the Neegy Balloon, its Neegy troops' attack
  tank: SFX.tropyArrive  // v0.21.6 (Brady): Tripi Tropi, the Tropy sound
};
/** The one sound for an enemy with neither (and for the next enemy's silhouette, which stays a secret). */
export const ENEMY_TAP_DEFAULT = SFX.enemyHitBig;
/** A tapped enemy: its voice line, else its own sound, else ENEMY_TAP_DEFAULT. */
export const enemyTapSound = (kind) => ENEMY_VOICE[kind] || ENEMY_SIGNATURE_SFX[kind] || ENEMY_TAP_DEFAULT;
/** A tapped hero (a HEROES row): its select voice, else its tapSfx. */
export const heroTapSound = (hero) => SFX[hero.selectSfx || hero.tapSfx] || ENEMY_TAP_DEFAULT;
/** The title's own cast: Gandolf's tower voice (a random line of the two), the archer's arrow, the Litman Mortar
 *  firing (the mortar and the Litman man hovering in the air), the Blade Gnome's tutorial message sound. */
export const CAST_TAP_SFX = {
  wizard: SFX.wizardVoice, archer: SFX.arrowFire, mortar: SFX.mortarFire, litman: SFX.mortarFire, gnome: SFX.guideMessage
};

/**
 * Every tap sound at the same loudness, and not too loud (v0.21.5, Brady): the volume that brings a sound from its
 * measured loudness (TAP_LOUDNESS, scripts/tap-loudness.mjs) to TAP_LEVEL.lufs, never pushing its peak past
 * TAP_LEVEL.peakDb and never more than TAP_LEVEL.maxGain times louder. Times the player's Sound effects level as usual.
 */
export const TAP_LEVEL = { lufs: -20, peakDb: -1, maxGain: 2, unmeasured: 0.5 };
export function tapVolume(key) {
  const m = TAP_LOUDNESS[key];
  if (!m) return TAP_LEVEL.unmeasured;
  const [lufs, peak] = m, gain = (db) => Math.pow(10, db / 20);
  return Math.round(Math.min(gain(TAP_LEVEL.lufs - lufs), gain(TAP_LEVEL.peakDb - peak), TAP_LEVEL.maxGain) * 1000) / 1000;
}
