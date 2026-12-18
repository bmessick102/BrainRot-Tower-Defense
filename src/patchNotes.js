// The Patch Notes window's content (PatchNotesWindow.js, "What's New"): what changed, for players. TitleScene shows it
// once per `version` (the first time the title screen opens after an update; saved in ibtd.patchNotes), and its
// "What's New" button opens it any time. Keep `version` equal to package.json's for the release it describes.
//
// One tab per minor update (v0.7.1): PATCH_NOTES is the newest (its tab is "v0.20 · Latest"), PATCH_HISTORY the older
// ones, newest first. Each has `release` (the tab's name: '0.7'), `version` (its newest patch) and `sections`.
// When a new minor update ships, the current PATCH_NOTES content moves to the front of PATCH_HISTORY.
//
// FORMAT (v0.7; the full guide for agents is in CLAUDE.md, "Patch notes", and the writing rules in README.md): `sections` in this fixed order, each only
// if it has entries: 'feature' (New Features), 'change' (Changes), 'balance' (Balance), 'fix' (Bug Fixes). Inside a
// section, entries go biggest change first; among similar sizes, newest first. Each entry:
//   { version: '0.7.0', icon, title, text }  - version: the release it came in (shown as a small tag)
//   icon: what to draw beside it: { building: type, level? } (that level's picture), { enemy: kind }, { spell: kind },
//         { hero: true } (the Brisket King's badge) or { texture: key }.
// A release lists its own changes plus the patches of the same minor update before it.

/** Every entry of a release, section by section. */
/** Every entry of a release, section by section. */
const allEntries = (release) => release.sections.flatMap((s) => s.entries);

export const PATCH_NOTES = {
  release: '0.24',
  version: '0.24.4',
  title: "What's New in v0.24.4",
  sections: [
    { type: 'feature', entries: [
      { version: '0.24.0', icon: { enemy: 'grimace' }, title: 'Enemies have weight',
        text: 'Big enemies shrug off pushes and pulls. Light ones fly back, heavy ones barely move and bosses stand firm. Each enemy page in How to Play shows its weight.' }
    ] },
    { type: 'change', entries: [
      { version: '0.24.2', icon: { texture: 'ui_league_crystal' }, title: 'Your league card shines',
        text: 'Your league badge floats over turning light in its color. The bar through your league has its badge and the next one at its ends, with your furthest wave marked on it.' },
      { version: '0.24.4', icon: { texture: 'ui_overdrive' }, title: 'Preview Overdrive at Village Hall 20',
        text: 'With your Village Hall at its top level, the RV Lab Overdrive tab shows what every level adds. Beat the Final Siege at wave 150 to buy them.' },
      { version: '0.24.3', icon: { texture: 'ui_league_warlord' }, title: 'League waves on tags',
        text: 'Your furthest wave and the waves at each end of your league bar sit on small dark tags, and the bar now stops before the league badges.' },
      { version: '0.24.1', icon: { texture: 'ui_league_champion' }, title: 'A new look for Leagues and your Profile',
        text: 'Both pages now match the RV Lab, with colored section bands and your badge on a showcase tile. Every league sits on one track with a pin where you are.' },
      { version: '0.24.1', icon: { building: 'rvlab', level: 6 }, title: 'RV Lab: perks first, then Mastery',
        text: 'RV Lab Levels 1 to 5 open perk tiers 1 to 5, one a level. Levels 6 to 10 open Mastery tiers 1 to 5, and Mastery no longer waits for a finished perk path.' },
      { version: '0.24.0', icon: { building: 'cannon', level: 9 }, title: 'Perks unlock as you upgrade a defense',
        text: 'A defense uses perk tier 1 from Level 1, then tiers 2 to 5 from Levels 3, 5, 7 and 9. You still research each tier once in the RV Lab. Upgrade a tower to turn its next perk on.' },
      { version: '0.24.0', icon: { texture: 'ui_merge_gear' }, title: 'Mastery opens with the RV Lab',
        text: 'Merge two top-level copies, then research Mastery in the RV Lab from Level 6. Mastery tiers you already own stay.' },
      { version: '0.24.0', icon: { building: 'dj', level: 5 }, title: 'Auras reach buildings mostly inside them',
        text: 'DJ Babyface, the heroes, the Village Hall and your spells boost a building only if at least half of it is inside the circle. The buildings it reaches glow while you aim or select it.' },
      { version: '0.24.0', icon: { spell: 'rage' }, title: 'Spells help your heroes',
        text: 'Karuba Coffee, Donut and Chocolate Milk now reach the heroes standing in them: faster attacks, healing, or hidden from enemies. Their marks show over the hero.' },
      { version: '0.24.0', icon: { texture: 'ui_overdrive' }, title: 'Overdrive needs perks and Mastery done',
        text: 'A defense can go past its top level once its perk path and its Mastery are finished. Overdrive levels you already bought stay.' },
      { version: '0.24.0', icon: { building: 'ra', level: 10 }, title: 'Every defense has 5 or 10 levels',
        text: 'The Tower of Rah has 10 levels with the same top level, and yours moved up to match. The Fuel Station has 10 levels and the Shake Storage 20.' },
      { version: '0.24.0', icon: { texture: 'ui_league_champion' }, title: 'Leagues climb like a ladder',
        text: 'The Leagues page and your Profile show every league as a rising column, with a line up to your next league.' },
      { version: '0.24.0', icon: { spell: 'heal' }, title: 'A cleaner spell bar',
        text: 'Spells and abilities sit on colored tiles, a used-up spell keeps its place until the wave ends, and each tooltip shows the spell\'s reach and power. On phones, hold a slot to read it.' },
      { version: '0.24.0', icon: { building: 'archer', level: 7 }, title: 'A clearer perk bar on every building',
        text: "A building's Stats tab shows its perks like the RV Lab: each tier's icon, whether it works on this building, and the level it waits for. Tap one to read it." },
      { version: '0.24.0', icon: { texture: 'ui_coin' }, title: 'Perk prices and locks on tags',
        text: 'Under each perk in the RV Lab, its price or what it waits for sits on a small tag. A finished path or Mastery gets a gold ribbon.' },
      { version: '0.24.0', icon: { building: 'boomerang', level: 10 }, title: 'The Cyclone Glaive throws glaives',
        text: 'The merged Blade Tower throws spinning glaives instead of boomerangs. Every Blade Tower is a little smaller, so it sits inside its tile.' },
      { version: '0.24.0', icon: { building: 'townHall', level: 5 }, title: 'New look for the wave buttons and loading',
        text: 'The wave plate, Start Wave and the speed button match the rest of the game. The leaderboard, player cards and search show their shape in grey while they load.' },
      { version: '0.24.0', icon: { building: 'fuelStation', level: 4 }, title: 'Pour Out is now Remove Item',
        text: 'Removing a brewed spell at the Fuel Station plays the sell sound. Brewing a spell and finishing a perk path or a Mastery each have a new sound too.' },
      { version: '0.24.0', icon: { building: 'archer', level: 10 }, title: 'A painted bolt pins enemies',
        text: 'An enemy pinned by the Locklair Citadel now shows the painted ballista bolt through it.' }
    ] },
    { type: 'balance', entries: [
      { version: '0.24.3', icon: { texture: 'ui_merge_gear' }, title: 'Mastery tiers climb like upgrades',
        text: 'Each Mastery tier costs more than the last, like a building upgrade: 2,000 to 12,000 Shakes, and more Bitcoin for the top tiers. Tiers you already own stay.' },
      { version: '0.24.2', icon: { building: 'ra', level: 10 }, title: 'Defenses rebalanced for the Final Siege',
        text: 'Every defense has 15% more health. The Tower of Rah beam hits 50% harder and reaches farther. Cannon, Mortar, Gandolf and Firework hit 10% harder, KSI 15%.' },
      { version: '0.24.2', icon: { building: 'catapult', level: 10 }, title: 'Diddypult oil pools spread wider',
        text: 'The Diddypult hits 30% harder, and its burning oil covers more ground, slows enemies more and burns 25% hotter. Use it to hold a crowded lane.' },
      { version: '0.24.0', icon: { building: 'spear', level: 10 }, title: 'Spear Thrower and Sniper Tower toned down',
        text: 'The Spear Thrower deals 20% less damage and pierces 3 enemies, not 4. The Sniper Tower has 25% less health. Both were far ahead of every other defense.' },
      { version: '0.24.0', icon: { building: 'ra', level: 10 }, title: 'Tower of Rah and Diddypult hit harder',
        text: "The Tower of Rah's beam is 35% stronger and heats up sooner. The Diddypult deals 50% more damage, its oil burns 50% hotter, and its blind spot shrinks from 6 to 4 tiles." },
      { version: '0.24.0', icon: { building: 'archer', level: 10 }, title: 'Merges and the Locklair Tower evened out',
        text: 'The Locklair Tower deals 10% more damage. Each Triple Mortar shell hits harder, and the Barrage Bastion deals a little less damage per ball.' },
      { version: '0.24.0', icon: { building: 'wall', level: 6 }, title: 'Wall upgrades cost more',
        text: 'Raising every wall a level now costs about three quarters of your biggest Bitcoin storage at that Village Hall, so a new wall level is a real goal. A Level 1 wall still costs 10 Bitcoin.' },
      { version: '0.24.0', icon: { spell: 'lightning' }, title: 'Spells cost more as they get stronger',
        text: 'Brewing costs more at a higher Fuel Station level, by as much as the spell gets stronger. Energy Drink opens at Fuel Station Level 10, one Village Hall sooner.' }
    ] },
    { type: 'fix', entries: [
      { version: '0.24.0', icon: { texture: 'ui_merge_gear' }, title: 'Mastery prices never turned red',
        text: 'A Mastery tier you could not afford still showed its price in its usual color. It turns red now, like perks.' }
    ] }
  ],
  get entries() { return allEntries(this); }
};

/** Older updates, newest first: one What's New tab each. Players can read them any time. */
export const PATCH_HISTORY = [
  {
    release: '0.23',
    version: '0.23.4',
    title: "What's New in v0.23",
    sections: [
      { type: 'feature', entries: [
        { version: '0.23.0', icon: { building: 'boomerang', level: 5 }, title: 'New defense: Blade Tower, from Village Hall 16',
          text: 'Blade throws a boomerang that loops out past the last enemy in reach and back, hitting every enemy on its way twice. Great against crowds. Three perk paths wait in the RV Lab.' },
        { version: '0.23.0', icon: { texture: 'ui_ability_full_circle' }, title: 'New merge: the Cyclone Glaive',
          text: 'Merge two Level 10 Blade Towers. Every 8 s Blade throws his great glaive in a full circle around the tower, hitting every enemy on the ring. Its Mastery adds laps or bounces.' }
      ] },
      { type: 'change', entries: [
        { version: '0.23.3', icon: { building: 'sniper', level: 10 }, title: 'Sniper and Blade Tower shots are easy to follow',
          text: "The Sniper Tower's round is bigger and glows, and it leaves the rifle's barrel. Blade's boomerang is bigger, leaves a trail, and flies from the boomerang in his hand." },
        { version: '0.23.3', icon: { texture: 'bld_sniper_merged' }, title: 'The Sniper Tower keeps one look',
          text: 'The Sniper Tower and Railgun Spire no longer flip around to face each enemy. The Spire fires its rounds from its barrel and its Rail Shot from the eye on its roof.' },
        { version: '0.23.0', icon: { building: 'cannon', level: 10 }, title: 'Buildings grow with their level in every menu',
          text: 'A Level 1 building now looks smaller than a Level 10 one in the upgrade, info, sell, RV Lab and How to Play windows, just like in your village.' },
        { version: '0.23.4', icon: { texture: 'proj_barrel' }, title: "A new picture for the Diddy Trebuchet's barrel",
          text: 'The giant barrel the Diddy Trebuchet throws is now a hand-drawn barrel of pink oil, splashing as it flies.' },
        { version: '0.23.2', icon: { enemy: 'grunt' }, title: 'A new app icon',
          text: 'Tung Tung Tung Sahur is the face of the game now, on your browser tab and on your home screen.' },
        { version: '0.23.1', icon: { texture: 'ui_stat_perkpath' }, title: 'Perk paths have their own icon',
          text: 'In the RV Lab, a silver wreath now sits over the letter of every perk path, like the gold one over Mastery.' },
        { version: '0.23.0', icon: { texture: 'ui_coin' }, title: 'Selling a building has a sound',
          text: 'Selling a building now plays its own sound.' }
      ] },
      { type: 'fix', entries: [
        { version: '0.23.3', icon: { building: 'archer', level: 5 }, title: 'Shots fired to the left pointed backwards for a moment',
          text: "Arrows, rounds and fireballs fired to the left showed pointing right on their first frame. They point at their target from the start now." },
        { version: '0.23.0', icon: { building: 'archer', level: 10 }, title: 'RV Lab tooltips closed while you pointed at them',
          text: 'The locked-path tooltip vanished whenever your Shakes or Bitcoin changed. It now stays open while you point at the padlock.' }
      ] }
    ],
    get entries() { return allEntries(this); }
  },
  {
    release: '0.22',
    version: '0.22.6',
    title: "What's New in v0.22",
    sections: [
      { type: 'feature', entries: [
        { version: '0.22.4', icon: { enemy: 'lirili' }, title: 'New boss: Lirili Larila, Boss Wave 40',
          text: 'Lirili Larila left the regular waves to become a boss. Its quakes crack walls, and its Time Stop freezes your defenses nearby for a moment. Heroes and spells keep working.' },
        { version: '0.22.0', icon: { building: 'sniper', level: 5 }, title: 'New defense: Sniper Tower, from Village Hall 13',
          text: 'It aims at the toughest enemy in reach and fires one huge shot. Great against tanks and bosses, weak against swarms. Three perk paths wait in the RV Lab.' },
        { version: '0.22.0', icon: { texture: 'ui_ability_rail_shot' }, title: 'New merge: the Railgun Spire',
          text: 'Merge two Level 5 Sniper Towers. Every 10 s it locks a laser onto the toughest enemy and fires a rail slug. Its Mastery fires faster or shuts enemy abilities off.' },
        { version: '0.22.2', icon: { enemy: 'cheese' }, title: 'New enemy: Tim Cheese, wave 26',
          text: "A mouse in a suit and John Pork's business partner. He steals the cheese from your Mousetraps so they catch nothing, and no trap can hold him. Next to John Pork he runs even faster." },
        { version: '0.22.0', icon: { texture: 'ui_effect_marked' }, title: 'Three new effects: Rattled, Marked and Disrupted',
          text: "Rattled enemies deal less damage, Marked ones are shot first by every defense, and Disrupted ones can't use their ability. How to Play shows them all." }
      ] },
      { type: 'change', entries: [
        { version: '0.22.6', icon: { building: 'sniper', level: 10 }, title: 'The Sniper Tower reloads out loud',
          text: 'A second after each shot you hear it rack the next round, so you can tell when it is about to fire again.' },
        { version: '0.22.5', icon: { texture: 'ui_overdrive' }, title: 'Overdrive shows on the level badge',
          text: 'A building with Overdrive levels shows the Overdrive icon in its badge, with its level glowing blue.' },
        { version: '0.22.5', icon: { building: 'archer', level: 10 }, title: 'Locked paths explain themselves',
          text: 'The padlock on a locked path in the RV Lab is a button now. Point at it to see why the path is locked and how to open it.' },
        { version: '0.22.5', icon: { building: 'mageAltar', level: 5 }, title: "The Locklair Mage's label matches the other heroes",
          text: 'Pointing at him shows the round level badge with his perk ring, next to his health bar.' },
        { version: '0.22.5', icon: { texture: 'bld_sniper_merged' }, title: 'The Railgun Spire stands out more',
          text: 'It looks bigger than the Sniper Tower in every menu, and a little smaller in your village, still bigger than a Level 10 Sniper Tower.' },
        { version: '0.22.4', icon: { building: 'bell', level: 3 }, title: 'The Village Bell recharges with time too',
          text: 'After you ring it, the Bell is ready again 5 minutes later or as soon as you beat a wave, whichever comes first. Its timer shows on a bar like the other meters.' },
        { version: '0.22.4', icon: { texture: 'title_logo' }, title: 'Four loading pictures',
          text: 'The loading screen now shows one of four pictures at random: the original, a sunset battle, a night village and a dawn.' },
        { version: '0.22.4', icon: { building: 'townHall', level: 4 }, title: 'A hand cursor over what you can click',
          text: 'Pointing at a building, hero, gnome, tree or rock shows the hand, like the menu buttons, and it closes while you press. Buildings in a visited village do too.' },
        { version: '0.22.4', icon: { building: 'dj', level: 1 }, title: 'Meters sit beside the level badge',
          text: "DJ Babyface's hype meter and the Bell's timer are bars next to the badge, under the health bar when it shows." },
        { version: '0.22.1', icon: { building: 'sniper', level: 10 }, title: 'The Sniper Tower has 10 levels',
          text: 'Like the other towers: a new look every 2 levels, and it grows as it levels up. Your Sniper Towers keep their strength and move up 5 levels.' },
        { version: '0.22.2', icon: { texture: 'ui_effect_burning' }, title: 'Effect pages show what each effect does',
          text: 'Every effect in How to Play now has a page like a building: what it does, bars with its numbers, what causes it and what else to know.' },
        { version: '0.22.3', icon: { texture: 'ui_stat_mastery' }, title: 'Mastery needs a finished perk path',
          text: 'A merged building can research Mastery once its perk path is finished in the RV Lab. Mastery you already have keeps working.' },
        { version: '0.22.3', icon: { building: 'archer', level: 10 }, title: 'Building labels are one round badge',
          text: 'The level sits in the middle and perk tiers ring it in their path colors. Once the path is finished, Mastery takes the ring. Overdrive glows blue, with its level at the bottom.' },
        { version: '0.22.3', icon: { texture: 'bld_sniper_merged' }, title: 'The Railgun Spire has a new look',
          text: 'A beefier spire with its laser eye on top. It fills its tile like the other merged defenses and shows bigger in the menus.' },
        { version: '0.22.3', icon: { building: 'sniper', level: 10 }, title: 'The Sniper Tower shows bigger in menus',
          text: 'It now stands as tall as there is room for in the Info panel, RV Lab, shop and upgrade windows. In your village it is a little smaller.' },
        { version: '0.22.2', icon: { building: 'sniper', level: 10 }, title: 'The Sniper Tower and Railgun Spire are bigger',
          text: 'They now fill their tile like the other defenses do.' },
        { version: '0.22.1', icon: { texture: 'ui_menu_settings' }, title: 'Sounds last up to 4 seconds',
          text: 'Voice lines and other long sound effects now play for up to 4 seconds before they fade, up from 3.' },
        { version: '0.22.1', icon: { enemy: 'rizzler' }, title: "The Rizzler's rizz is louder",
          text: 'You hear it clearly now when he dazzles one of your defenses.' },
        { version: '0.22.1', icon: { enemy: 'breaker' }, title: 'Boneca Ambalabu has a new call',
          text: 'Boneca Ambalabu announces itself with a new sound when it shows up in a wave and when you tap it on the menu.' },
        { version: '0.22.1', icon: { texture: 'ui_ability_rail_shot' }, title: "The Railgun Spire's laser has its own sound",
          text: 'A charge-up hum builds while the laser locks on and peaks as the slug fires.' },
        { version: '0.22.2', icon: { texture: 'ui_stat_star' }, title: 'How to Play pictures show up at once',
          text: 'The pictures on the Basics and Upgrades tabs now come in one file with the game, so they all show right away.' },
        { version: '0.22.3', icon: { texture: 'deco_rocks' }, title: 'Small Rocks and Tree Groves fit their tiles',
          text: 'Rocks used to spill onto the tiles around them and groves sat behind theirs. Now both stand on their own tiles.' },
        { version: '0.22.0', icon: { building: 'mageAltar', level: 1 }, title: "The Locklair Mage's staff glows on the menu",
          text: "His staff gem glows and sparkles on the main menu, like Gandolf's." }
      ] },
      { type: 'balance', entries: [
        { version: '0.22.5', icon: { building: 'mine', level: 5 }, title: 'Mine and Storage upgrades cost Shakes',
          text: 'Building a Bitcoin Mine or Bitcoin Storage still costs Bitcoin, but upgrading one costs Shakes: a tenth of its old Bitcoin price.' },
        { version: '0.22.5', icon: { texture: 'deco_rocks' }, title: 'Clearing obstacles grows with your Village Hall',
          text: 'Trees, groves and rocks cost more to clear at a higher Village Hall, and give more Shakes back: both go up with your hall level.' }
      ] },
      { type: 'fix', entries: [
        { version: '0.22.5', icon: { texture: 'title_logo' }, title: 'The loading picture flashed behind the menu',
          text: 'For a moment after loading, the menu buttons showed over the loading picture. The menu picture now appears with them.' },
        { version: '0.22.4', icon: { texture: 'title_wizard' }, title: 'Menu characters could be clicked in villages',
          text: 'Clicking around your village or a visited one could hit the characters behind it on the main menu and play their sounds. They now only answer on the main menu.' },
        { version: '0.22.2', icon: { texture: 'title_wizard' }, title: 'Menu characters made sounds behind open windows',
          text: 'Tapping where a hero or enemy stood behind an open window played its sound. Now they only answer when no window is open.' },
        { version: '0.22.1', icon: { texture: 'ui_achievement' }, title: 'The village name in Achievements was hard to read',
          text: 'It was dark on a dark outline. It is white now, like the other window titles.' }
      ] }
    ],
    get entries() { return allEntries(this); }
  },
  {    release: '0.21',
    version: '0.21.7',
    title: "What's New in v0.21",
    sections: [
      { type: 'change', entries: [
        { version: '0.21.0', icon: { texture: 'title_logo' }, title: 'A new main menu',
          text: 'A big Play button in the middle, with your village on a banner above it. Villages, Leaderboard, How to Play and Profile sit beside it, and Settings, Achievements and Find Players down the left.' },
        { version: '0.21.0', icon: { hero: true }, title: 'The menu comes alive',
          text: 'Your heroes stand on the menu in their attack poses, the enemies you have met march past a few at a time, and a shadow shows the next one coming. Tap anyone to see their name.' },
        { version: '0.21.7', icon: { enemy: 'bobrini' }, title: 'Bobrini Cocosini has a voice',
          text: 'Bobrini Cocosini now says its line in battle and on the menu.' },
        { version: '0.21.6', icon: { enemy: 'bomber' }, title: 'Five enemies found their voice',
          text: 'Bombadillo Crocadillo, Bombombini Gusini, Cappuccino Assasino, Ballerina Cappuccina and La Vaca Saturno now say their line in battle and on the menu.' },
        { version: '0.21.5', icon: { texture: 'title_wizard' }, title: 'Menu characters have a voice',
          text: 'Point at anyone on the menu to see their name, and click them to hear their sound. Every sound plays at the same gentle volume.' },
        { version: '0.21.7', icon: { texture: 'ui_menu_settings' }, title: 'Smaller sound files',
          text: 'Sound effects now last 3 seconds at most, so the game has less to download. Music and background sounds are unchanged.' },
        { version: '0.21.6', icon: { enemy: 'balloon' }, title: 'Shorter menu sounds',
          text: 'A character you click on the menu plays its sound for 3 seconds at most. The Neegy Balloon plays its Neegy attack and Tripi Tropi the Tropy sound.' },
        { version: '0.21.5', icon: { enemy: 'balloon' }, title: 'Flying enemies fly over the menu parade',
          text: 'On the menu, flying enemies hover above the heads of the group marching in, and the gnome by the mortar is a little bigger on his step.' },
        { version: '0.21.0', icon: { texture: 'title_flyer' }, title: 'A new loading screen',
          text: 'The logo moves to the corner and one bar runs along a tray at the bottom, from loading to connecting. Short stories about the village take turns with tips.' },
        { version: '0.21.0', icon: { building: 'townHall', level: 4 }, title: 'Select a village, then press Play',
          text: 'In Villages, Select picks the village you play. Press Play on the menu to go in, and the banner above Play shows which one it is.' },
        { version: '0.21.0', icon: { texture: 'ui_league_gold' }, title: 'Your profile card on the menu',
          text: 'Your league badge, your name and a bar that fills toward the next league. Tap it to open your profile.' },
        { version: '0.21.4', icon: { texture: 'title_logo' }, title: 'Sharper menu and loading pictures',
          text: 'The main menu and loading pictures are twice as detailed, so they stay crisp on big screens.' },
        { version: '0.21.1', icon: { texture: 'title_logo' }, title: 'A new picture on the loading screen',
          text: 'Your heroes hold the line against a charging horde while the game loads.' },
        { version: '0.21.0', icon: { texture: 'ui_time_dusk' }, title: 'New pictures for the day and night clock',
          text: 'The clock shows a sun by day, a sunset at dusk, a moon at night and a sunrise at dawn.' },
        { version: '0.21.0', icon: { texture: 'ui_effect_frozen' }, title: 'New pictures for every effect',
          text: 'Each card on the Effects tab of How to Play has its own picture now, from Frozen to Haste.' }
      ] },
      { type: 'fix', entries: [
        { version: '0.21.4', icon: { building: 'mageAltar' }, title: 'The Locklair statue stood on the Village Hall',
          text: 'On the menu it now stands on the path beside the Shake Collector, a little bigger, so both are in view.' },
        { version: '0.21.3', icon: { texture: 'title_wizard' }, title: 'Gandolf and the archer looked too big on the menu',
          text: 'They are smaller now, with Gandolf on the mossy stone and the archer on top of the wall.' },
        { version: '0.21.2', icon: { hero: true }, title: 'Menu characters floated above the ground',
          text: 'Everyone on the menu now stands on the ground of the new picture: the stone ledges, the steps and the wall in front of the Village Hall.' },
        { version: '0.21.1', icon: { texture: 'ui_menu_findplayers' }, title: 'Text boxes were missing in full screen',
          text: 'In full screen, the name box in Find Players and the other places you type were gone. They show in full screen now.' },
        { version: '0.21.1', icon: { hero: true }, title: 'Characters on the menu stood on top of each other',
          text: 'Heroes hid behind the archer, and Gandolf and the gnome sat under the menu buttons. Everyone now has their own spot.' },
        { version: '0.21.0', icon: { texture: 'ui_stat_time' }, title: 'Some loading tips described old rules',
          text: 'One said destroyed buildings stay in ruins and one said every 3rd wave is special. The tips match the game now.' }
      ] }
    ],
    get entries() { return allEntries(this); }
  },
  {
    release: '0.20',
    version: '0.20.0',
    title: "What's New in v0.20",
    sections: [
      { type: 'change', entries: [
        { version: '0.20.0', icon: { building: 'mine', level: 6 }, title: 'A new Stats tab for every building',
          text: 'Every number is a bar now, like Bitcoin inside, gnome workers or Hype. Your perks show as chips with their icons, Mastery fits in one row, and nothing repeats the Info tab.' },
        { version: '0.20.0', icon: { spell: 'freeze' }, title: 'How to Play: Effects in cards',
          text: 'Effects browse like the Enemies tab. Tap a card to see what an effect does, what it shows on and what causes it.' },
        { version: '0.20.0', icon: { texture: 'ui_stat_star' }, title: "What's New in a few tabs",
          text: 'Updates are grouped into a few tabs. Inside each one, every patch has its own heading, newest first, with its changes under it.' },
        { version: '0.20.0', icon: { texture: 'ui_prestige_3' }, title: 'Prestige and Overdrive on your profile',
          text: 'Shorter, with an icon each and an info button that explains them. Overdrive Power has a moving blue spark ring.' }
      ] },
      { type: 'fix', entries: [
        { version: '0.20.0', icon: { texture: 'ui_stat_time' }, title: 'The day and night clock changed width as the time ticked',
          text: 'It keeps one size now, so nothing beside it moves.' }
      ] }
    ],
    get entries() { return allEntries(this); }
  },
  {
    release: '0.19',
    version: '0.19.9',
    title: "What's New in v0.19",
    sections: [
      { type: 'feature', entries: [
        { version: '0.19.6', icon: { enemy: 'nick' }, title: 'New boss: Nick Eh 30, wave 110',
          text: 'The Family Friendly Boss leads the Boss Wave at 110. Every 10 s he censors your 3 strongest defenses near him and they can\'t attack for 4 s. Heroes and spells are never censored, so bring them.' },
        { version: '0.19.0', icon: { enemy: 'patapim' }, title: 'Brr Brr Patapim is a boss, from wave 90',
          text: 'He leads the Boss Wave at 90 and comes back in later Boss Waves and Sieges. He drops Chimpanzinis as he walks and roars out six more at two thirds and one third health.' },
        { version: '0.19.5', icon: { enemy: 'sixseven' }, title: 'New enemy: 67 Kid, wave 38',
          text: 'Throws 67s at your defenses from range. When he glows, his next one splits onto two more buildings and leaves all three Brainrotted: they attack 40% slower for 6.7 s. Reach him first.' },
        { version: '0.19.0', icon: { enemy: 'keys' }, title: 'New enemy: Keys O Algo, wave 21',
          text: 'A ground swarm of walking keys that comes in packs of five to seven. Keys close together link into a Key Ring and take 40% less damage, so split them up or hit them all at once.' },
        { version: '0.19.0', icon: { texture: 'ui_prestige_3' }, title: 'Prestige for every village that beats wave 150',
          text: 'Each of your villages that beats the Final Siege adds a Prestige, up to 5. Every Prestige gives +5% Bitcoin and Shakes in all your villages. Your badge shows on your profile.' },
        { version: '0.19.0', icon: { texture: 'ui_pound_ready' }, title: 'Brisket King: Ground Pound',
          text: 'His hits fill a meter during a wave. When it is full, press Ground Pound on the hotbar to slam nearby ground enemies for 4x damage, stun them for 2 s and knock them back.' },
        { version: '0.19.0', icon: { building: 'cannon', level: 12 }, title: 'Target priority and a Battle tab',
          text: 'Every defense has a Battle tab with its damage and defeats this wave and in all, and its rank. Defenses that aim can pick First, Last, Close or Strong.' },
        { version: '0.19.0', icon: { building: 'multiTurret', level: 10 }, title: 'A second Mastery path for every merged defense',
          text: 'Mastery now has two paths that take the merged ability in different directions. Your first tier picks it, and the stars over the building show its color. Reset path in the RV Lab to switch, for half the Shakes spent.' },
        { version: '0.19.0', icon: { texture: 'ui_achievement' }, title: 'Bonus Shakes for 3-star streaks',
          text: 'Clear waves with 3 stars in a row for bonus Shakes: +10% from the second, up to +50%. A wave with fewer stars just starts the streak again.' },
        { version: '0.19.0', icon: { texture: 'ui_achievement' }, title: 'Open your Profile from the title screen',
          text: 'Tap your name at the top left of the title screen to see your Profile, leagues, stats and achievements without opening a village.' },
        { version: '0.19.5', icon: { texture: 'deco_rocks' }, title: 'New obstacle: Small Rocks',
          text: 'Mossy boulders now dot the grass beside the trees. Like trees, they block building. Clear them between waves for 150 Bitcoin and get 4 Shakes back.' },
        { version: '0.19.4', icon: { texture: 'ui_achievement' }, title: 'How to Play: Effects',
          text: 'A new Effects tab shows every effect marker and what it does.' },
        { version: '0.19.2', icon: { texture: 'villager_gnome' }, title: 'Tap a gnome',
          text: 'Gnomes out in your village jump and chirp when you tap them.' }
      ] },
      { type: 'change', entries: [
        { version: '0.19.7', icon: { texture: 'ui_settings_button' }, title: 'A new look for every window',
          text: 'Pause, Settings, Defeat, Village Saved, the Leaderboard, Find Players, player cards, Achievements, log in and every yes or no question now look like the RV Lab and Fuel Station.' },
        { version: '0.19.5', icon: { texture: 'deco_tree' }, title: 'Trees, groves and rocks grow back',
          text: 'Every 5 minutes you play, one tree, grove or rock grows back on open grass, never right beside a building or wall. One due in a wave waits for it to end. Each kind stops at the most a village starts with.' },
        { version: '0.19.4', icon: { enemy: 'frigo' }, title: 'Every effect shows a marker',
          text: 'Frozen, burning, poisoned, healing, rage and every other effect now shows a small marker over what it hits, as well as its color. Up to two show at once.' },
        { version: '0.19.0', icon: { texture: 'ui_overdrive' }, title: 'A new look for Overdrive',
          text: 'The RV Lab\'s Overdrive tab looks like Research: pick a defense or hero in the strip, see its next five levels as circles and what each adds, then upgrade.' },
        { version: '0.19.0', icon: { building: 'rvlab', level: 10 }, title: 'New pictures for every perk and Mastery tier',
          text: 'Each perk and Mastery tier in the RV Lab has its own picture, sized to fit its circle. A building\'s pictures load when you tap it and glow in place until they appear, so the game starts just as fast.' },
        { version: '0.19.0', icon: { building: 'rvlab', level: 8 }, title: 'Perks light up when you research them',
          text: 'A new perk fills its path and bursts into light. Researched paths glow, the last tier of every row wears a turning gold halo, and every circle\'s rim takes its path\'s color.' },
        { version: '0.19.1', icon: { texture: 'ui_overdrive' }, title: 'Overdrive in motion too',
          text: 'Energy flows along the Overdrive row toward your next levels, and buying a level makes the front circle burst into light.' },
        { version: '0.19.3', icon: { building: 'shakeCollector', level: 5 }, title: 'Boosted collectors show it',
          text: 'While the Village Bell\'s boost runs, your Bitcoin Mines and Shake Collectors glow pink with rising arrows.' },
        { version: '0.19.2', icon: { texture: 'ui_enemy_ability_keys' }, title: 'An icon for the Key Ring',
          text: 'Keys O Algo\'s Key Ring has its own picture in How to Play.' },
        { version: '0.19.0', icon: { enemy: 'chimp' }, title: 'Patapim leaves the regular waves',
          text: 'He no longer walks in normal waves from wave 41 or in the Sieges at 50 and 75, and the Jungle Stampede theme is gone. You meet him as a boss now.' },
        { version: '0.19.0', icon: { texture: 'guide_portrait' }, title: 'An Overdrive guide',
          text: 'After the Final Siege, the guide shows how to buy Overdrive. Villages that already won meet it when they open, unless they bought Overdrive.' },
        { version: '0.19.0', icon: { hero: true }, title: 'New hero pages',
          text: 'Hero pages look like the building pages now: the hero on its tile, stat bars and facts, and every ability in its own gold box.' },
        { version: '0.19.5', icon: { texture: 'ui_achievement' }, title: 'New page arrows in How to Play',
          text: 'The Buildings and Enemies pages turn with the same arrows and page count as the rest of the game.' },
        { version: '0.19.0', icon: { building: 'cannon', level: 10 }, title: 'A new look for visited buildings',
          text: 'When you visit a village, a building\'s card shows it on its grass tile, with its ability and Mastery tiers in gold boxes like the RV Lab.' },
        { version: '0.19.9', icon: { building: 'cannon' }, title: 'Big battles take less work',
          text: 'Large waves on big villages now need less work every frame.' }
      ] },
      { type: 'balance', entries: [
        { version: '0.19.3', icon: { building: 'catapult', level: 5 }, title: 'Mastery costs Bitcoin by the merge',
          text: 'Each Mastery tier now costs a share of that defense\'s merge price: 17,280 to 97,920 Bitcoin for most, up to 391,680 for the Diddypult. Shakes stay the same.' },
        { version: '0.19.0', icon: { enemy: 'patapim' }, title: 'A boss-sized Brr Brr Patapim',
          text: 'Health 2,400 to 10,000 and damage 60 to 150. He drops two Chimpanzinis every 2.5 s, up to 12 at once, and pays 300 Bitcoin.' },
        { version: '0.19.0', icon: { enemy: 'chimp' }, title: 'Tougher Chimpanzinis',
          text: 'Health 110 to 200, damage 90 to 140, and a little faster.' }
      ] },
      { type: 'fix', entries: [
        { version: '0.19.9', icon: { enemy: 'grunt' }, title: 'How to Play got slower each time you opened it',
          text: 'Every visit added more drawing work to its Effects tab. It now does the same work however often you open it.' },
        { version: '0.19.8', icon: { texture: 'ui_achievement' }, title: 'Achievement text ran into the names',
          text: 'A two-line description overlapped the achievement name, and progress bars covered the text. The description now sits under the name, and progress shows under the reward.' },
        { version: '0.19.7', icon: { texture: 'ui_settings_button' }, title: 'A window could open behind another one',
          text: 'After closing a window under another, the next one could open behind the one still showing. New windows now always open on top.' },
        { version: '0.19.0', icon: { building: 'townHall', level: 6 }, title: 'A village saved by a newer version kept asking to reload',
          text: 'The message now says that if reloading doesn\'t open it, the update isn\'t out yet. Your village stays safe and opens once it is.' }
      ] }
    ],
    get entries() { return allEntries(this); }
  },
  {
    release: '0.18',
    version: '0.18.1',
    title: "What's New in v0.18",
    sections: [
      { type: 'feature', entries: [
        { version: '0.18.0', icon: { texture: 'hero_caseo' }, title: 'New hero: Captain Case-O, from Village Hall 15',
          text: 'An astronaut who flies over walls and buildings with a minigun that hits ground and air. It fires faster the longer it spins, but overheats if it never stops. Zero-G, on the J key, floats nearby enemies for extra damage.' },
        { version: '0.18.0', icon: { building: 'cannon', level: 10 }, title: 'Defense, Economy and Trap Capacity',
          text: 'Each Village Hall level gives capacity points instead of a limit per building. Every building takes a few points, shown on its shop card: a Cannon 1, a Tower of Rah 3, the Diddypult 4. Pick your own mix.' },
        { version: '0.18.1', icon: { enemy: 'babycar' }, title: 'A Siege every 25 waves',
          text: 'The Vanguard at wave 25, the First Siege at 50, the Onslaught at 75, the Second Siege at 100 and the Warpath at 125 bring bosses and a bigger army, each harder than the last. Win for bonus bounty.' },
        { version: '0.18.0', icon: { building: 'mine', level: 10 }, title: 'Selling is back',
          text: 'Between waves, sell any defense, trap, Bitcoin Mine, Shake Collector or Villager House for half its cost. Its research stays with its type, and a merged defense sells whole.' },
        { version: '0.18.1', icon: { building: 'rvlab', level: 10 }, title: 'The RV Lab has its own perks',
          text: 'Grant Money makes perks cost up to 30% fewer Shakes, Master Class takes up to 30% off Mastery, and Health makes the lab up to 72% tougher. The RV Lab now opens on its own perks.' }
      ] },
      { type: 'change', entries: [
        { version: '0.18.0', icon: { building: 'rvlab', level: 5 }, title: 'A new look for the RV Lab',
          text: 'Perks run left to right in rows, one per path, up to a gold-ringed Tier 5. Pick a building in the strip along the top. Heroes have their own tab, and Overdrive shows locked until the Final Siege.' },
        { version: '0.18.1', icon: { building: 'rvlab', level: 9 }, title: 'The RV Lab goes to Level 10',
          text: 'Odd levels open the next perk tier, up to Tier 5 at Level 9, and even levels the next Mastery tier. Locked tiers show a padlock. Your lab moves up and keeps every tier.' },
        { version: '0.18.1', icon: { building: 'fuelStation', level: 12 }, title: 'The Fuel Station goes to Level 12',
          text: 'Odd levels add a spell: Heal at 3, Freeze 5, Heat Field 7, Invisibility 9, Lightning 11. Even levels make every spell 12% stronger. Your station moves up and keeps every spell.' },
        { version: '0.18.1', icon: { texture: 'bld_wizard_merged' }, title: 'Mastery has its own Merged side',
          text: 'A defense that can merge has a Tower and Merged switch on its RV Lab card. Merged shows the merged building and its Mastery perks, which only merged buildings get.' },
        { version: '0.18.0', icon: { building: 'catapult', level: 5 }, title: 'New unlock order for defenses',
          text: 'The Locklair Tower now opens at Village Hall 1. Then Firework Launcher 5, Mousetrap and DJ Babyface 6, Gandolf Tower 7, Spear Thrower 9, MultiTurret 11, KSI Tower 12, Tower of Rah 13, Diddypult 14. You keep what you have.' },
        { version: '0.18.1', icon: { building: 'fuelStation', level: 6 }, title: 'Research and brewing ask first',
          text: 'Researching a perk or brewing a spell opens a window like the Upgrade one, with what it does and what you have left. The Fuel Station\'s perks now open from its own Abilities button.' },
        { version: '0.18.1', icon: { building: 'townHall', level: 20 }, title: 'Every building fits its tile',
          text: 'No building hangs off its tile anymore, in your village or on the grass tile in the Info, Upgrade and RV Lab windows. Heroes stand on their altars there and in How to Play.' },
        { version: '0.18.1', icon: { texture: 'ui_stat_research' }, title: 'How to Play: new Basics and Upgrades',
          text: 'Both tabs are now short tips with pictures, covering Capacity, selling, Sieges, RV Lab tiers, Mastery and Overdrive.' },
        { version: '0.18.1', icon: { texture: 'guide_portrait' }, title: 'Close a set of tips at once',
          text: 'Tips that come together show "Tip 1 of 3". Got it shows the next one and the red X closes the rest. Turn tips off with the new Tips switch in the pause menu.' },
        { version: '0.18.1', icon: { texture: 'ui_achievement' }, title: 'Shorter, easier to read text',
          text: 'Descriptions, tips and these notes were rewritten to be short and plain. Dark text on light windows has a white outline, like the perk names in the RV Lab.' },
        { version: '0.18.1', icon: { building: 'rvlab', level: 7 }, title: 'Upgrade and Research show the same stats',
          text: 'Every building shows its main stats as bars, the same for each kind of building. Upgrade shows what the next level adds, Research what the perk adds, plus its own number.' },
        { version: '0.18.1', icon: { building: 'cannon', level: 1 }, title: 'Every building page shows the same stats',
          text: 'The shop info, the Stats tab, other players\' villages and How to Play show the same stat bars as Upgrade. The shop info has a Build button.' },
        { version: '0.18.1', icon: { enemy: 'bicus' }, title: 'How to Play pages in the new look',
          text: 'Building and enemy pages look like the Upgrade window, with stat bars and fact rows. Enemies stand on their tile and flyers hover over it. Each enemy says Ground or Air instead of listing every defense.' },
        { version: '0.18.1', icon: { texture: 'ui_stat_mastery' }, title: 'Mastery has its own icon',
          text: 'A gold laurel with a ruby now marks Mastery in the Research window, the info panel and Upgrade. A merged building\'s ability shows its own icon next to its name.' },
        { version: '0.18.1', icon: { texture: 'ui_ability_rolling_thunder' }, title: 'Bigger perks and ability box in the RV Lab',
          text: 'Each perk path fills a third of the page, with bigger circles and icons. A merged building\'s Mastery page shows its ability in a big box with its icon and what it does.' },
        { version: '0.18.1', icon: { texture: 'ui_feast_ready' }, title: 'A new look for the wave hotbar',
          text: 'Hero abilities and spells sit in their own groups on matching tiles. Ready ones glow gold, dots show charges left, and a resting hero shows the seconds until it is back.' },
        { version: '0.18.1', icon: { texture: 'ui_settings_button' }, title: 'Credits in the new look',
          text: 'The Credits tab in Settings shows each group on its own card, with names on the left and what they did on the right. The Settings window is bigger.' },
        { version: '0.18.1', icon: { texture: 'ui_start_button' }, title: 'Human check above Log In',
          text: 'The "I\'m human" check now sits centered above the Log In and Create Account buttons, on computers and phones.' },
        { version: '0.18.1', icon: { texture: 'ui_settings_button' }, title: 'Every button clicks',
          text: 'Tabs, cards, perks, spells and player rows click when tapped, like the buttons. A greyed-out button buzzes instead.' },
        { version: '0.18.1', icon: { texture: 'guide_portrait' }, title: 'New look for the guide',
          text: 'The guide points with a bouncing yellow arrow and a glowing box, and the rest of the screen dims a little. He now stands right at the bottom of the screen.' },
        { version: '0.18.1', icon: { texture: 'ui_achievement' }, title: 'Achievements show this village',
          text: 'Achievements in your Profile show only the village you are playing, where you can claim them. Open another village to see its own.' }
      ] },
      { type: 'balance', entries: [
        { version: '0.18.1', icon: { enemy: 'tank' }, title: 'Tougher enemies',
          text: 'Every enemy has 25% more health, in every wave, Siege and Endless. Rewards stay the same.' },
        { version: '0.18.0', icon: { building: 'ra', level: 8 }, title: 'Defense prices follow their capacity',
          text: 'A defense\'s top level costs 115,200 Bitcoin per point: a Cannon 115,200, a Tower of Rah 345,600, the Diddypult 460,800. Lower levels follow one curve, and merging costs the top level price.' },
        { version: '0.18.1', icon: { building: 'storage', level: 10 }, title: 'Storage upgrades cost more',
          text: 'Bitcoin Storage upgrades cost as much as a Bitcoin Mine of the same level, up to 192,000 at Level 20. Shake Storage upgrades went up the same way.' }
      ] },
      { type: 'fix', entries: [
        { version: '0.18.1', icon: { building: 'multiTurret', level: 10 }, title: 'Tall info panels ran off the screen',
          text: 'The Stats tab of a merged defense like the Barrage Bastion and some Hero tabs ran past the bottom of the screen and hid their buttons. Tall panels now fit.' },
        { version: '0.18.1', icon: { building: 'fuelStation', level: 12 }, title: 'Spell stats over the Brew button',
          text: 'With every spell slot full, the last spell stat was drawn over the red note above the Brew button. Each stat now stays above it.' }
      ] }
    ],
    get entries() { return allEntries(this); }
  },
  {
    release: '0.17',
    version: '0.17.0',
    title: "What's New in v0.17",
    sections: [
      { type: 'feature', entries: [
        { version: '0.17.0', icon: { texture: 'ui_final_siege_trophy' }, title: 'The Final Siege at wave 150',
          text: 'Every boss comes, two of each: Da Baby Car, Tropy and the four giants, in front of three times the usual army. Save your Village Hall to earn the trophy and unlock Endless and Overdrive.' },
        { version: '0.17.0', icon: { building: 'townHall', level: 20 }, title: 'Endless: how far can your village go?',
          text: 'After the Siege, enemy health grows 3% a wave. Every 10 waves is a checkpoint: lose at wave 187 and you go back to your village at 180. Replayed waves pay 25%, and your best wave stays on the board.' },
        { version: '0.17.0', icon: { texture: 'ui_overdrive' }, title: 'Overdrive: power past the top level',
          text: 'After the Siege, the RV Lab\'s Overdrive tab sells more damage and health for every defense of a type and each Level 20 hero, up to almost +50%. Overdriven defenses glow blue.' },
        { version: '0.17.0', icon: { enemy: 'tropy' }, title: 'New boss: Tropy, wave 60',
          text: 'A flying cat lobster that flies straight to your Village Hall and bombs it. Only anti-air can reach it. Shot down, it crashes for 500 damage and drops an army, so bring it down outside your walls.' },
        { version: '0.17.0', icon: { enemy: 'steve' }, title: 'New enemy: Steve, wave 42',
          text: 'A support miner. Every 8 seconds he shouts and every enemy within 3 tiles gains a level, up to 3: more health, damage and speed. Bosses never level up. Pick him off early.' },
        { version: '0.17.0', icon: { enemy: 'rizzler' }, title: 'New enemy: Rizzler, wave 45',
          text: 'Throws cookies at your defenses from range. Every 9 seconds he dazzles the one he hits: it glows pink and shoots your other defenses for 5 seconds. Traps are immune. Reach him first.' },
        { version: '0.17.0', icon: { building: 'townHall', level: 20 }, title: 'Village Hall perks in the RV Lab',
          text: 'Command rallies nearby defenses after every spell and adds a spell slot, Treasury boosts its Bitcoin, Shakes and storage, and Bulwark toughens it when low, with a Royal Stomp once a raid.' }
      ] },
      { type: 'change', entries: [
        { version: '0.17.0', icon: { texture: 'ui_final_siege_trophy' }, title: 'Siege trophies and Overdrive Power online',
          text: 'Village profiles and the leaderboard show which villages survived the Final Siege and their Overdrive Power. Rank still goes by the furthest wave.' },
        { version: '0.17.0', icon: { texture: 'guide_portrait' }, title: 'Close any guide',
          text: 'Every tutorial, guide and tip has a red X in its corner that closes the whole guide at once. Closing the tutorial gives you the starter village.' },
        { version: '0.17.0', icon: { texture: 'ui_spawn_marker' }, title: 'Waves from one to three sides come in faster',
          text: 'From wave 5, a wave from three or fewer entrances sends enemies faster, and from a single entrance three at a time. Waves from four or more entrances are unchanged.' },
        { version: '0.17.0', icon: { enemy: 'babycar' }, title: 'Bosses face the way they came in',
          text: 'Da Baby Car and Tropy now face your village the whole way instead of turning at every bend.' },
        { version: '0.17.0', icon: { texture: 'enemy_babycar_death' }, title: 'Da Baby Car leaves a wreck',
          text: 'A destroyed Da Baby Car leaves its wreck where it falls. Its troops still burst out.' },
        { version: '0.17.0', icon: { enemy: 'slinger' }, title: 'How to Play: no Ranged tab',
          text: 'Cappuccino Assasino and Big Yahu walk in like the rest, so they now sit in the Ground tab.' }
      ] },
      { type: 'balance', entries: [
        { version: '0.17.0', icon: { enemy: 'babycar' }, title: 'Boss waves bring Tropy',
          text: 'Once you have met Tropy, every 10th wave adds one to its three Da Baby Cars. On other boss waves from wave 62, the second Da Baby Car is a Tropy.' }
      ] },
      { type: 'fix', entries: [
        { version: '0.17.0', icon: { building: 'house', level: 20 }, title: 'Waves that never ended',
          text: 'A wave could go on forever when gnomes kept repairing a building an unreachable enemy was hitting. Gnomes now stop repairing under fire once enemies enrage.' }
      ] }
    ],
    get entries() { return allEntries(this); }
  },
  {
    release: '0.16',
    version: '0.16.1',
    title: "What's New in v0.16",
    sections: [
      { type: 'feature', entries: [
        { version: '0.16.0', icon: { building: 'multiTurret', level: 10 }, title: 'New defense: MultiTurret, from Village Hall 4',
          text: 'Fires a quick volley of 4 small cannonballs at ground and air, each at a different enemy when it can. Great against swarms and flyers, but huge enemies take half damage. Has its own RV Lab research.' },
        { version: '0.16.0', icon: { building: 'bell', level: 5 }, title: 'New building: the Village Bell, from Village Hall 3', // level 5: v0.16.0's Level 3 picture, 10 levels since v0.16.1
          text: 'Rebuild the ruined bell in front of your Village Hall for 2,000 Bitcoin, then ring it between waves: your Mines and Collectors make 1.5x as much for 60 s, up to 2.5x for 90 s at Level 5. Once per break.' },
        { version: '0.16.0', icon: { building: 'bell', level: 9 }, title: 'The Village Bell pushes enemies back', // level 9: v0.16.0's Level 5 picture
          text: 'In a wave, the bell rings every 8 s when enemies are near and pushes every enemy within 4 tiles about a tile away, with no damage. Huge enemies only budge. Research louder, faster rings in the RV Lab.' },
        { version: '0.16.0', icon: { enemy: 'ballerina' }, title: 'New enemy: Ballerina Cappuccina, wave 8',
          text: 'A fast dancer. Every 5 s she spins for 2 s, and single-target shots miss her. Splash, chains, traps and spells still hit, so keep a Litman Mortar or Gandolf Tower near her path.' },
        { version: '0.16.0', icon: { enemy: 'bobrini' }, title: 'New enemy: Bobrini Cocosini, wave 16',
          text: 'A capybara in a coconut. Each attack heals every enemy within 2.5 tiles, itself too, for 4% of their health. Take it out first with long range, splash or the Energy Drink.' },
        { version: '0.16.0', icon: { enemy: 'fruli' }, title: 'New enemy: Fruli Frula, wave 9',
          text: 'The first air swarm: small flyers in packs of 4 to 6 that fly over walls and bite buildings. Splash and quick anti-air like the MultiTurret and Firework Launcher clean them up.' },
        { version: '0.16.0', icon: { enemy: 'glurbo' }, title: 'New enemy: Glurbo Fruttodrillo, wave 31',
          text: 'A slow, huge tank that hits for 300 and goes for the nearest building, walls too. Hold it with walls and focus it with the Cannon, Spear Thrower or Tower of Rah.' },
        { version: '0.16.0', icon: { texture: 'bld_multiTurret_merged_dl' }, title: 'MultiTurrets can merge: the Barrage Bastion',
          text: 'Merge two Level 10 MultiTurrets for twice the health and damage. Spin-Up makes each volley 15% quicker while enemies stay in range, up to 60%. 5 Mastery tiers.' },
        { version: '0.16.0', icon: { texture: 'deco_grove' }, title: 'Trees, groves and fireflies',
          text: 'Villages have trees and groves, and fireflies that glow at night. Remove a tree for 100 Bitcoin or a grove for 300 to free the spot and get a few Shakes back.' }
      ] },
      { type: 'change', entries: [
        { version: '0.16.0', icon: { texture: 'ui_shake' }, title: '1 Shake = 10 Bitcoin',
          text: 'Shakes are always worth 10 Bitcoin. Collectors fill in minutes like a mine, enemies pay a tenth of their bounty in Shakes, Shake prices went up and storage got smaller.' },
        { version: '0.16.0', icon: { enemy: 'tank' }, title: 'Waves are filled by Space',
          text: 'Every enemy takes up Space, from 1 for Tung Tung Tung Sahur to 15 for Glurbo, and each wave\'s Capacity grows with the wave number. Waves are about as strong as before.' },
        { version: '0.16.1', icon: { building: 'bell', level: 10 }, title: 'The Village Bell has 10 levels',
          text: 'Every upgrade costs Bitcoin and Shakes. Your bell keeps its picture, so old Level 2 is now Level 3. Level 10 at Village Hall 16 rings for 2.75x over 100 s.' },
        { version: '0.16.0', icon: { building: 'shakeCollector', level: 5 }, title: 'Gnomes work Shake Collectors too',
          text: 'Between waves, 2 gnomes work each Shake Collector and carry the extra Shakes to storage, like at the mines.' },
        { version: '0.16.0', icon: { enemy: 'skeleton' }, title: 'How to Play: tabs and card grids',
          text: 'Enemies and buildings are sorted into tabs of picture cards that fit your screen. Enemy cards show their first wave and Space. Click a card for its full page.' },
        { version: '0.16.0', icon: { spell: 'freeze' }, title: 'Spells raise a glass dome',
          text: 'Every spell raises a glassy dome in its color over its area while it works.' },
        { version: '0.16.0', icon: { spell: 'rage' }, title: 'One color for every effect',
          text: 'Each effect has one color everywhere: rage purple, Drop the Beat pink, healing green, frozen ice blue, burning orange-red, stunned yellow, oil amber, Sky Net teal.' },
        { version: '0.16.0', icon: { texture: 'ui_merge_arrow' }, title: 'Merge partners glow green',
          text: 'When you pick the second copy for a merge, every copy you can use glows green with a green arrow over it.' },
        { version: '0.16.1', icon: { building: 'bell', level: 1 }, title: 'The Village Bell guide finds your ruin',
          text: 'At Village Hall 3 or higher with the bell still a ruin, the guide points it out and shows how to rebuild and ring it.' },
        { version: '0.16.1', icon: { building: 'bell', level: 9 }, title: 'A smaller Village Bell',
          text: 'The bell is drawn smaller at every level, so it stays inside its plot.' },
        { version: '0.16.1', icon: { building: 'bell', level: 5 }, title: 'Village Bell card greyed out once built',
          text: 'Once your bell is rebuilt, its shop card is greyed out and says 1/1 built.' },
        { version: '0.16.1', icon: { texture: 'deco_grove' }, title: 'Smaller trees, bigger groves',
          text: 'Single trees are a bit smaller and groves a little bigger. They cover the same tiles and cost the same to remove.' },
        { version: '0.16.0', icon: { texture: 'proj_spear' }, title: 'Ballista Bolt flies as a spear',
          text: "The Locklair Citadel's Ballista Bolt now looks like the Spear Thrower's spear. It still pins its target." },
        { version: '0.16.0', icon: { building: 'queenAltar', level: 9 }, title: 'Encore Cloak notes rise from her head',
          text: "The Hatsune Queen's Encore Cloak notes now float up from the top of her head." }
      ] },
      { type: 'balance', entries: [
        { version: '0.16.0', icon: { building: 'rvlab', level: 5 }, title: 'Shake prices',
          text: 'Shake prices are about 1.5x what they were for research, RV Lab and Fuel Station levels, spells, merges, Mastery and hero levels. Bitcoin prices didn\'t change.' },
        { version: '0.16.0', icon: { building: 'shakeStorage', level: 15 }, title: 'Shake Collectors, Storages and the Village Hall',
          text: 'Collectors make 12 to 288 Shakes a minute and hold 12 to 1,015. Storages hold 100 to 13,300 and the Village Hall 50 to 950. The Village Hall makes 6 to 63 Shakes a minute.' },
        { version: '0.16.0', icon: { texture: 'ui_shake' }, title: 'Shakes from raids',
          text: 'Each enemy pays a tenth of its Bitcoin bounty in Shakes. Beating a wave pays 33 Shakes per wave number, up from 22.' },
        { version: '0.16.0', icon: { enemy: 'pork' }, title: 'John Pork and Brr Brr Patapim come a wave later',
          text: 'John Pork now comes at wave 11 and Brr Brr Patapim at 41, so waves 10 and 40 are Boss Waves again.' }
      ] },
      { type: 'fix', entries: [
        { version: '0.16.0', icon: { texture: 'guide_portrait' }, title: 'Guide bubbles fit their text',
          text: 'Long guide and tip messages could run out of their bubble. The bubble now grows to fit, on computers and phones.' },
        { version: '0.16.0', icon: { enemy: 'grunt' }, title: 'Defeated enemies lie where they fell',
          text: 'A defeated enemy was drawn halfway into the ground and under buildings. It now lies on the ground where it fell.' },
        { version: '0.16.0', icon: { spell: 'heat' }, title: 'Spicy Tornado no longer flashes every tick',
          text: 'Enemies in a Spicy Tornado flashed white on every tick. They now glow orange-red with one burn number every half second.' },
        { version: '0.16.1', icon: { texture: 'ui_bell_ready' }, title: "The bell's ready icon stays put",
          text: 'The ready icon over the bell jumped when you pointed at it. It now stays in one spot.' }
      ] }
    ],
    get entries() { return allEntries(this); }
  },
  {
    release: '0.15',
    version: '0.15.11',
    title: "What's New in v0.15",
    sections: [
      { type: 'feature', entries: [
        { version: '0.15.0', icon: { building: 'cannon', level: 9 }, title: 'Upgrade windows: see the next level before you buy',
          text: 'Upgrade opens a window with the next level\'s picture, what it adds and its price. A red note says what is missing. The Village Hall\'s window shows every building its next level unlocks.' },
        { version: '0.15.0', icon: { building: 'archer', level: 10 }, title: 'Merge window',
          text: 'Merge opens a window with the merged defense, its stats, ability and price. Confirm, then click the second copy on the map.' },
        { version: '0.15.4', icon: { building: 'townHall', level: 18 }, title: 'One device at a time',
          text: 'Your account plays on one device at a time. Logging in elsewhere stops the first device from saving, so an old copy can never overwrite your village.' },
        { version: '0.15.0', icon: { texture: 'ui_achievement' }, title: 'Achievements for each village',
          text: 'Each village earns its own achievements and rewards. Open your Profile to see and claim them. Player cards show each village\'s achievements.' },
        { version: '0.15.0', icon: { building: 'wall' }, title: 'Draw walls in Edit Mode',
          text: 'Pick up walls from the hotbar and drag across the map to lay a line or a corner. Store puts a lifted building back on the hotbar. An unsaved layout is kept for next time.' },
        { version: '0.15.0', icon: { building: 'rvlab' }, title: 'More research: Shake buildings and Mastery 4 and 5',
          text: 'Shake Collectors and Storages have their own research paths. Merged defenses have two more Mastery tiers, paid in Bitcoin and Shakes.' },
        { version: '0.15.2', icon: { building: 'fuelStation' }, title: 'Fuel Station guide, from Village Hall 2',
          text: 'A guide walks you through building the Fuel Station, brewing your free first Karuba Coffee and casting it in a wave.' },
        { version: '0.15.0', icon: { building: 'flock' }, title: 'Look closer at visited villages',
          text: 'Click a building in a village you visit to see its range and every perk and Mastery tier its owner researched.' }
      ] },
      { type: 'change', entries: [
        { version: '0.15.0', icon: { building: 'mine' }, title: 'One click collects every mine',
          text: 'Click a ready Bitcoin Mine or Shake Collector to collect from every one of that type, as far as your storage has room.' },
        { version: '0.15.0', icon: { texture: 'ui_coin' }, title: 'Gold is now called Bitcoin',
          text: 'Every price, reward, perk and tip now says Bitcoin. You keep everything you had.' },
        { version: '0.15.4', icon: { building: 'archer', level: 9 }, title: 'Building info looks like the upgrade window',
          text: 'Info, Stats and Hero tabs now match the upgrade window: the building on its grass tile, the same stat bars and fact rows.' },
        { version: '0.15.4', icon: { texture: 'ui_coin' }, title: 'Buy buttons show what you can afford',
          text: 'Upgrade, Rebuild and Merge stay green only when you have enough. When you\'re short they show the missing price in red, and update the moment you can pay.' },
        { version: '0.15.5', icon: { texture: 'ui_coin' }, title: 'Light grey when you\'re short',
          text: 'A buy button you can\'t afford is now light grey, with the missing price in red. Click it to see what\'s missing.' },
        { version: '0.15.7', icon: { building: 'mine', level: 5 }, title: 'Mines tell you when storage is full',
          text: 'Collecting with full storage now says "Bitcoin storage full!" or "Shake storage full!" and keeps everything inside.' },
        { version: '0.15.4', icon: { texture: 'ui_edit_layout_button' }, title: 'Edit Mode buttons in one row',
          text: 'Shift, Select Row, Remove All, Cancel and Save now sit in one row just above the hotbar, with the tip on a slim line above.' },
        { version: '0.15.0', icon: { building: 'townHall', level: 14 }, title: 'New Village Hall and Shake Storage pictures',
          text: 'Village Halls 13 to 20 and Shake Storages 13 to 16 have new artwork.' },
        { version: '0.15.9', icon: { texture: 'ui_feast_ready' }, title: 'New ability icons for enemies and heroes',
          text: 'Every enemy ability in How to Play has its own icon, and the hero and DJ abilities have new pictures.' },
        { version: '0.15.8', icon: { enemy: 'quandale' }, title: 'Enemy abilities in How to Play',
          text: 'Every enemy with a special ability shows it on its page: its name, an icon and what it does, with real numbers.' },
        { version: '0.15.0', icon: { building: 'rvlab' }, title: 'Bigger RV Lab and How to Play',
          text: 'The RV Lab has bigger cards, pages on phones, and asks before you spend Shakes. How to Play shows buildings as picture cards.' },
        { version: '0.15.0', icon: { hero: true }, title: 'Heroes rest at their own pace',
          text: 'A hero\'s nap counts down at normal speed even at 2x or 4x. Start a raid while one sleeps and they join when they wake.' },
        { version: '0.15.0', icon: { texture: 'ui_stat_star' }, title: 'Upgrades sparkle',
          text: 'A building that levels up lights up with gold sparkles and a "Level N!". The Village Hall\'s is the biggest.' },
        { version: '0.15.0', icon: { texture: 'ui_coin' }, title: 'Prices with coin and Shake icons',
          text: 'Every price shows its icon and turns red when you can\'t afford it. Greyed-out buttons and guide messages now make a sound.' },
        { version: '0.15.4', icon: { texture: 'title_logo' }, title: 'Messages in the game\'s style',
          text: 'The "opened on another device" and "turn your phone" messages now use the game\'s own windows and lettering.' },
        { version: '0.15.5', icon: { building: 'dj', level: 3 }, title: 'Moving dots on every wait',
          text: 'Every "please wait" message now has moving dots, so you can see the game is still working.' },
        { version: '0.15.4', icon: { building: 'dj', level: 4 }, title: 'Moving dots while connecting',
          text: 'Connecting, Logging in and Creating show moving dots while they work.' },
        { version: '0.15.8', icon: { building: 'dj', level: 2 }, title: 'A new startup jingle',
          text: 'The game starts with a new, clearer jingle.' },
        { version: '0.15.3', icon: { building: 'dj', level: 7 }, title: '"Tap to start" is back',
          text: 'The jingle plays every time you start. If your browser keeps sound off until you tap, the loading screen asks for a tap first.' },
        { version: '0.15.1', icon: { building: 'dj', level: 6 }, title: 'No more "Tap to start"',
          text: 'The jingle plays while loading when your browser allows sound. Otherwise loading goes straight to the menu.' },
        { version: '0.15.0', icon: { building: 'dj', level: 5 }, title: 'A startup jingle',
          text: 'The game plays a short jingle as it loads.' },
        { version: '0.15.10', icon: { texture: 'ui_aegis_ready' }, title: 'Arcane Aegis shows when it\'s ready',
          text: 'In a wave, the Arcane Aegis icon bobs over the Locklair Mage while it\'s ready, like the other heroes\' icons.' },
        { version: '0.15.8', icon: { building: 'queenAltar', level: 9 }, title: 'Encore Cloak has a new sound',
          text: 'The Hatsune Queen\'s Encore Cloak has a new sound.' },
        { version: '0.15.5', icon: { texture: 'ui_settings_button' }, title: 'Save and Quit',
          text: 'The pause menu\'s Quit to Title button is now Save and Quit, since it saves your village first.' },
        { version: '0.15.11', icon: { enemy: 'babycar' }, title: 'New audio credits',
          text: 'The Credits tab now credits the Da Baby Car voice line, from "Suge" by DaBaby, and the Hatsune Queen voice effects, Hatsune Miku by Crypton Future Media.' },
        { version: '0.15.5', icon: { texture: 'ui_achievement' }, title: 'Team credits for Brady and Nathan',
          text: 'The Credits tab names Brady as the creator of the game, and Nathan for testing and business analysis.' },
        { version: '0.15.4', icon: { texture: 'ui_achievement' }, title: 'Updated team credits',
          text: 'Robert is now credited for gameplay ideas, playtesting and balancing.' }
      ] },
      { type: 'balance', entries: [
        { version: '0.15.0', icon: { building: 'shakeCollector', level: 9 }, title: 'Shake Collectors make 3 times as much',
          text: 'A Shake Collector makes 3.6 Shakes a minute at Level 1 and 30.6 at Level 10, up from 1.2 and 10.2, and holds twice as much.' },
        { version: '0.15.0', icon: { building: 'shakeStorage', level: 15 }, title: 'Shake Storage: cheaper, bigger, Levels 13-16',
          text: 'Shake Storages cost less, hold more, 800 at Level 1, and go up to Level 16 with 12,500 Shakes.' },
        { version: '0.15.6', icon: { building: 'shakeCollector', level: 10 }, title: 'Shake Collectors and Storages: 30% more',
          text: 'Collectors make and hold 30% more, 4.7 to 39.8 Shakes a minute, and still fill in about half an hour. Storages hold 1,050 to 16,250.' },
        { version: '0.15.0', icon: { texture: 'ui_shake' }, title: 'More Shakes from raids',
          text: 'Beating a wave pays 22 Shakes per wave number, up from 15, and most enemies drop about a quarter more.' },
        { version: '0.15.0', icon: { hero: true }, title: 'Hero abilities grow every 5 levels',
          text: 'At hero Levels 5, 10, 15 and 20, Brisket Feast heals 2.5% more and Encore Cloak and Arcane Aegis last half a second longer.' },
        { version: '0.15.0', icon: { building: 'cannon', level: 10 }, title: 'Mastery costs Bitcoin too',
          text: 'Each Mastery tier costs Bitcoin as well as Shakes, and there are 5 tiers instead of 3. Tiers you have stay.' },
        { version: '0.15.0', icon: { enemy: 'grunt' }, title: 'Many-sided waves come a bit faster',
          text: 'With several entrances open, enemies spawn a little faster. Entrances still open one at a time.' }
      ] },
      { type: 'fix', entries: [
        { version: '0.15.5', icon: { building: 'townHall', level: 6 }, title: 'A save that can\'t be read is kept safe',
          text: 'An unreadable save opened as a new village and was lost at the next save. Now nothing changes, and Start Fresh asks first and keeps a backup.' },
        { version: '0.15.5', icon: { building: 'townHall', level: 18 }, title: 'One device at a time: new and deleted villages too',
          text: 'An older device could still make or delete a village. Now it stops and says the account was opened elsewhere.' },
        { version: '0.15.8', icon: { building: 'townHall', level: 3 }, title: 'First village name for long usernames',
          text: 'A long username gave a cut-off first village name. It now offers "Home Village" when the usual name doesn\'t fit.' },
        { version: '0.15.7', icon: { building: 'townHall', level: 9 }, title: 'Visited village names',
          text: 'A village named after its owner showed the name twice, like "Kim\'s Kim\'s Village". It now shows it once.' },
        { version: '0.15.0', icon: { building: 'townHall', level: 20 }, title: 'Village Halls 16-20 on the leaderboard',
          text: 'The leaderboard showed Village Halls above 15 as lower. It now shows the real level.' },
        { version: '0.15.4', icon: { building: 'rvlab', level: 5 }, title: 'RV Lab perk cards fit their text',
          text: 'Notes and checklists could run off their perk card or under the Research button. Everything now fits.' },
        { version: '0.15.4', icon: { building: 'altar', level: 5 }, title: 'Hero altars in the upgrade window',
          text: 'Hero altars looked too big and off center on the grass tile. They now stand in the middle, sized like in your village.' },
        { version: '0.15.2', icon: { texture: 'guide_portrait' }, title: 'Guide messages sound right away',
          text: 'The guide\'s message sound played late. It now plays the moment the message shows.' },
        { version: '0.15.0', icon: { building: 'townHall' }, title: 'Screen fit on phones',
          text: 'Turning or loading on a phone could leave the game the wrong size, with taps off target. It now refits every time.' },
        { version: '0.15.0', icon: { building: 'dj' }, title: 'Sound in visited villages',
          text: 'Visiting a village kept the menu music or stayed silent on phones. It now plays that village\'s sounds.' },
        { version: '0.15.0', icon: { building: 'mageAltar' }, title: 'Locklair Mage aura',
          text: 'The Mage\'s aura hid under buildings and stayed behind when he moved. It now shows over buildings and moves with him.' },
        { version: '0.15.0', icon: { building: 'wall' }, title: 'Wall sounds in Edit Mode',
          text: 'Placing walls quickly queued a long string of sounds. Each wall now plays one short sound.' }
      ] }
    ],
    get entries() { return allEntries(this); }
  },
  {
    release: '0.14',
    version: '0.14.0',
    title: "What's New in v0.14",
    sections: [
      { type: 'feature', entries: [
        { version: '0.14.0', icon: { building: 'shakeCollector', level: 9 }, title: 'New building: Shake Collector, from Village Hall 3',
          text: 'Makes Grimace Shakes all the time. Click it between waves when its Shake shows, like a Bitcoin Mine. Build 1 at Village Hall 3, up to 4 at Village Hall 14.' },
        { version: '0.14.0', icon: { building: 'shakeStorage', level: 11 }, title: 'New building: Shake Storage, from Village Hall 3',
          text: 'A glass tank that raises how many Shakes you can hold. Enemies that hit it spill some. Build 1, and a second at Village Hall 8.' },
        { version: '0.14.0', icon: { building: 'townHall', level: 10 }, title: 'Your Village Hall makes Shakes',
          text: 'The Village Hall now makes and holds a few Shakes too, more at every level.' }
      ] },
      { type: 'change', entries: [
        { version: '0.14.0', icon: { texture: 'ui_shake' }, title: 'Burgers are now Shakes',
          text: 'Burgers are now Grimace Shakes, with a purple bar and a new icon. You keep every one, and they pay for the same things.' },
        { version: '0.14.0', icon: { building: 'shakeStorage', level: 5 }, title: 'Shake Storages set how many Shakes you can hold',
          text: 'Your Village Hall and Shake Storages set the limit now, not the RV Lab. Shakes over the limit are kept and can be spent.' },
        { version: '0.14.0', icon: { hero: true }, title: 'Heroes have their own shop tab',
          text: 'The heroes moved from the Defenses tab to a new Heroes tab in the shop.' }
      ] }
    ],
    get entries() { return allEntries(this); }
  },
  {
    release: '0.13',
    version: '0.13.1',
    sections: [
      { type: 'feature', entries: [
        { version: '0.13.0', icon: { building: 'storage', level: 15 }, title: 'Storages now go up to Level 20',
          text: 'Bitcoin Storages have 20 levels, with a new Level 1 and new looks at Levels 12 to 15. Your Storages moved up one level, so they look the same and hold more.' }
      ] },
      { type: 'balance', entries: [
        { version: '0.13.1', icon: { building: 'townHall', level: 20 }, title: 'Village Halls 12-20 cost more',
          text: 'Village Hall upgrades from Hall 12 cost more to match the bigger Storages: 400,000 Bitcoin for Hall 12, up to 920,000 for Hall 20.' },
        { version: '0.13.1', icon: { building: 'storage', level: 15 }, title: 'At most 6 Storages',
          text: 'You can build up to 6 Storages from Village Hall 11, down from 10. Storages you already built stay.' },
        { version: '0.13.0', icon: { building: 'storage', level: 10 }, title: 'Cheaper Storage upgrades',
          text: 'Storage upgrades cost about half as much. Level 10 costs 24,000 Bitcoin, down from 51,200.' }
      ] }
    ],
    get entries() { return allEntries(this); }
  },
  {
    release: '0.12',
    version: '0.12.5',
    sections: [
      { type: 'feature', entries: [
        { version: '0.12.0', icon: { building: 'mageAltar', level: 20 }, title: 'New hero: the Locklair Mage, from Village Hall 10',
          text: 'A hero who never leaves his pedestal. His staff zaps one enemy at a time, ground or air, and his Sanctuary Aura heals buildings and heroes around him.' },
        { version: '0.12.0', icon: { building: 'mageAltar', level: 10 }, title: 'Arcane Aegis',
          text: "The Locklair Mage's ability, once per wave: for 4 seconds nothing inside his aura can be damaged, his pedestal too." }
      ] },
      { type: 'change', entries: [
        { version: '0.12.5', icon: { texture: 'ui_spawn_marker' }, title: 'Waves arrive one side at a time',
          text: 'A wave from several sides starts from one or two, and another side joins every 8 seconds. Its red "!" pulses as it opens.' },
        { version: '0.12.1', icon: { hero: true }, title: 'Hero profiles in the shop',
          text: "Every hero's shop card opens a profile with their picture, stats at any level, ability and perk paths." },
        { version: '0.12.4', icon: { enemy: 'toilet' }, title: 'New sounds',
          text: 'New sounds for heroes falling and getting up, arrows and bolts landing, buildings taking damage, freezing, the Skibidi Toilet and popping Neegy Balloons.' },
        { version: '0.12.5', icon: { texture: 'ui_aegis_ready' }, title: 'Arcane Aegis flashes the buildings it protects',
          text: 'Every building and wall the Aegis covers flashes white, so you can see what is safe.' },
        { version: '0.12.5', icon: { texture: 'ui_settings_button' }, title: 'The speed button shows the speed',
          text: 'The round button beside Start Wave reads 1x, 2x or 4x. Press it to step through them.' },
        { version: '0.12.3', icon: { texture: 'ui_encore_ready' }, title: 'New ability icons for the Brisket King and the Hatsune Queen',
          text: 'Brisket Feast is now a crowned, sizzling brisket and Encore Cloak a teal cloak swirling in music notes.' },
        { version: '0.12.2', icon: { building: 'mageAltar', level: 5 }, title: "The Locklair Mage's ring marks his range",
          text: 'His faint white ring now marks the edge of his range, and his health bar is back with the usual perk bar.' },
        { version: '0.12.1', icon: { building: 'mageAltar', level: 1 }, title: 'A tidier Locklair Mage',
          text: 'His health and perks share one plate, and selecting him lights up every building his Aegis protects.' },
        { version: '0.12.1', icon: { texture: 'ui_aegis_ready' }, title: 'Arcane Aegis has its own icon',
          text: 'A golden shield under a glowing dome marks his ability.' },
        { version: '0.12.0', icon: { texture: 'bld_flock_merged' }, title: 'New lightning for the F.L.O.C.K Mothership',
          text: 'Its Triple Zap now strikes as forking blue-white lightning.' },
        { version: '0.12.0', icon: { building: 'dj', level: 1 }, title: "DJ Babyface's hype meter empties after each wave",
          text: 'Every wave starts with an empty meter.' }
      ] },
      { type: 'balance', entries: [
        { version: '0.12.5', icon: { enemy: 'grunt' }, title: 'Fewer enemies at once from many sides',
          text: 'The more sides a wave uses, the slower each side sends enemies: one every 0.8 s from one side, up to 2.2 s from eight. Waves are just as big, only spread out.' },
        { version: '0.12.2', icon: { building: 'mageAltar', level: 20 }, title: "The Locklair Mage's aura reaches as far as his zap",
          text: 'Sanctuary Aura and Arcane Aegis now reach 6 tiles, like his staff, up from 4.5.' }
      ] },
      { type: 'fix', entries: [
        { version: '0.12.5', icon: { enemy: 'vaca' }, title: 'A La Vaca Saturno could freeze and hold up the wave',
          text: "La Vaca Saturno in a Frequency Jam stopped for good, so the wave couldn't end. Frequency Jam now only stops bombs and balloon troops." },
        { version: '0.12.5', icon: { texture: 'ui_settings_button' }, title: 'Sound cutting out at 4x speed',
          text: 'Big fights at 4x could silence the sound for the rest of the game. Sounds now share room and come back by themselves.' },
        { version: '0.12.5', icon: { texture: 'ui_spawn_marker' }, title: 'Black edges when zooming out fast',
          text: 'Zooming out quickly could leave black edges. The whole map now stays drawn.' },
        { version: '0.12.1', icon: { building: 'mageAltar', level: 10 }, title: "The Locklair Mage's zap leaves from his staff's gem",
          text: 'His lightning now comes from the gem at the top of his staff.' }
      ] }
    ],
    get entries() { return allEntries(this); }
  },
  {
    release: '0.11',
    version: '0.11.0',
    sections: [
      { type: 'feature', entries: [
        { version: '0.11.0', icon: { building: 'townHall', level: 19 }, title: 'Village Halls 16 to 20',
          text: 'Village Halls now go up to 20, with a new look every 2 levels from Hall 11. Each new hall allows more defenses and 12 more walls.' },
        { version: '0.11.0', icon: { building: 'wall', level: 10 }, title: 'Two new wall levels',
          text: 'Walls now have 10 levels, with a dark stone tower at Level 6 and a red skull fortress at Level 10. Your walls keep their look and strength.' },
        { version: '0.11.0', icon: { hero: true }, title: 'Both heroes go to Level 20',
          text: 'The Brisket King and the Hatsune Queen have 20 levels, one more per Village Hall from 16 to 20. Their altars change look every 4 levels.' },
        { version: '0.11.0', icon: { texture: 'ui_achievement' }, title: 'New achievements: Village Halls 15 and 20',
          text: 'Brainrot Empire at Village Hall 15 pays 60,000 Bitcoin and Eternal Brainrot at Village Hall 20 pays 150,000.' }
      ] },
      { type: 'change', entries: [
        { version: '0.11.0', icon: { building: 'wall', level: 6 }, title: 'Walls upgrade every 2 Village Halls',
          text: 'A new wall level opens at Village Halls 1, 3, 5 and so on, up to Level 10 at Hall 19. Walls above what your hall allows stay as they are.' },
        { version: '0.11.0', icon: { texture: 'hero_queen_select' }, title: 'The Hatsune Queen levels like the Brisket King',
          text: 'Her top level now follows your Village Hall: Levels 1 to 8 open at Village Hall 8, then one more per hall.' }
      ] }
    ],
    get entries() { return allEntries(this); }
  },
  {
    release: '0.10',
    version: '0.10.3',
    sections: [
      { type: 'feature', entries: [
        { version: '0.10.2', icon: { texture: 'bld_ra_merged' }, title: 'Towers of Rah can merge: the Great Pyramid of Rah',
          text: "Two Level 8 Towers of Rah merge into the Great Pyramid, whose beam burns twice as hot. At full heat, Solar Lance stretches the beam to the end of its range, burning every enemy in its path." }
      ] },
      { type: 'change', entries: [
        { version: '0.10.0', icon: { enemy: 'grunt' }, title: 'Waves get harder by wave, not by Village Hall',
          text: 'A wave\'s strength now depends only on its number, so upgrading your Village Hall no longer brings bigger waves. More entrances open as waves go on, all 8 from wave 65.' },
        { version: '0.10.0', icon: { enemy: 'pork' }, title: 'New enemies join at set waves',
          text: 'Each enemy first shows up at its own wave: John Pork at 10, the Skibidi Toilet and Bri Bri Bicus Dicus at 14, up to the Grimace Golem at 48. Da Baby Car drives in from wave 18.' },
        { version: '0.10.1', icon: { hero: true }, title: 'Both heroes go to Level 15',
          text: 'The Brisket King and the Hatsune Queen have 15 levels, and their altars change look every 3 levels.' },
        { version: '0.10.3', icon: { building: 'ra', level: 8 }, title: 'Towers of Rah are drawn smaller',
          text: 'Towers of Rah are drawn a little smaller, so the Great Pyramid sits on its tile and still stands above them.' },
        { version: '0.10.2', icon: { building: 'ra', level: 5 }, title: 'Towers of Rah grow at every level',
          text: 'Every Tower of Rah level now stands a little taller than the one before.' },
        { version: '0.10.0', icon: { texture: 'hero_queen_select' }, title: 'New Hatsune Queen poses',
          text: 'The Hatsune Queen has her own pictures for being knocked out, waking up and waving when you click her.' }
      ] },
      { type: 'balance', entries: [
        { version: '0.10.1', icon: { building: 'cannon', level: 1 }, title: 'More defenses at Village Halls 11 to 15',
          text: 'Every Village Hall after 10 adds a Cannon, a Locklair Tower and more of other defenses. At Village Hall 15, every mergeable defense comes in an even number.' }
      ] },
      { type: 'fix', entries: [
        { version: '0.10.3', icon: { texture: 'bld_ra_merged' }, title: 'The Great Pyramid of Rah sits on its tile',
          text: 'Its stone base hung over the back of its tile. It now sits in the middle, with the outline showing all around.' }
      ] }
    ],
    get entries() { return allEntries(this); }
  },
  {
    release: '0.9',
    version: '0.9.4',
    sections: [
      { type: 'feature', entries: [
        { version: '0.9.0', icon: { texture: 'map_background' }, title: 'A bigger village: the new 40 x 40 map',
          text: 'A painted forest at dawn, day, dusk and night with a 40 x 40 field, much more room than before. Your village moves over as it is. Zoom out to see the whole map.' },
        { version: '0.9.0', icon: { enemy: 'grunt' }, title: 'Raids from 8 entrances',
          text: 'Enemies can come down every path, over the bridge and across the waterfalls. Bigger Village Halls open more at once. Fog and markers show where the next wave comes from.' },
        { version: '0.9.1', icon: { texture: 'bld_catapult_merged' }, title: 'Diddypults can merge: the Diddy Trebuchet',
          text: 'Two Level 5 Diddypults merge into the Diddy Trebuchet, whose giant barrel hits twice as hard. Barrel Burst splits it into oil jugs that each leave a slick pool.' }
      ] },
      { type: 'change', entries: [
        { version: '0.9.3', icon: { building: 'rvlab', level: 5 }, title: 'Every Mastery path in the RV Lab',
          text: 'Every mergeable building shows its Mastery path in the RV Lab, greyed out until you merge one.' },
        { version: '0.9.4', icon: { building: 'fuelStation', level: 1 }, title: 'A sound for brewing spells',
          text: 'Brewing a spell now plays its own sound.' },
        { version: '0.9.3', icon: { building: 'cannon', level: 1 }, title: 'A sound for placing buildings',
          text: 'Buildings now land with their own sound when you place or move them.' },
        { version: '0.9.3', icon: { texture: 'map_background' }, title: 'Tiles blend into the grass',
          text: 'Tiles now fade softly into the painted grass at the edge of the field.' },
        { version: '0.9.3', icon: { texture: 'map_background' }, title: 'A sharp picture on big screens',
          text: 'The game draws at your screen’s full resolution, so it stays crisp on large screens. Low graphics keeps the lighter picture.' },
        { version: '0.9.2', icon: { texture: 'map_background' }, title: 'A new map: forest and mountains',
          text: 'A new battlefield between a forest and snowy mountains, with more room to build. Enemies come over five bridges, out of a cave and down two stairways.' },
        { version: '0.9.1', icon: { enemy: 'grunt' }, title: 'Raids from 7 entrances',
          text: 'Enemies no longer come across the left waterfall. All 7 entrances are in play from Village Hall 13.' },
        { version: '0.9.1', icon: { texture: 'deco_grass' }, title: 'Grass tufts and solid ground',
          text: 'Grass tufts grow across your field, just for looks. Every building and wall stands on a solid patch of grass.' },
        { version: '0.9.1', icon: { texture: 'bld_flock_merged' }, title: 'F.L.O.C.K Mothership stands on its tile',
          text: 'The Mothership now stands centered on its tile, clearly above a Level 10 F.L.O.C.K Tower.' }
      ] },
      { type: 'fix', entries: [
        { version: '0.9.2', icon: { hero: true }, title: 'A player’s card kept reopening',
          text: 'After a leaderboard visit, the title screen reopened that player’s card every time. Now it only reopens right after a visit.' },
        { version: '0.9.0', icon: { texture: 'bld_flock_merged' }, title: 'The F.L.O.C.K Mothership was tiny',
          text: 'It was smaller than the towers it was merged from. It now stands clearly bigger.' }
      ] }
    ],
    /** Every entry, section by section, which the asset plan and tests read. */
    get entries() { return allEntries(this); }
  },
  {
    release: '0.8',
    version: '0.8.12',
    sections: [
      { type: 'feature', entries: [
        { version: '0.8.0', icon: { texture: 'hero_queen' }, title: 'New hero: the Hatsune Queen, from Village Hall 8',
          text: 'A crossbow hero who shoots ground and air from range. Her Encore Cloak hides her for 4 s while her bolts hit much harder and pierce. She has her own RV Lab tree.' },
        { version: '0.8.0', icon: { texture: 'ui_merge_gear' }, title: 'Merge your defenses',
          text: 'Two Level 10 Cannons, Locklair Towers, Litman Mortars or Firework Launchers merge into one building as strong as both, with its own ability and a gold Mastery track. Select one and press Merge.' },
        { version: '0.8.2', icon: { texture: 'bld_wizard_merged' }, title: 'Gandolf Towers can merge: Gandolf the Grand',
          text: 'Two Level 10 Gandolf Towers merge into Gandolf the Grand. You Shall Not Pass raises a magic wall every 10 s that holds ground enemies in place for his fireballs.' },
        { version: '0.8.2', icon: { texture: 'bld_flock_merged' }, title: 'F.L.O.C.K Towers can merge: the Mothership',
          text: 'Two Level 10 F.L.O.C.K Towers merge into the Mothership, which fights back. Triple Zap hits the 3 closest enemies every second, ground or air.' },
        { version: '0.8.3', icon: { texture: 'bld_spear_merged_dl' }, title: 'Spear Throwers can merge: the Harpoon Ballista',
          text: 'Two Level 10 Spear Throwers merge into the Harpoon Ballista, whose spears hit twice as hard. Every 3rd throw, Reel In drags the toughest enemy 3 tiles back. Bosses are only slowed.' },
        { version: '0.8.11', icon: { texture: 'bld_ksi_merged' }, title: 'KSI Towers can merge: the KSI Frost Fortress',
          text: 'Two Level 10 KSI Towers merge into the Frost Fortress, whose bottles hit twice as hard. Shatter makes chilled enemies burst into ice shards when they die, so a crowd can shatter in a chain.' },
        { version: '0.8.0', icon: { enemy: 'quandale' }, title: 'New enemy: Quandale Dingle, from Village Hall 7',
          text: 'A fast street fighter who dashes into a building with a big hit that stuns it, then keeps punching. A wall in his way stops the dash.' },
        { version: '0.8.0', icon: { enemy: 'grimace' }, title: 'New enemy: Grimace Golem, from Village Hall 11',
          text: 'A huge purple tank that leaves goo as he walks. Troops that step in it get enraged, and he leaves a big puddle when he falls. Take him down early.' },
        { version: '0.8.0', icon: { building: 'townHall', level: 11 }, title: 'Village Halls 12 to 15',
          text: 'Four more Village Hall levels, each with new buildings, extra walls and tougher waves. Open your Village Hall to see what the next level adds.' },
        { version: '0.8.0', icon: { texture: 'ui_start_button' }, title: '2x wave speed',
          text: 'Press the 2x button next to Start Wave, or T, to play waves at double speed until you turn it off.' },
        { version: '0.8.0', icon: { texture: 'ui_medal_1' }, title: 'Leaderboard: every village',
          text: 'Every village has its own spot on the leaderboard, so all your villages can climb it.' }
      ] },
      { type: 'change', entries: [
        { version: '0.8.9', icon: { texture: 'ui_start_button' }, title: '4x wave speed',
          text: 'Press the speed button once for 2x, again for 4x, and once more for normal speed.' },
        { version: '0.8.0', icon: { building: 'townHall', level: 11 }, title: 'Village Hall 11: new defenses instead of Bonus Slots',
          text: 'Bonus Slots are gone. Village Hall 11 gives one more Tower of Rah, Gandolf, Diddypult, KSI Tower and Cannon. Buildings you built with Bonus Slots keep working.' },
        { version: '0.8.12', icon: { texture: 'ui_merge_gear' }, title: 'See which buildings can merge',
          text: 'Mergeable buildings show a greyed Merge button before Level 10. Click it to see how merging works.' },
        { version: '0.8.6', icon: { texture: 'bld_spear_merged_dl' }, title: 'The Harpoon Ballista gets its own picture',
          text: 'The Harpoon Ballista has its own giant ballista tower that turns to face its target.' },
        { version: '0.8.10', icon: { texture: 'bld_spear_merged_dl' }, title: 'Harpoon Ballista fits its tile',
          text: 'The Harpoon Ballista is a little smaller again, so its tile outline shows all around it.' },
        { version: '0.8.8', icon: { texture: 'bld_flock_merged' }, title: 'F.L.O.C.K Mothership smaller',
          text: 'The Mothership is drawn smaller so it fits its tile.' },
        { version: '0.8.7', icon: { texture: 'bld_spear_merged_dl' }, title: 'Harpoon Ballista a little smaller',
          text: 'The Harpoon Ballista is closer in size to the other merged defenses.' },
        { version: '0.8.5', icon: { texture: 'bld_flock_merged' }, title: 'Triple Zap looks like a tesla coil',
          text: 'The Mothership’s zaps are now crackling beams of electricity that follow their targets.' },
        { version: '0.8.5', icon: { texture: 'ui_ability_rolling_thunder' }, title: 'New merged ability icons',
          text: 'Every merged ability has its own painted icon. Merged buildings have a new gear badge, and armored enemies a new shield by their health bar.' },
        { version: '0.8.4', icon: { texture: 'ui_settings_button' }, title: 'A way out when something breaks',
          text: 'If an error freezes the game, a window offers Keep Playing and Reload. Server problems show a plain message with Retry.' },
        { version: '0.8.0', icon: { building: 'cannon', level: 10 }, title: 'No more selling',
          text: 'Each Village Hall allows a set number of each building, so selling is gone. Move buildings in edit mode instead.' },
        { version: '0.8.0', icon: { enemy: 'grimace' }, title: 'Two new wave themes',
          text: 'Dash Gang with Quandale Dingles and Sharks, and Goo Parade with Grimace Golems, join the rotation once those enemies appear.' },
        { version: '0.8.0', icon: { texture: 'ui_league_champion' }, title: 'Visit from the player’s profile',
          text: 'Leaderboard and Find Players rows now open a Profile, and you visit villages from there. Back returns you step by step.' },
        { version: '0.8.3', icon: { building: 'rvlab' }, title: 'No free path reset after merging',
          text: 'Merging no longer gives a free path reset. A reset always costs its normal price.' },
        { version: '0.8.2', icon: { hero: true }, title: 'Heroes sleep at night',
          text: 'At night with no raid on, heroes walk home and sleep on their altars. Start a raid and they wake up.' },
        { version: '0.8.3', icon: { texture: 'bld_flock_merged' }, title: 'New F.L.O.C.K Mothership picture',
          text: 'The Mothership has its own picture instead of a bigger, glowing tower.' },
        { version: '0.8.4', icon: { building: 'cannon', level: 10 }, title: 'Mega Cannon a little smaller',
          text: 'The merged Cannon is a little smaller, so it doesn’t crowd its neighbors.' },
        { version: '0.8.3', icon: { texture: 'ui_achievement' }, title: 'New achievement sounds',
          text: 'Earning and claiming an achievement each have a new sound.' },
        { version: '0.8.3', icon: { texture: 'ui_medal_1' }, title: 'Pages on the leaderboard and Find Players',
          text: 'Page through every village on the leaderboard, 10 at a time. Find Players loads 8 a page, so both open faster.' },
        { version: '0.8.3', icon: { texture: 'ui_league_champion' }, title: 'Spam protection',
          text: 'Searches are spaced a second apart, and a few wrong passwords in a row make you wait a few seconds.' },
        { version: '0.8.3', icon: { texture: 'ui_edit_layout_button' }, title: 'Cleaner edit mode',
          text: 'In edit mode, buildings show only their level badge so you can see your layout.' },
        { version: '0.8.3', icon: { texture: 'bld_wizard_merged' }, title: 'Gandolf the Grand a little smaller',
          text: 'Gandolf the Grand is a little smaller, so he fits in with your other buildings.' },
        { version: '0.8.3', icon: { texture: 'bld_firework_merged_left' }, title: 'Missile Silo a little bigger',
          text: 'The Missile Silo is a little bigger so it stands out.' },
        { version: '0.8.3', icon: { building: 'flock', level: 10 }, title: 'F.L.O.C.K Towers a little smaller',
          text: 'F.L.O.C.K Towers and the Mothership are drawn a little smaller.' },
        { version: '0.8.3', icon: { texture: 'ui_settings_button' }, title: 'Credits: audio and assets',
          text: 'The Credits tab has sections, with fuller team credits and who made the sounds and images.' },
        { version: '0.8.2', icon: { texture: 'ui_encore_ready' }, title: 'New Encore Cloak icon',
          text: 'The Encore Cloak has its own picture, a purple cloak.' },
        { version: '0.8.2', icon: { texture: 'ui_merge_gear' }, title: 'Bigger ability icons',
          text: 'Merged defenses show their ability in a bigger box, like the heroes.' },
        { version: '0.8.1', icon: { texture: 'bld_cannon_merged_dl' }, title: 'Bigger shots for merged defenses',
          text: 'The Mega Cannon and Missile Silo fire bigger shots that stand out.' },
        { version: '0.8.1', icon: { texture: 'ui_merge_gear' }, title: 'Mastery shows when it’s ready',
          text: 'The Mastery column pulses when you can research its next tier.' },
        { version: '0.8.2', icon: { texture: 'ui_merge_gear' }, title: 'Mastery column look',
          text: 'The Mastery column keeps a steady gold outline and gold text.' },
        { version: '0.8.1', icon: { texture: 'title_logo' }, title: 'New app icon',
          text: 'Add the game to your home screen and it gets a proper app icon. The browser tab shows it too.' },
        { version: '0.8.0', icon: { enemy: 'tank' }, title: 'Title screen',
          text: 'Tripi Tropi is smaller on the title screen.' },
        { version: '0.8.0', icon: { texture: 'ui_settings_button' }, title: 'New perk sound',
          text: 'Researching a perk or Mastery tier has a new sound.' }
      ] },
      { type: 'balance', entries: [
        { version: '0.8.2', icon: { building: 'wizard', level: 10 }, title: 'Gandolf Towers back to 6',
          text: 'Village Halls give up to 6 Gandolf Towers again, and pairs can merge into Gandolf the Grand.' },
        { version: '0.8.1', icon: { building: 'wizard', level: 10 }, title: 'Fewer Gandolf Towers',
          text: 'Gandolf Towers top out at 4 instead of 6, and Village Hall 12 gives a Litman Mortar instead. You keep every Gandolf you built.' }
      ] },
      { type: 'fix', entries: [
        { version: '0.8.12', icon: { texture: 'bld_ksi_merged' }, title: 'KSI Frost Fortress sat off its tile',
          text: 'The Frost Fortress hung over the tiles behind it. It now stands centered on its own tile.' },
        { version: '0.8.7', icon: { texture: 'bld_cannon_merged_dl' }, title: 'Merged defenses fire from the right spot',
          text: 'Merged shots came out of the middle of the tower. They now leave from the barrel, nose, staff or bolt tip.' },
        { version: '0.8.7', icon: { texture: 'hero_queen_attack' }, title: 'The Hatsune Queen’s bolts leave her crossbow',
          text: 'Her bolts started near her waist. They now fly from the tip of her crossbow.' },
        { version: '0.8.5', icon: { texture: 'ui_medal_1' }, title: 'Ranks on player cards match the leaderboard',
          text: 'A player card could show a different rank from the leaderboard. It now shows their best village’s rank.' },
        { version: '0.8.5', icon: { building: 'townHall', level: 15 }, title: 'Village Hall shown as 11',
          text: 'Villages above Village Hall 11 showed as 11 online. They show their real level now.' },
        { version: '0.8.4', icon: { texture: 'ui_medal_1' }, title: 'Leaderboard showed a server error',
          text: 'The leaderboard could show a database error. It loads again, and falls back to the per-player board if needed.' },
        { version: '0.8.3', icon: { texture: 'ui_league_champion' }, title: 'Stuck when visiting a village again',
          text: 'Visiting a second time after Back left the screen stuck. Visiting now works every time.' },
        { version: '0.8.3', icon: { texture: 'ui_league_champion' }, title: 'Find Players buttons past the edge',
          text: 'A sort button ran past the edge of the window. They all fit now.' },
        { version: '0.8.0', icon: { building: 'townHall', level: 1 }, title: 'Village drawn as plain blocks',
          text: 'On a slow connection, pictures that failed to load stayed as blocks. The game keeps trying and offers Retry and Reload.' },
        { version: '0.8.1', icon: { texture: 'hero_queen' }, title: 'Hatsune Queen’s shots were silent',
          text: 'With many Locklair Towers firing, her shots often made no sound. Every shot plays now.' },
        { version: '0.8.0', icon: { hero: true }, title: 'Hero health bar not full',
          text: 'After an altar upgrade, the hero’s health bar looked hurt. It now stays full.' },
        { version: '0.8.0', icon: { texture: 'ui_settings_button' }, title: 'Sound with the sliders at 0',
          text: 'Some sounds kept playing after you turned the sliders down. Every slider now silences right away.' },
        { version: '0.8.0', icon: { texture: 'ui_league_champion' }, title: 'Black screen when visiting a village',
          text: 'Visiting a big village showed a black screen while loading. It now appears right away and fills in.' },
        { version: '0.8.0', icon: { texture: 'ui_league_champion' }, title: 'Buttons stuck after visiting a village',
          text: 'Coming back from a visit could leave the title screen buttons unclickable. They work again.' },
        { version: '0.8.0', icon: { enemy: 'quandale' }, title: 'Enemies drawn as a plain box',
          text: 'An enemy whose picture hadn’t loaded showed as a box. It now shows a simple stand-in figure.' }
      ] }
    ],
    get entries() { return allEntries(this); }
  },
  {
    release: '0.7',
    version: '0.7.1',
    sections: [
      { type: 'feature', entries: [
        { version: '0.7.0', icon: { texture: 'ui_league_champion' }, title: "Visit other players' villages",
          text: 'Visit from the leaderboard, or search by name, league or Village Hall in Find Players. A player\'s card shows their stats, achievements and villages. Turn visitors off in Settings.' },
        { version: '0.7.0', icon: { enemy: 'babycar' }, title: 'Themed waves',
          text: 'Every wave has a theme, like Iron Legion or Sky Fire, that rotates so no two in a row feel the same. Every 10th wave is a Boss Wave, and each new enemy gets a debut wave.' },
        { version: '0.7.0', icon: { enemy: 'bicus' }, title: 'New enemy: Bri Bri Bicus Dicus, from Village Hall 5',
          text: 'An armored legionary. Its armor bar must break before it takes health damage. Heavy hitters crack it fastest.' },
        { version: '0.7.0', icon: { enemy: 'frigo' }, title: 'New enemy: Frigo Camillo, from Village Hall 6',
          text: 'A fridge on legs whose freezing aura makes your defenses and the Brisket King attack 35% slower. Pick it off from range.' },
        { version: '0.7.0', icon: { enemy: 'bombo' }, title: 'New enemy: Bombombini Gusini, from Village Hall 8',
          text: 'A fire-breathing goose that burns one building and scorches its neighbors. Only anti-air can stop it.' },
        { version: '0.7.0', icon: { enemy: 'lirili' }, title: 'New enemy: Lirili Larila, from Village Hall 9',
          text: 'An earthquake tank whose stomps hit every building and wall around it. Walls take the most.' }
      ] },
      { type: 'change', entries: [
        { version: '0.7.0', icon: { enemy: 'chimp' }, title: 'Brr Brr Patapim drops Chimpanzinis, now from Village Hall 10',
          text: 'Patapim now drops a Chimpanzini Bananini every few seconds. They leap your walls and dive into the nearest building for one big hit.' },
        { version: '0.7.1', icon: { enemy: 'yahu' }, title: 'Big Yahu: airstrikes hit one building',
          text: 'Big Yahu’s missiles now hit only the building they’re aimed at.' },
        { version: '0.7.1', icon: { building: 'cannon' }, title: 'Visiting: new building cards',
          text: 'Clicking a building in someone else’s village opens a card with its picture, stats, targets and perks.' },
        { version: '0.7.1', icon: { enemy: 'grunt' }, title: 'Incoming troops fold up',
          text: 'The troop list by each red arrow starts as one small button with the total. Click it to see every troop.' },
        { version: '0.7.1', icon: { texture: 'ui_league_champion' }, title: 'Green Visit buttons',
          text: 'The eye buttons for visiting are now green Visit buttons.' },
        { version: '0.7.1', icon: { texture: 'ui_start_button' }, title: 'What’s New: past updates',
          text: 'This window has a tab for each update, so you can read what came in each one.' },
        { version: '0.7.1', icon: { enemy: 'frigo' }, title: 'More enemies speak up',
          text: 'Bri Bri Bicus Dicus, Frigo Camillo, Brr Brr Patapim, Lirili Larila and Da Baby Car now shout lines during a raid.' },
        { version: '0.7.1', icon: { enemy: 'bones' }, title: 'How to Play: see the troops enemies bring',
          text: 'Enemies that bring troops have a button on their page that opens that troop’s page.' },
        { version: '0.7.1', icon: { texture: 'ui_medal_2' }, title: 'Leaderboard ranks and league badges stand out',
          text: 'Medals are sized by place, every rank sits on its own badge, and league badges grow with each league.' },
        { version: '0.7.0', icon: { texture: 'ui_medal_1' }, title: 'Leaderboard medals',
          text: 'The top three players wear gold, silver and bronze medals.' },
        { version: '0.7.0', icon: { building: 'rvlab' }, title: 'How to Play and the RV Lab, tidied',
          text: 'How to Play lists all 22 enemies, with a new Summoned group. The RV Lab\'s building list no longer overlaps.' }
      ] },
      { type: 'balance', entries: [
        { version: '0.7.1', icon: { enemy: 'bicus' }, title: 'Bri Bri Bicus Dicus: tougher armor',
          text: 'While its armor holds, it takes 30% less damage from every hit.' },
        { version: '0.7.0', icon: { enemy: 'tank' }, title: 'Late waves make room for the new enemies',
          text: 'From Village Hall 9, regular troops thin out as new enemies join, so waves stay about as strong as before.' }
      ] },
      { type: 'fix', entries: [
        { version: '0.7.1', icon: { building: 'fuelStation' }, title: 'Fuel Station text fits',
          text: 'Text in the Fuel Station’s windows ran over buttons. It all fits now.' }
      ] }
    ],
    get entries() { return allEntries(this); }
  },
  {
    release: '0.6',
    version: '0.6.3',
    sections: [
      { type: 'feature', entries: [
        { version: '0.6.0', icon: { building: 'ksi' }, title: 'New defense: KSI Tower, from Village Hall 5',
          text: 'Throws ice-cold bottles that splash ground and air enemies and chill them, so they slow down. Research Blizzard, Fully Frozen or Snowball in the RV Lab.' },
        { version: '0.6.1', icon: { building: 'townHall', level: 11 }, title: 'Village Hall 11 and Bonus Slots',
          text: 'A new top Village Hall with 5 Bonus Slots: each is one more defense of any kind past its limit, at the normal price.' },
        { version: '0.6.0', icon: { enemy: 'pork' }, title: 'New enemy: John Pork, from Village Hall 4',
          text: 'When a F.L.O.C.K Tower spots him, his phone call silences the F.L.O.C.K Towers around him for a few seconds.' },
        { version: '0.6.0', icon: { enemy: 'skeleton' }, title: 'New enemy: Rahhh Skeleton, from Village Hall 6',
          text: 'A skeleton warrior who calls Skeletons out of the ground near your base. Take him out before he gets close.' },
        { version: '0.6.0', icon: { enemy: 'vaca' }, title: 'New enemy: La Vaca Saturno, from Village Hall 7',
          text: 'A tough flyer that throws boulders that bounce on behind their target three times.' },
        { version: '0.6.0', icon: { enemy: 'yahu' }, title: 'New enemy: Big Yahu, from Village Hall 8',
          text: 'Calls missiles down from long range. The red target on the ground shows where they will hit.' },
        { version: '0.6.0', icon: { enemy: 'patapim' }, title: 'New enemy: Brr Brr Patapim, from Village Hall 9',
          text: 'A huge, slow tank whose earthquakes shake every building and wall around him. Walls take extra damage.' },
        { version: '0.6.2', icon: { texture: 'ui_start_button' }, title: 'Loads much faster, especially on phones',
          text: 'The game downloads about 8 times less before the title screen and loads the rest while you play.' },
        { version: '0.6.0', icon: { building: 'wall' }, title: 'Move a whole row of walls',
          text: 'In edit mode, press Select Row and click a wall to pick up its whole row.' }
      ] },
      { type: 'change', entries: [
        { version: '0.6.1', icon: { enemy: 'bones' }, title: 'Rahhh Skeleton summons Skeletons',
          text: 'Near your base he calls up three Skeletons, then more every few seconds, up to six at once. He no longer enrages others.' },
        { version: '0.6.3', icon: { building: 'ksi', level: 9 }, title: 'KSI Tower: icy new effects',
          text: 'Its bottles fly with a frosty trail and burst in ice shards, mist and snowflakes.' },
        { version: '0.6.0', icon: { enemy: 'tank' }, title: 'How to Play: a new enemy guide',
          text: 'Every enemy fits on one page in groups. Click one to see what it does, what can hit it and its stats.' },
        { version: '0.6.0', icon: { hero: true }, title: 'The Brisket King on his altar',
          text: 'The Brisket King now shows on his altar in the shop, How to Play and the RV Lab, and his Hero tab is cleaner.' },
        { version: '0.6.0', icon: { spell: 'rage' }, title: 'Spells have sounds',
          text: 'Every spell plays its own sound when cast.' },
        { version: '0.6.2', icon: { enemy: 'neegy' }, title: 'Title screen',
          text: 'The gold Neegy no longer stands on the title screen.' },
        { version: '0.6.1', icon: { texture: 'ui_shop_button' }, title: 'Smaller things',
          text: 'The shop\'s page arrows are blue, and four new enemies joined the title screen.' }
      ] },
      { type: 'balance', entries: [
        { version: '0.6.3', icon: { building: 'townHall', level: 11 }, title: 'Village Hall 11: Bonus Slots are for defenses',
          text: 'Bonus Slots take defenses and traps only. Village Hall 11 allows one more Mine, Storage and House instead.' }
      ] },
      { type: 'fix', entries: [
        { version: '0.6.3', icon: { building: 'ra', level: 7 }, title: 'Tower of Rah losing its heat',
          text: 'A flyer at the edge of its range kept resetting its beam. The beam now holds on a little past its range.' },
        { version: '0.6.3', icon: { enemy: 'grunt' }, title: 'Enemies hiding under rubble',
          text: 'Enemies crossing a destroyed building were drawn under its rubble. They now walk on top of it.' },
        { version: '0.6.2', icon: { building: 'wall', level: 8 }, title: "The wall's info in the shop",
          text: 'The wall\'s info in the shop shows the level new walls are built at, with its picture and health.' },
        { version: '0.6.0', icon: { building: 'mortar', level: 7 }, title: 'Mortar firing while loading',
          text: 'The title screen\'s mortar fired over and over on phones while loading. It now waits.' }
      ] }
    ],
    get entries() { return allEntries(this); }
  }
];

/** Every What's New tab, newest first: the latest update, then the history. */
export const PATCH_RELEASES = [PATCH_NOTES, ...PATCH_HISTORY];

// v0.20 (Brady): the window shows a few era tabs, not one per minor update: the latest minor update alone ("v0.20 ·
// Latest"), then the older ones in blocks of ERA_SIZE minors ("v0.15-0.19", "v0.10-0.14", "v0.6-0.9"). Inside a tab
// each patch is its own heading, newest first, with its changes under it. The data above stays one object per minor.
export const ERA_SIZE = 5;
const minorOf = (release) => Number(String(release).split('.')[1]);
/** A version as a number to sort by: '0.19.9' -> 19009. */
export const versionRank = (v) => String(v).split('.').map(Number).reduce((a, n) => a * 1000 + (n || 0), 0);

/**
 * The What's New tabs: [{ label, title, releases, latest }], newest first. The latest release is a tab of its own;
 * the older ones share a tab per ERA_SIZE minor numbers (0.15-0.19), labeled from the first to the last it holds.
 */
export function patchEras(releases = PATCH_RELEASES) {
  if (!releases.length) return [];
  const [latest, ...older] = releases;
  const eras = [{ label: `v${latest.release} · Latest`, title: latest.title, releases: [latest], latest: true }];
  for (const rel of older) {
    const block = Math.floor(minorOf(rel.release) / ERA_SIZE);
    const last = eras[eras.length - 1];
    if (!last.latest && last.block === block) last.releases.push(rel);
    else eras.push({ block, releases: [rel], latest: false });
  }
  for (const era of eras) {
    if (era.latest) continue;
    const lo = era.releases[era.releases.length - 1].release, hi = era.releases[0].release;
    const span = lo === hi ? `v${hi}` : `v${lo}-${hi}`;
    era.label = span;
    era.title = `What's New in ${lo === hi ? `v${hi}` : `v${lo} to v${hi}`}`;
  }
  return eras;
}

/**
 * An era's patches, newest first: [{ version, entries: [{ entry, section }] }], each patch's entries in the sections'
 * fixed order (New Features, Changes, Balance, Bug Fixes), as listed inside a section.
 */
export function erasPatches(era) {
  const byVersion = new Map();
  for (const rel of era.releases) {
    for (const type of PATCH_SECTION_ORDER) {
      const sec = rel.sections.find((x) => x.type === type);
      for (const entry of sec ? sec.entries : []) {
        if (!byVersion.has(entry.version)) byVersion.set(entry.version, []);
        byVersion.get(entry.version).push({ entry, section: type });
      }
    }
  }
  return [...byVersion.entries()].sort((a, b) => versionRank(b[0]) - versionRank(a[0]))
    .map(([version, list]) => ({ version, entries: list.sort((a, b) => PATCH_SECTION_ORDER.indexOf(a.section) - PATCH_SECTION_ORDER.indexOf(b.section)) }));
}

/** Section headings and colors, in their fixed order. */
export const PATCH_SECTIONS = {
  feature: { title: 'New Features', color: 0x4caf3a },
  change: { title: 'Changes', color: 0x3d8bdc },
  balance: { title: 'Balance', color: 0xd9871e }, // (v0.24: a deeper amber so its white tag reads)
  fix: { title: 'Bug Fixes', color: 0xc8463c }
};
/** v0.20: the short tag an entry gets in What's New, now that its patch is the heading. */
export const SECTION_TAGS = { feature: 'New', change: 'Change', balance: 'Balance', fix: 'Fix' };
export const PATCH_SECTION_ORDER = ['feature', 'change', 'balance', 'fix'];
