/** Run from the worktree with node scripts/sim-maxed-base.mjs [--waves=100,125,150,175] [--seeds=7,14,4]
 *  --mode=siege models a candidate encounter at each number. --mode=live runs the game's actual wave.
 *  --escorts=1 benchmarks the ordinary troop budget. Multiply it to send more troop Space in the same time.
 *  --gap=1 uses ordinary spawn intervals. A fraction of 1 compresses the Siege reinforcements.
 *  --hands-off keeps the prepared base but skips mid-wave player actions.
 *  --hall=a|b|c|none picks the Village Hall's RV Lab path (v0.17; default a, Command).
 *  --tables prints proposed upgrade prices, bonuses, and caps without running battles.
 *  --base=legacy|value picks the VH20 village (v0.18). legacy (default): v0.17's maximum village from
 *  tests/fixtures/limits-v0.17.json, which fills exactly 147 Defense and 32 Economy points. value: the same 147
 *  points moved toward the types that held the most waves per point (docs/design/v0.18.0-design-capacity.md 9.2).
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { CONFIG } from '../src/config.js';
import { GameState } from '../src/state/GameState.js';
import { MAP } from '../src/mapTiles.js';
import { ABILITY_TYPES, LAB_GUIDE_DONE, MAX_TIER, syncAbilityPicks } from '../src/logic/abilities.js';
import { BELL_GUIDE } from '../src/logic/bell.js';
import {
  BUILDING_TYPES, DEFENSE_TYPES, HERO_TYPES, countOwned, createBuilding, footprintDims,
  isDefense, limitFor, maxHp, maxLevel, mergeConfig, capacityGroupOf, capacityUsed, capacityFor, CAPACITY_GROUPS
} from '../src/logic/buildings.js';
import { getCapacity } from '../src/logic/economy.js';
import { FUEL_GUIDE } from '../src/logic/fuelGuide.js';
import { canPlaceRect, footprintCenter } from '../src/logic/grid.js';
import { masteryTierCount, syncMastery } from '../src/logic/merge.js';
import { rpCap } from '../src/logic/researchPoints.js';
import { serializeGame, validateSave } from '../src/logic/save.js';
import { MAX_STEP } from '../src/logic/simulate.js';
import { spellSlots } from '../src/logic/spells.js';
import { TUTORIAL_DONE_STEP } from '../src/logic/tutorial.js';
import {
  applyCrowdCap, buildSpawnQueues, debutKindsAt, getWavePlan, nextWaveComposition, scaledWaveComposition,
  themedComposition, waveStage, withPacks
} from '../src/logic/waves.js';

const finale = CONFIG.rules.finale ?? { wave: 150, bosses: { babycar: 2, tropy: 2 } };
const step = MAX_STEP;
const hallLevel = 20;
const [hallCol, hallRow] = MAP.townHallAnchor;
const cx = hallCol + 1, cy = hallRow + 1;
const values = parseArgs({ options: {
  waves: { type: 'string', default: '100,125,150,175' }, seeds: { type: 'string', default: '7,14,4' },
  mode: { type: 'string', default: 'siege' }, gap: { type: 'string' }, escorts: { type: 'string' },
  tables: { type: 'boolean' }, 'hands-off': { type: 'boolean' }, hall: { type: 'string', default: 'a' },
  base: { type: 'string', default: 'legacy' }
} }).values;
assert(['legacy', 'value'].includes(values.base), 'Choose --base=legacy or --base=value');
// (v0.18) Capacity types have no per-type limit: their VH20 counts come from v0.17's maximum village, or from the
// value mix (F.L.O.C.K 8 -> 4, Tower of Rah 8 -> 6, Cannon 16 -> 14; Locklair +6, Gandolf +6, Firework +2).
const LEGACY_LIMITS = JSON.parse(readFileSync(new URL('../tests/fixtures/limits-v0.17.json', import.meta.url), 'utf8')).limits;
const VALUE_MIX = { cannon: 14, archer: 21, wizard: 12, firework: 6, flock: 4, ra: 6 };
const countFor = (type) => capacityGroupOf(type)
  ? (values.base === 'value' && VALUE_MIX[type] !== undefined ? VALUE_MIX[type] : (LEGACY_LIMITS[type] || [])[hallLevel - 1] ?? 0) // (types newer than v0.17's fixture: none)
  : limitFor(type, hallLevel);
assert(['siege', 'live'].includes(values.mode), 'Choose --mode=siege or --mode=live');
const escorts = Number(values.escorts ?? 1);
const gap = Number(values.gap ?? 1);
assert(Number.isSafeInteger(escorts) && escorts >= 1, 'Escort budget must be a positive integer');
assert(Number.isFinite(gap) && gap > 0 && gap <= 1, 'Use a gap fraction above zero and at most one');
assert(values.mode !== 'live' || (escorts === 1 && gap === 1), 'Live waves use their actual troop budget and spawn timing');

function numbers(csv) {
  const list = csv.split(',').map(Number);
  assert(list.every(n => Number.isSafeInteger(n) && n > 0), 'Expected comma-separated positive integers');
  return list;
}

function mulberry32(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) >>> 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Place each footprint legally. Each type covers several directions, with support inside the defenses,
// three concentric walls and a perimeter of anti-air towers covering the economy. A merge spends two slots.
function buildVillage(seed) {
  const state = new GameState({ storage: null, rng: mulberry32(seed) });
  state.tutorialDone = true;
  state.tutorialStep = TUTORIAL_DONE_STEP;
  state.bell.guide = BELL_GUIDE.done;
  state.fuelGuide = FUEL_GUIDE.done;
  state.labGuideStep = LAB_GUIDE_DONE;
  state.tipsOff = true;
  state.wallLevel = maxLevel('wall');
  function place(type, col, row, merged = false) {
    const { w, h } = footprintDims(type);
    if (!canPlaceRect(state.buildings, col, row, w, h).ok) return false;
    const b = createBuilding(state, type, col, row, maxLevel(type));
    if (merged) b.merged = true;
    state.buildings.push(b);
    return true;
  }
  function nearest(type, x, y, merged = false) {
    const spots = [];
    const { w, h } = footprintDims(type);
    for (let row = 0; row < MAP.rows; row++) {
      for (let col = 0; col < MAP.cols; col++) {
        spots.push({ col, row, d: (col + w / 2 - x) ** 2 + (row + h / 2 - y) ** 2 });
      }
    }
    spots.sort((a, b) => a.d - b.d);
    assert(spots.some(p => place(type, p.col, p.row, merged)), `No space for ${type}`);
  }
  assert(place('townHall', hallCol, hallRow));
  for (const radius of [5, 10, 16]) {
    for (let i = -radius; i <= radius; i++) {
      assert(place('wall', cx + i, cy - radius));
      assert(place('wall', cx + i, cy + radius));
      if (Math.abs(i) < radius) {
        assert(place('wall', cx - radius, cy + i));
        assert(place('wall', cx + radius, cy + i));
      }
    }
  }
  for (const [dx, dy] of [[-1, 0], [0, 1], [1, 0], [0, -1]]) nearest('wall', cx + dx * 17, cy + dy * 17);
  for (const [type, dx, dy] of [['mageAltar', 2, 0], ['altar', -3, 0], ['queenAltar', 0, 3], ['caseoAltar', -3, 3], ['dj', 0, -3], ['bell', 3, 3]]) {
    nearest(type, cx + dx, cy + dy);
  }
  let offset = 0;
  const economy = BUILDING_TYPES.filter(t => !isDefense(t) && !countOwned(state.buildings, t));
  const radii = { archer: 10.5, spear: 10.5, firework: 10.5, mousetrap: 13 };
  for (const type of [...economy, ...DEFENSE_TYPES]) {
    const slots = countFor(type);
    const mergeable = !!mergeConfig(type);
    const count = mergeable ? Math.ceil(slots / 2) : slots;
    const radius = radii[type] ?? (isDefense(type) ? 7.5 : 6);
    for (let i = 0; i < count; i++) {
      const angle = offset + i * 2 * Math.PI / count;
      nearest(type, cx + radius * Math.cos(angle), cy + radius * Math.sin(angle), mergeable && 2 * i + 1 < slots);
    }
    offset += Math.PI * (3 - Math.sqrt(5));
    if (mergeable) state.mastery[type] = masteryTierCount(type);
  }
  for (const type of BUILDING_TYPES) assert.equal(countOwned(state.buildings, type), countFor(type), type);
  for (const group of CAPACITY_GROUPS) {
    assert(capacityUsed(state, group) <= capacityFor(group, hallLevel), `${group} capacity over at VH${hallLevel}`);
  }
  const caps = { bitcoin: getCapacity(state), shakes: rpCap(state) };
  const paths = { archer: 'b', wizard: 'b', firework: 'b', flock: 'b', ra: 'b', ksi: 'b', house: 'b',
    altar: 'c', mageAltar: 'b', storage: 'b', shakeStorage: 'b', dj: 'b', mine: 'b' };
  for (const type of ABILITY_TYPES) state.research[type] = Array(MAX_TIER).fill(paths[type] ?? 'a');
  if (values.hall === 'none') delete state.research.townHall; else state.research.townHall = Array(MAX_TIER).fill(values.hall);
  syncAbilityPicks(state);
  syncMastery(state);
  for (const b of state.buildings) b.hp = maxHp(b);
  state.gold = getCapacity(state);
  state.researchPoints = rpCap(state);
  assert(validateSave(serializeGame(state)), 'The maxed fixture must be a loadable village');
  return { state, caps };
}

function proposalWave(n, escorts = 1) {
  const normal = scaledWaveComposition(waveStage(n), n);
  for (const [kind, cfg] of Object.entries(CONFIG.enemies)) {
    if (cfg.boss) normal[kind] = 0;
    else if (normal[kind] > 0) normal[kind] *= escorts;
  }
  const comp = themedComposition(normal, 'boss');
  for (const [kind, cfg] of Object.entries(CONFIG.enemies)) {
    if (cfg.boss) comp[kind] = finale.bosses[kind] ?? 0;
  }
  return withPacks(applyCrowdCap(comp), n);
}

function startBattle(state, n, mode) {
  state.wavesCleared = n - 1;
  // A village this far in has met every enemy due by now, and every boss that debuted on an earlier wave (the boss
  // schedule keeps met bosses in the same list; the one whose fromWave is n still debuts here).
  const bossesMet = Object.keys(CONFIG.enemies).filter(k => CONFIG.enemies[k].boss && CONFIG.enemies[k].fromWave < n);
  state.debuted = [...new Set([...debutKindsAt(n), ...bossesMet])];
  if (mode === 'live' && CONFIG.rules.finale && n > finale.wave) {
    state.finaleBeaten = true;
    state.endless = { start: finale.wave, best: n - 1,
      checkpoint: finale.wave + 10 * Math.floor((n - 1 - finale.wave) / 10) };
  }
  const paths = [...getWavePlan(state).paths];
  for (let i = 0; i < spellSlots(state); i++) assert(state.brewSpell(i % 2 ? 'rage' : 'heal').ok);
  assert(state.ringBell().ok);
  const live = mode === 'live';
  const comp = live ? nextWaveComposition(state) : proposalWave(n, escorts);
  assert(state.startWave().ok);
  const w = state.wave;
  if (!live) {
    // Only the benchmark's input changes. Spawning, AI, pathfinding, combat, reward and clear/loss use GameState.
    w.special = 'boss';
    w.packs = {};
    w.queues = buildSpawnQueues(comp, paths, w.packs);
    w.counts = Object.fromEntries(paths.map(p => {
      const counts = {};
      for (const kind of w.queues[p]) counts[kind] = (counts[kind] ?? 0) + 1;
      return [p, counts];
    }));
    w.hpMultiplier = comp.hpMultiplier * (CONFIG.rules.enemyHealth ?? 1); // (v0.18: every wave's flat health bonus, as triggerWave)
    w.pack = comp.pack;
    w.spawnPack = comp.pack;
  }
  const bosses = [];
  for (const [kind, cfg] of Object.entries(CONFIG.enemies)) {
    if (!cfg.boss) continue;
    const queued = paths.reduce((sum, p) => sum + (w.counts[p][kind] ?? 0), 0);
    assert.equal(queued, comp[kind] ?? 0, `Boss not queued: ${kind}`);
    if (queued) bosses.push(`${kind} x${queued}`);
  }
  state.startWaveNow();
  return { paths, bosses };
}

// Sample a player's actions once a second. Spend actual balances and charges. At most one paid rebuild
// per decision. Heal the Hall under pressure and boost the threatened flank while the spell lasts.
function play(state, hall, dj) {
  const threats = state.enemies.filter(e => e.alive && Math.hypot(e.x - cx, e.y - cy) < 10);
  if (state.hero && (state.hero.hp < state.hero.hpMax * 0.65 || threats.length >= 7)) state.useFeast();
  if (state.queen && (state.queen.hp < state.queen.hpMax * 0.65 || threats.length >= 7)) state.useEncore();
  if (hall.hp < maxHp(hall) * 0.8 || threats.length >= 9) state.useAegis();
  // v0.18: Captain Case-O floats a crowd around him (or when he's hurt).
  const c = state.caseo;
  if (c && (c.hp < c.hpMax * 0.65 || state.enemies.filter(e => e.alive && Math.hypot(e.x - c.x, e.y - c.y) < 3).length >= 4)) state.useZeroG();
  state.dropTheBeat(dj.id);
  if (hall.hp < maxHp(hall) * 0.87 && !state.activeSpells.some(s => s.kind === 'heal')) {
    const { x, y } = footprintCenter(hall);
    state.castSpell('heal', x, y);
  }
  if (threats.length >= 4 && !state.activeSpells.some(s => s.kind === 'rage')) {
    const rangeToHall = e => Math.hypot(e.x - cx, e.y - cy);
    const target = threats.reduce((closest, e) => rangeToHall(e) < rangeToHall(closest) ? e : closest);
    state.castSpell('rage', (cx + target.x) / 2, (cy + target.y) / 2);
  }
  const ruined = state.buildings.find(b => b.destroyed && (isDefense(b.type) || HERO_TYPES.includes(b.type)));
  if (ruined) state.repair(ruined.id);
}

function battle(wave, seed) {
  const { state } = buildVillage(seed);
  const hall = state.buildings.find(b => b.type === 'townHall');
  const dj = state.buildings.find(b => b.type === 'dj');
  const losses = new Set(), walls = new Set();
  let destructions = 0, hallMin = hall.hp;
  state.on('buildingDestroyed', ({ id, type }) => {
    if (type === 'wall') walls.add(id);
    else { losses.add(id); destructions++; }
  });
  const { paths, bosses } = startBattle(state, wave, values.mode);
  let ticks = 0;
  while (!state.gameOver && state.wavesCleared < wave) {
    if (ticks * step >= 7200) {
      const w = state.wave;
      console.error({ number: w.number, phase: w.phase, queued: Object.values(w.queues).map(q => q.length),
        alive: state.enemies.filter(e => e.alive).slice(0, 5).map(e => ({ kind: e.kind, x: e.x, y: e.y, hp: e.hp, target: e.targetId })),
        lost: losses.size, hallHp: hall.hp, cleared: state.wavesCleared });
      process.exitCode = 1;
      break;
    }
    if (!values['hands-off'] && state.wave.phase === 'active' && ticks % Math.round(1 / step) === 0) play(state, hall, dj);
    state.update(step);
    hallMin = Math.min(hallMin, hall.hp);
    ticks++;
  }
  const result = state.gameOver ? 'lost' : state.wavesCleared >= wave ? 'cleared' : 'time limit';
  console.log([wave, seed, paths.length, result, losses.size, destructions, walls.size,
    (100 * hallMin / maxHp(hall)).toFixed(1), Math.round(ticks * step), bosses.join('+') || 'none'].join('\t'));
}

// Scope alternative balance numbers to this headless trial. The live mode always uses the actual schedule.
function run(wave, seed) {
  const r = CONFIG.rules;
  const interval = r.spawnInterval, extra = r.spawnSpread.perEntrance, minRate = r.spawnSpread.minRate;
  const configuredWave = r.finale?.wave;
  try {
    if (values.mode === 'siege') {
      if (r.finale) r.finale.wave = wave;

      // The game stretches every spawn gap by the wave's crowd-cap pack factor (waves.js stepWaveSpawning). Extra escort
      // Space only raises that pack, so divide the extra back out: the same ~400 troops come at the ordinary 1x times,
      // each one stronger. A Siege built from these numbers must do the same (gap x the 1x pack, not the Siege's pack).
      const cadence = gap * proposalWave(wave).pack / proposalWave(wave, escorts).pack;
      r.spawnInterval *= cadence;
      r.spawnSpread.perEntrance *= cadence;
      if (minRate) r.spawnSpread.minRate = minRate / cadence;
    }
    battle(wave, seed);
  } finally {
    if (r.finale) r.finale.wave = configuredWave;
    r.spawnInterval = interval;
    r.spawnSpread.perEntrance = extra;
    if (minRate) r.spawnSpread.minRate = minRate;
  }
}

function tables() {
  const { state, caps } = buildVillage(1);
  console.log('VH20 capacity before research', caps);
  console.log('Village', state.buildings.filter(b => b.type !== 'wall').length, 'non-walls,',
    state.buildings.filter(b => b.merged).length, 'merged');
  console.log('Level\tBonus %\tBitcoin\tShakes');
  for (const level of [...Array.from({ length: 10 }, (_, i) => i + 1), 25, 50, 100]) {
    const cost = (base, cap) => Math.min(cap, Math.round(base * 1.1 ** (level - 1)));
    console.log([level, (50 * (1 - 0.97 ** level)).toFixed(2), cost(50000, 900000), cost(1500, 25000)].join('\t'));
  }
  assert(900000 <= caps.bitcoin && 25000 <= caps.shakes);
  state.research.shakeStorage = Array(MAX_TIER).fill('a');
  syncAbilityPicks(state);
  const fullShakes = rpCap(state);
  console.log('Maximum researched Shake capacity', fullShakes, 'bounds full-wallet purchases at', Math.floor(fullShakes / 1500));
  console.log('Overdrive tracks', DEFENSE_TYPES.length + HERO_TYPES.length);
}

if (values.tables) tables();
else {
  const playStyle = values['hands-off'] ? 'hands-off' : 'active';
  console.log(`Mode ${values.mode}, ${playStyle}, configured Siege ${finale.wave}, ${values.mode === 'live' ? 'production wave settings' : `escort budget x${escorts}, gap x${gap}`}, dt ${step}s`);
  console.log('Wave\tSeed\tPaths\tResult\tDistinct buildings lost\tLoss events\tWalls lost\tMin Hall HP %\tGame s\tBosses');
  for (const n of numbers(values.waves)) for (const seed of numbers(values.seeds)) run(n, seed);
}
