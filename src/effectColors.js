// One color per effect, game-wide (v0.16.0, design doc section 11 + 15): the spell domes, the tints on enemies,
// buildings, heroes and gnomes, the pools, the Sky Net and the effect particles all read their color from here, so a
// player learns one color per effect. Pure (no Phaser): tested in tests/effectColors.test.js.
//
// A unit under several effects shows only the highest one in EFFECT_PRIORITY. A tint never goes more than
// BLEND_CAP of the way toward its color (FROZEN_CAP for frozen solid), so every picture stays recognizable.

/** The effect colors (0xRRGGBB). */
export const EFFECT_COLORS = {
  rage: 0xb45cff,       // Karuba Coffee (rage spell), Brisket Feast: defenses, heroes
  haste: 0xff7ad9,      // DJ Babyface's Drop the Beat: defenses; gnomes working near a DJ; Bitcoin Mines and Shake
                        // Collectors while the Village Bell's boost runs (v0.19.3)
  heal: 0x5fe07a,       // Donut (heal spell), Sanctuary Aura, Bobrini: buildings, heroes, enemies
  invincible: 0xffffff, // Arcane Aegis: white flashes on the buildings in the aura
  hidden: 0x9a6a4a,     // Chocolate Milk (invisibility), Encore Cloak, Mr. Least: see-through + cocoa shimmer
  chilled: 0xbfe6ff,    // Frigo Camillo's aura, KSI bottles, Shatter marks, any other slow
  stunned: 0xffe14a,    // Quandale's dash, traps, Anvil slam
  silenced: 0x9a9a9a,   // John Pork's call (F.L.O.C.K), Showstopper's disarm
  frozen: 0x6fc8ff,     // Ice Bag (freeze spell), KSI Fully Frozen: solid
  burning: 0xff5a2a,    // Rah, Spicy Tornado (heat spell), fire pools, Incendiary, bleed, Melt Armor
  shocked: 0xffe14a,    // Energy Drink (lightning spell), 0.6 s
  oiled: 0xffb02e,      // the Diddypult's oil pools
  netted: 0x2ed3c0,     // the Missile Silo's Sky Net
  pinned: 0xa9b4c2,     // Locklair Citadel's Ballista Bolt, Harpoon reel, grounded flyers
  goo: 0xe040c0,        // enraged by Grimace Golem's goo
  knockback: 0xcd8a3a,  // the Village Bell's pulse, 0.3 s
  spinning: 0xf5e6c8,   // Ballerina Cappuccina's Pirouette: cream foam
  poison: 0xa6e22e,     // Locklair Venom: toxic lime (kept apart from heal green)
  vulnerable: 0xff4d6d, // Hex, Spotlight, Tenderizer, net / freeze vulnerability: a crimson outline, not a tint
  hacked: 0xc58cff,     // F.L.O.C.K Override: keeps its violet
  dazzled: 0xff3fa4,    // v0.17: dazzled by the Rizzler: hot pink with hearts (a defense shooting its own side)
  zeroG: 0x7a6bff,      // v0.18: floating in Captain Case-O's Zero-G: a cool violet (the column shares it)
  brainrot: 0x38e4ff,   // v0.19.5: Brainrotted by the 67 Kid's charged 67: his electric cyan (a swirl marker sets it apart from chill)
  censored: 0x4a4458,   // v0.19.6: Censored by Nick Eh 30: a dim charcoal, under a black bar of white asterisks
  rattled: 0xc9b27a,    // v0.22: Rattled by a Sniper Tower's Warning Shot: sandbag khaki, a sweat drop
  marked: 0xff2a2a,     // v0.22: Marked for Death by a Sniper Tower: laser red, a crosshair
  disrupted: 0xd0c4ff   // v0.22: Disrupted by a Railgun Spire: static lavender, sparks
};

/** Other effects found in the code, mapped to the nearest color above. */
export const EFFECT_ALIASES = {
  feast: 'rage',
  beat: 'haste',
  bleed: 'burning',
  melt: 'burning',
  fire: 'burning',
  heat: 'burning',
  disarmed: 'silenced',
  grounded: 'pinned',
  reeled: 'pinned',
  shatter: 'chilled',
  slowed: 'chilled',
  chill: 'chilled',
  freeze: 'frozen',
  invisibility: 'hidden',
  cloak: 'hidden',
  lightning: 'shocked',
  oil: 'oiled',
  net: 'netted',
  pin: 'pinned',
  stun: 'stunned',
  spin: 'spinning',
  aegis: 'invincible',
  dazzle: 'dazzled',
  censor: 'censored'
};

/** A unit with several effects shows the first of these it has (the outline-only vulnerable mark is drawn apart). */
export const EFFECT_PRIORITY = [
  'frozen', 'zeroG', 'stunned', 'dazzled', 'invincible', 'hidden', 'spinning', 'shocked', 'burning',
  // the rest: short flashes first, then holds, then lasting states, then buffs
  'knockback', 'heal', 'netted', 'pinned', 'censored', 'marked', 'hacked', 'disrupted', 'goo', 'poison', 'oiled', 'brainrot', 'chilled', 'rattled', 'silenced', 'rage', 'haste'
];

/** Each spell's effect: its dome, its glyphs and its tints share that color. */
export const SPELL_EFFECTS = { rage: 'rage', heal: 'heal', freeze: 'frozen', heat: 'burning', invisibility: 'hidden', lightning: 'shocked' };

/** How far a tint may go toward an effect's color (0 = none, 1 = the full color). */
export const BLEND_CAP = 0.55;
export const FROZEN_CAP = 0.7;

/** The canonical effect name ('bleed' -> 'burning'), or null for an unknown one. */
export function effectKey(effect) {
  if (!effect) return null;
  if (EFFECT_COLORS[effect] !== undefined) return effect;
  const a = EFFECT_ALIASES[effect];
  return a && EFFECT_COLORS[a] !== undefined ? a : null;
}

/** An effect's color (aliases resolved), or `fallback` for an unknown one. */
export function effectColor(effect, fallback = 0xffffff) {
  const k = effectKey(effect);
  return k ? EFFECT_COLORS[k] : fallback;
}

/** '#rrggbb' for text (floating glyphs, numbers) in an effect's color. */
export function effectCss(effect) {
  return `#${effectColor(effect).toString(16).padStart(6, '0')}`;
}

/** The highest-priority effect among `effects` (names or aliases), or null. */
export function topEffect(effects) {
  if (!effects) return null;
  const have = new Set();
  for (const e of effects) { const k = effectKey(e); if (k) have.add(k); }
  return EFFECT_PRIORITY.find((k) => have.has(k)) || null;
}

/** The most an effect's tint may blend toward its color. */
export const blendCap = (effect) => (effectKey(effect) === 'frozen' ? FROZEN_CAP : BLEND_CAP);

/** Blend two 0xRRGGBB colors (t = 0: a, t = 1: b). */
export function mixColor(a, b, t) {
  const ch = (s) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

/** Multiply two 0xRRGGBB colors channel by channel (a tint on a tint, e.g. an effect under moonlight). */
export function multiplyColor(a, b) {
  const ch = (s) => Math.round((((a >> s) & 255) * ((b >> s) & 255)) / 255);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

/**
 * The sprite tint for an effect: white blended toward its color by `strength` (0..1) of its cap, then multiplied by
 * the scene's light (`ambient`: white by day, moonlit at night). Unknown effect: just the light.
 */
export function effectTint(effect, { strength = 1, ambient = 0xffffff } = {}) {
  const k = effectKey(effect);
  if (!k) return ambient;
  const t = blendCap(k) * Math.max(0, Math.min(1, strength));
  return multiplyColor(ambient, mixColor(0xffffff, EFFECT_COLORS[k], t));
}

/**
 * The effects on an enemy, read from its state (logic sets these fields). `netted`: caught in an open Sky Net (the
 * nets keep their own list). Vulnerable and the F.L.O.C.K mark are drawn apart (outline, eye), so they're not here.
 */
export function enemyEffects(e, { netted = false } = {}) {
  if (!e) return [];
  const out = [];
  const pinned = e.pinT > 0 || e.reelT > 0 || e.grounded > 0;
  if (e.frozenT > 0) out.push('frozen');
  const floating = e.floatT > 0; // (Zero-G holds too: it shows in its own violet)
  if (floating) out.push('zeroG');
  if (e.held > 0 && !pinned && !floating) out.push('stunned'); // (a Ballista Bolt's pin also holds: it shows as pinned)
  if (e.hidden) out.push('hidden');
  if (e.spinT > 0) out.push('spinning');
  if (e.shockT > 0) out.push('shocked');
  if (e.burnTime > 0 || e.inFireT > 0 || e.heatT > 0 || e.meltTimer > 0) out.push('burning');
  if (e.knockFlashT > 0) out.push('knockback');
  if (e.healFlashT > 0) out.push('heal');
  if (netted) out.push('netted');
  if (pinned) out.push('pinned');
  if (e.hackedT > 0) out.push('hacked');
  if (e.gooT > 0) out.push('goo');
  if (e.poisonTime > 0) out.push('poison');
  if (e.inPoolT > 0) out.push('oiled');
  if (e.chillT > 0 || e.shatterT > 0 || e.slowTimer > 0) out.push('chilled');
  if (e.disarmT > 0) out.push('silenced');
  if (e.sniperMarkT > 0) out.push('marked');   // v0.22 Sniper Tower: Marked for Death
  if (e.disruptT > 0) out.push('disrupted');   // v0.22 Railgun Spire: Disruptor
  if (e.rattleT > 0) out.push('rattled');      // v0.22 Sniper Tower: Warning Shot
  return out;
}

/**
 * The effects on a building. `defense`: Frigo's chill only slows defenses. `damaged`: a heal shows only while it
 * actually heals (below full health), as before. `boosted`: a Bitcoin Mine or Shake Collector the Village Bell's ring
 * is boosting (the caller knows the village: bell.js isBellRinging), shown as haste (v0.19.3).
 */
export function buildingEffects(b, { defense = true, damaged = true, boosted = false } = {}) {
  if (!b || b.destroyed) return [];
  const out = [];
  if (b.stunT > 0) out.push('stunned');
  if (b.dazzleT > 0) out.push('dazzled');
  if (b.censorT > 0) out.push('censored'); // v0.19.6: Nick Eh 30 (nick.js)
  if (b._mageAegis) out.push('invincible');
  if (b.spellInvisT > 0) out.push('hidden');
  if ((b.spellHealT > 0 || b._auraHealT > 0) && damaged) out.push('heal');
  if (b.brainrotT > 0 && defense) out.push('brainrot'); // v0.19.5: the 67 Kid (sixSeven.js)
  if (b.frigoSlow > 0 && defense) out.push('chilled');
  if (b.silencedT > 0) out.push('silenced');
  if (b.spellRageT > 0) out.push('rage');
  if (b.djBoostT > 0 || boosted) out.push('haste');
  return out;
}

/**
 * The effects on a hero: Brisket Feast (rage), Encore Cloak (hidden), Frigo's chill, Sanctuary Aura's heal, and since
 * v0.24 the friendly spells: Karuba Coffee (rage), Donut (heal) and Chocolate Milk (hidden).
 */
export function heroEffects(h) {
  if (!h) return [];
  const out = [];
  if (h.cloakT > 0 || h.spellInvisT > 0) out.push('hidden');
  if (h._auraHealT > 0 || h.spellHealT > 0) out.push('heal');
  if (h.frigoSlow > 0) out.push('chilled');
  if (h.spellRageT > 0) out.push('rage');
  if (h.boostT > 0) out.push('feast');
  return out;
}
