/** v0.24 balance harness: how each defense does on its own, at equal Defense Capacity, against set enemy mixes.
 *  Run: node scripts/sim-defense-roles.mjs [--level=10] [--wave=60] [--budget=6] [--perks=none|a|b|c]
 *       [--merged] [--types=cannon,archer] [--seconds=150] [--seeds=1,2,3]
 *  Every defense type gets the same capacity budget (copies = budget / its weight; a merged copy counts twice), placed
 *  in a ring around a Village Hall that can't fall, on the real map. Each mix comes in from four entrances with the
 *  health of wave `--wave`. Reported per mix: the share of the enemies' total health the defenses removed, the seconds
 *  until the last one fell (or "-" if any were left), damage per capacity point per second, defenses lost, and the
 *  Bitcoin the copies cost to build and upgrade. Uses the game's own simulate() step, so perks, weights, coverage and
 *  everything else in the logic apply. No heroes, spells, walls or support buildings: it measures the tower itself.
 */
import { parseArgs } from 'node:util';
import { CONFIG } from '../src/config.js';
import { GameState } from '../src/state/GameState.js';
import { MAP } from '../src/mapTiles.js';
import { DEFENSE_TYPES, createBuilding, footprintDims, capacityWeight, maxLevel, totalSpent, mergeConfig } from '../src/logic/buildings.js';
import { syncAbilityPicks, MAX_TIER, pathKeysOf } from '../src/logic/abilities.js';
import { canPlaceRect, footprintCenter } from '../src/logic/grid.js';
import { simulate, MAX_STEP } from '../src/logic/simulate.js';
import { PATHS } from '../src/logic/waves.js';
import { spawnEnemy } from '../src/logic/enemies.js';
import { scaledWaveComposition, waveStage } from '../src/logic/waves.js';
import { syncMastery } from '../src/logic/merge.js';
import { TUTORIAL_DONE_STEP } from '../src/logic/tutorial.js';

const v = parseArgs({ options: {
  level: { type: 'string', default: '10' }, wave: { type: 'string', default: '60' }, budget: { type: 'string', default: '6' },
  perks: { type: 'string', default: 'none' }, merged: { type: 'boolean' }, types: { type: 'string' },
  seconds: { type: 'string', default: '150' }, seeds: { type: 'string', default: '1,2,3' }
} }).values;

// The enemy mixes: how many of each, before the wave's health multiplier.
const MIXES = {
  swarm: { grunt: 24, keys: 16, chimp: 8, thief: 6 },
  tank: { tank: 5, bicus: 3, skeleton: 2, grimace: 1, glurbo: 1 },
  air: { bomber: 10, fruli: 14, bombo: 2, vaca: 2 },
  mixed: { grunt: 12, slinger: 6, tank: 3, bomber: 4, pork: 3, quandale: 3, ballerina: 4 }
};
const ENTRANCES = ['top', 'right', 'bottom', 'left'].filter((p) => PATHS.includes(p));

function rng(seed) {
  return () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** An empty village at Village Hall 20 with only its hall, which can't fall. */
function village(seed) {
  const gs = new GameState({ storage: null });
  gs.startNew();
  gs.rng = rng(seed);
  Object.assign(gs, { tutorialDone: true, tutorialStep: TUTORIAL_DONE_STEP, research: {}, mastery: {}, decor: [] });
  gs.save = () => true;
  gs.buildings = gs.buildings.filter((b) => b.type === 'townHall');
  const th = gs.buildings[0];
  th.level = 20;
  th.hp = 1e12;
  return gs;
}

/** `count` copies of `type` in a ring 4-6 tiles out from the hall, spread evenly. */
function placeRing(gs, type, count, level, merged) {
  const th = gs.buildings[0], c = footprintCenter(th);
  const { w, h } = footprintDims(type, 'x');
  const out = [];
  for (let i = 0; i < count; i++) {
    const a0 = (i / count) * Math.PI * 2;
    let placed = null;
    for (let r = 4; r <= 9 && !placed; r += 0.5) {
      for (let k = 0; k < 24 && !placed; k++) {
        const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.12;
        const col = Math.round(c.x + Math.cos(a) * r - w / 2), row = Math.round(c.y + Math.sin(a) * r - h / 2);
        if (canPlaceRect(gs.buildings, col, row, w, h)) placed = { col, row };
      }
    }
    if (!placed) throw new Error(`no room for ${type} #${i}`);
    const b = createBuilding(gs, type, placed.col, placed.row, level);
    if (merged) b.merged = true;
    gs.buildings.push(b);
    out.push(b);
  }
  return out;
}

function run(type, mixKey, seed) {
  const gs = village(seed);
  const top = maxLevel(type), level = Math.min(Number(v.level), top);
  const merged = !!v.merged && !!mergeConfig(type) && level === top;
  const weight = capacityWeight(type) * (merged ? 2 : 1);
  const count = Math.max(1, Math.floor(Number(v.budget) / weight));
  if (v.perks !== 'none' && pathKeysOf(type).includes(v.perks)) gs.research[type] = Array(MAX_TIER).fill(v.perks);
  if (merged) gs.mastery[type] = CONFIG.merges[type].mastery.tiers.length;
  const towers = placeRing(gs, type, count, level, merged);
  syncAbilityPicks(gs);
  if (merged) syncMastery(gs);
  const n = Number(v.wave), hpMult = scaledWaveComposition(waveStage(n), n).hpMultiplier;
  gs.wave = { ...gs.wave, phase: 'active', number: n, queues: {}, paths: ENTRANCES, spawnTimer: 0, hpMultiplier: hpMult, bountyEarned: 0, startBuildings: 1, lost: 0 };
  // Spawn the mix a few at a time from the four entrances.
  const queue = [];
  for (const [kind, k] of Object.entries(MIXES[mixKey])) for (let i = 0; i < k; i++) queue.push(kind);
  const r = gs.rng;
  for (let i = queue.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [queue[i], queue[j]] = [queue[j], queue[i]]; }
  let total = 0, t = 0, spawnAt = 0, clearedAt = null;
  const seconds = Number(v.seconds);
  while (t < seconds) {
    while (queue.length && t >= spawnAt) {
      const e = spawnEnemy(gs, queue.pop(), ENTRANCES[queue.length % ENTRANCES.length], hpMult);
      total += e.maxHp;
      spawnAt += 0.35;
    }
    simulate(gs, MAX_STEP);
    t += MAX_STEP;
    if (!queue.length && !gs.enemies.some((e) => e.alive)) { clearedAt = t; break; }
  }
  const left = gs.enemies.filter((e) => e.alive).reduce((s, e) => s + Math.max(0, e.hp), 0);
  const dealt = towers.reduce((s, b) => s + (b.dmg || 0), 0);
  const spent = count * (totalSpent(type, level) + (merged ? CONFIG.merges[type].cost.gold : 0));
  return {
    removed: total ? 1 - left / total : 0, clearedAt, lost: towers.filter((b) => b.destroyed).length,
    dps: dealt / Math.max(1, clearedAt ?? seconds) / Number(v.budget), count, spent
  };
}

const types = v.types ? v.types.split(',') : DEFENSE_TYPES.filter((t) => t !== 'mousetrap');
const seeds = v.seeds.split(',').map(Number);
const avg = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
console.log(`# level ${v.level}${v.merged ? ' merged' : ''}, wave ${v.wave} health, budget ${v.budget} capacity, perks ${v.perks}, ${seeds.length} seeds`);
console.log(['type', 'copies', 'Bitcoin', ...Object.keys(MIXES).map((m) => `${m}: removed% / clear s / dps per cap / lost`)].join('\t'));
for (const type of types) {
  const cells = [];
  let info = null;
  for (const mix of Object.keys(MIXES)) {
    const rs = seeds.map((s) => run(type, mix, s));
    info = rs[0];
    const cleared = rs.filter((x) => x.clearedAt !== null);
    cells.push(`${Math.round(avg(rs.map((x) => x.removed)) * 100)}% / ${cleared.length === rs.length ? Math.round(avg(cleared.map((x) => x.clearedAt))) : '-'} / ${Math.round(avg(rs.map((x) => x.dps)))} / ${avg(rs.map((x) => x.lost)).toFixed(1)}`);
  }
  console.log([type, info.count, info.spent.toLocaleString('en-US'), ...cells].join('\t'));
}
