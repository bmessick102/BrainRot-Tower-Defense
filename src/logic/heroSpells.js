// v0.24 (Brady): the friendly spells reach the heroes too. Karuba Coffee (Rage) makes a walking hero inside it attack
// faster and harder, Donut (Heal) heals it and Chocolate Milk (Invisibility) hides it from enemies (spells.js applyZone
// marks it; heroes.js fightableHeroes / hitHero read the hiding). The Locklair Mage is his building, so the spells mark
// his altar the way they mark a defense. Freeze, Heat and Lightning still only touch enemies.
// The marks use the same fields as a building's (spellRageT / spellRagePct / spellRageDmgPct), so these helpers read a
// walking hero or the Mage's altar alike. No imports: every hero module can use them.

/** How much faster a hero (or the Mage's altar) attacks under Rage: a multiplier on its cooldown's countdown. */
export function rageRate(o) {
  return o && o.spellRageT > 0 ? 1 + (o.spellRagePct || 0) / 100 : 1;
}

/** How much harder a hero (or the Mage's altar) hits under Rage. */
export function rageDamage(o) {
  return o && o.spellRageT > 0 ? 1 + (o.spellRageDmgPct || 0) / 100 : 1;
}

/** Is this walking hero hidden by an Invisibility spell (enemies can't target or hurt it)? */
export function spellHidden(h) {
  return !!h && h.spellInvisT > 0;
}
