// The enemies and merges shown in scene 6 (names are the game's src/config.js `name`).
// - The 8 wave enemies: a short line from each one's How to Play description (ENEMY_DESCRIPTIONS, src/enemyText.js).
//   (The Skeleton, the Neegy and Chimpanzini Bananini are left out: other enemies spawn them.)
// - The 10 merges: config.merges name, ability and ability icon; each recorded merging in the game (h_merge_<type>.mp4).
// - 6 special enemies in 3 pairs: the ability line from docs/phase3/team/enemy-ability-icon-prompts.md ("Ability (as in
//   game)"), itself written from the same descriptions; each shown with its recorded clip (e_<kind>.mp4).
export type Enemy = { kind: string; name: string; line: string };

export const NORMAL_ENEMIES: Enemy[] = [
  { kind: 'grunt', name: 'Tung Tung Tung Sahur', line: 'A basic foot soldier. They come in big groups.' },
  { kind: 'slinger', name: 'Cappuccino Assasino', line: 'Stays back and throws stones at buildings.' },
  { kind: 'tank', name: 'Tripi Tropi Tropi Tripa', line: 'A slow, armored brute with lots of health.' },
  { kind: 'bomber', name: 'Bombadillo Crocadillo', line: 'Flies over walls and drops bombs.' },
  { kind: 'shark', name: 'Tralalero Tralala', line: 'A fast runner that jumps over walls.' },
  { kind: 'bombo', name: 'Bombombini Gusini', line: 'Breathes fire on a building; the flames scorch the ones next to it.' },
  { kind: 'balloon', name: 'Neegy Balloon', line: 'Floats over walls, dropping Neegies on your air defenses.' },
  { kind: 'vaca', name: 'La Vaca Saturno', line: 'Throws boulders that bounce on behind the target.' }
];

/** The 10 merges (all of config.merges): the type, the merged name, its ability and the ability's icon. The first
 *  three are shown full screen, the other seven in a grid. */
/** `focus`: where the merged giant stands in its clip (px of the 1920 x 1080 frame, found from the merge flash). */
export type Merge = { type: string; name: string; ability: string; icon: string; focus: [number, number] };
export const MERGES: Merge[] = [
  { type: 'cannon', name: 'Mega Cannon', ability: 'Rolling Thunder', icon: 'ui_ability_rolling_thunder', focus: [1081, 415] },
  { type: 'wizard', name: 'Gandolf the Grand', ability: 'You Shall Not Pass', icon: 'ui_ability_shall_not_pass', focus: [802, 510] },
  { type: 'mortar', name: 'Litman Triple Mortar', ability: 'Triple Strike', icon: 'ui_ability_triple_strike', focus: [774, 611] },
  { type: 'archer', name: 'Locklair Citadel', ability: 'Ballista Bolt', icon: 'ui_ability_ballista_bolt', focus: [1251, 394] },
  { type: 'firework', name: 'Missile Silo', ability: 'Sky Net', icon: 'ui_ability_sky_net', focus: [1064, 593] },
  { type: 'flock', name: 'F.L.O.C.K Mothership', ability: 'Triple Zap', icon: 'ui_ability_triple_zap', focus: [954, 516] },
  { type: 'spear', name: 'Harpoon Ballista', ability: 'Reel In', icon: 'ui_ability_reel_in', focus: [942, 555] },
  { type: 'ksi', name: 'KSI Frost Fortress', ability: 'Shatter', icon: 'ui_ability_shatter', focus: [793, 383] },
  { type: 'catapult', name: 'Diddy Trebuchet', ability: 'Barrel Burst', icon: 'ui_ability_barrel_burst', focus: [1087, 584] },
  { type: 'ra', name: 'Great Pyramid of Rah', ability: 'Solar Lance', icon: 'ui_ability_solar_lance', focus: [1042, 439] }
];

/** 6 special enemies in 3 side-by-side pairs. `from`: the clip frame the panel starts on (where its ability shows). */
export type Highlight = Enemy & { from: number };
export const HIGHLIGHT_PAIRS: Highlight[][] = [
  [
    { kind: 'toilet', from: 30, name: 'Skibidi Toilet', line: 'Tunnels under walls to the nearest building, then pops up; only F.L.O.C.K sees it underground' },
    { kind: 'patapim', from: 150, name: 'Brr Brr Patapim', line: 'Drops a Chimpanzini Bananini every few seconds as he walks in' }
  ],
  [
    { kind: 'quandale', from: 0, name: 'Quandale Dingle', line: 'Dashes at buildings for a heavy, stunning hit; walls stop the dash' },
    { kind: 'grimace', from: 40, name: 'Grimace Golem', line: 'Purple goo trail that makes troops faster and stronger; a big puddle when he falls' }
  ],
  [
    { kind: 'skeleton', from: 0, name: 'Rahhh Skeleton', line: 'Bashes his shield and Skeletons climb out of the ground around him' },
    { kind: 'yahu', from: 20, name: 'Big Yahu', line: 'Calls missiles from long range onto a red target, one building each' }
  ]
];
