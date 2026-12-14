import { CONFIG } from './config.js';
import { enemyAbilityIconKey } from './assetKeys.js';
// Player-facing enemy descriptions shown on the How to Play enemy profiles. Names and stats live in config.js.
// Keep each to two short sentences so it fits its box.
export const ENEMY_DESCRIPTIONS = {
  grunt: 'A basic foot soldier. It walks to the nearest building and hits it. Weak alone, but they come in big groups.',
  slinger: 'Stays back and throws stones at buildings. It has to walk into Cannon and Gandolf Tower range to do it.',
  bomber: 'Flies over walls and drops bombs on what is below. Only defenses that can hit air can stop it.',
  tank: 'A slow, armored brute with lots of health and a hard hit. It soaks up shots while others slip by.',
  shark: 'A fast runner that jumps over walls. Other buildings still block it, so walls alone will not stop it.',
  balloon: 'A slow balloon that floats over walls and drops Neegies on your air defenses. Shoot it down and it drops two more where it lands.',
  neegy: 'A little paratrooper dropped by a Balloon. It hits air defenses twice as hard, so keep a ground defense nearby.',
  breaker: 'Rolls a bomb tire at your walls and blows up, breaking most walls in one blast. With no walls left it goes for your defenses.',
  babycar: 'A raid boss. It drives straight at your Village Hall and smashes through everything. When it is destroyed it bursts into troops, so keep defenses near your hall.',
  toilet: 'Tunnels under your walls to the nearest building, then pops up to attack. Only a F.L.O.C.K Tower can see it while it is underground.',
  pork: 'A sturdy brawler with a phone. When a F.L.O.C.K Tower spots him he stops to make a call, and every F.L.O.C.K Tower near him goes silent for a few seconds: no marks, no reveals.',
  skeleton: 'Near your base he bashes his shield and Skeletons climb out of the ground around him, more every few seconds. Take him out early.',
  bones: 'A little sword-swinging Skeleton raised by a Rahhh Skeleton. Weak on its own, but they keep coming while he stands.',
  vaca: 'A tough flyer that throws boulders from range. Each boulder bounces on behind its target three times, hitting everything it lands on for a bit less each bounce.',
  yahu: 'Calls missiles down from long range. A red target shows where each one will land; each one hits only the building it’s aimed at.',
  patapim: 'A jungle boss. As he walks he drops Chimpanzini Bananinis that leap your walls and dive into buildings, and when badly hurt he roars for a whole pack.',
  lirili: 'A time boss. It stomps earthquakes that hit every building and wall around it, and every few seconds it stops time for your defenses nearby. Heroes and traps keep working.',
  chimp: 'Dropped by Brr Brr Patapim. It runs at the nearest building, leaps any wall in the way and dives into it for one big hit.',
  bicus: 'An armored legionary. The steel bar over his health is armor: it cuts damage by 30% and soaks every hit until it breaks.',
  frigo: 'A fridge on legs with a freezing aura: every defense and the Brisket King near it attacks a lot slower. Pick it off from range.',
  bombo: 'A jet-powered goose that breathes fire. It burns one building at a time, and the flames also scorch the buildings right next to it.',
  quandale: 'A fast striker who dashes at your buildings and lands a heavy, stunning hit: the building stops attacking for a moment. Walls stop his dash, so keep them up.',
  grimace: 'A huge, slow tank that leaves purple goo wherever he walks. Troops that walk through the goo get angrier: faster and stronger. When he falls he leaves a big puddle.',
  thief: 'A smug man in a sharp suit who strolls in unseen until he hops a wall or hits a building. He goes straight for your Mines and Storages and hits them 3x as hard.',
  // v0.16
  ballerina: 'A fast, fragile dancer. Every few seconds she spins, and while she spins every single shot aimed at her misses. Splash, traps and spells still hit her.',
  fruli: 'A small flyer that comes in packs of four to six and bites the nearest building. Weak alone; defenses that hit many flyers at once wipe out a pack.',
  glurbo: 'A huge, slow crocodile that hits anything in front of it, walls included, for massive damage. Stall it with walls and burn it down from range.',
  bobrini: 'A capybara in a coconut. Each time it attacks it splashes coconut water that heals every enemy around it, itself too. Take it out first.',
  // v0.17
  steve: 'A burly miner with a heavy pickaxe. Every few seconds he levels up the enemies around him, himself too, so they get tougher, hit harder and move faster.',
  rizzler: 'Stays back and throws cookies at your defenses. Every few seconds he dazzles the one he hits: it glows pink and shoots your other defenses for a while.',
  // v0.19
  keys: 'A gang of walking keys that comes in packs of five to seven. Keys close together link into a Key Ring and take less damage, so split them up or blast them all at once.',
  // v0.19.5
  cheese: 'A mouse in a suit and John Pork\'s business partner. He sniffs out your Mousetraps and steals their cheese, so they never catch anyone. Next to John Pork he moves even faster. Stop him before he gets there.',
  sixseven: 'Stays back and throws 67s at your defenses. When he glows, his next one is charged: it splits onto the defenses next to it and leaves them all Brainrotted, attacking slower. Reach him first.',
  // v0.17 boss
  nick: 'The Family Friendly Boss. Every few seconds he censors your strongest defenses near him, and they can\'t attack until the bar comes off. Badly hurt, he censors more. Heroes and spells are never censored.',
  tropy: 'A flying cat lobster and a raid boss. It flies over everything straight to your Village Hall. Shot down, it crashes and drops an army, so bring it down outside your walls.'
};

// The Enemies tab's categories (v0.6: too many enemies for one row of chips; v0.7 added Summoned). Every enemy is in exactly one; the
// How to Play browser walks them in this order (arrow keys and the card's arrows go on into the next category).
export const ENEMY_CATEGORIES = [
  { key: 'ground', label: 'Ground', kinds: ['grunt', 'slinger', 'shark', 'thief', 'ballerina', 'keys', 'bicus', 'frigo', 'quandale'] },
  { key: 'air', label: 'Air', kinds: ['bomber', 'fruli', 'balloon', 'vaca', 'bombo'] },
  { key: 'tanks', label: 'Tanks & Bosses', kinds: ['tank', 'lirili', 'patapim', 'grimace', 'glurbo', 'babycar', 'tropy', 'nick'] },
  { key: 'special', label: 'Special', kinds: ['breaker', 'toilet', 'pork', 'cheese', 'skeleton', 'bobrini', 'steve', 'yahu', 'rizzler', 'sixseven'] },
  // v0.7: the troops other enemies bring with them (never in a wave's queue).
  { key: 'summoned', label: 'Summoned', kinds: ['neegy', 'bones', 'chimp'] }
];
export const ENEMY_ORDER = ENEMY_CATEGORIES.flatMap((c) => c.kinds);

// ---------- Special abilities (v0.15.8, How to Play) ----------
// The enemies with a special ability (16 in v0.15.8): its name, its icon (ui_enemy_ability_<kind>, art-source/ui/, installed in
// v0.15.9; if one is ever missing the page shows the enemy's own picture in the same gold box) and one line on what it does. The
// numbers come from CONFIG.enemies, so the text always says what the game does. The 8 plain troops have none.
const E = (kind) => CONFIG.enemies[kind];
const pct = (mult) => Math.round((mult - 1) * 100);
const plural = (name) => (/[^aeiou]y$/i.test(name) ? `${name.slice(0, -1)}ies` : `${name}s`); // (Neegy -> Neegies)
export const ENEMY_ABILITIES = {
  thief: { name: 'Unseen Heist', text: (c) => `Unseen until he hops a wall or attacks; ${c.preferredDamageMultiplier}x damage to Mines and Storages.` },
  breaker: { name: 'Wall Breaker', text: (c) => `Blows up at your walls: ${c.preferredDamageMultiplier}x damage to walls in ${c.blastRadius} tiles.` },
  babycar: { name: 'Hall Rammer', text: (c) => `Rams through to your Village Hall; bursts into ${c.deathSpawn.base}+ troops when destroyed.` },
  toilet: { name: 'Tunnel Under', text: () => 'Tunnels under walls to a building; only F.L.O.C.K Towers see it underground.' },
  balloon: { name: 'Troop Drop', text: (c) => `Drops ${c.perDrop} ${plural(E(c.drops).name)} every ${c.dropInterval} s, and ${c.deathDrop} more when it falls.` },
  pork: { name: 'Silencing Call', text: (c) => `Spotted, he calls: F.L.O.C.K Towers within ${c.call.radius} tiles go silent for ${c.call.seconds} s.` },
  skeleton: { name: 'Raise the Dead', text: (c) => `Raises ${c.summon.count} ${plural(E(c.summon.kind).name)} every ${c.summon.cooldown} s, up to ${c.summon.maxAlive} at once.` },
  vaca: { name: 'Bouncing Boulder', text: (c) => `Boulders bounce on ${c.bounce.count} times, ${Math.round(c.bounce.falloff * 100)}% weaker each bounce.` },
  yahu: { name: 'Missile Strike', text: (c) => `A missile every ${c.attackInterval} s from ${c.attackRange} tiles away, on one marked building.` },
  lirili: { name: 'Time Stop', text: (c) => `Every ${c.timeStop.every} s, stops defenses within ${c.timeStop.radius} tiles for ${c.timeStop.seconds} s. Its quakes hit walls ${c.quake.wallMult}x.` },
  patapim: { name: 'Jungle Roar', text: (c) => `Drops ${c.spawn.count} ${E(c.spawn.kind).name.split(' ')[0]}s every ${c.spawn.every} s; roars for ${c.spawn.roar.count} more at ${c.spawn.roar.at.map((a) => `${Math.round(a * 100)}%`).join(' and ')} health.` },
  bicus: { name: 'Legion Armor', text: (c) => `${c.armor} armor cuts damage ${Math.round(c.armorReduction * 100)}% and soaks hits until it breaks.` },
  frigo: { name: 'Freezing Aura', text: (c) => `Defenses and the Brisket King within ${c.chillAura.radius} tiles attack ${c.chillAura.slowPct}% slower.` },
  bombo: { name: 'Fire Breath', text: (c) => `Burns a building and deals ${c.breath.splashPct}% to the buildings next to it.` },
  quandale: { name: 'Stunning Dash', text: (c) => `Dashes at a building: a ${c.dash.impactMult}x hit and a ${c.dash.stunSeconds} s stun. Walls stop it.` },
  grimace: { name: 'Rage Goo', text: (c) => `His goo makes troops ${pct(c.goo.speedMult)}% faster and ${pct(c.goo.damageMult)}% stronger; a big puddle when he falls.` },
  // v0.16
  ballerina: { name: 'Pirouette', text: (c) => `Every ${c.pirouette.every} s she spins for ${c.pirouette.seconds} s: single-target shots miss her; splash still hits.` },
  bobrini: { name: 'Coconut Water', text: (c) => `Each attack heals all enemies within ${c.heal.radius} tiles, itself too, ${Math.round(c.heal.pct * 100)}% of max health.` },
  // v0.17
  steve: { name: 'Level Up', text: (c) => `Every ${c.levelUp.every} s, enemies in ${c.levelUp.radius} tiles: +${Math.round(c.levelUp.hpPer * 100)}% health, +${Math.round(c.levelUp.damagePer * 100)}% damage, +${Math.round(c.levelUp.speedPer * 100)}% speed, up to ${c.levelUp.maxLevel} times.` },
  rizzler: { name: 'Dazzle', text: (c) => `Every ${c.dazzle.every} s, his target shoots your other defenses for ${c.dazzle.seconds} s at ${Math.round(c.dazzle.damageMult * 100)}% damage.` },
  // v0.19
  keys: { name: 'Key Ring', text: (c) => `With ${c.ring.links} other keys within ${c.ring.radius} tiles, it takes ${Math.round(c.ring.reduction * 100)}% less damage.` },
  // v0.22.2
  cheese: { name: 'Cheese Heist', text: (c) => `Steals the cheese from Mousetraps within ${c.heist.radius} tiles. No trap can hold him.` },
  // v0.19.5
  sixseven: { name: 'Charged 67', text: (c) => `Every ${c.charge.every}th 67 also hits ${c.charge.split.count} buildings nearby. All 3 attack ${c.charge.brainrot.slowPct}% slower for ${c.charge.brainrot.seconds} s.` },
  // v0.17 boss
  nick: { name: 'Family Friendly Filter', text: (c) => `Every ${c.censor.every} s, your ${c.censor.count} top defenses in ${c.censor.radius} tiles can't attack for ${c.censor.seconds} s.` },
  tropy: { name: 'Crash Landing', text: (c) => `Shot down, it crashes for ${c.crash.damage} within ${c.crash.radius} tiles and drops ${c.deathSpawn.base}+ troops.` }
};

// ---------- Debut wave and category (v0.16, for How to Play) ----------
/**
 * The wave an enemy first comes in: its fromWave; a starting troop the first wave of the first stage whose base wave
 * has it (CONFIG.waves, rules.waveStages); Da Baby Car its rules.babyCar.fromWave; a troop other enemies bring (neegy,
 * bones, chimp) the debut of the enemy that brings it. Null for an unknown kind.
 */
export function enemyDebutWave(kind) {
  const c = CONFIG.enemies[kind];
  if (!c) return null;
  if (c.fromWave) return c.fromWave;
  if (c.boss) return CONFIG.rules.babyCar.fromWave;
  if (c.droppedBy) return enemyDebutWave(c.droppedBy);
  const stage = CONFIG.waves.findIndex((w) => (w[kind] || 0) > 0);
  return stage >= 0 ? CONFIG.rules.waveStages[stage] : null;
}

/**
 * An enemy's How to Play category: 'spawned' (brought by another enemy: droppedBy), 'bosses' (the bosses, `boss: true`,
 * and every enemy of Space 10 or more), 'air', else 'ground' (v0.17: ground enemies that shoot from range too; no Ranged tab). Derived from the enemy's data, so a new enemy lands in
 * the right one on its own.
 */
export function enemyCategory(kind) {
  const c = CONFIG.enemies[kind];
  if (!c) return null;
  if (c.droppedBy) return 'spawned';
  if (c.boss || (c.space || 0) >= 10) return 'bosses';
  if (c.type === 'air') return 'air';
  return 'ground';
}

/** An enemy's special ability for How to Play: { name, icon, text } (numbers from CONFIG), or null for a plain troop. */
export function enemyAbility(kind) {
  const a = ENEMY_ABILITIES[kind];
  if (!a || !CONFIG.enemies[kind]) return null;
  return { name: a.name, icon: enemyAbilityIconKey(kind), text: a.text(CONFIG.enemies[kind]) };
}
