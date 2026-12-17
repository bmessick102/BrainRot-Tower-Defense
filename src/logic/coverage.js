// v0.24: which buildings a player's aura or spell reaches. A building counts when at least CONFIG.rules.auraCoverage
// (50%) of its footprint is inside the circle, measured by sampling SAMPLES x SAMPLES points per tile (cell centers).
// 50% is about "its center is inside the drawn ring", so the ring shows the truth at a glance (a building whose center
// sits right on the line is a hair under half, because the ring curves away, and misses out). Walls are long segments that can't be placed for coverage: any part inside still counts.
// Only for the player's own auras and spells: enemy effects on buildings, and heroes (point in circle), keep their rules.
import { CONFIG } from '../config.js';
import { fpW, fpH, footprintCenter, distanceToFootprint } from './grid.js';

const SAMPLES = 4; // per tile side: 16 points for a 1x1, 64 for a 2x2, 144 for the Village Hall

/** Share (0..1) of building b's footprint inside the circle of radius r around (x, y). */
export function coverageShare(b, x, y, r) {
  if (!(r > 0)) return 0;
  const w = fpW(b), h = fpH(b);
  if (distanceToFootprint(b, x, y) > r) return 0;
  const r2 = r * r;
  // Every corner inside: all of it.
  const far = Math.max((b.col - x) ** 2, (b.col + w - x) ** 2) + Math.max((b.row - y) ** 2, (b.row + h - y) ** 2);
  if (far <= r2) return 1;
  const nx = Math.max(1, Math.round(w * SAMPLES)), ny = Math.max(1, Math.round(h * SAMPLES));
  let inside = 0;
  for (let i = 0; i < nx; i++) {
    const dx = b.col + (i + 0.5) * (w / nx) - x;
    for (let j = 0; j < ny; j++) {
      const dy = b.row + (j + 0.5) * (h / ny) - y;
      if (dx * dx + dy * dy <= r2) inside++;
    }
  }
  return inside / (nx * ny);
}

/** Does a player's aura or spell of radius r at (x, y) reach building b? */
export function auraCovers(b, x, y, r) {
  if (!b) return false;
  if (b.type === 'wall') return distanceToFootprint(b, x, y) <= r;
  return coverageShare(b, x, y, r) >= (CONFIG.rules.auraCoverage ?? 0.5) - 1e-9;
}

/** auraCovers from a building's own center (a DJ booth, an altar, the Village Hall, a Storage...). */
export function auraCoversFrom(source, b, r) {
  const c = footprintCenter(source);
  return auraCovers(b, c.x, c.y, r);
}
