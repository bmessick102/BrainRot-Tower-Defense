// The leagues (v0.24.1, Brady): one straight track from wave 0 to WarLord with a YOU pin at your exact spot
// (addLeagueTrack), and how far you are through your own league as one bar (addLeagueProgress). Used by the How to Play
// Leagues tab (large) and the Profile window (compact). `best` < 0 means "no player" (How to Play when logged out).
import { LEAGUES, leagueBadgeSize, nextLeague, leagueFor as leagueAt } from '../logic/leagues.js';
import { drawTag, fitWidth, fitIcon, drawShowcaseCard, drawLabelPill } from './uiDraw.js';
import { COLORS, bodyStyle, textStyle } from '../theme.js';
import { isLowQuality } from '../quality.js';

/** What it takes, in words ("Survive wave 5" / "Reach wave 160"). */
export function leagueRequirement(league) {
  return league.minWave <= 5 ? `Survive wave ${league.minWave}` : `Reach wave ${league.minWave}`;
}

// The building windows' stat-bar look (PurchasePreview drawStatBars): dark frame, warm dark trough, green fill, shine.
const BAR_GREEN = 0x5fbf22, BAR_TROUGH = 0x3a332a;
/** A bar in the game's stat-bar look, `frac` (0..1) filled green from the left. */
function drawGameBar(g, x, y, w, h, frac) {
  const r = h / 2, f = Math.max(0, Math.min(1, frac));
  g.fillStyle(COLORS.frame, 1).fillRoundedRect(x, y, w, h, r);
  g.fillStyle(BAR_TROUGH, 1).fillRoundedRect(x + 2.5, y + 2.5, w - 5, h - 5, Math.max(1, r - 2.5));
  if (f > 0) {
    const fw = Math.max(h - 5, (w - 5) * f);
    g.fillStyle(BAR_GREEN, 1).fillRoundedRect(x + 2.5, y + 2.5, fw, h - 5, Math.max(1, r - 2.5));
    g.fillStyle(0xffffff, 0.28).fillRect(x + 6, y + 4, Math.max(0, fw - 8), Math.max(2, h * 0.18));
  }
}

/** Each league's glow color behind its badge. */
export const LEAGUE_GLOW = { bronze: 0xd9853f, silver: 0xa9c4e0, gold: 0xffcf3a, crystal: 0xb565ff, champion: 0xe9f0ff, warlord: 0xff4a2a };

const GLOW_TEX = 'league_glow';
/** A soft white radial glow, drawn once and tinted per league. */
function ensureGlow(scene) {
  if (scene.textures.exists(GLOW_TEX)) return GLOW_TEX;
  const size = 128, tex = scene.textures.createCanvas(GLOW_TEX, size, size), ctx = tex.getContext();
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.45)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  tex.refresh();
  return GLOW_TEX;
}

/**
 * v0.24.1 (Brady): the leagues on one straight track, left to right from wave 0 to WarLord, in the stat-bar look (dark
 * frame and trough, gold fill up to where you are). Each league is a point on it with its badge (and glow) above and its
 * name and "Wave N+" below; leagues you've reached are full color with a tick, those ahead dimmed. A gold knob and a
 * "YOU" pin mark your exact spot: between two leagues it sits by waves (wave 149 is 78% of the way from 110 to 160).
 */
export function addLeagueTrack(scene, add, { x, y, w, h, best, large = false }) {
  const n = LEAGUES.length, hasPlayer = best >= 0;
  const pad = large ? 46 : 30, x0 = x + pad * 0.5, x1 = x + w - pad;
  const px = (i) => x0 + ((x1 - x0) * i) / n; // 0: the start (wave 0), i: league i - 1
  const badge = Math.min(large ? 66 : 40, (x1 - x0) / n - 14);
  const nameSize = large ? 17 : 12.5, needSize = large ? 14 : 11.5;
  const bh = large ? 14 : 11, ty = y + h - (nameSize + needSize) * 1.45 - 14 - bh / 2; // the track's middle
  const bcy = ty - bh / 2 - (large ? 30 : 24) - badge / 2;                               // the badges, a lane above for the pin
  const T = [0, ...LEAGUES.map((l) => l.minWave)];
  const at = (wave) => {
    if (wave >= T[n]) return px(n);
    let i = 0;
    while (i < n && wave >= T[i + 1]) i++;
    return px(i) + (px(i + 1) - px(i)) * ((wave - T[i]) / (T[i + 1] - T[i]));
  };
  const you = hasPlayer ? at(best) : x0;
  const g = scene.add.graphics();
  // (v0.24.1, Brady: green like the game's other bars; no dot at its start)
  drawGameBar(g, x0, ty - bh / 2, x1 - x0, bh, hasPlayer ? (you - x0) / (x1 - x0) : 0);
  // A point per league.
  const glowKey = ensureGlow(scene), low = isLowQuality();
  LEAGUES.forEach((league, k) => {
    const cx = px(k + 1), reached = hasPlayer && best >= league.minWave, ahead = hasPlayer && !reached;
    const r = bh * 0.85;
    g.fillStyle(COLORS.frame, 1).fillCircle(cx, ty, r + 2);
    g.fillStyle(reached ? BAR_GREEN : BAR_TROUGH, 1).fillCircle(cx, ty, r);
    if (reached) g.fillStyle(0xffffff, 0.45).fillCircle(cx - r * 0.3, ty - r * 0.35, r * 0.35);
    const current = hasPlayer && leagueAt(best) === league;
    const glow = scene.add.image(cx, bcy, glowKey).setTint(LEAGUE_GLOW[league.key] ?? 0xffffff);
    glow.setDisplaySize(badge * 1.8, badge * 1.8).setAlpha(ahead ? 0.2 : current ? 0.95 : 0.7);
    add(glow);
    if (current && !low) scene.tweens.add({ targets: glow, alpha: { from: 0.6, to: 1 }, scale: { from: glow.scaleX * 0.92, to: glow.scaleX * 1.08 }, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    if (scene.textures.exists(league.texture)) {
      const img = scene.add.image(cx, bcy, league.texture);
      fitIcon(img, leagueBadgeSize(league, badge));
      if (ahead) { img.setTint(0x8a857c); img.setAlpha(0.6); }
      add(img);
    }
    if (reached) add(scene.add.text(cx + badge * 0.42, bcy - badge * 0.4, '✔', bodyStyle(large ? 16 : 12, COLORS.inkGood, { fontStyle: 'bold' })).setOrigin(0.5));
    const name = scene.add.text(cx, ty + bh / 2 + 8, league.name, textStyle(nameSize, ahead ? '#e8e2d6' : '#ffffff')).setOrigin(0.5, 0);
    fitWidth(name, (x1 - x0) / n - 4);
    add(name);
    add(scene.add.text(cx, name.y + name.displayHeight - 1, `Wave ${league.minWave}+`, textStyle(needSize, ahead ? COLORS.textDim : COLORS.textGold)).setOrigin(0.5, 0));
  });
  add(g);
  if (!hasPlayer) return;
  // You: a gold knob on the track and the YOU pin over it, pointing down.
  const pin = scene.add.graphics();
  pin.fillStyle(COLORS.frame, 1).fillCircle(you, ty, bh * 0.85 + 3);
  pin.fillStyle(0xffffff, 1).fillCircle(you, ty, bh * 0.85 + 1);
  pin.fillStyle(COLORS.button, 1).fillCircle(you, ty, bh * 0.85 - 1.5);
  const tipY = ty - bh / 2 - 4;
  pin.fillStyle(COLORS.frame, 1).fillTriangle(you - 8, tipY - 9, you + 8, tipY - 9, you, tipY + 1);
  pin.fillStyle(COLORS.button, 1).fillTriangle(you - 5.5, tipY - 9, you + 5.5, tipY - 9, you, tipY - 2);
  add(pin);
  const tag = scene.add.container(0, 0);
  drawTag(scene, tag, you - 26, tipY - 9 - 26, 'YOU', COLORS.button, textStyle(large ? 14 : 12));
  add(tag);
}

/** Each league's deep backdrop color on its showcase tile (the rays and glow light up on it). */
const LEAGUE_DEEP = { bronze: 0x5a2e12, silver: 0x2f3f56, gold: 0x6b4706, crystal: 0x3a1570, champion: 0x26314d, warlord: 0x5c1208 };

const RAYS_TEX = 'league_rays';
/** Soft light rays from the middle, fading out before the edge (so they never spill out of a tile). Tinted per league. */
function ensureRays(scene) {
  if (scene.textures.exists(RAYS_TEX)) return RAYS_TEX;
  const size = 256, c = size / 2, tex = scene.textures.createCanvas(RAYS_TEX, size, size), ctx = tex.getContext();
  const n = 12;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, half = Math.PI / n * 0.45;
    ctx.beginPath();
    ctx.moveTo(c, c);
    ctx.arc(c, c, c, a - half, a + half);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,1)';
    ctx.fill();
  }
  // Fade the rays out from the middle to the rim.
  ctx.globalCompositeOperation = 'destination-in';
  const grad = ctx.createRadialGradient(c, c, 0, c, c, c);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.6, 'rgba(255,255,255,0.6)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  tex.refresh();
  return RAYS_TEX;
}

/**
 * v0.24.2 (Brady: "more visually interesting"): your league's badge on a showcase tile, with slowly turning light rays
 * and a glow in the league's color behind it and the badge gently floating. No league yet: a locked tile with a "?".
 */
export function addLeagueShowcase(scene, add, { x, y, w, h, league, badge }) {
  const g = add(scene.add.graphics());
  drawShowcaseCard(g, x, y, w, h, { tileY: y + h - Math.round(h * 0.19), locked: !league });
  const cx = x + w / 2, cy = y + h / 2 - 6;
  if (!league || !scene.textures.exists(league.texture)) {
    add(scene.add.text(cx, cy, '?', textStyle(Math.round(badge * 0.5))).setOrigin(0.5));
    return;
  }
  const color = LEAGUE_GLOW[league.key] ?? 0xffffff, low = isLowQuality(), span = Math.min(w, h) - 6;
  // A deep backdrop in the league's color with a soft shadow for the badge to stand on.
  g.fillStyle(LEAGUE_DEEP[league.key] ?? 0x26314d, 1).fillRoundedRect(x + 3, y + 3, w - 6, h - 6, 10);
  g.fillStyle(0x000000, 0.28).fillEllipse(cx, y + h - Math.round(h * 0.17), w * 0.56, h * 0.1);
  const rays = add(scene.add.image(cx, cy, ensureRays(scene)).setTint(color).setAlpha(0.8));
  rays.setDisplaySize(span, span);
  const glow = add(scene.add.image(cx, cy, ensureGlow(scene)).setTint(color).setAlpha(0.7));
  glow.setDisplaySize(span * 0.65, span * 0.65);
  const img = add(scene.add.image(cx, cy, league.texture));
  fitIcon(img, leagueBadgeSize(league, badge));
  if (low) return;
  scene.tweens.add({ targets: rays, angle: 360, duration: 24000, repeat: -1 });
  scene.tweens.add({ targets: glow, alpha: { from: 0.45, to: 0.8 }, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  scene.tweens.add({ targets: img, y: cy - 4, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
}

/**
 * v0.24.2: a dark label pill with a cream label and a gold number ("Furthest wave 149", "Wave 160"), in the tag look
 * of What's New and the perk chips. `align` says which edge `x` is: left, center or right. Returns its width.
 */
export function addWavePill(scene, add, { x, y, label, value = '', h = 24, size = 13, align = 'left' }) {
  const g = scene.add.graphics(); // made first: in a Modal everything shares one depth, so creation order stacks them
  const l = scene.add.text(0, 0, label, bodyStyle(size, '#efe6d2', { fontStyle: 'bold' })).setOrigin(0, 0.5);
  const v = value === '' ? null : scene.add.text(0, 0, `${value}`, textStyle(size + 2, COLORS.textGold)).setOrigin(0, 0.5);
  const pad = Math.round(h * 0.45), w = Math.round(pad * 2 + l.width + (v ? 5 + v.width : 0));
  const left = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
  drawLabelPill(g, left, y, w, h, BAR_TROUGH);
  add(g);
  add(l.setPosition(left + pad, y + h / 2));
  if (v) add(v.setPosition(l.x + l.width + 5, y + h / 2));
  return w;
}

/**
 * How far you are through your own league, as one stat bar from its first wave to the next league's (the top
 * league: full), the two waves under its ends. v0.24.2: your league's badge sits on the bar's left end and the next
 * one's, dimmed, on its right; a knob marks your furthest wave, and with `tag` a small pill above it names it.
 * Returns the y below it.
 */
export function addLeagueProgress(scene, add, { x, y, w, best, h = 16, size = 13, tag = false }) {
  const mine = leagueAt(best), next = nextLeague(best);
  const from = mine ? mine.minWave : 0, to = next ? next.minWave : from;
  const frac = next ? Math.max(0, Math.min(1, (best - from) / (to - from))) : 1;
  // The bar runs between the two badges, never under them (v0.24.2, Brady).
  const icon = Math.round(h * 2.1), inset = icon * 0.5, gap = icon + 4;
  const bx = x + gap, bw = w - gap * 2, my = y + h / 2;
  const g = scene.add.graphics();
  drawGameBar(g, bx, y, bw, h, frac);
  add(g);
  // Your spot: a knob at the end of the fill (and the wave over it).
  const kx = bx + 2.5 + Math.max(h - 5, (bw - 5) * frac) - (h - 5) / 2, r = h / 2 + 2;
  if (next) {
    const k = scene.add.graphics();
    k.fillStyle(COLORS.frame, 1).fillCircle(kx, my, r + 2);
    k.fillStyle(0xffffff, 1).fillCircle(kx, my, r);
    k.fillStyle(BAR_GREEN, 1).fillCircle(kx, my, r - 3);
    add(k);
    if (tag) {
      const p = scene.add.graphics(); // (before its text: see addWavePill)
      const t = scene.add.text(kx, y - 15, `${best}`, textStyle(size + 1)).setOrigin(0.5);
      const tw = Math.max(30, t.width + 14), th = size + 9, ty = y - 15 - th / 2;
      p.fillStyle(COLORS.frame, 1).fillRoundedRect(kx - tw / 2, ty, tw, th, th / 2);
      p.fillStyle(BAR_GREEN, 1).fillRoundedRect(kx - tw / 2 + 2, ty + 2, tw - 4, th - 4, th / 2 - 2);
      p.fillStyle(COLORS.frame, 1).fillTriangle(kx - 6, ty + th - 1, kx + 6, ty + th - 1, kx, ty + th + 6);
      p.fillStyle(BAR_GREEN, 1).fillTriangle(kx - 3.5, ty + th - 2, kx + 3.5, ty + th - 2, kx, ty + th + 2.5);
      add(p);
      add(t);
    }
  }
  // The leagues at its ends: yours, and the next one dimmed (the top league: yours alone).
  const glowKey = ensureGlow(scene);
  const end = (league, ex, dim) => {
    if (!league) return;
    const glow = scene.add.image(ex, my, glowKey).setTint(LEAGUE_GLOW[league.key] ?? 0xffffff).setAlpha(dim ? 0.25 : 0.8);
    glow.setDisplaySize(icon * 1.6, icon * 1.6);
    add(glow);
    if (!scene.textures.exists(league.texture)) return;
    const img = scene.add.image(ex, my, league.texture);
    fitIcon(img, leagueBadgeSize(league, icon));
    if (dim) { img.setTint(0x8a857c); img.setAlpha(0.75); }
    add(img);
  };
  end(mine, x + inset, false);
  end(next, x + w - inset, true);
  // The two ends' waves as pills under the badges.
  const ly = y + h / 2 + icon / 2 + 3, ph = Math.round(size * 1.6);
  addWavePill(scene, add, { x, y: ly, label: 'Wave', value: from, h: ph, size: size - 1 });
  addWavePill(scene, add, next ? { x: x + w, y: ly, label: 'Wave', value: to, h: ph, size: size - 1, align: 'right' }
    : { x: x + w, y: ly, label: 'Top league', h: ph, size: size - 1, align: 'right' });
  return ly + ph;
}
