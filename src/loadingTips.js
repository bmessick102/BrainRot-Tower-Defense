// Tips shown under the loading bar (one at random, rotating if loading takes a while).
// Keep each one to a sentence or two, and keep them true to the rules in config.js.
export const LOADING_TIPS = [
  // Economy
  'Bitcoin Mines fill up on their own. Click a mine when its Bitcoin appears, or it stops producing once full.',
  'When your Bitcoin is at its limit, mines can\'t be collected. Build Bitcoin Storage to hold more.',
  'Enemies that hit your Bitcoin Storage steal a share of the Bitcoin inside. Keep it guarded!',
  'Each Village Hall allows a set number of every building. To rearrange your village, move buildings in edit mode.',
  'Every enemy you defeat drops Bitcoin. Tougher enemies are worth more.',

  // Village Hall and building
  'Upgrading your Village Hall unlocks new buildings and more of each. The waves grow with every wave you survive, and new enemy types join at set waves.',
  'If your Village Hall falls, the night is lost. Build your defenses around it.',
  'Edit mode can clear your whole village into the hotbar with Remove All, so you can lay it out from scratch between waves.',
  'Press R or the Rotate button while placing a wall to rotate it.',
  'Walls upgrade all together: click any wall and press Upgrade Walls. New walls are built at your current wall level.',
  'Buildings destroyed in a wave are rebuilt for free once you beat it.',
  'Villager Houses add gnome workers: between waves they work your Mines and Shake Collectors, and they patch up buildings during attacks.',

  // Defenses
  'The Cannon can\'t hit flyers. Pair it with Locklair Tower or Gandolf Tower to cover the skies.',
  'Litman Mortar splashes crowds from long range, but can\'t hit enemies standing right next to it.',
  'The Firework Launcher shreds flyers but can\'t touch ground troops. It\'s fragile, so keep it behind walls.',
  'Gandolf Tower\'s fireballs burst on impact and hit both ground and air enemies. Mind its short range.',
  'The Diddypult\'s baby oil leaves a slick pool that hurts and slows ground troops who stand in it.',
  'Click a building and open its Stats tab to see exactly what the next upgrade adds.',

  // Walls and enemies
  'Ground enemies walk around walls when the detour is shorter, and smash through when it isn\'t.',
  'Tralalero Tralala leaps right over walls, so don\'t count on walls alone to stop it.',
  'Bombadillo Crocadillo flies over everything. Only defenses that hit air can bring it down.',
  'Cappuccino Assasino attacks from a distance. Make sure your defenses can outrange it.',
  'Tripi Tropi Tropi Tripa soaks up a huge amount of damage. Focus fire to bring it down fast.',
  'Mr. Least sneaks in unseen, heads straight for your Mines and Storages and hits them three times as hard.',
  'Check How to Play to see every enemy\'s stats and whether it walks or flies.',

  // Day and night
  'There\'s no rush: the next wave only comes when you press Start Wave. Each wave is a little tougher than the last.',
  'Watch for the flashing spawn markers when a wave starts: they show where the enemies are coming from.',
  'Your game saves automatically after every cleared wave.',
  'Lost a wave? Retry takes you back to just before it started.'
];

// v0.20.x (Brady: the Clash-style loading tray): short story lines in the game's voice, shown in turn with the tips.
// Fiction, so no rules to keep true, but the same writing rules: short, no parentheses, Bitcoin and Shakes.
export const LOADING_LORE = [
  'Once upon a time, in a valley of Bitcoin mines, the gnomes heard a strange sound: tung, tung, tung...',
  'Nobody knows where Tralalero Tralala got his sneakers. Nobody dares to ask.',
  'The Brisket King guards the Village Hall. The brisket guards the Brisket King.',
  'Legend says the first Shake was blended by a gnome who missed lunch.',
  'Bombadillo Crocadillo has never landed on purpose.',
  'Every great village started with one Bitcoin Mine and a very tired gnome.',
  'La Vaca Saturno orbits the village twice a day, just to check.',
  'The Locklair Mage has stood in that spot for a hundred years. He likes it there.',
  'Captain Case-O came back from space with a minigun and no explanation.',
  'The gnomes keep a list of every wall Boneca Ambalabu has broken. It is a long list.',
  'Mr. Least was here. Your Bitcoin was not.',
  'They say the 67 Kid has never finished a sentence.',
  'Deep in the forest, Brr Brr Patapim counts his Chimpanzinis. He always loses count.',
  'The Hatsune Queen tunes her crossbow before every wave. It is always in key.'
];

/** A random line from `list`, different from `previous` when there's more than one. */
function pickFrom(list, previous) {
  if (list.length < 2) return list[0] || '';
  let line = previous;
  while (line === previous) line = list[Math.floor(Math.random() * list.length)];
  return line;
}

/**
 * The loading tray's line (v0.20.x): story lines and tips in turn, a story line first. `count` is how many lines have
 * shown so far.
 */
export function pickLoadingLine(count = 0, previous = null) {
  return pickFrom(count % 2 === 0 ? LOADING_LORE : LOADING_TIPS, previous);
}

/** A random tip, different from `previous` when there's more than one. */
export function pickTip(previous = null) {
  return pickFrom(LOADING_TIPS, previous);
}
