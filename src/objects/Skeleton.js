// v0.24 (Brady): skeleton loaders. While a window waits for data from the server (the leaderboard, a profile, search
// results...), grey content-shaped blocks stand where the data will go, with a soft shimmer, instead of "Loading…"
// text. Actions in progress ("Working…", "Saving…", "Logging in…") keep their busy buttons: those mean "your tap is
// being handled", not "data is coming". Low graphics quality: the blocks stay still.
import { isLowQuality } from '../quality.js';

const BLOCK = 0xd8d0c1, SHINE = 0xffffff;

/**
 * Grey rounded blocks, one per { x, y, w, h, r } in `shapes`, added with `add`. The group shimmers (its alpha breathes
 * and a light band sweeps across) until it's destroyed with the window. Returns the graphics.
 */
export function addSkeleton(scene, add, shapes, { color = BLOCK } = {}) {
  const g = add(scene.add.graphics());
  const draw = (sweep) => {
    g.clear();
    for (const s of shapes) {
      const r = s.r ?? Math.min(8, s.h / 2);
      g.fillStyle(color, 1).fillRoundedRect(s.x, s.y, s.w, s.h, r);
      if (sweep === null) continue;
      // A light band moving left to right across each block (clipped to it by drawing inside its width).
      const bw = Math.min(s.w, 60), bx = s.x + (s.w + bw) * sweep - bw;
      const x0 = Math.max(s.x, bx), x1 = Math.min(s.x + s.w, bx + bw);
      if (x1 > x0) g.fillStyle(SHINE, 0.35).fillRoundedRect(x0, s.y, x1 - x0, s.h, Math.min(r, (x1 - x0) / 2));
    }
  };
  draw(isLowQuality() ? null : 0);
  if (!isLowQuality()) {
    const state = { t: 0 };
    const tween = scene.tweens.add({ targets: state, t: 1, duration: 1100, repeat: -1, onUpdate: () => { if (g.active) draw(state.t); } });
    g.once('destroy', () => tween.remove());
  }
  return g;
}

/** Skeleton rows for a list: `count` rows of an avatar circle and two text lines, each `rowH` tall, from (x, y). */
export function listSkeleton(x, y, w, rowH, count, { avatar = true } = {}) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const ry = y + i * rowH + 6, h = rowH - 12;
    if (avatar) out.push({ x, y: ry, w: h, h, r: h / 2 });
    const tx = x + (avatar ? h + 12 : 0);
    out.push({ x: tx, y: ry + h * 0.12, w: (w - (tx - x)) * (0.55 + 0.15 * ((i * 37) % 3) / 2), h: h * 0.32 });
    out.push({ x: tx, y: ry + h * 0.58, w: (w - (tx - x)) * 0.35, h: h * 0.26 });
  }
  return out;
}
