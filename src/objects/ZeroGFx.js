// Captain Case-O's Zero-G fields (v0.18, src/logic/caseo.js: state.zeroGFields): a violet column of low gravity over
// the ground where he cast it, never a dome (Brady). A glowing ring on the ground (under the units), and in front of them
// see-through walls fading upward, rings drifting up the column and sparks rising inside it. It fades in as it opens
// and out over its last moments. Drawn fresh every frame from the fields in play.
import { gridToScreen, rangeEllipse } from '../logic/iso.js';
import { EFFECT_COLORS, mixColor } from '../effectColors.js';

const COLOR = EFFECT_COLORS.zeroG;
const LIGHT = mixColor(COLOR, 0xffffff, 0.55);
const HEIGHT = 120;        // px the column rises
const BANDS = 10;          // the walls fade upward in this many steps
const RINGS = 3;           // rings drifting up the column
const RING_MS = 1400;      // a ring's trip to the top
const SPARKS = 14;
const SPARK_MS = 1600;
const FADE_IN_S = 0.25;
const FADE_OUT_S = 0.4;

export class ZeroGFx {
  constructor(scene) {
    this.scene = scene;
    this.ground = scene.add.graphics().setDepth(-4000); // under buildings and units
    this.front = scene.add.graphics().setDepth(2600);   // over them, see-through
  }

  sync(gs, time) {
    const g = this.ground.clear(), f = this.front.clear();
    const fields = (!this.scene.editMode && gs.zeroGFields) || [];
    for (const z of fields) {
      const a = Math.max(0, Math.min(1, (z.total - z.t) / FADE_IN_S, z.t / FADE_OUT_S));
      if (a <= 0) continue;
      const s = gridToScreen(z.x, z.y);
      const { rx, ry } = rangeEllipse(z.radius, z.x, z.y);
      const top = s.y - HEIGHT;
      const k = 0.5 + 0.5 * Math.sin(time * 0.006);
      // The ground ring.
      g.fillStyle(COLOR, (0.16 + 0.06 * k) * a).fillEllipse(s.x, s.y, rx * 2, ry * 2);
      g.lineStyle(3, LIGHT, (0.65 + 0.25 * k) * a).strokeEllipse(s.x, s.y, rx * 2, ry * 2);
      // The walls, fading upward, with their edges, and the near half of the rim at the bottom (as points: Phaser
      // has no half-ellipse stroke).
      const band = HEIGHT / BANDS;
      for (let i = 0; i < BANDS; i++) {
        f.fillStyle(COLOR, 0.2 * (1 - i / BANDS) * a).fillRect(s.x - rx, s.y - band * (i + 1), rx * 2, band + 0.5);
      }
      f.lineStyle(2, LIGHT, 0.5 * a).lineBetween(s.x - rx, s.y, s.x - rx, top + 20).lineBetween(s.x + rx, s.y, s.x + rx, top + 20);
      f.lineStyle(2, LIGHT, 0.45 * a).strokePoints(halfEllipse(s.x, s.y, rx, ry, true), false);
      // Rings drifting up and fading out.
      for (let j = 0; j < RINGS; j++) {
        const p = ((time / RING_MS) + j / RINGS) % 1;
        f.lineStyle(2, LIGHT, 0.5 * (1 - p) * a).strokeEllipse(s.x, s.y - HEIGHT * p, rx * 2 * (1 - 0.08 * p), ry * 2 * (1 - 0.08 * p));
      }
      // Sparks rising inside.
      for (let j = 0; j < SPARKS; j++) {
        const seed = hash(z.id, j);
        const p = ((time / SPARK_MS) + seed) % 1;
        const ang = seed * Math.PI * 2 * 7;
        const r = 0.2 + 0.75 * ((seed * 13.7) % 1);
        f.fillStyle(0xffffff, 0.75 * (1 - p) * a).fillCircle(s.x + Math.cos(ang) * rx * r, s.y + Math.sin(ang) * ry * r - HEIGHT * p, 1.6 + (1 - p));
      }
    }
  }

  destroy() {
    this.ground.destroy();
    this.front.destroy();
  }
}

/** Points along half an ellipse (the near half, `front`, or the far one). */
function halfEllipse(cx, cy, rx, ry, front) {
  const pts = [];
  for (let i = 0; i <= 24; i++) {
    const t = (i / 24) * Math.PI;
    pts.push({ x: cx + Math.cos(t) * rx, y: cy + (front ? 1 : -1) * Math.sin(t) * ry });
  }
  return pts;
}

/** A steady 0..1 number per field and spark (so sparks don't jump between frames). */
function hash(id, j) {
  let h = 2166136261;
  const str = `${id}:${j}`;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}
