// The leagues as a staircase (v0.24, Brady, after a league-ladder reference): one column per league rising left to right on one baseline, Bronze at the bottom and WarLord
// at the top, each badge standing on its step in front of a soft glow in its league's color. Your step is outlined in
// gold with the "YOU" tag and its glow pulses; small stair steps climb to the next league, filled as far as you've
// got ("12 waves to WarLord"). Leagues you've reached show a tick; leagues ahead are dimmed with a faint glow.
// Used by the How to Play Leagues tab (large) and the Profile window (compact). `best` < 0 means "no player" (How to
// Play when logged out): every league is shown plainly.
import { LEAGUES, leagueBadgeSize, nextLeague } from '../logic/leagues.js';
import { drawTag, drawLabelPill, fillGradientRounded, fitWidth, fitIcon } from './uiDraw.js';
import { COLORS, bodyStyle, textStyle } from '../theme.js';
import { isLowQuality } from '../quality.js';

/** What it takes, in words ("Survive wave 5" / "Reach wave 160"). */
export function leagueRequirement(league) {
  return league.minWave <= 5 ? `Survive wave ${league.minWave}` : `Reach wave ${league.minWave}`;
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
 * @param {Phaser.Scene} scene
 * @param {(obj) => void} add registers each object with the window / page that owns them
 * @param {object} o  x left edge, y top, w total width, h height of the whole staircase, best furthest wave (-1: none),
 *                    large: bigger text and the requirement in words (How to Play)
 */
export function addLeagueStairs(scene, add, { x, y, w, h, best, large = false }) {
  const n = LEAGUES.length, gap = large ? 12 : 7;
  const sw = (w - gap * (n - 1)) / n;
  const hasPlayer = best >= 0;
  const mine = hasPlayer ? LEAGUES.filter((l) => best >= l.minWave).pop() || null : null;
  const next = hasPlayer ? nextLeague(best) : null;
  // Columns stand on one baseline and rise left to right (like a league ladder); each badge sits on its column's top,
  // overlapping it, with the name and the wave it needs on the column under it.
  const badge = Math.min(sw - 14, large ? 74 : 40);
  const nameSize = large ? 19 : 13, needSize = large ? 16 : 12;
  // The badge's center sits 0.18 of it below the column's top: 0.68 of it reaches down onto the column, 0.32 stands above.
  const below = badge * 0.68 + 4 + nameSize * 1.35 + needSize * 1.3 + (large ? 8 : 4);
  const room = badge * 0.32 + 28; // the badge's top above its column, and the YOU tag over it
  const minCol = Math.round(below), maxCol = Math.max(minCol + 12, Math.round(h - room));
  // (a column with a note line under its wave, in How to Play: never shorter than its text)
  const noteOf = (league) => (!large || !hasPlayer ? '' : league === mine ? 'You are here' : best >= league.minWave ? '' : `${league.minWave - best} more waves`);
  const colH = (i) => Math.max(Math.round(minCol + (maxCol - minCol) * (i / (n - 1))), Math.round(below + (noteOf(LEAGUES[i]) ? 18 : 0)));
  const base = y + h;
  const glowKey = ensureGlow(scene), low = isLowQuality();
  const tops = [];
  // The baseline the columns stand on.
  const line = scene.add.graphics();
  line.fillStyle(COLORS.frame, 0.28).fillRoundedRect(x - 4, base - 1, w + 8, 3, 1.5);
  add(line);

  LEAGUES.forEach((league, i) => {
    const sx = x + i * (sw + gap), cx = sx + sw / 2, ch = colH(i), top = base - ch;
    const reached = hasPlayer && best >= league.minWave, current = mine === league, ahead = hasPlayer && !reached;
    const bcy = top + badge * 0.18;
    tops.push({ cx, top, bcy });
    // The column: tinted at the top (green once reached, gold for yours, grey ahead), fading into the card below,
    // rounded at the top only, with a soft rim (gold for yours).
    const g = scene.add.graphics();
    const tint = current ? 0xffd66b : reached ? 0xbfdea0 : ahead ? 0xd3ccbd : 0xe6d9bb;
    fillGradientRounded(g, sx, top, sw, ch, 12, tint, 0xfaf5ea);
    g.lineStyle(current ? 3 : 2, current ? 0xffc83a : COLORS.frame, current ? 1 : 0.18).strokeRoundedRect(sx, top, sw, ch, { tl: 12, tr: 12, bl: 0, br: 0 });
    g.fillStyle(0xffffff, 0.3).fillRoundedRect(sx + 6, top + 3, sw - 12, 5, 2.5); // the top's shine
    add(g);
    // Under the badge: the league's name (the game's outlined display type) and the wave it needs, in gold.
    const name = scene.add.text(cx, bcy + badge * 0.5 + 4, league.name, textStyle(nameSize, ahead ? '#e8e2d6' : '#ffffff')).setOrigin(0.5, 0);
    fitWidth(name, sw - 10);
    add(name);
    const need = scene.add.text(cx, name.y + name.displayHeight - 1, `Wave ${league.minWave}+`, textStyle(needSize, ahead ? COLORS.textDim : COLORS.textGold)).setOrigin(0.5, 0);
    fitWidth(need, sw - 10);
    add(need);
    const note = noteOf(league);
    if (note) {
      const t = scene.add.text(cx, need.y + need.displayHeight + 2, note, bodyStyle(13, current ? COLORS.inkAccent : COLORS.inkDim, { fontStyle: 'bold' })).setOrigin(0.5, 0);
      fitWidth(t, sw - 10);
      add(t);
    }
    if (reached && !current) add(scene.add.text(sx + sw - 6, top + 5, '✔', bodyStyle(large ? 16 : 12, COLORS.inkGood, { fontStyle: 'bold' })).setOrigin(1, 0)); // reached
    // The glow and the badge, standing on the column's top.
    const glow = scene.add.image(cx, bcy, glowKey).setTint(LEAGUE_GLOW[league.key] ?? 0xffffff);
    glow.setDisplaySize(badge * 1.8, badge * 1.8).setAlpha(ahead ? 0.22 : 0.85);
    add(glow);
    if (current && !low) scene.tweens.add({ targets: glow, alpha: { from: 0.6, to: 1 }, scale: { from: glow.scaleX * 0.92, to: glow.scaleX * 1.08 }, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    if (scene.textures.exists(league.texture)) {
      const img = scene.add.image(cx, bcy, league.texture);
      fitIcon(img, leagueBadgeSize(league, badge));
      if (ahead) { img.setTint(0x8a857c); img.setAlpha(0.6); }
      add(img);
    }
    if (current) {
      const tag = scene.add.container(0, 0);
      drawTag(scene, tag, cx - 24, bcy - badge / 2 - 24, 'YOU', COLORS.button, textStyle(large ? 14 : 12));
      add(tag);
    }
  });

  // The climb to the next league (v0.24, Brady: shown as steps): small stair blocks rising from your badge to the next
  // one in the stat-bar look (dark frame and trough, gold fill), filled as far as you've got.
  if (hasPlayer && mine && next) { // (no league yet: Bronze's column says how far it is)
    const from = LEAGUES.indexOf(mine), to = LEAGUES.indexOf(next);
    const a = { x: tops[from].cx + badge * 0.5, y: tops[from].bcy + badge * 0.25 }, b = { x: tops[to].cx - badge * 0.6, y: tops[to].bcy };
    const fromWave = mine.minWave, frac = Math.max(0, Math.min(1, (best - fromWave) / (next.minWave - fromWave)));
    const g = scene.add.graphics();
    const n = large ? 5 : 3, hgt = Math.max(large ? 26 : 16, Math.abs(a.y - b.y));
    drawSteps(g, a.x, a.y - hgt, b.x - a.x, hgt, n, frac * n, { min: 0.2, gap: large ? 3 : 2 });
    add(g);
    if (!large) return;
    const left = next.minWave - best;
    const label = scene.add.text((a.x + b.x) / 2, Math.max(a.y, b.y) + 22, `${left} wave${left === 1 ? '' : 's'} to ${next.name}`,
      bodyStyle(13, COLORS.inkAccent, { fontStyle: 'bold' })).setOrigin(0.5, 0.5);
    fitWidth(label, sw * 1.15);
    const pw = label.displayWidth + 14, ph = label.displayHeight + 6;
    const pill = scene.add.graphics();
    drawLabelPill(pill, label.x - pw / 2, label.y - ph / 2, pw, ph, 0xfffaf0, { rimAlpha: 0.35 });
    add(pill);
    add(label);
    label.setDepth(label.depth + 0.01); // (a window that gives everything one depth draws in creation order: keep it over its pill)
  }
}

/**
 * v0.24 (Brady: progress shown as steps): `n` blocks side by side in the box (x, y, w, h), rising left to right
 * (`dir` -1: falling) from `min` of the height to all of it, each in the stat-bar look; `filled` of them gold (a
 * fraction fills the next one partway, bottom up).
 */
export function drawSteps(g, x, y, w, h, n, filled, { gap = 3, min = 0.35, color = 0xffc83a, dir = 1 } = {}) {
  const bw = (w - gap * (n - 1)) / n;
  for (let i = 0; i < n; i++) {
    const k = dir > 0 ? i : n - 1 - i;
    const bh = Math.max(6, h * (min + (1 - min) * (n > 1 ? k / (n - 1) : 1)));
    const bx = x + i * (bw + gap), by = y + h - bh, r = Math.min(4, bw / 3);
    g.fillStyle(COLORS.frame, 1).fillRoundedRect(bx, by, bw, bh, r);
    g.fillStyle(0x2c261f, 1).fillRoundedRect(bx + 1.5, by + 1.5, bw - 3, bh - 3, Math.max(1, r - 1));
    const f = Math.max(0, Math.min(1, filled - i));
    if (f <= 0) continue;
    const fh = Math.max(3, (bh - 3) * f);
    g.fillStyle(color, 1).fillRoundedRect(bx + 1.5, by + 1.5 + (bh - 3 - fh), bw - 3, fh, Math.max(1, r - 1));
    g.fillStyle(0xffffff, 0.35).fillRect(bx + 3, by + 3 + (bh - 3 - fh), Math.max(0, bw - 6), 2);
  }
}

/**
 * v0.24: your progress through the leagues as steps: a block per league rising from Bronze to WarLord, the ones you've
 * reached gold and the next one filled as far as you've got; each league's badge small under its block.
 */
export function addLeagueSteps(scene, add, { x, y, w, h, best, badges = true }) {
  const n = LEAGUES.length, mine = LEAGUES.filter((l) => best >= l.minWave).pop() || null, next = nextLeague(best);
  const reached = mine ? LEAGUES.indexOf(mine) + 1 : 0;
  const fromWave = mine ? mine.minWave : 0, frac = next ? Math.max(0, Math.min(1, (best - fromWave) / (next.minWave - fromWave))) : 0;
  const icon = badges ? Math.min(22, (w / n) - 6) : 0;
  const g = scene.add.graphics();
  drawSteps(g, x, y, w, h - (badges ? icon + 4 : 0), n, reached + frac, { gap: 4, min: 0.18 });
  add(g);
  if (!badges) return;
  const bw = (w - 4 * (n - 1)) / n;
  LEAGUES.forEach((l, i) => {
    if (!scene.textures.exists(l.texture)) return;
    const img = scene.add.image(x + i * (bw + 4) + bw / 2, y + h - icon / 2, l.texture);
    fitIcon(img, icon);
    if (i >= reached) { img.setTint(0x8a857c); img.setAlpha(0.6); }
    add(img);
  });
}

/** (v0.23 name, kept for callers) The leagues, now as a staircase. */
export const addLeagueRow = addLeagueStairs;
