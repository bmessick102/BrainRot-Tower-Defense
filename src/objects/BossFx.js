// v0.17 boss: what Tropy shows on the map besides its own pictures (EnemyView).
//   - Its route line: a dashed red line from where it appears straight to the Village Hall, for its first routeSeconds
//     (fading out over the last second).
//   - Its falling bombs (state.bossShots).
// GameScene.syncViews calls sync() every frame.
import { CONFIG } from '../config.js';
import { gridToScreen, rangeEllipse } from '../logic/iso.js';
import { footprintCenter } from '../logic/grid.js';
import { PROJECTILE_KEYS } from '../assetKeys.js';

const LINE_DEPTH = 2600;     // warnings and lobbed shots draw over buildings and enemies (as other ability effects)
const ROUTE_COLOR = 0xff4a4a;
const DASH = 16, GAP = 10;   // px (world: about 13 / 8 on screen at the usual zoom)
const BOMB_WIDTH = 27;       // Tropy's bomb: one and a half Bomber bombs
const BOMB_NOSE_DOWN = -Math.PI / 2; // the bomb picture's nose points left: turned to point down
const TROPY_BELLY = 80;      // px: bombs leave from Tropy's flying height (EnemyView FLY_HEIGHT_BY_KIND.tropy)

/** A dashed line between two screen points. */
function dashed(g, x0, y0, x1, y1, width, color, alpha) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  if (len < 1) return;
  const ux = (x1 - x0) / len, uy = (y1 - y0) / len;
  g.lineStyle(width, color, alpha);
  for (let d = 0; d < len; d += DASH + GAP) {
    const e = Math.min(len, d + DASH);
    g.lineBetween(x0 + ux * d, y0 + uy * d, x0 + ux * e, y0 + uy * e);
  }
}

export class BossFx {
  constructor(scene) {
    this.scene = scene;
    this.g = scene.add.graphics().setDepth(LINE_DEPTH);
    this.shots = new Map(); // bossShot id -> { img, shadow }
    scene.events.once('shutdown', () => this.destroy());
  }

  sync(gs, time) {
    const g = this.g.clear();
    const hall = gs.buildings.find((b) => b.type === 'townHall');
    for (const e of gs.enemies) {
      if (!e.alive) continue;
      const cfg = CONFIG.enemies[e.kind];
      if (!cfg.boss) continue;
      if (cfg.fliesToHall && e.routeT > 0 && hall) this.drawRoute(g, e, cfg, hall, time);
    }
    this.syncShots(gs);
  }

  /** Tropy's route: from its shadow straight to the hall's center, a dashed line with a ring at the end. */
  drawRoute(g, e, cfg, hall, time) {
    const a = Math.min(1, e.routeT) * (0.8 + 0.2 * Math.sin(time * 0.012));
    const s = gridToScreen(e.x, e.y), c = footprintCenter(hall), t = gridToScreen(c.x, c.y);
    dashed(g, s.x, s.y, t.x, t.y, 12, 0x000000, a * 0.35);
    dashed(g, s.x, s.y, t.x, t.y, 7, ROUTE_COLOR, a);
    const { rx, ry } = rangeEllipse(1.2);
    g.lineStyle(10, 0x000000, a * 0.3).strokeEllipse(t.x, t.y, rx * 2, ry * 2);
    g.lineStyle(6, ROUTE_COLOR, a).strokeEllipse(t.x, t.y, rx * 2, ry * 2);
  }

  syncShots(gs) {
    const seen = new Set();
    for (const s of gs.bossShots || []) {
      seen.add(s.id);
      let v = this.shots.get(s.id);
      if (!v) { v = this.makeShot(s); this.shots.set(s.id, v); }
      if (v) this.placeShot(gs, v, s);
    }
    for (const [id, v] of this.shots) {
      if (seen.has(id)) continue;
      if (v) { v.img.destroy(); if (v.shadow) v.shadow.destroy(); }
      this.shots.delete(id);
    }
  }

  makeShot(s) {
    const scene = this.scene;
    const key = PROJECTILE_KEYS.bomb;
    if (!scene.textures.exists(key)) return null;
    const img = scene.add.image(0, 0, key).setScale(BOMB_WIDTH / scene.textures.getFrame(key).width).setRotation(BOMB_NOSE_DOWN);
    const shadow = scene.add.ellipse(0, 0, 16, 9, 0x000000, 0.3);
    return { img, shadow };
  }

  placeShot(gs, v, s) {
    const p = gridToScreen(s.x, s.y);
    const tint = this.scene.ambientTint ?? 0xffffff;
    const k = Math.min(1, s.t / s.T);
    const lift = TROPY_BELLY * (1 - k * k); // from Tropy's belly (its flying height) to the ground
    v.img.setPosition(p.x, p.y - lift).setDepth(LINE_DEPTH + 1).setTint(tint);
    v.shadow.setPosition(p.x, p.y).setDepth(LINE_DEPTH - 1);
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.g.destroy();
    for (const v of this.shots.values()) if (v) { v.img.destroy(); if (v.shadow) v.shadow.destroy(); }
    this.shots.clear();
  }
}
