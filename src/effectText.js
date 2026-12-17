// The How to Play Effects tab (v0.20, Brady: the Enemies tab's look): every effect that has a marker over a unit
// (src/objects/EffectMarks.js), in three category tabs, each a card that opens its page. v0.22.2 (Brady): the page is
// laid out like a building's: a description, stat bars with what it does (every number read from the config and
// the perk trees, so the page follows the game), a row per cause and facts. Player text: short, no parentheses
// (README "Writing player text").
// A cause's `tag` says what it is (Spell, Perk, Enemy...). A cause's icon: { spell } a Fuel Station spell, { building } a building type's picture, { enemy } an enemy's,
// { texture } any picture. A ui_effect_<key> picture, once it's in public/assets/images/ui/, replaces the drawn marker
// on the card and the page.
import { CONFIG } from './config.js';
import { EFFECT_COLORS } from './effectColors.js';
import { buildingName } from './logic/buildings.js';
import { ABILITIES } from './abilityConfig.js';

export const EFFECT_TABS = [
  { key: 'hurt', label: 'Stopped and hurt' },
  { key: 'weak', label: 'Weakened' },
  { key: 'boost', label: 'Boosts' }
];

/** The color of the Enraged marker: a stalled wave's enemies (not an effect, so it has no tint color). */
export const ENRAGED_COLOR = 0xff4a3a;

/** The picture that replaces an effect's drawn marker, when it's loaded. */
export const effectIconKey = (key) => `ui_effect_${key}`;

const ON = { enemies: 'Enemies', defenses: 'Your defenses', both: 'Both sides', yours: 'Your village' };

/** A perk tier's fx, by building type and tier name (any path). Throws on a renamed perk, so the page can't go stale. */
function perkFx(type, name) {
  for (const path of Object.values(ABILITIES[type] || {})) for (const t of path.tiers || []) if (t.name === name) return t.fx;
  throw new Error(`effectText: no perk "${name}" on ${type}`);
}

/** A merged building's Mastery tier fx, by tier name (either path). */
function masteryFx(type, name) {
  const m = CONFIG.merges[type].mastery;
  for (const t of [...m.tiers, ...(m.pathB ? m.pathB.tiers : [])]) if (t.name === name) return t.fx;
  throw new Error(`effectText: no Mastery "${name}" on ${type}`);
}

const pct = (v) => Math.round(v * 100);
const span = (a, b, unit = '') => (a === b ? `${a}${unit}` : `${a}-${b}${unit}`);
const first = (list) => list[0], last = (list) => list[list.length - 1];

// Stat rows (drawStatBars): `secs` fill against the longest time on the same page, `share` against 100%, `full` is a
// fact with a full bar. `shown` is the text after the label.
const secs = (label, value, shown = `${value} s`) => ({ label, icon: 'time', value, time: true, fmt: () => shown });
const share = (label, icon, value, shown = `${value}%`) => ({ label, icon, value, max: 100, fmt: () => shown });
const full = (label, icon, shown) => ({ label, icon, value: 1, max: 1, fmt: () => shown });

/** Every effect with a marker, in tab order. */
export function effectList() {
  const en = CONFIG.rules.enrage, k67 = CONFIG.enemies.sixseven.charge, nick = CONFIG.enemies.nick.censor;
  const E = CONFIG.enemies, S = CONFIG.fuelStation.spells, C = EFFECT_COLORS, D = CONFIG.defenses;
  const ksiSlow = D.ksi.levels.map((l) => pct(l.slow)), pool = D.catapult.pool, poolDps = D.catapult.levels.map((l) => l.poolDps);
  const freezes = ['Brain Freeze', 'Flash Freeze', 'Frozen Solid'].map((n) => perkFx('ksi', n));
  const anvil = perkFx('cannon', 'Anvil Shot'), grounding = perkFx('firework', 'Grounding Burst'), show = perkFx('firework', 'Showstopper');
  const scorch = perkFx('wizard', 'Scorched Earth'), wildfire = perkFx('wizard', 'Wildfire');
  const ring = perkFx('ra', 'Fire Ring'), inferno = perkFx('ra', 'Inferno Ring'), afterburn = perkFx('ra', 'Afterburn');
  const venom = perkFx('archer', 'Poison Tips'), lingering = perkFx('archer', 'Lingering Venom'), plague = perkFx('archer', 'Spreading Plague'), cloud = perkFx('archer', 'Toxic Cloud');
  const override = perkFx('flock', 'Override'), rattle = perkFx('sniper', 'Warning Shot'), mark = perkFx('sniper', 'Marked for Death');
  const bladeName = buildingName('boomerang'); // v0.23: the Blade Tower's Disarm perk Rattles too
  const disrupt = ['Static Slug', 'Long Blackout', 'Total Shutdown'].map((n) => masteryFx('sniper', n).disruptSeconds);
  const scatter = masteryFx('sniper', 'Scatter Charge'), overload = masteryFx('sniper', 'Overload Round');
  const frigo = E.frigo.chillAura, pork = E.pork.call, bob = E.bobrini.heal, feast = CONFIG.altar.hero.feast;
  const mage = CONFIG.mageAltar.levels.map((l) => l.heal), dj = CONFIG.dj.levels, bell = CONFIG.bell.levels;
  const sniperName = buildingName('sniper'), flockName = buildingName('flock'), fireworkName = buildingName('firework');
  const list = [
    { key: 'frozen', tab: 'hurt', name: 'Frozen', color: C.frozen, on: ON.enemies, look: 'Ice shards and a snowflake',
      text: `Frozen solid, it can't move or attack until it thaws. The ${S.freeze.name} spell freezes everything it lands on, and the ${buildingName('ksi')}'s Fully Frozen perks give its bottles a chance to freeze.`,
      stats: [secs(`${S.freeze.name} freeze`, S.freeze.duration), secs('Perk freeze', last(freezes).freezeSeconds, span(first(freezes).freezeSeconds, last(freezes).freezeSeconds, ' s')),
        share('Freeze chance', 'slow', pct(last(freezes).freezeChance), span(pct(first(freezes).freezeChance), pct(last(freezes).freezeChance), '%')),
        share('Damage taken', 'damage', pct(perkFx('ksi', 'Ice Shatter').frozenVuln), `+${pct(perkFx('ksi', 'Ice Shatter').frozenVuln)}%`)],
      facts: [{ label: 'Bosses', value: `${S.freeze.name}: slowed ${pct(S.freeze.bossSlow)}% instead` }],
      causes: [{ tag: 'Spell', icon: { spell: 'freeze' }, text: `${S.freeze.name} spell` }, { tag: 'Perk', icon: { building: 'ksi' }, text: `${buildingName('ksi')}: Fully Frozen perks` }] },
    { key: 'stunned', tab: 'hurt', name: 'Stunned', color: C.stunned, on: ON.both, look: 'Circling stars',
      text: `Knocked silly, it stops for a moment. A ${buildingName('cannon')} slams enemies into walls, a ${fireworkName} knocks flyers down, and ${E.lirili.name}'s Time Stop freezes your defenses.`,
      stats: [secs('Anvil Shot stun', anvil.slamStun), share('Slam damage', 'damage', pct(anvil.slamDamage), `+${pct(anvil.slamDamage)}%`),
        secs('Grounding Burst stun', grounding.groundFlyers), secs('Time Stop', E.lirili.timeStop.seconds)],
      facts: [{ label: 'Flyers', value: 'Grounded while stunned' }],
      causes: [{ tag: 'Perk', icon: { building: 'cannon' }, text: `${buildingName('cannon')}: Anvil Shot perk` }, { tag: 'Perk', icon: { building: 'firework' }, text: `${fireworkName}: Grounding Burst perk` },
        { tag: 'Boss', icon: { enemy: 'lirili' }, text: `${E.lirili.name}'s Time Stop stops your defenses` }] },
    { key: 'burning', tab: 'hurt', name: 'Burning', color: C.burning, on: ON.enemies, look: 'Flames',
      text: 'On fire, it loses health every second it burns. Fire from perks burns for a share of the tower\'s own damage, so stronger towers burn hotter.',
      stats: [full(`${S.heat.name}`, 'damage', `${S.heat.dps} a second`), secs('Tornado lasts', S.heat.duration),
        share('Burning ground', 'damage', pct(wildfire.burnDps), `${span(pct(scorch.burnDps), pct(wildfire.burnDps), '%')} a second`),
        secs('Ground burns', wildfire.burnDuration, span(scorch.burnDuration, wildfire.burnDuration, ' s')),
        share('Fire Ring', 'damage', pct(inferno.ringDps), `${span(pct(ring.ringDps), pct(inferno.ringDps), '%')} a second`),
        share('Afterburn', 'damage', pct(afterburn.afterburn), `${pct(afterburn.afterburn)}% for ${afterburn.afterburnSeconds} s`)],
      facts: [{ label: 'Perk fire', value: 'A share of the tower\'s damage' }],
      causes: [{ tag: 'Spell', icon: { spell: 'heat' }, text: `${S.heat.name} spell` }, { tag: 'Perk', icon: { building: 'wizard' }, text: `${buildingName('wizard')}: Scorched Earth perks` },
        { tag: 'Perk', icon: { building: 'ra' }, text: `${buildingName('ra')}: Fire Ring and Afterburn perks` }] },
    { key: 'shocked', tab: 'hurt', name: 'Shocked', color: C.shocked, on: ON.enemies, look: 'Sparks',
      text: `Just struck by lightning. The ${S.lightning.name} spell hits the enemies with the most health in its area, so save it for tanks and bosses.`,
      stats: [full('Strike damage', 'damage', `${S.lightning.damage}`), full('Enemies hit', 'hp', `${S.lightning.targets}`), full('Strike area', 'range', `${S.lightning.radius} tiles`)],
      facts: [{ label: 'Tougher waves', value: 'The strike hits harder' }],
      causes: [{ tag: 'Spell', icon: { spell: 'lightning' }, text: `${S.lightning.name} spell` }] },
    { key: 'poison', tab: 'hurt', name: 'Poisoned', color: C.poison, on: ON.enemies, look: 'Green bubbles',
      text: `Poisoned arrows hurt it every second for a few seconds after the hit. With the Venom perks, poison lasts longer, spreads when it dies, or hits everything in range.`,
      stats: [share('Poison damage', 'damage', pct(lingering.poisonDps), `${span(pct(venom.poisonDps), pct(lingering.poisonDps), '%')} a second`),
        secs('Lasts', lingering.poisonSeconds, span(venom.poisonSeconds, lingering.poisonSeconds, ' s')),
        full('Spreads', 'range', `${plague.poisonSpread} tiles`), secs('Toxic Cloud', cloud.cloudEvery, `every ${cloud.cloudEvery} s`)],
      facts: [{ label: 'Poison damage', value: 'A share of the arrow\'s damage' }],
      causes: [{ tag: 'Perk', icon: { building: 'archer' }, text: `${buildingName('archer')}: Venom perks` }] },
    { key: 'censored', tab: 'hurt', name: 'Censored', color: C.censored, on: ON.defenses, look: 'A black bar',
      text: `A giant censor bar covers your defense and it can't attack. ${E.nick.name} censors the strongest defenses near him, more of them once he's hurt. Heroes and spells are never censored.`,
      stats: [secs('Lasts', nick.seconds), full('Defenses hit', 'damage', `${nick.count}, then ${nick.hurtCount}`), secs('Censors every', nick.every), full('Reach', 'range', `${nick.radius} tiles`)],
      facts: [{ label: 'More when hurt', value: `Below ${pct(nick.hurtAt)}% health` }],
      causes: [{ tag: 'Boss', icon: { enemy: 'nick' }, text: `${E.nick.name}` }] },
    { key: 'chilled', tab: 'weak', name: 'Chilled', color: C.chilled, on: ON.both, look: 'A snowflake',
      text: `Chilled enemies move and attack slower. ${E.frigo.name}'s cold chills your defenses near him so they attack slower. Slows never stack: the strongest one counts.`,
      stats: [share('KSI slow', 'slow', last(ksiSlow), span(first(ksiSlow), last(ksiSlow), '%')), secs('Lasts', D.ksi.chill.seconds),
        share('On bosses', 'slow', pct(D.ksi.chill.bossShare), `${pct(D.ksi.chill.bossShare)}% of the slow`),
        share(`${E.frigo.name}`, 'slow', frigo.slowPct, `${frigo.slowPct}% slower attacks`), full('Cold reach', 'range', `${frigo.radius} tiles`)],
      facts: [{ label: 'Stacking', value: 'The strongest slow counts' }],
      causes: [{ tag: 'Defense', icon: { building: 'ksi' }, text: `${buildingName('ksi')} bottles chill enemies` }, { tag: 'Enemy', icon: { enemy: 'frigo' }, text: `${E.frigo.name} chills your defenses` }] },
    { key: 'brainrot', tab: 'weak', name: 'Brainrotted', color: C.brainrot, on: ON.defenses, look: 'A cyan swirl',
      text: `A defense hit by the ${E.sixseven.name}'s charged throw attacks slower for a while. With ${E.frigo.name}'s chill, only the stronger one counts. Stop him before his ${ordinal(k67.every)} throw.`,
      stats: [share('Attacks slower', 'slow', k67.brainrot.slowPct), secs('Lasts', k67.brainrot.seconds), full('Charged throw', 'damage', `every ${ordinal(k67.every)}`)],
      facts: [{ label: 'With a chill', value: 'The stronger one counts' }],
      causes: [{ tag: 'Enemy', icon: { enemy: 'sixseven' }, text: `${E.sixseven.name}'s charged 67` }] },
    { key: 'oiled', tab: 'weak', name: 'Oiled', color: C.oiled, on: ON.enemies, look: 'Orange drips',
      text: `Standing in ${buildingName('catapult')}'s oil, it slows down and takes damage every second. With the Splash Zone perk, its shots hit oiled enemies twice as hard.`,
      stats: [share('Slow', 'slow', pct(pool.slow)), secs('Pool lasts', pool.duration), full('Pool damage', 'damage', `${span(first(poolDps), last(poolDps))} a second`),
        share('Splash Zone', 'damage', pct(perkFx('catapult', 'Splash Zone').poolBonus), `+${pct(perkFx('catapult', 'Splash Zone').poolBonus)}% damage`)],
      facts: [{ label: 'Pool size', value: `${pool.radius} tiles` }],
      causes: [{ tag: 'Defense', icon: { building: 'catapult' }, text: `${buildingName('catapult')}'s oil pools` }] },
    { key: 'hacked', tab: 'weak', name: 'Hacked', color: C.hacked, on: ON.enemies, look: 'Purple glitches',
      text: `Taken over by a ${flockName}, it stops attacking your village and fights the enemies next to it instead. The Override perk hacks the toughest enemy in range.`,
      stats: [secs('Lasts', override.overrideSeconds), secs('Hacks every', override.overrideEvery), full('Target', 'hp', 'The toughest in range')],
      facts: [{ label: 'It fights', value: 'The enemies next to it' }],
      causes: [{ tag: 'Perk', icon: { building: 'flock' }, text: `${flockName}: Override perk` }] },
    { key: 'silenced', tab: 'weak', name: 'Silenced', color: C.silenced, on: ON.both, look: 'A grey badge',
      text: `It can't attack for a moment. A ${fireworkName} dazzles enemies so they keep walking without hitting, and ${E.pork.name}'s call silences ${flockName}s: no marks, reveals or auras.`,
      stats: [secs('Showstopper', show.disarm), secs(`${E.pork.name}'s call`, pork.seconds), full('Call reach', 'range', `${pork.radius} tiles`), secs('Calls every', pork.cooldown)],
      facts: [{ label: 'Silenced enemies', value: 'Keep walking' }],
      causes: [{ tag: 'Perk', icon: { building: 'firework' }, text: `${fireworkName}: Showstopper perk` }, { tag: 'Enemy', icon: { enemy: 'pork' }, text: `${E.pork.name} silences ${flockName}s` }] },
    // v0.22: the Sniper Tower and its Railgun Spire
    { key: 'rattled', tab: 'weak', name: 'Rattled', color: C.rattled, on: ON.enemies, look: 'A sweat drop',
      text: `Shaken by a ${sniperName}'s near miss or a ${bladeName}'s boomerang, it deals less damage for a few seconds. Good for keeping heavy hitters off your walls.`,
      stats: [share('Damage dealt', 'damage', pct(rattle.rattleOnHit), `-${pct(rattle.rattleOnHit)}%`), secs('Lasts', rattle.rattleSeconds)],
      facts: [{ label: 'Comes from', value: 'Every hit with the perk' }],
      causes: [{ tag: 'Perk', icon: { building: 'sniper' }, text: `${sniperName}: Warning Shot perk` }, { tag: 'Perk', icon: { building: 'boomerang' }, text: `${bladeName}: Disarm perk` }] },
    { key: 'marked', tab: 'weak', name: 'Marked', color: C.marked, on: ON.enemies, look: 'A red crosshair',
      text: `A red crosshair tells every defense in range to shoot it first, and it takes extra damage. The ${sniperName} marks each enemy it hits.`,
      stats: [share('Damage taken', 'damage', pct(mark.markVuln), `+${pct(mark.markVuln)}%`), secs('Lasts', mark.markSeconds), full('Priority', 'mark', 'Shot first')],
      facts: [{ label: 'Who shoots it', value: 'Every defense in range' }],
      causes: [{ tag: 'Perk', icon: { building: 'sniper' }, text: `${sniperName}: Marked for Death perk` }] },
    { key: 'disrupted', tab: 'weak', name: 'Disrupted', color: C.disrupted, on: ON.enemies, look: 'Static sparks',
      text: `Its ability is shut off: no healing, calling or censoring while it lasts. The ${CONFIG.merges.sniper.name}'s Disruptor Mastery puts it on whatever its Rail Shot hits.`,
      stats: [secs('Lasts', last(disrupt), span(first(disrupt), last(disrupt), ' s')), share('On bosses', 'time', pct(CONFIG.merges.sniper.rail.bossDisrupt), `${pct(CONFIG.merges.sniper.rail.bossDisrupt)}% as long`),
        full('Spreads', 'range', `${scatter.disruptRadius} tiles`), share('Damage taken', 'damage', pct(overload.disruptVuln), `+${pct(overload.disruptVuln)}%`)],
      facts: [{ label: 'Abilities', value: 'Off while it lasts' }],
      causes: [{ tag: 'Mastery', icon: { building: 'sniper' }, text: `${CONFIG.merges.sniper.name}: Disruptor Mastery` }] },
    { key: 'enraged', tab: 'weak', name: 'Enraged', color: ENRAGED_COLOR, on: ON.enemies, look: 'A red mark',
      text: `A wave still going ${en.after} seconds after its last enemy came in gets angrier by the moment. Its enemies hit harder and move faster, so finish waves fast.`,
      stats: [secs('Starts after', en.after), full('Damage', 'damage', `up to x${en.maxDamage}`), full('Speed', 'speed', `up to x${en.maxSpeed}`), secs('Grows every', en.ramp)],
      facts: [{ label: 'Ends', value: 'When the wave is over' }],
      causes: [{ tag: 'Waves', icon: { texture: 'ui_stat_time' }, text: `A wave that runs past ${en.after} s` }] },
    { key: 'heal', tab: 'boost', name: 'Healing', color: C.heal, on: ON.both, look: 'Green pluses',
      text: `It gets health back. The ${S.heal.name} spell heals your village and heroes, the ${buildingName('mageAltar').replace(/ Altar$/, '')} heals your village, and ${E.bobrini.name} heals the enemies around it.`,
      stats: [share(`${S.heal.name}`, 'heal', S.heal.healPctPerSec, `${S.heal.healPctPerSec}% a second`), secs(`${S.heal.name} lasts`, S.heal.duration),
        full('Sanctuary Aura', 'heal', `${span(first(mage), last(mage))} a second`), share('Coconut Water', 'heal', pct(bob.pct), `${pct(bob.pct)}% a hit`)],
      facts: [{ label: 'Enemy bosses', value: `Healed ${pct(bob.bossPct)}% a hit` }],
      causes: [{ tag: 'Spell', icon: { spell: 'heal' }, text: `${S.heal.name} spell` }, { tag: 'Hero', icon: { building: 'mageAltar' }, text: `${buildingName('mageAltar').replace(/ Altar$/, '')}'s Sanctuary Aura` },
        { tag: 'Enemy', icon: { enemy: 'bobrini' }, text: `${E.bobrini.name} heals enemies` }] },
    { key: 'rage', tab: 'boost', name: 'Rage', color: C.rage, on: ON.yours, look: 'An anger mark',
      text: `Raging, it attacks faster and hits harder. The ${S.rage.name} spell rages the defenses and heroes in its area, and Brisket Feast rages the Brisket King himself.`,
      stats: [share('Fire rate', 'speed', S.rage.fireRatePct, `+${S.rage.fireRatePct}%`), share('Damage', 'damage', S.rage.damagePct, `+${S.rage.damagePct}%`), secs('Lasts', S.rage.duration),
        share('Feast damage', 'damage', feast.damagePct, `+${feast.damagePct}%`), share('Feast speed', 'speed', feast.speedPct, `+${feast.speedPct}%`), secs('Feast lasts', feast.boostSeconds)],
      facts: [{ label: 'Spell area', value: `${S.rage.radius} tiles` }],
      causes: [{ tag: 'Spell', icon: { spell: 'rage' }, text: `${S.rage.name} spell` }, { tag: 'Hero', icon: { building: 'altar' }, text: 'Brisket Feast' }] },
    { key: 'haste', tab: 'boost', name: 'Haste', color: C.haste, on: ON.yours, look: 'Pink arrows',
      text: `It works faster. ${buildingName('dj')}'s Drop the Beat makes defenses in range fire faster, and ringing the ${buildingName('bell')} speeds up Mines and Shake Collectors.`,
      stats: [share('Drop the Beat', 'speed', last(dj).beatPct, `+${span(first(dj).beatPct, last(dj).beatPct, '%')} fire rate`), secs('Beat lasts', last(dj).beatSeconds, span(first(dj).beatSeconds, last(dj).beatSeconds, ' s')),
        full('Bell ring', 'speed', `x${first(bell).ringBoost}-x${last(bell).ringBoost} income`), secs('Ring lasts', last(bell).ringSeconds, span(first(bell).ringSeconds, last(bell).ringSeconds, ' s'))],
      facts: [{ label: 'Higher levels', value: 'Stronger and longer' }],
      causes: [{ tag: 'Building', icon: { building: 'dj' }, text: 'Drop the Beat speeds up defenses' }, { tag: 'Building', icon: { building: 'bell' }, text: 'The Village Bell speeds up Mines and Shake Collectors' }] }
  ];
  // A time bar fills against the longest time on its own page.
  for (const fx of list) {
    const longest = Math.max(0, ...fx.stats.filter((r) => r.time).map((r) => r.value));
    for (const r of fx.stats) if (r.time) r.max = longest;
  }
  return list;
}

/** 7 -> "7th". */
function ordinal(n) {
  const t = n % 100, o = n % 10;
  return `${n}${t >= 11 && t <= 13 ? 'th' : o === 1 ? 'st' : o === 2 ? 'nd' : o === 3 ? 'rd' : 'th'}`;
}

/** The effects in a tab, in order. */
export const effectTabKinds = (tab) => effectList().filter((e) => e.tab === tab).map((e) => e.key);

/** An effect by its key. */
export const effectInfo = (key) => effectList().find((e) => e.key === key) || null;

/** The tab an effect is in. */
export const effectCategoryOf = (key) => effectInfo(key)?.tab || EFFECT_TABS[0].key;
