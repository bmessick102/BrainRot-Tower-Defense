import { TEX } from '../assetKeys.js';
import { COLORS, bodyStyle, textStyle } from '../theme.js';
import { overdriveBonus, overdriveOffer } from '../logic/overdrive.js';
import { buildingName, HERO_TYPES, typeConfig } from '../logic/buildings.js';
import { Modal, confirmDialog } from './Modal.js';
import { Button } from './Button.js';
import { fitIcon, fitWidth } from './uiDraw.js';

const nameOf = b => HERO_TYPES.includes(b.type) ? typeConfig(b.type).heroName : buildingName(b.type);
function bonus(level) {
  const pct = (100 * overdriveBonus(level)).toFixed(2);
  return pct === '50.00' ? '<50%' : `+${Number(pct)}%`;
}
const price = c => `${c.bitcoin.toLocaleString('en-US')} Bitcoin + ${c.shakes.toLocaleString('en-US')} Shakes`;

export function victoryWindow(scene, state) {
  const m = new Modal(scene, { width: 592, height: 390, title: 'Village Saved!', closable: false });
  fitIcon(m.add(scene.add.image(m.cx, m.y + 142, TEX.siegeTrophy)), 126);
  m.add(scene.add.text(m.cx, m.y + 230, 'The Final Siege is over', textStyle(30, COLORS.textGold)).setOrigin(0.5));
  m.add(scene.add.text(m.cx, m.y + 274, `Overdrive unlocked · Endless starts at wave ${state.wavesCleared + 1}`,
    bodyStyle(19, COLORS.ink)).setOrigin(0.5));
  m.add(new Button(scene, m.cx, m.y + 337, 292, 54, 'Continue to Endless', () => m.close(), { color: COLORS.buttonGood, fontSize: 21 }));
  return m;
}

export function drawOverdrive(scene, parent, state, b, x, y, width, refresh) {
  const offer = overdriveOffer(state, b);
  if (!offer) return y;
  const { level, cost, reason } = offer;
  const text = (at, value, size, bold = false) => {
    const t = scene.add.text(x, y + at, value, bodyStyle(size, COLORS.ink, { fontStyle: bold ? 'bold' : 'normal' }));
    parent.add(t);
    fitWidth(t, width);
  };
  text(0, `Overdrive · Level ${level}`, 21, true);
  text(32, `Damage & HP    ${bonus(level)} → ${bonus(level + 1)}`, 17);
  text(61, price(cost), 16, true);
  const buy = new Button(scene, x + width / 2, y + 119, Math.min(width, 244), 52, 'Upgrade', () => {
    confirmDialog(scene, { title: 'Upgrade Overdrive?', lines: [nameOf(b), `Level ${level + 1} · ${bonus(level + 1)} damage and HP`, price(cost)],
      confirmLabel: 'Upgrade', confirmColor: COLORS.buttonGood, onConfirm: () => {
        state.upgradeOverdrive(b.id, level);
        refresh();
      } });
  }, { color: COLORS.buttonGood, fontSize: 18 });
  parent.add(buy);
  if (reason) buy.setLabel('Upgrade', reason).setEnabled(false);
  return y + 154;
}

export function openOverdrive(scene, state, b, onClose = null) {
  const m = new Modal(scene, { width: 536, height: 335, title: 'Overdrive', onClose });
  const draw = () => {
    if (!m.frame) return;
    m.clear();
    fitIcon(m.add(scene.add.image(m.x + 79, m.y + 156, TEX.overdrive)), 94);
    const name = m.add(scene.add.text(m.x + 144, m.y + 85, nameOf(b), textStyle(24, COLORS.textGold)));
    fitWidth(name, 350);
    drawOverdrive(scene, m, state, b, m.x + 144, m.y + 132, 350, draw);
    const scope = HERO_TYPES.includes(b.type) ? 'Applies to this hero.' : 'Applies to every defense of this type, including merges.';
    m.add(scene.add.text(m.cx, m.y + 303, scope, bodyStyle(16, COLORS.inkDim)).setOrigin(0.5));
  };
  for (const event of ['goldChanged', 'researchPointsChanged', 'waveStarted', 'waveCleared']) state.on(event, draw, m);
  const destroy = m.destroy.bind(m);
  m.destroy = () => { state.offContext(m); destroy(); };
  draw();
  return m;
}
