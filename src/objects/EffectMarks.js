// A small marker for each effect that used to show only as a tint (v0.19.4, Brady: "every effect that is on
// buildings/enemies has some sort of UI indicator"). The tint stays; the marker says which effect it is at a glance.
// Up to two markers per unit (Brady), its two highest effects in the tint's order (effectColors.js EFFECT_PRIORITY),
// drawn by EnemyView, BuildingView and HeroView into their own Graphics, so an effect looks the same on every unit:
//   frozen    frost crystals at the feet and a snowflake overhead     chilled   a snowflake bobbing overhead
//   stunned   yellow stars circling overhead                         burning   flames rising off the body
//   shocked   zig-zag sparks flickering round the body               poison    lime bubbles rising
//   oiled     amber drips falling                                    hacked    violet glitch squares round the head
//   silenced  a grey "no" badge overhead                             heal      green plus signs rising
//   rage      a purple anger mark overhead, sparks rising            haste     pink double chevrons rising
//   enraged   a red anger mark overhead (a stalled wave's enemies; not an effect, so the caller passes it)
//   brainrot  a cyan swirl turning overhead (v0.19.5: the 67 Kid's charged 67)
//   censored  a black bar of white asterisks overhead, tilted and rocking (v0.19.6: Nick Eh 30)
//   marked    a red crosshair turning overhead (v0.22: a Sniper Tower's Marked for Death)
//   disrupted lavender static sparks jumping overhead (v0.22: a Railgun Spire's Disruptor)
//   rattled   a khaki sweat drop beside the head (v0.22: a Sniper Tower's Warning Shot)
// Effects that already have their own picture (Zero-G, hidden, Pirouette, knockback, Sky Net, pins, goo, the
// building's stun stars, hearts, Arcane Aegis and silenced badge) get none here. Low graphics quality draws each
// marker still, one symbol, without the moving copies.
import { EFFECT_COLORS, EFFECT_PRIORITY, effectKey } from '../effectColors.js';
import { isLowQuality } from '../quality.js';

const INK = 0x2a1a2e; // the dark edge under every marker, so it reads on grass, stone and night alike
const RED = 0xff4a3a;

/** The effects that get a marker here. */
export const MARKED_EFFECTS = new Set(['frozen', 'chilled', 'stunned', 'burning', 'shocked', 'poison', 'oiled', 'hacked',
  'silenced', 'heal', 'rage', 'haste', 'enraged', 'brainrot', 'censored', 'marked', 'disrupted', 'rattled']);

// The markers that sit over the head (two of them side by side), the rest on the body.
const OVERHEAD = new Set(['frozen', 'chilled', 'stunned', 'hacked', 'silenced', 'rage', 'enraged', 'brainrot', 'censored', 'marked', 'disrupted', 'rattled']);
const MAX_MARKS = 2;

/** A unit's markers: its effects that have one, highest first, at most two (`extra`: 'enraged', last). */
export function marksFor(effects, extra = null) {
  const have = new Set();
  for (const e of effects || []) { const k = effectKey(e); if (k && MARKED_EFFECTS.has(k)) have.add(k); }
  const out = EFFECT_PRIORITY.filter((k) => have.has(k));
  if (extra) out.push(extra);
  return out.slice(0, MAX_MARKS);
}

/** Clear `g` and draw the markers `marks` (marksFor) with drawEffectMark's `opts`. Returns whether any was drawn. */
export function drawEffectMarks(g, marks, opts) {
  g.clear();
  const both = marks.length > 1 && OVERHEAD.has(marks[0]) && OVERHEAD.has(marks[1]);
  const shift = both ? Math.max(9, Math.min((opts.w || 40) * 0.25, 16)) : 0;
  let any = false;
  marks.forEach((m, i) => { any = drawEffectMark(g, m, { ...opts, hx: opts.x + (both ? (i ? shift : -shift) : 0) }) || any; });
  return any;
}

const loop = (time, ms, offset = 0) => ((time / ms + offset) % 1 + 1) % 1;
const fade = (p) => (p < 0.2 ? p / 0.2 : 1 - (p - 0.2) / 0.8); // in fast, out slow

function snowflake(g, x, y, r, color, a) {
  for (const [w, c, al] of [[4.5, INK, 0.55 * a], [2.2, color, a]]) {
    g.lineStyle(w, c, al);
    for (let k = 0; k < 3; k++) {
      const ang = (k * Math.PI) / 3 + Math.PI / 2, dx = Math.cos(ang) * r, dy = Math.sin(ang) * r;
      g.lineBetween(x - dx, y - dy, x + dx, y + dy);
    }
  }
  g.fillStyle(0xffffff, a).fillCircle(x, y, Math.max(1.5, r * 0.22));
}

function star(g, x, y, r, color, a) {
  const pts = [];
  for (let k = 0; k < 10; k++) {
    const ang = -Math.PI / 2 + (k * Math.PI) / 5, rr = k % 2 ? r * 0.45 : r;
    pts.push({ x: x + Math.cos(ang) * rr, y: y + Math.sin(ang) * rr });
  }
  g.fillStyle(INK, 0.55 * a).fillPoints(pts.map((p) => ({ x: p.x, y: p.y + 1.2 })), true);
  g.fillStyle(color, a).fillPoints(pts, true);
}

function flame(g, x, y, s, a) {
  g.fillStyle(INK, 0.35 * a).fillCircle(x, y + s * 0.15, s * 0.62);
  g.fillStyle(EFFECT_COLORS.burning, a).fillCircle(x, y, s * 0.55).fillTriangle(x - s * 0.5, y - s * 0.15, x + s * 0.5, y - s * 0.15, x, y - s * 1.35);
  g.fillStyle(0xffd24a, a).fillCircle(x, y + s * 0.1, s * 0.3).fillTriangle(x - s * 0.27, y, x + s * 0.27, y, x, y - s * 0.7);
}

function plus(g, x, y, s, color, a) {
  const t = s * 0.36;
  g.fillStyle(INK, 0.5 * a).fillRect(x - s - 1, y - t - 1, s * 2 + 2, t * 2 + 2).fillRect(x - t - 1, y - s - 1, t * 2 + 2, s * 2 + 2);
  g.fillStyle(color, a).fillRect(x - s, y - t, s * 2, t * 2).fillRect(x - t, y - s, t * 2, s * 2);
}

function chevrons(g, x, y, w, color, a) {
  for (const [dy, al] of [[0, 1], [6, 0.6]]) { // a double chevron: the lower one fainter
    const pts = [{ x: x - w, y: y + w * 0.62 + dy }, { x, y: y + dy }, { x: x + w, y: y + w * 0.62 + dy }];
    g.lineStyle(5.5, INK, 0.55 * a * al).strokePoints(pts, false);
    g.lineStyle(3, color, a * al).strokePoints(pts, false);
  }
}

/** The 💢 anger mark: four bent strokes round a centre. */
/** A swirl (Brainrot): a spiral of `turns` turns out to radius r, turned by `spin` radians, inked under. */
function swirl(g, x, y, r, color, a, spin = 0) {
  const pts = [], turns = 1.75, n = 26;
  for (let i = 0; i <= n; i++) {
    const f = i / n, ang = spin + f * turns * Math.PI * 2, rr = r * (0.12 + 0.88 * f);
    pts.push([x + Math.cos(ang) * rr, y + Math.sin(ang) * rr * 0.8]);
  }
  for (const [w, c, al] of [[4.6, INK, 0.55 * a], [2.4, color, a]]) {
    g.lineStyle(w, c, al);
    for (let i = 1; i <= n; i++) g.lineBetween(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
  }
  g.fillStyle(0xffffff, a).fillCircle(pts[n][0], pts[n][1], Math.max(1.4, r * 0.16));
}

/** A censor bar (Censored): a tilted black bar with four white asterisks, `w` wide, inked under. */
function censorBar(g, x, y, w, a, tilt = 0) {
  const h = w * 0.36, c = Math.cos(tilt), s = Math.sin(tilt);
  const at = (dx, dy) => ({ x: x + dx * c - dy * s, y: y + dx * s + dy * c });
  const box = (hw, hh) => [at(-hw, -hh), at(hw, -hh), at(hw, hh), at(-hw, hh)];
  g.fillStyle(0xffffff, 0.5 * a).fillPoints(box(w / 2 + 1.6, h / 2 + 1.6), true); // a light rim so it reads on dark stone
  g.fillStyle(0x111111, a).fillPoints(box(w / 2, h / 2), true);
  const r = h * 0.3;
  g.lineStyle(Math.max(1.2, h * 0.11), 0xffffff, a);
  for (let i = 0; i < 4; i++) {
    const p = at(-w * 0.33 + i * w * 0.22, 0);
    for (let k = 0; k < 3; k++) {
      const ang = tilt + (k * Math.PI) / 3 + Math.PI / 2, dx = Math.cos(ang) * r, dy = Math.sin(ang) * r;
      g.lineBetween(p.x - dx, p.y - dy, p.x + dx, p.y + dy);
    }
  }
}

function anger(g, x, y, r, color, a) {
  for (const [w, c, al] of [[5, INK, 0.5 * a], [2.8, color, a]]) {
    g.lineStyle(w, c, al);
    for (let k = 0; k < 4; k++) {
      const ang = Math.PI / 4 + (k * Math.PI) / 2, cx = x + Math.cos(ang) * r, cy = y + Math.sin(ang) * r;
      g.beginPath(); g.arc(cx, cy, r * 0.62, ang + Math.PI - 0.8, ang + Math.PI + 0.8); g.strokePath();
    }
  }
}

function zigzag(g, x, y, s, a) {
  const pts = [{ x: x - s * 0.4, y: y - s }, { x: x + s * 0.3, y: y - s * 0.25 }, { x: x - s * 0.25, y: y + s * 0.2 }, { x: x + s * 0.4, y: y + s }];
  g.lineStyle(4, INK, 0.45 * a).strokePoints(pts, false);
  g.lineStyle(2.2, EFFECT_COLORS.shocked, a).strokePoints(pts, false);
  g.lineStyle(1, 0xffffff, a).strokePoints(pts, false);
}

function bubble(g, x, y, r, a) {
  g.lineStyle(2.6, INK, 0.4 * a).strokeCircle(x, y, r);
  g.fillStyle(EFFECT_COLORS.poison, 0.55 * a).fillCircle(x, y, r);
  g.lineStyle(1.6, EFFECT_COLORS.poison, a).strokeCircle(x, y, r);
  g.fillStyle(0xffffff, 0.8 * a).fillCircle(x - r * 0.35, y - r * 0.35, Math.max(1, r * 0.3));
}

function drip(g, x, y, s, a) {
  g.fillStyle(INK, 0.35 * a).fillCircle(x, y + 1, s * 0.62);
  g.fillStyle(EFFECT_COLORS.oiled, a).fillCircle(x, y, s * 0.55).fillTriangle(x - s * 0.5, y - s * 0.15, x + s * 0.5, y - s * 0.15, x, y - s * 1.2);
  g.fillStyle(0xffffff, 0.6 * a).fillCircle(x - s * 0.18, y - s * 0.05, s * 0.16);
}

function noBadge(g, x, y, r, a) {
  g.fillStyle(INK, 0.6 * a).fillCircle(x, y + 1, r + 1.5);
  g.fillStyle(0x6f6f6f, a).fillCircle(x, y, r);
  g.lineStyle(2.2, 0xffffff, a).strokeCircle(x, y, r * 0.62).lineBetween(x - r * 0.44, y + r * 0.44, x + r * 0.44, y - r * 0.44);
}

/** A sniper crosshair (Marked): a ring, four ticks and a dot, turned by `spin`, inked under. */
function crosshair(g, x, y, r, color, a, spin = 0) {
  for (const [w, c, al] of [[4.4, INK, 0.55 * a], [2.2, color, a]]) {
    g.lineStyle(w, c, al).strokeCircle(x, y, r * 0.7);
    for (let k = 0; k < 4; k++) {
      const ang = spin + (k * Math.PI) / 2, cx = Math.cos(ang), cy = Math.sin(ang);
      g.lineBetween(x + cx * r * 0.35, y + cy * r * 0.35, x + cx * r * 1.1, y + cy * r * 1.1);
    }
  }
  g.fillStyle(color, a).fillCircle(x, y, Math.max(1.2, r * 0.16));
}

/** A small static spark (Disrupted): a short zig-zag, inked under. */
function spark(g, x, y, s, color, a) {
  const pts = [{ x: x - s * 0.5, y: y - s * 0.4 }, { x: x - s * 0.05, y: y + s * 0.15 }, { x: x + s * 0.1, y: y - s * 0.2 }, { x: x + s * 0.5, y: y + s * 0.4 }];
  g.lineStyle(3.8, INK, 0.5 * a).strokePoints(pts, false);
  g.lineStyle(1.8, color, a).strokePoints(pts, false);
}

/** A sweat drop (Rattled): a teardrop, inked under, with a white glint. */
function sweatDrop(g, x, y, s, color, a) {
  g.fillStyle(INK, 0.5 * a).fillCircle(x, y + 1, s * 0.62).fillTriangle(x - s * 0.55, y - s * 0.05, x + s * 0.55, y - s * 0.05, x, y - s * 1.25);
  g.fillStyle(color, a).fillCircle(x, y, s * 0.55).fillTriangle(x - s * 0.48, y - s * 0.12, x + s * 0.48, y - s * 0.12, x, y - s * 1.15);
  g.fillStyle(0xffffff, 0.8 * a).fillCircle(x - s * 0.2, y - s * 0.1, s * 0.15);
}

/**
 * Draw `effect`'s marker into `g` (already cleared). The unit's picture: `x` its middle, `feet` its bottom, `top` its
 * top, `head` where an overhead marker goes (over its health bar), `hx` its x (beside a second one), `w` its width;
 * `phase` staggers units' loops; `k` scales the marker (bigger over buildings). Returns false when the effect has no
 * marker here.
 */
export function drawEffectMark(g, effect, { x, feet, top, head, hx = x, w = 40, time = 0, phase = 0, k = 1 }) {
  if (!MARKED_EFFECTS.has(effect)) return false;
  const low = isLowQuality(), t = time + phase * 997;
  const h = Math.max(20, feet - top), spread = Math.max(10, Math.min(w * 0.32, 26));
  const bob = low ? 0 : Math.sin(t * 0.005) * 2 * k;
  // Copies rising (or falling) over the body on a loop, staggered: `draw(x, y, alpha)` for each.
  const rising = (n, ms, y0, y1, draw) => {
    if (low) { draw(x, (y0 + y1) / 2, 1); return; }
    for (let i = 0; i < n; i++) {
      const p = loop(t, ms, i / n);
      draw(x + (i - (n - 1) / 2) * spread * 0.8 + Math.sin(t * 0.004 + i * 2) * 2, y0 + (y1 - y0) * p, fade(p));
    }
  };
  switch (effect) {
    case 'chilled':
      snowflake(g, hx, head - 4 + bob, 6.5 * k, EFFECT_COLORS.chilled, 1);
      break;
    case 'frozen':
      snowflake(g, hx, head - 4 + bob, 7.5 * k, EFFECT_COLORS.frozen, 1);
      for (const j of [-1, 0, 1]) { // ice shards round the feet
        const sx = x + j * spread, sy = feet + (j ? -1 : 2), s = (j ? 6 : 8) * k;
        g.fillStyle(INK, 0.4).fillTriangle(sx - s * 0.55, sy + 1, sx + s * 0.55, sy + 1, sx, sy - s * 1.6 + 1);
        g.fillStyle(EFFECT_COLORS.frozen, 0.95).fillTriangle(sx - s * 0.5, sy, sx + s * 0.5, sy, sx, sy - s * 1.6);
        g.fillStyle(0xffffff, 0.7).fillTriangle(sx - s * 0.12, sy - 1, sx + s * 0.2, sy - 1, sx, sy - s * 1.3);
      }
      break;
    case 'stunned': {
      const n = low ? 1 : 3;
      for (let i = 0; i < n; i++) {
        const ang = t * 0.006 + (i * Math.PI * 2) / 3;
        star(g, hx + Math.cos(ang) * spread * 0.9, head - 2 + Math.sin(ang) * 3.5 * k, 5.5 * k, EFFECT_COLORS.stunned, 1);
      }
      break;
    }
    case 'burning':
      rising(3, 900, feet - h * 0.25, top + h * 0.1, (fx, fy, a) => flame(g, fx, fy, 6.5 * k, a));
      break;
    case 'shocked': {
      const bucket = Math.floor(t / 90); // they jump about
      for (let i = 0; i < (low ? 1 : 2); i++) {
        const j = (bucket * 7 + i * 13) % 5;
        zigzag(g, x + (j - 2) * spread * 0.45, top + h * (0.3 + 0.15 * ((j + i) % 3)), 7 * k, 1);
      }
      break;
    }
    case 'poison':
      rising(3, 1200, feet - h * 0.3, top - 4, (bx, by, a) => bubble(g, bx, by, 3.6 * k, a));
      break;
    case 'oiled':
      rising(2, 900, top + h * 0.45, feet + 2, (dx, dy, a) => drip(g, dx, dy, 5.5 * k, a));
      break;
    case 'hacked': {
      const bucket = Math.floor(t / 120);
      for (let i = 0; i < (low ? 2 : 4); i++) {
        const j = (bucket * 5 + i * 11) % 7, sx = hx + (j - 3) * spread * 0.32, sy = head + 2 - ((j * 3 + i) % 4) * 4 * k, s = (3 + (i % 2) * 2) * k;
        g.fillStyle(INK, 0.45).fillRect(sx - s / 2 - 1, sy - s / 2 - 1, s + 2, s + 2);
        g.fillStyle(EFFECT_COLORS.hacked, 1).fillRect(sx - s / 2, sy - s / 2, s, s);
      }
      break;
    }
    case 'silenced':
      noBadge(g, hx, head - 4, 7 * k, 1);
      break;
    case 'heal':
      rising(3, 1100, feet - h * 0.3, top - 6, (px, py, a) => plus(g, px, py, 4.5 * k, EFFECT_COLORS.heal, a));
      break;
    case 'rage': {
      const s = 1 + (low ? 0 : 0.12 * Math.sin(t * 0.012));
      anger(g, hx === x ? x + spread * 0.5 : hx, head - 4, 5.5 * s * k, EFFECT_COLORS.rage, 1);
      if (!low) rising(3, 800, top + h * 0.3, top - 8, (sx, sy, a) => g.fillStyle(EFFECT_COLORS.rage, 0.85 * a).fillCircle(sx, sy, 2.6 * k));
      break;
    }
    case 'haste':
      rising(3, 1100, top + Math.min(24, h * 0.3), top - 14, (cx, cy, a) => chevrons(g, cx, cy, 7.5 * k, EFFECT_COLORS.haste, a));
      break;
    case 'censored':
      censorBar(g, hx, head - 4 + bob, 22 * k, 1, -0.18 + (low ? 0 : 0.06 * Math.sin(t * 0.006)));
      break;
    case 'brainrot':
      swirl(g, hx, head - 4 + bob, 7 * k, EFFECT_COLORS.brainrot, 1, low ? 0 : -t * 0.006);
      break;
    case 'marked':
      crosshair(g, hx, head - 4 + bob, 7 * k, EFFECT_COLORS.marked, 1, low ? 0 : t * 0.002);
      break;
    case 'disrupted': {
      const bucket = Math.floor(t / 110); // static: the sparks jump about
      for (let i = 0; i < (low ? 1 : 2); i++) {
        const j = (bucket * 3 + i * 7) % 5;
        spark(g, hx + (j - 2) * 4 * k, head - 4 - (i * 5 + (j % 2) * 3) * k, 5.5 * k, EFFECT_COLORS.disrupted, 1);
      }
      break;
    }
    case 'rattled':
      sweatDrop(g, hx + spread * 0.55, head + 2 + (low ? 0 : (loop(t, 900) * 6 - 3) * k), 5 * k, EFFECT_COLORS.rattled, 1);
      break;
    case 'enraged': {
      const s = 1 + (low ? 0 : 0.12 * Math.sin(t * 0.014));
      anger(g, hx === x ? x + spread * 0.5 : hx, head - 4, 5 * s * k, RED, 1);
      break;
    }
    default: return false;
  }
  return true;
}
