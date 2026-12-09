// How to Play's Buildings and Enemies tabs (v0.16.0, design doc section 7): category tabs, each a grid of cards that
// reflows to the screen and pages when full. Pure (no Phaser; tested in tests/howToPlayGrid.test.js): which tab each
// enemy and building goes in (derived from their data, so a new enemy or building lands in the right tab with no code
// change), what each card says, and how many columns and rows fit.
import { CONFIG } from './config.js';
import * as enemyText from './enemyText.js';
import {
  BUILDING_TYPES, DEFENSE_TYPES, ECONOMY_TYPES, RESEARCH_TYPES, UTILITY_TYPES, SPELL_TYPES, WALL_TYPES, HERO_TYPES, unlockTownHall
} from './logic/buildings.js';

// ---------- enemies ----------
export const ENEMY_TABS = [
  { key: 'ground', label: 'Ground' },
  { key: 'air', label: 'Air' },
  { key: 'ranged', label: 'Ranged' },
  { key: 'bosses', label: 'Bosses' },
  { key: 'spawned', label: 'Spawned' }
];
const ENEMY_TAB_KEYS = ENEMY_TABS.map((t) => t.key);
/** The design doc's Bosses: Da Baby Car and the Space-10+ giants (any other Space 10+ enemy, and every `boss: true`
 * enemy such as the v0.17 Brainrot Blimp and Crocadillo Catapult, joins them). */
export const BOSS_KINDS = ['babycar', 'lirili', 'patapim', 'grimace', 'glurbo'];
export const BOSS_SPACE = 10;

/** Every enemy kind: How to Play's order first, then any kind only the config has (a new one). */
export function allEnemyKinds() {
  const order = enemyText.ENEMY_ORDER || [];
  return [...new Set([...order, ...Object.keys(CONFIG.enemies)])].filter((k) => CONFIG.enemies[k]);
}

/**
 * An enemy's tab from its data: troops other enemies bring (droppedBy) are Spawned; raid bosses, the big giants and
 * anything of Space 10+ are Bosses; flyers are Air; ground enemies that attack from range (over half a tile) are
 * Ranged; the rest Ground.
 */
export function fallbackEnemyCategory(kind) {
  const c = CONFIG.enemies[kind];
  if (!c) return 'ground';
  if (c.droppedBy) return 'spawned';
  if (c.boss || BOSS_KINDS.includes(kind) || (c.space ?? 0) >= BOSS_SPACE) return 'bosses';
  if (c.type === 'air') return 'air';
  if (c.type === 'ranged' || (c.attackRange || 0) > 0.5) return 'ranged';
  return 'ground';
}

/** An enemy's tab: enemyText's enemyCategory when it has one (the enemy data's own say), else the fallback above. */
export function enemyCategoryOf(kind) {
  const f = enemyText.enemyCategory;
  const c = typeof f === 'function' ? f(kind) : null;
  return ENEMY_TAB_KEYS.includes(c) ? c : fallbackEnemyCategory(kind);
}

/** The wave an enemy first comes in (enemyText's enemyDebutWave when it has one), or null (spawned troops). */
export function enemyDebut(kind) {
  if (CONFIG.enemies[kind]?.droppedBy) return null; // a spawned troop's card names who brings it instead
  const f = enemyText.enemyDebutWave;
  const own = typeof f === 'function' ? f(kind) : undefined;
  if (own !== undefined) return own ?? null;
  const c = CONFIG.enemies[kind];
  if (!c || c.droppedBy) return null;
  if (c.boss && CONFIG.rules.babyCar) return CONFIG.rules.babyCar.fromWave;
  if (c.fromWave) return c.fromWave;
  const i = CONFIG.waves.findIndex((w) => (w[kind] || 0) > 0);
  return i >= 0 ? CONFIG.rules.waveStages[i] : null;
}

/** For sorting: a spawned troop sorts by the enemy that brings it. */
const debutKey = (kind) => enemyDebut(kind) ?? (CONFIG.enemies[kind]?.droppedBy ? enemyDebut(CONFIG.enemies[kind].droppedBy) ?? 999 : 999);

/** The enemies in a tab, in the order a player meets them (debut wave, then How to Play's order). */
export function enemyTabKinds(tab) {
  const all = allEnemyKinds();
  return all.filter((k) => enemyCategoryOf(k) === tab)
    .map((k, i) => ({ k, d: debutKey(k), i }))
    .sort((a, b) => a.d - b.d || a.i - b.i)
    .map((x) => x.k);
}

/** An enemy's Space (how much of a wave's capacity it takes); '?' until the data has it. */
export const enemySpace = (kind) => CONFIG.enemies[kind]?.space ?? '?';

/** The line under a card's name: "Wave 8", or for a spawned troop who brings it. */
export function enemyCardLine(kind) {
  const c = CONFIG.enemies[kind];
  if (c && c.droppedBy && CONFIG.enemies[c.droppedBy]) return `From ${CONFIG.enemies[c.droppedBy].name}`;
  const w = enemyDebut(kind);
  return w ? `Wave ${w}` : 'Endless waves';
}

// ---------- buildings ----------
export const BUILDING_TABS = [
  { key: 'economy', label: 'Economy' },
  { key: 'defenses', label: 'Defenses' },
  { key: 'walls', label: 'Walls' },
  { key: 'heroes', label: 'Heroes' }
];

/**
 * A building type's tab: Defenses (traps included), Walls, Heroes; everything else is Economy (the Village Hall,
 * economy, research, utility like DJ Babyface, the Fuel Station, and any new kind of building).
 */
export function buildingCategoryOf(type) {
  if (DEFENSE_TYPES.includes(type)) return 'defenses';
  if (WALL_TYPES.includes(type)) return 'walls';
  if (HERO_TYPES.includes(type)) return 'heroes';
  return 'economy';
}

/** Every building type: the known groups first (their own order), then any other in BUILDING_TYPES. */
export function allBuildingTypes() {
  return [...new Set(['townHall', ...ECONOMY_TYPES, ...RESEARCH_TYPES, ...UTILITY_TYPES, ...SPELL_TYPES, ...DEFENSE_TYPES, ...WALL_TYPES, ...HERO_TYPES, ...BUILDING_TYPES])];
}

/** The buildings in a tab, in the order they unlock (Village Hall level, then the list's order). */
export function buildingTabKinds(tab) {
  return allBuildingTypes().filter((t) => buildingCategoryOf(t) === tab)
    .map((t, i) => ({ t, v: unlockTownHall(t) || 0, i }))
    .sort((a, b) => a.v - b.v || a.i - b.i)
    .map((x) => x.t);
}

/** The line under a building card's name: where it unlocks. */
export const buildingCardLine = (type) => (type === 'townHall' ? 'Your base' : `Village Hall ${unlockTownHall(type)}`);

// ---------- the grid ----------
/** A card is at least this wide on the screen (real pixels): mouse screens, touch screens; and this tall. */
export const CARD_MIN = { mouse: 120, touch: 130, height: 150 };
export const CARD_GAP = 12;          // view px between cards
export const CARD_MAX_ASPECT = 1.45; // a card is at most this many times as tall as wide

/**
 * How the cards fit an area (view px) on a screen that shows the 1280 x 720 view at `scale` (screen px per view px):
 * as many columns as fit cards at least CARD_MIN wide on the screen (130 on touch screens), as many rows as fit
 * CARD_MIN.height, then pages. Returns { cols, rows, perPage, pages, cardW, cardH }.
 */
export function gridLayout({ areaW, areaH, scale = 1, touch = false, count = 0, gap = CARD_GAP }) {
  const s = scale > 0 ? scale : 1;
  const minW = (touch ? CARD_MIN.touch : CARD_MIN.mouse) / s, minH = CARD_MIN.height / s;
  const cols = Math.max(1, Math.floor((areaW + gap) / (minW + gap)));
  const rows = Math.max(1, Math.floor((areaH + gap) / (minH + gap)));
  const cardW = (areaW - gap * (cols - 1)) / cols;
  const cardH = Math.min((areaH - gap * (rows - 1)) / rows, cardW * CARD_MAX_ASPECT);
  const perPage = cols * rows;
  return { cols, rows, perPage, pages: Math.max(1, Math.ceil(count / perPage)), cardW, cardH };
}
