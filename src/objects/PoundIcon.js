// v0.19: the Brisket King's Ground Pound icon. The real picture goes in art-source/ui/ui_pound_ready.png (prepare-art
// loads it under POUND_ICON); until it exists a stand-in is drawn once with Phaser graphics into the same key: a glossy
// amber disc with a cracked ground slab and gold shock rings. Used by his hotbar slot.
import { drawGlossy } from './uiDraw.js';
import { COLORS } from '../theme.js';

export const POUND_ICON = 'ui_pound_ready';
export const POUND_COLOR = 0xd9822b; // a warm brisket orange (the Feast is gold)
const SIZE = 64;

/** Make the Ground Pound icon once if its picture isn't loaded (safe to call every time). Returns its key. */
export function ensurePoundTexture(scene) {
  if (scene.textures.exists(POUND_ICON)) return POUND_ICON;
  const g = scene.make.graphics({ x: 0, y: 0, add: false });
  drawGlossy(g, 2, 2, SIZE - 4, SIZE - 4, POUND_COLOR, { circle: true, lip: 4, shadow: false });
  // Shock rings, then the ground slab with its cracks.
  g.lineStyle(4, COLORS.frame, 1).strokeEllipse(32, 40, 50, 18);
  g.lineStyle(3, 0xffe08a, 1).strokeEllipse(32, 40, 50, 18);
  g.lineStyle(3, 0xfff3c4, 0.9).strokeEllipse(32, 40, 32, 11);
  g.fillStyle(COLORS.frame, 1).fillEllipse(32, 40, 24, 10);
  g.fillStyle(0x7a4a26, 1).fillEllipse(32, 39, 20, 7);
  g.lineStyle(2, COLORS.frame, 1);
  for (const [x1, y1, x2, y2] of [[32, 39, 24, 36], [32, 39, 41, 37], [32, 39, 30, 43]]) g.lineBetween(x1, y1, x2, y2);
  // A falling fist above it: a rounded block with knuckle lines and a speed streak.
  g.fillStyle(COLORS.frame, 1).fillRoundedRect(22, 10, 20, 20, 6);
  g.fillStyle(0xffd2a8, 1).fillRoundedRect(24, 12, 16, 16, 5);
  g.lineStyle(2, 0xc98d5f, 1);
  for (const x of [28, 32, 36]) g.lineBetween(x, 13, x, 19);
  g.fillStyle(0xffffff, 0.8).fillRect(46, 9, 3, 10).fillRect(15, 12, 3, 8);
  g.generateTexture(POUND_ICON, SIZE, SIZE);
  g.destroy();
  return POUND_ICON;
}
