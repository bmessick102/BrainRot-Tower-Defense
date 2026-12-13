// The RV Lab's perk rows in motion (v0.19, Brady). Each perk or Mastery row the Research window draws hands its
// geometry to the window's PerkRowFx, which redraws two thin layers every frame from the clock (so the window can
// redraw itself any time without the motion jumping):
//   under the circles - energy flowing along the researched part of the line, a slow breathing glow round each
//                        researched circle, a ping round the next circle you can afford, and round every final
//                        (tier 5) circle a slowly turning gold halo with two sparkles (light rays once it's researched);
//   over the circles  - the unlock: the line fills to the new circle with a bright tip, the circle flashes and sends out
//                        a ring and sparks, its ✔ stamps in, and on a building's first pick the other rows' padlocks drop
//                        in. A final tier gets a bigger, golden one with a shimmer along the whole row.
// The Overdrive row (flowAll) has nothing researched: its energy flows along the whole row toward the levels ahead, and
// buying a level lights up the front circle with a shimmer along the row, without a ✔.
// Rows closed by the one-path lock, and the locked Overdrive row, stay still. Low graphics quality keeps the breathing, the ping, the halo and the
// unlock's fill, flash and stamp, and drops the flowing energy, sparkles, rays and sparks.
import { isLowQuality } from '../quality.js';
import { TEX, SFX } from '../assetKeys.js';
import { playSfx, playClick } from '../audio.js';
import { IS_TOUCH } from '../device.js';
import { COLORS, mix } from '../theme.js';

const FLOW_MS = 2600;      // one trip of the flowing energy along the researched line
const BREATH = 0.0031;     // the breathing glow's speed (radians per ms)
const PING_MS = 1600;      // the next tier's ping
const HALO_SPIN = 0.00035; // the final tier's halo (radians per ms)
const UNLOCK_MS = 1250, CAP_UNLOCK_MS = 1750;
const FILL_MS = 340, IGNITE_AT = 300, IGNITE_MS = 480, STAMP_AT = 650, STAMP_MS = 380, LOCK_AT = 420, LOCK_MS = 420;
const UNFILLED = 0xc9c0ae, GOLD = 0xffd25a, STAMP_GREEN = 0x4caf50;

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeOut = (p) => 1 - (1 - p) ** 3;
const easeOutBack = (p) => { const c = 1.7; return 1 + (c + 1) * (p - 1) ** 3 + c * (p - 1) ** 2; };
const easeOutBounce = (p) => {
  if (p < 1 / 2.75) return 7.5625 * p * p;
  if (p < 2 / 2.75) return 7.5625 * (p -= 1.5 / 2.75) * p + 0.75;
  if (p < 2.5 / 2.75) return 7.5625 * (p -= 2.25 / 2.75) * p + 0.9375;
  return 7.5625 * (p -= 2.625 / 2.75) * p + 0.984375;
};

/** A small four-pointed sparkle. */
function sparkle(g, x, y, s, color, alpha) {
  g.fillStyle(color, alpha).fillPoints([{ x, y: y - s }, { x: x + s * 0.28, y: y - s * 0.28 }, { x: x + s, y }, { x: x + s * 0.28, y: y + s * 0.28 },
    { x, y: y + s }, { x: x - s * 0.28, y: y + s * 0.28 }, { x: x - s, y }, { x: x - s * 0.28, y: y - s * 0.28 }], true);
}

export class PerkRowFx {
  /** `depth`: the window content's depth (the sparks go just above it); `owner`: the window (stops with it). */
  constructor(scene, depth, owner = null) {
    this.scene = scene;
    this.owner = owner;
    this.depth = depth;
    this.rows = [];
    this.unlock = null;   // { key, tier, cap, first, at, sparked, sounded, clicked }
    this.clock = () => scene.time.now; // (a test can slow it to look at the unlock frame by frame)
    this.tick = () => this.draw(this.clock());
    scene.events.on('update', this.tick);
    this.offShutdown = () => this.destroy();
    scene.events.once('shutdown', this.offShutdown);
  }

  /** The window is redrawing: its old layers are gone. */
  reset() { this.rows = []; }

  /**
   * A row's geometry (drawPerkRow): { key, under, over, cxs, cy, radii, color, states, taken, grey, still, flowAll, gold, cap, line:
   * { w, inner } (its line's widths), lock: { x, y, draw(g, x, y, alpha) } | null (its padlock, while it drops in) }.
   */
  addRow(spec) { this.rows.push(spec); this.draw(this.clock()); }

  /**
   * A tier was just researched on row `key` (cap: the final tier; first: the building's first pick on that side;
   * stamp: false leaves out the ✔ ring; shimmer: the light along the row, always on a final tier).
   */
  startUnlock({ key, tier, cap, first, stamp = true, shimmer = false }) {
    this.unlock = { key, tier, cap: !!cap, first: !!first, stamp, shimmer: !!shimmer || !!cap, at: this.clock(), sparked: false, sounded: false, clicked: false };
    // A tap anywhere skips to the end (it never blocks the window: the tap still does what it does).
    this.scene.input.once('pointerdown', () => { if (this.unlock) this.unlock.at = -1e9; });
  }

  /** Is this padlock still dropping in? (drawPerkRow leaves its own padlock out meanwhile and hands it over.) */
  lockDropping(key) {
    const u = this.unlock;
    if (!u || !u.first || u.key === key || u.key[0] !== key[0]) return false;
    return this.clock() - u.at < (u.cap ? CAP_UNLOCK_MS : UNLOCK_MS) + 300;
  }

  destroy() {
    this.scene.events.off('update', this.tick);
    this.scene.events.off('shutdown', this.offShutdown);
    this.rows = [];
    this.unlock = null;
  }

  draw(time) {
    if (this.owner && !this.owner.frame) { this.destroy(); return; } // (the window went without closing)
    const low = isLowQuality();
    const u = this.unlock;
    if (u && time - u.at > (u.cap ? CAP_UNLOCK_MS : UNLOCK_MS) + 2000) this.unlock = null; // (long done: the padlocks are back in the rows)
    for (const row of this.rows) {
      if (!row.under.scene || !row.over.scene) continue; // (the window redrew; the next addRow brings the new ones)
      row.under.clear();
      row.over.clear();
      const e = this.unlock && this.unlock.key === row.key ? time - this.unlock.at : null;
      this.idle(row, time, low, e);
      if (e !== null) this.unlocking(row, e, low);
      if (row.lock) this.dropLock(row, time);
    }
  }

  /** The always-on motion under the circles. `e`: ms into this row's unlock, or null. */
  idle(row, time, low, e) {
    const g = row.under, n = row.cxs.length;
    const owned = row.states.map((s) => s.state === 'owned');
    const still = row.taken || row.grey || row.still;
    if (!still) {
      // Energy flowing along the researched line, tier 1 to the last researched (during an unlock, only up to the tier
      // before it until the fill has arrived).
      let last = row.flowAll ? n - 1 : owned.lastIndexOf(true);
      if (e !== null && e < FILL_MS + IGNITE_MS) last = Math.min(last, this.unlock.tier - 2);
      if (!low && last >= 1) {
        const x0 = row.cxs[0], len = row.cxs[last] - x0;
        for (const off of [0, 0.5]) {
          const f = (time / FLOW_MS + off) % 1, x = x0 + f * len;
          for (let k = 3; k >= 1; k--) g.fillStyle(mix(row.color, 0xffffff, 0.5), 0.12 * (4 - k)).fillCircle(x - k * 7, row.cy, 2.4 + (3 - k) * 0.5);
          g.fillStyle(mix(row.color, 0xffffff, 0.35), 0.35).fillCircle(x, row.cy, 7);
          g.fillStyle(0xffffff, 0.9).fillCircle(x, row.cy, 2.6);
        }
      }
      // Breathing glow round each researched circle, a little behind the one before so it ripples along the path.
      owned.forEach((o, i) => {
        if (!o || (e !== null && i === this.unlock.tier - 1 && e < STAMP_AT)) return;
        const a = 0.18 + 0.22 * (0.5 + 0.5 * Math.sin(time * BREATH - i * 0.7));
        const out = row.radii[i] + (row.cap && i === n - 1 ? 7 : 4);
        g.lineStyle(4, row.color, a).strokeCircle(row.cxs[i], row.cy, out);
      });
      // The next tier you can afford: a soft ping.
      const next = row.states.findIndex((s) => s.state === 'available' && !s.short && !s.hidden && !s.labLock);
      if (next >= 0) {
        const f = (time % PING_MS) / PING_MS, r = row.radii[next];
        g.lineStyle(1 + 3 * (1 - f), row.color, 0.6 * (1 - f)).strokeCircle(row.cxs[next], row.cy, r + 3 + f * 13);
      }
    }
    // The final tier: a turning gold halo (dim on a closed row), two sparkles riding it, and light rays once researched.
    if (row.cap) {
      const i = n - 1, cx = row.cxs[i], r = row.radii[i], ro = r + 8.5;
      const spin = time * HALO_SPIN;
      if (owned[i] && !still && !low) {
        for (let k = 0; k < 12; k++) {
          const a = -spin * 0.6 + (k * Math.PI * 2) / 12, w = 0.09;
          const alpha = 0.12 + 0.06 * Math.sin(time * 0.002 + k);
          g.fillStyle(GOLD, alpha).fillTriangle(cx + Math.cos(a - w) * (r + 2), row.cy + Math.sin(a - w) * (r + 2),
            cx + Math.cos(a + w) * (r + 2), row.cy + Math.sin(a + w) * (r + 2), cx + Math.cos(a) * (r + 13), row.cy + Math.sin(a) * (r + 13));
        }
      }
      const alpha = still ? 0.22 : owned[i] ? 0.85 : 0.55;
      g.lineStyle(2.5, still ? 0xb9b1a2 : GOLD, alpha);
      for (let k = 0; k < 10; k++) {
        const a0 = spin + (k * Math.PI * 2) / 10;
        g.beginPath(); g.arc(cx, row.cy, ro, a0, a0 + 0.36); g.strokePath();
      }
      if (!still && !low) {
        for (let k = 0; k < 2; k++) {
          const a = -spin * 2.4 + k * Math.PI, tw = 0.6 + 0.4 * Math.sin(time * 0.008 + k * 2);
          sparkle(g, cx + Math.cos(a) * ro, row.cy + Math.sin(a) * ro, 5 * tw + 2, 0xfffbe6, 0.95);
        }
      }
    }
  }

  /** The unlock, `e` ms in. */
  unlocking(row, e, low) {
    const u = this.unlock, i = u.tier - 1;
    if (i < 0 || i >= row.cxs.length) return;
    const cx = row.cxs[i], cy = row.cy, r = row.radii[i], gu = row.under, go = row.over;
    const big = u.cap;
    // 1. The line fills to it, left to right, a bright tip leading (tier 1 has no line before it).
    if (i > 0 && e < FILL_MS + 120) {
      const x0 = row.cxs[i - 1], x1 = cx, f = easeOut(clamp01(e / FILL_MS)), tip = x0 + f * (x1 - x0);
      gu.lineStyle(row.line.w, COLORS.frame, 1).lineBetween(tip, cy, x1, cy);
      gu.lineStyle(row.line.inner, UNFILLED, 1).lineBetween(tip, cy, x1, cy);
      if (e < FILL_MS) {
        gu.fillStyle(mix(row.color, 0xffffff, 0.4), 0.45).fillCircle(tip, cy, 11);
        gu.fillStyle(0xffffff, 0.95).fillCircle(tip, cy, 4.5);
      }
    }
    // A final tier: a shimmer runs along the whole row's line.
    if (u.shimmer && !low && e > IGNITE_AT && e < IGNITE_AT + 1000) {
      const p = (e - IGNITE_AT) / 1000, x0 = row.cxs[0] - 20, x1 = row.cxs[row.cxs.length - 1] + 20, x = x0 + p * (x1 - x0);
      const tint = big ? 0xfff3c4 : mix(row.color, 0xffffff, 0.6);
      for (let k = 0; k < 6; k++) go.fillStyle(tint, (big ? 0.18 : 0.3) * (1 - k / 6) * (1 - p)).fillCircle(x - k * 9, cy, 9 - k);
    }
    // 2. The circle ignites: a white flash over it, a ring going out and short rays.
    if (e >= IGNITE_AT && e < IGNITE_AT + IGNITE_MS * (big ? 1.5 : 1)) {
      const p = (e - IGNITE_AT) / (IGNITE_MS * (big ? 1.5 : 1)), q = easeOut(p);
      go.fillStyle(0xffffff, 0.85 * (1 - p)).fillCircle(cx, cy, r - 3);
      const reach = big ? 58 : 32, ring = big ? GOLD : row.color;
      go.lineStyle(5 * (1 - p) + 1, ring, 0.9 * (1 - p)).strokeCircle(cx, cy, r + 2 + q * reach);
      go.lineStyle(2, 0xffffff, 0.7 * (1 - p)).strokeCircle(cx, cy, r + 2 + q * reach * 0.7);
      const rays = big ? 16 : 10;
      for (let k = 0; k < rays; k++) {
        const a = (k * Math.PI * 2) / rays + 0.2;
        const a0 = r + 4 + q * (big ? 16 : 10), a1 = r + 12 + q * (big ? 36 : 22);
        go.lineStyle(big ? 3 : 2.5, big ? GOLD : mix(row.color, 0xffffff, 0.3), 0.9 * (1 - p))
          .lineBetween(cx + Math.cos(a) * a0, cy + Math.sin(a) * a0, cx + Math.cos(a) * a1, cy + Math.sin(a) * a1);
      }
      if (!u.sparked) {
        u.sparked = true;
        if (!low && this.scene.textures.exists(TEX.light)) {
          const sparks = this.scene.add.particles(cx, cy, TEX.light, {
            speed: { min: 60, max: big ? 240 : 160 }, angle: { min: 0, max: 360 }, lifespan: { min: 300, max: big ? 800 : 550 },
            scale: { start: big ? 0.07 : 0.05, end: 0 }, alpha: { start: 1, end: 0 }, gravityY: 120, emitting: false,
            tint: big ? [0xffffff, 0xffe27a, GOLD] : [0xffffff, mix(row.color, 0xffffff, 0.4), row.color]
          }).setDepth(this.depth + 3);
          sparks.explode(big ? 26 : 14);
          this.scene.time.delayedCall(1000, () => sparks.destroy());
        }
        if (big && !u.sounded) { u.sounded = true; if (this.scene.cache.audio.exists(SFX.achievement)) playSfx(this.scene, SFX.achievement); }
      }
    }
    // 3. Its ✔ stamps in: a green ring closing on the badge.
    if (u.stamp && e >= STAMP_AT && e < STAMP_AT + STAMP_MS) {
      const p = (e - STAMP_AT) / STAMP_MS, br = Math.max(IS_TOUCH ? 11 : 10, Math.round(row.nodeR * 0.36));
      const bx = cx + r * 0.74, by = cy - r * 0.74, s = 2.6 - 1.6 * easeOutBack(p);
      go.lineStyle(4, STAMP_GREEN, 1 - p * 0.7).strokeCircle(bx, by, br * s + 2);
      go.fillStyle(0xffffff, 0.6 * (1 - p)).fillCircle(bx, by, br);
    }
  }

  /** A padlock dropping onto a row closed by the first pick (and staying until the window redraws it itself). */
  dropLock(row, time) {
    const u = this.unlock;
    const e = u ? time - u.at : Infinity;
    const p = clamp01((e - LOCK_AT) / LOCK_MS);
    if (p <= 0) return;
    if (u && p >= 0.9 && !u.clicked) { u.clicked = true; playClick(this.scene); } // (it lands)
    row.lock.draw(row.over, row.lock.x, row.lock.y - 34 * (1 - easeOutBounce(p)), Math.min(1, p * 2));
  }
}
