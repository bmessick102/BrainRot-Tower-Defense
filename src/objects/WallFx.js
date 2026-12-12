// Gandolf the Grand's You Shall Not Pass walls (src/logic/wizardWall.js), drawn in code from the logic's state.barriers
// every frame: a glowing see-through wall of light standing on the ground along each wall's line (it rises up when cast
// and sinks away at the end), with runes shimmering in it, a bright top edge and a glow on the ground at its foot, and
// small sparks where it holds an enemy. Low graphics quality (src/quality.js): no ground glow, runes or sparks.
import { gridToScreen } from '../logic/iso.js';
import { isLowQuality } from '../quality.js';

const HEIGHT = 58;        // px: how tall the wall stands
const RISE_SECONDS = 0.25;
const FADE_SECONDS = 0.4;
const LIGHT = 0xbfe6ff, CORE = 0xffffff, EDGE = 0x7fc8ff;
const BLAST_DEPTH = 2700; // with the other blasts (Effects.js FX_DEPTH)

/**
 * Arcane Blast (Gandolf's Mastery Path B, v0.19; the 'wallBlast' event): the fading wall bursts. The sheet of light
 * shoots up and fades, the ground it hits (`reach` tiles each side of the wall, the logic's area) flashes and spreads
 * out, and sparks burst along its line. Low graphics quality: the column and the ground flash only.
 */
export function wallBlastFx(scene, { x1, y1, x2, y2, reach = 1 }, lightKey) {
  const a = gridToScreen(x1, y1), b = gridToScreen(x2, y2);
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  // The ground hit: the wall's line widened by `reach` tiles each way, a rounded band in grid space.
  const len = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / len, ny = (x2 - x1) / len;
  const ux = (x2 - x1) / len, uy = (y2 - y1) / len;
  const band = [];
  for (let i = 0; i <= 8; i++) { // round caps: half circles of radius `reach` at each end
    const t = Math.PI / 2 + (Math.PI * i) / 8, cx = Math.cos(t), sy = Math.sin(t);
    band.push(gridToScreen(x1 + (ux * cx + nx * sy) * reach, y1 + (uy * cx + ny * sy) * reach));
  }
  for (let i = 0; i <= 8; i++) {
    const t = -Math.PI / 2 + (Math.PI * i) / 8, cx = Math.cos(t), sy = Math.sin(t);
    band.push(gridToScreen(x2 + (ux * cx + nx * sy) * reach, y2 + (uy * cx + ny * sy) * reach));
  }
  const ground = scene.add.graphics().setDepth(BLAST_DEPTH - 1).setPosition(mid.x, mid.y).setScale(0.55);
  const pts = band.map((p) => ({ x: p.x - mid.x, y: p.y - mid.y }));
  ground.fillStyle(LIGHT, 0.3).fillPoints(pts, true);
  ground.lineStyle(4, EDGE, 1).strokePoints(pts, true);
  ground.lineStyle(2, CORE, 0.9).lineBetween(a.x - mid.x, a.y - mid.y, b.x - mid.x, b.y - mid.y);
  scene.tweens.add({ targets: ground, scale: 1, alpha: 0, duration: 520, ease: 'Cubic.easeOut', onComplete: () => ground.destroy() });
  // The wall's light shooting up as it bursts.
  const col = scene.add.graphics().setDepth(BLAST_DEPTH).setPosition(mid.x, mid.y);
  const sheet = (h, color, alpha) => col.fillStyle(color, alpha).fillPoints([{ x: a.x - mid.x, y: a.y - mid.y }, { x: b.x - mid.x, y: b.y - mid.y },
    { x: b.x - mid.x, y: b.y - mid.y - h }, { x: a.x - mid.x, y: a.y - mid.y - h }], true);
  sheet(HEIGHT * 1.6, LIGHT, 0.5);
  sheet(HEIGHT * 0.8, CORE, 0.55);
  col.lineStyle(3, CORE, 1).lineBetween(a.x - mid.x, a.y - mid.y - HEIGHT * 1.6, b.x - mid.x, b.y - mid.y - HEIGHT * 1.6);
  scene.tweens.add({ targets: col, y: mid.y - 26, scaleY: 1.4, alpha: 0, duration: 380, ease: 'Cubic.easeOut', onComplete: () => col.destroy() });
  if (isLowQuality() || !lightKey) return;
  // Sparks bursting out all along the wall.
  const n = Math.max(3, Math.round(len * 1.5));
  const sparks = scene.add.particles(0, 0, lightKey, {
    speed: { min: 60, max: 170 },
    angle: { min: 180, max: 360 },
    lifespan: { min: 300, max: 600 },
    scale: { start: 0.035, end: 0 },
    alpha: { start: 1, end: 0 },
    tint: [CORE, LIGHT, EDGE, 0xd9a8ff],
    blendMode: 'ADD',
    gravityY: 140,
    emitting: false
  }).setDepth(BLAST_DEPTH + 1);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    sparks.explode(4, a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - HEIGHT * 0.4);
  }
  scene.time.delayedCall(800, () => sparks.destroy());
}

export class WallFx {
  constructor(scene) {
    this.scene = scene;
    this.ground = scene.add.graphics().setDepth(-8970); // on the ground, over the plots
    this.wall = scene.add.graphics().setDepth(2640);    // over walkers (it's see-through), under the nets and the HUD
  }

  update(time) {
    const gs = this.scene.gs;
    const walls = (gs && gs.barriers) || [];
    this.ground.clear();
    this.wall.clear();
    if (!walls.length) return;
    const low = isLowQuality();
    for (const w of walls) {
      const age = w.seconds - w.t;
      const rise = Math.min(1, age / RISE_SECONDS);
      const alpha = Math.min(1, w.t / FADE_SECONDS);
      const h = HEIGHT * rise * (0.6 + 0.4 * alpha);
      const a = gridToScreen(w.x1, w.y1), b = gridToScreen(w.x2, w.y2);
      const shimmer = 0.85 + 0.15 * Math.sin(time * 0.01 + w.id.length);
      if (!low) {
        // A soft glow on the ground along its foot.
        this.ground.lineStyle(14, LIGHT, 0.18 * alpha).lineBetween(a.x, a.y, b.x, b.y);
        this.ground.lineStyle(5, CORE, 0.35 * alpha).lineBetween(a.x, a.y, b.x, b.y);
      }
      const g = this.wall;
      // The wall itself: a see-through sheet of light, brighter toward the bottom.
      const pts = [{ x: a.x, y: a.y }, { x: b.x, y: b.y }, { x: b.x, y: b.y - h }, { x: a.x, y: a.y - h }];
      g.fillStyle(LIGHT, 0.34 * alpha * shimmer).fillPoints(pts, true);
      const low3 = [{ x: a.x, y: a.y }, { x: b.x, y: b.y }, { x: b.x, y: b.y - h * 0.4 }, { x: a.x, y: a.y - h * 0.4 }];
      g.fillStyle(CORE, 0.22 * alpha).fillPoints(low3, true);
      // Edges: a bright top line and glowing posts at the ends.
      g.lineStyle(3, CORE, 0.95 * alpha).lineBetween(a.x, a.y - h, b.x, b.y - h);
      g.lineStyle(2, EDGE, 0.8 * alpha).lineBetween(a.x, a.y, b.x, b.y);
      g.lineStyle(4, EDGE, 0.9 * alpha).lineBetween(a.x, a.y, a.x, a.y - h).lineBetween(b.x, b.y, b.x, b.y - h);
      if (low) continue;
      // Runes: short glowing strokes drifting up through the wall.
      const n = 6;
      g.lineStyle(2, CORE, 0.7 * alpha);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
        const up = ((time * 0.04 + i * 17) % h) || 0, len = 8;
        g.lineBetween(x - 3, y - up, x + 3, y - up - len * 0.5).lineBetween(x + 3, y - up - len * 0.5, x - 3, y - up - len);
      }
      // Sparks where it's holding an enemy back.
      for (const id of w.held || []) {
        const v = this.scene.views.enemies.get(id);
        if (!v || !v.sprite) continue;
        const s = v.sprite, by = s.y - s.displayHeight * 0.35;
        const r = 3 + 2 * Math.sin(time * 0.03 + s.x);
        g.fillStyle(CORE, 0.9 * alpha).fillCircle(s.x, by, r);
        g.lineStyle(1.5, LIGHT, 0.7 * alpha).strokeCircle(s.x, by, r + 4);
      }
    }
  }

  destroy() {
    this.ground.destroy();
    this.wall.destroy();
  }
}
