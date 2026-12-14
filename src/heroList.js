// Every hero in one list (v0.19.10, scalability audit). Pure data with no imports, so any module can read it: the logic
// (src/logic/heroes.js), the views and the windows all loop over or look up this list instead of naming each hero.
// A new hero is a row here, a config section under its `altar` key, a logic module whose hooks heroes.js registers
// under its `kind`, and (a walking hero) a view spec in src/objects/HeroView.js VIEW_OF_HERO. SCALABILITY_GUIDE.md.
//
//   kind        the hero's id (HeroView, portraits, hotbar)
//   altar       its building type, also its CONFIG section
//   stateKey    the field on the game state that holds it (rebuilt from its altar, never saved)
//   walks       false for the Locklair Mage: he is his building, so enemies fight the building, not him
//   title       the hero's name in "Hero: ..." labels
//   pic         its standing picture on its altar in showcases; null when the building itself is the hero
//   targets     How to Play's Targets fact
//   selectSfx   the voice line when it is tapped (an SFX key)
//   abilityFx   the perk effect key that lengthens its ability, read by the ability-level progress bar
//   artLevels   levels per altar picture (src/assetPlan.js ART_LEVELS, BuildingView)
//   hovers      true for Captain Case-O: he floats on his jetpack, in game and on the menu's plaza (v0.21)
//   tapSfx      the sound when tapped on the menu, for a hero with no selectSfx (an SFX key; v0.21.5)
export const HEROES = [
  { kind: 'brisket', altar: 'altar', stateKey: 'hero', walks: true, title: 'the Brisket King', pic: 'hero_brisket',
    targets: 'Ground', selectSfx: 'heroSelect', abilityFx: null, artLevels: 4 },
  { kind: 'queen', altar: 'queenAltar', stateKey: 'queen', walks: true, title: 'the Hatsune Queen', pic: 'hero_queen',
    targets: 'Ground & Air', selectSfx: 'queenSelect', abilityFx: 'encoreSecondsAdd', artLevels: 4 },
  { kind: 'mage', altar: 'mageAltar', stateKey: 'mage', walks: false, title: 'the Locklair Mage', pic: null,
    targets: 'Ground & Air', selectSfx: null, tapSfx: 'mageAttack', abilityFx: 'aegisSecondsAdd', artLevels: 4 },
  { kind: 'caseo', altar: 'caseoAltar', stateKey: 'caseo', walks: true, title: 'Captain Case-O', pic: 'hero_caseo',
    targets: 'Ground & Air', selectSfx: 'caseoSelect', abilityFx: 'zeroGSecondsAdd', artLevels: 4, hovers: true }
];

/** Every hero's building type, in list order. */
export const HERO_ALTARS = HEROES.map((h) => h.altar);
/** The heroes that walk out of their altar, in list order. */
export const WALKING_HEROES = HEROES.filter((h) => h.walks);

/** Levels per picture of each hero's altar, { altar: 4, ... }. */
export const HERO_ART_LEVELS = Object.fromEntries(HEROES.map((h) => [h.altar, h.artLevels]));
/** The standing picture on each altar in showcases (heroes whose building is the hero have none). */
export const HERO_PICS = Object.fromEntries(HEROES.filter((h) => h.pic).map((h) => [h.altar, h.pic]));

/** The list row for an altar type, or null. */
export const heroByAltar = (type) => HEROES.find((h) => h.altar === type) || null;
/** The list row for a hero kind, or null. */
export const heroByKind = (kind) => HEROES.find((h) => h.kind === kind) || null;

/** The walking heroes out right now (state.hero, state.queen, state.caseo...), in list order. */
export function walkingHeroesOf(state) {
  const out = [];
  for (const h of WALKING_HEROES) if (state[h.stateKey]) out.push(state[h.stateKey]);
  return out;
}

/** Which list row a hero object belongs to on this state, or null. */
export function heroEntryOf(state, hero) {
  if (!hero) return null;
  return HEROES.find((h) => state[h.stateKey] === hero) || null;
}
