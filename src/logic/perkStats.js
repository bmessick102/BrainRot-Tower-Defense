// The stat bars of the "Research ...?" and Upgrade windows (v0.18, Brady): every building shows its category's
// standard stats, now and with the perk (perkBars, masteryBars) or the next level (upgradeBars), and in Research the
// perk's own number when it has one. No Shakes, Bitcoin or tier-count bars.
//
//   defense   Hit points, Damage, Attack speed, Range (a trap shows Hold time instead of Attack speed, the F.L.O.C.K
//             its Marked damage bonus as its damage, Tower of Rah its Beam damage per second; the Diddypult adds
//             Pool damage, the KSI Tower Chill)
//   hero      Hit points, Damage, Attack speed, Range of the hero itself (heroStatsFor), and its ability's number
//   economy   Hit points, then the building's own numbers: what it makes, what it holds, its gnomes, its boosts
//   village   Hit points, then the hall's, RV Lab's, Fuel Station's or Village Bell's own numbers
//
// "Damage taken" joins any category when a perk changes it (armor perks: lower is better). Then one more bar for the
// perk's own number (OWN_STATS: the first key of the tier's effects that has a label here), e.g. Booby-Trapped Coins
// "Damage reflected: 0% +40%". Yes / no perks (Auto-DJ) and timers (every N s) have no own bar.
// docs/design/building-stats.md lists the categories for new buildings.
import { CONFIG } from '../config.js';
import { HERO_TYPES, levelStats, maxHp, maxLevel, mergeShotMult, masteryFxOf } from './buildings.js';
import { abilityFx, labMaxTier, labPicks, MAX_TIER, tierCountOf, towerDamageMult, towerFireInterval, towerRange, tierInfo } from './abilities.js';
import { heroStatsFor, heroAbilityProgress } from './heroes.js';
import { gnomeStats } from './villagers.js';
import { mineProduction, mineStockCap, storageCapacity, hallIncomeRate } from './economy.js';
import { collectorProduction, collectorStockCap, hallShakeRate } from './shakes.js';
import { shakeStorageCapacity } from './researchPoints.js';
import { djStats } from './dj.js';
import { bellStats } from './bell.js';
import { flockMarkBonus } from './flock.js';
import { trapStatsFor } from './traps.js';
import { levelPower, spellSlots, spellFx, spellConfig, SPELL_KINDS } from './spells.js';
import { masteryLevel, masteryTier, masteryTierCount } from './merge.js';
import { boomerangStats } from './boomerang.js';

export const ECONOMY_STAT_TYPES = ['mine', 'storage', 'house', 'dj', 'shakeCollector', 'shakeStorage'];
export const VILLAGE_STAT_TYPES = ['townHall', 'rvlab', 'fuelStation', 'bell'];

/** 'hero' | 'economy' | 'village' | 'defense': which standard stats a building type shows. */
export function statCategory(type) {
  if (HERO_TYPES.includes(type)) return 'hero';
  if (ECONOMY_STAT_TYPES.includes(type)) return 'economy';
  if (VILLAGE_STAT_TYPES.includes(type)) return 'village';
  return 'defense';
}

const whole = (v) => Math.round(v).toLocaleString('en-US');
const two = (v) => String(Math.round(v * 100) / 100);
// A stat: { label, measure(b) -> number, unit, fmt, lowerIsBetter }.
const S = (label, measure, unit = '', fmt = two, lowerIsBetter = false) => ({ label, measure, unit, fmt, lowerIsBetter });
const HP = S('Hit points', (b) => maxHp(b), '', whole);

/** A defense's damage per hit (a merged one's shot included). */
function defenseDamage(b) {
  if (b.type === 'ra') return levelStats('ra', b.level).dps * towerDamageMult(b);
  if (b.type === 'mousetrap') return trapStatsFor(b).damage;
  return levelStats(b.type, b.level).damage * towerDamageMult(b) * mergeShotMult(b);
}

/**
 * The category's standard stats, then the type's own (economy and village buildings), in the order they're shown.
 * Each is { label, measure(b), unit, fmt, lowerIsBetter }; a measure that gives no number for a type is left out.
 */
export function standardStats(gs, type) {
  if (type === 'wall') return [HP];
  const cat = statCategory(type);
  if (cat === 'hero') {
    const h = (b) => heroStatsFor(b);
    const ability = heroAbilityProgress({ type, level: 1, picks: [] });
    return [S('Hit points', (b) => h(b).maxHp, '', whole), S('Damage', (b) => h(b).damage, '', whole),
      S('Attack speed', (b) => 1 / h(b).attackInterval, ' / s'), S('Range', (b) => h(b).attackRange, ' tiles'),
      S(ability.label, (b) => heroAbilityProgress(b).value, ability.unit), // (the Locklair Mage is a statue: no Hit points)
      ...(type === 'mageAltar' ? [S('Sanctuary healing', (b) => h(b).heal, ' HP/s')] : [])];
  }
  if (cat === 'defense') {
    if (type === 'flock') return [HP, S('Marked damage bonus', (b) => flockMarkBonus(b) * 100, '%', whole), S('Range', (b) => towerRange(b), ' tiles')];
    if (type === 'mousetrap') return [HP, S('Damage', defenseDamage, '', whole), S('Hold time', (b) => trapStatsFor(b).hold, ' s'), S('Trap radius', (b) => trapStatsFor(b).radius, ' tiles')];
    const extra = type === 'catapult' ? [S('Pool damage', (b) => levelStats('catapult', b.level).poolDps * towerDamageMult(b), ' / s', whole)]
      : type === 'ksi' ? [S('Chill', (b) => levelStats('ksi', b.level).slow * 100, '%', whole)]
      : type === 'boomerang' ? [S('Enemies hit per pass', (b) => boomerangStats(b).perPass, '', whole)] : []; // (v0.23: each way of its loop)
    return [HP, S(type === 'ra' ? 'Beam damage per second' : 'Damage', defenseDamage, '', whole),
      ...(type === 'ra' ? [] : [S('Attack speed', (b) => 1 / towerFireInterval(b), ' / s')]), S('Range', (b) => towerRange(b), ' tiles'), ...extra];
  }
  const fx = (b) => abilityFx(b);
  const pct = (key, base = 100) => (b) => base + (fx(b)[key] || 0);
  switch (type) {
    case 'mine': return [HP, S('Bitcoin production', (b) => mineProduction(gs, b) * 60, ' / min', whole), S('Bitcoin capacity', (b) => mineStockCap(b), '', whole)];
    case 'storage': return [HP, S('Bitcoin capacity', (b) => storageCapacity(b, gs), '', whole)];
    case 'house': { // gnome speeds: out of a Level 1 house's gnome without perks (100%)
      const one = gnomeStats(1);
      return [HP, S('Gnomes', (b) => levelStats('house', b.level).gnomes + (fx(b).gnomesAdd || 0), '', whole),
        S('Gnome mining speed', (b) => (100 * gnomeStats(b.level).mine / one.mine) * (1 + (fx(b).gnomeMinePct || 0) / 100), '%', whole),
        S('Gnome repair speed', (b) => (100 * gnomeStats(b.level).repair / one.repair) * (1 + (fx(b).gnomeRepairPct || 0) / 100), '%', whole)];
    }
    case 'dj': return [HP, S('Range', (b) => djStats(b).range, ' tiles'), S('Drop the Beat attack speed', (b) => djStats(b).beatPct, '%', whole),
      S('Drop the Beat time', (b) => djStats(b).beatSeconds, ' s'), S('Gnome speed boost', (b) => djStats(b).gnomeBoostPct, '%', whole)];
    case 'shakeCollector': return [HP, S('Shake production', (b) => collectorProduction(b, gs) * 60, ' / min', two), S('Shake capacity', (b) => collectorStockCap(b), '', whole)];
    case 'shakeStorage': return [HP, S('Shake capacity', (b) => shakeStorageCapacity(b.level, b, gs), '', whole)];
    // The hall: what it holds first, then its hit points and income (the order its Upgrade window has always had).
    case 'townHall': return [S('Bitcoin capacity', (b) => levelStats('townHall', b.level).capacity, '', whole),
      S('Shake capacity', (b) => levelStats('townHall', b.level).shakeCapacity, '', whole), HP,
      S('Bitcoin income', (b) => hallIncomeRate(b.level, b), ' / s'), S('Shake income', (b) => hallShakeRate(b.level, b) * 60, ' / min', whole)];
    case 'rvlab': return [HP, S('Perk tiers unlocked', (b) => labMaxTier(b.level), '', whole), // (v0.24: Mastery follows the Village Hall)
      S('Lab perk tiers', (b) => labMaxTier(b.level, 'rvlab'), '', whole)]; // ...and its even levels open its own tree
    case 'fuelStation': {
      const baseSlots = Math.max(0, spellSlots(gs) - (spellFx(gs).spellSlotsAdd || 0));
      return [HP, S('Spells unlocked', (b) => SPELL_KINDS.filter((kind) => spellConfig(kind).level <= b.level).length, '', whole),
        S('Spell strength', (b) => levelPower(b.level) * (100 + (fx(b).spellPowerPct || 0)), '%', whole),
        S('Spell slots', (b) => baseSlots + (fx(b).spellSlotsAdd || 0), '', whole)];
    }
    case 'bell': return [HP, S('Pulse radius', (b) => bellStats(b).radius, ' tiles'), S('Pulses per minute', (b) => 60 / bellStats(b).every, ''),
      S('Ring boost', (b) => bellStats(b).boost, 'x'), S('Ring time', (b) => bellStats(b).seconds, ' s', whole)];
    default: return [HP];
  }
}

/** Damage taken, in %: shown only when a perk changes it (armor perks). */
function damageTaken(type) {
  const hero = HERO_TYPES.includes(type);
  const armor = (b) => (hero ? heroStatsFor(b).armor || abilityFx(b).heroArmor || 0 : abilityFx(b).armor || 0); // (the King's is a perk key)
  return S('Damage taken', (b) => (1 - armor(b)) * 100, '%', whole, true);
}

// The perk's own number: label, how it reads, and 'cut' for a key that lowers something (shown as a positive cut).
// pct: the value is already a percent; frac: 0.4 reads 40%; tiles, s, n (a count), x (times the damage). Keys left out
// are yes / no switches, timers or numbers that say little alone (the description says them).
const P = 'pct', F = 'frac', T = 'tiles', SEC = 's', N = 'n', X = 'x';
export const OWN_STATS = {
  // Cannon
  pierce: ['Enemies pierced', N], knockback: ['Knockback', T], slamStun: ['Slam stun', SEC], stun: ['Stun', SEC],
  rampPct: ['Attack speed per hit', P], minRangeAdd: ['Smaller blind spot', T, 'cut'], flakRange: ['Flak range', T], grapePellets: ['Grapeshot pellets', N],
  broadsideCount: ['Broadside shots', N], thorns: ['Damage reflected', F], regen: ['Healing per second', F],
  // Archer
  ricochet: ['Ricochets', N], multiShot: ['Arrows per shot', N], hpShred: ['Health shred per hit', F],
  farPct: ['Damage to far enemies', P], critChance: ['Critical chance', F], firstShotMult: ['First shot damage', X],
  headshotMult: ['Headshot damage', X], poisonDps: ['Poison per second', F], poisonRamp: ['Poison ramp', F],
  poisonSpread: ['Poison spread', T],
  // Mortar
  centerPct: ['Center hit damage', P], bigBonus: ['Damage to big enemies', F], cluster: ['Cluster bombs', N],
  rackMax: ['Shells loaded', N], poolGrow: ['Pool growth', F], stunOnHit: ['Stun on hit', SEC], markRangeAdd: ['Mark range', T],
  burst: ['Burst shells', N], bounce: ['Bounce damage', F], crack: ['Armor crack', F], aftershock: ['Aftershock damage', F],
  deathBurst: ['Death burst damage', F], quakeStun: ['Quake stun', SEC],
  // Gandolf Tower
  burningBonus: ['Damage to burning enemies', F], burnDps: ['Burn per second', F], meteorMult: ['Meteor damage', X],
  crowdRangeAdd: ['Range in a crowd', T], chainCount: ['Chain targets', N], chainGrow: ['Chain damage growth', F],
  surgeMult: ['Surge damage', X], blinkDist: ['Blink distance', T], stealPct: ['Health stolen', P], warpSlow: ['Warp slow', F],
  // Firework Launcher
  splashAdd: ['Splash radius', T], crowdSplash: ['Crowd splash', F], projSpeedPct: ['Rocket speed', P], sparklers: ['Sparklers', N],
  salvoCount: ['Salvo rockets', N], groundDamage: ['Damage to ground enemies', F], fountain: ['Fountain damage', F],
  groundFireRatePct: ['Attack speed on ground', P], disarm: ['Disarm', SEC], decoySeconds: ['Decoy time', SEC],
  counterFire: ['Counter rockets', N], starDps: ['Star damage per second', F], celebratePct: ['Celebration boost', P],
  showMult: ['Finale damage', X],
  // Mousetrap
  trapRadiusAdd: ['Trap radius', T], holdAdd: ['Hold time', SEC], glueSlow: ['Glue slow', F], glueRadiusAdd: ['Glue radius', T],
  glueStick: ['Glue sticks', SEC], lureRadius: ['Lure radius', T], spikeDps: ['Spike damage per second', F],
  triggerHoldAdd: ['Trigger hold', SEC], spikeShots: ['Spike shots', N], spikeRadiusAdd: ['Spike radius', T], boobyMult: ['Booby trap damage', X],
  // F.L.O.C.K
  executeMark: ['Finishes marked enemies below', F], markLinger: ['Mark lingers', SEC], markBounty: ['Bounty on marked', F],
  auraFireRatePct: ['Aura attack speed', P], auraRangeAdd: ['Aura range', T], auraDamagePct: ['Aura damage', P], jam: ['Jam', F],
  overrideSeconds: ['Override time', SEC], leechRp: ['Shakes per defeat', N],
  // Diddypult
  poolDurationAdd: ['Pool time', SEC], poolRadiusAdd: ['Pool radius', T], poolSlow: ['Pool slow', F], poolDpsPct: ['Pool damage', P],
  moatRadius: ['Moat radius', T], jugMult: ['Jug damage', X], boulderMult: ['Boulder damage', X], hangover: ['Hangover', SEC],
  poolAir: ['Pool damage to flyers', F],
  // Tower of Rah
  heatPct: ['Heat build-up', P], ringRamp: ['Ring heat per second', F], cauterize: ['Heal on beam defeat', F], ringRadius: ['Ring radius', T], ringDps: ['Ring damage per second', F], flareMult: ['Flare damage', X],
  chains: ['Beam chains', N], beams: ['Beams', N], afterburn: ['Afterburn', F], peakMult: ['Peak heat damage', X], supernova: ['Supernova damage', X],
  // Spear Thrower
  spearPierceAdd: ['Enemies pierced', N], spearLengthAdd: ['Spear length', T], bleedOnHit: ['Bleed', F], vulnOnHit: ['Weaken on hit', F],
  slowOnHit: ['Slow on hit', F], spearFalloffAdd: ['Less damage falloff', F, 'cut'],
  // KSI Tower
  iceRadius: ['Ice patch radius', T], iceSlow: ['Ice slow', F], chillSecondsAdd: ['Chill time', SEC], blizzardSlow: ['Blizzard slow', F],
  freezeChance: ['Freeze chance', F], chillSlowAdd: ['Extra chill', F], frozenVuln: ['Damage to frozen enemies', F],
  chilledBonus: ['Damage to chilled enemies', F],
  // MultiTurret
  volleyBalls: ['Balls per volley', N], chainFeed: ['Balls added by defeats', N], cooldownCutPct: ['Shorter reload', P], stormBalls: ['Storm balls', N],
  shrapnelShare: ['Shrapnel damage', F], armorBonus: ['Damage to armor', F], lastBallStun: ['Last ball stun', SEC],
  flyerPct: ['Damage to flyers', P], flakSlow: ['Flak slow', F],
  // Sniper Tower (v0.22)
  bigTargetPct: ['Damage to big enemies and bosses', P], executeBelow: ['Finishes enemies below', F], executeBoss: ['Finishes bosses below', F],
  carryOver: ['Enemies leftover damage reaches', N], doubleTap: ['Second shot damage', F], shotTargets: ['Targets per shot', N],
  rattleOnHit: ['Enemy damage cut', F], focusMax: ['Focus Fire bonus', P], pinDown: ['Stun on hit', SEC], markVuln: ['Marked damage taken', F],
  // Blade Tower (v0.23)
  loopWidthPct: ['Loop width', P], returnPct: ['Damage on the way back', P], boomerangs: ['Boomerangs per throw', N, null, () => 1],
  bladeBounce: ['Bounce reach', T], rangStormCount: ['Storm boomerangs', N], bonkStun: ['Bonk stun', SEC], guardRadius: ['Guard radius', T],
  // Heroes
  heroSplashPct: ['Splash damage', P], heroSlow: ['Slow', F], wholeHogMult: ['Whole Hog damage', X], heroLifesteal: ['Lifesteal', F],
  heroTaunt: ['Taunt', SEC], guardRangeAdd: ['Guard range', T], heroSleepFasterPct: ['Faster wake-up', P],
  feastHealBuildingsPct: ['Feast heals buildings', P], heroDecreePct: ['Decree attack speed', P], feastCharges: ['Feast charges', N],
  queenCrit: ['Critical chance', F], queenPierce: ['Arrows pierce', N], headlinerMult: ['Headliner damage', X],
  queenWarmupPct: ['Warm-Up attack speed', P], encoreSecondsAdd: ['Encore Cloak duration', SEC], encoreDefensePct: ['Encore defense boost', P],
  queenKillHeal: ['Heal per defeat', F], encoreCharges: ['Encore charges', N], queenDodge: ['Dodge chance', F],
  queenSleepFasterPct: ['Faster wake-up', P], queenSpeedPct: ['Move speed', P],
  mageChainPct: ['Chain damage', F], mageOverchargeMult: ['Overcharge damage', X], mageHealPct: ['Healing boost', P],
  auraRadiusAdd: ['Aura radius', T], mageWard: ['Ward', F], aegisCharges: ['Aegis charges', N], aegisSecondsAdd: ['Arcane Aegis duration', SEC],
  mageSleepFasterPct: ['Faster wake-up', P], aegisHealPct: ['Aegis healing', F],
  spinUpFasterPct: ['Faster spin-up', P], heatMaxAdd: ['Heat capacity', P], redHotPct: ['Red-hot damage', P],
  meltdownBullets: ['Meltdown bullets', N], zeroGRadiusAdd: ['Zero-G radius', T], zeroGSecondsAdd: ['Zero-G duration', SEC],
  zeroGPull: ['Zero-G pull', T], zeroGCharges: ['Zero-G charges', N], zeroGSlamBullets: ['Slam bullets', N],
  caseoMarkPct: ['Damage to marked enemies', P], caseoSleepFasterPct: ['Faster wake-up', P], zeroGHealPct: ['Zero-G healing', P],
  orbitalBullets: ['Orbital bullets', N],
  // Economy
  nightProductionPct: ['Night production', P], poolPct: ['Boost per other Mine', P], tripFasterPct: ['Faster gnome trips', P],
  autoCollectPerMin: ['Auto-collects per minute', N], collectBonusPct: ['Collection bonus', P], compoundPct: ['Boost per collection', P],
  thiefResistPct: ['Less damage from Mr. Least', P], lowHpArmor: ['Damage cut when low', F], nearBountyPct: ['Bounty nearby', P],
  interestPct: ['Wave interest', P], drainResistPct: ['Less lost when hit', P], thiefSlow: ['Mr. Least slow', F],
  insurancePct: ['Losses paid back', P], drainImmuneAbove: ['Loses nothing above', F], dropBonusPct: ['Delivery bonus', P],
  mineAuraPct: ['Mines nearby', P], gnomeAuraPct: ['Gnomes nearby', P], bountyPct: ['Bounty bonus', P],
  sackPct: ['Bigger sacks', P], repairUnderFire: ['Repair under fire', F], repairArmorPct: ['Damage cut while repaired', P],
  houseIncome: ['Bitcoin per second', N], militiaDps: ['Pebble damage per second', N], militiaNightMult: ['Pebble damage at night', X], pridePct: ['Boost to every Mine', P],
  encorePct: ['Meter after a drop', P], beatSecondsAdd: ['Drop the Beat time', SEC], hypeNeededPct: ['Smaller meter', P, 'cut'], dropStun: ['Drop stun', SEC],
  dropDamage: ['Drop damage', N], calmSlow: ['Slow in the dark', F], dropKnockback: ['Drop knockback', T],
  afterPartyPct: ['Wave reward bonus', P], partyHealPct: ['Healing per second', P], danceSeconds: ['Dance stop', SEC],
  beatDamagePct: ['Drop damage boost', P],
  // Village Bell, Fuel Station, Village Hall
  bellPush: ['Push distance', T], bellSlow: ['Pulse slow', F], bellResistCap: ['Heavy enemies resist at most', F], bellSenseAdd: ['Hearing range', T],
  bellEchoPush: ['Echo push', T], lightningTargetsAdd: ['Lightning targets', N], heatSlow: ['Heat Field slow', F],
  freezeVuln: ['Damage to frozen enemies', F], spellRefundPct: ['Spell refund', P], brewCostPct: ['Cheaper brews', P, 'cut'],
  spellRadiusPct: ['Spell radius', P], spellDurationPct: ['Spell time', P], researchDiscountPct: ['Perk price cut', P],
  masteryDiscountPct: ['Mastery price cut', P],
  spellSlotsAdd: ['Spell slots', N],
  hallAuraPct: ['Aura attack speed', P], hallAuraRadius: ['Aura radius', T], hallAuraDmgPct: ['Aura damage', P],
  villageCapPct: ['Village capacity', P], warChestPct: ['War chest', P], hallShockWallHeal: ['Wall healing', F],
  // Mastery
  rollAdd: ['Roll distance', T], burstStun: ['Burst stun', SEC], trailDps: ['Trail damage per second', F], trailRadius: ['Trail radius', T],
  pinSeconds: ['Pin time', SEC], pinVuln: ['Damage to pinned enemies', F], syncRadius: ['Sync radius', T], syncDamage: ['Sync damage', F],
  syncStun: ['Sync stun', SEC], netRadiusAdd: ['Net radius', T], netVuln: ['Damage to netted enemies', F], nets: ['Nets', N],
  wallLengthAdd: ['Fire wall length', T], wallSecondsAdd: ['Fire wall time', SEC], wallBurn: ['Fire wall burn', F], walls: ['Fire walls', N],
  zapTargets: ['Zap targets', N], zapLowMult: ['Zap damage to weak enemies', X], empSeconds: ['EMP stun', SEC],
  harpoonPullAdd: ['Harpoon pull', T], harpoonDrag: ['Harpoon drag', F], harpoonHooks: ['Harpoons', N],
  shatterRadiusAdd: ['Shatter radius', T], shatterMult: ['Shatter damage', X], barrelJugs: ['Jugs per barrel', N],
  jugDistance: ['Jug distance', T], jugPoolRadius: ['Jug pool radius', T], tarSlow: ['Tar slow', F], tarSeconds: ['Tar time', SEC],
  lanceHalfWidth: ['Lance width', T], lanceMult: ['Lance damage', X, null, () => M('ra').lance.mult], lanceSlow: ['Lance slow', F], spinStart: ['Starting spin', N],
  fullSpinBurn: ['Full-spin burn', F], meltdownBalls: ['Meltdown balls', N],
  // Mastery Path B (v0.19). A fourth item is the number without the key (the merged ability's own); 'lower' marks a
  // number that's better smaller, like the time between nets.
  rollWidthMult: ['Ball width', X, null, () => 1], rollKnock: ['Ball knockback', T], rollVuln: ['Damage to rolled enemies', F],
  rollBurstRadius: ['Burst radius', T, null, () => M('cannon').roll.burstRadius], rollBurstDamage: ['Burst damage', F, null, () => M('cannon').roll.burstDamage],
  boltMult: ['Bolt damage', X, null, () => M('archer').bolt.mult], boltSplash: ['Bolt burst radius', T], bolts: ['Bolts at once', N, null, () => 1],
  tripleShells: ['Shells per volley', N, null, () => M('mortar').triple.shells], tripleShellMult: ['Shell damage', F, null, () => M('mortar').triple.shellMult],
  shellFire: ['Fire patch burn', F],
  netEvery: ['Time between nets', SEC, 'lower', () => M('firework').net.every], netBurst: ['Net burst', X], netDps: ['Net damage per second', X],
  wallEvery: ['Time between walls', SEC, 'lower', () => M('wizard').wall.every], wallVuln: ['Damage to held enemies', F], wallBlast: ['Wall blast', X],
  zapMult: ['Zap damage', X, null, () => 1], zapEvery: ['Time between zaps', SEC, 'lower', () => M('flock').zap.every], zapSlow: ['Zap slow', F],
  harpoonEvery: ['Throws per harpoon', N, 'lower', () => M('spear').harpoon.every], harpoonMult: ['Harpoon damage', X, null, () => 1],
  harpoonHold: ['Hold after the drag', SEC],
  // Railgun Spire (v0.22): Capacitor (Path A) and Disruptor (Path B)
  railEveryCut: ['Rail Shot sooner by', SEC], railMult: ['Rail Shot damage', X, null, () => M('sniper').rail.mult],
  railTargets: ['Rail Shot targets', N, null, () => M('sniper').rail.targets],
  disruptSeconds: ['Disrupt time', SEC], disruptRadius: ['Disrupt radius', T], disruptVuln: ['Damage to disrupted enemies', F], disruptStun: ['Shutdown stun', SEC],
  // Cyclone Glaive (v0.23): Tempest (Path A) and Seeker (Path B)
  glaiveLaps: ['Full Circle laps', N, null, () => 1], glaiveWidthMult: ['Ring width', X, null, () => 1], glaiveEveryCut: ['Full Circle sooner by', SEC],
  glaiveSlow: ['Ring slow', F], glaiveMult: ['Full Circle damage', X, null, () => M('boomerang').glaive.mult],
  seekBounces: ['Glaive bounces', N], seekRampPct: ['Damage per bounce', P], seekArmor: ['Bounce damage to armor', X, null, () => 1],
  frostSlowAdd: ['Extra chill slow', F], chillVuln: ['Damage to chilled enemies', F], freezeSeconds: ['Freeze time', SEC],
  jugMult: ['Jug damage', F, null, () => M('catapult').barrelBurst.mult], jugPoolDps: ['Jug pool damage', X, null, () => 1],
  jugPoolTime: ['Jug pool time', X, null, () => 1],
  lanceReachAdd: ['Lance reach', T], lanceVuln: ['Damage to lanced enemies', F],
  spinPerVolley: ['Spin per volley', N, null, () => 1], spinCoolSeconds: ['Time to cool a step', SEC, null, () => M('multiTurret').spinUp.coolSeconds],
  spinSteps: ['Spin-Up steps', N, null, () => M('multiTurret').spinUp.steps], fullSpinMult: ['Full-spin damage', X, null, () => 1]
};
/** A merged type's config (the base numbers of OWN_STATS above). */
function M(type) { return CONFIG.merges[type]; }
const UNITS = { [P]: '%', [F]: '%', [T]: ' tiles', [SEC]: ' s', [N]: '', [X]: 'x' };

/**
 * The bar for a perk's own number, or null when it has none: the first key of the tier's effects `fx` that has a label
 * and that the tier changes (`fxOf(b)` reads the building's effects: perks or Mastery).
 */
function ownStat(fx, fxOf, covered, before, after) {
  for (const key of Object.keys(fx || {})) {
    const own = OWN_STATS[key];
    if (!own || covered.has(own[0])) continue;
    const [label, kind, cut, base] = own;
    const lower = cut === 'lower';
    const k = (kind === F ? 100 : 1) * (cut && !lower ? -1 : 1);
    const stat = S(label, (b) => ((fxOf(b)[key] ?? (base ? base(b) : 0)) * k) || 0, UNITS[kind], kind === T || kind === SEC || kind === X ? two : whole, lower);
    if (stat.measure(after) !== stat.measure(before)) return stat;
  }
  return null;
}

/**
 * Turn stats into bars measured on `before`, `after` and `full` (the bar's whole length: the top level, whole path).
 * A stat with no number before but one after (the Village Bell's ruin) shows the after number with no gain.
 */
function toBars(stats, before, after, full) {
  const rows = [];
  const num = (f) => { try { const v = f(); return Number.isFinite(v) ? v : NaN; } catch { return NaN; } };
  for (const s of stats) {
    const next = num(() => s.measure(after)), max = num(() => s.measure(full));
    let value = num(() => s.measure(before));
    if (!Number.isFinite(value)) value = next;
    if (![value, next].every(Number.isFinite)) continue;
    const r2 = (v) => Math.round(v * 100) / 100;
    rows.push({ label: s.label, value: r2(value), next: r2(next), max: Number.isFinite(max) ? r2(Math.max(max, value, next)) : r2(Math.max(value, next)),
      unit: s.unit, fmt: s.fmt, lowerIsBetter: s.lowerIsBetter, changed: Math.abs(next - value) > 1e-6 });
  }
  return rows;
}

/**
 * Bars for researching path `path`'s next tier on `sample` (a building of the type, or a Level 1 stand-in): the
 * category's standard stats, Damage taken when it changes, then the tier's own number. Each row is
 * { label, value, next, max, unit, fmt, lowerIsBetter, changed }.
 */
export function perkBars(gs, sample, path) {
  const type = sample.type, picks = labPicks(gs, type);
  const at = (p) => ({ ...sample, picks: p });
  const before = at([...picks]), after = at([...picks, path]);
  const tiers = tierCountOf(type, path) || MAX_TIER; // (v0.19.9: the path's own tier count)
  const full = { ...at([...picks, ...Array(Math.max(1, tiers - picks.length)).fill(path)]), level: maxLevel(type) };
  const rows = toBars(standardStats(gs, type), before, after, full);
  const taken = toBars([damageTaken(type)], before, after, full).filter((r) => r.changed);
  const tier = picks.length + 1;
  const own = tier <= tiers ? ownStat(tierInfo(type, path, tier).fx, abilityFx, new Set(rows.map((r) => r.label)), before, after) : null;
  return [...rows, ...taken, ...(own ? toBars([own], before, after, full) : [])];
}

/** Bars for Mastery tier `tier` on a merged building of the type (`sample`, or a stand-in at its top level). */
export function masteryBars(gs, sample, tier, path = 'a') {
  const type = sample.type;
  const base = { ...sample, merged: true, level: sample.merged ? sample.level : maxLevel(type) };
  const have = masteryLevel(gs, type);
  const at = (n) => ({ ...base, mastery: n, masteryPath: path === 'b' ? 'b' : undefined }); // (v0.19: on the tier's path)
  const before = at(have), after = at(Math.max(have, tier)), full = at(masteryTierCount(type));
  const rows = toBars(standardStats(gs, type), before, after, full);
  const own = ownStat(masteryTier(type, tier, path).fx, masteryFxOf, new Set(rows.map((r) => r.label)), before, after);
  return [...rows, ...(own ? toBars([own], before, after, full) : [])];
}

/**
 * Bars for upgrading `b` from `level` to `nextLevel` (the Upgrade window): the category's standard stats now and at the
 * next level, each out of the top level.
 */
export function upgradeBars(gs, b, level, nextLevel) {
  const top = Math.max(nextLevel, maxLevel(b.type));
  return toBars(standardStats(gs, b.type), { ...b, level }, { ...b, level: nextLevel }, { ...b, level: top });
}

/**
 * Bars for buying Overdrive up to `level` on `sample` (v0.19: the RV Lab's Overdrive tab and its confirm window): the
 * stats Overdrive changes (hit points and damage), now and at that level, each out of the most Overdrive can add.
 */
export function overdriveBars(gs, sample, level) {
  const at = (n) => ({ ...sample, overdrive: n });
  const rows = toBars(standardStats(gs, sample.type), at(sample.overdrive || 0), at(level), at(OD_FULL));
  const changed = rows.filter((r) => r.changed);
  return changed.length ? changed : rows.slice(0, 2);
}
const OD_FULL = 10000; // (a level whose bonus is as near the cap as it gets: the bars' whole length)

/**
 * A building's standard stat bars as it stands (v0.18, Brady: every building info page shows the Upgrade and Research
 * windows' stats): at its level, out of the top level, with what `nextLevel` adds (none when it's the same). `live`:
 * the Hit points bar reads the building's current health (the info panel; a hero's are the hero's, never live).
 */
export function infoStatBars(gs, b, { nextLevel = b.level, live = false, count = 5 } = {}) {
  return trimBars(upgradeBars(gs, b, b.level, nextLevel), count).map((r) =>
    (live && r.label === 'Hit points' && !HERO_TYPES.includes(b.type) ? { ...r, current: b.destroyed ? 0 : b.hp } : r));
}

/** Keep at most `count` bars: a stat that doesn't change goes first, from the end (never the first bar). */
export function trimBars(bars, count) {
  const out = [...bars];
  while (out.length > Math.max(1, count)) {
    let i = -1;
    for (let k = out.length - 1; k > 0; k--) if (!out[k].changed) { i = k; break; }
    out.splice(i > 0 ? i : out.length - 1, 1);
  }
  return out;
}
