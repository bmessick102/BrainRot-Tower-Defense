// v0.16: the Village Bell (src/logic/bell.js): the ruin every village has, its rebuild, Ring the Bell, the pulses, its
// RV Lab tree and guide.
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import { GameState } from '../src/state/GameState.js';
import { makeStateWithTownHall, addBuilding, addEnemy, shakeCapAt } from './helpers.js';
import { checkUpgrade, upgradeCost, maxLevel, levelStats, isBellRuin, createBuilding } from '../src/logic/buildings.js';
import {
  getBell, bellRuinSpot, bellStats, checkRing, ringBell, bellBoost, bellGnomeBoost, stepBell, pushFromBell,
  BELL_GUIDE, bellGuideStep, isBellGuideVisible, bellGuideCurrent, startBellGuideIfDue, bellClock, validBellState, deserializeBell
} from '../src/logic/bell.js';
import { mineProduction } from '../src/logic/economy.js';
import { collectorProduction } from '../src/logic/shakes.js';
import { findNearestBuilding } from '../src/logic/enemies.js';
import { damageBuilding } from '../src/logic/combat.js';
import { getNav } from '../src/logic/pathfinding.js';
import { checkWaveCleared } from '../src/logic/waves.js';
import { createLayoutDraft, storeAll, checkDraftPlacement, shiftLayout } from '../src/logic/layout.js';
import { serializeGame, parseSave, validateSave, SAVE_VERSION } from '../src/logic/save.js';
import { ABILITIES } from '../src/abilityConfig.js';
import { TUTORIAL_DONE_STEP } from '../src/logic/tutorial.js';

function memoryStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}

/** A started village at Village Hall `vh` with plenty of Bitcoin, tutorial done. */
function village(vh = 5) {
  const gs = new GameState({ storage: memoryStorage() });
  gs.startNew();
  gs.townHall.level = vh;
  gs.tutorialDone = true;
  gs.tutorialStep = TUTORIAL_DONE_STEP;
  gs.decor = []; // (no trees in the way of the mechanics below)
  gs.gold = 1e7;
  gs.capacity; // (getter)
  return gs;
}

/** A plain test state with a bell of `level` at (10, 10) and the wave on. */
function bellState(level = 1, picks = null) {
  const s = makeStateWithTownHall({ clock: { phase: 'day', t: 0 }, research: picks ? { bell: picks } : {} }, 10);
  const b = addBuilding(s, 'bell', 10, 10, level);
  s.wave.phase = 'active';
  return { s, b };
}

describe('the ruin', () => {
  it('every new village starts with it at (25, 29), level 0, clear of the tutorial starter base', () => {
    const gs = new GameState({ storage: memoryStorage() });
    gs.startNew();
    const b = getBell(gs);
    expect(b).toMatchObject({ type: 'bell', level: 0, col: 25, row: 29 });
    expect(isBellRuin(b)).toBe(true);
    expect(gs.skipTutorial()).toBe(true);
    expect(getBell(gs)).toMatchObject({ level: 0, col: 25, row: 29 });
    expect(validateSave(JSON.parse(JSON.stringify(serializeGame(gs))))).toBe(true);
  });

  it('a taken spot: the nearest free 2x2 grass spot', () => {
    expect(bellRuinSpot([])).toEqual({ col: 25, row: 29 });
    const s = makeStateWithTownHall();
    const cannon = createBuilding(s, 'cannon', 25, 29, 1);
    const spot = bellRuinSpot([cannon]);
    expect(spot).not.toEqual({ col: 25, row: 29 });
    expect(Math.max(Math.abs(spot.col - 25), Math.abs(spot.row - 29))).toBe(2); // the first ring clear of the 2x2 cannon
  });

  it('enemies ignore it: not a target, never damaged, walked over', () => {
    const s = makeStateWithTownHall({}, 3);
    const ruin = addBuilding(s, 'bell', 10, 10, 0);
    expect(findNearestBuilding(s, 10.5, 10.5)).not.toBe(ruin);
    damageBuilding(s, ruin, 5000);
    expect(ruin.destroyed).toBe(false);
    expect(getNav(s).occ[10 * 52 + 10]).toBe(null);
    ruin.level = 1; // rebuilt: a building like any other
    expect(findNearestBuilding(s, 10.5, 10.5)).toBe(ruin);
  });

  it("can't move or go in the hotbar until rebuilt (Remove All skips it; Shift moves it with the rest)", () => {
    const gs = village();
    const bell = getBell(gs);
    expect(gs.moveBuilding(bell.id, 30, 32).ok).toBe(false);
    const draft = createLayoutDraft(gs);
    storeAll(gs, draft);
    expect(draft.stored).not.toContain(bell.id);
    expect(checkDraftPlacement(gs, draft, bell.id, 30, 32).ok).toBe(false);
    const before = { ...draft.pos[bell.id] };
    expect(shiftLayout(gs, draft, 1, 0).ok).toBe(true);
    expect(draft.pos[bell.id]).toMatchObject({ col: before.col + 1, row: before.row });
    bell.level = 1;
    expect(gs.moveBuilding(bell.id, 30, 32).ok).toBe(true);
  });
});

describe('rebuild and levels', () => {
  it('Level 1 (the rebuild) needs Village Hall 3 and 2,000 Bitcoin; Levels 2-10 need Halls 4, 5, 6, 8, 9, 11, 12, 14, 16', () => {
    expect(maxLevel('bell')).toBe(10); // (v0.16.1: was 5)
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((l) => upgradeCost('bell', l))).toEqual([2000, 6000, 10000, 20000, 40000, 70000, 120000, 180000, 250000, 350000]);
    expect([1, 3, 5, 7, 9].map((l) => levelStats('bell', l).hp)).toEqual([1000, 1250, 1563, 1953, 2441]); // (the old Levels 1-5)
    const gs = village(2);
    const bell = getBell(gs);
    expect(checkUpgrade(gs, bell)).toMatchObject({ ok: false, reason: 'Requires VH3', cost: 2000 });
    gs.townHall.level = 3;
    expect(checkUpgrade(gs, bell).ok).toBe(true);
    expect(gs.upgradeBuilding(bell.id).ok).toBe(true);
    expect(bell.level).toBe(1);
    expect(checkUpgrade(gs, bell).reason).toBe('Requires VH4');
    for (const [vh, lv] of [[4, 2], [5, 3], [6, 4], [8, 5], [9, 6], [11, 7], [12, 8], [14, 9], [16, 10]]) {
      gs.townHall.level = vh - 1;
      expect(checkUpgrade(gs, bell).ok).toBe(false);
      gs.townHall.level = vh;
      gs.gold = 1e7; // (gold is kept under the storage cap)
      gs.researchPoints = 1e6;
      expect(gs.upgradeBuilding(bell.id).ok).toBe(true);
      expect(bell.level).toBe(lv);
    }
    expect(checkUpgrade(gs, bell).reason).toBe('Max level');
  });

  // v0.16.1 (Brady): every upgrade costs Bitcoin and Shakes (the rebuild Bitcoin only); each fits its hall's caps.
  it('Levels 2-10 cost Bitcoin and Shakes, both spent; short of either, it is refused', () => {
    expect(levelStats('bell', 1).shakes).toBeUndefined();
    for (let l = 2; l <= 10; l++) {
      const st = levelStats('bell', l);
      expect(st.shakes, `Lv${l}`).toBeGreaterThan(0);
      expect(st.shakes, `Lv${l}`).toBeLessThanOrEqual(shakeCapAt(st.townHall));
      expect(levelStats('bell', l).ringBoost).toBeGreaterThan(levelStats('bell', l - 1).ringBoost);
      expect(levelStats('bell', l).hp).toBeGreaterThan(levelStats('bell', l - 1).hp);
    }
    const gs = village(4);
    const bell = getBell(gs);
    gs.upgradeBuilding(bell.id);
    gs.gold = 6000; gs.researchPoints = 199;
    expect(checkUpgrade(gs, bell)).toMatchObject({ ok: false, cost: 6000, currency: 'gold', shakes: 200 });
    expect(checkUpgrade(gs, bell).reason).toMatch(/Shake/);
    gs.researchPoints = 200; gs.gold = 5999;
    expect(checkUpgrade(gs, bell).ok).toBe(false);
    gs.gold = 6000;
    expect(gs.upgradeBuilding(bell.id).ok).toBe(true);
    expect([gs.gold, gs.researchPoints, bell.level]).toEqual([0, 0, 2]);
  });

  it("an older save's bell (5 levels) moves to the same picture: old Level n is Level 2n - 1", () => {
    const gs = village(20);
    const bell = getBell(gs);
    const old = JSON.parse(JSON.stringify(serializeGame(gs)));
    old.version = 10;
    for (const [from, to] of [[0, 0], [1, 1], [2, 3], [3, 5], [4, 7], [5, 9]]) {
      old.buildings.find((b) => b.id === bell.id).level = from;
      const r = parseSave(JSON.stringify(old));
      expect(r.status).toBe('ok');
      expect(r.data.version).toBe(SAVE_VERSION);
      expect(r.data.buildings.find((b) => b.id === bell.id).level, `old Lv${from}`).toBe(to);
    }
  });

  it('the shop never sells a second one', () => {
    const gs = village(10);
    expect(gs.placeNew('bell', 30, 32).ok).toBe(false);
  });
});

describe('Ring the Bell', () => {
  it('between waves; ready again after its cooldown of play time or when a wave is cleared, whichever comes first (v0.22.4)', () => {
    const gs = village(3);
    const bell = getBell(gs);
    expect(checkRing(gs)).toMatchObject({ ok: false, reason: 'Rebuild it first' });
    gs.upgradeBuilding(bell.id);
    expect(checkRing(gs).ok).toBe(true);
    expect(gs.ringBell()).toMatchObject({ ok: true, seconds: 60, boost: 1.5 });
    expect(gs.bell).toMatchObject({ cooldownT: CONFIG.bell.cooldown, boostT: 60 });
    expect(checkRing(gs)).toMatchObject({ ok: false, reason: 'Ready in 5:00 or after a wave' });
    // Play time, waves or not: the boost runs out first, then the cooldown.
    for (let t = 0; t < 61; t += 0.5) stepBell(gs, 0.5);
    expect(gs.bell.boostT).toBe(0);
    expect(checkRing(gs).reason).toBe(`Ready in ${bellClock(CONFIG.bell.cooldown - 61)} or after a wave`);
    for (let t = 61; t < CONFIG.bell.cooldown + 0.5; t += 0.5) stepBell(gs, 0.5);
    expect(gs.bell.cooldownT).toBe(0);
    expect(checkRing(gs).ok).toBe(true);
    gs.wave.phase = 'active';
    expect(checkRing(gs)).toMatchObject({ ok: false, reason: 'Between waves only' });
    // ...or a cleared wave, if that comes first.
    gs.wave.phase = 'idle';
    expect(gs.ringBell().ok).toBe(true);
    for (let t = 0; t < 30; t += 0.5) stepBell(gs, 0.5);
    expect(gs.bell.cooldownT).toBe(CONFIG.bell.cooldown - 30);
    gs.wave.phase = 'active';
    gs.enemies = [];
    expect(checkWaveCleared(gs)).toBe(true);
    expect(gs.bell.cooldownT).toBe(0);
    expect(checkRing(gs).ok).toBe(true);
  });

  it('an older save that rang this break loads ready (v0.22.3)', () => {
    expect(validBellState({ rungThisBreak: true, boostT: 20, guide: 0 })).toBe(true);
    expect(deserializeBell({ rungThisBreak: true, boostT: 20, guide: 0 })).toEqual({ cooldownT: 0, boostT: 20, guide: 0 });
    expect(validBellState({ cooldownT: 120, boostT: 0, guide: 0 })).toBe(true);
    expect(validBellState({ cooldownT: -1, boostT: 0, guide: 0 })).toBe(false);
  });

  it('boosts Bitcoin Mines and Shake Collectors x1.5 ... x2.75 for 60 ... 100 s, not gnome trips', () => {
    const want = [[1.5, 60], [1.6, 60], [1.75, 60], [1.85, 65], [2, 70], [2.1, 70], [2.25, 75], [2.35, 80], [2.5, 90], [2.75, 100]];
    for (let lv = 1; lv <= 10; lv++) {
      const s = makeStateWithTownHall({ clock: { phase: 'day', t: 0 } }, 20);
      addBuilding(s, 'bell', 10, 10, lv);
      const mine = addBuilding(s, 'mine', 14, 10, 1);
      const col = addBuilding(s, 'shakeCollector', 14, 14, 1);
      const base = mineProduction(s, mine), cbase = collectorProduction(col, s);
      const r = ringBell(s);
      expect([r.boost, r.seconds]).toEqual(want[lv - 1]);
      expect(mineProduction(s, mine)).toBeCloseTo(base * want[lv - 1][0]);
      expect(collectorProduction(col, s)).toBeCloseTo(cbase * want[lv - 1][0]);
      expect(bellGnomeBoost(s)).toBe(1);
      stepBell(s, want[lv - 1][1] - 0.05);
      expect(bellBoost(s)).toBe(want[lv - 1][0]);
      stepBell(s, 0.1);
      expect(bellBoost(s)).toBe(1);
    }
  });

  it('Richer perks: +15 s, +0.25x, gnome trips, +15 s, +0.25x', () => {
    const fx = (picks) => { const { b } = bellState(1, picks); return bellStats(b); };
    expect(fx(['c'])).toMatchObject({ seconds: 75, boost: 1.5, gnomes: false });
    expect(fx(['c', 'c'])).toMatchObject({ seconds: 75, boost: 1.75 });
    expect(fx(['c', 'c', 'c'])).toMatchObject({ gnomes: true });
    expect(fx(['c', 'c', 'c', 'c', 'c'])).toMatchObject({ seconds: 90, boost: 2, gnomes: true });
    const { s } = bellState(1, ['c', 'c', 'c']);
    s.wave.phase = 'idle';
    ringBell(s);
    expect(bellGnomeBoost(s)).toBe(1.75);
  });

  it('a tree with unique tier names on all three paths', () => {
    const names = ['a', 'b', 'c'].flatMap((p) => ABILITIES.bell[p].tiers.map((t) => t.name));
    expect(new Set(names).size).toBe(15);
    expect(ABILITIES.bell.a.name).toBe('Louder');
  });
});

describe('pulses', () => {
  it('only in a wave and only while an enemy is within the radius: every 8 s, radius 4 (6 s and 5 from Level 9)', () => {
    const { s, b } = bellState(1);
    const events = s.events;
    const far = addEnemy(s, 'grunt', 11 + 5, 11);
    stepBell(s, 20);
    expect(events.filter((e) => e.name === 'bellPulse')).toHaveLength(0);
    far.x = 11 + 3.5; // inside 4 tiles of the center (11, 11)
    for (let i = 0; i < 79; i++) stepBell(s, 0.1);
    expect(events.filter((e) => e.name === 'bellPulse')).toHaveLength(0);
    stepBell(s, 0.11);
    expect(events.filter((e) => e.name === 'bellPulse')).toHaveLength(1);
    expect(far.x).toBeCloseTo(11 + 4.5, 5); // pushed 1 tile straight away
    s.wave.phase = 'idle';
    stepBell(s, 30);
    expect(b.pulseT).toBe(0);
    const l9 = bellStats({ ...b, level: 9 });
    expect([l9.every, l9.radius]).toEqual([6, 5]);
  });

  it('pushes by weight (v0.24: a heavy one 0.25 tile, a boss not at all; Thunder Bell: heavy ones half), flyers freely, stops ground enemies at a wall, cuts a dash', () => {
    const { s } = bellState(1);
    const boss = addEnemy(s, 'lirili', 14, 11);
    expect(pushFromBell(s, boss, 11, 11, 1)).toBe(0); // immovable
    const heavy = addEnemy(s, 'grimace', 11, 8);
    expect(pushFromBell(s, heavy, 11, 11, 1)).toBeCloseTo(0.25);
    const fly = addEnemy(s, 'fruli', 11, 14);
    expect(pushFromBell(s, fly, 11, 11, 1)).toBe(1);
    expect(fly.y).toBeCloseTo(15);
    expect(fly.knockFlashT).toBe(0.3);
    addBuilding(s, 'wall', 15, 20, 1);
    const g = addEnemy(s, 'grunt', 15.5, 19.6);
    expect(pushFromBell(s, g, 15.5, 15, 1)).toBeLessThan(0.5); // the wall's tile starts at row 20
    expect(g.y).toBeLessThan(20);
    const q = addEnemy(s, 'quandale', 11, 13, { dashT: 1.2, dashTargetId: 'b1' });
    pushFromBell(s, q, 11, 11, 1);
    expect(q.dashT).toBe(0);
    expect(q.dashTargetId).toBe(null);
    const thunder = bellState(1, ['a', 'a', 'a', 'a', 'a']);
    const st = bellStats(thunder.b);
    expect(st).toMatchObject({ radius: 6, push: 1.25, resistCap: 0.5, slow: 0.3, slowSeconds: 2 });
    const heavy2 = addEnemy(thunder.s, 'grimace', 14, 11);
    expect(pushFromBell(thunder.s, heavy2, 11, 11, st.push, st.resistCap)).toBeCloseTo(0.625); // 75% weight counts as 50%
    const boss2 = addEnemy(thunder.s, 'lirili', 11, 14);
    expect(pushFromBell(thunder.s, boss2, 11, 11, st.push, st.resistCap)).toBe(0);    // a boss stays immune
  });

  it('Faster perks: 1 s sooner x3, Quick Ears starts the timer 1 tile out, Echo Toll rings again 0.6 s later', () => {
    const { s, b } = bellState(1, ['b', 'b', 'b', 'b', 'b']);
    expect(bellStats(b)).toMatchObject({ every: 5, sense: 1, echoPush: 0.5, echoDelay: 0.6 });
    const e = addEnemy(s, 'grunt', 11 + 4.8, 11); // outside the radius (4), inside radius + 1
    stepBell(s, 5.1);
    expect(s.events.filter((x) => x.name === 'bellPulse')).toHaveLength(0); // charged, waiting for one inside
    e.x = 11 + 3;
    stepBell(s, 0.05);
    expect(s.events.filter((x) => x.name === 'bellPulse')).toHaveLength(1);
    expect(e.x).toBeCloseTo(15);
    stepBell(s, 0.61);
    const pulses = s.events.filter((x) => x.name === 'bellPulse');
    expect(pulses).toHaveLength(2);
    expect(pulses[1].data.echo).toBe(true);
    expect(e.x).toBeCloseTo(15.5); // (still within 4 tiles: the echo pushed it 0.5 more)
  });
});

describe('the Bell guide', () => {
  it('starts on the rebuild, finishes on Ring then Next, Next; saved', () => {
    const gs = village(3);
    const bell = getBell(gs);
    expect(bellGuideStep(gs)).toBe(BELL_GUIDE.off);
    gs.upgradeBuilding(bell.id);
    expect(bellGuideStep(gs)).toBe(BELL_GUIDE.ring);
    expect(isBellGuideVisible(gs)).toBe(true);
    gs.bellGuideNext();
    expect(bellGuideStep(gs)).toBe(BELL_GUIDE.ring); // Next doesn't skip the ringing step
    gs.ringBell();
    expect(bellGuideStep(gs)).toBe(BELL_GUIDE.once);
    gs.bellGuideNext();
    expect(bellGuideStep(gs)).toBe(BELL_GUIDE.pulse);
    const saved = parseSave(JSON.stringify(serializeGame(gs)));
    expect(saved.status).toBe('ok');
    expect(saved.data.bell).toEqual({ cooldownT: CONFIG.bell.cooldown, boostT: 60, guide: BELL_GUIDE.pulse });
    gs.bellGuideNext();
    expect(bellGuideStep(gs)).toBe(BELL_GUIDE.done);
    expect(CONFIG.bell.ruinSpot).toEqual([25, 29]);
  });

  // v0.16.1: players who had their village before v0.16 (or anyone reaching Village Hall 3) are shown the ruin.
  it('a village at Village Hall 3+ with its ruin gets the "rebuild it" step on loading; rebuilding moves on to Ring', () => {
    const gs = village(5);
    const saved = parseSave(JSON.stringify(serializeGame(gs)));
    const loaded = new GameState({ storage: memoryStorage() });
    loaded.loadFromSave(saved.data);
    expect(bellGuideStep(loaded)).toBe(BELL_GUIDE.rebuild);
    expect(bellGuideCurrent(loaded).key).toBe('rebuild');
    expect(isBellGuideVisible(loaded)).toBe(true);
    expect(bellGuideCurrent(loaded).text()).toContain('2,000 Bitcoin');
    loaded.bellGuideNext();
    expect(bellGuideStep(loaded)).toBe(BELL_GUIDE.rebuild); // (no Next: rebuild it, or Skip)
    // ...saved and loaded again, it's still on (and valid)
    const again = parseSave(JSON.stringify(serializeGame(loaded)));
    expect(again.status).toBe('ok');
    expect(again.data.bell.guide).toBe(BELL_GUIDE.rebuild);
    loaded.gold = 1e6;
    expect(loaded.upgradeBuilding(getBell(loaded).id).ok).toBe(true);
    expect(bellGuideStep(loaded)).toBe(BELL_GUIDE.ring);
  });

  it('starts when the hall reaches Village Hall 3, not before, not during the first tutorial, not once rebuilt or skipped', () => {
    const gs = village(2);
    expect(startBellGuideIfDue(gs)).toBe(false);
    gs.townHall.level = 3;
    gs.emit('townHallUpgraded', { level: 3 });
    expect(bellGuideStep(gs)).toBe(BELL_GUIDE.rebuild);
    gs.skipBellGuide();
    expect(bellGuideStep(gs)).toBe(BELL_GUIDE.done);
    expect(startBellGuideIfDue(gs)).toBe(false);

    const fresh = new GameState({ storage: memoryStorage() });
    fresh.startNew();
    fresh.townHall.level = 5; // (tutorial not done)
    expect(startBellGuideIfDue(fresh)).toBe(false);
    fresh.tutorialDone = true; // the first tutorial ends: due now
    fresh.emit('tutorialChanged', { step: TUTORIAL_DONE_STEP, done: true });
    expect(bellGuideStep(fresh)).toBe(BELL_GUIDE.rebuild);

    const built = village(5);
    built.upgradeBuilding(getBell(built).id);
    built.bell.guide = BELL_GUIDE.off;
    expect(startBellGuideIfDue(built)).toBe(false); // already rebuilt
  });
});
