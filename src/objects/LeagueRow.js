// The leagues (v0.24.1, Brady): one straight track from wave 0 to WarLord with a YOU pin at your exact spot
// (addLeagueTrack), and how far you are through your own league as one bar (addLeagueProgress). Used by the How to Play
// Leagues tab (large) and the Profile window (compact). `best` < 0 means "no player" (How to Play when logged out).
import { LEAGUES, leagueBadgeSize, nextLeague, leagueFor as leagueAt } from '../logic/leagues.js';
import { drawTag, fitWidth, fitIcon } from './uiDraw.js';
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

/**
 * v0.24.1: how far you are through your own league, as one stat bar from its first wave to the next league's (the top
 * league: full), the two waves at its ends. Returns the y below it.
 */
export function addLeagueProgress(scene, add, { x, y, w, best, h = 16, size = 13 }) {
  const mine = leagueAt(best), next = nextLeague(best);
  const from = mine ? mine.minWave : 0, to = next ? next.minWave : from;
  const frac = next ? Math.max(0, Math.min(1, (best - from) / (to - from))) : 1;
  const g = scene.add.graphics();
  drawGameBar(g, x, y, w, h, frac);
  add(g);
  add(scene.add.text(x, y + h + 3, `Wave ${from}`, bodyStyle(size, COLORS.inkDim, { fontStyle: 'bold' })));
  add(scene.add.text(x + w, y + h + 3, next ? `Wave ${to}` : 'Top league', bodyStyle(size, COLORS.inkDim, { fontStyle: 'bold' })).setOrigin(1, 0));
  return y + h + 3 + size * 1.4;
}
