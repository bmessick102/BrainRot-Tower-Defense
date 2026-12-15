// Blade Tower and Cyclone Glaive effects (src/logic/boomerang.js), drawn in code every frame (the boomerangs and the
// glaive themselves are ProjectileViews). Full Circle ('fullCircle'): a gold ring on the ground at the glaive's radius,
// its band shaded, fading over the laps. Rebound ('bladeBounce'): a short gold streak from the knocked-out enemy to the
// next. A glaive bounce ('glaiveBounce') and a swatted shot ('shotSwatted'): a small burst. Bodyguard: a spare
// boomerang circles above each Blade Tower that has the perk, during a wave. Low graphics quality (src/quality.js): no
// shaded band.
import { gridToScreen } from '../logic/iso.js';
import { abilityFx } from '../logic/abilities.js';
import { isWaveActive } from '../logic/util.js';
import { stepsPerFrame } from '../logic/fastForward.js';
import { PROJECTILE_KEYS } from '../assetKeys.js';
import { isLowQuality } from '../quality.js';

const GOLD = 0xffd24a, GOLD_SOFT = 0xffe9a0, EMERALD = 0x3fe08a, WHITE = 0xffffff;
const STREAK_MS = 220, BURST_MS = 260, RING_FADE_MS = 300;
const RING_POINTS = 48;
const RING_DEPTH = -4200; // on the ground like a pool (PoolView's depth): above the map, under every building and enemy
const GUARD = { width: 18, orbitX: 26, orbitY: 9, speed: 0.006, lift: 0.9 }; // Bodyguard's boomerang: size, orbit (px), turn rate, height share

export class BladeFx {
  constructor(scene) {
    this.scene = scene;
    this.g = scene.add.graphics().setDepth(2700); // over walkers, under the float texts and the HUD
    this.ground = scene.add.graphics().setDepth(RING_DEPTH); // the Full Circle ring
    this.flashes = []; // { kind, at, ms, ... }
    this.guards = new Map(); // building id -> its Bodyguard boomerang image
  }

  /** The glaive's ring: the tower center (grid), radius and half the band's width (tiles), how long it spins (game s). */
  ring(d) {
    const k = Math.max(1, stepsPerFrame(this.scene.gs)); // (2x / 4x: the laps go by faster)
    this.flashes.push({ kind: 'ring', x: d.x, y: d.y, r: d.radius, half: d.half, at: this.scene.time.now, ms: (d.seconds * 1000) / k + RING_FADE_MS });
  }

  /** Rebound: from one enemy to the next. */
  streak(d) {
    const a = gridToScreen(d.fromX, d.fromY), b = gridToScreen(d.x, d.y);
    this.flashes.push({ kind: 'streak', from: { x: a.x, y: a.y - 20 }, to: { x: b.x, y: b.y - 20 }, at: this.scene.time.now, ms: STREAK_MS });
  }

  /** A small burst where something was hit or knocked down. */
  burst(d, color) {
    const p = gridToScreen(d.x, d.y);
    this.flashes.push({ kind: 'burst', x: p.x, y: p.y - 26, color, at: this.scene.time.now, ms: BURST_MS });
  }

  glaiveBounce(d) { this.burst(d, EMERALD); }
  swat(d) { this.burst(d, WHITE); }

  /** The iso ground point (screen px) at angle `a` on a circle of `r` tiles around grid (x, y). */
  ringPoint(x, y, r, a) {
    return gridToScreen(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }

  drawRing(f, alpha, low) {
    const pts = (r) => Array.from({ length: RING_POINTS + 1 }, (_, i) => this.ringPoint(f.x, f.y, r, (i / RING_POINTS) * Math.PI * 2));
    const outer = pts(f.r + f.half), inner = pts(Math.max(0.1, f.r - f.half)), mid = pts(f.r);
    if (!low) {
      this.ground.fillStyle(GOLD, 0.12 * alpha);
      for (let i = 0; i < RING_POINTS; i++) this.ground.fillPoints([outer[i], outer[i + 1], inner[i + 1], inner[i]], true);
    }
    this.ground.lineStyle(2, GOLD, 0.7 * alpha).strokePoints(mid, false);
    this.ground.lineStyle(1, GOLD_SOFT, 0.45 * alpha).strokePoints(outer, false).strokePoints(inner, false);
  }

  /** Bodyguard: a boomerang circling above every Blade Tower with the perk while a wave is on. */
  updateGuards(time) {
    const gs = this.scene.gs, seen = new Set();
    const on = gs && isWaveActive(gs);
    for (const b of (on && gs.buildings) || []) {
      if (b.type !== 'boomerang' || b.destroyed || !abilityFx(b).guardRadius) continue;
      const v = this.scene.views.buildings.get(b.id);
      if (!v || !v.sprite || !this.scene.textures.exists(PROJECTILE_KEYS.boomerang)) continue;
      seen.add(b.id);
      let img = this.guards.get(b.id);
      if (!img) {
        img = this.scene.add.image(0, 0, PROJECTILE_KEYS.boomerang);
        img.setScale(GUARD.width / img.frame.width);
        this.guards.set(b.id, img);
      }
      const s = v.sprite, a = time * GUARD.speed + (b.col + b.row);
      const front = Math.sin(a) > 0;
      img.setPosition(s.x + Math.cos(a) * GUARD.orbitX, s.y - s.displayHeight * GUARD.lift + Math.sin(a) * GUARD.orbitY)
        .setDepth(s.depth + (front ? 0.02 : -0.02)).setRotation(img.rotation + 0.35).setTint(this.scene.ambientTint ?? 0xffffff);
    }
    for (const [id, img] of this.guards) if (!seen.has(id)) { img.destroy(); this.guards.delete(id); }
  }

  update(time) {
    const g = this.g, low = isLowQuality();
    g.clear();
    this.ground.clear();
    this.flashes = this.flashes.filter((f) => time - f.at < f.ms);
    for (const f of this.flashes) {
      const left = 1 - (time - f.at) / f.ms;
      if (f.kind === 'ring') this.drawRing(f, Math.min(1, (f.ms - (time - f.at)) / RING_FADE_MS), low);
      else if (f.kind === 'streak') g.lineStyle(2, GOLD, 0.9 * left).lineBetween(f.from.x, f.from.y, f.to.x, f.to.y);
      else {
        g.lineStyle(2, f.color, 0.9 * left).strokeCircle(f.x, f.y, 4 + 10 * (1 - left));
        g.fillStyle(f.color, 0.7 * left).fillCircle(f.x, f.y, 3 * left);
      }
    }
    this.updateGuards(time);
  }

  destroy() {
    for (const img of this.guards.values()) img.destroy();
    this.guards.clear();
    this.g.destroy();
    this.ground.destroy();
  }
}
