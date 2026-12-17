// Draws one building: sprite, level badge, HP bar (only when damaged), and a mine's coin icon.
import { CONFIG } from '../config.js';
import { gridToScreen } from '../logic/iso.js';
import { fpW, fpH } from '../logic/grid.js';
import { maxHp, maxLevel, BUILDING_TYPES, mergedConfigOf, typeConfig } from '../logic/buildings.js';
import { mineShowsCoin, mineFill } from '../logic/economy.js';
import { collectorShowsIcon, collectorFill, shakeFill } from '../logic/shakes.js';
import { isWaveActive } from '../logic/util.js';
import { buildingKey, buildingLevelKey, buildingDestroyedKey, TEX } from '../assetKeys.js';
import { HealthBar, HP_TEAM } from './HealthBar.js';
import { MAP } from '../mapTiles.js';
import { textStyle, COLORS } from '../theme.js';
import { drawGlossy } from './uiDraw.js';
import { darkness, lerpColor } from './DayNight.js';
import { hypeFill } from '../logic/dj.js';
import { checkRing, isBellRinging, bellStats, bellClock } from '../logic/bell.js';
import { hasAbilities, picksOf, MAX_TIER, maxTierOf, canResearchSomething } from '../logic/abilities.js';
import { PATH_COLORS, MASTERY_COLORS } from '../abilityConfig.js';
import { facingToward, masteryLevel, masteryTierCount } from '../logic/merge.js';
import { mergePulseTint } from '../logic/mergeHighlight.js';
import { requestImages, imageRequested } from '../assetLoader.js';
import { artGroup, isDeferredImage, ART_TIERS } from '../assetPlan.js';
import { EFFECT_COLORS, BLEND_CAP, buildingEffects, topEffect, effectTint } from '../effectColors.js';
import { marksFor, drawEffectMarks } from './EffectMarks.js';
import { fitBottom, PLOT_RIM } from './artFit.js';
import { HERO_ART_LEVELS, HERO_PICS } from '../heroList.js';
import { enemyById } from '../logic/lookup.js';

const OVERLAY_DEPTH = 5000;
// DJ Babyface's hype meter: its bar's height.
const HYPE_H = 10; // (v0.22.3: a bar in the health bar's look, beside the ring badge)
// The Village Bell's ring timer (v0.22.3, Brady: like the other meters): a bar with its boost and time left on it.
const BELL_METER = { w: 82, h: 17 };
// Cannons and mortars with nothing to shoot turn to a new random facing every this many ms (min, max).
const IDLE_TURN_MS = [2500, 7000];
// The label chip: level badge radius, ability pip radius and spacing.
const CHIP_R = 10, PIP_R = 5, PIP_GAP = 12;
// A merged defense's Mastery pips: stars after the five perk pips, past a small divider, in its Mastery path's color.
const STAR_EMPTY = 0x8a8a8a; // (no path yet: grey, like an empty perk pip)
const MASTERY_SEP = 8, STAR_GAP = 13;
// v0.22.3 (Brady: the label row spread too far sideways): the label is one round badge. RING_R the level badge's radius,
// then a ring of arcs for the perk tiers (in their path's colors). Mastery waits for a finished perk path (v0.22.3,
// Brady), so on a merged defense whose path is finished the Mastery ring takes the perk ring's place (a full perk ring
// says nothing new) and the badge's rim shows the path's color; the badge is the merge gear on a merged one. Overdrive (no top level, so a number, not arcs): a blue
// halo around the rings and a pill on the ring's bottom edge with the Overdrive icon and its level.
// Icons over a building (a mine's coin, the RV Lab's book, the Bell's icons, a silenced badge) sit ICON_LIFT higher than
// they did over the flat label row, so they clear the taller badge (always, so they don't jump when it shows).
const ICON_LIFT = 22;
const RING_R = 11, PERK_RING = { r: RING_R + 5, w: 4 }, RING_GAP = 0.32; // (gap: radians between arcs)
const FLASH_MIN_GAP_MS = 400;
const BELL_SWING_MS = 190; // the Village Bell: one half-swing (its swung picture, then the plain one)

// Night lighting: a pool of light on the ground around each standing building.
const LIGHT_DEPTH = -5000;        // above the map, below buildings
const LIGHT_ALPHA = 0.85;         // strength at full night
const LIGHT_SPREAD = 2.8;         // pool width in footprints
// Screen blending brightens like light but can't blow out to white where pools overlap.
const LIGHT_BLEND = 'SCREEN';
// Buildings are lit by their own pool at night: the top of the picture gets this soft moonlight (much
// lighter than the NIGHT_TINT everything else gets), the base a warm glow: white blended this far
// toward the pool's color.
const BUILDING_LIT_TOP = 0xe2e6f8;
/** v0.17: the blue of an Overdriven building's glow and tag rim while hovered or selected (drawOverdriveFocus). */
export const OVERDRIVE_GLOW = 0x4aa8ff;
const BUILDING_LIT_WARMTH = 0.2;
const LIGHT_COLORS = {
  townHall: 0xffa23c, mine: 0xffa23c, storage: 0xffb43c, house: 0xffc86b, shakeCollector: 0xc070ff, shakeStorage: 0xb36bff, cannon: 0xff8a3c,
  archer: 0xff9a3c, mortar: 0xff7a3c, wizard: 0xb066ff, firework: 0xff4d6d, catapult: 0xff5fa8, spear: 0xc98a4a, multiTurret: 0xff8a3c, ksi: 0x6cc8ff, flock: 0x4cd6ff, mousetrap: 0xffc24a, ra: 0xff7a2a, rvlab: 0xffd27a, dj: 0xc070ff, altar: 0xffb04a, queenAltar: 0x7ff0e8, mageAltar: 0xc070ff, caseoAltar: 0x9a8cff, fuelStation: 0xffc24a,
  bell: 0xffc86b
};

// Shared rubble art for any building without its own bld_<type>_destroyed picture. Every variant that
// exists (bld_destroyed, bld_destroyed_2, bld_destroyed_3 ...) is used, picked at random per destruction.
const GENERIC_RUBBLE = 'bld_destroyed';
// Flat rubble pictures (a wide pile, not a standing ruin) lie centered on the footprint and fill this share
// of its width, instead of standing like a building. By type, for that type's own bld_<type>_destroyed art.
const FLAT_RUBBLE = { storage: 0.95 };
const MAX_RUBBLE_VARIANTS = 9;

/** The generic rubble pictures that are loaded. */
export function genericRubbleKeys(scene) {
  const keys = [];
  for (let i = 1; i <= MAX_RUBBLE_VARIANTS; i++) {
    const k = i === 1 ? GENERIC_RUBBLE : `${GENERIC_RUBBLE}_${i}`;
    if (scene.textures.exists(k)) keys.push(k);
  }
  return keys;
}

// Rubble art for destroyed walls, by level (the first entry whose maxLevel covers the wall's level).
export const WALL_RUBBLE = [
  { maxLevel: 1, key: 'bld_wall_rubble_wood' },   // the wooden post
  { maxLevel: 6, key: 'bld_wall_rubble_stone' },  // the steel-banded post on a stone base, the stone blocks, the dark stone tower (v0.11)
  { maxLevel: 7, key: 'bld_wall_rubble_skull' },  // the skull fortress block
  { maxLevel: 10, key: 'bld_wall_rubble_lava' }   // the lava block, the lava tower and the red skull fortress (v0.11)
];

// Each picture covers this many building levels: levels 1-2 use bld_<type>_lv1, 3-4 use _lv2 ... 9-10 use _lv5.
export const LEVELS_PER_ART = 2;
// Types with a picture for every level (walls: 10 levels, 10 pictures since v0.11; DJ Babyface: a picture per level, and
// a level without one yet shows the closest lower picture). Catapult: 5 levels, a picture each. (The Spear Thrower,
// 10 levels / 5 pictures, uses the usual picture per 2 levels and grows on the levels in between, like the Cannon.)
// v0.18: the RV Lab has 10 levels / 5 pictures (a picture per 2) and the Fuel Station 12 levels / 4 pictures (per 3).
const LEVELS_PER_ART_BY_TYPE = { rvlab: 2, fuelStation: 3, wall: 1, dj: 1, catapult: 1, ...HERO_ART_LEVELS, bell: 2 }; // (the Village Bell: 10 levels, 5 pictures, v0.16.1) // (the heroes' altars: 20 levels, a picture every 4: v0.11; every 3 for 15 levels in v0.10.1)

/** Which picture (1-based) a building level shows. */
export function artTier(level, type = null) {
  // The Storage (v0.13) has its own table (assetPlan ART_TIERS: 20 levels, 10 pictures, not one per 2 levels).
  const t = type && ART_TIERS[type];
  if (t) return t[Math.max(1, Math.min(t.length, level)) - 1];
  return Math.ceil(level / (LEVELS_PER_ART_BY_TYPE[type] ?? LEVELS_PER_ART));
}

/**
 * Best texture for a building at a level: its picture, else the closest lower picture, else the base key.
 * Destroyed: this type's own rubble art, else one of the shared rubble variants (not for walls), chosen by
 * `rubbleRoll` (0..1, picked once per destruction so it doesn't flicker), else the placeholder slab.
 */
export function buildingTextureKey(scene, type, level, destroyed = false, rubbleRoll = 0) {
  if (destroyed && type === 'wall') {
    // Walls: each level range has its own rubble picture (WALL_RUBBLE).
    const k = (WALL_RUBBLE.find((r) => level <= r.maxLevel) || WALL_RUBBLE[WALL_RUBBLE.length - 1]).key;
    const placeholders = scene.registry.get('placeholderKeys');
    if (scene.textures.exists(k) && !(placeholders && placeholders.has(k))) return k;
  }
  if (destroyed) {
    const own = buildingDestroyedKey(type);
    const placeholders = scene.registry.get('placeholderKeys');
    const realArt = scene.textures.exists(own) && !(placeholders && placeholders.has(own));
    if (realArt) return own;
    const variants = type === 'wall' ? [] : genericRubbleKeys(scene);
    if (variants.length) return variants[Math.min(variants.length - 1, Math.floor(rubbleRoll * variants.length))];
    return own;
  }
  // The Village Hall's starting ruin (level 0) has its own picture.
  if (level === 0 && scene.textures.exists(buildingLevelKey(type, 0))) return buildingLevelKey(type, 0);
  // A higher-level picture that isn't loaded yet (src/assetPlan.js): ask for it (and its variants) once; the closest
  // lower picture shows until it arrives, then this picks it (views call this every frame).
  const want = buildingLevelKey(type, artTier(level, type));
  if (isDeferredImage(want) && !scene.textures.exists(want) && !imageRequested(want)) requestImages(artGroup(want), { front: true });
  for (let tier = artTier(level, type); tier >= 1; tier--) {
    const k = buildingLevelKey(type, tier);
    if (scene.textures.exists(k)) return k;
  }
  return buildingKey(type);
}

// ---------- merged defenses (CONFIG.merges) ----------
/** A merged building's own picture (CONFIG.merges[type].art.key) when it's loaded and real art, else null. */
export function mergedArtKey(scene, b) {
  const m = mergedConfigOf(b);
  if (!m || b.destroyed || !m.art) return null;
  const k = m.art.key, placeholders = scene.registry.get('placeholderKeys');
  return scene.textures.exists(k) && !(placeholders && placeholders.has(k)) ? k : null;
}

/** A merged building still waiting for its picture: drawn as its max-level picture, bigger, with a gold glow. */
export function isMergedStandIn(scene, b) {
  return !!mergedConfigOf(b) && !b.destroyed && !mergedArtKey(scene, b);
}

/** The picture a building shows: a merged one's own art, else its level's (buildingTextureKey). Never a missing texture. */
// Buildings that stay standing when destroyed (no rubble): the Locklair Mage's statue, knocked out (v0.12, the user's call;
// greyed with knocked-out stars, MageFx.js).
export const STANDS_WHEN_DESTROYED = new Set(['mageAltar']);

export function buildingPictureKey(scene, b, rubbleRoll = 0) {
  return mergedArtKey(scene, b) || buildingTextureKey(scene, b.type, b.level, b.destroyed && !STANDS_WHEN_DESTROYED.has(b.type), rubbleRoll);
}

/** How much bigger a merged building is drawn than its max-level picture (1 when not merged). */
export function mergedSizeFactor(scene, b) {
  const m = mergedConfigOf(b);
  if (!m || b.destroyed) return 1;
  const art = m.art || {};
  return isMergedStandIn(scene, b) ? art.standInScale || 1.15 : art.scale || 1;
}

// Where a merged defense's shots leave its picture (v0.8.6), measured on each picture (each facing of the turning ones):
// x = share of its width from the left edge, y = share of its height from the bottom. The Mega Cannon's barrel mouth,
// the Locklair Citadel's archers, the middle of the Triple Mortar's three barrels, Gandolf the Grand's staff, the Missile
// Silo's rocket nose, the Harpoon Ballista's bolt tip and the KSI Frost Fortress's bottle. Used by ProjectileView (shots), HarpoonFx (the chain),
// NetFx (the Sky Net rocket) and GameScene.drawBeams (the Great Pyramid of Rah's beam); see BuildingView.muzzlePoint.
export const MERGED_MUZZLE = {
  bld_catapult_merged: { x: 0.31, y: 0.8 }, // the Diddy Trebuchet's barrel, upper left in its arm
  bld_cannon_merged_dl: { x: 0.26, y: 0.65 }, bld_cannon_merged_dr: { x: 0.74, y: 0.65 },
  bld_cannon_merged_ul: { x: 0.14, y: 0.80 }, bld_cannon_merged_ur: { x: 0.86, y: 0.80 },
  bld_archer_merged: { x: 0.47, y: 0.88 },
  bld_boomerang_merged: { x: 0.308, y: 0.902 }, // v0.23: the Cyclone Glaive's boomerangs leave the glaive Blade holds up (Brady's V3 picture: its blue gem, measured)
  // v0.23 (Brady: from where Blade holds it): each Blade Tower picture's boomerang in his raised hand, measured on the
  // pictures (the red or gold boomerang's pixels in the top left), so it leaves and comes back there, not his head.
  bld_boomerang_lv1: { x: 0.301, y: 0.856 }, bld_boomerang_lv2: { x: 0.314, y: 0.882 }, bld_boomerang_lv3: { x: 0.299, y: 0.856 },
  bld_boomerang_lv4: { x: 0.29, y: 0.856 }, bld_boomerang_lv5: { x: 0.263, y: 0.844 },
  // v0.23.3 (Brady: the bullet leaves the barrel): each Sniper Tower picture's rifle mouth and the Railgun Spire's, measured
  // on the game's (trimmed) pictures. Rail Shot's laser and slug leave the Spire's red eye instead (RAIL_EYE).
  bld_sniper_lv1: { x: 0.726, y: 0.428 }, bld_sniper_lv2: { x: 0.731, y: 0.472 }, bld_sniper_lv3: { x: 0.7, y: 0.447 },
  bld_sniper_lv4: { x: 0.686, y: 0.446 }, bld_sniper_lv5: { x: 0.682, y: 0.442 },
  bld_sniper_merged: { x: 0.676, y: 0.439 },
  bld_mortar_merged: { x: 0.51, y: 0.82 },
  bld_wizard_merged: { x: 0.41, y: 0.95 },
  bld_firework_merged_left: { x: 0.18, y: 0.80 }, bld_firework_merged_right: { x: 0.82, y: 0.80 },
  bld_spear_merged_dl: { x: 0.16, y: 0.72 }, bld_spear_merged_dr: { x: 0.85, y: 0.72 },
  bld_spear_merged_ul: { x: 0.10, y: 0.89 }, bld_spear_merged_ur: { x: 0.93, y: 0.92 },
  bld_ksi_merged: { x: 0.68, y: 0.84 }, // the KSI Frost Fortress's right-hand Prime bottle (v0.8.11; the left one is at 0.33, 0.84)
  // The Barrage Bastion's four barrel mouths, the middle of the cluster (v0.16; also where its Spin-Up glow sits).
  bld_multiTurret_merged_dl: { x: 0.15, y: 0.60 }, bld_multiTurret_merged_dr: { x: 0.85, y: 0.60 },
  bld_multiTurret_merged_ul: { x: 0.10, y: 0.80 }, bld_multiTurret_merged_ur: { x: 0.90, y: 0.80 },
  bld_ra_merged: { x: 0.5, y: 0.845 }, // the Great Pyramid of Rah's third eye: where its beam / Solar Lance leaves (GameScene.drawBeams)
  // The Locklair Mage's staff tip, the middle of its gem (v0.12.1: measured on the gem's bright facets; v0.12's points
  // sat left of it, pulled by the purple smoke): where his zap leaves and his staff glows (MageFx.js), on each of his 5 pictures.
  bld_mageAltar_lv1: { x: 0.713, y: 0.918 }, bld_mageAltar_lv2: { x: 0.713, y: 0.918 }, bld_mageAltar_lv3: { x: 0.716, y: 0.913 },
  bld_mageAltar_lv4: { x: 0.715, y: 0.914 }, bld_mageAltar_lv5: { x: 0.724, y: 0.914 }
};

// Where a second weapon on a picture fires from (same units as MERGED_MUZZLE): the Railgun Spire's red laser eye on its
// roof, for Rail Shot's laser and slug (RailFx; v0.22.3 measured from its red lens; its rifle shots leave the barrel).
export const RAIL_EYE = { bld_sniper_merged: { x: 0.572, y: 0.837 } };

// The Barrage Bastion's Spin-Up glow per step (drawSpinGlow): color, opacity and size (a share of the picture's width).
const SPIN_GLOW = [
  { color: 0xb8561e, alpha: 0.65, size: 0.32 }, // 1: dull orange
  { color: 0xff8a26, alpha: 0.75, size: 0.36 }, // 2: orange
  { color: 0xff4a18, alpha: 0.8, size: 0.38 },  // 3: orange-red
  { color: 0xfff2d8, alpha: 0.9, size: 0.42 }   // 4: white-hot (plus the heat shimmer)
];

/** The enemy a turning defense faces: a MultiTurret's last ball's target (b.aimId, v0.16) while alive, else its target. */
function aimTarget(gs, b) {
  if (!gs) return null;
  const find = (id) => { const e = id ? enemyById(gs, id) : null; return e && e.alive ? e : null; };
  return find(b.aimId) || find(b.targetId);
}

/** The gear that marks merged buildings (ui_merge_gear; nothing is drawn when its art is missing). */
export const MERGE_GEAR = 'ui_merge_gear';
const GEAR_SIZE = 28;
const GEAR_GAP = 4; // between the gear and the level badge

// Sprite width as a share of the footprint width, so every building sits inside its tiles with a margin.
// Cannon and Mortar art paints bulkier than the rest, so they get a little less.
const DEFAULT_SPRITE_SCALE = 0.75;
// Cannon: 0.63 because its 5 tiers share one crop box (the biggest tier fills it), which keeps the
// Level 3-4 art the size it was at 0.58 while Level 1 is a touch smaller and Level 9-10 bigger.
// Catapult: 0.66 for the same reason (its Level 1 art fills 94% of the shared box).
// F.L.O.C.K Tower: 1.15 of its single tile, so it stands a bit wider than the tile (v0.8.3: 10% smaller than the
// earlier 1.28). The merged Mothership is drawn art.scale times this, so it shrank by the same 10%.
// Mousetrap: a flat 1-tile trap, drawn a little wider than its tile.
// Tower of Rah: a tall, slim tower, drawn narrower than its footprint (it starts small and grows a lot). With
// TIER_GROWTH.ra 0.03 every level stands 3-4% taller than the one before (its Level 5-6 picture is squatter than
// Level 3-4's and drew shorter). v0.10.2: 0.54 -> 0.48; v0.10.3: 0.40, so the merged Great Pyramid of Rah
// (CONFIG.merges.ra.art), whose round base must sit centered inside its tile, still stands above a Level 8 one.
// Measured at zoom 1 (visible pixels): Level 1 44 x 87 px, Level 8 55 x 111 (v0.10.2: 58 x 105 / 66 x 133; before: 59 x 118 / 68 x 136).
// Sniper Tower (v0.22): Brady's tall watchtowers (about 1.5-1.6 times as tall as wide), drawn slim like the Tower of Rah so
// they don't tower over the other defenses. 10 levels, a picture every 2 (v0.22.1, Brady: like the other towers): it grows
// on the levels that keep their picture (LEVEL_SIZE), and TIER_GROWTH.sniper makes each picture 5% taller than the one
// before (some are squatter than the last). v0.22.2 (Brady: as big as the other defenses): 0.45 -> 0.58, then a little
// smaller, 0.54, so Level 10 is about 0.74 of its plot wide (a Level 10 Locklair 0.81, KSI 0.83; measured on the tile
// outline at zoom 2), its round base inside the tile's border; the Railgun Spire is CONFIG.merges.sniper.art.scale times a Level 10's plain size.
// Blade Tower (v0.23): a wooden lookout on splayed legs, 1.34-1.48 tall per wide (its Level 9-10 picture the squattest),
// Brady (grow like every other defense): SPRITE_SCALE 0.64 and TIER_GROWTH.boomerang 0.04 (each picture 4% taller than the
// one before) take it from 95 to 129 px tall at zoom 1 over Levels 1-10 (+36%; the Locklair +33%, the Sniper +40%, the
// KSI +36%), its Level 10 feet just inside the tile's front edges. The Cyclone Glaive (Brady's V3: a stone tower on a
// round base) is CONFIG.merges.boomerang.art.scale times a Level 10's plain size, its round base well inside the tile.
// v0.24 (Brady: a little smaller, bases comfortably inside the tile): 0.64 -> 0.59 and the Glaive 1.36 -> 1.25 (-8%).
// RV Lab: a long RV on its own paved pad; 0.77 of its 2x2 footprint (10% bigger than the earlier 0.7).
// KSI Tower: a tall, slim tower like the Locklair's, a little narrower than the default. (The merged KSI Frost Fortress
// stands further back on its plot instead, CONFIG.merges.ksi.art.ground, so it fits the tile's outline at this size.)
// Mortar: 0.585 (was 0.65, v0.8: 10% smaller at every level so the 25% bigger merged Triple Mortar stands out).
// Shake Collector (v0.14): 0.58 with TIER_GROWTH 0.04, so Level 1 is small (about 50% of its plot wide) and Level 10
// (about 73%) stays well inside the plot's rim (92% of the footprint). Shake Storage: 0.72 (its Level 11-12 tank about 71%).
// Village Bell (v0.16): every picture fills its canvas (its round base the full width), so its width is set per picture
// instead (PLOT_SHARE_BY_TIER.bell: the share of its 2 x 2 plot's width, by art tier: the ruin, then pictures 1-5, each
// for 2 of its 10 levels since v0.16.1). v0.16.1 (Brady: no level may cover its plot's edge): 0.60-0.62, down from
// 0.74-0.85 (BELL_SCALE 0.86, 4% per level). Measured from the pictures' ground outlines (the lowest pixel in each
// column): picture 5's (its red carpet) fits the plot's 92% rim up to 0.625 wide, pictures 1-4 up to 0.67-0.73.
export const PLOT_SHARE_BY_TIER = { bell: [0.6, 0.6, 0.605, 0.61, 0.615, 0.62] };
const SPRITE_SCALE = { boomerang: 0.59, shakeCollector: 0.58, shakeStorage: 0.72, mortar: 0.585, cannon: 0.63, firework: 0.52, catapult: 0.66, spear: 0.66, sniper: 0.54, multiTurret: 0.62, ksi: 0.62, flock: 0.9, mousetrap: 1.1, ra: 0.40, rvlab: 0.77, dj: 0.77, altar: 0.66, queenAltar: 0.66, mageAltar: 0.78, caseoAltar: 0.66, fuelStation: 0.8 };

// Buildings grow as they level up: this share of their normal size at Level 1, up to LEVEL_SIZE.max at
// their top level (Level 10, or the type's own top level). They only grow on upgrades that keep the same
// picture (the new picture already looks bigger), so with art every 2 levels: Level 2, 4, 6 ... grow and
// Level 3, 5, 7 ... keep the size they had.
export const LEVEL_SIZE = { min: 0.855, max: 0.99, maxLevel: 10 }; // 10% under the old 0.95 / 1.1

/** How many levels from 2 up to `level` keep the previous level's picture (the levels that grow). */
function growthSteps(level, type = null) {
  let n = 0;
  for (let l = 2; l <= level; l++) if (artTier(l, type) === artTier(l - 1, type)) n++;
  return n;
}

/** Size multiplier for a building level: equal steps on the levels that don't change picture. */
export function levelSizeFactor(level, topLevel = LEVEL_SIZE.maxLevel, type = null) {
  const top = Math.max(1, topLevel);
  const total = growthSteps(top, type);
  const t = total ? growthSteps(Math.max(1, Math.min(top, level)), type) / total : 0;
  return LEVEL_SIZE.min + (LEVEL_SIZE.max - LEVEL_SIZE.min) * t;
}

// Pictures drawn in different shapes: each picture is drawn at the same width, so a later picture that's squatter
// than the one before would make a higher level look smaller (the KSI Tower's Level 7-8 and 9-10 art are squatter
// than its Level 5-6). For these types every picture is sized so the building stands TIER_GROWTH taller per picture
// than Level 1's (on top of LEVEL_SIZE's growth between pictures).
export const TIER_GROWTH = { ksi: 0.04, ra: 0.03, shakeCollector: 0.04, sniper: 0.05, boomerang: 0.04 }; // (Tower of Rah, v0.10.2: see SPRITE_SCALE.ra; v0.14: the Shake Collector's pictures get squatter, 1.18 -> 1.09 tall per wide)

/** Size multiplier for the picture a sprite shows (1 unless its type is in TIER_GROWTH and its art is loaded). */
export function tierSizeFactor(sprite, type) {
  const grow = type && TIER_GROWTH[type];
  if (!grow || !sprite.scene) return 1;
  const m = /_lv(\d+)$/.exec(sprite.texture.key);
  const first = buildingLevelKey(type, 1), textures = sprite.scene.textures;
  if (!m || sprite.texture.key !== buildingLevelKey(type, Number(m[1])) || !textures.exists(first)) return 1;
  const f1 = textures.getFrame(first), f = sprite.frame;
  return ((f1.height / f1.width) * (1 + grow) ** (Number(m[1]) - 1)) / (f.height / f.width);
}

/** The building's top level, for size growth (10 unless the type has fewer levels). */
function topLevelOf(type) {
  return type && BUILDING_TYPES.includes(type) ? maxLevel(type) : LEVEL_SIZE.maxLevel;
}

// Flat pads whose picture shows thick sides: the share of the picture's height (from its bottom) where its
// side corners meet the ground. That point goes on the footprint's center, so the pad sits flush with its
// tiles instead of floating above them. (The Brisket King's altar: about 0.44 in all 5 pictures.)
const GROUND_SHARE = { altar: 0.44, queenAltar: 0.45, mageAltar: 0.21, caseoAltar: 0.45 }; // (the Hatsune Queen's: about 0.45; the Locklair Mage's pedestal meets the ground about 21% up his pictures)

export function spriteScale(type) {
  return SPRITE_SCALE[type] ?? DEFAULT_SPRITE_SCALE;
}

/**
 * How a hero's altar picture (a GROUND_SHARE type) stands on a showcase tile, like on its plot in the village (the
 * upgrade window's grass tile, PurchasePreview.drawShowcase; v0.15.4): `width`, its width as a share of the tile's
 * (spriteScale times the level's growth), and `ground`, the share of its height from its bottom that goes on the tile's
 * center. null for every other type (their pictures are fitted to the window).
 */
// The hero who stands on each altar in the showcase pictures (v0.18, Brady); the Locklair Mage's statue is the hero.
export const ALTAR_HERO = HERO_PICS; // (v0.19.10: src/heroList.js)

export function showcaseFooting(type, level) {
  const ground = GROUND_SHARE[type];
  if (ground === undefined) return null;
  return { ground, width: spriteScale(type) * levelSizeFactor(level, topLevelOf(type), type), hero: ALTAR_HERO[type] || null };
}

/**
 * How a building level's picture is sized in the menus (v0.23, Brady: every building grows with its level in every menu,
 * the same way as in the village). Returns { topKey, share }: the menus fit the top level's picture (topKey) to their box,
 * and draw this level `share` as wide as that, its width on the map as a share of the top level's (plotWidthShare times
 * the picture's TIER_GROWTH, as placeBuildingSprite draws it). `key`: a level picture (bld_<type>_lv<n>, any facing or
 * fill suffix); `level`: the building's level when known, else the last level that picture covers. null for anything
 * else (merged pictures, walls, a hero's altar), when the top level's picture isn't loaded, or at the top level itself.
 */
export function menuSizing(scene, key, level = null) {
  const m = /^bld_([A-Za-z]+)_lv(\d+)(_.+)?$/.exec(key || '');
  if (!m || !scene || !scene.textures) return null;
  const type = m[1], tier = Number(m[2]), suffix = m[3] || '';
  if (type === 'wall' || !BUILDING_TYPES.includes(type) || GROUND_SHARE[type] !== undefined) return null;
  const top = topLevelOf(type), topTier = artTier(top, type);
  let lv = level;
  if (!lv) for (let l = 1; l <= top; l++) if (artTier(l, type) === tier) lv = l;
  if (!lv || lv >= top) return null;
  const keyOf = (t) => (scene.textures.exists(`bld_${type}_lv${t}${suffix}`) ? `bld_${type}_lv${t}${suffix}` : buildingLevelKey(type, t));
  const topKey = keyOf(topTier);
  if (!scene.textures.exists(topKey) || !scene.textures.exists(key)) return null;
  // A TIER_GROWTH type's pictures are drawn Level 1's shape grown by the picture, so wider or narrower than plain.
  const grow = TIER_GROWTH[type], first = keyOf(1);
  const ratio = (k) => { const f = scene.textures.getFrame(k); return f.height / f.width; };
  const tierMult = (k, t) => (grow && scene.textures.exists(first) ? (ratio(first) * (1 + grow) ** (t - 1)) / ratio(k) : 1);
  const share = (plotWidthShare(type, lv) * tierMult(key, tier)) / (plotWidthShare(type, top) * tierMult(topKey, topTier));
  return { topKey, share: Math.min(1, share) };
}

/** How wide a building's picture is drawn, as a share of its footprint's width, at `level` (as placeBuildingSprite). */
export function plotWidthShare(type, level) {
  const byTier = PLOT_SHARE_BY_TIER[type];
  if (byTier) return byTier[Math.max(0, Math.min(byTier.length - 1, artTier(level, type)))];
  return spriteScale(type) * levelSizeFactor(level, topLevelOf(type), type);
}

/**
 * Size a building sprite to its footprint (times spriteScale) and stand it on the ground.
 * The shrunken art's base stays centered in the footprint: its front corner sits between the
 * footprint's center and front corner. Returns that base point (bottom-center of the sprite).
 */
export function placeBuildingSprite(sprite, col, row, size, type = null, level = 1) {
  const k = plotWidthShare(type, level) * tierSizeFactor(sprite, type);
  const center = gridToScreen(col + size / 2, row + size / 2);
  const front = gridToScreen(col + size, row + size);
  const f = Math.min(1, k); // art wider than its footprint still stands inside it, not past the front corner
  const w = size * MAP.tileWidth * k;
  const frame = sprite.frame;
  sprite.setDisplaySize(w, (w * frame.height) / frame.width);
  const ground = type ? GROUND_SHARE[type] : undefined;
  const base = ground !== undefined
    ? { x: center.x, y: center.y + sprite.displayHeight * ground }
    : { x: center.x + (front.x - center.x) * f, y: center.y + (front.y - center.y) * f };
  // v0.18: a base flatter or off center (the RV Lab's slab) is lifted until every column of it is on the plot (not the
  // Mousetrap, a flat trap drawn wider than its tile on purpose: spriteScale over 1).
  if (ground === undefined && spriteScale(type) <= 1) base.y = fitBottom(sprite.texture.key, w, center.y, (size * MAP.tileWidth * PLOT_RIM) / 2, base.y, true);
  sprite.setPosition(base.x, base.y);
  sprite.setDepth(col + row + 2 * size);
  return base;
}

/** Is the world point on a visible pixel of a bottom-center-origin sprite? */
export function spriteHit(scene, s, wx, wy) {
  const left = s.x - s.displayWidth / 2, topY = s.y - s.displayHeight;
  if (wx < left || wx > left + s.displayWidth || wy < topY || wy > s.y) return false;
  const px = Math.floor(((wx - left) / s.displayWidth) * s.frame.width);
  const py = Math.floor(((wy - topY) / s.displayHeight) * s.frame.height);
  const alpha = scene.textures.getPixelAlpha(px, py, s.texture.key, s.frame.name);
  return alpha === null || alpha === undefined ? true : alpha > 40;
}

// Click feedback: squash-and-spring on the building, gold rings rippling out on the ground.
export const POP_SQUASH = { x: 1.12, y: 0.8 };
export const POP_SQUASH_MS = 110;
export const POP_SPRING_MS = 420;
const RING_COLOR = 0xffd84a;
const RING_DEPTH = -4400; // on the ground, under the building

/** Gold rings rippling out from a footprint rectangle (click feedback). */
export function footprintRipple(scene, col, row, w, h) {
  const c = gridToScreen(col + w / 2, row + h / 2);
  const corner = (x, y) => { const p = gridToScreen(x, y); return { x: p.x - c.x, y: p.y - c.y }; };
  const diamond = [corner(col, row), corner(col + w, row), corner(col + w, row + h), corner(col, row + h)];
  [0, 120].forEach((delay, i) => {
    const g = scene.add.graphics().setDepth(RING_DEPTH).setPosition(c.x, c.y).setScale(0.8).setAlpha(0);
    g.lineStyle(i === 0 ? 4 : 3, RING_COLOR, 1).strokePoints(diamond, true);
    g.fillStyle(RING_COLOR, i === 0 ? 0.18 : 0).fillPoints(diamond, true);
    scene.tweens.add({
      targets: g, scale: 1.5, alpha: { from: 0.95, to: 0 }, delay, duration: 520, ease: 'Cubic.easeOut',
      onComplete: () => g.destroy()
    });
  });
}

/** Squash-and-spring tween on a view's bx/by multipliers. */
export function startPop(scene, view) {
  if (view.popTween) view.popTween.stop();
  view.bx = 1;
  view.by = 1;
  view.popTween = scene.tweens.chain({
    targets: view,
    tweens: [
      { bx: POP_SQUASH.x, by: POP_SQUASH.y, duration: POP_SQUASH_MS, ease: 'Quad.easeOut' },
      { bx: 1, by: 1, duration: POP_SPRING_MS, ease: 'Back.easeOut' }
    ]
  });
}

export class BuildingView {
  constructor(scene, b) {
    this.scene = scene;
    this.id = b.id;
    this.key = null;
    this.sprite = scene.add.image(0, 0, buildingKey(b.type)).setOrigin(0.5, 1);
    // One label chip over the building: a level badge plus its five ability-tier pips (once it has any). While
    // the building is damaged, the health bar carries the level and the pips sit beside it on the same row.
    this.chipGfx = scene.add.graphics();
    this.chipText = scene.add.text(0, 0, '', textStyle(13)).setOrigin(0.5);
    this.badge = scene.add.container(0, 0, [this.chipGfx, this.chipText]).setDepth(OVERLAY_DEPTH);
    this.chipKey = '';
    this.hpBar = new HealthBar(scene, { width: Math.max(48, b.size * 24), height: 12, depth: OVERLAY_DEPTH, color: HP_TEAM.player, badge: true, badgeStyle: b.type === 'mageAltar' ? 'crown' : 'circle' }); // (the Locklair Mage: a hero's crown with his level)

    // A mine's coin, or (v0.14) a Shake Collector's Shake, bobbing over it once there's something to collect.
    const readyIcon = b.type === 'mine' ? TEX.coin : b.type === 'shakeCollector' ? TEX.researchPoint : null;
    this.coin = readyIcon && scene.textures.exists(readyIcon) ? scene.add.image(0, 0, readyIcon).setDepth(OVERLAY_DEPTH + 1).setVisible(false) : null;
    // DJ Babyface: its hype meter (during waves, or while charged) and a bobbing "DROP!" once it's full.
    this.hypeGfx = b.type === 'dj' ? scene.add.graphics().setDepth(OVERLAY_DEPTH) : null;
    // (the beat-ready icon, or a "DROP!" label if its art is missing)
    this.hypeReady = b.type !== 'dj' ? null : scene.textures.exists(TEX.beatReady)
      ? scene.add.image(0, 0, TEX.beatReady).setDepth(OVERLAY_DEPTH + 1).setVisible(false)
      : scene.add.text(0, 0, '♪ DROP! ♪', textStyle(16, '#ffe2ff')).setOrigin(0.5).setDepth(OVERLAY_DEPTH + 1).setVisible(false);
    // RV Lab: a research book always bobbing over it, pulsing while there's research you can do (and
    // afford) right now (the RP token if the book art is missing).
    const readyKey = [TEX.researchReady, TEX.researchPoint].find((k) => scene.textures.exists(k));
    this.researchIcon = b.type === 'rvlab' && readyKey
      ? scene.add.image(0, 0, readyKey).setDepth(OVERLAY_DEPTH + 1).setVisible(false) : null;
    this.researchCheckAt = 0;
    // The Village Bell (v0.16): its ready icon while Ring the Bell can be used, and a timer chip while the ring boost runs.
    if (b.type === 'bell') {
      this.bellReady = scene.textures.exists(TEX.bellReady) ? scene.add.image(0, 0, TEX.bellReady).setDepth(OVERLAY_DEPTH + 1).setVisible(false) : null;
      this.bellChip = scene.add.graphics().setDepth(OVERLAY_DEPTH + 1).setVisible(false);
      this.bellChipText = scene.add.text(0, 0, '', textStyle(12, '#fff1c8')).setOrigin(0.5).setDepth(OVERLAY_DEPTH + 2).setVisible(false);
      this.swingStart = 0; this.swingUntil = 0;
    }
    // F.L.O.C.K Tower silenced by John Pork's call: a red "no signal" badge over it (drawn, no art needed).
    this.silencedGfx = b.type === 'flock' ? scene.add.graphics().setDepth(OVERLAY_DEPTH + 1).setVisible(false) : null;
    this.researchReady = false;
    this.flashUntil = 0;
    this.light = scene.add.image(0, 0, TEX.light).setBlendMode(LIGHT_BLEND).setDepth(LIGHT_DEPTH)
      .setTint(LIGHT_COLORS[b.type] || 0xffa23c).setVisible(false);
    this.flickerPhase = Math.random() * Math.PI * 2;
    this.bx = 1; // click bounce multipliers (tweened by pop())
    this.by = 1;
    this.popTween = null;
    this.baseAlpha = 1; // setAlpha (swap / move previews) ...
    this.fade = 1;      // ... times setFade (see-through while in front of the hovered building)
    this.sync(b, 0);
  }

  sync(b, time) {
    // Roll a rubble variant once each time the building is destroyed; clear it when it's repaired.
    if (b.destroyed && this.rubbleRoll === undefined) this.rubbleRoll = Math.random();
    if (!b.destroyed) this.rubbleRoll = undefined;
    const key = this.variantKey(b, buildingPictureKey(this.scene, b, this.rubbleRoll), time); // (a merged one's own art)
    if (key !== this.key) {
      this.sprite.setTexture(key);
      this.key = key;
    }
    // A picture that mirrors to face its target (CONFIG.defenses[type].mirrorToward, CONFIG.merges[type].art.mirrorToward),
    // turning to the side the enemy is on. No building uses it since v0.23.3 (Brady: the Sniper Tower and Railgun Spire
    // keep one picture, so their barrels and the shots' muzzle points stay put).
    const mirror = !b.destroyed && (key === mergedArtKey(this.scene, b) ? !!mergedConfigOf(b).art.mirrorToward : !!typeConfig(b.type).mirrorToward);
    if (mirror) {
      const t = aimTarget(this.scene.gs, b);
      if (t) this.mirrored = gridToScreen(t.x, t.y).x < gridToScreen(b.col + fpW(b) / 2, b.row + fpH(b) / 2).x;
      this.sprite.setFlipX(!!this.mirrored);
    } else if (this.sprite.flipX) this.sprite.setFlipX(false);
    this.b = b;
    let front = placeBuildingSprite(this.sprite, b.col, b.row, b.size, b.type, b.level);
    // A merged defense: its own picture at its size, or the max-level picture drawn bigger (standing on the same spot).
    const mergeK = mergedSizeFactor(this.scene, b);
    if (mergeK !== 1) this.sprite.setScale(this.sprite.scaleX * mergeK, this.sprite.scaleY * mergeK);
    const merged = !!mergedConfigOf(b) && !b.destroyed;
    const standIn = merged && isMergedStandIn(this.scene, b);
    // A merged picture with a ground share (CONFIG.merges[type].art.ground, like GROUND_SHARE for the altars): the share of
    // its height, from its bottom, where its base's side corners meet the ground. That point goes on the footprint's center,
    // so a base that's widest well above the picture's bottom (the KSI Frost Fortress's round ice mound) stands centered on
    // its tile instead of being pushed back by its own size (v0.8.12).
    const ground = merged && !standIn ? mergedConfigOf(b).art && mergedConfigOf(b).art.ground : undefined;
    if (typeof ground === 'number') {
      const c = gridToScreen(b.col + b.size / 2, b.row + b.size / 2);
      front = { x: c.x, y: c.y + this.sprite.displayHeight * ground };
      this.sprite.setPosition(front.x, front.y);
    } else if (mergeK !== 1) {
      // Drawn bigger than its level's picture: lifted again for its new width if its base would cross the plot's rim.
      const c = gridToScreen(b.col + b.size / 2, b.row + b.size / 2);
      front = { x: front.x, y: fitBottom(this.sprite.texture.key, this.sprite.displayWidth, c.y, (b.size * MAP.tileWidth * PLOT_RIM) / 2, front.y, true) };
      this.sprite.setPosition(front.x, front.y);
    }
    if (b.destroyed && FLAT_RUBBLE[b.type] && key === buildingDestroyedKey(b.type)) {
      // A flat pile: centered on the footprint, nearly as wide as it (depth stays the building's).
      const c = gridToScreen(b.col + b.size / 2, b.row + b.size / 2);
      const w = b.size * MAP.tileWidth * FLAT_RUBBLE[b.type];
      this.sprite.setOrigin(0.5, 0.55).setDisplaySize(w, (w * this.sprite.frame.height) / this.sprite.frame.width).setPosition(c.x, c.y);
      front = { x: c.x, y: c.y + this.sprite.displayHeight * 0.45 };
    } else this.sprite.setOrigin(0.5, 1);
    // Rubble is a low pile that enemies, gnomes and the hero walk across (a destroyed building is open ground):
    // drawn from its footprint's back corner, so anyone standing on it or in front of it draws on top (v0.6.3;
    // at the standing building's front-corner depth, enemies crossing it vanished under the picture).
    if (b.destroyed && !STANDS_WHEN_DESTROYED.has(b.type)) this.sprite.setDepth(b.col + b.row - 0.01);
    const top = front.y - this.sprite.displayHeight;
    // Click bounce (bottom origin, so it squashes into the ground and springs up).
    if (this.bx !== 1 || this.by !== 1) this.sprite.setScale(this.sprite.scaleX * this.bx, this.sprite.scaleY * this.by);

    const max = maxHp(b);
    // Labels only when they're wanted (hovered, selected, or edit mode), so a full village stays readable. The
    // health bar shows whenever the building is damaged (with the level on its left end).
    const labels = this.scene.showLabels ? this.scene.showLabels(b.id) : true;
    // (The Locklair Mage is a hero: his crown health bar always shows, like the other heroes'.)
    const damaged = !b.destroyed && (b.hp < max || b.type === 'mageAltar');
    const picks = b.destroyed ? [] : picksOf(b);
    // Every building with a perk tree shows its 5-slot perk bar (empty until perks are researched), except where the
    // scene hides it (GameScene.showPips: not in edit mode). Then pipsW is 0 and the chip is sized as the badge alone.
    const pipsOn = this.scene.showPips ? this.scene.showPips(b.id) : true;
    const hasPips = !b.destroyed && pipsOn && hasAbilities(b.type);
    // A merged defense adds its Mastery stars (one per tier) to the perk bar, in its Mastery path's color (v0.19).
    const mTiers = merged && hasPips ? masteryTierCount(b.type) : 0;
    const mHave = mTiers && this.scene.gs ? masteryLevel(this.scene.gs, b.type) : 0;
    const mastery = mTiers ? { have: mHave, tiers: mTiers, path: mHave ? (b.masteryPath === 'b' ? 'b' : 'a') : null } : null;
    // One pip per tier of the type's tree (five on today's trees).
    this.pipN = maxTierOf(b.type) || MAX_TIER;
    const pipsW = hasPips ? PIP_GAP * this.pipN + 4 + (mastery ? MASTERY_SEP + STAR_GAP * mTiers : 0) : 0;
    const rowY = top - 12;
    // Merged: the gear sits left of the level badge, on the health bar or on the label chip, whichever shows.
    // (The health bar carries the gear only when the ring badge, which is the gear itself on a merged defense, is hidden.)
    const barGear = merged && !labels;
    if (barGear !== this.gearOn) { this.gearOn = barGear; this.hpBar.setGear(barGear ? MERGE_GEAR : null, GEAR_SIZE); this.chipKey = ''; }
    const od = !b.destroyed && b.overdrive > 0 ? b.overdrive : 0;
    if (b.type === 'mageAltar') {
      // The Locklair Mage (a hero): his crown health bar always shows. Labelled (v0.22.5, Brady: like the other heroes), the
      // ring badge stands left of it with his level and perk tiers, and the bar drops its crown (the badge has the level).
      if (labels && !b.destroyed) {
        const outer = this.ringOuter(hasPips), barW = this.hpBar.width, gap = 4, left = front.x - (outer * 2 + gap + barW) / 2;
        const y = rowY - outer + 8, bx = left + outer * 2 + gap + barW / 2;
        this.drawRing(b.level, picks, hasPips, false, null, od);
        this.badge.setVisible(true).setPosition(left + outer, y);
        this.hpBar.draw(bx, y - this.hpBar.height / 2, b.hp / max, true, false);
        this.heroBarAt = { x: bx, y: y - this.hpBar.height / 2 };
      } else {
        this.drawHeroBar(b, front.x, rowY, max, picks, false);
        this.heroBarAt = { x: front.x, y: rowY - this.hpBar.height / 2 }; // (MageFx stands his Aegis-ready icon over it)
      }
    } else {
      // Labelled: the ring badge over the building, and while it's damaged the health bar right of it (without its own
      // level). Not labelled: the health bar alone while damaged, with the level (and gear) on its left end.
      const outer = this.ringOuter(hasPips);
      const badgeY = rowY - outer + 8;
      if (labels) this.drawRing(b.level, picks, hasPips, merged, mastery, od);
      this.badge.setVisible(labels);
      // Bars beside the badge, like a unit frame (v0.22.3, Brady): the health bar while damaged and a meter (DJ Babyface's
      // hype, the Village Bell's ring timer while it rings), one over the other when both show, left-aligned, the pair
      // centered on the badge's middle.
      const gs0 = this.scene.gs;
      const bellOn = b.type === 'bell' && !b.destroyed && !!gs0 && !!gs0.ringBell && isBellRinging(gs0);
      const meter = !b.destroyed && (!!this.hypeGfx || bellOn);
      const meterW = this.hypeGfx ? this.hpBar.width : BELL_METER.w, meterH = this.hypeGfx ? HYPE_H : BELL_METER.h;
      this.meterAt = null;
      if (labels && (damaged || meter)) {
        const hpW = this.hpBar.width, barW = Math.max(damaged ? hpW : 0, meter ? meterW : 0), gap = 4;
        const left = front.x - (outer * 2 + gap + barW) / 2, barLeft = left + outer * 2 + gap;
        const both = damaged && meter, hpH = this.hpBar.height;
        this.badge.setPosition(left + outer, badgeY);
        this.hpBar.draw(barLeft + hpW / 2, badgeY - hpH / 2 - (both ? meterH / 2 + 1 : 0), damaged ? b.hp / max : 1, damaged, false);
        if (meter) this.meterAt = { x: barLeft + meterW / 2, y: badgeY + (both ? hpH / 2 + 1 : 0), w: meterW };
      } else {
        this.badge.setPosition(front.x, badgeY);
        this.hpBar.draw(front.x, rowY, damaged ? b.hp / max : 1, damaged, b.level);
      }
    }

    this.drawMergeGlow(standIn, time);
    this.drawSpinGlow(b, time);
    this.drawOverdriveFocus(b, front.x, rowY, time);

    if (this.researchIcon) {
      // Re-checked a few times a second (it looks through every defense's paths).
      if (time >= this.researchCheckAt) {
        this.researchCheckAt = time + 250;
        this.researchReady = !b.destroyed && !!this.scene.gs && canResearchSomething(this.scene.gs);
      }
      // Always over a standing RV Lab; it also pulses while there's research you can do right now.
      this.researchIcon.setVisible(!b.destroyed);
      if (!b.destroyed) {
        const base = 40 / this.researchIcon.frame.height;
        this.researchIcon.setScale(base * (this.researchReady ? 1.1 + 0.12 * Math.sin(time * 0.008) : 1));
        this.researchIcon.setPosition(front.x, top - 46 - ICON_LIFT + Math.sin(time * 0.004) * 4);
      }
    }

    if (this.hypeGfx) this.drawHype(b, front.x, top - 12, time, damaged, labels);
    if (b.type === 'bell') this.drawBellIcons(b, front.x, top, time, damaged, labels);
    if (this.silencedGfx) this.drawSilenced(b, front.x, top - 36 - ICON_LIFT, time);
    if (b.stunT > 0 || this.stunGfx) this.drawStun(b, front.x, top + 24, time);
    if (b.dazzleT > 0 || this.dazzleGfx) this.drawDazzle(b, front.x, top + 24, time);
    this.drawMarks(b, front.x, front.y, top, time);

    if (this.coin) {
      const shake = b.type === 'shakeCollector';
      const ready = shake ? collectorShowsIcon(b) : mineShowsCoin(b);
      const show = ready && !isWaveActive(this.scene.gs); // no collecting while a wave attacks
      this.coin.setVisible(show);
      if (show) {
        const base = shake ? 34 / this.coin.frame.height : 28 / this.coin.frame.width; // (the Shake is a tall cup)
        const full = (shake ? collectorFill(b) : mineFill(b)) >= 1; // full: it pulses
        const pulse = full ? 1.25 + 0.2 * Math.sin(time * 0.009) : 1;
        this.coin.setScale(base * pulse);
        this.coin.setPosition(front.x, top - 44 - ICON_LIFT + Math.sin(time * 0.004) * 4);
      }
    }

    if (this.flashUntil && time > this.flashUntil) this.flashUntil = 0;
    // Ground light pool, only once it's dark (fading in from there) and gently flickering.
    const night = darkness(this.scene.night || 0);
    const fx = topEffect(buildingEffects(b, { defense: !!CONFIG.defenses[b.type], damaged: b.hp < maxHp(b), boosted: this.bellBoosted(b) }));
    this.drawFx(fx, time);
    if (!this.flashUntil) {
      const moon = this.scene.ambientTint ?? 0xffffff;
      if (b.sprung) this.sprite.setTint(0x7a7a7a); // a sprung trap looks spent until it resets
      else if (b.destroyed && STANDS_WHEN_DESTROYED.has(b.type)) this.sprite.setTint(0x7c7c8e); // the Locklair Mage knocked out: a grey statue
      // A copy you can merge with (picking the second building, GameScene.beginMergePick): a pulsing green glow (v0.16; gold before).
      else if (this.scene.mergeTargets && this.scene.mergeTargets.has(b.id)) this.sprite.setTint(mergePulseTint(time));
      // Effects (v0.16.0, src/effectColors.js): one color per effect, the highest in priority shows, blended at
      // most 55% toward it: stunned yellow (its stars stay), Arcane Aegis white flashes (drawFx), hidden cocoa
      // (see-through below), heal green while it heals, Frigo's chill, silenced grey (its badge stays), rage purple,
      // Drop the Beat pink.
      else if (fx && fx !== 'invincible') this.sprite.setTint(effectTint(fx, { ambient: moon, strength: 0.8 + 0.2 * Math.sin(time * (fx === 'haste' ? 0.02 : 0.01)) }));
      // In range of the selected DJ Babyface: a soft purple glow, gently pulsing, so it's clear what it reaches.
      else if (this.scene.djAffected && this.scene.djAffected.has(b.id)) {
        // (the Locklair Mage selected: the buildings his Arcane Aegis covers, in gold: scene.affectedTint)
        const k = 0.5 + 0.5 * Math.sin(time * 0.005), [c1, c2] = this.scene.affectedTint || [0xd2a6ff, 0xb886ff];
        this.sprite.setTint(lerpColor(c1, c2, k));
      }
      else if (night > 0 && !b.destroyed) {
        // Lit by its own light pool: a warm, bright base easing up to softer moonlight at the top, so
        // buildings glow like the ground around them instead of sitting dark in it.
        const top = lerpColor(moon, BUILDING_LIT_TOP, night);
        const bottom = lerpColor(moon, lerpColor(0xffffff, LIGHT_COLORS[b.type] || 0xffa23c, BUILDING_LIT_WARMTH), night);
        this.sprite.setTint(top, top, bottom, bottom);
      } else this.sprite.setTint(standIn ? lerpColor(moon, 0xffd27a, 0.28) : moon); // moonlit at night (rubble has no light); a merged stand-in: golden
    }
    // Invisibility spell: see-through while it lasts (enemies can't see it either), with its cocoa shimmer above.
    this.sprite.setAlpha(this.baseAlpha * this.fade * (b.spellInvisT > 0 && !b.destroyed ? 0.4 + 0.08 * Math.sin(time * 0.01) : 1));
    const lit = night > 0.01 && !b.destroyed;
    this.light.setVisible(lit);
    if (lit) {
      const c = gridToScreen(b.col + b.size / 2, b.row + b.size / 2);
      const w = b.size * MAP.tileWidth * LIGHT_SPREAD;
      const flicker = 0.9 + 0.06 * Math.sin(time * 0.007 + this.flickerPhase) + 0.04 * Math.sin(time * 0.019 + this.flickerPhase * 2);
      this.light.setPosition(c.x, c.y).setDisplaySize(w, w / 2).setAlpha(night * LIGHT_ALPHA * flicker);
    }
  }

  /**
   * The label chip, drawn from its left-middle (the container's position): a glossy level badge (when `level`
   * is given) and the ability pips, one diamond per tier colored by the path it has (A orange, B blue, C green;
   * empty for tiers it doesn't have yet; all empty before any research), on one dark pill. `pips` false: just
   * the level badge (buildings without a perk tree). Redrawn only on change.
   */
  /**
   * The Locklair Mage's labels (v0.12.2): his crown health bar where any building's health bar goes (centered at x on
   * rowY), and, while he's hovered or selected, the usual perk bar (the dark pill with its 5 pips) right under it.
   * Knocked out: neither.
   */
  drawHeroBar(b, x, rowY, max, picks, pips) {
    const barH = this.hpBar.height;
    this.hpBar.draw(x, rowY - barH / 2, b.destroyed ? 0 : b.hp / max, !b.destroyed, b.level);
    const show = pips && !b.destroyed;
    this.badge.setVisible(show);
    if (!show) return;
    this.pipN = maxTierOf(b.type) || MAX_TIER;
    const w = PIP_GAP * this.pipN + 4;
    this.badge.setPosition(x - w / 2, rowY + barH / 2 + PIP_R + 6);
    this.drawChip(picks, null, true);
  }

  /** How far the ring badge reaches from its center: the level badge, its perk ring and a merged one's Mastery ring. */
  ringOuter(pips) {
    return (pips ? PERK_RING.r + PERK_RING.w / 2 : RING_R) + 2;
  }

  /**
   * The ring badge (v0.22.3), drawn around the container's position: a dark disc, the perk ring (one arc per tier from
   * the top, clockwise: its path's color once researched, dark before), a merged defense's Mastery ring outside it (gold
   * path A, emerald B, grey before any), the level in the middle on the blue badge, or on the merge gear for a merged
   * one, and an Overdrive level as a blue "+N" tab at the bottom. Redrawn only on change.
   */
  drawRing(level, picks, pips, merged, mastery, overdrive) {
    const n = this.pipN || MAX_TIER;
    const key = `ring|${picks.join('')}|${n}|${level}|${pips}|${merged}|${mastery ? `${mastery.have}/${mastery.tiers}${mastery.path || ''}` : ''}|${overdrive}`;
    if (key === this.chipKey) return;
    this.chipKey = key;
    const g = this.chipGfx, sc = this.scene;
    g.clear();
    const outer = this.ringOuter(pips);
    g.fillStyle(0x000000, 0.5).fillCircle(0, 0, outer);
    if (overdrive) {
      // The Overdrive halo: a soft glow and a bright rim in the Overdrive blue, just outside the rings.
      g.lineStyle(6, OVERDRIVE_GLOW, 0.25).strokeCircle(0, 0, outer + 1);
      g.lineStyle(2, OVERDRIVE_GLOW, 1).strokeCircle(0, 0, outer);
    }
    const arcs = (ring, count, colorOf, empty) => {
      const step = (Math.PI * 2) / count;
      for (let k = 0; k < count; k++) {
        const a0 = -Math.PI / 2 + k * step + RING_GAP / 2, a1 = a0 + step - RING_GAP, c = colorOf(k);
        g.lineStyle(ring.w, c ?? empty, c == null ? 0.85 : 1);
        g.beginPath(); g.arc(0, 0, ring.r, a0, a1, false); g.strokePath();
      }
    };
    // The Mastery ring in the perk ring's place once the path is finished (or a village kept Mastery tiers from before).
    const showMastery = pips && mastery && (picks.length >= n || mastery.have > 0);
    if (showMastery) {
      const color = mastery.path ? MASTERY_COLORS[mastery.path] : null;
      arcs(PERK_RING, mastery.tiers, (k) => (k < mastery.have ? color : null), 0x4a4a4a);
    } else if (pips) arcs(PERK_RING, n, (k) => (picks[k] ? PATH_COLORS[picks[k]] : null), 0x4a4a4a);
    // The middle: the Overdrive icon once it has Overdrive levels (v0.22.5, Brady), else the merge gear (a merged defense)
    // or the blue badge, the level on it.
    const odIcon = !!overdrive && sc.textures.exists(TEX.overdrive);
    if (odIcon && !this.chipOd) {
      this.chipOdGlow = sc.add.graphics().setBlendMode('ADD');
      this.chipOdGlow.fillStyle(OVERDRIVE_GLOW, 1).fillCircle(0, 0, RING_R + 4);
      this.chipOd = sc.add.image(0, 0, TEX.overdrive);
      this.badge.addAt(this.chipOdGlow, 1);
      this.badge.addAt(this.chipOd, 2);
      this.chipOdPulse = sc.tweens.add({ targets: this.chipOdGlow, alpha: { from: 0.15, to: 0.55 }, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    if (this.chipOd) {
      this.chipOd.setVisible(odIcon).setScale((RING_R * 2 + 6) / Math.max(this.chipOd.frame.width, this.chipOd.frame.height));
      this.chipOdGlow.setVisible(odIcon);
    }
    const gear = merged && !odIcon && sc.textures.exists(MERGE_GEAR);
    if (gear && !this.chipGear) { this.chipGear = sc.add.image(0, 0, MERGE_GEAR); this.badge.addAt(this.chipGear, 1); }
    if (this.chipGear) this.chipGear.setVisible(gear).setPosition(0, 0).setScale(gear ? (RING_R * 2 + (showMastery && picks[0] ? 1 : 6)) / Math.max(this.chipGear.frame.width, this.chipGear.frame.height) : 1); // (a little smaller inside the path rim)
    if (!gear && !odIcon) drawGlossy(g, -RING_R, -RING_R, RING_R * 2, RING_R * 2, COLORS.buttonBlue, { circle: true, lip: 2, shadow: true });
    // With the Mastery ring showing, the perk path it finished: a rim in the path's color just inside the ring.
    if (showMastery && picks[0]) g.lineStyle(2.5, PATH_COLORS[picks[0]], 1).strokeCircle(0, 0, PERK_RING.r - PERK_RING.w / 2 - 1.75);
    this.chipText.setText(String(level)).setPosition(0, -1).setVisible(true);
    // On the Overdrive icon the level glows electric blue (v0.22.5); otherwise the usual white.
    if (!this.chipTextStyle) this.chipTextStyle = { color: this.chipText.style.color, stroke: this.chipText.style.stroke, thick: this.chipText.style.strokeThickness };
    if (odIcon) this.chipText.setColor('#e8f7ff').setStroke('#0b3f8f', 4).setShadow(0, 0, '#4aa8ff', 8, true, true);
    else this.chipText.setColor(this.chipTextStyle.color).setStroke(this.chipTextStyle.stroke, this.chipTextStyle.thick).setShadow(0, 0, '#000000', 0, false, false);
    this.badge.bringToTop(this.chipText);
    // Overdrive: a pill on the ring's bottom edge, the Overdrive icon and its level.
    if (overdrive && !this.odBadge) {
      this.odBadgeGfx = sc.add.graphics();
      this.odBadge = sc.add.text(0, 0, '', textStyle(12, '#d6ecff')).setOrigin(0, 0.5);
      this.odBadgeIcon = sc.textures.exists(TEX.overdrive) ? sc.add.image(0, 0, TEX.overdrive) : null;
      this.badge.add([this.odBadgeGfx, this.odBadge, ...(this.odBadgeIcon ? [this.odBadgeIcon] : [])]);
    }
    if (this.odBadge) {
      this.odBadge.setVisible(!!overdrive);
      if (this.odBadgeIcon) this.odBadgeIcon.setVisible(!!overdrive);
      this.odBadgeGfx.clear();
      if (overdrive) {
        const S = 13, h = 17, y = outer + 2;
        this.odBadge.setText(String(overdrive));
        const iconW = this.odBadgeIcon ? S + 1 : 0, w = 10 + iconW + this.odBadge.width, x0 = -w / 2;
        this.odBadgeGfx.fillStyle(0x0d2a52, 1).fillRoundedRect(x0, y - h / 2, w, h, h / 2);
        this.odBadgeGfx.lineStyle(1.5, OVERDRIVE_GLOW, 1).strokeRoundedRect(x0, y - h / 2, w, h, h / 2);
        if (this.odBadgeIcon) this.odBadgeIcon.setScale(S / Math.max(this.odBadgeIcon.frame.width, this.odBadgeIcon.frame.height)).setPosition(x0 + 5 + S / 2, y);
        this.odBadge.setPosition(x0 + 5 + iconW, y - 0.5);
      }
    }
  }

  drawChip(picks, level, pips, gear = false, mastery = null) {
    const n = this.pipN || MAX_TIER;
    const key = `${picks.join('')}|${n}|${level}|${pips}|${gear}|${mastery ? `${mastery.have}/${mastery.tiers}${mastery.path || ''}` : ''}`;
    if (key === this.chipKey) return;
    this.chipKey = key;
    const g = this.chipGfx;
    g.clear();
    if (this.odBadge) { this.odBadge.setVisible(false); this.odBadgeGfx.clear(); if (this.odBadgeIcon) this.odBadgeIcon.setVisible(false); }
    // A merged defense's gear, just left of the level badge with a small gap, on a dark gold-rimmed disc (drawn below).
    const showGear = gear && level !== null && this.scene.textures.exists(MERGE_GEAR);
    if (showGear && !this.chipGear) { this.chipGear = this.scene.add.image(0, 0, MERGE_GEAR); this.badge.add(this.chipGear); }
    if (this.chipGear) {
      this.chipGear.setVisible(showGear);
      if (showGear) this.chipGear.setScale((GEAR_SIZE - 4) / Math.max(this.chipGear.frame.width, this.chipGear.frame.height)).setPosition(-GEAR_SIZE / 2 - GEAR_GAP, 0);
    }
    if (showGear) {
      const gx = -GEAR_SIZE / 2 - GEAR_GAP;
      g.fillStyle(0xffc83a, 0.3).fillCircle(gx, 0, GEAR_SIZE / 2 + 3);
      g.fillStyle(0x1d1812, 0.9).fillCircle(gx, 0, GEAR_SIZE / 2);
      g.lineStyle(2, 0xffc83a, 1).strokeCircle(gx, 0, GEAR_SIZE / 2);
    }
    const hasLevel = level !== null;
    const starsW = pips && mastery ? MASTERY_SEP + STAR_GAP * mastery.tiers : 0;
    const pipsW = pips ? PIP_GAP * n + 4 + starsW : 0;
    const w = (hasLevel ? CHIP_R * 2 : 0) + (hasLevel && pipsW ? 4 : 0) + pipsW;
    if (!w) return;
    g.fillStyle(0x000000, 0.45).fillRoundedRect(0, -PIP_R - 3, w, PIP_R * 2 + 6, PIP_R + 3);
    let x = 0;
    if (hasLevel) {
      drawGlossy(g, 0, -CHIP_R, CHIP_R * 2, CHIP_R * 2, COLORS.buttonBlue, { circle: true, lip: 2, shadow: true });
      this.chipText.setText(String(level)).setPosition(CHIP_R, -1).setVisible(true);
      x = CHIP_R * 2 + 4;
    } else {
      this.chipText.setVisible(false);
    }
    for (let k = 0; k < (pipsW ? n : 0); k++) {
      const cx = x + 2 + PIP_GAP / 2 + k * PIP_GAP;
      const pts = [{ x: cx, y: -PIP_R }, { x: cx + PIP_R, y: 0 }, { x: cx, y: PIP_R }, { x: cx - PIP_R, y: 0 }];
      if (picks[k]) g.fillStyle(PATH_COLORS[picks[k]], 1).fillPoints(pts, true);
      g.lineStyle(1.5, picks[k] ? 0xffffff : 0x8a8a8a, picks[k] ? 0.9 : 0.7).strokePoints(pts, true);
    }
    if (starsW) {
      // The Mastery stars, like the perk pips: a thin divider, then one star per tier, filled in its path's color once
      // researched (gold A, emerald B: MASTERY_COLORS), the ones left outlined in that color; grey before any Mastery.
      const color = mastery.path ? MASTERY_COLORS[mastery.path] : null;
      const sx = x + 2 + PIP_GAP * n + MASTERY_SEP / 2;
      g.lineStyle(1.5, color ?? MASTERY_COLORS.a, 0.8).lineBetween(sx, -PIP_R, sx, PIP_R);
      for (let k = 0; k < mastery.tiers; k++) {
        const cx = sx + MASTERY_SEP / 2 + STAR_GAP / 2 + k * STAR_GAP, own = k < mastery.have;
        const pts = [];
        for (let i = 0; i < 10; i++) {
          const r = i % 2 ? PIP_R * 0.45 : PIP_R + 1, a = -Math.PI / 2 + (i * Math.PI) / 5;
          pts.push({ x: cx + Math.cos(a) * r, y: Math.sin(a) * r });
        }
        if (own) g.fillStyle(color, 1).fillPoints(pts, true);
        g.lineStyle(1.2, own ? 0xffffff : color ?? STAR_EMPTY, own ? 0.9 : 0.7).strokePoints(pts, true);
      }
    }
  }

  /**
   * DJ Babyface's hype meter: a slim purple bar over the booth while a wave is on (or while it holds some
   * charge), and a bobbing "DROP!" once it's full and a wave is on (click the booth to drop the beat).
   */
  drawHype(b, x, rowY, time, damaged, labels) {
    // A bar in the health bar's look, in the DJ's purple (v0.22.3, Brady: the slim pill over the badge looked off).
    // Labelled: beside the ring badge (this.meterAt, set with the badge), under the health bar when that shows too.
    // Otherwise (a wave on, not hovered): over the building where the label row goes, above the health bar if it's
    // damaged. During waves it always shows; between waves only on hover / selection. Full in a wave: the beat-ready
    // icon takes its place.
    const g = this.hypeGfx;
    g.clear();
    const fill = b.destroyed ? 0 : hypeFill(b);
    const wave = !!this.scene.gs && isWaveActive(this.scene.gs);
    const show = !b.destroyed && (wave || labels);
    const ready = show && wave && fill >= 1;
    const at = labels && this.meterAt ? this.meterAt : { x, y: damaged ? rowY - HYPE_H - 6 : rowY, w: this.hpBar.width };
    this.hypeReady.setVisible(ready);
    if (ready) {
      const base = this.hypeReady.type === 'Image' ? 40 / this.hypeReady.frame.height : 1;
      // (Labelled: over the badge and its bars, centered on the pair; else where the bar would be.)
      const rx = labels && this.meterAt ? (this.badge.x + at.x) / 2 : at.x, ry = labels && this.meterAt ? this.badge.y - this.ringOuter(true) - 20 : at.y - 18;
      this.hypeReady.setPosition(rx, ry + Math.sin(time * 0.006) * 3).setScale(base * (1 + 0.06 * Math.sin(time * 0.012)));
      return;
    }
    if (!show) return;
    const w = at.w, h = HYPE_H, l = at.x - w / 2, t = at.y - h / 2, r = h / 2;
    g.fillStyle(0x000000, 0.3).fillRoundedRect(l + 1, t + 2, w, h, r);              // drop shadow
    g.fillStyle(COLORS.frame, 1).fillRoundedRect(l, t, w, h, r);                     // outline
    g.fillStyle(0x2a1838, 1).fillRoundedRect(l + 2, t + 2, w - 4, h - 4, r - 2);      // trough
    const fw = fill > 0 ? Math.max(h - 4, (w - 4) * Math.min(1, fill)) : 0;
    if (fw > 0) {
      g.fillStyle(0x8a3fc4, 1).fillRoundedRect(l + 2, t + 2, fw, h - 4, r - 2);      // underside
      g.fillStyle(0xc070ff, 1).fillRoundedRect(l + 2, t + 2, fw, h - 5, r - 2);
      if (fw > h) g.fillStyle(0xffffff, 0.4).fillRect(l + 2 + r, t + 3, fw - h, 1);   // shine
    }
  }

  /**
   * The Village Bell's icons (v0.16): ui_bell_ready bobbing over it while it can ring (like DJ Babyface's beat-ready and
   * the heroes' ready icons), and a small bronze chip with the ring boost and its time left while that runs.
   */
  drawBellIcons(b, x, top, time, damaged = false, labels = false) {
    const gs = this.scene.gs && this.scene.gs.ringBell ? this.scene.gs : null; // (a visited village's stand-in: neither icon)
    // v0.16.1: the ready icon stays in one spot above the level badge's row (hovered or not), like the Bitcoin Mine's coin.
    const rowY = top - 12 - ICON_LIFT; // over the level badge (v0.22.3: lifted over the ring badge)
    const ready = !!gs && !b.destroyed && checkRing(gs).ok && !this.scene.editMode;
    if (this.bellReady) {
      this.bellReady.setVisible(ready);
      if (ready) {
        const base = 38 / this.bellReady.frame.height;
        this.bellReady.setPosition(x, rowY - 31 + Math.sin(time * 0.006) * 3).setScale(base * (1 + 0.06 * Math.sin(time * 0.012)));
      }
    }
    // The ring timer (v0.22.3, Brady: in the meters' style): a bar in the health bar's look, bronze, draining as the boost
    // runs out, its boost and time left on it. Labelled: beside the badge (this.meterAt); else over the Bell where the
    // label row goes, above the health bar while it's damaged.
    const ringing = !!gs && isBellRinging(gs) && !b.destroyed;
    this.bellChip.setVisible(ringing);
    this.bellChipText.setVisible(ringing);
    if (!ringing) return;
    const st = bellStats(b), left = gs.bell.boostT;
    const label = `x${st.boost} · ${bellClock(left)}`;
    if (this.bellChipText.text !== label) this.bellChipText.setText(label);
    const H = BELL_METER.h, baseRow = top - 12;
    const at = labels && this.meterAt ? this.meterAt : { x, y: damaged ? baseRow - H - 6 : baseRow, w: BELL_METER.w };
    const w = at.w, l = at.x - w / 2, t = at.y - H / 2, r = H / 2, g = this.bellChip;
    g.clear();
    g.fillStyle(0x000000, 0.3).fillRoundedRect(l + 1, t + 2, w, H, r);               // drop shadow
    g.fillStyle(COLORS.frame, 1).fillRoundedRect(l, t, w, H, r);                      // outline
    g.fillStyle(0x3a2412, 1).fillRoundedRect(l + 2, t + 2, w - 4, H - 4, r - 2);       // trough
    const share = Math.max(0, Math.min(1, left / Math.max(1, st.seconds)));
    const fw = share > 0 ? Math.max(H - 4, (w - 4) * share) : 0;
    if (fw > 0) {
      g.fillStyle(0x9a5a1c, 1).fillRoundedRect(l + 2, t + 2, fw, H - 4, r - 2);       // underside
      g.fillStyle(0xd98a2e, 1).fillRoundedRect(l + 2, t + 2, fw, H - 6, r - 2);
      if (fw > H) g.fillStyle(0xffffff, 0.35).fillRect(l + 2 + r, t + 3, fw - H, 1);   // shine
    }
    this.bellChipText.setPosition(at.x, at.y - 0.5);
    const room = w - 10;
    this.bellChipText.setScale(Math.min(1, room / Math.max(1, this.bellChipText.width / (this.bellChipText.scaleX || 1))));
  }

  /** The bell swings (v0.16): its _swung picture and the plain one in turn, `rocks` times (3 for a ring, 1 for a pulse). */
  swing(time, rocks = 1) {
    this.swingStart = time;
    this.swingUntil = time + rocks * 2 * BELL_SWING_MS;
  }

  /**
   * Picture variants of a level's art: the Cannon in 4 facings (_dl / _dr / _ul / _ur), turned toward the enemy
   * it's shooting and keeping its last facing between waves (new ones face down-left); the Storage in 3 fills
   * (_fill1..3) by how full your gold is (below 1/3, from 1/3, from 2/3 of your max). Falls back to the plain
   * level picture when a variant isn't loaded.
   */
  variantKey(b, key, time = 0) {
    // A merged building with facing pictures (CONFIG.merges[type].art.facings): the Mega Cannon's four, turned toward
    // its target and looking around when idle like the Cannon; the Missile Silo's left / right, both turning at random when idle.
    const facings = !b.destroyed && key === mergedArtKey(this.scene, b) ? mergedConfigOf(b).art.facings : null;
    if (facings) {
      const options = Object.keys(facings);
      const gs = this.scene.gs;
      const t = aimTarget(gs, b);
      if (t) {
        const a = gridToScreen(b.col + fpW(b) / 2, b.row + fpH(b) / 2), p = gridToScreen(t.x, t.y);
        this.facing = facingToward(options, p.x - a.x, p.y - a.y, this.facing);
        this.lookAt = time + IDLE_TURN_MS[0] + Math.random() * (IDLE_TURN_MS[1] - IDLE_TURN_MS[0]);
      } else this.lookAround(options, time); // idle: looks around now and then, 4 or 2 facings, like the plain Cannon
      const k = facings[this.facing];
      return k && this.scene.textures.exists(k) ? k : key;
    }
    if (b.destroyed || !/_lv\d+$/.test(key)) return key;
    let variant = null;
    if (b.type === 'bell') {
      // Swinging (a ring or a pulse): the swung picture on every other half-swing.
      if (time < this.swingUntil && Math.floor((time - this.swingStart) / BELL_SWING_MS) % 2 === 0) variant = `${key}_swung`;
      return variant && this.scene.textures.exists(variant) ? variant : key;
    }
    if (b.type === 'cannon' || b.type === 'mortar' || b.type === 'spear' || b.type === 'multiTurret') {
      // Cannon (and the Spear Thrower and MultiTurret): 4 facings. Mortar: left (its plain picture) or right (_r). Turned toward the enemy it's shooting;
      // with nothing to shoot (between waves too) it looks around now and then, at random (lookAround).
      const gs = this.scene.gs;
      const t = aimTarget(gs, b); // (a MultiTurret: each ball's target)
      const four = b.type !== 'mortar'; // Cannon and Spear Thrower: 4 facings
      if (t) {
        const a = gridToScreen(b.col + fpW(b) / 2, b.row + fpH(b) / 2), p = gridToScreen(t.x, t.y);
        const dx = p.x - a.x, dy = p.y - a.y;
        this.facing = four ? (dy >= 0 ? (dx < 0 ? 'dl' : 'dr') : (dx < 0 ? 'ul' : 'ur')) : (dx < 0 ? 'l' : 'r');
        this.lookAt = time + IDLE_TURN_MS[0] + Math.random() * (IDLE_TURN_MS[1] - IDLE_TURN_MS[0]);
      } else {
        this.lookAround(four ? ['dl', 'dr', 'ul', 'ur'] : ['l', 'r'], time);
      }
      const f = this.facing || (four ? 'dl' : 'l');
      variant = four ? `${key}_${f}` : f === 'r' ? `${key}_r` : null;
    } else if (b.type === 'storage') {
      const gs = this.scene.gs;
      const cap = gs ? gs.capacity : 0;
      const f = cap > 0 ? gs.gold / cap : 0;
      variant = `${key}_fill${f >= 2 / 3 ? 3 : f >= 1 / 3 ? 2 : 1}`;
    } else if (b.type === 'shakeStorage') {
      // v0.14: the same three fills by how full your Shakes are (every Shake Storage shows the same; a balance over the
      // cap, from an older save, shows full).
      const f = this.scene.gs ? shakeFill(this.scene.gs) : 0;
      variant = `${key}_fill${f >= 2 / 3 ? 3 : f >= 1 / 3 ? 2 : 1}`;
    }
    return variant && this.scene.textures.exists(variant) ? variant : key;
  }

  /** Idle: every few seconds (IDLE_TURN_MS, random) turn to a different facing from `options`. */
  lookAround(options, time) {
    if (this.lookAt === undefined) this.lookAt = time + Math.random() * IDLE_TURN_MS[1]; // not all in step
    if (time < this.lookAt) return;
    this.lookAt = time + IDLE_TURN_MS[0] + Math.random() * (IDLE_TURN_MS[1] - IDLE_TURN_MS[0]);
    const others = options.filter((o) => o !== (this.facing || options[0]));
    this.facing = others[Math.floor(Math.random() * others.length)];
  }

  /**
   * Hit flash: tint white for `ms` (80 by default; Arcane Aegis pulses longer). Throttled so a building under constant
   * attack flickers instead of staying white.
   */
  flash(time, ms = 80) {
    if (time - (this.lastFlash || -Infinity) < FLASH_MIN_GAP_MS) return;
    this.lastFlash = time;
    this.sprite.setTintFill(0xffffff);
    this.flashUntil = time + ms;
  }

  /** Click effect: the building squashes and springs back while gold rings ripple out from its footprint. */
  /** Upgrade: grow from the old size, swell a little past the new one, then settle. */
  growPop(oldLevel, newLevel) {
    if (this.popTween) this.popTween.stop();
    const ratio = plotWidthShare(this.b.type, oldLevel) / plotWidthShare(this.b.type, newLevel); // (the bell: by picture)
    this.bx = ratio;
    this.by = ratio;
    this.popTween = this.scene.tweens.chain({
      targets: this,
      tweens: [
        { bx: 1.1, by: 1.1, duration: 160, ease: 'Quad.easeOut' },
        { bx: 1, by: 1, duration: 420, ease: 'Back.easeOut' }
      ]
    });
  }

  pop() {
    startPop(this.scene, this);
    const b = this.b;
    if (b) footprintRipple(this.scene, b.col, b.row, b.size, b.size);
  }

  setAlpha(a) {
    this.baseAlpha = a;
    this.sprite.setAlpha(a * this.fade);
    this.badge.setAlpha(a);
    this.hpBar.setAlpha(a);
  }

  /** See-through while it stands in front of the hovered / selected building (1 = solid). */
  setFade(f) {
    if (f === this.fade) return;
    this.fade = f;
    this.sprite.setAlpha(this.baseAlpha * f);
  }

  /**
   * John Pork's call: over a silenced F.L.O.C.K Tower, a red round badge with a crossed-out signal (three bars and a
   * slash), bobbing a little, and a ring that runs down with the time left.
   */
  drawSilenced(b, x, y, time) {
    const g = this.silencedGfx;
    const on = b.silencedT > 0 && !b.destroyed;
    g.setVisible(on);
    if (!on) return;
    const cy = y + Math.sin(time * 0.006) * 2, r = 13;
    const left = Math.min(1, b.silencedT / CONFIG.enemies.pork.call.seconds);
    g.clear();
    g.fillStyle(0x000000, 0.35).fillCircle(x, cy + 2, r + 1);
    g.fillStyle(0xd8343a, 1).fillCircle(x, cy, r);
    g.lineStyle(2, 0xffffff, 0.9).strokeCircle(x, cy, r);
    g.lineStyle(3, 0xffd0d0, 1).beginPath().arc(x, cy, r + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left).strokePath();
    g.fillStyle(0xffffff, 1);
    for (let i = 0; i < 3; i++) g.fillRect(x - 7 + i * 5, cy + 5 - (i + 1) * 4, 3, (i + 1) * 4);
    g.lineStyle(3, 0xffffff, 1).lineBetween(x - 8, cy - 8, x + 8, cy + 8);
  }

  /** Quandale's stunning impact: three yellow stars circling over the building (fading out as the stun runs out). */
  drawStun(b, x, y, time) {
    const on = b.stunT > 0 && !b.destroyed;
    if (!this.stunGfx) {
      if (!on) return;
      this.stunGfx = this.scene.add.graphics().setDepth(OVERLAY_DEPTH + 1);
    }
    const g = this.stunGfx;
    g.setVisible(on);
    if (!on) return;
    g.clear().setAlpha(Math.min(1, b.stunT / 0.4));
    const rx = Math.max(22, this.sprite.displayWidth * 0.22), ry = rx * 0.4;
    for (let i = 0; i < 3; i++) {
      const a = time * 0.007 + (i * Math.PI * 2) / 3;
      const sx = x + Math.cos(a) * rx, sy = y + Math.sin(a) * ry - 14;
      g.fillStyle(0x000000, 0.25).fillCircle(sx, sy + 3, 3);
      g.fillStyle(0xffe14a, 1).lineStyle(1.5, 0xb8860b, 1);
      const pts = [];
      for (let k = 0; k < 10; k++) { const rr = k % 2 ? 3 : 7, aa = -Math.PI / 2 + (k * Math.PI) / 5; pts.push({ x: sx + Math.cos(aa) * rr, y: sy + Math.sin(aa) * rr }); }
      g.fillPoints(pts, true).strokePoints(pts, true);
    }
  }

  /**
   * Dazzled by the Rizzler (v0.17): three pink hearts bobbing up over the building while it shoots its own side (its
   * picture takes the Dazzled pink from src/effectColors.js), fading as the dazzle runs out.
   */
  /** A Bitcoin Mine or Shake Collector the Village Bell's ring is boosting right now (v0.19.3; not in a visited village). */
  bellBoosted(b) {
    if (b.destroyed || (b.type !== 'mine' && b.type !== 'shakeCollector')) return false;
    const gs = this.scene.gs && this.scene.gs.ringBell ? this.scene.gs : null;
    return !!gs && isBellRinging(gs);
  }

  /**
   * v0.19.4 (Brady): up to two effect markers (EffectMarks.js) over the tint: healing pluses, a frost snowflake, the
   * rage anger mark, haste's rising pink chevrons (a Drop the Beat defense, or a Bitcoin Mine or Shake Collector the
   * Village Bell boosts: bellBoosted). Stun, hearts, Arcane Aegis, invisibility and silence keep their own pictures.
   */
  drawMarks(b, x, feet, top, time) {
    const effects = b.destroyed ? [] : buildingEffects(b, { defense: !!CONFIG.defenses[b.type], damaged: b.hp < maxHp(b), boosted: this.bellBoosted(b) })
      .filter((k) => k !== 'stunned' && k !== 'silenced');
    const marks = marksFor(effects);
    if (!marks.length) { if (this.markGfx) this.markGfx.setVisible(false); return; }
    if (!this.markGfx) this.markGfx = this.scene.add.graphics().setDepth(OVERLAY_DEPTH + 1);
    this.markGfx.setVisible(true).setAlpha(this.baseAlpha * this.fade);
    drawEffectMarks(this.markGfx, marks, { x, feet, top, head: top + 4, w: this.sprite.displayWidth, time, phase: b.col * 0.37 + b.row * 0.61, k: 1.6 });
  }

  drawDazzle(b, x, y, time) {
    const on = b.dazzleT > 0 && !b.destroyed;
    if (!this.dazzleGfx) {
      if (!on) return;
      this.dazzleGfx = this.scene.add.graphics().setDepth(OVERLAY_DEPTH + 1);
    }
    const g = this.dazzleGfx;
    g.setVisible(on);
    if (!on) return;
    g.clear().setAlpha(Math.min(1, b.dazzleT / 0.4));
    const rx = Math.max(20, this.sprite.displayWidth * 0.2);
    for (let i = 0; i < 3; i++) {
      const rise = (time * 0.0007 + i / 3) % 1; // each heart floats up and fades, then starts again
      const hx = x + (i - 1) * rx * 0.8 + Math.sin(time * 0.004 + i * 2) * 4, hy = y - 12 - rise * 34, r = 7;
      const a = rise < 0.2 ? rise / 0.2 : 1 - (rise - 0.2) / 0.8;
      g.fillStyle(0x5a0a32, 0.5 * a).fillCircle(hx - r * 0.55, hy + 1, r * 0.75).fillCircle(hx + r * 0.55, hy + 1, r * 0.75)
        .fillTriangle(hx - r * 1.25, hy + 1.5, hx + r * 1.25, hy + 1.5, hx, hy + r * 1.6 + 1);
      g.fillStyle(EFFECT_COLORS.dazzled, a).fillCircle(hx - r * 0.55, hy, r * 0.7).fillCircle(hx + r * 0.55, hy, r * 0.7)
        .fillTriangle(hx - r * 1.2, hy + 0.5, hx + r * 1.2, hy + 0.5, hx, hy + r * 1.5);
      g.fillStyle(0xffffff, 0.7 * a).fillCircle(hx - r * 0.6, hy - r * 0.25, 1.8);
    }
  }

  /**
   * Arcane Aegis (invincible, v0.16.0): white flashes over the picture, a white copy of the sprite fading in and out
   * (at most 55% toward white, so the building stays recognizable), about every 0.7 s while the aura protects it.
   */
  drawFx(fx, time) {
    const on = fx === 'invincible' && !this.b.destroyed;
    if (!on) { if (this.fxGlow) this.fxGlow.setVisible(false); return; }
    if (!this.fxGlow) this.fxGlow = this.scene.add.image(0, 0, this.sprite.texture.key).setOrigin(0.5, 1);
    const s = this.sprite, p = (time % 700) / 700;
    const flash = p < 0.3 ? Math.sin((p / 0.3) * Math.PI) : 0;
    this.fxGlow.setVisible(flash > 0).setTexture(s.texture.key, s.frame.name).setTintFill(EFFECT_COLORS.invincible)
      .setOrigin(s.originX, s.originY).setFlipX(s.flipX).setScale(s.scaleX, s.scaleY).setPosition(s.x, s.y)
      .setDepth(s.depth + 0.004).setAlpha(BLEND_CAP * flash * this.baseAlpha * this.fade);
  }

  /**
   * A merged building still waiting for its picture: a soft gold glow behind the (bigger, golden) max-level picture, a
   * gold-filled copy of the sprite a little larger, gently pulsing.
   */
  drawMergeGlow(on, time) {
    if (!on) { if (this.mergeGlow) this.mergeGlow.setVisible(false); return; }
    if (!this.mergeGlow) this.mergeGlow = this.scene.add.image(0, 0, this.sprite.texture.key).setOrigin(0.5, 1).setBlendMode('ADD');
    const s = this.sprite, k = 1.07;
    this.mergeGlow.setVisible(true).setTexture(s.texture.key, s.frame.name).setTintFill(0xffc83a)
      .setScale(s.scaleX * k, s.scaleY * k).setPosition(s.x, s.y + s.displayHeight * (k - 1) * 0.35)
      .setDepth(s.depth - 0.005).setAlpha((0.32 + 0.14 * Math.sin(time * 0.004)) * this.baseAlpha * this.fade);
  }

  /**
   * v0.17 Overdrive: a defense or hero altar with Overdrive levels, while hovered or selected (not in edit mode, where
   * every building is labelled): a blue glow around its picture (a blue-filled copy a little larger, gently pulsing, like
   * a merged stand-in's gold one) and a tag over its label row with the Overdrive icon and its level.
   */
  drawOverdriveFocus(b, x, rowY, time) {
    const sc = this.scene;
    const on = !b.destroyed && b.overdrive > 0 && !sc.editMode && (sc.hoverId === b.id || sc.selectedId === b.id);
    if (!on) {
      if (this.odGlow) { this.odGlow.setVisible(false); this.odTag.setVisible(false); }
      return;
    }
    if (!this.odGlow) {
      this.odGlow = sc.add.image(0, 0, this.sprite.texture.key).setOrigin(0.5, 1); // (normal blend: added onto grass, blue read green)
      const g = sc.add.graphics();
      const icon = sc.textures.exists(TEX.overdrive) ? sc.add.image(0, 0, TEX.overdrive) : null;
      const text = sc.add.text(0, 0, '', textStyle(13, '#d6ecff')).setOrigin(0, 0.5);
      this.odTag = sc.add.container(0, 0, icon ? [g, icon, text] : [g, text]).setDepth(OVERLAY_DEPTH);
      this.odParts = { g, icon, text, level: -1 };
    }
    const s = this.sprite, k = 1.1;
    this.odGlow.setVisible(true).setTexture(s.texture.key, s.frame.name).setTintFill(OVERDRIVE_GLOW)
      .setOrigin(s.originX, s.originY).setFlipX(s.flipX)
      .setScale(s.scaleX * k, s.scaleY * k).setPosition(s.x, s.y + s.displayHeight * (k - 1) * 0.35)
      .setDepth(s.depth - 0.004).setAlpha((0.6 + 0.2 * Math.sin(time * 0.005)) * this.baseAlpha * this.fade);
    const p = this.odParts;
    if (p.level !== b.overdrive) {
      p.level = b.overdrive;
      const S = 18, h = 22;
      if (p.icon) p.icon.setScale(S / Math.max(p.icon.frame.width, p.icon.frame.height));
      p.text.setText(`Overdrive ${b.overdrive}`);
      const iconW = p.icon ? S + 4 : 0, w = 16 + iconW + p.text.width;
      p.g.clear();
      p.g.fillStyle(0x0d2a52, 0.9).fillRoundedRect(-w / 2, -h / 2, w, h, h / 2);
      p.g.lineStyle(2, OVERDRIVE_GLOW, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, h / 2);
      if (p.icon) p.icon.setPosition(-w / 2 + 8 + S / 2, 0);
      p.text.setPosition(-w / 2 + 8 + iconW, 0);
    }
    // (v0.22.3: the ring badge's "+N" tab shows the level; the tag stays only where no badge shows, the Locklair Mage.)
    this.odTag.setVisible(false).setPosition(x, rowY - 24); // (v0.22.5: every label is a ring badge now, the Mage's too: its pill says it)
  }

  /**
   * The Barrage Bastion's Spin-Up (v0.16): an additive glow over its barrel mouths (MERGED_MUZZLE), hotter every step:
   * 1 dull orange, 2 orange, 3 orange-red, 4 white-hot with a heat shimmer rising off it. Hidden at 0 steps, while
   * destroyed and on a stand-in picture.
   */
  drawSpinGlow(b, time) {
    const step = b.destroyed ? 0 : Math.min(SPIN_GLOW.length, b.spin || 0);
    const mp = step > 0 ? this.muzzlePoint() : null;
    if (!mp) {
      if (this.spinGlow) { this.spinGlow.setVisible(false); this.spinHaze.setVisible(false); }
      return;
    }
    if (!this.spinGlow) {
      this.spinGlow = this.scene.add.image(0, 0, TEX.light).setBlendMode('ADD');
      this.spinHaze = this.scene.add.image(0, 0, TEX.light).setBlendMode('ADD');
    }
    const g = SPIN_GLOW[step - 1], s = this.sprite, a = this.baseAlpha * this.fade;
    const size = s.displayWidth * g.size / this.spinGlow.frame.width;
    const flicker = 1 + 0.06 * Math.sin(time * 0.023) + 0.04 * Math.sin(time * 0.041);
    this.spinGlow.setVisible(true).setTint(g.color).setPosition(mp.x, mp.y).setDepth(s.depth + 0.01)
      .setScale(size * flicker).setAlpha(g.alpha * a);
    // Heat shimmer (white-hot only): a faint warm haze drifting up off the barrels, wobbling side to side, fading as it rises.
    if (step < SPIN_GLOW.length) { this.spinHaze.setVisible(false); return; }
    const k = (time % 700) / 700;
    this.spinHaze.setVisible(true).setTint(0xffc890).setDepth(s.depth + 0.011)
      .setPosition(mp.x + Math.sin(time * 0.018) * s.displayWidth * 0.03, mp.y - k * s.displayHeight * 0.18)
      .setScale(size * (0.8 + 0.5 * k), size * (1.1 + 0.6 * k)).setAlpha(0.35 * (1 - k) * a);
  }

  /** Top-center of the sprite in world pixels (for tutorial arrows and labels). */
  topCenter() {
    return { x: this.sprite.x, y: this.sprite.y - this.sprite.displayHeight };
  }

  /**
   * Where this building's shots leave its picture (screen px), for pictures listed in MERGED_MUZZLE (the merged
   * defenses, each facing): the barrel, the bolt's tip, the staff. Null for any other picture (ProjectileView then uses
   * its share-of-height MUZZLE). `table`: another table of points, as RAIL_EYE for the Railgun Spire's eye.
   */
  muzzlePoint(table = MERGED_MUZZLE) {
    const s = this.sprite;
    const m = s && s.texture && table[s.texture.key];
    if (!m) return null;
    const fx = s.flipX ? 1 - m.x : m.x;
    return { x: s.x + (fx - s.originX) * s.displayWidth, y: s.y + (1 - m.y - s.originY) * s.displayHeight };
  }

  /** Is the world point on a visible pixel of this building's sprite? */
  hitTest(wx, wy) {
    return spriteHit(this.scene, this.sprite, wx, wy);
  }

  destroy() {
    if (this.popTween) this.popTween.stop();
    if (this.chipOdPulse) this.chipOdPulse.stop();
    this.sprite.destroy();
    this.badge.destroy();
    this.hpBar.destroy();
    this.light.destroy();
    if (this.coin) this.coin.destroy();
    if (this.hypeGfx) { this.hypeGfx.destroy(); this.hypeReady.destroy(); }
    if (this.bellChip) { this.bellChip.destroy(); this.bellChipText.destroy(); if (this.bellReady) this.bellReady.destroy(); }
    if (this.researchIcon) this.researchIcon.destroy();
    if (this.silencedGfx) this.silencedGfx.destroy();
    if (this.stunGfx) this.stunGfx.destroy();
    if (this.dazzleGfx) this.dazzleGfx.destroy();
    if (this.markGfx) this.markGfx.destroy();
    if (this.mergeGlow) this.mergeGlow.destroy();
    if (this.odGlow) { this.odGlow.destroy(); this.odTag.destroy(); }
    if (this.spinGlow) { this.spinGlow.destroy(); this.spinHaze.destroy(); }
    if (this.fxGlow) this.fxGlow.destroy();
  }
}
