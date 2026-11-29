// All 24 enemy kinds (every entry of `enemies` in the game's src/config.js; names are config.js `name`).
// - The 8 normal enemies: a short line from each one's How to Play description (ENEMY_DESCRIPTIONS, src/enemyText.js).
// - The 16 special enemies: the ability line from docs/phase3/team/enemy-ability-icon-prompts.md ("Ability (as in
//   game)"), itself written from the same descriptions; each is shown with its recorded clip (e_<kind>.mp4).
export type Enemy = { kind: string; name: string; line: string };

export const NORMAL_ENEMIES: Enemy[] = [
  { kind: 'grunt', name: 'Tung Tung Tung Sahur', line: 'A basic foot soldier. They come in big groups.' },
  { kind: 'slinger', name: 'Cappuccino Assasino', line: 'Stays back and throws stones at buildings.' },
  { kind: 'tank', name: 'Tripi Tropi Tropi Tripa', line: 'A slow, armored brute with lots of health.' },
  { kind: 'bomber', name: 'Bombadillo Crocadillo', line: 'Flies over walls and drops bombs.' },
  { kind: 'shark', name: 'Tralalero Tralala', line: 'A fast runner that jumps over walls.' },
  { kind: 'bones', name: 'Skeleton', line: 'Raised by a Rahhh Skeleton. They keep coming.' },
  { kind: 'neegy', name: 'Neegy', line: 'A little paratrooper dropped by a Balloon.' },
  { kind: 'chimp', name: 'Chimpanzini Bananini', line: 'Leaps any wall and dives into a building.' }
];

/** The 16 special enemies in four groups of four (one split-screen each). `from`: clip frame where its ability
 *  shows (picked from the recorded clips). */
export const SPECIAL_GROUPS: (Enemy & { from: number })[][] = [
  [
    { kind: 'babycar', from: 30, name: 'Da Baby Car', line: 'Raid boss: drives straight at the Village Hall, smashing through; bursts into troops when destroyed' },
    { kind: 'lirili', from: 30, name: 'Lirili Larila', line: 'Earthquake stomps that hit every building and wall around it (walls take extra)' },
    { kind: 'patapim', from: 40, name: 'Brr Brr Patapim', line: 'Drops a Chimpanzini Bananini every few seconds as he walks in' },
    { kind: 'grimace', from: 40, name: 'Grimace Golem', line: 'Purple goo trail that makes troops faster and stronger; a big puddle when he falls' }
  ],
  [
    { kind: 'thief', from: 0, name: 'Mr. Least', line: 'Unseen until he hops a wall or hits a building; 3x damage to Mines and Storages' },
    { kind: 'toilet', from: 0, name: 'Skibidi Toilet', line: 'Tunnels under walls to the nearest building, then pops up; only F.L.O.C.K sees it underground' },
    { kind: 'pork', from: 20, name: 'John Pork', line: 'Makes a phone call when spotted: nearby F.L.O.C.K Towers go silent for a few seconds' },
    { kind: 'quandale', from: 0, name: 'Quandale Dingle', line: 'Dashes at buildings for a heavy, stunning hit; walls stop the dash' }
  ],
  [
    { kind: 'balloon', from: 0, name: 'Neegy Balloon', line: 'Floats over walls dropping Neegies on air defenses; drops two more when shot down' },
    { kind: 'vaca', from: 40, name: 'La Vaca Saturno', line: 'Throws boulders that bounce on three times behind the target' },
    { kind: 'bombo', from: 20, name: 'Bombombini Gusini', line: 'Fire breath on one building that also scorches the buildings next to it' },
    { kind: 'yahu', from: 20, name: 'Big Yahu', line: 'Calls missiles from long range onto a red target, one building each' }
  ],
  [
    { kind: 'bicus', from: 20, name: 'Bri Bri Bicus Dicus', line: 'Armor that cuts damage 30% and soaks hits until it breaks' },
    { kind: 'frigo', from: 20, name: 'Frigo Camillo', line: 'Freezing aura: nearby defenses and heroes attack much slower' },
    { kind: 'skeleton', from: 0, name: 'Rahhh Skeleton', line: 'Bashes his shield and Skeletons climb out of the ground around him' },
    { kind: 'breaker', from: 0, name: 'Boneca Ambalabu', line: 'Rolls a bomb tire at walls and blows up, breaking most walls in one blast' }
  ]
];

export const ENEMY_COUNT = NORMAL_ENEMIES.length + SPECIAL_GROUPS.flat().length; // 24
