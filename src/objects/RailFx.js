// Railgun Spire's Rail Shot and the Sniper Tower's leftover shots (src/logic/railShot.js, combat.js carryOver), drawn
// in code every frame. While a laser is locked on (state.railLocks): a thin red line from the Spire's eye to the enemy,
// pulsing and brightening as the shot charges, a red dot on the target. When the slug fires ('railShot'): a thick
// blue-white beam that fades over BEAM_MS. A Carry Over hop ('sniperCarry'): a short gold streak from one enemy to the
// next. Low graphics quality (src/quality.js): no glow underlay.
import { gridToScreen } from '../logic/iso.js';
import { isLowQuality } from '../quality.js';
import { RAIL_EYE } from './BuildingView.js';

const BEAM_MS = 260, STREAK_MS = 200;
const LASER = 0xff2a2a, LASER_GLOW = 0xff8080, SLUG = 0x9fdcff, SLUG_CORE = 0xffffff, GOLD = 0xffe08a;
const BODY = 0.45; // share of an enemy picture's height where the laser hits
const SLUG_TEX = 'proj_rail', SLUG_WIDTH = 64, SLUG_MS = 110; // Brady's rail slug picture (points right), its on-screen width and flight

export class RailFx {
  constructor(scene) {
    this.scene = scene;
    this.g = scene.add.graphics().setDepth(2700); // over walkers, under the float texts and the HUD
    this.flashes = []; // { from, to, at, ms, kind }
  }

  /** The Spire's eye (RAIL_EYE on its picture, else its muzzle point or its top) and the enemy's body, in screen px. */
  ends(sourceId, enemyId, fallback = null) {
    const bv = this.scene.views.buildings.get(sourceId), ev = this.scene.views.enemies.get(enemyId);
    const to = ev && ev.sprite ? { x: ev.sprite.x, y: ev.sprite.y - ev.sprite.displayHeight * BODY } : fallback;
    if (!bv || !bv.sprite || !to) return null;
    return { from: (bv.muzzlePoint && (bv.muzzlePoint(RAIL_EYE) || bv.muzzlePoint())) || bv.topCenter(), to };
  }

  /** The slug fired: a beam from the Spire to where the target was, and the slug (proj_rail) streaking along it. */
  shot(d) {
    const g = gridToScreen(d.x, d.y);
    const ends = this.ends(d.sourceId, d.targetId, { x: g.x, y: g.y - 20 });
    if (!ends) return;
    this.flashes.push({ ...ends, at: this.scene.time.now, ms: BEAM_MS, kind: 'slug' });
    if (!this.scene.textures.exists(SLUG_TEX)) return;
    const slug = this.scene.add.image(ends.from.x, ends.from.y, SLUG_TEX).setDepth(2701)
      .setRotation(Math.atan2(ends.to.y - ends.from.y, ends.to.x - ends.from.x));
    slug.setScale(SLUG_WIDTH / slug.frame.width);
    this.scene.tweens.add({ targets: slug, x: ends.to.x, y: ends.to.y, duration: SLUG_MS, ease: 'Quad.easeIn', onComplete: () => slug.destroy() });
  }

  /** Leftover damage hopped from one enemy to the next. */
  carry(d) {
    const a = gridToScreen(d.fromX, d.fromY), b = gridToScreen(d.x, d.y);
    this.flashes.push({ from: { x: a.x, y: a.y - 20 }, to: { x: b.x, y: b.y - 20 }, at: this.scene.time.now, ms: STREAK_MS, kind: 'carry' });
  }

  update(time) {
    const gs = this.scene.gs, g = this.g, low = isLowQuality();
    g.clear();
    for (const l of (gs && gs.railLocks) || []) {
      const ends = this.ends(l.sourceId, l.targetId);
      if (!ends) continue;
      const charge = 1 - Math.max(0, l.t) / (l.aim || 1);          // 0 -> 1 while it aims
      const pulse = 0.55 + 0.45 * Math.sin(time * 0.03);
      if (!low) g.lineStyle(5, LASER_GLOW, 0.18 + 0.25 * charge).lineBetween(ends.from.x, ends.from.y, ends.to.x, ends.to.y);
      g.lineStyle(1.5 + charge, LASER, (0.5 + 0.5 * charge) * pulse).lineBetween(ends.from.x, ends.from.y, ends.to.x, ends.to.y);
      g.fillStyle(LASER, 0.9).fillCircle(ends.to.x, ends.to.y, 2.5 + 2 * charge);
    }
    this.flashes = this.flashes.filter((f) => time - f.at < f.ms);
    for (const f of this.flashes) {
      const a = 1 - (time - f.at) / f.ms;
      if (f.kind === 'slug') {
        if (!low) g.lineStyle(10, SLUG, 0.35 * a).lineBetween(f.from.x, f.from.y, f.to.x, f.to.y);
        g.lineStyle(4, SLUG, 0.9 * a).lineBetween(f.from.x, f.from.y, f.to.x, f.to.y);
        g.lineStyle(1.5, SLUG_CORE, a).lineBetween(f.from.x, f.from.y, f.to.x, f.to.y);
      } else {
        g.lineStyle(2, GOLD, 0.9 * a).lineBetween(f.from.x, f.from.y, f.to.x, f.to.y);
      }
    }
  }
}
