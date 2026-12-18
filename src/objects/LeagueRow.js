// The leagues as a staircase (v0.24, Brady, after a league-ladder reference): one column per league rising left to right on one baseline, Bronze at the bottom and WarLord
// at the top, each badge standing on its step in front of a soft glow in its league's color. Your step is outlined in
// gold with the "YOU" tag and its glow pulses; a progress line climbs the rise to the next step, filled as far as you've
// got ("12 waves to WarLord"). Leagues you've reached show a tick; leagues ahead are dimmed with a faint glow.
// Used by the How to Play Leagues tab (large) and the Profile window (compact). `best` < 0 means "no player" (How to
// Play when logged out): every league is shown plainly.
import { LEAGUES, leagueBadgeSize, nextLeague } from '../logic/leagues.js';
import { drawTag, drawLabelPill, drawStatBar, fillGradientRounded, fitWidth, fitIcon } from './uiDraw.js';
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

  // The climb to the next league (v0.24, Brady: a line in the game's style): the stat-bar look (dark frame and trough,
  // gold fill with a shine) running from your badge up to the next one, filled as far as you've got.
  if (hasPlayer && mine && next) { // (no league yet: Bronze's column says how far it is)
    const from = LEAGUES.indexOf(mine), to = LEAGUES.indexOf(next);
    const a = { x: tops[from].cx + badge * 0.45, y: tops[from].bcy };
    const b = { x: tops[to].cx - badge * 0.45, y: tops[to].bcy };
    const fromWave = mine ? mine.minWave : 0, frac = Math.max(0, Math.min(1, (best - fromWave) / (next.minWave - fromWave)));
    const len = Math.hypot(b.x - a.x, b.y - a.y), bh = large ? 12 : 9;
    const g = scene.add.graphics();
    drawStatBar(g, 0, -bh / 2, len, frac, 0xffc83a, bh); // drawn level, then turned to the slope from a to b
    g.setPosition(a.x, a.y).setRotation(Math.atan2(b.y - a.y, b.x - a.x));
    add(g);
    // Its label on a small cream pill just under the climb's middle (How to Play; the Profile says it on its top card).
    if (!large) return;
    const left = next.minWave - best;
    const label = scene.add.text((a.x + b.x) / 2, (a.y + b.y) / 2 + (large ? 18 : 14), `${left} wave${left === 1 ? '' : 's'} to ${next.name}`,
      bodyStyle(large ? 13 : 11, COLORS.inkAccent, { fontStyle: 'bold' })).setOrigin(0.5, 0.5);
    fitWidth(label, sw * 1.15);
    const pw = label.displayWidth + 14, ph = label.displayHeight + 6;
    const pill = scene.add.graphics();
    drawLabelPill(pill, label.x - pw / 2, label.y - ph / 2, pw, ph, 0xfffaf0, { rimAlpha: 0.35 });
    add(pill);
    add(label);
    label.setDepth(label.depth + 0.01); // (a window that gives everything one depth draws in creation order: keep it over its pill)
  }
}

/** (v0.23 name, kept for callers) The leagues, now as a staircase. */
export const addLeagueRow = addLeagueStairs;
