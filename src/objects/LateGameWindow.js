import { TEX } from '../assetKeys.js';
import { COLORS, bodyStyle, textStyle } from '../theme.js';
import { overdriveBonus } from '../logic/overdrive.js';
import { buildingName, HERO_TYPES, typeConfig } from '../logic/buildings.js';
import { Modal } from './Modal.js';
import { Button } from './Button.js';
import { fitIcon, fitWidth } from './uiDraw.js';
import { ensurePrestigeTexture } from './PrestigeIcon.js';
import { prestigeBonusPct } from '../logic/prestige.js';

// Overdrive is bought in the RV Lab (its Overdrive tab, AbilityWindow.js); this file has the victory window and the
// info panel's Overdrive summary, which links there.

/** A track's name: the hero's name for a hero altar, else the building's. */
export const overdriveName = type => HERO_TYPES.includes(type) ? typeConfig(type).heroName : buildingName(type);
/** "+31.2%": an Overdrive level's damage and HP bonus ("<50%" once it rounds to the cap). */
export function overdriveBonusText(level) {
  const pct = (100 * overdriveBonus(level)).toFixed(2);
  return pct === '50.00' ? '<50%' : `+${Number(pct)}%`;
}
/** An Overdrive price as cost rows ({ bitcoin, shakes } -> the CurrencyCost format). */
export const overdriveCosts = c => [{ currency: 'gold', amount: c.bitcoin }, { currency: 'rp', amount: c.shakes }];

export function victoryWindow(scene, state) {
  const m = new Modal(scene, { width: 592, height: 434, title: 'Village Saved!', closable: false });
  fitIcon(m.add(scene.add.image(m.cx, m.y + 142, TEX.siegeTrophy)), 126);
  m.add(scene.add.text(m.cx, m.y + 230, 'The Final Siege is over', textStyle(30, COLORS.textGold)).setOrigin(0.5));
  m.add(scene.add.text(m.cx, m.y + 274, `Overdrive unlocked · Endless starts at wave ${state.wavesCleared + 1}`,
    bodyStyle(19, COLORS.ink)).setOrigin(0.5));
  // v0.19: the Prestige this win gave the account (UIScene works it out again before this opens).
  const level = state.prestige || 0;
  if (level) {
    const t = m.add(scene.add.text(m.cx + 25, m.y + 318, `Prestige ${level} · +${prestigeBonusPct(level)}% Bitcoin and Shakes`,
      textStyle(20, COLORS.textGold)).setOrigin(0.5));
    fitIcon(m.add(scene.add.image(t.x - t.width / 2 - 28, t.y, ensurePrestigeTexture(scene, level))), 46);
  }
  m.add(new Button(scene, m.cx, m.y + 381, 292, 54, 'Continue to Endless', () => m.close(), { color: COLORS.buttonGood, fontSize: 21 }));
  return m;
}

/**
 * The info panel's Overdrive tab (UIScene): the type's level and bonus and a button to the RV Lab's Overdrive tab, where
 * levels are bought. Returns the y below it.
 */
export function drawOverdriveSummary(scene, parent, state, b, x, y, width, openLab) {
  const level = state.overdrive?.[b.type] || 0;
  const S = 56;
  parent.add(fitIcon(scene.add.image(x + S / 2, y + S / 2, TEX.overdrive), S));
  const text = (at, value, size, color, bold = false) => {
    const t = scene.add.text(x + S + 12, y + at, value, bodyStyle(size, color, { fontStyle: bold ? 'bold' : 'normal' }));
    parent.add(t);
    fitWidth(t, width - S - 12);
  };
  text(0, `Overdrive · Level ${level}`, 21, COLORS.ink, true);
  text(30, level ? `Damage & HP ${overdriveBonusText(level)}` : 'No Overdrive levels yet', 17, COLORS.ink);
  const scope = HERO_TYPES.includes(b.type) ? 'This hero' : 'Every building of this type, merged ones too';
  const note = scene.add.text(x, y + S + 12, `${scope}. Levels are bought in the RV Lab.`, bodyStyle(15, COLORS.inkDim, { wordWrap: { width } }));
  parent.add(note);
  const by = note.y + note.height + 34;
  parent.add(new Button(scene, x + width / 2, by, Math.min(width, 244), 50, 'Open RV Lab', openLab, { color: COLORS.buttonBlue, fontSize: 18 }));
  return by + 34;
}
