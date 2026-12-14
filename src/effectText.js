// The How to Play Effects tab (v0.20, Brady: the Enemies tab's look): every effect that has a marker over a unit
// (src/objects/EffectMarks.js), in three category tabs, each a card that opens its page: the marker big in its color,
// what it does, what it shows on and what causes it. Player text: short, no parentheses (README "Writing player text").
// A cause's icon: { spell } a Fuel Station spell, { building } a building type's picture, { enemy } an enemy's,
// { texture } any picture. A ui_effect_<key> picture, once it's in public/assets/images/ui/, replaces the drawn marker
// on the card and the page.
import { CONFIG } from './config.js';
import { EFFECT_COLORS } from './effectColors.js';
import { buildingName } from './logic/buildings.js';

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

/** Every effect with a marker, in tab order. */
export function effectList() {
  const en = CONFIG.rules.enrage, k67 = CONFIG.enemies.sixseven.charge.brainrot, nick = CONFIG.enemies.nick;
  const E = CONFIG.enemies, S = CONFIG.fuelStation.spells, C = EFFECT_COLORS;
  return [
    { key: 'frozen', tab: 'hurt', name: 'Frozen', color: C.frozen, on: ON.enemies, look: 'Ice shards and a snowflake',
      text: 'Frozen solid, it can\'t move or attack.',
      causes: [{ icon: { spell: 'freeze' }, text: `${S.freeze.name} spell` }, { icon: { building: 'ksi' }, text: `${buildingName('ksi')}: Fully Frozen perks` }] },
    { key: 'stunned', tab: 'hurt', name: 'Stunned', color: C.stunned, on: ON.enemies, look: 'Circling stars',
      text: 'It stops for a moment.',
      causes: [{ icon: { building: 'cannon' }, text: `${buildingName('cannon')}: Anvil Shot perk` }, { icon: { building: 'firework' }, text: `${buildingName('firework')}: Grounding Burst perk` }] },
    { key: 'burning', tab: 'hurt', name: 'Burning', color: C.burning, on: ON.enemies, look: 'Flames',
      text: 'Fire hurts it over time.',
      causes: [{ icon: { spell: 'heat' }, text: `${S.heat.name} spell` }, { icon: { building: 'wizard' }, text: `${buildingName('wizard')}: Scorched Earth perks` },
        { icon: { building: 'ra' }, text: `${buildingName('ra')}: Fire Ring and Afterburn perks` }] },
    { key: 'shocked', tab: 'hurt', name: 'Shocked', color: C.shocked, on: ON.enemies, look: 'Sparks',
      text: 'Just struck by lightning.',
      causes: [{ icon: { spell: 'lightning' }, text: `${S.lightning.name} spell` }] },
    { key: 'poison', tab: 'hurt', name: 'Poisoned', color: C.poison, on: ON.enemies, look: 'Green bubbles',
      text: 'Poison hurts it over time.',
      causes: [{ icon: { building: 'archer' }, text: `${buildingName('archer')}: Venom perks` }] },
    { key: 'censored', tab: 'hurt', name: 'Censored', color: C.censored, on: ON.defenses, look: 'A black bar',
      text: `A defense can't attack for ${nick.censor.seconds} s.`,
      causes: [{ icon: { enemy: 'nick' }, text: `${nick.name}` }] },
    { key: 'chilled', tab: 'weak', name: 'Chilled', color: C.chilled, on: ON.both, look: 'A snowflake',
      text: 'It moves and attacks slower.',
      causes: [{ icon: { building: 'ksi' }, text: `${buildingName('ksi')} bottles chill enemies` }, { icon: { enemy: 'frigo' }, text: `${E.frigo.name} chills your defenses` }] },
    { key: 'brainrot', tab: 'weak', name: 'Brainrotted', color: C.brainrot, on: ON.defenses, look: 'A cyan swirl',
      text: `A defense attacks ${k67.slowPct}% slower for ${k67.seconds} s.`,
      causes: [{ icon: { enemy: 'sixseven' }, text: `${E.sixseven.name}'s charged 67` }] },
    { key: 'oiled', tab: 'weak', name: 'Oiled', color: C.oiled, on: ON.enemies, look: 'Orange drips',
      text: 'Soaked in oil, it takes extra damage.',
      causes: [{ icon: { building: 'catapult' }, text: `${buildingName('catapult')}'s oil pools` }] },
    { key: 'hacked', tab: 'weak', name: 'Hacked', color: C.hacked, on: ON.enemies, look: 'Purple glitches',
      text: 'It stops and fights the enemies around it.',
      causes: [{ icon: { building: 'flock' }, text: `${buildingName('flock')}: Override perk` }] },
    { key: 'silenced', tab: 'weak', name: 'Silenced', color: C.silenced, on: ON.both, look: 'A grey badge',
      text: 'It can\'t attack for a moment.',
      causes: [{ icon: { building: 'firework' }, text: `${buildingName('firework')}: Showstopper perk` }, { icon: { enemy: 'pork' }, text: `${E.pork.name} silences ${buildingName('flock')}s` }] },
    // v0.22: the Sniper Tower and its Railgun Spire
    { key: 'rattled', tab: 'weak', name: 'Rattled', color: C.rattled, on: ON.enemies, look: 'A sweat drop',
      text: 'Shaken by a near miss, it deals less damage.',
      causes: [{ icon: { building: 'sniper' }, text: `${buildingName('sniper')}: Warning Shot perk` }] },
    { key: 'marked', tab: 'weak', name: 'Marked', color: C.marked, on: ON.enemies, look: 'A red crosshair',
      text: 'Every defense in range shoots it first, and it takes more damage.',
      causes: [{ icon: { building: 'sniper' }, text: `${buildingName('sniper')}: Marked for Death perk` }] },
    { key: 'disrupted', tab: 'weak', name: 'Disrupted', color: C.disrupted, on: ON.enemies, look: 'Static sparks',
      text: "It can't use its ability, like healing, calling or censoring.",
      causes: [{ icon: { building: 'sniper' }, text: `${CONFIG.merges.sniper.name}: Disruptor Mastery` }] },
    { key: 'enraged', tab: 'weak', name: 'Enraged', color: ENRAGED_COLOR, on: ON.enemies, look: 'A red mark',
      text: `A wave past ${en.after} seconds hits harder and moves faster. End it quick.`,
      causes: [{ icon: { texture: 'ui_stat_time' }, text: `A wave that runs past ${en.after} s` }] },
    { key: 'heal', tab: 'boost', name: 'Healing', color: C.heal, on: ON.both, look: 'Green pluses',
      text: 'It gets health back.',
      causes: [{ icon: { spell: 'heal' }, text: `${S.heal.name} spell` }, { icon: { building: 'mageAltar' }, text: `${buildingName('mageAltar').replace(/ Altar$/, '')}'s Sanctuary Aura` },
        { icon: { enemy: 'bobrini' }, text: `${E.bobrini.name} heals enemies` }] },
    { key: 'rage', tab: 'boost', name: 'Rage', color: C.rage, on: ON.yours, look: 'An anger mark',
      text: 'It attacks faster and hits harder.',
      causes: [{ icon: { spell: 'rage' }, text: `${S.rage.name} spell` }, { icon: { building: 'altar' }, text: 'Brisket Feast' }] },
    { key: 'haste', tab: 'boost', name: 'Haste', color: C.haste, on: ON.yours, look: 'Pink arrows',
      text: 'It works faster.',
      causes: [{ icon: { building: 'dj' }, text: 'Drop the Beat speeds up defenses' }, { icon: { building: 'bell' }, text: 'The Village Bell speeds up Mines and Shake Collectors' }] }
  ];
}

/** The effects in a tab, in order. */
export const effectTabKinds = (tab) => effectList().filter((e) => e.tab === tab).map((e) => e.key);

/** An effect by its key. */
export const effectInfo = (key) => effectList().find((e) => e.key === key) || null;

/** The tab an effect is in. */
export const effectCategoryOf = (key) => effectInfo(key)?.tab || EFFECT_TABS[0].key;
