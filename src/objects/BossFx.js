// v0.17 bosses: what they show on the map besides their own pictures (EnemyView).
//   - The Brainrot Blimp's route line: a dashed red line from where it appears straight to the Village Hall, for its
//     first routeSeconds (fading out over the last second).
//   - Aim warnings: the Tung Tung Tronco's log path (a dashed line, logRoll.length tiles long) and the Glurbo
//     Catapult's landing spot (a pulsing target ring), shown warnSeconds before each shot.
//   - Shots in the air (state.bossShots): rolling logs, tumbling thrown Glurbos and the Blimp's falling bombs.
// GameScene.syncViews calls sync() every frame.
import { CONFIG } from '../config.js';
import { gridToScreen, rangeEllipse } from '../logic/iso.js';
import { footprintCenter } from '../logic/grid.js';
import { enemyKey, PROJECTILE_KEYS } from '../assetKeys.js';
import { sfxVolume, withStandIn } from '../audio.js';
import { SFX } from '../assetKeys.js';

const LINE_DEPTH = 2600;     // warnings and lobbed shots draw over buildings and enemies (as other ability effects)
const ROUTE_COLOR = 0xff4a4a;
const LOG_AIM_COLOR = 0xffa040;
const TOSS_AIM_COLOR = 0xc46bff;
const DASH = 16, GAP = 10;   // px (world: about 13 / 8 on screen at the usual zoom)
const LOG_BAND = 0.4;        // tiles either side of a log's path: the warning band
const LOG_WIDTH = 72;        // a rolling log, px (the Tronco is 99 px tall)
const LOG_BOUNCE = 4;        // px: it bumps along as it rolls
const GLURBO_HEIGHT = 52;    // a thrown Glurbo, px (smaller than one standing, 80: it's curled up)
const TOSS_ARC = 190;        // px at the top of a throw
const TOSS_SPIN = 0.012;     // radians per ms it tumbles
const BOMB_WIDTH = 27;       // the Blimp's bomb: one and a half Bomber bombs
const BOMB_NOSE_DOWN = -Math.PI / 2; // the bomb picture's nose points left: turned to point down
const RUMBLE_VOLUME = 0.45; // the drilling rumble loop (one, however many Drills drill)
const BLIMP_BELLY = 80;      // px: bombs leave from the Blimp's float height (EnemyView FLY_HEIGHT_BY_KIND.blimp)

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
    this.rumble = null;
    this.onPause = () => { if (this.rumble && this.rumble.isPlaying) this.rumble.pause(); };
    this.onResume = () => { if (this.rumble && this.rumble.isPaused) this.rumble.resume(); };
    scene.events.on('pause', this.onPause);
    scene.events.on('resume', this.onResume);
    scene.events.once('shutdown', () => this.destroy());
  }

  sync(gs, time) {
    const g = this.g.clear();
    const hall = gs.buildings.find((b) => b.type === 'townHall');
    let drilling = false;
    for (const e of gs.enemies) {
      if (!e.alive) continue;
      const cfg = CONFIG.enemies[e.kind];
      if (!cfg.boss) continue;
      if (cfg.drills && e.underground) drilling = true;
      if (cfg.fliesToHall && e.routeT > 0 && hall) this.drawRoute(g, e, cfg, hall, time);
      if (e.aim) this.drawAim(g, e, cfg, time);
    }
    this.syncShots(gs, time);
    this.syncRumble(drilling);
  }

  /** The Skibidi Drill's rumble: one quiet loop while any Drill is drilling. */
  syncRumble(on) {
    const scene = this.scene;
    if (on && !this.rumble) {
      const key = withStandIn(SFX.drillRumble);
      if (!scene.cache.audio.exists(key) || (scene.sound && scene.sound.locked)) return;
      this.rumble = scene.sound.add(key, { loop: true, volume: sfxVolume(RUMBLE_VOLUME) });
      this.rumble.play();
    } else if (!on && this.rumble) this.stopRumble();
    else if (this.rumble) this.rumble.setVolume(sfxVolume(RUMBLE_VOLUME)); // (follows the sound slider)
  }

  stopRumble() {
    if (!this.rumble) return;
    this.rumble.stop();
    this.rumble.destroy();
    this.rumble = null;
  }

  /** The Blimp's route: from its shadow straight to the hall's center, a dashed line with a ring at the end. */
  drawRoute(g, e, cfg, hall, time) {
    const a = Math.min(1, e.routeT) * (0.8 + 0.2 * Math.sin(time * 0.012));
    const s = gridToScreen(e.x, e.y), c = footprintCenter(hall), t = gridToScreen(c.x, c.y);
    dashed(g, s.x, s.y, t.x, t.y, 12, 0x000000, a * 0.35);
    dashed(g, s.x, s.y, t.x, t.y, 7, ROUTE_COLOR, a);
    const { rx, ry } = rangeEllipse(1.2);
    g.lineStyle(10, 0x000000, a * 0.3).strokeEllipse(t.x, t.y, rx * 2, ry * 2);
    g.lineStyle(6, ROUTE_COLOR, a).strokeEllipse(t.x, t.y, rx * 2, ry * 2);
  }

  /** A shot about to fire: the log's path, or the Glurbo's landing ring, brightening as the shot nears. */
  drawAim(g, e, cfg, time) {
    const w = e.aim, shot = cfg.logRoll || cfg.toss;
    const k = 1 - Math.max(0, Math.min(1, (e.shotT || 0) / shot.warnSeconds)); // 0 when it appears, 1 at the shot
    const pulse = 0.85 + 0.15 * Math.sin(time * 0.03);
    const a = (0.6 + 0.4 * k) * pulse;
    const p0 = gridToScreen(w.x0, w.y0), p1 = gridToScreen(w.x1, w.y1);
    if (w.kind === 'log') {
      // A translucent band on the ground along the path (what it will hit), a dashed line down its middle, an arrow.
      const dx = w.x1 - w.x0, dy = w.y1 - w.y0, len = Math.hypot(dx, dy) || 1, nx = (-dy / len) * LOG_BAND, ny = (dx / len) * LOG_BAND;
      const band = [gridToScreen(w.x0 + nx, w.y0 + ny), gridToScreen(w.x1 + nx, w.y1 + ny), gridToScreen(w.x1 - nx, w.y1 - ny), gridToScreen(w.x0 - nx, w.y0 - ny)];
      g.fillStyle(LOG_AIM_COLOR, a * 0.4).fillPoints(band, true);
      g.lineStyle(3, LOG_AIM_COLOR, a * 0.7).strokePoints(band, true);
      dashed(g, p0.x, p0.y, p1.x, p1.y, 12, 0x000000, a * 0.3);
      dashed(g, p0.x, p0.y, p1.x, p1.y, 7, LOG_AIM_COLOR, a);
      const ang = Math.atan2(p1.y - p0.y, p1.x - p0.x), r = 22;
      g.fillStyle(LOG_AIM_COLOR, a).fillTriangle(p1.x + Math.cos(ang) * r, p1.y + Math.sin(ang) * r,
        p1.x + Math.cos(ang + 2.5) * r, p1.y + Math.sin(ang + 2.5) * r, p1.x + Math.cos(ang - 2.5) * r, p1.y + Math.sin(ang - 2.5) * r);
      return;
    }
    const { rx, ry } = rangeEllipse(cfg.toss.splashRadius);
    const grow = 1.3 - 0.3 * k;
    g.fillStyle(TOSS_AIM_COLOR, a * 0.3).fillEllipse(p1.x, p1.y, rx * 2, ry * 2);
    g.lineStyle(10, 0x000000, a * 0.3).strokeEllipse(p1.x, p1.y, rx * 2 * grow, ry * 2 * grow);
    g.lineStyle(6, TOSS_AIM_COLOR, a).strokeEllipse(p1.x, p1.y, rx * 2 * grow, ry * 2 * grow);
    g.lineStyle(4, 0xffffff, a * 0.8).strokeEllipse(p1.x, p1.y, rx * 0.8, ry * 0.8);
  }

  syncShots(gs, time) {
    const seen = new Set();
    for (const s of gs.bossShots || []) {
      seen.add(s.id);
      let v = this.shots.get(s.id);
      if (!v) { v = this.makeShot(s); this.shots.set(s.id, v); }
      if (v) this.placeShot(gs, v, s, time);
    }
    for (const [id, v] of this.shots) {
      if (seen.has(id)) continue;
      if (v) { v.img.destroy(); if (v.shadow) v.shadow.destroy(); }
      this.shots.delete(id);
    }
  }

  makeShot(s) {
    const scene = this.scene;
    const key = s.kind === 'log' ? PROJECTILE_KEYS.troncoLog : s.kind === 'glurbo' ? enemyKey('glurbo') : PROJECTILE_KEYS.bomb;
    if (!scene.textures.exists(key)) return null;
    const img = scene.add.image(0, 0, key);
    if (s.kind === 'log') {
      img.setOrigin(0.5, 1).setScale(LOG_WIDTH / img.frame.width);
      // The log picture is drawn rolling right: flipped when it rolls left across the screen.
      const a = gridToScreen(s.x, s.y), b = gridToScreen(s.x + s.dx, s.y + s.dy);
      img.setFlipX(b.x < a.x);
    } else if (s.kind === 'glurbo') {
      img.setScale(GLURBO_HEIGHT / img.frame.height);
    } else {
      img.setScale(BOMB_WIDTH / img.frame.width).setRotation(BOMB_NOSE_DOWN);
    }
    const shadow = scene.add.ellipse(0, 0, s.kind === 'glurbo' ? 34 : s.kind === 'log' ? 60 : 16, s.kind === 'log' ? 14 : 9, 0x000000, 0.3);
    return { img, shadow };
  }

  placeShot(gs, v, s, time) {
    const p = gridToScreen(s.x, s.y);
    const tint = this.scene.ambientTint ?? 0xffffff;
    if (s.kind === 'log') {
      // Drawn over the walls and buildings it rolls through (it hits them all), bumping along on its shadow.
      const bump = Math.abs(Math.sin((s.rolled || 0) * 3.2)) * LOG_BOUNCE;
      v.img.setPosition(p.x, p.y + 4 - bump).setDepth(LINE_DEPTH + 1).setTint(tint);
      v.shadow.setPosition(p.x, p.y + 2).setDepth(LINE_DEPTH - 1);
      return;
    }
    const k = Math.min(1, s.t / s.T);
    if (s.kind === 'glurbo') {
      const lift = TOSS_ARC * 4 * k * (1 - k);
      v.img.setPosition(p.x, p.y - lift - GLURBO_HEIGHT * 0.4).setRotation(time * TOSS_SPIN).setDepth(LINE_DEPTH + 1).setTint(tint);
      v.shadow.setPosition(p.x, p.y).setDepth(LINE_DEPTH - 1).setScale(0.6 + 0.4 * k);
      return;
    }
    const lift = BLIMP_BELLY * (1 - k * k); // from the Blimp's belly (its float height) to the ground
    v.img.setPosition(p.x, p.y - lift).setDepth(LINE_DEPTH + 1).setTint(tint);
    v.shadow.setPosition(p.x, p.y).setDepth(LINE_DEPTH - 1);
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.stopRumble();
    this.scene.events.off('pause', this.onPause);
    this.scene.events.off('resume', this.onResume);
    this.g.destroy();
    for (const v of this.shots.values()) if (v) { v.img.destroy(); if (v.shadow) v.shadow.destroy(); }
    this.shots.clear();
  }
}
