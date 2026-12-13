// Who stands on the main menu's plaza (v0.21, Brady: a live plaza instead of a fixed lineup). Your heroes on the left,
// a parade of the enemies you've met on the right, a few at a time, and a dark silhouette of the next enemy you'll
// meet. It all follows the config, so a new hero or enemy shows up here by itself. Pure (no Phaser): the backdrop
// (TitleBackdropScene) draws it.
import { CONFIG } from '../config.js';
import { HEROES } from '../heroList.js';
import { ENEMY_KINDS } from './enemies.js';
import { enemyDebutWave } from '../enemyText.js';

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
