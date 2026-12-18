// A player's card (v0.7), from the leaderboard or player search: their league badge and name, stat tiles
// (furthest wave, Village Hall, rank), and their villages (best first) with visit and achievements buttons.
import { Modal } from './Modal.js';
import { Button } from './Button.js';
import { AchievementsWindow } from './AchievementsWindow.js';
import { COLORS, bodyStyle, textStyle } from '../theme.js';
import { leagueFor, leagueBadgeSize } from '../logic/leagues.js';
import { ACHIEVEMENTS } from '../logic/achievements.js';
import { fitIcon, fitWidth, drawCard, drawHeaderBand, drawTray } from './uiDraw.js';
import { animateDots } from './waitingDots.js';
import { addSkeleton } from './Skeleton.js';
import { ensurePrestigeTexture } from './PrestigeIcon.js';
import { prestigeFrom } from '../logic/prestige.js';

const W = 760, H = 620;

/** A green button at the right end of a list row: "Visit" (a village, on the card) or "Profile" (a player's card,
 *  on the leaderboard and Find Players; v0.8.0). */
export const VISIT_W = 78;
export function rowButton(scene, rightX, y, h, label, onClick) {
  return new Button(scene, rightX - VISIT_W / 2, y, VISIT_W, h, label, onClick, { color: COLORS.buttonGood, fontSize: 16, radius: 9 });
}
export const visitButton = (scene, rightX, y, h, onClick) => rowButton(scene, rightX, y, h, 'Visit', onClick);
export const profileButton = (scene, rightX, y, h, onClick) => rowButton(scene, rightX, y, h, 'Profile', onClick);

export class PlayerCardWindow {
  /**
   * @param {object} o
   * @param {object} o.session  the account session
   * @param {string} o.username
   * @param {(profile, baseId) => void} [o.onVisit]  look at one of their villages
   * @param {string} [o.focusBaseId] the village it's opened for (a leaderboard row's, or the one just visited): marked
   * @param {() => void} [o.onClose]
   */
  constructor(scene, { session, username, onVisit = null, onClose = null, focusBaseId = null }) {
    this.scene = scene;
    this.focusBaseId = focusBaseId;
    this.session = session;
    this.username = username;
    this.onVisit = onVisit;
    this.modal = new Modal(scene, { width: W, height: H, title: username, onClose });
    this.load();
  }

  async load() {
    this.skeleton(); // (v0.24: content-shaped blocks, not "Loading…")
    try {
      const p = await this.session.playerProfile(this.username);
      if (!this.modal.frame) return;
      if (!p) { this.message('That player couldn’t be found.', true); return; }
      this.render(p);
    } catch (e) {
      if (this.modal.frame) this.message(e.message || 'Couldn’t load that player.', true);
    }
  }

  /** v0.24: the card's shape in grey while the profile loads: badge and name, the stat tiles, a few village rows. */
  skeleton() {
    const m = this.modal, s = this.scene;
    if (!m.frame) return;
    m.clear();
    const left = m.x + 28, w = W - 56, top = m.y + 72;
    const shapes = [{ x: left + 10, y: top + 6, w: 90, h: 90, r: 45 }, { x: left + 120, y: top + 18, w: 220, h: 26 }, { x: left + 120, y: top + 58, w: 150, h: 16 }];
    for (let i = 0; i < 4; i++) shapes.push({ x: left + i * (w / 4) + 12, y: top + 128, w: w / 4 - 24, h: 52, r: 10 });
    const g = m.add(s.add.graphics());
    drawHeaderBand(g, left, top + 200, w, 30, COLORS.buttonBlue);
    for (let i = 0; i < 4; i++) {
      const y = top + 238 + i * 50;
      drawCard(g, left, y, w, 46, { stripe: 0xb9b1a2, radius: 9 });
      shapes.push({ x: left + 16, y: y + 15, w: 36, h: 16 }, { x: left + 66, y: y + 15, w: 160 + (i * 53) % 90, h: 16 }, { x: left + w - 180, y: y + 8, w: 150, h: 30, r: 8 });
    }
    addSkeleton(s, (o) => m.add(o), shapes);
  }

  message(text, error = false) {
    const m = this.modal, s = this.scene;
    if (!m.frame) return;
    m.clear();
    m.add(animateDots(s, s.add.text(m.cx, m.y + H / 2 - 20, text, bodyStyle(20, error ? COLORS.inkBad : COLORS.inkDim, { align: 'center', wordWrap: { width: W - 80 } })).setOrigin(0.5))); // ("Loading…" animates)
    if (error) m.add(new Button(s, m.cx, m.y + H / 2 + 46, 200, 52, 'Retry', () => this.load(), { color: COLORS.buttonBlue, fontSize: 21 }));
  }

  render(p) {
    const m = this.modal, s = this.scene;
    m.clear();
    m.setTitle(p.username);
    const left = m.x + 28, w = W - 56;
    // Name row: league badge, league name, joined date.
    const league = leagueFor(p.bestWave);
    let y = m.y + 80;
    if (league && s.textures.exists(league.texture)) fitIcon(m.add(s.add.image(left + 30, y + 22, league.texture)), leagueBadgeSize(league, 62));
    const nx = left + 70;
    m.add(s.add.text(nx, y, league ? `${league.name} League` : 'No league yet', textStyle(22, league ? COLORS.textGold : COLORS.text)));
    const joined = p.joinedAt ? new Date(p.joinedAt) : null;
    const sub = [p.isMe ? 'This is you' : null, joined && !Number.isNaN(joined.getTime()) ? `Playing since ${joined.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}` : null].filter(Boolean).join('  ·  ');
    m.add(s.add.text(nx, y + 30, sub, bodyStyle(16, COLORS.inkDim)));

    // Stat tiles.
    y += 66;
    const tiles = [
      ['Furthest wave', p.bestWave > 0 ? String(p.bestWave) : '-'],
      ['Village Hall', p.bestTownHall > 0 ? String(p.bestTownHall) : '-'],
      ['Best rank', p.bestWave > 0 && p.rank ? `#${p.rank}` : '-'],
      // v0.19: Prestige, one per village that beat the Final Siege (only known when the villages are shown).
      ['Prestige', p.bases.length ? String(prestigeFrom(p.bases)) : '-']
    ];
    const tw = (w - 2 * 10) / tiles.length;
    const g = m.add(s.add.graphics());
    tiles.forEach(([label, value], i) => {
      const tx = left + i * (tw + 10);
      g.fillStyle(COLORS.frame, 0.25).fillRoundedRect(tx, y, tw, 70, 12);
      g.fillStyle(COLORS.tray, 1).fillRoundedRect(tx + 2, y + 3, tw - 4, 65, 11);
      const val = m.add(s.add.text(tx + tw / 2, y + 26, value, textStyle(26, COLORS.textGold)).setOrigin(0.5));
      if (label === 'Prestige' && +value > 0) {
        val.x += 20;
        fitIcon(m.add(s.add.image(val.x - val.width / 2 - 25, y + 26, ensurePrestigeTexture(s, +value))), 42);
      }
      m.add(s.add.text(tx + tw / 2, y + 54, label, bodyStyle(14, COLORS.inkDim)).setOrigin(0.5));
    });

    // v0.19.7: the villages under a glossy header band, each on a light card (the RV Lab / Fuel Station look).
    y += 86;
    drawHeaderBand(g, left, y, w, 30, COLORS.buttonBlue);
    m.add(s.add.text(left + 16, y + 14, 'Villages', textStyle(17)).setOrigin(0, 0.5));
    y += 38;
    const bottom = m.y + H - 92;
    if (!p.bases.length) {
      const why = p.publicBases || p.isMe ? 'No villages to show yet.' : `${p.username} keeps their villages private.`;
      m.add(s.add.text(left, y + 4, why, bodyStyle(16, COLORS.inkDim)));
    }
    const rowH = 46, achievementW = 152;
    // The village it was opened for is marked (outlined, like your own row on the leaderboard); else their best one.
    const marked = p.bases.some((b) => b.id === this.focusBaseId) ? this.focusBaseId : p.bases[0] && p.bases[0].id;
    p.bases.forEach((b, i) => {
      const ry = y + i * (rowH + 4);
      if (ry + rowH > bottom) return;
      const on = b.id === marked;
      drawCard(g, left, ry, w, rowH, { stripe: on ? COLORS.button : 0xb9b1a2, selected: on, face: on ? 0xfff1c4 : 0xfffaf0, radius: 9 });
      // Its leaderboard rank (v0.8.5; a village with no wave yet isn't on the board).
      const rank = m.add(s.add.text(left + 16, ry + rowH / 2, b.rank ? `#${b.rank}` : '-', textStyle(16, b.rank ? COLORS.textGold : COLORS.textDim)).setOrigin(0, 0.5));
      const name = m.add(s.add.text(left + 66, ry + rowH / 2, b.name, bodyStyle(17, COLORS.ink, { fontStyle: 'bold' })).setOrigin(0, 0.5));
      fitWidth(rank, 50);
      fitWidth(name, w - 470);
      const achRight = left + w - (this.onVisit ? VISIT_W + 18 : 6);
      if (b.finaleBeaten) fitIcon(m.add(s.add.image(left + 52, ry + rowH / 2, 'ui_final_siege_trophy')), 22);
      if (b.overdrivePower != null) m.add(s.add.text(achRight - achievementW - 16, ry + 32, `Overdrive Power ${b.overdrivePower}`,
        bodyStyle(13, COLORS.inkDim)).setOrigin(1, 0.5));
      m.add(s.add.text(achRight - achievementW - 16, ry + (b.overdrivePower == null ? rowH / 2 : 14), `Hall ${b.townHall || '-'} · Wave ${b.bestWave || 0}`,
        bodyStyle(15, COLORS.inkDim)).setOrigin(1, 0.5));
      const awards = p.achievements.filter((a) => a.baseId === b.id);
      const ach = m.add(new Button(s, achRight - achievementW / 2, ry + rowH / 2, achievementW, 38, 'Achievements',
        () => new AchievementsWindow(s, { publicBase: b, publicAchievements: awards }),
        { color: COLORS.buttonBlue, fontSize: 16, radius: 8 }));
      ach.setLabel('Achievements', `${awards.length} / ${ACHIEVEMENTS.length}`);
      if (this.onVisit) m.add(visitButton(s, left + w - 6, ry + rowH / 2, 38, () => this.visit(p, b.id)));
    });

    // The big button: their best village.
    if (this.onVisit) {
      const best = p.bases[0];
      drawTray(g, left, m.y + H - 84, w, 76);
      const btn = m.add(new Button(s, m.cx, m.y + H - 46, 330, 56, best ? 'Visit Best Village' : 'No Village to Visit', () => best && this.visit(p, best.id), { color: COLORS.buttonGood, fontSize: 21 }));
      if (!best) btn.setEnabled(false);
    }
  }

  visit(profile, baseId) {
    this.modal.destroy();
    this.onVisit(profile, baseId);
  }

  destroy() { this.modal.destroy(); }
}
