// Player-facing descriptions shown on the building panel's Info tab. Names live in config.js.
export const BUILDING_DESCRIPTIONS = {
  townHall: "The heart of your village. It holds some Bitcoin and Shakes, makes a little of both, and unlocks new buildings as it levels up. If it falls, the wave is lost.",
  mine: "Makes Bitcoin all the time. Click it between waves when its Bitcoin shows to collect. It stops when full.",
  house: "Home to gnome workers. Between waves they mine extra Bitcoin and Shakes, and in a wave they repair your buildings.",
  storage: "A vault that lets you hold more Bitcoin. Enemies that hit it steal some of the Bitcoin inside.",
  shakeCollector: "Makes Grimace Shakes all the time, and gnomes working it carry extra to storage. Click it between waves when the Shake shows to collect. It stops when full.",
  shakeStorage: "A glass tank that lets you hold more Shakes. It fills up as your Shakes grow. Enemies that hit it spill some of the Shakes inside.",
  cannon: "Fires heavy cannonballs at ground enemies. It can't hit flyers.",
  archer: "Shoots fast arrows from long range. Hits ground and air enemies.",
  mortar: "Lobs shells that splash ground enemies far away. It can't hit flyers or enemies right next to it.",
  wizard: "Throws fireballs that burst on impact, hurting ground and air enemies in an area. Short range.",
  firework: "Fires fireworks that hurt every flyer in the blast. It can't hit ground enemies, and it is fragile.",
  spear: "A long-range sniper that throws heavy spears at ground and air enemies. Each spear pierces, hitting the enemies lined up behind its target for less. Slow to reload.",
  boomerang: "Blade throws a boomerang that loops out past the last enemy in reach and back, hitting every enemy on its way out and again on the way back. Ground and air. Great against crowds, weak against one big enemy.",
  sniper: "A tall watchtower with a long rifle. It aims at the toughest enemy in reach, ground or air, and fires one huge shot. Slow, but nothing hits harder, and a swarm walks right past it.",
  multiTurret: "Fires volleys of 4 small cannonballs at ground and air enemies, spread over everything in range. Great against swarms, weaker against huge enemies like Lirili Larila.",
  ksi: "Lobs ice-cold bottles that splash ground and air enemies and chill them, so they move slower. Slows don't stack, and bosses take only half.",
  catapult: "Lobs baby oil far away. It leaves a pink pool that hurts and slows ground enemies. It can't hit flyers or close enemies.",
  mousetrap: "A hidden trap. When a ground enemy steps on it, it snaps, hurts nearby ground enemies and holds them. It resets after each wave.",
  ra: "Burns the toughest enemy in range with a beam. The longer it keeps the beam on one enemy, the more damage it does. Hits ground and air.",
  flock: "Never attacks. Enemies in its range are marked and take extra damage from all your defenses, and invisible enemies are revealed.",
  altar: "The Brisket King guards his altar. In a wave he walks out to club ground enemies, then naps to heal. Brisket Feast on the hotbar heals him, powers him up and slams everyone nearby. Upgrade the altar with Shakes to level him up.",
  mageAltar: "The Locklair Mage never leaves his pedestal. His staff zaps one enemy at a time, ground or air, and his aura heals buildings and heroes around him. Arcane Aegis on the hotbar makes everything in his aura safe for a few seconds.",
  queenAltar: "The Hatsune Queen shoots ground and air with her crossbow from 5 tiles away and steps back when they close in. Encore Cloak on the hotbar makes her vanish, heal and hit much harder. Upgrade the altar with Shakes to level her up.",
  caseoAltar: "Captain Case-O hovers out on his jetpack and shoots ground and flying enemies with his minigun. It spins faster the longer it fires, but can overheat. Zero-G on the hotbar floats enemies around him for extra damage.",
  bell: "The village's old bell. Ring it between waves and your Mines and Shake Collectors work faster for a while. It's ready again a few minutes later, or after your next wave. In a wave it rings by itself and pushes close enemies back.",
  dj: "Gnomes near the booth work faster. Defeating enemies fills a meter; when it is full, use Drop the Beat on the hotbar during a wave to make nearby defenses fire much faster for a few seconds.",
  fuelStation: "A Kwik Trip that brews spells with Shakes, starting with Karuba Coffee. Odd levels add a new spell and even levels make every spell stronger. In a wave, click a brewed spell on the hotbar, then click the map.",
  rvlab: "A research lab in an RV. Spend Shakes on perks that go onto every building of a type. Your first perk picks that type's path. Odd lab levels open perk tiers and even levels open Mastery tiers, once a path is finished.",
  wall: "Joins to the walls it touches. All walls share one level, so Upgrade Walls raises them all at once. Ground enemies walk around or smash through, and flyers go over.",
};

/** "a Cannon", "an RV Lab"; no article for a name of its own ("The Diddypult", "Captain Case-O's Launch Pad", "DJ Babyface"). */
export function withArticle(name) {
  if (/^The |'s |^DJ /.test(name)) return name;
  return `${/^([AEIOU]|RV )/.test(name) ? 'an' : 'a'} ${name}`;
}
