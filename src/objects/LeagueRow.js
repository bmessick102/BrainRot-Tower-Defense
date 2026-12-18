// The leagues as a staircase (v0.24, Brady): one step per league rising left to right, Bronze at the bottom and WarLord
// at the top, each badge standing on its step in front of a soft glow in its league's color. Your step is outlined in
// gold with the "YOU" tag and its glow pulses; a dotted climb runs up the rise to the next step, filled as far as you've
// got ("12 waves to WarLord"). Leagues you've reached show a tick; leagues ahead are dimmed with a faint glow.
// Used by the How to Play Leagues tab (large) and the Profile window (compact). `best` < 0 means "no player" (How to
// Play when logged out): every league is shown plainly.
import { LEAGUES, leagueBadgeSize, nextLeague } from '../logic/leagues.js';
import { drawTag, drawCard, drawLabelPill, fitWidth, fitIcon } from './uiDraw.js';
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
  const n = LEAGUES.length, gap = large ? 10 : 6;
  const sw = (w - gap * (n - 1)) / n;
  const hasPlayer = best >= 0;
  const mine = hasPlayer ? LEAGUES.filter((l) => best >= l.minWave).pop() || null : null;
  const next = hasPlayer ? nextLeague(best) : null;
  // Step heights rise evenly; the badge (and its glow) stands on top of each step.
  const badge = Math.min(sw - 12, large ? 88 : 46);
  const minStep = large ? 68 : 44, maxStep = Math.max(minStep + 10, h - badge - (large ? 22 : 14));
  const stepH = (i) => Math.round(minStep + (maxStep - minStep) * (i / (n - 1)));
  const glowKey = ensureGlow(scene), low = isLowQuality();
  const tops = [];

  LEAGUES.forEach((league, i) => {
    const sx = x + i * (sw + gap), cx = sx + sw / 2, sh = stepH(i), top = y + h - sh;
    const reached = hasPlayer && best >= league.minWave, current = mine === league, ahead = hasPlayer && !reached;
    tops.push({ cx, top, bcy: top - badge / 2 - 4 });
    // The step: a card, green-tinged once reached, gold-outlined for yours, grey ahead.
    const g = scene.add.graphics();
    drawCard(g, sx, top, sw, sh, { face: current ? 0xfff1c4 : reached ? 0xe4f3d2 : ahead ? 0xe6e0d2 : 0xfffaf0, selected: current, radius: 10 });
    add(g);
    // On its front: the league's name and what it takes.
    const name = scene.add.text(cx, top + (large ? 10 : 6), league.name, large ? textStyle(20) : bodyStyle(13, COLORS.ink, { fontStyle: 'bold' })).setOrigin(0.5, 0);
    fitWidth(name, sw - 10);
    add(name);
    const need = scene.add.text(cx, name.y + name.displayHeight + (large ? 3 : 1), large ? leagueRequirement(league) : `Wave ${league.minWave}+`,
      bodyStyle(large ? 14 : 11.5, current ? COLORS.inkAccent : COLORS.inkDim, { fontStyle: 'bold' })).setOrigin(0.5, 0);
    fitWidth(need, sw - 10);
    add(need);
    if (large && hasPlayer && sh >= 92) {
      const note = current ? 'You are here' : reached ? '✔ Reached' : `${league.minWave - best} more`;
      const t = scene.add.text(cx, need.y + need.displayHeight + 4, note, bodyStyle(13, current ? COLORS.inkAccent : reached ? COLORS.inkGood : COLORS.inkDim, { fontStyle: 'bold' })).setOrigin(0.5, 0);
      fitWidth(t, sw - 10);
      add(t);
    } else if (!large && reached && !current) {
      add(scene.add.text(sx + sw - 6, top + 3, '✔', bodyStyle(12, COLORS.inkGood, { fontStyle: 'bold' })).setOrigin(1, 0));
    }
    // The glow and the badge on top.
    const bcy = top - badge / 2 - 4;
    const glow = scene.add.image(cx, bcy, glowKey).setTint(LEAGUE_GLOW[league.key] ?? 0xffffff);
    glow.setDisplaySize(badge * 1.75, badge * 1.75).setAlpha(ahead ? 0.22 : 0.85);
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
      drawTag(scene, tag, cx - 24, bcy - badge / 2 - 20, 'YOU', COLORS.button, textStyle(large ? 14 : 12));
      add(tag);
    }
  });

  // The climb to the next league: a dotted path from your badge up to the next one, filled as far as you've got.
  if (hasPlayer && next) {
    const from = mine ? LEAGUES.indexOf(mine) : -1, to = LEAGUES.indexOf(next);
    const a = from >= 0 ? { x: tops[from].cx + badge * 0.45, y: tops[from].bcy } : { x: x - 4, y: y + h - 6 };
    const b = { x: tops[to].cx - badge * 0.45, y: tops[to].bcy };
    const fromWave = mine ? mine.minWave : 0, frac = Math.max(0, Math.min(1, (best - fromWave) / (next.minWave - fromWave)));
    const g = scene.add.graphics();
    const dots = Math.max(4, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / (large ? 11 : 8)));
    for (let k = 0; k <= dots; k++) {
      const t = k / dots, px = a.x + (b.x - a.x) * t, py = a.y + (b.y - a.y) * t, done = t <= frac;
      g.fillStyle(COLORS.frame, done ? 0.85 : 0.35).fillCircle(px, py, large ? 3.6 : 2.8);
      g.fillStyle(done ? 0xffc83a : 0xfffaf0, 1).fillCircle(px, py, large ? 2.4 : 1.8);
    }
    add(g);
    // Its label on a small cream pill just under the climb's middle (clear of the YOU tag above the badge).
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
