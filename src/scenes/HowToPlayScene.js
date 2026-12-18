// How to Play, in six tabs:
//   Basics    - controls, waves and the day/night cycle, gold.
//   Buildings - category tabs (Economy, Defenses, Walls, Heroes), each a grid of building cards; a card opens its page:
//               picture (level 1 or max), what it does, its stat bars at that level, its ability paths and its facts
//               (all read from config).
//   Upgrades  - leveling buildings and the Village Hall, rebuilding, merging, and the RV Lab abilities
//               (build the lab -> pick a path per building type; every building of that type gets the perks).
//   Enemies   - category tabs (Ground, Air, Ranged, Bosses, Spawned), each a grid of enemy cards (picture, name, debut
//               wave, Space); a card opens its page: picture, description, stat bars, ability and facts, Ground or
//               Air first. v0.18 (Brady): both pages in the Upgrade and Research windows' look.
//   Effects   - category tabs (Stopped and hurt, Weakened, Boosts), each a grid of effect cards (its marker on a badge
//               in its color, what it shows on); a card opens its page: what it does and what causes it (v0.20,
//               src/effectText.js).
//   Leagues   - every league's badge and the wave it takes, with where you stand when logged in.
// v0.16.0: the grids (src/howToPlayGrid.js) reflow to the screen (a card is at least 120 screen px wide, 130 on touch
// screens) and page with arrows, dots, the mouse wheel or a swipe. Which tab an enemy or building goes in comes from
// its data, so new ones appear without code changes.
// Keys: 1-5 switch tabs; in a grid, left / right move between cards, up / down switch category, Enter opens a card;
// on a page, left / right browse, up / down jump category, Esc or Backspace goes back to the grid; Esc in a grid
// goes back to the title.
import { addPager } from '../objects/Pager.js';
import { tipSheetTexture } from '../tipSheet.js';
import { tipBuildingKey } from '../tipSheetKeys.js';
import Phaser from 'phaser';
import { CONFIG } from '../config.js';
import { IS_TOUCH } from '../device.js';
import {
  buildingName, typeConfig, maxLevel, levelStats, limitFor, unlockTownHall, footprintDims, buildCost,
  totalSpent, isDefense, isSupport, ECONOMY_TYPES, RESEARCH_TYPES, UTILITY_TYPES, SPELL_TYPES, WALL_TYPES, HERO_TYPES,
  CAPACITY_GROUPS, CAPACITY_NAMES, capacityGroupOf, capacityWeight, capacityFor
} from '../logic/buildings.js';
import { ENEMY_KINDS } from '../logic/enemies.js';
import { formatGold } from '../logic/economy.js';
import { ABILITIES, ABILITY_COSTS, PATH_COLORS, PATH_KEYS } from '../abilityConfig.js';
import { Button } from '../objects/Button.js';
import { addLeagueTrack, addLeagueProgress, LEAGUE_GLOW } from '../objects/LeagueRow.js';
import { leagueFor as league0, nextLeague, leagueBadgeSize } from '../logic/leagues.js';
import { LEAGUES } from '../logic/leagues.js';
import { session } from '../net/account.js';
import { buildingTextureKey, artTier, showcaseFooting } from '../objects/BuildingView.js';
import { standAltar, drawStatBars, drawFacts, drawShowcaseTile, drawYellowTag } from '../objects/PurchasePreview.js';
import { infoBars } from '../objects/UpgradeWindow.js';
import { TEX, enemyKey, buildingLevelKey, statIconKey, MASTERY_ICON, PERK_PATH_ICON } from '../assetKeys.js';
import { playClick } from '../audio.js';
import { ASSETS_ADDED } from '../assetLoader.js';
import { drawWindow, drawShowcaseCard, drawCardStrip, drawTag, drawGlossy, fitWidth, fitIcon, addHeroBadge, heroKindOf, CAPACITY_COLORS, drawBandCard, BAND_H } from '../objects/uiDraw.js';
import { ENEMY_DESCRIPTIONS, enemyAbility, enemyDebutWave } from '../enemyText.js';
import { BUILDING_DESCRIPTIONS } from '../buildingText.js';
import { COLORS, bodyStyle, textStyle, RP_COLOR, shade } from '../theme.js';
import { rpText } from '../logic/researchPoints.js';
import { SELL_SHARE } from '../logic/sell.js';
import { SPELL_KINDS, spellConfig, spellName, spellEffect } from '../logic/spells.js';
import { addSpellIcon } from '../objects/SpellIcons.js';
import { showTitleBackdrop, setBackdropMode } from './TitleBackdropScene.js';
import { MERGE_TYPES, masteryHalls } from '../logic/merge.js';
import { labMaxTier, labLevelForTier } from '../logic/abilities.js';
import { MERGE_GEAR } from '../objects/BuildingView.js';
import { abilityIcon } from '../objects/MergeIcons.js';
import { drawEffectMarks } from '../objects/EffectMarks.js';
import { VIEW, VIEW_W, renderScale } from '../renderScale.js';
import {
  ENEMY_TABS, BUILDING_TABS, enemyTabKinds, buildingTabKinds, enemyCategoryOf, buildingCategoryOf, enemySpace,
  enemyCardLine, buildingCardLine, gridLayout, CARD_GAP
} from '../howToPlayGrid.js';
import { HEROES } from '../heroList.js';
import { EFFECT_TABS, effectInfo, effectTabKinds, effectCategoryOf, effectIconKey } from '../effectText.js'; // v0.20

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
  { key: 'effects', label: 'Effects' }, // v0.19.4 (Brady): every effect's marker and what it means
  { key: 'leagues', label: 'Leagues' }
];
const TAB = { y: 134, w: 178, h: 44, gap: 12 }; // (v0.19.4: six tabs, 200 wide for five before)
const LEFT = 76, RIGHT = 1204;                 // content edges
const CONTENT_TOP = 174, CONTENT_BOTTOM = 600; // the Back button's top is ~609
// The Buildings and Enemies tabs (v0.16.0): a row of category tabs over the card grid, which pages (arrows and dots
// right of the Back button). A card opens the detail page: the picture card on the left, the text right of it, the
// stats across under them, and a button back to the grid.
const SUBTAB = { y: CONTENT_TOP + 18, h: 40, gap: 10 };
const GRID = { x: LEFT, y: CONTENT_TOP + 50, w: RIGHT - LEFT, h: CONTENT_BOTTOM + 2 - (CONTENT_TOP + 50) };
const PAGER = { x: 1010, y: 720 - 82, spread: 65, w: 52, h: 46 }; // (v0.19.5: the pager every window shares, PatchNotesWindow)
const SWIPE_PX = 50;   // view px a drag across the grid must cover to turn the page
const WHEEL_MS = 260;  // the mouse wheel turns at most one page this often
// A detail page (v0.18, Brady: the Upgrade and Research windows' look, PurchasePreview.js): on the left the name over
// the picture on its grass tile, the browse arrows beside it and a yellow tag at its foot, with the Level buttons or
// the link to a related enemy under them; on the right the description, the stat bars in two columns, the ability
// rows and the fact rows.
const SHOW = { x: LEFT + 4, w: 300, hw: 118, nameY: CONTENT_TOP + 22, topY: CONTENT_TOP + 42, tileY: CONTENT_TOP + 232 };
SHOW.cx = SHOW.x + SHOW.w / 2;
SHOW.k = SHOW.hw / 146;                                        // the window's tile is 146 wide each side
const SHOW_TAG = { y: SHOW.tileY + Math.round(54 * SHOW.k), w: 168, h: 60 };
const UNDER_TAG = SHOW_TAG.y + SHOW_TAG.h + 14;               // the Level buttons / the enemy link card
const RX = SHOW.x + SHOW.w + 36, RW = RIGHT - RX;
// An enemy on its tile (v0.18, Brady): never drawn bigger than its picture (so it stays sharp) and at most this big;
// a flyer hovers ENEMY_LIFT above the tile over its shadow.
const ENEMY_PIC = { w: 170, h: 140 };
const ENEMY_LIFT = Math.round(100 * SHOW.k);
const DESC_MAX = 84;                                           // a taller description steps down a size
const FACT_ROW = 32;
// A color per enemy category (the link cards between an enemy and the troops it brings use the Spawned one).
const CATEGORY_COLORS = { ground: COLORS.button, air: COLORS.buttonBlue, bosses: 0xb03a2e, spawned: 0x23a99a };
const SPACE_COLOR = 0x23a99a; // the Space badge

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

const tileWord = (n) => `${n} tile${n === 1 ? '' : 's'}`;
const oneDecimal = (v) => String(round1(v));

/**
 * v0.18 (Brady): an enemy's stat bars in the Upgrade window's look (drawStatBars rows), each out of the most any
 * regular enemy has, so a raid boss's are simply full. Exploders hit once and carriers never hit, so they get their
 * own bars and stay out of the attack-rate comparisons.
 */
function enemyBars(cfg) {
  const hp = { label: 'Hit points', icon: 'hp', value: cfg.hp, max: maxOf((c) => c.hp) };
  const speed = { label: 'Speed', icon: 'speed', value: cfg.speed, max: maxOf((c) => c.speed), unit: ' tiles/s' };
  if (cfg.explodes) {
    const rows = [hp, { label: 'Blast damage', icon: 'damage', value: cfg.damage, max: maxOf((c) => c.damage) }];
    if (cfg.prefers && cfg.prefers.includes('wall') && cfg.preferredDamageMultiplier) {
      const vsWalls = cfg.damage * cfg.preferredDamageMultiplier;
      rows.push({ label: 'Damage to walls', icon: 'damage', value: vsWalls, max: vsWalls });
    }
    rows.push(speed, { label: 'Blast radius', icon: 'range', value: cfg.blastRadius, max: maxReach(), fmt: tileWord });
    return rows;
  }
  if (cfg.drops) {
    return [hp, speed,
      { label: 'Troops per drop', icon: enemyKey(cfg.drops), value: cfg.perDrop, max: cfg.perDrop },
      { label: 'Drops every', icon: 'time', value: 1, max: 1, fmt: () => `${cfg.dropInterval} s` }];
  }
  const repeat = ENEMY_KINDS.map((k) => CONFIG.enemies[k]).filter((c) => !c.explodes && !c.drops);
  const dps = (c) => c.damage / c.attackInterval;
  const fastest = Math.min(...repeat.map((c) => c.attackInterval));
  return [
    hp,
    { label: 'Damage', icon: 'damage', value: cfg.damage, max: maxOf((c) => c.damage) },
    { label: 'Attacks every', icon: 'time', value: fastest / cfg.attackInterval, max: 1, fmt: () => `${cfg.attackInterval} s` },
    { label: 'Damage per second', icon: 'damage', value: dps(cfg), max: Math.max(...repeat.map(dps)), fmt: oneDecimal },
    speed,
    { label: 'Attack range', icon: 'range', value: cfg.attackRange, max: maxReach(), fmt: () => rangeText(cfg) }
  ];
}

/**
 * v0.18: an enemy's fact rows (drawFacts): Ground or Air first (Brady: the one thing to know about what can hit it;
 * this replaced the "Hit by N of M defenses" row), then its role, Space and bounty, and what no bar or ability shows.
 */
/** v0.24: an enemy's weight (CONFIG.enemies[kind].knockResist): how much of a push or pull it shrugs off. */
export function weightText(resist = 0) {
  if (resist >= 1) return 'Immune to pushes';
  const name = resist >= 0.75 ? 'Heavy' : resist >= 0.5 ? 'Large' : resist >= 0.25 ? 'Medium' : 'Light';
  return `${name}, resists ${Math.round(resist * 100)}%`;
}

function enemyFacts(kind) {
  const cfg = CONFIG.enemies[kind];
  const space = enemySpace(kind);
  const facts = [
    { label: 'Type', value: cfg.type === 'air' ? 'Air' : 'Ground' },
    { label: 'Weight', value: weightText(cfg.knockResist) }, // v0.24 (Brady): knockback resistance
    { label: 'Role', value: cfg.role },
    { label: 'Space', value: cfg.droppedBy ? `${space}, not counted in waves` : String(space) },
    { label: 'Bounty', value: `${formatGold(cfg.bounty)} Bitcoin` }
  ];
  if (cfg.explodes) facts.push({ label: 'Attacks', value: 'Once, then explodes' });
  if (cfg.drops) facts.push({ label: 'Attacks', value: 'Never, drops troops' }, { label: 'When it falls', value: `Drops ${cfg.deathDrop} more` });
  if (cfg.kamikaze) facts.push({ label: 'Attacks', value: 'One big hit, then gone' });
  if (cfg.jumpsWalls) facts.push({ label: 'Walls', value: 'Jumps over them' });
  if (!enemyAbility(kind) && cfg.prefers && cfg.preferredDamageMultiplier) {
    const what = cfg.prefers.includes('wall') ? 'walls' : cfg.prefers.includes('airDefense') ? 'air defenses' : 'Mines and Storages';
    facts.push({ label: 'Hits harder', value: `${cfg.preferredDamageMultiplier}x vs ${what}` });
  }
  return facts.slice(0, 9); // (v0.24: three rows of three, with Weight)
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
const HTP_BAR_STEP = 38, HTP_BAR_STEP_MAX = 50, HTP_BAR_GAP = 24; // the bars spread out (up to the max) when there's room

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
    out.push(fixed('Spells per raid', `${slots[0]} → ${slots[slots.length - 1]} by Village Hall`, 1, 0x3cb8ff));
    out.push(fixed('Upgrades cost', `${levelStats(type, 2).cost} → ${rpText(levelStats(type, top).cost)}`, 0.5, RP_COLOR));
    const evens = Math.floor(top / 2); // v0.18: every even level makes spells stronger
    out.push(fixed('Stronger every even level', `+${Math.round(cfg.powerPerStep * 100)}%, +${Math.round(cfg.powerPerStep * evens * 100)}% at ${top}`, cfg.powerPerStep * 3, 0xff6b3d));
  } else if (type === 'rvlab') {
    // v0.18: odd levels open the path tiers (v0.24: Mastery tiers follow the Village Hall).
    out.push(fixed('Perk tiers, odd levels', `Tier 1 at Lv 1 → Tier ${labMaxTier(top)} at Lv ${labLevelForTier(labMaxTier(top))}`, 1, 0xff9a3c));
    out.push(fixed('Lab perks, even levels', `Tier 1 at Lv ${labLevelForTier(1, 'rvlab')} → Tier ${labMaxTier(top, 'rvlab')} at Lv ${labLevelForTier(labMaxTier(top, 'rvlab'), 'rvlab')}`, 1, 0x8e5bd6)); // (v0.24)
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
    out.push(fixed('Attacks', 'Never, it supports', 0.06, 0xe0452f));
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
    out.push(fixed('Range', tiles(cfg.range), cfg.range / 16, 0x3cb8ff)); // (a Mortar's blind spot: buildingFacts)
    // The MultiTurret (v0.16): a volley of balls, light against huge enemies (instead of a splash row).
    out.push(fixed('Fires every', `${cfg.fireInterval} s`, 0.5 / cfg.fireInterval, 0xffc93c));
    if (cfg.volley) out.push(fixed('Balls per volley', String(cfg.volley.balls), 1, 0xffc93c));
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

/** What a building is, in a word or two: the Type fact. */
function buildingKind(type) {
  const cfg = typeConfig(type);
  if (type === 'townHall') return 'Your base';
  if (type === 'wall') return 'Wall';
  if (type === 'rvlab') return 'Research';
  if (HERO_TYPES.includes(type)) return 'Hero';
  if (type === 'dj' || type === 'bell') return 'Utility';
  if (type === 'fuelStation') return 'Spells';
  if (!isDefense(type)) return 'Economy';
  return cfg.trap ? 'Hidden trap' : isSupport(type) ? 'Support' : 'Defense';
}

// What a hero hits: the Brisket King swings at ground troops only, the others reach flyers too.
const HERO_TARGETS = Object.fromEntries(HEROES.map((h) => [h.altar, h.targets])); // (v0.19.10: src/heroList.js)

/**
 * v0.18 (Brady): a building's fact rows (drawFacts; the page's tags before): what it is and hits, where it unlocks,
 * what it takes of its capacity or how many you can have, its size, then the fixed stats no bar shows.
 */
function buildingFacts(type) {
  const cfg = typeConfig(type);
  const facts = [{ label: 'Type', value: buildingKind(type) }];
  if (HERO_TYPES.includes(type)) facts.push({ label: 'Targets', value: HERO_TARGETS[type] || 'Ground' });
  else if (isDefense(type) && !isSupport(type)) facts.push({ label: 'Targets', value: cfg.hitsGround && cfg.hitsAir ? 'Ground & Air' : cfg.hitsAir ? 'Air' : 'Ground' });
  if (cfg.minRange) facts.push({ label: 'Blind spot', value: `Within ${tileWord(cfg.minRange)}` });
  if (type !== 'townHall') {
    const group = capacityGroupOf(type);
    facts.push({ label: group ? 'Opens at' : 'Unlocks at', value: `Village Hall ${unlockTownHall(type)}` });
    if (group) facts.push({ label: CAPACITY_NAMES[group], value: `Takes ${capacityWeight(type)}` });
    else facts.push({ label: 'Up to', value: `${limitFor(type, CONFIG.rules.maxTownHallLevel)}${type === 'wall' ? ' walls' : ''}` });
  }
  const { w, h } = footprintDims(type);
  facts.push({ label: 'Size', value: `${w}x${h} tile${w * h === 1 ? '' : 's'}` });
  for (const s of buildingStats(type)) if (!s.growth && !BAR_SHOWN.has(s.label)) facts.push({ label: s.label, value: s.value });
  return facts;
}

export class HowToPlayScene extends Phaser.Scene {
  constructor() {
    super('HowToPlayScene');
  }

  create() {
    const { width, height } = VIEW;
    // Higher-level building pictures stream in (src/assetPlan.js): when the one this page shows arrives (the Max
    // level picture), draw the page again with it. (The Basics and Upgrades tabs draw from the tips sheet, v0.22.2.)
    this.wantedArt = null;
    const onArt = (keys) => {
      if (!this.wantedArt || !keys.includes(this.wantedArt)) return;
      if (this.tab === 'buildings' && this.browsers.buildings.mode === 'detail') this.showBuilding(this.browsers.buildings.index, false);
    };
    this.game.events.on(ASSETS_ADDED, onArt);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.game.events.off(ASSETS_ADDED, onArt));
    showTitleBackdrop(this); // the animated title picture (still running from the title screen), drawn under this scene
    setBackdropMode(this, 'menu');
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
      enemies: { ...browser(ENEMY_TABS, enemyTabKinds, 'ground', (i, a) => this.showEnemy(i, a)), categoryOf: enemyCategoryOf },
      // v0.20 (Brady): the Effects tab browses like the Enemies tab (src/effectText.js)
      effects: { ...browser(EFFECT_TABS, effectTabKinds, EFFECT_TABS[0].key, (i, a) => this.showEffect(i, a)), categoryOf: effectCategoryOf }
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
    ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX'].forEach((k, i) => this.input.keyboard.on(`keydown-${k}`, () => this.showTab(TABS[i].key)));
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

    // The Effects tab's markers move like they do in the game (EffectMarks.js), redrawn every frame.
    this.tipMarks = [];
    // (Phaser keeps a scene's event listeners when it restarts: without the off below, every visit added one more.)
    const drawMarks = (time) => {
      this.tipMarks = this.tipMarks.filter((t) => t.g.scene);
      for (const t of this.tipMarks) {
        const s = t.s || 1; // (v0.20: bigger on the Effects cards and pages)
        drawEffectMarks(t.g, [t.mark], { x: t.cx, top: t.cy - 12 * s, feet: t.cy + 14 * s, head: t.cy + 4 * s, w: 28 * s, time, k: 1.3 * s });
      }
    };
    this.events.on('update', drawMarks);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off('update', drawMarks));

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

  // ---------- Leagues ----------
  buildLeagues() {
    const w = RIGHT - LEFT, add = (o) => { this.page.add(o); return o; };
    // Where you stand, when you're logged in (the same number the Profile uses).
    const player = session && session.loggedIn;
    const best = player ? session.stats.bestWave || 0 : -1;
    // v0.24 (Brady: like the RV Lab and building windows): band cards. The leagues on one track with a YOU pin across
    // the top; your league on a showcase tile with how far you are through it; how leagues work as tips.
    const band = (x, y, bw, bh, title, color) => {
      const top = drawBandCard(add(this.add.graphics()), x, y, bw, bh, color);
      add(this.add.text(x + 16, y + 4 + BAND_H / 2, title, textStyle(17)).setOrigin(0, 0.5));
      return top;
    };
    const LH = 226, top = CONTENT_TOP + 2;
    let cy = band(LEFT, top, w, LH, 'Every league', COLORS.header);
    addLeagueTrack(this, add, { x: LEFT + 24, y: cy - 8, w: w - 48, h: top + LH - 10 - (cy - 8), best, large: true }); // (v0.24.1: one track, a YOU pin)
    const y = top + LH + 12, h = CONTENT_BOTTOM - y, half = Math.round((w - 16) * 0.46);
    // Your league.
    cy = band(LEFT, y, half, h, player ? 'Your league' : 'Your league · log in to see it', league0(best) ? shade(LEAGUE_GLOW[league0(best).key], 0.72) : COLORS.header);
    const g = add(this.add.graphics()), lg = league0(best);
    const tile = { x: LEFT + 12, y: cy - 4, w: 104, h: y + h - 10 - (cy - 4) };
    drawShowcaseCard(g, tile.x, tile.y, tile.w, tile.h, { tileY: tile.y + tile.h - 22, locked: !lg });
    if (lg && this.textures.exists(lg.texture)) fitIcon(add(this.add.image(tile.x + tile.w / 2, tile.y + tile.h / 2 - 6, lg.texture)), leagueBadgeSize(lg, 76));
    else add(this.add.text(tile.x + tile.w / 2, tile.y + tile.h / 2 - 6, '?', textStyle(38)).setOrigin(0.5));
    const tx = tile.x + tile.w + 14, tw = LEFT + half - 12 - tx;
    add(this.add.text(tx, cy - 4, lg ? `${lg.name} League` : 'No league yet', textStyle(19, lg ? COLORS.textGold : COLORS.textDim)));
    fitWidth(add(this.add.text(tx, cy + 22, player ? `Furthest wave ${best}` : 'Survive waves to climb the leagues',
      bodyStyle(14, COLORS.inkAccent, { fontStyle: 'bold' }))), tw);
    // How far you are through your league: one bar from its first wave to the next league's.
    add(this.add.text(tx, cy + 50, lg ? `Through ${lg.name}` : `On the way to ${LEAGUES[0].name}`, bodyStyle(13, COLORS.inkDim, { fontStyle: 'bold' })));
    addLeagueProgress(this, add, { x: tx, y: cy + 70, w: tw, best: Math.max(0, best), h: 18 });
    // How leagues work.
    const hx = LEFT + half + 16, hw = w - half - 16;
    cy = band(hx, y, hw, h, 'How leagues work', 0x2f7d6d);
    const L = (k) => LEAGUES.find((l) => l.key === k);
    this.tips(hx + 14, cy - 10, hw - 28, y + h - 14, [
      { icon: { keys: [L('gold').texture], color: 0xd9a21b, letter: 'W' }, title: 'Your furthest wave',
        text: 'Your league comes from the furthest wave your account has survived.' },
      { icon: { keys: ['ui_medal_1'], color: 0x8e5bd6, letter: '1' }, title: 'Leaderboard',
        text: 'Players rank by furthest wave, and your badge shows beside your name.' },
      { icon: { keys: [L('warlord').texture], color: 0xb03a2e, letter: LEAGUES.length }, title: `${LEAGUES.length} leagues`,
        text: `From ${LEAGUES[0].name} at wave ${LEAGUES[0].minWave} to ${LEAGUES[LEAGUES.length - 1].name} at wave ${LEAGUES[LEAGUES.length - 1].minWave}.` }
    ]);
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

  /**
   * A tip's icon: the first loaded picture in `keys`, else a colored badge with a letter; `mark`: an effect's marker
   * (EffectMarks.js) on a light badge, moving (v0.19.4).
   */
  tipIcon(cx, cy, size, { keys = [], color = COLORS.button, letter = '?', mark = null }) {
    if (mark) {
      const g = this.add.graphics();
      g.fillStyle(COLORS.frame, 1).fillCircle(cx, cy + 1, size / 2 - 2);
      g.fillStyle(color, 1).fillCircle(cx, cy, size / 2 - 4);
      g.fillStyle(0xfffaf0, 1).fillCircle(cx, cy, size / 2 - 7);
      const m = this.add.graphics();
      this.page.add([g, m]);
      this.tipMarks.push({ g: m, mark, cx, cy });
      return;
    }
    // v0.22.2: from the tips sheet (src/tipSheet.js, loaded with the game), else the picture itself if it's loaded.
    for (const k of keys) {
      const sheet = tipSheetTexture(this, k);
      if (sheet) { this.page.add(fitIcon(this.add.image(cx, cy, sheet[0], sheet[1]), size, size)); return; }
      if (k && k !== '__MISSING' && this.textures.exists(k)) { this.page.add(fitIcon(this.add.image(cx, cy, k), size, size)); return; }
    }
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
    const pic = (type, level = 1) => tipBuildingKey(type, artTier(level, type)); // (in the tips sheet)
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
          text: `Most ${CONFIG.waveThemes.boss.every}th waves are Boss Waves. Sieges hit at waves ${sieges.slice(0, -1).join(', ')} and ${sieges[sieges.length - 1]}.` },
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

  // ---------- Effects (v0.19.4; v0.20, Brady: a grid and pages like the Enemies tab, src/effectText.js) ----------
  /**
   * An effect's badge, centered on (cx, cy) in container `c`, `size` across: a light disc ringed in the effect's color
   * with its marker moving on it, as over a unit in the game (EffectMarks.js), or its ui_effect_<key> picture once
   * that's loaded.
   */
  effectBadge(c, key, color, cx, cy, size) {
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.22).fillCircle(cx + 1, cy + 4, size / 2);
    g.fillStyle(COLORS.frame, 1).fillCircle(cx, cy, size / 2);
    g.fillStyle(color, 1).fillCircle(cx, cy, size / 2 - 2);
    g.fillStyle(0xfffaf0, 1).fillCircle(cx, cy, size / 2 - 2 - Math.max(3, size * 0.06));
    c.add(g);
    const pic = effectIconKey(key);
    if (this.textures.exists(pic)) { c.add(fitIcon(this.add.image(cx, cy, pic), size * 0.74)); return; }
    const m = this.add.graphics();
    c.add(m);
    this.tipMarks.push({ g: m, mark: key, cx, cy: cy + size * 0.04, s: size / 46 });
  }

  /** A cause's small picture: a spell's, a building's, an enemy's or any picture, fitted to `size` at (x, y). */
  causeIcon(icon, x, y, size) {
    if (icon.spell) return addSpellIcon(this, x, y, icon.spell, size);
    const key = icon.building ? buildingTextureKey(this, icon.building, 1) : icon.enemy ? enemyKey(icon.enemy) : icon.texture;
    return fitIcon(this.add.image(x, y, key && this.textures.exists(key) ? key : '__WHITE'), size, size);
  }

  /**
   * An effect's page (v0.22.2, Brady: like a building's page): on the left its name over the badge, big, on a soft
   * light, and a yellow tag with what it shows on; on the right its description, stat bars with what it does (from
   * effectText.js, read from the config), a row per thing that causes it (a gold tag with what it is, its picture,
   * its name) and facts: the marker's look and what else to know.
   */
  showEffect(index, animate = true) {
    const b = this.browsers.effects;
    b.index = index;
    const fx = effectInfo(b.list[index]);
    const g = this.beginDetail(index);
    const p = this.detail, t = this.target, S = SHOW;
    fitWidth(t.add(this.add.text(S.cx, S.nameY, fx.name, textStyle(28)).setOrigin(0.5)), S.w);
    const size = 176, cy = S.topY + 20 + size / 2;
    // The showcase's light behind the badge.
    g.fillStyle(0xffffff, 0.22).fillEllipse(S.cx, cy, 290 * S.k, 220 * S.k);
    g.fillStyle(fx.color, 0.18).fillEllipse(S.cx, cy, 230 * S.k, 180 * S.k);
    const badge = this.add.container(0, 0);
    p.add(badge);
    this.effectBadge(badge, fx.key, fx.color, S.cx, cy, size);
    if (animate) {
      badge.setScale(0.8).setPosition(S.cx * 0.2, cy * 0.2);
      this.tweens.add({ targets: badge, scale: 1, x: 0, y: 0, duration: 220, ease: 'Back.easeOut' });
    }
    drawYellowTag(this, t, S.x - 2, SHOW_TAG.y, { small: 'Shows on', big: fx.on }, SHOW_TAG);
    t.add(this.add.text(S.x + S.w, SHOW_TAG.y + SHOW_TAG.h / 2, `${index + 1} / ${b.count}`, textStyle(16)).setOrigin(1, 0.5));

    let y = this.description(fx.text) + 12;
    const facts = [{ label: 'Marker', value: fx.look }, ...(fx.facts || [])];
    const causeH = 34;
    y = this.barColumns(g, fx.stats || [], y, 26 + fx.causes.length * causeH + Math.ceil(facts.length / 2) * FACT_ROW + 8) + 4;
    p.add(this.add.text(RX, y, 'Caused by', bodyStyle(14, COLORS.inkDim, { fontStyle: 'bold' })));
    y += 24;
    // The tags take one width, so the pictures line up.
    const tagW = Math.max(...fx.causes.map((c) => { const m = this.add.text(0, 0, c.tag || 'Cause', textStyle(14)); const w = Math.round(m.width + 22); m.destroy(); return w; }));
    for (const cause of fx.causes) y = this.causeRow(p, RX, y, fx.color, cause, tagW) + 2;
    this.factGrid(g, facts, y + 6, 2);
  }

  /** One "Caused by" row, like a building's ability row: a gold tag with what it is, its picture and its line. */
  causeRow(p, x, y, color, { tag, icon, text }, tagW = 0) {
    const w = drawTag(this, p, x, y, tag || 'Cause', 0xd9a21b, textStyle(14));
    let mx = x + Math.max(w, tagW) + 10;
    const g = this.add.graphics();
    g.fillStyle(COLORS.frame, 1).fillRoundedRect(mx, y - 2, 34, 34, 9);
    g.fillStyle(color, 1).fillRoundedRect(mx + 2, y, 30, 30, 7);
    g.fillStyle(0xfffaf0, 1).fillRoundedRect(mx + 4, y + 2, 26, 26, 6);
    p.add(g);
    p.add(this.causeIcon(icon, mx + 17, y + 15, 26));
    mx += 44;
    const line = this.add.text(mx, y + 14, text, bodyStyle(15, COLORS.ink, { fontStyle: 'bold' })).setOrigin(0, 0.5);
    fitWidth(line, RIGHT - mx);
    p.add(line);
    return y + 32;
  }

  // ---------- Upgrades ----------
  buildUpgrades() {
    const pic = (type, level = 1) => tipBuildingKey(type, artTier(level, type)); // (in the tips sheet, v0.22.2)
    const c = (list) => list.map(formatGold).join(' / ');
    const lab = CONFIG.rvlab, labTop = lab.levels.length;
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
        { icon: { keys: [PERK_PATH_ICON], color: PATH_COLORS.a, letter: 'A' }, title: 'Pick a path',
          text: 'Your first perk picks Path A, B or C for that building type. A reset costs Shakes.' },
        { icon: { keys: [pic('cannon', 5)], letter: '✔' }, title: 'All at once',
          text: 'A perk goes onto every building of its type. On a defense, tier 1 works from Level 1, then tiers 2 to 5 from Levels 3, 5, 7 and 9.' },
        { icon: { keys: [TEX.researchReady], color: 0x8e5bd6, letter: '5' }, title: 'Five tiers',
          text: `Odd RV Lab levels open them: tier 2 at level ${labLevelForTier(2)}, up to tier 5 at level ${labLevelForTier(5)}. Even levels open the lab's own perks.` },
        { icon: { keys: [TEX.researchPoint], color: RP_COLOR, letter: 'S' }, title: 'Prices',
          text: `${c(ABILITY_COSTS.research)} Shakes per tier.` }
      ]],
      ['Merging and Mastery', [
        { icon: { keys: [MERGE_GEAR], color: 0xd9a21b, letter: '+' }, title: 'Merge',
          text: 'Two top-level copies of a defense become one stronger building with its own ability.' },
        { icon: { keys: ['ui_capacity_defense'], color: COLORS.button, letter: '2' }, title: 'Counts twice',
          text: 'A merged building uses the capacity of both copies.' },
        { icon: { keys: [MASTERY_ICON], color: 0xd9a21b, letter: '★' }, title: 'Mastery',
          text: 'Research just for merged buildings. Tier 1 opens as soon as you merge. In the RV Lab, switch the card to Merged.' },
        { icon: { keys: [TEX.researchReady], color: 0xd9a21b, letter: '★' }, title: 'Mastery tiers',
          text: `Tiers 2-5 need the perk path finished and Village Hall ${masteryHalls().slice(1).join(', ')}. They cost Shakes and Bitcoin.` },
        { icon: { keys: [TEX.overdrive], color: 0x2f7fd1, letter: 'O' }, title: 'Overdrive',
          text: 'Beat the Final Siege to power buildings past their top level in the RV Lab.' }
      ]]
    ]);
  }

  // ---------- browsers (Buildings / Enemies) ----------
  /** The shown browser's grid (its category tabs, cards and pager) or its detail page. */
  buildBrowser(key) {
    const b = this.browsers[key];
    this.gridCards = [];
    if (b.mode === 'grid') { this.buildGrid(key); return; }
    // The detail page: the arrows beside the picture (the page is rebuilt per entry in this.detail) and a button back
    // to the grid, bottom left.
    this.detail = this.add.container(0, 0);
    this.page.add(this.detail);
    const midY = SHOW.tileY - 70;
    const step = (d) => b.show((b.index + d + b.count) % b.count);
    const arrow = { color: COLORS.buttonBlue, radius: 10 }; // (v0.19.5: the shared rounded arrows, not circles)
    const prev = new Button(this, SHOW.x + 20, midY, 44, 44, '', () => step(-1), { ...arrow, icon: 'left' });
    const next = new Button(this, SHOW.x + SHOW.w - 20, midY, 44, 44, '', () => step(1), { ...arrow, icon: 'right' });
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

  /**
   * Page arrows with the page count between them, in the look every pager shares (v0.19.5, Brady: like What's New and
   * the shop): rounded blue arrows that grey out at the first and last page, and "2 / 5" in the game's bold type.
   */
  pager(b, pages) {
    const P = PAGER;
    this.page.add(addPager(this, { x: P.x, y: P.y, spread: P.spread, w: P.w, h: P.h, page: b.page, pages, onPage: (n) => this.turnPage(n - b.page) }));
  }

  /**
   * One card (centered at cx, cy; w x h view px): the picture on the spotlight tile, the name, a strip with the debut
   * wave (enemies) or the unlock hall (buildings), and an enemy's Space badge. Sizes follow the card (unit u), so it
   * reads the same on every screen. Click / tap opens its page; a swipe doesn't.
   */
  gridCard(key, kind, cx, cy, w, h, pos) {
    const building = key === 'buildings', effect = key === 'effects' ? effectInfo(kind) : null;
    const c = this.add.container(cx, cy);
    const u = Math.min(w, h * 0.75) / 130;
    const pad = 8 * u, top = -h / 2, bottom = h / 2;
    const stripH = Math.round(26 * u), stripY = bottom - pad - stripH;
    const nameSize = Math.max(12, Math.round(16 * u)), lineSize = Math.max(11, Math.round(14 * u));
    const nameH = nameSize * 2.4, nameTop = stripY - 3 * u - nameH;
    const picBottom = nameTop - 2 * u;
    const g = this.add.graphics();
    drawShowcaseCard(g, -w / 2, top, w, h, { tileY: picBottom - 6 * u, tileW: effect ? 0 : Math.min(64 * u, w * 0.3) });
    drawCardStrip(g, -w / 2 + 6 * u, stripY, w - 12 * u, stripH);
    c.add(g);
    // (a hero's altar with the hero standing on it, v0.18)
    const footing = building ? showcaseFooting(kind, 1) : null;
    if (effect) { // (v0.20: the effect's badge, its marker moving on it)
      const size = Math.min(w - 30 * u, picBottom - (top + pad + 6 * u));
      this.effectBadge(c, kind, effect.color, 0, picBottom - size / 2 - 2 * u, size);
    } else if (footing) this.altarInBox(c, kind, 1, 0, top + pad + 22 * u, picBottom, w - 24 * u);
    else c.add(fitIcon(this.add.image(0, picBottom, building ? buildingTextureKey(this, kind, 1) : enemyKey(kind)).setOrigin(0.5, 1), w - 24 * u, picBottom - (top + pad + 22 * u)));
    const name = this.add.text(0, nameTop + nameH / 2, effect ? effect.name : building ? buildingName(kind) : CONFIG.enemies[kind].name,
      textStyle(nameSize, COLORS.text, { align: 'center', wordWrap: { width: w - 14 * u } })).setOrigin(0.5);
    name.setScale(Math.min(1, nameH / name.height, (w - 10 * u) / name.width));
    const line = this.add.text(0, stripY + stripH / 2 - 1, effect ? effect.on : building ? buildingCardLine(kind) : enemyCardLine(kind), textStyle(lineSize)).setOrigin(0.5);
    fitWidth(line, w - 22 * u);
    c.add([name, line]);
    if (!building && !effect) c.add(this.spaceBadge(w / 2 - 6 * u, top + 6 * u, enemySpace(kind), Math.max(11, Math.round(13 * u)), true));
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
    this.target = { x: 0, y: 0, add: (o) => { p.add(o); return o; } }; // the stand-in Modal for PurchasePreview's drawing
    const g = this.add.graphics();
    p.add(g);
    return g;
  }

  /**
   * The left column (v0.18, the Upgrade window's showcase): the name, the picture on its grass tile (popping in), the
   * yellow tag at its foot and "n / total" beside the tag. `picture`: { key, footing } (footing: a hero's altar).
   */
  showcase(g, { name, picture, tag, index, total, animate, place }) {
    const t = this.target, S = SHOW;
    const pic = drawShowcaseTile(this, t, g, { cx: S.cx, tileY: S.tileY, hw: S.hw, picture, box: [260 * S.k, 186 * S.k], topY: S.topY });
    if (place) place(pic);
    fitWidth(t.add(this.add.text(S.cx, S.nameY, name, textStyle(28)).setOrigin(0.5)), S.w);
    drawYellowTag(this, t, S.x - 2, SHOW_TAG.y, tag, SHOW_TAG);
    t.add(this.add.text(S.x + S.w, SHOW_TAG.y + SHOW_TAG.h / 2, `${index + 1} / ${total}`, textStyle(16)).setOrigin(1, 0.5));
    if (animate) {
      // Pop in: each picture (an altar and its hero too) grows from 80% of its size.
      for (const o of [pic, pic.heroImage].filter(Boolean)) {
        const fit = o.scaleX, fitY = o.scaleY;
        o.setScale(fit * 0.8, fitY * 0.8);
        this.tweens.add({ targets: o, scaleX: fit, scaleY: fitY, duration: 220, ease: 'Back.easeOut' });
      }
    }
    return pic;
  }

  /** The description at the top of the right column (a long one steps down in size). Returns the y under it. */
  description(text) {
    const d = this.add.text(RX, CONTENT_TOP + 4, text || '', bodyStyle(18, COLORS.ink, { fontStyle: 'bold', wordWrap: { width: RW }, lineSpacing: 3 }));
    for (let size = 17; d.height > DESC_MAX && size >= 13; size--) d.setFontSize(size).setLineSpacing(2);
    this.detail.add(d);
    return d.y + d.height;
  }

  /**
   * Stat bars (drawStatBars rows) in two columns across the right column from y, spread out over the room left when
   * `rest` px stay free under them (bigger text too). Returns the y under them.
   */
  barColumns(g, bars, y, rest) {
    const half = Math.ceil(bars.length / 2), colW = (RW - HTP_BAR_GAP) / 2;
    const step = Math.max(HTP_BAR_STEP, Math.min(HTP_BAR_STEP_MAX, Math.floor((CONTENT_BOTTOM - y - rest) / Math.max(1, half))));
    const font = step >= 46 ? 16 : step >= 42 ? 15 : 14;
    [bars.slice(0, half), bars.slice(half)].forEach((rows, i) => {
      if (rows.length) drawStatBars(this, this.target, g, rows, { y, x: RX + i * (colW + HTP_BAR_GAP), width: colW, step, font });
    });
    return y + half * step;
  }

  /** Fact rows (drawFacts) in `cols` columns across the right column from y. Returns the y under them. */
  factGrid(g, facts, y, cols) {
    const gap = 28, fw = (RW - gap * (cols - 1)) / cols;
    facts.forEach((f, i) => drawFacts(this, this.target, g, [f], y + Math.floor(i / cols) * FACT_ROW,
      { x: RX + (i % cols) * (fw + gap), width: fw, size: 16, rowH: FACT_ROW }));
    return y + Math.ceil(facts.length / cols) * FACT_ROW;
  }

  // ---------- Buildings ----------
  showBuilding(index, animate = true) {
    const b = this.browsers.buildings;
    b.index = index;
    const type = b.list[index];
    const g = this.beginDetail(index);
    const p = this.detail;
    const top = maxLevel(type);
    const level = b.artMax ? top : 1;
    this.wantedArt = buildingLevelKey(type, artTier(level, type));
    const tag = type === 'townHall' ? { small: 'Your base', big: `Level ${level}` } : { small: type === 'wall' ? 'Per wall' : 'Costs', big: `${formatGold(buildCost(type))} Bitcoin` };
    this.showcase(g, { name: buildingName(type), picture: { key: buildingTextureKey(this, type, level), level, footing: showcaseFooting(type, level) },
      tag, index, total: b.count, animate });
    if (HERO_TYPES.includes(type)) p.add(addHeroBadge(this, SHOW.x + SHOW.w - 24, SHOW.topY + 34, 42, heroKindOf(type))); // the hero's portrait
    // Level 1 / top level: the picture and the bars at that level.
    const tw = (SHOW.w - 8) / 2;
    [['Level 1', false], [`Level ${top}`, true]].forEach(([label, max], i) => {
      p.add(new Button(this, SHOW.x + tw / 2 + i * (tw + 8), UNDER_TAG + 24, tw, 48, label, () => { b.artMax = max; this.showBuilding(index, false); },
        { fontSize: 15, radius: 9, color: b.artMax === max ? COLORS.buttonGood : COLORS.buttonDark }));
    });

    let y = this.description(BUILDING_DESCRIPTIONS[type]) + 12;
    // The standard stat bars (perkStats.js), at the level the picture shows, leaving room for the rows under them
    // and up to four rows of facts.
    const merge = CONFIG.merges && CONFIG.merges[type];
    const facts = buildingFacts(type);
    const under = (ABILITIES[type] ? 34 : 0) + (merge ? 34 : 0) + (type === 'bell' ? 34 : 0) + (type === 'fuelStation' ? 82 : 0)
      + (type === 'rvlab' ? 28 : 0) + Math.min(4, Math.ceil(facts.length / 2)) * FACT_ROW;
    y = this.barColumns(g, buildingBars(type, level), y, under) + 2;

    // Defenses: their two RV Lab ability paths.
    if (ABILITIES[type]) {
      const label = this.add.text(RX, y + 5, 'RV Lab paths', bodyStyle(14, COLORS.inkDim, { fontStyle: 'bold' }));
      p.add(label);
      let tx = RX + label.width + 10;
      for (const path of PATH_KEYS) {
        tx += drawTag(this, p, tx, y, `${path.toUpperCase()} · ${ABILITIES[type][path].name}`, PATH_COLORS[path], textStyle(14)) + 8;
      }
      y += 34;
    }
    // Mergeable defenses: what two top-level ones become (the gear, its name, its ability in one line).
    if (merge) y = this.abilityRow(p, RX, y, { gear: true, tag: `Merge 2 x Level ${top}: ${merge.name}`, icon: merge.abilityIcon, line: `${merge.ability}: ${merge.abilityShort}` }) + 2;
    // The Village Bell (v0.16): its Ring the Bell boost, with the button's icon.
    if (type === 'bell') {
      const L = CONFIG.bell.levels, a = L[0], z = L[L.length - 1];
      y = this.abilityRow(p, RX, y, { tag: 'Ring the Bell', icon: TEX.ringBell,
        line: `Mines and Shake Collectors x${a.ringBoost}-x${z.ringBoost} for ${a.ringSeconds}-${z.ringSeconds} s, again after ${Math.round(CONFIG.bell.cooldown / 60)} min or a wave` }) + 2;
    }
    if (type === 'fuelStation') {
      // Its spells, three to a row: the item's picture, its name and its effect under it.
      const cols = 3, colW = RW / cols, textW = colW - 48;
      SPELL_KINDS.forEach((k, i) => {
        const sx = RX + (i % cols) * colW, sy = y + Math.floor(i / cols) * 40;
        const icon = addSpellIcon(this, sx + 17, sy + 17, k, 36);
        const name = this.add.text(sx + 42, sy + 9, spellName(k), bodyStyle(14, COLORS.ink, { fontStyle: 'bold' })).setOrigin(0, 0.5);
        const eff = this.add.text(sx + 42, sy + 26, spellEffect(k), bodyStyle(12, COLORS.inkDim, { fontStyle: 'bold' })).setOrigin(0, 0.5);
        for (const o of [name, eff]) fitWidth(o, textW);
        p.add([icon, name, eff]);
      });
      y += Math.ceil(SPELL_KINDS.length / cols) * 40 + 2;
    } else if (type === 'rvlab') {
      p.add(this.add.text(RX, y + 2, `Researches perks for all ${Object.keys(ABILITIES).length} buildings that have them. See the Upgrades tab.`, bodyStyle(14, COLORS.inkDim, { fontStyle: 'bold' })));
      y += 28;
    }
    // What it is, where it unlocks and what the bars don't show: two to a row, as many as fit above the Back button.
    const rows = Math.max(1, Math.floor((CONTENT_BOTTOM - y) / FACT_ROW));
    this.factGrid(g, facts.slice(0, rows * 2), y, 2);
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
  /**
   * Stand an enemy's picture on the tile (its pictures are trimmed to the body, so the bottom edge is its feet or
   * wheels): at most ENEMY_PIC and never above its own size, feet a little in front of the tile's center over a soft
   * shadow; a flyer ENEMY_LIFT up, its shadow on the grass under it.
   */
  standEnemy(image, cfg) {
    const S = SHOW, f = image.frame, ratio = f.height / f.width;
    const fly = cfg.type === 'air';
    const ground = S.tileY + (fly ? 0 : Math.round(S.hw * 0.12));
    const bottom = ground - (fly ? ENEMY_LIFT : 0);
    const w = Math.min(f.width, ENEMY_PIC.w, ENEMY_PIC.h / ratio, (bottom - S.topY) / ratio);
    image.setDisplaySize(w, w * ratio).setPosition(S.cx, bottom);
    const shadow = this.add.graphics();
    const sw = Math.max(40, w * (fly ? 0.55 : 0.7));
    shadow.fillStyle(0x000000, fly ? 0.2 : 0.22).fillEllipse(S.cx, ground - 2, sw, sw * 0.28);
    this.detail.add(shadow);
    this.detail.bringToTop(image);
  }

  /** A clickable card under an enemy's tag: `kind`'s picture, a label and a › arrow; opens that enemy's page. */
  linkCard(kind, label) {
    const x = SHOW.x, y = UNDER_TAG, h = 46, w = SHOW.w;
    const btn = new Button(this, x + w / 2, y + h / 2, w, h, '', () => this.browsers.enemies.show(this.browsers.enemies.list.indexOf(kind)),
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
    const debut = enemyDebutWave(kind); // a troop another enemy brings: that enemy's debut
    this.showcase(g, { name: cfg.name, picture: { key: enemyKey(kind) }, tag: debut ? { small: 'From wave', big: String(debut) } : { small: 'Comes in', big: 'Endless' },
      index, total: b.count, animate, place: (pic) => this.standEnemy(pic, cfg) });
    // A carrier links to the troop it brings, and that troop links back: a small picture card that opens its page.
    const subKind = cfg.summon?.kind || cfg.spawn?.kind || cfg.drops;
    if (subKind && CONFIG.enemies[subKind]) this.linkCard(subKind, `${cfg.drops ? 'Drops' : 'Summons'}: ${CONFIG.enemies[subKind].name}`);
    else if (cfg.droppedBy && CONFIG.enemies[cfg.droppedBy]) this.linkCard(cfg.droppedBy, `Brought by: ${CONFIG.enemies[cfg.droppedBy].name}`);

    let y = this.description(ENEMY_DESCRIPTIONS[kind]) + 12;
    const ability = enemyAbility(kind), facts = enemyFacts(kind);
    y = this.barColumns(g, enemyBars(cfg), y, (ability ? 40 : 0) + Math.ceil(facts.length / 3) * FACT_ROW + 10) + 2;
    // The special enemies (v0.15.8): their ability, drawn like a merged defense's (abilityRow). Its icon is
    // ui_enemy_ability_<kind> once that picture is installed (README), else the enemy's own picture in the same box.
    if (ability) {
      const icon = this.textures.exists(ability.icon) ? ability.icon : enemyKey(kind);
      y = this.abilityRow(p, RX, y, { tag: 'Special ability', icon, line: `${ability.name}: ${ability.text}` }) + 6;
    }
    this.factGrid(g, facts, y + 4, 3);
  }
}
