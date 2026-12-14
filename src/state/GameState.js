// The one game-state object plus a small event emitter.
// Scenes call the action methods here; each action runs the pure rules in src/logic/,
// feeds the tutorial, and autosaves. Logic emits events through state.emit(); views listen.
import { useFeast, usePound } from '../logic/hero.js';
import { useEncore } from '../logic/queen.js';
import { useAegis } from '../logic/mage.js';
import { useZeroG } from '../logic/caseo.js';
import { heroesWaveStarted, heroesAfterWave } from '../logic/heroes.js';
import { CONFIG } from '../config.js';
import { MAP } from '../mapTiles.js';
import { canPlaceRect } from '../logic/grid.js';
import {
  checkBuy, checkUpgrade, planSwap, checkWallUpgrade, wallLevel, createBuilding, applyLevelUp, buildCost, footprintDims, getTownHall, townHallLevel, DEFENSE_TYPES, isBellRuin
} from '../logic/buildings.js';
import { getCapacity, spendGold, addGold, setGold, collectMine, mineCollectionAmount, mineShowsCoin, repairBuilding } from '../logic/economy.js';
import { createIdleWave, skipCountdown, cancelCountdown, legacyDebuted } from '../logic/waves.js';
import { advanceTutorial, applyStarterBase, canSkipTutorial, tutorialAllows, TUTORIAL_DONE_STEP, TUTORIAL_NIGHT_STEP, STARTER_BASE } from '../logic/tutorial.js';
import { createClock, startTutorialWave, resumeClockOnLoad, startGrace, startNextWave } from '../logic/dayNight.js';
import { simulate } from '../logic/simulate.js';
import { emptyEndless } from '../logic/endless.js';
import { purchaseOverdrive } from '../logic/overdrive.js';
import { deserializeGame, serializeGame, matchingEndlessBase, rewindEndless, writeKey, writeGame, SAVE_KEYS, loadTipsSetting, saveTipsSetting } from '../logic/save.js';
import { newDecorSeed, generateDecor, withDecor, checkRemoveDecor, decorKind, decorId, newRegrowState } from '../logic/decor.js';
import { newBellState, getBell, bellRuinSpot, ringBell, bellGuideEvent, skipBellGuide, startBellGuideIfDue } from '../logic/bell.js';
import { addResearchPoints } from '../logic/researchPoints.js';
import { isWaveActive } from '../logic/util.js';
import { applyLayout } from '../logic/layout.js';
import { dropTheBeat } from '../logic/dj.js';
import { tipEvent, dismissTip, hideAllTips, closeTipSet, setTipsOn } from '../logic/tips.js';
import { checkResearch, checkRespec, labPicks, syncAbilityPicks } from '../logic/abilities.js';
import { rpCap, rpRoom, spendResearchPoints } from '../logic/researchPoints.js';
import { collectShakes, collectorShowsIcon } from '../logic/shakes.js';
import { advanceLabGuide, startLabGuideIfDue, skipLabGuide } from '../logic/labGuide.js';
import { brewSpell, discardSpell, castSpell } from '../logic/spells.js';
import { fuelGuideEvent, skipFuelGuide } from '../logic/fuelGuide.js';
import { odGuideEvent, skipOdGuide, startOdGuideIfDue } from '../logic/overdriveGuide.js';
import { mergeBuildings, checkMastery, checkMasteryRespec, masteryLevel, syncMastery } from '../logic/merge.js';
import { addPaid, sellBuilding } from '../logic/sell.js';
import { setPriority } from '../logic/targeting.js'; // v0.19
import { buildingById } from '../logic/lookup.js';

// The Storage the game saves through. main.js sets it to the account session's storage (src/net/session.js),
// which saves into the open village; without it (tests, blocked storage) it's plain localStorage.
let gameStorage = null;
export function setGameStorage(storage) { gameStorage = storage; }

/**
 * Where the game saves (the open village, or localStorage), or null when the browser blocks storage. The
 * session's storage is pinned to the village open right now, so a game keeps saving into its own village.
 */
export function getStorage() {
  if (gameStorage) return typeof gameStorage.pinned === 'function' ? gameStorage.pinned() : gameStorage;
  try { return typeof window !== 'undefined' ? window.localStorage : null; } catch { return null; }
}

// Logic events that move the tutorial forward.
const TUTORIAL_EVENTS = ['mineCollected', 'buildingPlaced', 'townHallUpgraded', 'waveStarted'];
// Events that move the RV Lab guide forward (the UI emits researchOpened).
const LAB_GUIDE_EVENTS = ['buildingPlaced', 'researchOpened', 'abilityResearched'];

export class GameState {
  constructor({ storage = getStorage(), rng = Math.random } = {}) {
    this.listeners = new Map();
    this.storage = storage;
    this.rng = rng;
    this.reset();
    this.tipsOff = !loadTipsSetting(storage); // the pause menu's Tips switch (v0.18), saved on the device
  }

  // ---------- events ----------
  on(name, fn, ctx) {
    if (!this.listeners.has(name)) this.listeners.set(name, []);
    this.listeners.get(name).push({ fn, ctx });
    return this;
  }

  off(name, fn, ctx) {
    const list = this.listeners.get(name);
    if (list) this.listeners.set(name, list.filter((l) => l.fn !== fn || (ctx && l.ctx !== ctx)));
    return this;
  }

  /** Remove every listener registered with this context (a scene). */
  offContext(ctx) {
    for (const [name, list] of this.listeners) this.listeners.set(name, list.filter((l) => l.ctx !== ctx));
  }

  emit(name, data) {
    // v0.17 late game: settle the clear/loss before the victory or defeat window opens.
    if (name === 'waveCleared' && this.finaleBeaten) { heroesAfterWave(this); this.save(); }
    if (name === 'gameOver' && this.finaleBeaten) {
      data.restartWave = this.endless.checkpoint + 1;
      data.rewound = rewindEndless(this.storage, this);
    }
    for (const l of [...(this.listeners.get(name) || [])]) l.fn.call(l.ctx, data);
    if (name !== 'tipsChanged' && name !== 'fuelGuideChanged') fuelGuideEvent(this, name, data || {}); // Fuel Station guide, before its tips
    if (name !== 'tipsChanged' && name !== 'bellGuideChanged') bellGuideEvent(this, name, data || {}); // the Village Bell's guide (v0.16)
    if (name !== 'tipsChanged' && name !== 'odGuideChanged') odGuideEvent(this, name); // the Overdrive guide (v0.19)
    if (name !== 'tipsChanged') tipEvent(this, name, data || {}); // first-time tips (tips.js)
    if (TUTORIAL_EVENTS.includes(name)) this.tutorialEvent(name, data || {});
    if (LAB_GUIDE_EVENTS.includes(name)) advanceLabGuide(this, name, data || {});
    if (name === 'townHallUpgraded') startLabGuideIfDue(this); // Village Hall 4 unlocks the RV Lab
    // v0.16.1: Village Hall 3 unlocks rebuilding the Village Bell's ruin (also once the first tutorial is over).
    if (name === 'townHallUpgraded' || (name === 'tutorialChanged' && data && data.done)) startBellGuideIfDue(this);
    if (name === 'labGuideChanged' || name === 'fuelGuideChanged' || name === 'bellGuideChanged' || name === 'odGuideChanged') this.save();
    if (name === 'waveStarted') heroesWaveStarted(this);
    if (name === 'decorGrown') this.save(); // v0.19.5: an obstacle grew back (decor.js stepDecorRegrow)
    if (name === 'waveCleared' && !this.finaleBeaten) { heroesAfterWave(this); this.save(); }
    // Each night's wave: the checkpoint (for Retry) is the base as dusk falls.
    if (name === 'waveTriggered') { if (!this.finaleBeaten) this.writeCheckpoint(); this.save(); }
  }

  // ---------- setup ----------
  reset() {
    this.gold = 0;
    this.buildings = [];
    this.enemies = [];
    this.projectiles = [];
    this.pools = [];
    this.strikes = [];           // Arrow Storm / Meteor hits on their way down
    this.nets = [];              // Missile Silo nets in play (skyNet.js; not saved)
    this.barriers = [];          // Gandolf the Grand's You Shall Not Pass walls (wizardWall.js; not saved)
    this.shatters = [];          // KSI Frost Fortress's Shatter bursts waiting to go off (shatter.js; not saved)
    this.jugs = [];              // Diddy Trebuchet's Barrel Burst jugs in the air (barrelBurst.js; not saved)
    this.bossShots = [];         // v0.17 boss: Tropy's bombs in the air (bosses.js; not saved)
    this.research = {};          // RV Lab research: { type: ['a', 'b', ...] }, the pick at each tier
    this.mastery = {};           // merged defenses' Mastery tiers per type ({ cannon: 2 }, merge.js), saved
    this.masteryPath = {};       // v0.19: the Mastery path per type, { cannon: 'b' } (Path A when missing), saved
    this.labGuideStep = 0;       // RV Lab guide (labGuide.js): 0 = not started
    this.hero = null;            // the Brisket King (hero.js; rebuilt from his altar, not saved)
    this.queen = null;           // the Hatsune Queen (queen.js; rebuilt from her altar, not saved)
    this.queenBolts = [];        // her bolts in flight (queen.js)
    this.caseo = null;           // Captain Case-O (caseo.js, v0.18; rebuilt from his launch pad, not saved)
    this.zeroGFields = [];       // his Zero-G fields (caseo.js)
    this.tipsSeen = [];          // first-time tips already shown (tips.js), saved
    this.tipQueue = [];          // tips waiting to show (not saved: they come up again if still due)
    this.researchPoints = 0;     // RP: the currency for RV Lab abilities (researchPoints.js)
    this.spells = [];            // Fuel Station spells brewed and waiting for a raid (spells.js), saved
    this.odGuide = 0;            // v0.19: Overdrive guide step (overdriveGuide.js), saved
    this.fuelGuide = 0;          // Fuel Station guide step (fuelGuide.js FUEL_GUIDE: build, open, free Rage, cast it), saved
    this.activeSpells = [];      // spell zones in play during a wave (not saved)
    this.wallLevel = 1;          // every wall's level (Upgrade Walls raises them all; new walls start at it), saved
    this.decorSeed = newDecorSeed(); // where the village's grass tufts grow (decor.js; purely visual), saved
    this.decor = [];             // v0.16: trees, groves and fireflies left in the village ({ kind, col, row }, decor.js), saved
    this.decorRegrow = newRegrowState(); // v0.19.5: play time toward the next obstacle growing back (decor.js), saved
    this.bell = newBellState();  // v0.16: the Village Bell's ring (v0.22.3: its cooldown's time left, its boost's time left) and guide (bell.js), saved
    this.wave = createIdleWave();
    this.wavePlan = null;        // the next wave's spawn corners ({ number, paths }, waves.js), saved
    this.debuted = [];           // enemies whose debut wave this village has had (waves.js themed waves), saved
    this.starStreak = 0;         // v0.19: 3-star waves in a row (waveStars.js), saved
    this.retired = null;         // v0.19.9: content this version doesn't have, from the save (save.js), saved back
    this.prestige = this.prestige || 0; // v0.19: the account's Prestige (prestige.js; set by GameScene from the account), not saved
    this.finaleBeaten = false;
    this.endless = emptyEndless();
    this.endlessBase = null;
    this.overdrive = {};
    this.wavesCleared = 0;      // nights survived
    this.nightsAtMaxTownHall = 0;
    this.clock = createClock();
    this.tutorialStep = 1;
    this.tutorialDone = false;
    this.gameOver = false;
    this.nextId = 1;
    // Not saved, worked out as the game runs: nothing carries over from the village loaded before.
    this.sinceWaveCleared = undefined; // seconds since the last wave was beaten (quick starts, dayNight.js)
    this.hallIncomeCarry = 0;          // the Village Hall's gold trickle between payouts (economy.js)
    this.rpFrac = 0;                   // a kill's Shakes below a whole one, waiting for the next kill (researchPoints.js)
    this._gardenGold = 0;              // the same for economy perks (econPerks.js)
    this._nav = null;                  // pathfinding cache (pathfinding.js)
    this._gnomes = null;               // this step's gnome jobs (simulate.js)
    this._gnomeWork = null;            // gnome gold trips (villagers.js)
    this._spellMarks = false;          // spell zones marked on enemies (spells.js)
  }

  /** Fresh game: the ruined (level 0) Village Hall at its anchor, starting gold, tutorial step 1. */
  startNew() {
    this.reset();
    const [c, r] = MAP.townHallAnchor;
    this.buildings.push(createBuilding(this, 'townHall', c, r, 0));
    this.ensureBell(); // v0.16: the Village Bell's ruin, 2 tiles in front of the hall
    // ...and the village's trees (decor.js), clear of the starter village's spots (the tutorial builds there, and
    // skipping it places them: v0.18).
    const starter = STARTER_BASE.map((s) => ({ type: s.type, col: s.col, row: s.row, ...footprintDims(s.type) }));
    this.decor = generateDecor(this.decorSeed, [...this.buildings, ...starter], { nearHall: true });
    this.gold = Math.min(CONFIG.startingGold, getCapacity(this));
  }

  /** Every village has its Village Bell (v0.16): a level 0 ruin at its spot (bell.js bellRuinSpot) if it has none. */
  ensureBell() {
    if (getBell(this)) return;
    const spot = bellRuinSpot(this.buildings, withDecor(this, []));
    // (Its own id, 'bell' unless taken: one per village, and it never collides with the numbered ones.)
    const id = this.buildings.some((b) => b.id === 'bell') ? null : 'bell';
    if (spot) this.buildings.push(createBuilding(this, 'bell', spot.col, spot.row, 0, id));
  }

  /** Load from a validated save object. */
  loadFromSave(obj) {
    this.reset();
    const data = deserializeGame(obj);
    this.buildings = data.buildings;
    this.wallLevel = data.wallLevel; // (its walls are already brought to it)
    this.decorSeed = data.decorSeed ?? newDecorSeed(); // (an older save gets one now; it's saved with the village from then on)
    this.bell = data.bell || newBellState();
    this.decor = data.decor || []; // (save.js migrateV9 made an older village's)
    this.decorRegrow = data.decorRegrow || newRegrowState(); // v0.19.5 (an older save starts the timer now)
    this.research = data.research;
    this.mastery = data.mastery || {};
    this.masteryPath = data.masteryPath || {};
    this.labGuideStep = data.labGuideStep;
    this.tipsSeen = data.tipsSeen;
    this.wavePlan = data.wavePlan || null;
    // v0.16 (1 Shake = 10 Bitcoin): the Shake cap is ~10x smaller, so a balance over it is cut to it on load, as gold is.
    this.researchPoints = Math.min(data.researchPoints, rpCap(this));
    this.spells = data.spells || [];
    this.fuelGuide = data.fuelGuide || 0;
    this.odGuide = data.odGuide || 0;
    this.wavesCleared = data.wavesCleared;
    this.finaleBeaten = data.finaleBeaten;
    this.endless = data.endless;
    this.overdrive = data.overdrive;
    if (this.finaleBeaten) this.endlessBase = this.wavesCleared === this.endless.checkpoint ? obj : matchingEndlessBase(this.storage, this);
    this.nightsAtMaxTownHall = data.nightsAtMaxTownHall;
    this.starStreak = data.starStreak || 0;
    this.retired = data.retired || null; // v0.19.9: removed content from the save, kept and saved back (save.js)
    // An older save already met its hall's enemies, except the ones new (or reworked) in v0.7.
    this.debuted = data.debuted || legacyDebuted((data.wavesCleared || 0) + 1); // (an old save: kinds due by its next wave)
    this.clock = data.clock;
    this.tutorialStep = Math.min(Math.max(1, data.tutorialStep), TUTORIAL_DONE_STEP);
    this.tutorialDone = data.tutorialDone || this.tutorialStep >= TUTORIAL_DONE_STEP;
    // Saves from before the ruined hall: step 1 (rebuild the hall) is already done.
    if (!this.tutorialDone && this.tutorialStep === 1 && this.buildings.some((b) => b.type === 'townHall' && b.level >= 1)) this.tutorialStep = 2;
    this.nextId = data.nextId;
    this.ensureBell(); // (a save that somehow has none gets its ruin)
    if (!data.decor) this.decor = generateDecor(this.decorSeed, this.buildings);
    this.gold = Math.min(data.gold, getCapacity(this));
    // Villages already at Village Hall 4+ that haven't researched anything get the RV Lab guide now.
    startLabGuideIfDue(this);
    // v0.16.1: a village at Village Hall 3+ whose bell is still a ruin (players from before v0.16) gets its "rebuild it" guide.
    startBellGuideIfDue(this);
    // v0.19: a village that beat the Final Siege before the Overdrive guide, and hasn't bought Overdrive, gets it now.
    startOdGuideIfDue(this);
    if (this.finaleBeaten && this.wavesCleared === this.endless.checkpoint) this.save(); // complete an interrupted boundary write
    tipEvent(this, 'tipsChecked'); // e.g. a special wave or Da Baby Car already next
  }

  /** The Brisket King's Brisket Feast (during a wave). */
  useFeast() {
    return useFeast(this);
  }

  /** v0.19: the Brisket King's Ground Pound (during a wave, once its meter is full). */
  usePound() {
    return usePound(this);
  }

  /** The Hatsune Queen's Encore Cloak (during a wave). */
  useAegis() { // the Locklair Mage's Arcane Aegis (mage.js)
    return useAegis(this);
  }

  useZeroG() { // Captain Case-O's Zero-G (caseo.js, v0.18)
    return useZeroG(this);
  }

  useEncore() {
    return useEncore(this);
  }

  /** DJ Babyface: Drop the Beat (a full hype meter, during a wave). */
  dropTheBeat(id) {
    return dropTheBeat(this, this.getBuilding(id), DEFENSE_TYPES);
  }

  /** Fuel Station: brew a spell with RP (between waves). Saved. */
  brewSpell(kind) {
    const r = brewSpell(this, kind);
    if (r.ok) this.save();
    return r;
  }

  /** Fuel Station: pour out a brewed spell (no refund). Saved. */
  discardSpell(kind) {
    const r = discardSpell(this, kind);
    if (r.ok) this.save();
    return r;
  }

  /** Cast a brewed spell at grid point (x, y) during a wave (it's used up). */
  castSpell(kind, x, y) {
    return castSpell(this, kind, x, y);
  }

  /** The tip bubble's "Got it" (saved, so it won't show again in this village). */
  dismissTip() {
    if (dismissTip(this)) this.save();
  }

  /** Every tip counts as seen (tips.js hideAllTips). */
  hideAllTips() {
    hideAllTips(this);
    this.save();
  }

  /** The tip bubble's X (v0.18): the rest of the tips on show are seen; later ones still come. */
  closeTipSet() {
    if (closeTipSet(this)) this.save();
  }

  /** The pause menu's Tips switch (v0.18): on or off on this device. */
  setTipsOn(on) {
    setTipsOn(this, on);
    saveTipsSetting(this.storage, on);
  }

  /** The RV Lab guide's Next button (its last step). */
  labGuideNext() {
    return advanceLabGuide(this, 'next');
  }

  /** The RV Lab guide's Skip button. */
  skipLabGuide() {
    const r = skipLabGuide(this);
    if (r) this.save(); // (v0.17: saved, so a skipped guide stays skipped)
    return r;
  }

  /** The Fuel Station guide's Next button (its "ready" and last steps). */
  fuelGuideNext() {
    return fuelGuideEvent(this, 'next');
  }

  /** Ring the Village Bell (between waves, then a time-based cooldown; bell.js). Saved. */
  ringBell() {
    const r = ringBell(this);
    if (r.ok) this.save();
    return r;
  }

  /** The Bell guide's Next button (its last two steps). */
  bellGuideNext() {
    return bellGuideEvent(this, 'next');
  }

  /** The Overdrive guide's Next button (its last step). */
  odGuideNext() {
    return odGuideEvent(this, 'next');
  }

  /** The Overdrive guide's close button. */
  skipOdGuide() {
    const r = skipOdGuide(this);
    if (r) this.save();
    return r;
  }

  /** The Bell guide's Skip button. */
  skipBellGuide() {
    const r = skipBellGuide(this);
    if (r) this.save();
    return r;
  }

  /**
   * Remove a tree or grove (v0.16, decor.js): pay its removeCost in Bitcoin, get its Shakes back; it's gone for good.
   * Returns { ok, reason, shakes }.
   */
  removeDecor(id) {
    const d = (this.decor || []).find((o) => decorId(o) === id);
    const check = checkRemoveDecor(this, d);
    if (!check.ok) return check;
    spendGold(this, check.cost);
    this.decor = this.decor.filter((o) => o !== d);
    const shakes = addResearchPoints(this, check.shakes, 'decor');
    this.emit('decorRemoved', { id, kind: d.kind, col: d.col, row: d.row, size: decorKind(d.kind).size, shakes });
    this.emit('goldChanged', { gold: this.gold, capacity: this.capacity });
    this.save();
    return { ok: true, reason: '', shakes };
  }

  /** The Fuel Station guide's Skip button. */
  skipFuelGuide() {
    const r = skipFuelGuide(this);
    if (r) this.save();
    return r;
  }

  /** After loading: the clock carries on from the saved time of day (a save mid-wave starts that wave again). */
  resumeClock() {
    resumeClockOnLoad(this);
  }

  /** Retry after a lost wave: back to before that wave to rebuild, then Start Wave again (saved right away). */
  startGrace() {
    startGrace(this);
    this.save();
  }

  // ---------- queries ----------
  get capacity() { return getCapacity(this); }
  get townHall() { return getTownHall(this); }
  get townHallLevel() { return townHallLevel(this); }

  getBuilding(id) {
    return buildingById(this, id); // (v0.19.10: an index, lookup.js)
  }

  // ---------- actions (return { ok, reason }) ----------
  /** Buy and place a building. Walls take an orientation ('x' or 'y'). */
  placeNew(type, col, row, orient = 'x') {
    const buy = checkBuy(this, type);
    if (!buy.ok) return buy;
    const { w, h } = footprintDims(type, orient);
    const spot = canPlaceRect(withDecor(this), col, row, w, h); // (v0.16: trees and groves block)
    if (!spot.ok) return spot;
    const price = buildCost(type, this);
    spendGold(this, price); // a wall costs (and starts at) the village's wall level
    const b = createBuilding(this, type, col, row, type === 'wall' ? wallLevel(this) : 1, null, orient);
    addPaid(b, price); // (v0.18: what it cost, for selling; capacity buildings only)
    this.buildings.push(b);
    this.emit('buildingPlaced', { id: b.id, type });
    this.emit('goldChanged', { gold: this.gold, capacity: this.capacity });
    this.save();
    return { ok: true, reason: '', id: b.id };
  }

  /**
   * Move a building (edit mode). A wall can be rotated as it moves. Dropped onto exactly one other
   * building, the two swap places (see planSwap).
   */
  moveBuilding(id, col, row, orient = null) {
    const b = this.getBuilding(id);
    if (!b) return { ok: false, reason: 'Missing' };
    if (isWaveActive(this)) return { ok: false, reason: 'Not during a wave' };
    if (isBellRuin(b)) return { ok: false, reason: 'Rebuild it first' }; // (the Village Bell's ruin stays put)
    const newOrient = b.type === 'wall' ? (orient || b.orient) : undefined;
    const { w, h } = footprintDims(b.type, newOrient);
    const spot = canPlaceRect(withDecor(this), col, row, w, h, b.id);
    if (!spot.ok) {
      const swap = planSwap(withDecor(this), b, col, row, orient);
      if (!swap || !swap.ok) return swap || spot;
      const other = this.getBuilding(swap.otherId);
      Object.assign(b, swap.to);
      if (b.type === 'wall') { b.orient = newOrient; b.w = w; b.h = h; }
      Object.assign(other, swap.otherTo);
      this.emit('buildingMoved', { id });
      this.emit('buildingMoved', { id: other.id });
      this.emit('buildingsSwapped', { id, otherId: other.id });
      this.save();
      return { ok: true, reason: '', swappedWith: other.id };
    }
    b.col = col;
    b.row = row;
    if (b.type === 'wall') { b.orient = newOrient; b.w = w; b.h = h; }
    this.emit('buildingMoved', { id });
    this.save();
    return { ok: true, reason: '' };
  }

  /** Save a layout drafted in edit mode (src/logic/layout.js): every building moves to its draft spot. */
  applyLayout(draft) {
    if (isWaveActive(this)) return { ok: false, reason: 'Not during a wave' };
    const r = applyLayout(this, draft);
    if (!r.ok) return r;
    for (const id of r.moved) this.emit('buildingMoved', { id });
    this.emit('layoutSaved', { moved: r.moved.length });
    this.save();
    return r;
  }

  /**
   * Upgrade (instant). A town hall upgrade unlocks buildings (the waves follow the wave number, not the hall: v0.10).
   * `expectedLevel` (the upgrade window): the level the player saw (walls: the wall level); if it has moved on since (a
   * second tap, an upgrade elsewhere) nothing is bought.
   */
  upgradeBuilding(id, expectedLevel = undefined) {
    const b = this.getBuilding(id);
    if (!b) return { ok: false, reason: 'Missing' };
    if (expectedLevel !== undefined && (expectedLevel !== (b.type === 'wall' ? wallLevel(this) : b.level)
      || this.gameOver || !tutorialAllows(this, 'upgrade', b.type))) return { ok: false, reason: 'Upgrade no longer available' };
    if (b.type === 'wall') return this.upgradeWalls(); // walls only ever go up all together
    const check = checkUpgrade(this, b);
    if (!check.ok) return check;
    if (check.currency === 'rp') spendResearchPoints(this, check.cost); // costCurrency: 'rp' levels (the RV Lab)
    else spendGold(this, check.cost);
    if (check.shakes) spendResearchPoints(this, check.shakes); // ...and a level that costs both (the Village Bell, v0.16.1)
    addPaid(b, check.currency === 'rp' ? 0 : check.cost, (check.currency === 'rp' ? check.cost : 0) + (check.shakes || 0));
    applyLevelUp(b);
    const ids = syncAbilityPicks(this);
    this.emit('buildingUpgraded', { id: b.id, type: b.type, level: b.level });
    if (ids.length) this.emit('abilitiesApplied', { ids, type: b.type });
    this.emit('goldChanged', { gold: this.gold, capacity: this.capacity });
    if (b.type === 'townHall') this.emit('townHallUpgraded', { level: b.level });
    this.save();
    return { ok: true, reason: '' };
  }

  /**
   * Upgrade Walls: every wall goes up one level at once, for walls placed x the new level's price
   * (checkWallUpgrade), and new walls start at the new level. One event ('wallsUpgraded') and one save.
   * Returns { ok, reason, level, count, cost }.
   */
  upgradeWalls() {
    const check = checkWallUpgrade(this);
    if (!check.ok) return check;
    spendGold(this, check.cost);
    this.wallLevel = check.level;
    const ids = [];
    for (const b of this.buildings) {
      if (b.type !== 'wall') continue;
      while (b.level < check.level) applyLevelUp(b); // keeps each wall's share of health
      ids.push(b.id);
    }
    this.emit('wallsUpgraded', { ids, level: check.level, count: check.count, cost: check.cost });
    this.emit('goldChanged', { gold: this.gold, capacity: this.capacity });
    this.save();
    return { ok: true, reason: '', level: check.level, count: check.count, cost: check.cost };
  }

  /**
   * RV Lab: pick path `path`'s option as a type's next tier (the first pick locks the type to that path; a
   * paid respec frees it). Every building of that type gets it at once, whatever its level.
   */
  researchAbility(type, path, tier = undefined) {
    const check = tier === undefined ? checkResearch(this, type, path) : checkResearch(this, type, path, tier);
    if (!check.ok) return check;
    spendResearchPoints(this, check.cost);
    this.research[type] = [...labPicks(this, type), path];
    const ids = syncAbilityPicks(this);
    this.emit('abilityResearched', { type, path, tier: check.tier });
    if (ids.length) this.emit('abilitiesApplied', { ids, type });
    this.save();
    return { ok: true, reason: '', tier: check.tier };
  }

  /** RV Lab: reset a type's path for RP (no refund of its old picks); the type can then take any path. */
  respecPath(type) {
    const check = checkRespec(this, type);
    if (!check.ok) return check;
    spendResearchPoints(this, check.cost);
    delete this.research[type];
    const ids = syncAbilityPicks(this);
    this.emit('abilityRespecced', { type });
    if (ids.length) this.emit('abilitiesApplied', { ids, type });
    this.save();
    return { ok: true, reason: '', cost: check.cost };
  }

  /**
   * Merge two max-level copies of a mergeable defense (merge.js): `otherId` goes, `keepId` becomes the merged building.
   * Returns { ok, reason, refund }.
   */
  mergeBuilding(keepId, otherId) {
    const r = mergeBuildings(this, keepId, otherId);
    if (!r.ok) return r;
    this.emit('goldChanged', { gold: this.gold, capacity: this.capacity });
    this.save();
    return r;
  }

  /**
   * Sell a capacity building (v0.18, sell.js): 50% of what it cost comes back, past the storage caps too. The UI asks
   * first (SellWindow). Returns { ok, reason, refund }.
   */
  sellBuilding(id) {
    const r = sellBuilding(this, id);
    if (!r.ok) return r;
    this.save();
    return r;
  }

  /**
   * RV Lab: research a merged type's Mastery tier `tier` (the next one when left out; merge.js), for Shakes and gold.
   * Every merged building of that type gets it.
   */
  researchMastery(type, tier = undefined, path = undefined) {
    const check = checkMastery(this, type, tier, path);
    if (!check.ok) return check;
    spendGold(this, check.goldCost);
    spendResearchPoints(this, check.cost);
    // v0.19: the first tier picks the type's Mastery path (Path B is saved; Path A is the default).
    if (!masteryLevel(this, type)) {
      if (!this.masteryPath) this.masteryPath = {};
      if (check.path === 'b') this.masteryPath[type] = 'b'; else delete this.masteryPath[type];
    }
    this.mastery[type] = check.tier;
    const ids = syncMastery(this);
    this.emit('goldChanged', { gold: this.gold, capacity: this.capacity });
    this.emit('masteryResearched', { type, tier: check.tier, path: check.path, ids });
    this.save();
    return { ok: true, reason: '', tier: check.tier, path: check.path };
  }

  /** RV Lab (v0.19): reset a type's Mastery for Shakes (its tiers are not refunded), so either path can be taken. */
  respecMastery(type) {
    const check = checkMasteryRespec(this, type);
    if (!check.ok) return check;
    spendResearchPoints(this, check.cost);
    delete this.mastery[type];
    if (this.masteryPath) delete this.masteryPath[type];
    const ids = syncMastery(this);
    this.emit('masteryRespecced', { type, ids });
    this.save();
    return { ok: true, reason: '', cost: check.cost };
  }

  /**
   * What Collect would do for a Bitcoin Mine or Shake Collector (null for anything else): { shakes, amount, reason }.
   * It collects from every standing one of the same type, this one first, up to the room left in storage; `reason`
   * says why it can't ('Storage full': nothing is collected; collect() says so with the 'collectFull' event, v0.15.7).
   */
  collectionStatus(id) {
    const b = this.getBuilding(id);
    if (!b || (b.type !== 'mine' && b.type !== 'shakeCollector')) return null;
    const shakes = b.type === 'shakeCollector';
    let room = Math.max(0, Math.floor(shakes ? rpRoom(this) : getCapacity(this) - this.gold));
    let amount = 0;
    const ready = shakes ? collectorShowsIcon(b) : mineShowsCoin(b);
    const reason = b.destroyed ? 'Destroyed' : this.gameOver || isWaveActive(this) ? 'Not during a wave'
      : !tutorialAllows(this, 'collect') ? 'Follow the guide'
        : !ready ? 'Wait for the ready icon' : room === 0 ? 'Storage full' : '';
    if (!reason) {
      for (const producer of this.collectionProducers(b)) {
        const added = shakes ? Math.min(Math.floor(producer.stock), room) : mineCollectionAmount(producer, room).total;
        amount += added;
        room -= added;
        if (!room) break;
      }
    }
    return { shakes, amount, reason };
  }

  /** The buildings Collect takes from: this one (if it has stock), then the other stocked ones of its type. */
  collectionProducers(selected) {
    const stocked = (b) => !b.destroyed && Math.floor(b.stock || 0) > 0;
    const others = this.buildings.filter((b) => b !== selected && b.type === selected.type && stocked(b));
    return stocked(selected) ? [selected, ...others] : others;
  }

  /** Collect (a tap on a ready mine or collector, or Collect All in its panel): see collectionStatus. */
  collect(id) {
    const status = this.collectionStatus(id);
    if (!status) return { ok: false, reason: '' };
    const { reason, shakes } = status;
    // That storage is full (v0.15.7): nothing moves, the stock stays in the buildings, and the game says so over the
    // building ('collectFull': "Bitcoin storage full!" / "Shake storage full!" and the invalid sound, GameScene).
    if (reason === 'Storage full') {
      this.emit('collectFull', { id, shakes });
      return { ok: false, reason: shakes ? 'Shakes full' : reason, collected: 0 };
    }
    if (reason) return { ok: false, reason, collected: 0 };
    let collected = 0;
    for (const producer of this.collectionProducers(this.getBuilding(id))) {
      const result = shakes ? collectShakes(this, producer) : collectMine(this, producer);
      collected += result.collected;
      if (result.full || result.storageFull || result.waveActive) break;
      if ((shakes ? rpRoom(this) : getCapacity(this) - this.gold) < 1) break;
    }
    if (collected) this.save();
    return { ok: collected > 0, reason: '', collected };
  }

  repair(id) {
    const b = this.getBuilding(id);
    if (!b) return { ok: false, reason: 'Missing' };
    return { ok: repairBuilding(this, b), reason: '' };
  }

  skipTutorial() {
    if (!canSkipTutorial(this)) return false;
    applyStarterBase(this);
    this.emit('baseReset', {});
    this.save();
    return true;
  }

  /** Feed the tutorial an event (UI events like 'next', 'shopOpened', or logic events). Saves per step. */
  tutorialEvent(event, payload = {}) {
    if (!advanceTutorial(this, event, payload)) return;
    // The first wave: it comes right away (and the day/night clock starts running).
    if (!this.tutorialDone && this.tutorialStep === TUTORIAL_NIGHT_STEP) startTutorialWave(this);
    this.save();
  }

  /** The Start Wave button: the next wave starts now, at whatever time of day it is. */
  startWave() {
    if (this.finaleBeaten && this.storage && this.wavesCleared === this.endless.checkpoint && !this.save()) {
      return { ok: false, reason: 'Could not save the Endless checkpoint. Free device storage and try again.' };
    }
    if (this.finaleBeaten && this.storage && this.wavesCleared > this.endless.checkpoint && !this.endlessBase) {
      this.endlessBase = matchingEndlessBase(this.storage, this);
      if (!this.endlessBase) return { ok: false, reason: 'Restore the matching Endless checkpoint to start this wave.' };
    }
    return startNextWave(this); // the checkpoint + autosave happen on 'waveTriggered'
  }

  /** Cancel (during the countdown, after the tutorial): back to waiting for Start Wave. */
  cancelWave() {
    if (!this.tutorialDone || !cancelCountdown(this)) return false;
    this.save();
    return true;
  }

  /** Start Now (during the countdown, after the tutorial): the wave attacks on the next step. */
  startWaveNow() {
    if (!this.tutorialDone) return false;
    return skipCountdown(this);
  }

  update(dt, recoveryDt = dt) {
    simulate(this, dt, recoveryDt);
  }

  upgradeOverdrive(id, expectedLevel) {
    return purchaseOverdrive(this, id, expectedLevel);
  }

  /** v0.19: a defense's target priority (targeting.js). */
  setPriority(id, priority) {
    return setPriority(this, id, priority);
  }

  // ---------- saving ----------
  /** Autosave / manual save. Never stores mid-wave state. */
  save() {
    if (isWaveActive(this) || this.gameOver) return false;
    if (this.finaleBeaten && this.wavesCleared === this.endless.checkpoint) {
      const base = serializeGame(this), text = JSON.stringify(base);
      this.endlessBase = base;
      return writeKey(this.storage, SAVE_KEYS.save, text) && writeKey(this.storage, SAVE_KEYS.checkpoint, text);
    }
    return writeGame(this.storage, this, SAVE_KEYS.save);
  }

  writeCheckpoint() {
    // v0.19: Retry loads this after a lost wave, and losing ends a 3-star streak, so the checkpoint keeps none.
    const streak = this.starStreak;
    this.starStreak = 0;
    try { return writeGame(this.storage, this, SAVE_KEYS.checkpoint); } finally { this.starStreak = streak; }
  }
}
