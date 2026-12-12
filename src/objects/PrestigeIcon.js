// v0.19: the Prestige badges, 1 to 5, each grander than the last (like Call of Duty's). Brady's pictures are in
// art-source/ui/ui_prestige_<n>.png (prepare-art loads them under prestigeIconKey(n)); if one is missing a stand-in is
// drawn once into the same key: a glossy disc in the level's metal (bronze, silver, gold, emerald, diamond) with a
// laurel ring from Prestige 3 and one white star per level.
import { drawGlossy } from './uiDraw.js';
import { COLORS } from '../theme.js';
import { prestigeIconKey } from '../logic/prestige.js';

/** Each level's metal: bronze, silver, gold, emerald, diamond. */
export const PRESTIGE_COLORS = [0xc07a3c, 0xb9c3cf, 0xf2b632, 0x2fbf8a, 0xb06cff];
const SIZE = 96;

/** A five-point star centered on (cx, cy), outer radius r. */
function star(g, cx, cy, r, color) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
    pts.push({ x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr });
  }
  g.fillStyle(color, 1).fillPoints(pts, true);
}

/** Make Prestige `level`'s badge once if its picture isn't loaded (safe to call every time). Returns its key. */
export function ensurePrestigeTexture(scene, level) {
  const key = prestigeIconKey(level);
  if (scene.textures.exists(key)) return key;
  const n = Math.max(1, Math.min(PRESTIGE_COLORS.length, level));
  const g = scene.make.graphics({ x: 0, y: 0, add: false });
  const c = SIZE / 2;
  // Laurel leaves around the disc from Prestige 3 (gold from 4).
  if (n >= 3) {
    const leaf = n >= 4 ? 0xffd34a : 0x6cbf2c;
    for (let i = 0; i < 14; i++) {
      const a = Math.PI * 0.62 + (i / 13) * Math.PI * 1.76;
      g.fillStyle(COLORS.frame, 1).fillEllipse(c + Math.cos(a) * 41, c + Math.sin(a) * 41, 13, 9);
      g.fillStyle(leaf, 1).fillEllipse(c + Math.cos(a) * 41, c + Math.sin(a) * 41, 10, 6);
    }
  }
  drawGlossy(g, 12, 12, SIZE - 24, SIZE - 24, PRESTIGE_COLORS[n - 1], { circle: true, lip: 5, shadow: false });
  g.lineStyle(3, 0xffffff, 0.55).strokeCircle(c, c, 28);
  // One star per level: in a row across the middle (an arc for 4 and 5).
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0 : i / (n - 1) - 0.5;
    const x = c + t * (n > 3 ? 46 : 34), y = c + (n > 3 ? Math.abs(t) * 12 - 2 : 0);
    const r = n === 1 ? 17 : n > 3 ? 9.5 : 11.5;
    star(g, x, y + 1.5, r + 2.5, COLORS.frame);
    star(g, x, y, r, 0xffffff);
  }
  g.generateTexture(key, SIZE, SIZE);
  g.destroy();
  return key;
}
