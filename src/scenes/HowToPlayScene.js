// How to Play, in five tabs:
//   Basics    - controls, waves and the day/night cycle, gold.
//   Buildings - category tabs (Economy, Defenses, Walls, Heroes), each a grid of building cards; a card opens its page:
//               picture (level 1 or max), what it is, where it unlocks, its ability paths, and how its stats grow
//               from level 1 to max (all read from config).
//   Upgrades  - leveling buildings and the Village Hall, rebuilding, merging, and the RV Lab abilities
//               (build the lab -> pick a path per building type; every building of that type gets the perks).
//   Enemies   - category tabs (Ground, Air, Ranged, Bosses, Spawned), each a grid of enemy cards (picture, name, debut
//               wave, Space); a card opens its page: picture, description, tags, ability, which defenses can hit it,
//               and stats.
//   Leagues   - every league's badge and the wave it takes, with where you stand when logged in.
// v0.16.0: the grids (src/howToPlayGrid.js) reflow to the screen (a card is at least 120 screen px wide, 130 on touch
// screens) and page with arrows, dots, the mouse wheel or a swipe. Which tab an enemy or building goes in comes from
// its data, so new ones appear without code changes.
// Keys: 1-5 switch tabs; in a grid, left / right move between cards, up / down switch category, Enter opens a card;
// on a page, left / right browse, up / down jump category, Esc or Backspace goes back to the grid; Esc in a grid
// goes back to the title.
import Phaser from 'phaser';
import { CONFIG } from '../config.js';
import { IS_TOUCH } from '../device.js';
import {
  DEFENSE_TYPES, buildingName, typeConfig, maxLevel, levelStats, limitFor, unlockTownHall, footprintDims, buildCost,
  totalSpent, isDefense, isSupport, ECONOMY_TYPES, RESEARCH_TYPES, UTILITY_TYPES, SPELL_TYPES, WALL_TYPES, HERO_TYPES,
  CAPACITY_GROUPS, CAPACITY_NAMES, capacityGroupOf, capacityWeight, capacityFor
} from '../logic/buildings.js';
import { ENEMY_KINDS } from '../logic/enemies.js';
import { formatGold } from '../logic/economy.js';
import { ABILITIES, ABILITY_COSTS, PATH_COLORS, PATH_KEYS } from '../abilityConfig.js';
import { Button } from '../objects/Button.js';
import { addLeagueRow } from '../objects/LeagueRow.js';
import { LEAGUES } from '../logic/leagues.js';
import { session } from '../net/account.js';
import { buildingTextureKey, artTier, showcaseFooting } from '../objects/BuildingView.js';
import { standAltar, drawStatBars, drawFacts } from '../objects/PurchasePreview.js';
import { infoBars } from '../objects/UpgradeWindow.js';
import { TEX, enemyKey, buildingLevelKey, statIconKey } from '../assetKeys.js';
import { playClick } from '../audio.js';
import { ASSETS_ADDED } from '../assetLoader.js';
import { drawWindow, drawShowcaseCard, drawCardStrip, drawStatBar, drawTag, drawGlossy, fitWidth, fitIcon, addHeroBadge, heroKindOf, CAPACITY_COLORS } from '../objects/uiDraw.js';
import { ENEMY_DESCRIPTIONS, enemyAbility } from '../enemyText.js';
import { BUILDING_DESCRIPTIONS } from '../buildingText.js';
import { COLORS, bodyStyle, textStyle, RP_COLOR } from '../theme.js';
import { rpText } from '../logic/researchPoints.js';
import { SELL_SHARE } from '../logic/sell.js';
import { SPELL_KINDS, spellConfig, spellName, spellEffect } from '../logic/spells.js';
import { addSpellIcon } from '../objects/SpellIcons.js';
import { showTitleBackdrop } from './TitleBackdropScene.js';
import { MERGE_TYPES, masteryLabLevels } from '../logic/merge.js';
import { labMaxTier, labLevelForTier } from '../logic/abilities.js';
import { MERGE_GEAR } from '../objects/BuildingView.js';
import { abilityIcon } from '../objects/MergeIcons.js';
import { VIEW, VIEW_W, renderScale } from '../renderScale.js';
import {
  ENEMY_TABS, BUILDING_TABS, enemyTabKinds, buildingTabKinds, enemyCategoryOf, buildingCategoryOf, enemyDebut, enemySpace,
  enemyCardLine, buildingCardLine, gridLayout, CARD_GAP
} from '../howToPlayGrid.js';

// "Cannons, Locklair Towers, Litman Mortars or Firework Launchers": the types that can merge (CONFIG.merges).
// (The Diddypult: "Diddypults"; Tower of Rah: "Towers of Rah")
const plural = (t) => { const n = CONFIG.defenses[t].name.replace(/^The /, ''); return / of /.test(n) ? n.replace(/^(\S+)/, '$1s') : `${n}s`; };
// The top level they merge at: Level 10, except the types with fewer levels ("Diddypults Level 5").
const MERGE_TOPS = MERGE_TYPES.filter((t) => maxLevel(t) !== 10).map((t) => `${plural(t)} Level ${maxLevel(t)}`);
const MERGE_AT = MERGE_TOPS.length ? `top-level (Level 10; ${MERGE_TOPS.join(', ')})` : 'Level 10';

// ---------- layout ----------
const TABS = [
  { key: 'basics', label: 'Basics' },
  { key: 'buildings', label: 'Buildings' },
  { key: 'upgrades', label: 'Upgrades' },
  { key: 'enemies', label: 'Enemies' },
  { key: 'leagues', label: 'Leagues' }
];
const TAB = { y: 134, w: 200, h: 44, gap: 14 };
const LEFT = 76, RIGHT = 1204;                 // content edges
const CONTENT_TOP = 174, CONTENT_BOTTOM = 600; // the Back button's top is ~609
// The Buildings and Enemies tabs (v0.16.0): a row of category tabs over the card grid, which pages (arrows and dots
// right of the Back button). A card opens the detail page: the picture card on the left, the text right of it, the
// stats across under them, and a button back to the grid.
const SUBTAB = { y: CONTENT_TOP + 18, h: 40, gap: 10 };
const GRID = { x: LEFT, y: CONTENT_TOP + 50, w: RIGHT - LEFT, h: CONTENT_BOTTOM + 2 - (CONTENT_TOP + 50) };
const PAGER = { x: 1010, y: 720 - 82, spread: 150, size: 48 };
const SWIPE_PX = 50;   // view px a drag across the grid must cover to turn the page
const WHEEL_MS = 260;  // the mouse wheel turns at most one page this often
const CARD = { x: LEFT + 26, y: CONTENT_TOP + 4, w: 190, h: 214 };
const RX = CARD.x + CARD.w + 30, RW = RIGHT - RX;
const STAT_COLS = 3, STAT_ROW = 40;
// Where a browser's parts go: the picture card, the text column right of it (name, tags, description: taller
// descriptions than descMax drop to a smaller font) and the stat grid.
const BUILDING_LAYOUT = { card: CARD, rx: RX, rw: RW, descMax: 128, statX: CARD.x, statW: RIGHT - CARD.x };
// Enemies: the picked enemy's card and text, its ability, "hit by" row and stats across the whole width under them.
const DX = LEFT, DW = RIGHT - DX;
const ENEMY_CARD = { x: DX + 26, y: CONTENT_TOP + 4, w: 196, h: 226 };
const ENEMY_LAYOUT = {
  card: ENEMY_CARD, rx: ENEMY_CARD.x + ENEMY_CARD.w + 36, rw: RIGHT - (ENEMY_CARD.x + ENEMY_CARD.w + 36),
  descMax: 104, statX: DX, statW: DW
};
// A color per enemy category (the link cards between an enemy and the troops it brings use the Spawned one).
const CATEGORY_COLORS = { ground: COLORS.button, air: COLORS.buttonBlue, bosses: 0xb03a2e, spawned: 0x23a99a };
const SPACE_COLOR = 0x23a99a; // the Space badge

// Defenses that attack (support towers like the F.L.O.C.K Tower never hit anything).
const ATTACKERS = DEFENSE_TYPES.filter((t) => !typeConfig(t).support);

function defenseHitsEnemy(defType, enemyKind) {
  const cfg = typeConfig(defType);
  return CONFIG.enemies[enemyKind].type === 'air' ? cfg.hitsAir : cfg.hitsGround;
}

const round1 = (n) => Math.round(n * 10) / 10;
// Stat bars compare against the regular enemies; a raid boss's bars are simply full.
const maxOf = (fn) => Math.max(...ENEMY_KINDS.filter((k) => !CONFIG.enemies[k].boss).map((k) => fn(CONFIG.enemies[k])));

// ---------- enemy stats ----------
function rangeText(cfg) {
  if (cfg.type === 'air' && cfg.attackRange <= 0) return 'Overhead';
  if (cfg.attackRange <= 0.5) return 'Melee';
  return `${cfg.attackRange} tiles`;
}

/** Longest reach of any enemy: attack range, or blast radius for exploders. */
const maxReach = () => maxOf((c) => Math.max(c.attackRange, c.blastRadius || 0));

/** Stat tiles for a carrier (Neegy Balloon): it never attacks, it drops troops. */
function carrierStats(cfg) {
  const troop = CONFIG.enemies[cfg.drops];
  return [
    { label: 'Health', value: formatGold(cfg.hp), frac: cfg.hp / maxOf((c) => c.hp), color: 0x4cd137 },
    { label: 'Drops', value: `${cfg.perDrop} ${troop.name.replace(/y$/, "ie")}s`, frac: 1, color: 0xff6b3d },
    { label: 'Drops every', value: `${cfg.dropInterval} s`, frac: 1 / cfg.dropInterval, color: 0xffc93c },
    { label: 'Attacks', value: 'Never (drops troops)', frac: 0.08, color: 0xe0452f },
    { label: 'Speed', value: `${cfg.speed} tiles/s`, frac: cfg.speed / maxOf((c) => c.speed), color: 0x3cb8ff },
    { label: 'On death', value: `Drops ${cfg.deathDrop} more`, frac: 1, color: 0xb36bff }
  ];
}

/** Enemies that blow themselves up (config `explodes`): one blast, extra damage to what they prefer. */
function exploderStats(cfg) {
  const vsWalls = cfg.prefers && cfg.prefers.includes('wall') ? cfg.damage * cfg.preferredDamageMultiplier : null;
  const stats = [
    { label: 'Health', value: formatGold(cfg.hp), frac: cfg.hp / maxOf((c) => c.hp), color: 0x4cd137 },
    { label: 'Blast damage', value: formatGold(cfg.damage), frac: cfg.damage / maxOf((c) => c.damage), color: 0xff6b3d }
  ];
  if (vsWalls !== null) stats.push({ label: 'Damage to walls', value: formatGold(vsWalls), frac: 1, color: 0xe0452f });
  stats.push(
    { label: 'Attacks', value: 'Once (explodes)', frac: 0.08, color: 0xffc93c },
    { label: 'Speed', value: `${cfg.speed} tiles/s`, frac: cfg.speed / maxOf((c) => c.speed), color: 0x3cb8ff },
    { label: 'Blast radius', value: `${cfg.blastRadius} tiles`, frac: cfg.blastRadius / maxReach(), color: 0xb36bff }
  );
  return stats.slice(0, 6);
}

function enemyStats(cfg) {
  if (cfg.explodes) return exploderStats(cfg);
  if (cfg.drops) return carrierStats(cfg);
  // Exploders hit once and carriers never hit, so they're left out of the attack-rate comparisons.
  const repeat = ENEMY_KINDS.map((k) => CONFIG.enemies[k]).filter((c) => !c.explodes && !c.drops);
  const dps = (c) => c.damage / c.attackInterval;
  const fastest = Math.min(...repeat.map((c) => c.attackInterval));
  const maxDps = Math.max(...repeat.map(dps));
  return [
    { label: 'Health', value: formatGold(cfg.hp), frac: cfg.hp / maxOf((c) => c.hp), color: 0x4cd137 },
    { label: 'Damage per hit', value: formatGold(cfg.damage), frac: cfg.damage / maxOf((c) => c.damage), color: 0xff6b3d },
    { label: 'Attacks every', value: `${cfg.attackInterval} s`, frac: fastest / cfg.attackInterval, color: 0xffc93c },
    { label: 'Damage per second', value: String(round1(dps(cfg))), frac: dps(cfg) / maxDps, color: 0xe0452f },
    { label: 'Speed', value: `${cfg.speed} tiles/s`, frac: cfg.speed / maxOf((c) => c.speed), color: 0x3cb8ff },
    { label: 'Attack range', value: rangeText(cfg), frac: Math.max(0.08, cfg.attackRange / maxReach()), color: 0xb36bff }
  ];
}

// ---------- building stats ----------
const fmt = (v) => (Number.isInteger(v) ? formatGold(v) : String(round1(v)));
const tiles = (n) => `${n} tile${n === 1 ? '' : 's'}`;

/** A stat that grows with level: "40 → 301", the bar showing level 1 against the top level. */
function grow(type, label, key, color, unit = '') {
  const lo = levelStats(type, 1)[key], hi = levelStats(type, maxLevel(type))[key];
  return { label, value: `${fmt(lo)}${unit} → ${fmt(hi)}${unit}`, frac: hi ? lo / hi : 0, growth: true, color };
}
/** A stat that stays the same at every level. */
const fixed = (label, value, frac, color) => ({ label, value, frac: Math.max(0.06, Math.min(1, frac)), color });

/** The Village Halls where a type's count goes up: "3 · 6 · 10 · 14" (each hall that allows one more). */
function moreAt(type) {
  const steps = [];
  for (let vh = 1; vh <= CONFIG.rules.maxTownHallLevel; vh++) {
    const n = limitFor(type, vh);
    if (n > limitFor(type, vh - 1)) steps.push(String(vh));
  }
  return steps.join(' · ');
}

// The Building page's bars (v0.18, Brady: the Upgrade and Research windows' standard stats, perkStats.js), read on a
// stand-in village with nothing researched; the facts under them leave out what a bar already shows.
const STAND_IN = { buildings: [], research: {}, overdrive: {}, mastery: {} };
const BAR_SHOWN = new Set(['Range', 'Fires every', 'Range (zap, aura, Aegis)', 'Catch radius']);
const HTP_BAR_STEP = 38, HTP_BAR_GAP = 24;

/** The standard stat bars for `type` at `level` (no perks), out of its top level; empty bars (0 of 0) left out. */
function buildingBars(type, level) {
  return infoBars(STAND_IN, { type, level, picks: [] }, { count: 6 }).filter((r) => r.max > 0);
}

/** A building type's stats (level 1 → max where they grow); v0.18: the page's fact rows read the fixed ones. */
function buildingStats(type) {
  const cfg = typeConfig(type);
  const top = maxLevel(type);
  const out = [grow(type, 'Health', 'hp', 0x4cd137)];
  const levels = fixed('Levels', String(top), top / 10, 0x9a7cff);
  if (type === 'townHall') {
    out.push(grow(type, 'Bitcoin capacity', 'capacity', 0xffc93c));
    // (v0.18) Each hall raises the three capacities: level 1 → max.
    const maxHall = CONFIG.rules.maxTownHallLevel;
    for (const group of CAPACITY_GROUPS) {
      const first = CONFIG.capacity[group].findIndex((n) => n > 0) + 1;
      const lo = capacityFor(group, first), hi = capacityFor(group, maxHall);
      out.push({ label: CAPACITY_NAMES[group] + (first > 1 ? ` (from VH${first})` : ''), value: `${lo} → ${hi}`, frac: lo / hi, growth: true, color: CAPACITY_COLORS[group] });
    }
  } else if (type === 'mine') {
    out.push(grow(type, 'Bitcoin per second', 'production', 0xffc93c));
    out.push(grow(type, 'Bitcoin held before collecting', 'stockCap', 0x3cb8ff));
  } else if (type === 'storage') {
    out.push(grow(type, 'Bitcoin capacity', 'capacity', 0xffc93c));
  } else if (type === 'house') {
    out.push(grow(type, 'Gnome workers', 'gnomes', 0xe85d4a));
  } else if (type === 'shakeCollector') {
    // (v0.14) Shakes a minute: the config's per-second rate is tiny.
    const perMin = (l) => Math.round(levelStats(type, l).production * 600) / 10;
    out.push({ label: 'Shakes per minute', value: `${perMin(1)} → ${perMin(top)}`, frac: perMin(1) / perMin(top), growth: true, color: RP_COLOR });
    out.push(grow(type, 'Holds before collecting', 'stockCap', 0x3cb8ff));
  } else if (type === 'shakeStorage') {
    out.push(grow(type, 'Shake capacity', 'capacity', RP_COLOR));
    out.push(fixed('More at Village Hall', moreAt(type), 1, 0x9b59d0));
  } else if (type === 'altar') {
    out.push(grow(type, 'Hero health', 'heroHp', 0x4cd137));
    out.push(grow(type, 'Hero damage per hit', 'heroDamage', 0xff6b3d));
    out.push(fixed('Guard range', `${CONFIG.altar.hero.guardRange} tiles`, CONFIG.altar.hero.guardRange / 10, 0x3cb8ff));
    out.push(fixed('Longest nap', `${CONFIG.altar.hero.maxSleepSeconds} s`, 0.6, 0x9b59d0));
    out.push(fixed('Upgrades cost', `${levelStats(type, 2).cost} → ${rpText(levelStats(type, top).cost)}`, 0.5, RP_COLOR));
  } else if (type === 'queenAltar') {
    const Q = CONFIG.queenAltar.hero;
    out.push(grow(type, 'Hero health', 'heroHp', 0x4cd137));
    out.push(grow(type, 'Hero damage per bolt', 'heroDamage', 0xff6b3d));
    out.push(fixed('Range / guard range', `${Q.attackRange} / ${Q.guardRange} tiles`, Q.guardRange / 10, 0x3cb8ff));
    out.push(fixed('Longest nap', `${Q.maxSleepSeconds} s`, 0.6, 0x9b59d0));
    out.push(fixed('Upgrades cost', `${formatGold(levelStats(type, 2).cost)} → ${rpText(levelStats(type, top).cost)}`, 0.5, RP_COLOR));
  } else if (type === 'caseoAltar') {
    const H = CONFIG.caseoAltar.hero, G = H.minigun;
    out.push(grow(type, 'Hero health', 'heroHp', 0x4cd137));
    out.push(grow(type, 'Hero damage per bullet', 'heroDamage', 0xff6b3d));
    out.push(fixed('Minigun fire rate', `${G.minRate} → ${G.maxRate} shots / s as it spins up`, G.minRate / G.maxRate, 0xffc93c));
    out.push(fixed('Overheats after', `${Math.ceil(G.heatMax / G.heatPerShot)} shots · cools ${G.overheatSeconds} s`, 0.5, 0xff5a2a));
    out.push(fixed('Range / guard range', `${H.attackRange} / ${H.guardRange} tiles`, H.guardRange / 10, 0x3cb8ff));
    out.push(fixed('Upgrades cost', `${formatGold(levelStats(type, 2).cost)} → ${rpText(levelStats(type, top).cost)}`, 0.5, RP_COLOR));
  } else if (type === 'mageAltar') {
    const M = CONFIG.mageAltar.hero;
    out.push(grow(type, 'Hero health', 'hp', 0x4cd137));
    out.push(grow(type, 'Damage per zap', 'heroDamage', 0xff6b3d));
    out.push(grow(type, 'Sanctuary Aura heal', 'heal', 0x9b4dff, ' HP/s'));
    out.push(fixed('Range (zap, aura, Aegis)', `${M.attackRange} tiles`, M.attackRange / 10, 0x3cb8ff));
    out.push(fixed('Upgrades cost', `${formatGold(levelStats(type, 2).cost)} → ${rpText(levelStats(type, top).cost)}`, 0.5, RP_COLOR));
  } else if (type === 'dj') {
    out.push(grow(type, 'Range', 'range', 0x4cd6ff, ' tiles'));
    out.push(grow(type, 'Gnome work speed', 'gnomeBoostPct', 0xffc93c, '%'));
    out.push(grow(type, 'Drop the Beat fire rate', 'beatPct', 0xff6b3d, '%'));
    out.push(grow(type, 'Drop the Beat length', 'beatSeconds', 0xc070ff, ' s'));
  } else if (type === 'bell') {
    // The Village Bell (v0.16.1: 10 levels, upgrades cost Bitcoin and Shakes): its ring, its pulses and its prices.
    const lo = levelStats(type, 1), hi = levelStats(type, top), two = levelStats(type, 2);
    out.push({ label: 'Ring the Bell boost', value: `${lo.ringBoost}x → ${hi.ringBoost}x`, frac: lo.ringBoost / hi.ringBoost, growth: true, color: 0xffc93c });
    out.push(grow(type, 'Ring time', 'ringSeconds', RP_COLOR, ' s'));
    out.push({ label: 'Pulses (in a wave)', value: `every ${lo.pulseEvery} → ${hi.pulseEvery} s, ${lo.pulseRadius} → ${hi.pulseRadius} tiles`, frac: lo.pulseRadius / hi.pulseRadius, growth: true, color: 0x4cd6ff });
    out.push(fixed('Upgrades cost', `${formatGold(two.cost)} + ${formatGold(two.shakes)} → ${formatGold(hi.cost)} Bitcoin + ${rpText(hi.shakes)}`, 0.5, 0xc98a12));
  } else if (type === 'fuelStation') {
    // The levels that open a new spell, how many a raid can carry (by Village Hall), and what an upgrade costs.
    const opens = [...new Set(SPELL_KINDS.map((k) => spellConfig(k).level))].sort((a, b) => a - b);
    out.push(fixed('New spell at level', opens.join(' · '), opens.length / top, 0x9b59d0));
    const slots = cfg.spellSlots.filter((n) => n > 0);
    out.push(fixed('Spells per raid', `${slots[0]} → ${slots[slots.length - 1]} (Village Hall)`, 1, 0x3cb8ff));
    out.push(fixed('Upgrades cost', `${levelStats(type, 2).cost} → ${rpText(levelStats(type, top).cost)}`, 0.5, RP_COLOR));
    const evens = Math.floor(top / 2); // (v0.18: every even level makes spells stronger)
    out.push(fixed('Stronger every even level', `+${Math.round(cfg.powerPerStep * 100)}% (+${Math.round(cfg.powerPerStep * evens * 100)}% at ${top})`, cfg.powerPerStep * 3, 0xff6b3d));
  } else if (type === 'rvlab') {
    // v0.18: odd levels open the path tiers, even levels the Mastery tiers.
    out.push(fixed('Perk tiers (odd levels)', `Tier 1 at Lv 1 → Tier ${labMaxTier(top)} at Lv ${labLevelForTier(labMaxTier(top))}`, 1, 0xff9a3c));
    out.push(fixed('Mastery tiers (even levels)', `Lv ${masteryLabLevels().join(' / ')}`, 1, 0xd9a21b));
    out.push(fixed('Village Hall needed', `${levelStats('rvlab', 1).townHall} → ${levelStats('rvlab', top).townHall}`, 1, 0x3cb8ff));
  } else if (type === 'wall') {
    const prices = typeConfig('wall').levels.map((l) => l.cost);
    out.push(fixed('Level price per wall', `${formatGold(prices[0])} → ${formatGold(prices[prices.length - 1])}`, 0.1, 0xffc93c));
    out.push(fixed('Upgrades', 'All walls at once', 1, 0x3cb8ff));
  } else if (type === 'mousetrap') {
    out.push(grow(type, 'Damage', 'damage', 0xff6b3d));
    out.push(grow(type, 'Holds enemies', 'hold', 0xffc93c, ' s'));
    out.push(fixed('Catch radius', tiles(cfg.range), cfg.range / 3, 0x3cb8ff));
  } else if (type === 'flock') {
    out.push(grow(type, 'Range', 'range', 0x4cd6ff, ' tiles'));
    out.push(grow(type, 'Marked damage bonus', 'markBonus', 0xff6b3d, '%'));
    out.push(fixed('Attacks', 'Never (support)', 0.06, 0xe0452f));
  } else if (type === 'ra') {
    out.push(grow(type, 'Beam damage / s', 'dps', 0xff6b3d));
    out.push(fixed('Range', tiles(cfg.range), cfg.range / 16, 0x3cb8ff));
    const heat = cfg.stages.slice(1).map((s) => `x${s.mult} at ${s.after}s`).join(', ');
    out.push(fixed('Heats up', heat, 1, 0xffc93c));
  } else if (isDefense(type)) {
    out.push(grow(type, type === 'catapult' ? 'Impact damage' : cfg.volley ? 'Damage per ball' : 'Damage', 'damage', 0xff6b3d));
    if (type === 'catapult') out.push(grow(type, 'Pool damage / s', 'poolDps', 0xff4fa3));
    if (type === 'ksi') {
      const lo = levelStats(type, 1).slow, hi = levelStats(type, top).slow;
      out.push({ label: `Chill (${cfg.chill.seconds} s)`, value: `${Math.round(lo * 100)}% → ${Math.round(hi * 100)}% slower`, frac: lo / hi, growth: true, color: 0x8fd8ff });
    }
    out.push(fixed('Range', `${tiles(cfg.range)}${cfg.minRange ? ` (not within ${cfg.minRange})` : ''}`, cfg.range / 16, 0x3cb8ff));
    // The MultiTurret (v0.16): a volley of balls, light against huge enemies (instead of a splash row).
    out.push(fixed('Fires every', `${cfg.fireInterval} s${cfg.volley ? ` (${cfg.volley.balls} balls)` : ''}`, 0.5 / cfg.fireInterval, 0xffc93c));
    if (cfg.lightShot) out.push(fixed('Huge enemies', `${Math.round(cfg.lightShot.mult * 100)}% damage`, cfg.lightShot.mult, 0xb36bff));
    else if (type !== 'catapult') out.push(fixed('Splash', cfg.splashRadius ? tiles(cfg.splashRadius) : 'None', (cfg.splashRadius || 0) / 1.5, 0xb36bff));
  }
  out.push(levels);
  if (type !== 'townHall') {
    const total = totalSpent(type, top);
    out.push(fixed('Total to max level', formatGold(total), total / totalSpent('ra', maxLevel('ra')), 0xc98a12));
  }
  return out;
}

/** Category tags for a building: what it is, what it hits, where it unlocks, how many, its size. */
function buildingTags(type) {
  const cfg = typeConfig(type);
  const tags = [];
  if (type === 'townHall') tags.push(['Your base', 0xc98a12]);
  else if (type === 'wall') tags.push(['Wall', 0x8a6a46]);
  else if (type === 'rvlab') tags.push(['Research', 0x9b59d0]);
  else if (type === 'dj') tags.push(['Utility', 0x9b59d0], ['Drop the Beat on the hotbar', 0xc070ff]);
  else if (type === 'fuelStation') tags.push(['Spells', 0x9b59d0], ['Brewed with Shakes', RP_COLOR], ['Cast from the hotbar', 0xc070ff]);
  else if (type === 'altar') tags.push(['Hero', 0xc98a12], ['Melee', 0xd0583c], ['Sleeps to heal', 0x6c7a89]);
  else if (type === 'queenAltar') tags.push(['Hero', 0xc98a12], ['Ranged', 0x23a99a], ['Ground & air', 0x3c8ad0], ['Sleeps to heal', 0x6c7a89]);
  else if (type === 'mageAltar') tags.push(['Hero', 0xc98a12], ['Never moves', 0x6c7a89], ['Ground & air', 0x3c8ad0], ['Heals', 0x9b4dff]);
  else if (type === 'caseoAltar') tags.push(['Hero', 0xc98a12], ['Hovers', 0x7a6bff], ['Ground & air', 0x3c8ad0], ['Overheats', 0xd0583c]);
  else if (!isDefense(type)) tags.push(['Economy', COLORS.buttonGood]);
  else if (cfg.trap) tags.push(['Hidden trap', 0x6c7a89]);
  else if (isSupport(type)) tags.push(['Support', 0x23a99a]);
  else tags.push(['Defense', COLORS.buttonDanger]);
  if (isDefense(type)) {
    tags.push(cfg.hitsGround && cfg.hitsAir ? ['Ground & air', COLORS.buttonBlue] : cfg.hitsAir ? ['Air only', COLORS.buttonBlue] : ['Ground only', COLORS.button]);
  }
  if (type !== 'townHall') {
    const group = capacityGroupOf(type);
    tags.push([`${group ? 'Opens' : 'Unlocks'} at VH${unlockTownHall(type)}`, COLORS.buttonDark]);
    // (v0.18) Capacity buildings: how many points one takes; the rest: how many you can have.
    if (group) tags.push([`Takes ${capacityWeight(type)} ${CAPACITY_NAMES[group]}`, CAPACITY_COLORS[group]]);
    else tags.push([`Up to ${limitFor(type, CONFIG.rules.maxTownHallLevel)}${type === 'wall' ? ' walls' : ''}`, COLORS.buttonDark]);
  }
  const { w, h } = footprintDims(type);
  tags.push([`${w}x${h} tile${w * h === 1 ? '' : 's'}`, COLORS.buttonDark]);
  return tags;
}

export class HowToPlayScene extends Phaser.Scene {
  constructor() {
    super('HowToPlayScene');
  }

  create() {
    const { width, height } = VIEW;
    // Higher-level building pictures stream in (src/assetPlan.js): when the one this page shows arrives (the Max
    // level picture, the Upgrades tab's Cannon), draw the page again with it.
    this.wantedArt = null;
    const onArt = (keys) => {
      if (!this.wantedArt || !keys.includes(this.wantedArt)) return;
      if (this.tab === 'buildings' && this.browsers.buildings.mode === 'detail') this.showBuilding(this.browsers.buildings.index, false);
      else if (this.tab === 'upgrades') this.showTab('upgrades');
    };
    this.game.events.on(ASSETS_ADDED, onArt);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.game.events.off(ASSETS_ADDED, onArt));
    showTitleBackdrop(this); // the animated title picture (still running from the title screen), drawn under this scene
    this.add.rectangle(0, 0, width, height, 0x000000, 0.55).setOrigin(0);

    const g = this.add.graphics();
    const header = 68;
    drawWindow(g, 40, 30, width - 80, height - 60, { header });
    const back = () => this.scene.start('TitleScene');
    this.add.text(width / 2, 34 + header / 2, 'How to Play', textStyle(40)).setOrigin(0.5);
    new Button(this, width - 54, 44, 54, 52, '', back, { color: COLORS.buttonDanger, icon: 'x', radius: 10 });

    // Tabs (green = shown).
    const x0 = width / 2 - (TABS.length * TAB.w + (TABS.length - 1) * TAB.gap) / 2 + TAB.w / 2;
    this.tabButtons = TABS.map((t, i) => new Button(this, x0 + i * (TAB.w + TAB.gap), TAB.y, TAB.w, TAB.h, t.label, () => this.showTab(t.key), { fontSize: 20, radius: 10 }));

    this.page = this.add.container(0, 0); // the shown tab's content, rebuilt on every switch
    // The two browsers: their category tabs, each tab's kinds (worked out from the data once), the whole list in tab
    // order (the detail page's arrows and "n / total" walk it), and where the player is: tab, page, focused card.
    const browser = (tabs, kindsOf, first, show) => {
      const byTab = Object.fromEntries(tabs.map((t) => [t.key, kindsOf(t.key)]));
      const list = tabs.flatMap((t) => byTab[t.key]);
      return { tabs, byTab, list, count: list.length, tab: first, page: 0, focus: 0, keyNav: false, index: 0, mode: 'grid', show };
    };
    this.browsers = {
      buildings: { ...browser(BUILDING_TABS, buildingTabKinds, 'economy', (i, a) => this.showBuilding(i, a)), artMax: false, categoryOf: buildingCategoryOf },
      enemies: { ...browser(ENEMY_TABS, enemyTabKinds, 'ground', (i, a) => this.showEnemy(i, a)), categoryOf: enemyCategoryOf }
    };

    new Button(this, width / 2, height - 82, 220, 58, 'Back', back, { color: COLORS.buttonGood, fontSize: 24 });
    const b = () => this.browsers[this.tab];
    // Esc: from a detail page back to its grid; anywhere else back to the title.
    this.input.keyboard.on('keydown-ESC', () => { if (b() && b().mode === 'detail') this.backToGrid(); else back(); });
    this.input.keyboard.on('keydown-BACKSPACE', () => { if (b() && b().mode === 'detail') this.backToGrid(); });
    const step = (d) => {
      const br = b();
      if (!br) return;
      if (br.mode === 'grid') this.moveFocus(d);
      else br.show((br.index + d + br.count) % br.count);
    };
    this.input.keyboard.on('keydown-LEFT', () => step(-1));
    this.input.keyboard.on('keydown-RIGHT', () => step(1));
    this.input.keyboard.on('keydown-UP', () => this.stepCategory(-1));
    this.input.keyboard.on('keydown-DOWN', () => this.stepCategory(1));
    const open = () => { const br = b(); if (br && br.mode === 'grid') this.openFocused(); };
    this.input.keyboard.on('keydown-ENTER', open);
    this.input.keyboard.on('keydown-SPACE', open);
    ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE'].forEach((k, i) => this.input.keyboard.on(`keydown-${k}`, () => this.showTab(TABS[i].key)));
    // Paging a grid: the mouse wheel, or a swipe across it.
    this.input.on('wheel', (p, over, dx, dy) => {
      const br = b();
      if (!br || br.mode !== 'grid' || Math.abs(dy) + Math.abs(dx) < 1 || this.time.now - (this.lastWheel || 0) < WHEEL_MS) return;
      this.lastWheel = this.time.now;
      this.turnPage(Math.sign(Math.abs(dy) >= Math.abs(dx) ? dy : dx));
    });
    this.input.on('pointerup', (p) => {
      const br = b();
      if (!br || br.mode !== 'grid') return;
      const s = renderScale(), x0 = p.downX / s, y0 = p.downY / s, dx = (p.upX - p.downX) / s, dy = (p.upY - p.downY) / s;
      if (y0 < GRID.y || y0 > GRID.y + GRID.h || x0 < GRID.x || x0 > GRID.x + GRID.w) return;
      if (Math.abs(dx) >= SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.5) this.turnPage(dx < 0 ? 1 : -1);
    });
    // The window changed size (a phone turned, a resized browser): reflow the grid.
    const onResize = () => { const br = b(); if (br && br.mode === 'grid') this.time.delayedCall(0, () => this.refreshBrowser()); };
    this.scale.on('resize', onResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off('resize', onResize));

    this.showTab('basics');
  }

  showTab(key) {
    this.tab = key;
    TABS.forEach((t, i) => { this.tabButtons[i].color = t.key === key ? COLORS.buttonGood : COLORS.buttonDark; this.tabButtons[i].redraw(); });
    this.page.removeAll(true);
    this.detail = null;
    if (key === 'basics') this.buildBasics();
    else if (key === 'upgrades') this.buildUpgrades();
    else if (key === 'leagues') this.buildLeagues();
    else { this.browsers[key].mode = 'grid'; this.buildBrowser(key); }
  }

  // ---------- shared drawing ----------
  /** A light card with an optional title; returns the y where its body starts. */
  card(x, y, w, h, title = '') {
    const g = this.add.graphics();
    g.fillStyle(COLORS.frame, 0.22).fillRoundedRect(x, y, w, h, 14);
    g.fillStyle(0xf6f1e6, 1).fillRoundedRect(x + 2, y + 2, w - 4, h - 5, 13);
    this.page.add(g);
    if (!title) return y + 14;
    this.page.add(this.add.text(x + 18, y + 12, title, textStyle(22)));
    return y + 50;
  }

  /** Bullet lines at (x, y), wrapped to `w`. Returns the y below them. */
  bullets(x, y, w, lines, size = 15) {
    // Shrink the text (down to 11 px) until every line fits above the bottom of the card.
    for (; size > 11; size--) {
      let h = y;
      for (const line of lines) {
        const probe = this.add.text(0, 0, line, bodyStyle(size, COLORS.ink, { wordWrap: { width: w - 16 }, lineSpacing: 2 }));
        h += probe.height + 8;
        probe.destroy();
      }
      if (h <= CONTENT_BOTTOM - 8) break;
    }
    for (const line of lines) {
      this.page.add(this.add.text(x, y, '•', bodyStyle(size, COLORS.inkAccent, { fontStyle: 'bold' })));
      const t = this.add.text(x + 16, y, line, bodyStyle(size, COLORS.ink, { wordWrap: { width: w - 16 }, lineSpacing: 2 }));
      this.page.add(t);
      y += t.height + 8;
    }
    return y;
  }

  /** Stat tiles in the right column of a browser: STAT_COLS columns of labeled bars from y. */
  statGrid(g, box, stats, y) {
    const L = this.lay, gap = 22, colW = (L.statW - gap * (STAT_COLS - 1)) / STAT_COLS;
    stats.forEach((s, i) => {
      const x = L.statX + (i % STAT_COLS) * (colW + gap), sy = y + Math.floor(i / STAT_COLS) * STAT_ROW;
      const label = this.add.text(x, sy, s.label, bodyStyle(13, COLORS.inkDim));
      const v = this.add.text(x + colW, sy, s.value, bodyStyle(13, COLORS.ink, { fontStyle: 'bold' })).setOrigin(1, 0);
      if (v.width > colW * 0.62) v.setFontSize(12);
      // Label (left) and value (right) share one line: a long pair shrinks (the value first) so they never touch.
      const room = colW - 8;
      if (label.width + v.width > room) {
        fitWidth(v, Math.max(colW * 0.45, room - label.width));
        fitWidth(label, room - v.displayWidth);
      }
      box.add([label, v]);
      if (s.growth) {
        // Growth bar: the faint part is the top level, the solid part level 1.
        drawStatBar(g, x, sy + 20, colW, 1, s.color);
        g.fillStyle(0x2c261f, 0.55).fillRoundedRect(x + 2, sy + 22, colW - 4, 8, 4);
        g.fillStyle(s.color, 1).fillRoundedRect(x + 2, sy + 22, Math.max(8, (colW - 4) * Math.max(0, Math.min(1, s.frac))), 8, 4);
      } else drawStatBar(g, x, sy + 20, colW, s.frac, s.color);
    });
  }

  /** Tags in a row from (x, y), wrapping inside the right column. Returns the y below them. */
  tagRow(box, x, y, tags) {
    let tx = x, ty = y;
    for (const [label, color] of tags) {
      const probe = this.add.text(0, 0, label, textStyle(14));
      const w = probe.width + 22;
      probe.destroy();
      if (tx + w > RIGHT) { tx = x; ty += 32; }
      tx += drawTag(this, box, tx, ty, label, color, textStyle(14)) + 8;
    }
    return ty + 32;
  }

  // ---------- Leagues ----------
  buildLeagues() {
    const w = RIGHT - LEFT;
    // Where you stand, when you're logged in (the same number the Profile uses).
    const player = session && session.loggedIn;
    const best = player ? session.stats.bestWave || 0 : -1;
    const top = this.card(LEFT, CONTENT_TOP + 4, w, 262, 'Every league');
    addLeagueRow(this, (o) => this.page.add(o), { x: LEFT + 18, y: top + 4, w: w - 36, h: 262 - 62, best, large: true });
    const y = CONTENT_TOP + 4 + 262 + 14;
    const by = this.card(LEFT, y, w, CONTENT_BOTTOM - y, 'How leagues work');
    this.bullets(LEFT + 22, by - 6, w - 44, [
      'Your league comes from the furthest wave you have survived on your account.',
      `Your badge shows on your Profile and on the Leaderboard, which ranks players by furthest wave. There are ${LEAGUES.length} leagues, from Bronze to WarLord.`,
      player ? 'Your Profile at the top left shows how close you are to the next league.' : 'Log in to see your own league and how far you are from the next one.'
    ], 14);
  }

  /**
   * Short tips under a card's title: an icon on the left, a bold heading and a line or two of text beside it. The
   * text shrinks together until every tip fits the card (v0.18 redesign: short tips instead of long bullets).
   */
  tips(x, y, w, bottom, items, fixedSize = 0) {
    const iconW = 44, tx = x + iconW + 12, tw = w - iconW - 12;
    const measure = (size) => {
      let h = 0;
      for (const it of items) {
        const head = this.add.text(0, 0, it.title, bodyStyle(size + 2));
        const body = this.add.text(0, 0, it.text, bodyStyle(size, COLORS.ink, { wordWrap: { width: tw }, lineSpacing: 1 }));
        h += Math.max(iconW, head.height + body.height) + 10;
        head.destroy(); body.destroy();
      }
      return h - 10;
    };
    let size = fixedSize || this.tipSize(w, bottom - y, items);
    // Spread the tips over the card when there's room to spare.
    const spare = Math.max(0, bottom - y - measure(size)), gap = 10 + Math.min(18, spare / Math.max(1, items.length - 1));
    for (const it of items) {
      const head = this.add.text(tx, y, it.title, bodyStyle(size + 2, COLORS.inkAccent));
      const body = this.add.text(tx, y + head.height, it.text, bodyStyle(size, COLORS.ink, { wordWrap: { width: tw }, lineSpacing: 1 }));
      const h = Math.max(iconW, head.height + body.height);
      this.page.add([head, body]);
      this.tipIcon(x + iconW / 2, y + Math.min(h, iconW + 6) / 2, iconW, it.icon);
      y += h + gap;
    }
    return y;
  }

  /** The biggest text size (from 16 on phones, 15 else, down to 11) at which the tips fit `room` px. */
  tipSize(w, room, items) {
    const tw = w - 44 - 12;
    const measure = (size) => items.reduce((h, it) => {
      const head = this.add.text(0, 0, it.title, bodyStyle(size + 2));
      const body = this.add.text(0, 0, it.text, bodyStyle(size, COLORS.ink, { wordWrap: { width: tw }, lineSpacing: 1 }));
      const out = h + Math.max(44, head.height + body.height) + 10;
      head.destroy(); body.destroy();
      return out;
    }, -10);
    let size = IS_TOUCH ? 16 : 15;
    while (size > 11 && measure(size) > room) size--;
    return size;
  }

  /** A hero's altar with its hero on it, fitted between `top` and `bottom` around cx, `w` wide, added to container `c`. */
  altarInBox(c, type, level, cx, top, bottom, w) {
    const h = bottom - top, below = h * 0.16;
    return standAltar(this, { add: (o) => { c.add(o); return o; } }, { key: buildingTextureKey(this, type, level),
      footing: showcaseFooting(type, level), cx, groundY: bottom - below, maxW: w, maxAbove: h - below, maxBelow: below });
  }

  /** A tip's icon: the first loaded picture in `keys`, else a colored badge with a letter. */
  tipIcon(cx, cy, size, { keys = [], color = COLORS.button, letter = '?' }) {
    const key = keys.find((k) => k && this.textures.exists(k) && k !== '__MISSING');
    if (key) { this.page.add(fitIcon(this.add.image(cx, cy, key), size, size)); return; }
    const g = this.add.graphics();
    g.fillStyle(COLORS.frame, 1).fillCircle(cx, cy + 1, size / 2 - 2);
    g.fillStyle(color, 1).fillCircle(cx, cy, size / 2 - 4);
    this.page.add(g);
    this.page.add(this.add.text(cx, cy, letter, textStyle(18)).setOrigin(0.5));
  }

  /** Three cards side by side, each a title over its tips. */
  tipColumns(cols) {
    const gap = 20, w = (RIGHT - LEFT - gap * 2) / 3, h = CONTENT_BOTTOM - CONTENT_TOP;
    // One text size for all three cards (the smallest any of them needs), so the page reads evenly.
    const top = CONTENT_TOP + 48, bottom = CONTENT_TOP + h - 14;
    const size = Math.min(...cols.map(([, items]) => this.tipSize(w - 32, bottom - top, items)));
    cols.forEach(([title, items], i) => {
      const x = LEFT + i * (w + gap);
      const y = this.card(x, CONTENT_TOP, w, h, title);
      this.tips(x + 16, y - 2, w - 32, bottom, items, size);
    });
  }

  // ---------- Basics ----------
  buildBasics() {
    const night = CONFIG.rules.night, pct = (v) => `${Math.round(v * 100)}%`;
    const pic = (type, level = 1) => buildingTextureKey(this, type, level);
    const sieges = [...Object.values(CONFIG.rules.sieges || {}).map((s) => s.wave), CONFIG.rules.finale.wave].sort((a, b) => a - b);
    this.tipColumns([
      ['Controls', [
        { icon: { keys: [TEX.shopButton], letter: '+' }, title: 'Build',
          text: IS_TOUCH ? 'Pick a building in the Shop, drag it into place and tap Place.' : 'Pick a building in the Shop, drag it into place and click Place.' },
        { icon: { keys: [statIconKey('range')], color: COLORS.buttonBlue, letter: '✥' }, title: 'Look around',
          text: IS_TOUCH ? 'Drag to move the map. Pinch to zoom.' : 'Drag to move the map. Scroll to zoom.' },
        { icon: { keys: [TEX.editButton], letter: 'E' }, title: 'Edit Mode',
          text: 'The Edit button lets you move buildings. Press Save when you are done.' },
        { icon: { keys: [TEX.feastReady], color: 0xd9a21b, letter: '1' }, title: 'Hotbar',
          text: IS_TOUCH ? 'In a wave, tap a slot at the bottom to use a hero ability or a spell.' : 'In a wave, click a slot at the bottom or press 1-9 to use a hero ability or a spell.' },
        { icon: { keys: [IS_TOUCH ? TEX.achievementIcon : TEX.settingsButton], color: 0x6c7a89, letter: IS_TOUCH ? '★' : '⚙' }, title: IS_TOUCH ? 'Profile' : 'Esc',
          text: IS_TOUCH ? 'Tap your Profile at the top left for your league, achievements and stats.' : 'Cancels building, closes a window or pauses the game.' }
      ]],
      ['Waves', [
        { icon: { keys: [TEX.startButton, TEX.spawnMarker], color: COLORS.buttonGood, letter: '!' }, title: 'Start Wave',
          text: `You get ${CONFIG.rules.waveCountdown} seconds to get ready. Red ! marks show where enemies will come from.` },
        { icon: { keys: [statIconKey('speed')], color: COLORS.buttonBlue, letter: '»' }, title: 'Speed',
          text: `The 1x button switches between 1x, 2x and 4x speed.${IS_TOUCH ? '' : ' T does the same.'}` },
        { icon: { keys: [TEX.siegeTrophy], color: 0xb03a2e, letter: '☠' }, title: 'Bosses and Sieges',
          text: `Every ${CONFIG.waveThemes.boss.every}th wave is a Boss Wave. Sieges hit at waves ${sieges.slice(0, -1).join(', ')} and ${sieges[sieges.length - 1]}.` },
        { icon: { keys: [statIconKey('time')], color: 0x34495e, letter: '☾' }, title: 'Night',
          text: `About every 8 minutes. Enemies hit ${pct(night.damage - 1)} harder, but you earn ${pct(night.lootBonus)} more.` },
        { icon: { keys: [statIconKey('star')], color: 0xd9a21b, letter: '★' }, title: 'Stars',
          text: `Up to 3 stars for what survives. 3 stars pays ${pct(CONFIG.rules.waveStars.bonus[2])} more. Everything is rebuilt free after a wave.` }
      ]],
      ['Bitcoin & Shakes', [
        { icon: { keys: [pic('mine')], color: 0xd9a21b, letter: '₿' }, title: 'Bitcoin',
          text: 'Mines make it. Click one to collect from all of them. Defeated enemies pay it too.' },
        { icon: { keys: [statIconKey('gold_capacity'), pic('storage')], color: 0xd9a21b, letter: '₿' }, title: 'Storage',
          text: 'Your Village Hall and Bitcoin Storages set how much you can hold. Enemies steal from Storages.' },
        { icon: { keys: [TEX.researchPoint], color: RP_COLOR, letter: 'S' }, title: 'Shakes',
          text: 'Collectors, defeated enemies and every wave you beat give Shakes.' },
        { icon: { keys: [statIconKey('shake_capacity'), pic('shakeStorage')], color: RP_COLOR, letter: 'S' }, title: 'Spend them',
          text: 'Shakes pay for perks, heroes, spells and merges. Extra past your cap is lost.' },
        { icon: { keys: [statIconKey('gnomes')], color: COLORS.buttonGood, letter: 'G' }, title: 'Gnomes',
          text: 'They mine extra Bitcoin and repair your buildings.' }
      ]]
    ]);
  }

  // ---------- Upgrades ----------
  buildUpgrades() {
    const pic = (type, level = 1) => buildingTextureKey(this, type, level);
    const c = (list) => list.map(formatGold).join(' / ');
    const lab = CONFIG.rvlab, labTop = lab.levels.length;
    this.wantedArt = buildingLevelKey('cannon', artTier(5, 'cannon')); // (redrawn when it streams in)
    this.tipColumns([
      ['Leveling up', [
        { icon: { keys: [statIconKey('hp')], letter: '↑' }, title: 'Upgrade',
          text: 'Select a building and press Upgrade, between waves. Each level adds health and power.' },
        { icon: { keys: [pic('townHall')], letter: 'V' }, title: 'Village Hall',
          text: 'Unlocks buildings, levels and more Capacity. It never makes waves harder.' },
        { icon: { keys: ['ui_capacity_defense'], color: CAPACITY_COLORS.defense, letter: 'C' }, title: 'Capacity',
          text: 'Each building costs the points on its shield. Build any mix that fits.' },
        { icon: { keys: ['bld_wall_lv3', 'bld_wall_lv1'], color: 0x8e8e8e, letter: 'W' }, title: 'Walls',
          text: 'Upgrade Walls raises every wall at once.' },
        { icon: { keys: [TEX.coin], color: 0xd9a21b, letter: '₿' }, title: 'Sell and rebuild',
          text: `Sell between waves for ${Math.round(SELL_SHARE * 100)}% back. Rebuild early for ${Math.round(CONFIG.rules.rebuildCostShare * 100)}% of the cost, or wait for the free rebuild.` }
      ]],
      ['RV Lab perks', [
        { icon: { keys: [pic('rvlab', 3), pic('rvlab')], color: 0x8e5bd6, letter: 'L' }, title: 'The RV Lab',
          text: `Opens at Village Hall ${lab.unlockTownHall}. It goes to Level ${labTop} and upgrades with Shakes.` },
        { icon: { keys: [statIconKey('research')], color: PATH_COLORS.a, letter: 'A' }, title: 'Pick a path',
          text: 'Your first perk picks Path A, B or C for that building type. A reset costs Shakes.' },
        { icon: { keys: [pic('cannon', 5)], letter: '✔' }, title: 'All at once',
          text: 'A perk goes onto every building of its type, at any level.' },
        { icon: { keys: [TEX.researchReady], color: 0x8e5bd6, letter: '5' }, title: 'Five tiers',
          text: `Odd RV Lab levels open them: tier 2 at level ${labLevelForTier(2)}, up to tier 5 at level ${labLevelForTier(5)}.` },
        { icon: { keys: [TEX.researchPoint], color: RP_COLOR, letter: 'S' }, title: 'Prices',
          text: `${c(ABILITY_COSTS.research)} Shakes per tier.` }
      ]],
      ['Merging and Mastery', [
        { icon: { keys: [MERGE_GEAR], color: 0xd9a21b, letter: '+' }, title: 'Merge',
          text: 'Two top-level copies of a defense become one stronger building with its own ability.' },
        { icon: { keys: ['ui_capacity_defense'], color: COLORS.button, letter: '2' }, title: 'Counts twice',
          text: 'A merged building uses the capacity of both copies.' },
        { icon: { keys: [statIconKey('star')], color: 0xd9a21b, letter: '★' }, title: 'Mastery',
          text: 'Research just for merged buildings. In the RV Lab, switch the card to Merged.' },
        { icon: { keys: [TEX.researchReady], color: 0xd9a21b, letter: '★' }, title: 'Mastery tiers',
          text: `Even RV Lab levels open them, ${masteryLabLevels().join(', ')}. They cost Shakes and Bitcoin.` },
        { icon: { keys: [TEX.overdrive], color: 0x2f7fd1, letter: 'O' }, title: 'Overdrive',
          text: 'Beat the Final Siege to power buildings past their top level in the RV Lab.' }
      ]]
    ]);
  }

  // ---------- browsers (Buildings / Enemies) ----------
  /** The shown browser's grid (its category tabs, cards and pager) or its detail page. */
  buildBrowser(key) {
    const b = this.browsers[key];
    this.lay = key === 'buildings' ? BUILDING_LAYOUT : ENEMY_LAYOUT;
    this.gridCards = [];
    if (b.mode === 'grid') { this.buildGrid(key); return; }
    // The detail page: the picture card's arrows (the card and details are rebuilt per entry in this.detail) and a
    // button back to the grid, bottom left.
    this.detail = this.add.container(0, 0);
    this.page.add(this.detail);
    const card = this.lay.card, midY = card.y + card.h / 2;
    const step = (d) => b.show((b.index + d + b.count) % b.count);
    const prev = new Button(this, card.x, midY, 44, 44, '', () => step(-1), { color: COLORS.buttonBlue, circle: true, icon: 'left' });
    const next = new Button(this, card.x + card.w, midY, 44, 44, '', () => step(1), { color: COLORS.buttonBlue, circle: true, icon: 'right' });
    this.backBtn = new Button(this, LEFT + 125, VIEW.height - 78, 250, 48, '', () => this.backToGrid(), { color: COLORS.buttonBlue, fontSize: 20 });
    this.page.add([prev, next, this.backBtn]);
    b.show(b.index, false);
  }

  /** Rebuild the shown browser (after a category, page or mode change, or a resize). */
  refreshBrowser() {
    if (!this.browsers[this.tab]) return;
    this.page.removeAll(true);
    this.detail = null;
    this.buildBrowser(this.tab);
  }

  /** Screen px per view px: the 1280 x 720 view is scaled to fit the window (the canvas's shown size over the view's). */
  displayScale() {
    const w = this.scale.displaySize && this.scale.displaySize.width;
    return w > 0 ? w / VIEW_W : 1;
  }

  /** The grid: category tabs (with counts), the cards of the shown page, and the pager when there's more than one. */
  buildGrid(key) {
    const b = this.browsers[key];
    const tw = (GRID.w - SUBTAB.gap * (b.tabs.length - 1)) / b.tabs.length;
    b.tabs.forEach((t, i) => {
      this.page.add(new Button(this, GRID.x + tw / 2 + i * (tw + SUBTAB.gap), SUBTAB.y, tw, SUBTAB.h, `${t.label} · ${b.byTab[t.key].length}`,
        () => this.pickCategory(t.key), { fontSize: 18, radius: 10, color: t.key === b.tab ? COLORS.buttonGood : COLORS.buttonDark }));
    });
    const kinds = b.byTab[b.tab] || [];
    const L = this.grid = gridLayout({ areaW: GRID.w, areaH: GRID.h, scale: this.displayScale(), touch: IS_TOUCH, count: kinds.length });
    if (b.pendingFocus) { // back from a detail page: on that card's page, with the focus on it
      const at = kinds.indexOf(b.pendingFocus);
      if (at >= 0) { b.focus = at; b.page = Math.floor(at / L.perPage); }
      b.pendingFocus = null;
    }
    b.page = Math.max(0, Math.min(L.pages - 1, b.page));
    b.focus = Math.max(0, Math.min(kinds.length - 1, b.focus));
    const start = b.page * L.perPage;
    kinds.slice(start, start + L.perPage).forEach((kind, j) => {
      const col = j % L.cols, row = Math.floor(j / L.cols);
      this.gridCard(key, kind, GRID.x + col * (L.cardW + CARD_GAP) + L.cardW / 2, GRID.y + row * (L.cardH + CARD_GAP) + L.cardH / 2, L.cardW, L.cardH, start + j);
    });
    this.showFocus();
    if (L.pages > 1) this.pager(b, L.pages);
  }

  /** Page arrows with a dot per page between them (the shown page's dot filled); the dots can be clicked. */
  pager(b, pages) {
    const P = PAGER;
    const prev = new Button(this, P.x - P.spread, P.y, P.size, P.size, '', () => this.turnPage(-1), { color: COLORS.buttonBlue, circle: true, icon: 'left' });
    const next = new Button(this, P.x + P.spread, P.y, P.size, P.size, '', () => this.turnPage(1), { color: COLORS.buttonBlue, circle: true, icon: 'right' });
    if (b.page === 0) prev.setAlpha(0.45);
    if (b.page === pages - 1) next.setAlpha(0.45);
    this.page.add([prev, next]);
    const gap = Math.min(26, (P.spread * 2 - P.size - 20) / pages), x0 = P.x - (gap * (pages - 1)) / 2;
    const g = this.add.graphics();
    this.page.add(g);
    for (let i = 0; i < pages; i++) {
      const x = x0 + i * gap, on = i === b.page;
      g.fillStyle(COLORS.frame, 1).fillCircle(x, P.y, on ? 9 : 7);
      g.fillStyle(on ? 0xffd04a : 0xf6f1e6, 1).fillCircle(x, P.y, on ? 7 : 5);
      const z = this.add.zone(x, P.y, gap, 30).setInteractive({ useHandCursor: true });
      z.on('pointerup', () => { playClick(this); b.page = i; this.refreshBrowser(); });
      this.page.add(z);
    }
    this.page.add(this.add.text(P.x, P.y + 24, `Page ${b.page + 1} / ${pages}`, bodyStyle(13, COLORS.text)).setOrigin(0.5, 0));
  }

  /**
   * One card (centered at cx, cy; w x h view px): the picture on the spotlight tile, the name, a strip with the debut
   * wave (enemies) or the unlock hall (buildings), and an enemy's Space badge. Sizes follow the card (unit u), so it
   * reads the same on every screen. Click / tap opens its page; a swipe doesn't.
   */
  gridCard(key, kind, cx, cy, w, h, pos) {
    const building = key === 'buildings';
    const c = this.add.container(cx, cy);
    const u = Math.min(w, h * 0.75) / 130;
    const pad = 8 * u, top = -h / 2, bottom = h / 2;
    const stripH = Math.round(26 * u), stripY = bottom - pad - stripH;
    const nameSize = Math.max(12, Math.round(16 * u)), lineSize = Math.max(11, Math.round(14 * u));
    const nameH = nameSize * 2.4, nameTop = stripY - 3 * u - nameH;
    const picBottom = nameTop - 2 * u;
    const g = this.add.graphics();
    drawShowcaseCard(g, -w / 2, top, w, h, { tileY: picBottom - 6 * u, tileW: Math.min(64 * u, w * 0.3) });
    drawCardStrip(g, -w / 2 + 6 * u, stripY, w - 12 * u, stripH);
    c.add(g);
    // (a hero's altar with the hero standing on it, v0.18)
    const footing = building ? showcaseFooting(kind, 1) : null;
    if (footing) this.altarInBox(c, kind, 1, 0, top + pad + 22 * u, picBottom, w - 24 * u);
    else c.add(fitIcon(this.add.image(0, picBottom, building ? buildingTextureKey(this, kind, 1) : enemyKey(kind)).setOrigin(0.5, 1), w - 24 * u, picBottom - (top + pad + 22 * u)));
    const name = this.add.text(0, nameTop + nameH / 2, building ? buildingName(kind) : CONFIG.enemies[kind].name,
      textStyle(nameSize, COLORS.text, { align: 'center', wordWrap: { width: w - 14 * u } })).setOrigin(0.5);
    name.setScale(Math.min(1, nameH / name.height, (w - 10 * u) / name.width));
    const line = this.add.text(0, stripY + stripH / 2 - 1, building ? buildingCardLine(kind) : enemyCardLine(kind), textStyle(lineSize)).setOrigin(0.5);
    fitWidth(line, w - 22 * u);
    c.add([name, line]);
    if (!building) c.add(this.spaceBadge(w / 2 - 6 * u, top + 6 * u, enemySpace(kind), Math.max(11, Math.round(13 * u)), true));
    if (HERO_TYPES.includes(kind)) c.add(addHeroBadge(this, -w / 2 + 22 * u, top + 22 * u, 34 * u, heroKindOf(kind)));
    // The keyboard's focus: a gold frame a little outside the card.
    const ring = this.add.graphics();
    ring.lineStyle(4, 0xffd04a, 1).strokeRoundedRect(-w / 2 - 4, top - 4, w + 8, h + 10, 14);
    ring.lineStyle(1.5, COLORS.frame, 0.9).strokeRoundedRect(-w / 2 - 6.5, top - 6.5, w + 13, h + 15, 16);
    ring.setVisible(false);
    c.add(ring);
    c.setSize(w, h).setInteractive({ useHandCursor: true });
    c.on('pointerover', () => this.tweens.add({ targets: c, scale: 1.04, duration: 90 }));
    c.on('pointerout', () => this.tweens.add({ targets: c, scale: 1, duration: 90 }));
    c.on('pointerup', (p) => {
      const s = renderScale();
      if (Math.hypot(p.upX - p.downX, p.upY - p.downY) / s > 14) return; // a swipe, not a tap
      playClick(this);
      this.openItem(key, kind);
    });
    this.page.add(c);
    this.gridCards.push({ c, ring, pos });
  }

  /**
   * A teal "Space N" pill: how much of a wave's capacity the enemy takes. (x, y) is its top-right corner (`right`)
   * or top-left. Returns a container.
   */
  spaceBadge(x, y, space, size, right = false) {
    const box = this.add.container(0, 0);
    const t = this.add.text(0, 0, `Space ${space}`, textStyle(size)).setOrigin(0.5);
    const bw = t.width + size * 1.2, bh = size + 12;
    const bx = right ? x - bw : x;
    const g = this.add.graphics();
    drawGlossy(g, bx, y, bw, bh, SPACE_COLOR, { radius: bh / 2, lip: 2, shadow: false });
    t.setPosition(bx + bw / 2, y + bh / 2 - 1);
    box.add([g, t]);
    return box;
  }

  /** The keyboard focus ring on the focused card (only once the keys have been used). */
  showFocus() {
    const b = this.browsers[this.tab];
    for (const gc of this.gridCards || []) gc.ring.setVisible(!!b && b.keyNav && gc.pos === b.focus);
  }

  /** Left / right in a grid: move the focus a card, turning the page when it leaves this one. */
  moveFocus(d) {
    const b = this.browsers[this.tab], n = (b.byTab[b.tab] || []).length;
    if (!n) return;
    b.keyNav = true;
    b.focus = (b.focus + d + n) % n;
    const page = Math.floor(b.focus / this.grid.perPage);
    if (page !== b.page) { b.page = page; this.refreshBrowser(); } else this.showFocus();
  }

  /** Enter in a grid: open the focused card. */
  openFocused() {
    const b = this.browsers[this.tab], kind = (b.byTab[b.tab] || [])[b.focus];
    if (kind) this.openItem(this.tab, kind);
  }

  /** The previous / next page of the shown grid (from the arrows, the wheel or a swipe). */
  turnPage(d) {
    const b = this.browsers[this.tab];
    if (!b || !this.grid) return;
    const page = Math.max(0, Math.min(this.grid.pages - 1, b.page + d));
    if (page === b.page) return;
    b.page = page;
    b.focus = page * this.grid.perPage;
    this.refreshBrowser();
  }

  /** A category tab: its grid from the first page. */
  pickCategory(tab) {
    const b = this.browsers[this.tab];
    if (!b || !b.byTab[tab]) return;
    b.tab = tab;
    b.page = 0;
    b.focus = 0;
    b.mode = 'grid';
    this.refreshBrowser();
  }

  /** Open a card's detail page. */
  openItem(key, kind) {
    const b = this.browsers[key];
    b.index = Math.max(0, b.list.indexOf(kind));
    b.mode = 'detail';
    this.refreshBrowser();
  }

  /** From a detail page back to the grid it belongs to, on the page that holds it. */
  backToGrid() {
    const b = this.browsers[this.tab];
    if (!b) return;
    b.mode = 'grid';
    b.pendingFocus = b.list[b.index];
    b.tab = b.categoryOf(b.list[b.index]);
    this.refreshBrowser();
  }

  /** Up / down: the next or previous category (in a grid its tab; on a page the category's first entry). */
  stepCategory(d) {
    const b = this.browsers[this.tab];
    if (!b) return;
    const tabs = b.tabs.filter((t) => b.byTab[t.key].length);
    const at = tabs.findIndex((t) => t.key === (b.mode === 'grid' ? b.tab : b.categoryOf(b.list[b.index])));
    const next = tabs[(at + d + tabs.length) % tabs.length];
    if (b.mode === 'grid') this.pickCategory(next.key);
    else b.show(b.list.indexOf(b.byTab[next.key][0]));
  }

  /** Start a fresh detail view for entry `index`: the back button names its category. */
  beginDetail(index) {
    const b = this.browsers[this.tab];
    b.tab = b.categoryOf(b.list[index]);
    const label = b.tabs.find((t) => t.key === b.tab)?.label || '';
    if (this.backBtn) this.backBtn.setLabel(`‹ All ${label}`);
    const p = this.detail;
    p.removeAll(true);
    const g = this.add.graphics();
    p.add(g);
    return g;
  }

  /** Picture card: the picture on the spotlight tile, "n / total", and a strip at the bottom. */
  pictureCard(g, key, index, total, strip, coinStrip, animate, altar = null) {
    const p = this.detail, CARD = this.lay.card;
    const tileY = CARD.y + CARD.h - 66;
    drawShowcaseCard(g, CARD.x, CARD.y, CARD.w, CARD.h, { tileY, tileW: 64 });
    // A hero's altar shows its hero standing on it (v0.18, Brady).
    const pic = altar ? this.altarInBox(p, altar.type, altar.level, CARD.x + CARD.w / 2, tileY + 18 - 150, tileY + 18, CARD.w - 50)
      : this.add.image(CARD.x + CARD.w / 2, tileY + 18, key).setOrigin(0.5, 1);
    if (!altar) {
      pic.setScale(Math.min((CARD.w - 50) / pic.frame.width, 150 / pic.frame.height));
      p.add(pic);
    }
    p.add(this.add.text(CARD.x + 12, CARD.y + 8, `${index + 1} / ${total}`, textStyle(15)));
    drawCardStrip(g, CARD.x + 6, CARD.y + CARD.h - 36, CARD.w - 12);
    const label = this.add.text(0, CARD.y + CARD.h - 22, strip, textStyle(17)).setOrigin(0.5);
    p.add(label);
    if (coinStrip) {
      const coin = this.add.image(0, CARD.y + CARD.h - 21, TEX.coin);
      coin.setScale(24 / coin.frame.height);
      const bw = label.width + 6 + 24;
      label.setX(CARD.x + CARD.w / 2 - bw / 2 + label.width / 2);
      coin.setX(CARD.x + CARD.w / 2 + bw / 2 - 12);
      p.add(coin);
    } else label.setX(CARD.x + CARD.w / 2);
    if (animate) {
      // Pop in: each picture (an altar and its hero too) grows from 80% of its size.
      for (const o of [pic, pic.heroImage].filter(Boolean)) {
        const fit = o.scaleX;
        o.setScale(fit * 0.8);
        this.tweens.add({ targets: o, scale: fit, duration: 220, ease: 'Back.easeOut' });
      }
    }
    return pic;
  }

  /** Name (shrunk to fit) with a subtitle under it. Returns the y below. */
  nameBlock(name, sub) {
    const p = this.detail, { rx, rw, card } = this.lay;
    const t = this.add.text(rx, card.y - 6, name, textStyle(30));
    if (t.width > rw) t.setStyle(textStyle(Math.floor(30 * rw / t.width)));
    p.add(t);
    let y = t.y + t.height;
    if (sub) {
      const s = this.add.text(rx + 2, y - 2, sub.toUpperCase(), bodyStyle(14, COLORS.inkAccent, { letterSpacing: 2 }));
      p.add(s);
      y = s.y + s.height;
    }
    return y;
  }

  description(text, y) {
    const { rx, rw, descMax } = this.lay;
    const d = this.add.text(rx, y, text || '', bodyStyle(15, COLORS.ink, { wordWrap: { width: rw }, lineSpacing: 3 }));
    // Long descriptions step down in size until they fit their box.
    for (let size = 14; d.height > descMax && size >= 11; size--) d.setFontSize(size).setLineSpacing(1);
    this.detail.add(d);
    return d.y + d.height;
  }

  // ---------- Buildings ----------
  showBuilding(index, animate = true) {
    const b = this.browsers.buildings;
    b.index = index;
    const type = b.list[index];
    const g = this.beginDetail(index);
    const top = maxLevel(type);
    const level = b.artMax ? top : 1;
    this.wantedArt = buildingLevelKey(type, artTier(level, type));
    const strip = type === 'townHall' ? 'Your base' : formatGold(buildCost(type));
    this.pictureCard(g, buildingTextureKey(this, type, level), index, b.count, strip, type !== 'townHall', animate,
      showcaseFooting(type, level) ? { type, level } : null);
    if (HERO_TYPES.includes(type)) this.detail.add(addHeroBadge(this, CARD.x + CARD.w - 30, CARD.y + 32, 42, heroKindOf(type))); // the hero's portrait
    // Level 1 / Max level picture toggle under the card.
    const p = this.detail;
    const tw = (CARD.w - 8) / 2, ty = CARD.y + CARD.h + 26;
    [['Level 1', false], [`Level ${top}`, true]].forEach(([label, max], i) => {
      const btn = new Button(this, CARD.x + tw / 2 + i * (tw + 8), ty, tw, 50, label, () => { b.artMax = max; this.showBuilding(index, false); },
        { fontSize: 15, radius: 9, color: b.artMax === max ? COLORS.buttonGood : COLORS.buttonDark });
      p.add(btn);
    });

    const cfg = typeConfig(type);
    const sub = type === 'townHall' ? 'The heart of your village' : isDefense(type) ? (cfg.trap ? 'Trap' : isSupport(type) ? 'Support tower' : 'Defense') : type === 'wall' ? 'Wall' : type === 'rvlab' ? 'Research' : HERO_TYPES.includes(type) ? 'Hero' : type === 'dj' || type === 'bell' ? 'Utility' : type === 'fuelStation' ? 'Spells' : 'Economy';
    let y = this.nameBlock(buildingName(type), sub);
    y = this.tagRow(p, RX, y + 6, buildingTags(type));
    y = this.description(BUILDING_DESCRIPTIONS[type], y + 4) + 10;
    const detailX = CARD.x, detailW = RIGHT - detailX;
    // v0.18 (Brady): the standard stat bars, at the level the picture shows (the Level 1 / top level buttons), in two
    // columns under the description.
    const bars = buildingBars(type, level);
    const t = { x: 0, y: 0, add: (o) => { p.add(o); return o; } };
    const half = Math.ceil(bars.length / 2), colW = (RW - HTP_BAR_GAP) / 2;
    [bars.slice(0, half), bars.slice(half)].forEach((rows, i) => {
      if (rows.length) drawStatBars(this, t, g, rows, { y, x: RX + i * (colW + HTP_BAR_GAP), width: colW, step: HTP_BAR_STEP, font: 14 });
    });
    y += half * HTP_BAR_STEP;
    y = Math.max(y, ty + 27);

    // Defenses: their two RV Lab ability paths.
    if (ABILITIES[type]) {
      const label = this.add.text(detailX, y + 5, 'RV Lab ability paths', bodyStyle(14, COLORS.inkDim, { fontStyle: 'bold' }));
      p.add(label);
      let tx = detailX + label.width + 10;
      for (const path of PATH_KEYS) {
        tx += drawTag(this, p, tx, y, `${path.toUpperCase()} · ${ABILITIES[type][path].name}`, PATH_COLORS[path], textStyle(14)) + 8;
      }
      y += 32;
    }
    // Mergeable defenses: what two top-level ones become (the gear, its name, its ability in one line).
    const merge = CONFIG.merges && CONFIG.merges[type];
    if (merge) y = this.abilityRow(p, detailX, y, { gear: true, tag: `Merge 2 x Level ${top}: ${merge.name}`, icon: merge.abilityIcon, line: `${merge.ability}: ${merge.abilityShort}` });
    // The Village Bell (v0.16): its Ring the Bell boost, with the button's icon.
    if (type === 'bell') {
      const L = CONFIG.bell.levels, a = L[0], z = L[L.length - 1];
      y = this.abilityRow(p, detailX, y, { tag: 'Ring the Bell', icon: TEX.ringBell,
        line: `Mines and Shake Collectors x${a.ringBoost}-x${z.ringBoost} for ${a.ringSeconds}-${z.ringSeconds} s, once per break` });
    }
    if (type === 'fuelStation') {
      // Its six spells, in even columns: the item's picture, its name and (under it) its effect.
      const colW = detailW / SPELL_KINDS.length, textW = colW - 44;
      SPELL_KINDS.forEach((k, i) => {
        const sx = detailX + i * colW;
        const icon = addSpellIcon(this, sx + 17, y + 17, k, 36);
        const name = this.add.text(sx + 40, y + 9, spellName(k), bodyStyle(13, COLORS.ink, { fontStyle: 'bold' })).setOrigin(0, 0.5);
        const eff = this.add.text(sx + 40, y + 26, spellEffect(k), bodyStyle(11.5, COLORS.inkDim, { fontStyle: 'bold' })).setOrigin(0, 0.5);
        for (const t of [name, eff]) fitWidth(t, textW);
        p.add([icon, name, eff]);
      });
      y += 42;
    } else if (type === 'rvlab') {
      p.add(this.add.text(detailX, y, `Researches perks for all ${Object.keys(ABILITIES).length} buildings that have them. See the Upgrades tab.`, bodyStyle(14, COLORS.inkDim, { fontStyle: 'bold' })));
      y += 26;
    }
    // What the bars don't show, as the windows' fact rows: three to a row.
    const facts = buildingStats(type).filter((s) => !s.growth && !BAR_SHOWN.has(s.label)).slice(0, 6);
    const fw = (detailW - 2 * 28) / 3;
    facts.forEach((f, i) => drawFacts(this, t, g, [{ label: f.label, value: f.value }], y + Math.floor(i / 3) * 30,
      { x: detailX + (i % 3) * (fw + 28), width: fw, size: 14, rowH: 30 }));
  }

  /**
   * One special-ability row (the merged defenses' since v0.8.2; the special enemies' too since v0.15.8): an optional
   * merge gear, a gold tag, the ability's icon in its gold box (abilityIcon) and "Name: what it does" in one line
   * (shrunk to the right edge if it has to). Returns the y below it.
   */
  abilityRow(p, x, y, { gear = false, tag, icon, line }) {
    let mx = x;
    if (gear && this.textures.exists(MERGE_GEAR)) { p.add(fitIcon(this.add.image(x + 13, y + 14, MERGE_GEAR), 26)); mx += 32; }
    mx += drawTag(this, p, mx, y, tag, 0xd9a21b, textStyle(14)) + 10;
    p.add(abilityIcon(this, icon, mx + 20, y + 14, 40));
    mx += 46;
    const t = this.add.text(mx, y + 14, line, bodyStyle(14, COLORS.ink, { fontStyle: 'bold' })).setOrigin(0, 0.5);
    fitWidth(t, RIGHT - mx);
    p.add(t);
    return y + 32;
  }

  // ---------- Enemies ----------
  /** A clickable card in the enemy detail's right column: `kind`'s picture, a label and a › arrow; opens that enemy's page. */
  linkCard(kind, label, y) {
    const { rx, rw } = ENEMY_LAYOUT, h = 46, w = Math.min(rw, 330);
    const btn = new Button(this, rx + w / 2, y + h / 2, w, h, '', () => this.browsers.enemies.show(this.browsers.enemies.list.indexOf(kind)),
      { radius: 11, color: CATEGORY_COLORS.spawned, onRelease: true });
    const pic = this.add.image(-w / 2 + 32, h / 2 - 8, enemyKey(kind)).setOrigin(0.5, 1);
    fitIcon(pic, 44, h - 10);
    const text = this.add.text(-w / 2 + 62, -2, label, textStyle(16)).setOrigin(0, 0.5);
    fitWidth(text, w - 62 - 34);
    const arrow = this.add.text(w / 2 - 18, -2, '›', textStyle(30)).setOrigin(0.5);
    btn.add([pic, text, arrow]);
    this.detail.add(btn);
  }

  showEnemy(index, animate = true) {
    const b = this.browsers.enemies;
    b.index = index;
    const kind = b.list[index];
    const cfg = CONFIG.enemies[kind];
    const g = this.beginDetail(index);
    const p = this.detail;
    this.pictureCard(g, enemyKey(kind), index, b.count, `Bounty ${cfg.bounty}`, true, animate);
    // v0.16.0: its Space (how much of a wave's capacity it takes), on the card's top right.
    p.add(this.spaceBadge(ENEMY_CARD.x + ENEMY_CARD.w - 8, ENEMY_CARD.y + 8, enemySpace(kind), 15, true));

    let y = this.nameBlock(cfg.name, cfg.role);
    const tags = [cfg.type === 'air' ? ['Flying', COLORS.buttonBlue] : ['Ground', COLORS.button]];
    if (cfg.type === 'ranged') tags.push(['Ranged', 0x9b59d0]);
    if (cfg.jumpsWalls) tags.push(['Jumps walls', 0x23a99a]);
    if (cfg.invisibleUntilJump) tags.push(['Invisible', 0x6c7a89]);
    if (cfg.drops) tags.push(['Drops troops', 0xd0583c]);
    if (cfg.boss) tags.push(['Raid boss', 0xb03a2e]);
    if (cfg.ramsToHall) tags.push(['Rams through walls', 0xc98a12], ['Bursts into troops', 0xd0583c]);
    // v0.17 boss (Tropy).
    if (cfg.fliesToHall) tags.push(['Flies straight to your hall', 0xc98a12], [`Crash: ${cfg.crash.damage} in ${cfg.crash.radius} tiles`, 0xb03a2e], ['Drops an army', 0xd0583c]);
    if (cfg.burrows) tags.push(['Tunnels underground', 0x8f673d], ['F.L.O.C.K sees it', 0x6c7a89]);
    // v0.6 abilities.
    if (cfg.call) tags.push([`Silences F.L.O.C.K Towers (${cfg.call.seconds} s)`, 0xd0583c]);
    if (cfg.summon) tags.push([`Summons ${cfg.summon.count} Skeletons every ${cfg.summon.cooldown} s`, 0xb03a2e]);
    if (cfg.bounce) tags.push(['Ranged', 0x9b59d0], [`Boulders bounce ${cfg.bounce.count}x`, 0xc98a12]);
    if (cfg.missileStrike) tags.push(['Missiles hit one building', 0xb03a2e]);
    if (cfg.quake) tags.push(['Earthquakes', 0x8f673d], [`${cfg.quake.wallMult}x quake damage to walls`, 0xc98a12]);
    // v0.7.
    if (cfg.spawn) tags.push([`Drops a ${CONFIG.enemies[cfg.spawn.kind].name} every ${cfg.spawn.every} s`, 0xd0583c]);
    if (cfg.kamikaze) tags.push(['One big hit, then gone', 0xb03a2e]);
    if (cfg.armor) tags.push([`Armor ${cfg.armor}${cfg.armorReduction ? ` (-${Math.round(cfg.armorReduction * 100)}% damage)` : ''}`, 0x5b7a99]);
    if (cfg.chillAura) tags.push([`Slows defenses ${cfg.chillAura.slowPct}% (${cfg.chillAura.radius} tiles)`, 0x3d9bff]);
    if (cfg.breath) tags.push(['Fire breath', 0xd0583c], [`${cfg.breath.splashPct}% to buildings next to it`, 0xc98a12]);
    if (cfg.prefers && cfg.preferredDamageMultiplier) tags.push([`${cfg.preferredDamageMultiplier}x vs ${cfg.prefers.includes('wall') ? 'walls' : cfg.prefers.includes('airDefense') ? 'air defenses' : 'gold buildings'}`, 0xc98a12]);
    // v0.8.
    if (cfg.dash) tags.push(['Dashes to buildings', 0xd0583c], [`Impact hit ${cfg.dash.impactMult}x + stun ${cfg.dash.stunSeconds} s`, 0xb03a2e], ['Walls stop the dash', 0x5b7a99]);
    if (cfg.goo) tags.push([`Goo trail: enrages troops +${Math.round((cfg.goo.damageMult - 1) * 100)}%`, 0x8a3fd1], ['Big puddle when he falls', 0xc98a12]);
    const fw = enemyDebut(kind);
    const dropper = cfg.droppedBy && CONFIG.enemies[cfg.droppedBy];
    tags.push([dropper ? `From ${dropper.name}s` : fw ? `From wave ${fw}` : 'Endless waves', COLORS.buttonDark]);
    tags.push([`Space ${enemySpace(kind)}${cfg.droppedBy ? ' (not counted in waves)' : ''}`, SPACE_COLOR]);
    y = this.tagRow(p, ENEMY_LAYOUT.rx, y + 6, tags);
    y = this.description(ENEMY_DESCRIPTIONS[kind], y + 4);
    // A carrier links to the troop it brings, and that troop links back: a small picture card that opens its page.
    const subKind = cfg.summon?.kind || cfg.spawn?.kind || cfg.drops;
    if (subKind && CONFIG.enemies[subKind]) {
      this.linkCard(subKind, `${cfg.drops ? 'Drops' : 'Summons'}: ${CONFIG.enemies[subKind].name}`, y + 8);
    } else if (cfg.droppedBy && CONFIG.enemies[cfg.droppedBy]) {
      this.linkCard(cfg.droppedBy, `Brought by: ${CONFIG.enemies[cfg.droppedBy].name}`, y + 8);
    }

    // Under the card, across the whole detail area: which defenses can hit it (building icons with a green check
    // or red cross; hover shows the name), then the stats.
    y = ENEMY_CARD.y + ENEMY_CARD.h + 16;
    // The 16 special enemies (v0.15.8): their ability, drawn like a merged defense's (abilityRow). Its icon is
    // ui_enemy_ability_<kind> once that picture is installed (README), else the enemy's own picture in the same box.
    const ability = enemyAbility(kind);
    if (ability) {
      const icon = this.textures.exists(ability.icon) ? ability.icon : enemyKey(kind);
      y = this.abilityRow(p, DX, y - 4, { tag: 'Special ability', icon, line: `${ability.name}: ${ability.text}` }) + 4;
    }
    const hits = ATTACKERS.filter((d) => defenseHitsEnemy(d, kind)).length;
    const baseLabel = `Hit by ${hits} of ${ATTACKERS.length} defenses${cfg.invisibleUntilJump ? ' once revealed' : ''}`;
    const hitLabel = this.add.text(DX, y, baseLabel, bodyStyle(14, COLORS.inkDim));
    p.add(hitLabel);
    const iconGap = 8, iconH = 44;
    const iconW = Math.min(72, Math.floor((DW - iconGap * (ATTACKERS.length - 1)) / ATTACKERS.length));
    ATTACKERS.forEach((def, i) => {
      const x = DX + i * (iconW + iconGap), iy = y + 22;
      const ok = defenseHitsEnemy(def, kind);
      drawGlossy(g, x, iy, iconW, iconH, ok ? 0xbfe8a0 : 0xc9c3b8, { radius: 9, lip: 3, shadow: false });
      const icon = this.add.image(x + iconW / 2, iy + iconH / 2 - 1, buildingTextureKey(this, def, 1));
      fitIcon(icon, iconW - 12, iconH - 10);
      if (!ok) { icon.setTint(0x8a8a8a); icon.setAlpha(0.6); }
      const mark = this.add.text(x + iconW - 4, iy + 2, ok ? '✔' : '✘', textStyle(16, ok ? COLORS.textGood : COLORS.textBad)).setOrigin(0.5);
      const zone = this.add.zone(x, iy, iconW, iconH).setOrigin(0).setInteractive();
      zone.on('pointerover', () => hitLabel.setText(`${buildingName(def)}: ${ok ? 'can hit it' : "can't hit it"}`).setColor(ok ? COLORS.inkGood : COLORS.inkBad));
      zone.on('pointerout', () => hitLabel.setText(baseLabel).setColor(COLORS.inkDim));
      p.add([icon, mark, zone]);
    });
    y += 22 + iconH + 16;
    this.statGrid(g, p, enemyStats(cfg), Math.min(y, CONTENT_BOTTOM - STAT_ROW * 2 + 6));
  }
}

