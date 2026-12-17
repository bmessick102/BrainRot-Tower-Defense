// The Village Hall's RV Lab tree (v0.17, src/abilityConfig.js registerPerkTree('townHall')):
//   - Command:  for ABILITY_RULES.hallRallySeconds after the player casts a spell (the rally), defenses near the hall
//               fire faster (and hit harder at tier 5); a spell slot (spells.js reads it). Tied to a cast, not
//               always on, so it rewards play: a village left alone gets nothing from it.
//   - Treasury: the hall's Bitcoin and Shakes trickle, every storage's capacity, a share of the wave's bounty again.
//   - Bulwark:  less damage when low (combat.js lowHpArmor), thorns (enemies.js), and the Royal Stomp: once a raid,
//               when the hall drops below ABILITY_RULES.hallShock.below of its health, it shoves nearby enemies back
//               and stuns them (and heals the walls around it with Emergency Repairs; again lower with Unbreakable).
// The hall has no Overdrive: its health only matters when the village is already losing.
import { ABILITY_RULES } from '../abilityConfig.js';
import { abilityFx } from './abilities.js';
import { isDefense, maxHp } from './buildings.js';
import { footprintCenter, distanceToFootprint } from './grid.js';
import { auraCovers } from './coverage.js';
import { distance } from './iso.js';
import { applyStun } from './motion.js';
import { pushFromBell } from './bell.js';
import { emit, isWaveActive } from './util.js';

const EMPTY = Object.freeze({});

/** The village's Village Hall (or null). */
export function hallOf(state) {
  return (state.buildings || []).find((b) => b.type === 'townHall') || null;
}

/** What the Village Hall's tiers do ({} with none). */
export function hallFx(state) {
  const th = hallOf(state);
  return th ? abilityFx(th) : EMPTY;
}

/** Vault Annex: every Storage and Shake Storage holds this much more (1 = none). */
export function villageCapMult(state) {
  return state ? 1 + (hallFx(state).villageCapPct || 0) / 100 : 1;
}

/** A spell was cast (spells.js castSpell): the hall's Command rallies the defenses around it for a while. */
export function startHallRally(state) {
  const th = hallOf(state);
  if (!th || th.destroyed || !abilityFx(th).hallAuraPct) return;
  state.hallRallyT = ABILITY_RULES.hallRallySeconds;
  const c = footprintCenter(th);
  emit(state, 'hallRally', { id: th.id, x: c.x, y: c.y, radius: abilityFx(th).hallAuraRadius });
}

/**
 * Command: while a rally lasts (state.hallRallyT, not saved), marks every standing defense within the hall's reach
 * with b._hallAura (fire rate %) and b._hallDmg (damage %), read by towerFireInterval / towerDamageMult. A destroyed
 * hall gives nothing.
 */
export function stepHallAura(state, dt = 0) {
  if (state.hallRallyT > 0) state.hallRallyT = Math.max(0, state.hallRallyT - dt);
  const th = hallOf(state);
  const fx = th && !th.destroyed && state.hallRallyT > 0 ? abilityFx(th) : EMPTY;
  const pct = fx.hallAuraPct || 0, dmg = fx.hallAuraDmgPct || 0;
  const c = pct || dmg ? footprintCenter(th) : null;
  for (const b of state.buildings) {
    if (!isDefense(b.type)) continue;
    const near = c && !b.destroyed && auraCovers(b, c.x, c.y, fx.hallAuraRadius); // v0.24: half its footprint or more
    b._hallAura = near ? pct : 0;
    b._hallDmg = near ? dmg : 0;
  }
}

/** War Chest: Bitcoin paid again when a wave is beaten (a share of the bounty it earned, already discounted). */
export function warChestPay(state, bounty) {
  const th = hallOf(state);
  const pct = th && !th.destroyed ? abilityFx(th).warChestPct || 0 : 0;
  return pct ? (bounty || 0) * pct / 100 : 0;
}

/**
 * Royal Stomp: called by damageBuilding when the hall is about to take `dmg`. The hit that takes it under the line
 * (even a fatal one) sets the stomp off first, once a raid (Unbreakable: a second time under the lower line).
 * Returns true when it went off.
 */
export function hallStompCheck(state, th, dmg) {
  const fx = abilityFx(th);
  if (!fx.hallShock || !isWaveActive(state)) return false;
  const R = ABILITY_RULES.hallShock;
  const used = th.hallStomps || 0;
  const line = used === 0 ? R.below : used === 1 && fx.hallShockTwice ? R.again : 0;
  if (!line || th.hp - dmg >= maxHp(th) * line) return false;
  th.hallStomps = used + 1;
  const c = footprintCenter(th);
  let hit = 0;
  for (const e of state.enemies) {
    if (!e.alive || distance(e.x, e.y, c.x, c.y) > R.radius) continue;
    pushFromBell(state, e, c.x, c.y, R.push);
    applyStun(e, R.stun);
    hit++;
  }
  let healed = 0;
  if (fx.hallShockWallHeal) {
    for (const w of state.buildings) {
      if (w.type !== 'wall' || w.destroyed || distanceToFootprint(w, c.x, c.y) > R.wallRadius) continue;
      const full = maxHp(w);
      if (w.hp >= full) continue;
      w.hp = Math.min(full, w.hp + full * fx.hallShockWallHeal);
      healed++;
      emit(state, 'buildingHealed', { id: w.id, hp: w.hp });
    }
  }
  emit(state, 'hallStomp', { id: th.id, x: c.x, y: c.y, radius: R.radius, hit, healed });
  return true;
}
