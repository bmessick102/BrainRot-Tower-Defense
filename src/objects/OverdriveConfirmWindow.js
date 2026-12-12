// The "Upgrade Overdrive?" window (v0.19, Brady: the RV Lab's Overdrive tab looks and confirms like its Research). The
// Overdrive tab's Upgrade button opens it. Laid out like the Research confirm window (PerkConfirmWindow.js): the
// building or hero on its grass tile with its name, the Overdrive medallion at the tile's top right and the yellow tag
// ("Overdrive level" over "3 -> 4"). On the right: what a level does, the stat bars Overdrive changes now and with the
// level (perkStats.js overdriveBars, each out of the most Overdrive can add), number rows, and the Upgrade button with
// its Bitcoin and Shakes. When it can't be bought the red "Note!" band says why. The X closes it.
import { Modal } from './Modal.js';
import { buildingPictureKey, buildingTextureKey, showcaseFooting } from './BuildingView.js';
import { drawShowcase, drawStatBars, drawFacts, drawPurchaseFooter, PREVIEW_W, PREVIEW_H } from './PurchasePreview.js';
import { statIconFor } from './UpgradeWindow.js';
import { markShort } from './CurrencyCost.js';
import { fitIcon } from './uiDraw.js';
import { overdriveName, overdriveBonusText, overdriveCosts } from './LateGameWindow.js';
import { COLORS, bodyStyle } from '../theme.js';
import { SFX, TEX } from '../assetKeys.js';
import { playSfxCapped } from '../audio.js';
import { overdriveTrack, overdriveShowcase } from '../logic/overdrive.js';
import { overdriveBars } from '../logic/perkStats.js';
import { HERO_TYPES } from '../logic/buildings.js';

export const OD_BLUE = 0x3d8fe0;
const REDRAW_ON = ['researchPointsChanged', 'goldChanged', 'waveStarted', 'waveCleared', 'gameOver', 'overdriveUpgraded',
  'buildingPlaced', 'buildingSold', 'buildingUpgraded', 'buildingDestroyed', 'buildingRepaired'];

/** What one Overdrive level does for a track, in a sentence. */
export function overdriveWhat(type) {
  return HERO_TYPES.includes(type)
    ? `Each level adds damage and health to your ${overdriveName(type)}.`
    : `Each level adds damage and health to every ${overdriveName(type)} at once, merged ones too.`;
}

/** Open the window for `type`'s next Overdrive level. `onDone` runs after it's bought. Returns the Modal. */
export function openOverdriveConfirm(scene, gs, type, { onDone = null } = {}) {
  const start = overdriveTrack(gs, type);
  const level = start ? start.level + 1 : 1; // the level this window is for: it closes once that's bought
  const m = new Modal(scene, { width: PREVIEW_W, height: PREVIEW_H, title: 'Upgrade Overdrive?' });

  const confirm = () => {
    const o = overdriveTrack(gs, type);
    const ok = !!o && !o.reason && !!o.building && gs.upgradeOverdrive(o.building.id, o.level);
    if (!ok) { playSfxCapped(scene, SFX.invalid, 1); draw(); return; }
    m.close();
    onDone?.();
  };

  const draw = () => {
    if (!m.frame) return;
    const o = overdriveTrack(gs, type);
    if (!o || o.level >= level) { m.close(); return; }
    m.clear();
    const g = m.add(scene.add.graphics());
    const b = overdriveShowcase(gs, type);
    const pic = b ? { key: buildingPictureKey(scene, b), footing: b.merged ? null : showcaseFooting(type, b.level) }
      : { key: buildingTextureKey(scene, type, 1), footing: showcaseFooting(type, 1) };
    drawShowcase(scene, m, g, { name: overdriveName(type), picture: pic, tag: { small: 'Overdrive level', big: `${o.level} → ${level}` } });
    // The Overdrive medallion at the tile's top right.
    const mx = m.x + 296, my = m.y + 150, r = 36;
    const mg = m.add(scene.add.graphics());
    mg.fillStyle(0x000000, 0.25).fillCircle(mx + 1, my + 3, r + 3);
    mg.fillStyle(COLORS.frame, 1).fillCircle(mx, my, r + 1);
    mg.fillStyle(OD_BLUE, 1).fillCircle(mx, my, r - 1);
    mg.fillStyle(0xfffaf0, 1).fillCircle(mx, my, r - 6);
    if (scene.textures.exists(TEX.overdrive)) m.add(fitIcon(scene.add.image(mx, my, TEX.overdrive), (r - 6) * 1.6));

    const desc = m.add(scene.add.text(m.x + 370, m.y + 92, overdriveWhat(type),
      bodyStyle(20, COLORS.ink, { fontStyle: 'bold', wordWrap: { width: PREVIEW_W - 370 - 34 }, lineSpacing: 4 })));
    const sample = b || { type, level: 1, picks: [], overdrive: o.level };
    const bars = overdriveBars(gs, sample, level).map((row) => ({ ...row, icon: statIconFor(row.label, type) }));
    drawStatBars(scene, m, g, bars, { y: 92 + desc.height + 24 });

    const n = gs.buildings.filter((x) => x.type === type).length;
    const facts = [
      { label: 'Bonus', value: `${o.level ? overdriveBonusText(o.level) : '+0%'} → ${overdriveBonusText(level)} damage and health` },
      { label: 'Goes onto', value: HERO_TYPES.includes(type) ? `Your ${overdriveName(type)}` : n ? `${n} built now, and every one you build` : 'Every one you build' },
      { label: 'Overdrive Power', value: '+1' }
    ];
    drawFacts(scene, m, g, facts, 410);
    drawPurchaseFooter(scene, m, g, {
      costs: markShort(gs, overdriveCosts(o.cost)).costs, label: 'Upgrade',
      notes: o.reason ? [`${o.reason}.`] : [], onConfirm: confirm
    });
  };

  draw();
  for (const event of REDRAW_ON) gs.on(event, draw, m);
  const destroy = m.destroy.bind(m);
  m.destroy = () => { gs.offContext(m); destroy(); };
  return m;
}
