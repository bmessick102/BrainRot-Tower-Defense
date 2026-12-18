// Profile window (opened from the profile pill, top left of the game screen, and since v0.19 of the title screen): who
// you are, your league and how far to the next one, your leaderboard rank, your achievements (and the window to claim
// them), and lifetime stats for the whole account. Achievements and the Leaderboard open on top of it. From the title
// (no village being played, gs null) it leaves out what the title already has or can't do: no Leaderboard button (the
// title row has one), and Achievements open to look at only, claimed by playing the village.
import { addPager } from './Pager.js';
import { pageOf, gridSlot, gridRows } from '../logic/paging.js';
import { Button } from './Button.js';
import { AchievementsWindow } from './AchievementsWindow.js';
import { LeaderboardWindow } from './LeaderboardWindow.js';
import { PlayerCardWindow } from './PlayerCardWindow.js';
import { drawBadge, drawTag, drawCard, fitIcon, fitOrTrim } from './uiDraw.js';
import { addLeagueStairs } from './LeagueRow.js';
import { addSkeleton } from './Skeleton.js';
import { COLORS, bodyStyle, textStyle } from '../theme.js';
import { leagueFor, nextLeague, LEAGUES, leagueBadgeSize } from '../logic/leagues.js';
import { ACHIEVEMENTS } from '../logic/achievements.js';
import { formatGold } from '../logic/economy.js';
import { animateDots } from './waitingDots.js';
import { ensurePrestigeTexture } from './PrestigeIcon.js';
import { prestigeBonusPct, prestigeIconKey } from '../logic/prestige.js';
import { addElectricRing } from './ElectricRing.js';
import { Modal, infoDialog } from './Modal.js';
import { TEX } from '../assetKeys.js';
import { CONFIG } from '../config.js';

const W = 760;
// Lifetime stats: [label, value from session.stats].
const STATS = [
  ['Enemies defeated', (s) => s.counters.kills],
  ['Bitcoin mined', (s) => s.counters.mined],
  ['Bombers shot down', (s) => s.counters.bomberKills],
  ['Balloons popped', (s) => s.counters.balloonKills],
  ['Perfect waves', (s) => s.counters.perfect],
  ['Wave stars', (s) => s.counters.stars],
  ['Traps sprung', (s) => s.counters.traps],
  ['Waves called early', (s) => s.counters.early],
  ['Best Village Hall', (s) => s.bestTownHall]
];
// Below the rank / achievements cards: the leagues strip (every league's badge and what it takes), then the
// stats card, the last thing in the window. The stats card starts STATS_TOP below the window top and has a row
// per STAT_COLS stats, so the window's height follows the list (a new stat can't spill out of the bottom).
const LEAGUES_TOP = 336, LEAGUES_H = 186; // (v0.24: the league staircase, taller; the cards above it a little shorter)
const STATS_TOP = LEAGUES_TOP + LEAGUES_H + 14, STAT_ROW = 30, STATS_HEAD = 46, BOTTOM_PAD = 18, STAT_COLS = 3;
// v0.19.8: at most STAT_PAGE_ROWS rows show (the window stays on screen); more stats than that page in the card.
const STAT_PAGE_ROWS = 3, STAT_ROWS = Math.min(STAT_PAGE_ROWS, gridRows(STATS.length, STAT_COLS));
const H = STATS_TOP + STATS_HEAD + STAT_ROWS * STAT_ROW + BOTTOM_PAD;

/** A light card with a title, for one section of the window (v0.24: the shared RV Lab / Fuel Station card). */
function card(scene, m, x, y, w, h, title) {
  const g = scene.add.graphics();
  drawCard(g, x, y, w, h, { radius: 12 });
  m.add(g);
  if (title) m.add(scene.add.text(x + 16, y + 11, title, bodyStyle(15, COLORS.inkDim, { fontStyle: 'bold' })));
  return g;
}

export class ProfileWindow {
  /** scene: UIScene; gs: the village being played (rewards are claimed into it); onClose: called after. */
  /** news: what was new when it opened (profileNews.js), shown with NEW! tags. */
  constructor(scene, { session, gs, news = null, onClose = null }) {
    this.scene = scene;
    this.session = session;
    this.gs = gs;
    this.news = news || { newAchievements: [], newLeague: null };
    this.rank = 'loading';
    this.modal = new Modal(scene, { width: W, height: H, title: 'Profile', header: 56, onClose });
    this.render();
    this.loadRank();
  }

  /** Your leaderboard rank (from the server; the board lists the top players plus you). */
  async loadRank() {
    if (this.session.offline) {
      // The offline mirror has no server verification fields.
      this.rank = 'error'; this.render(); return;
    } // shown as "Offline"
    try {
      await this.session.sendOutbox(); // your newest furthest wave first
      const rows = await this.session.backend.leaderboard(10);
      const me = rows.find((r) => r.isMe);
      this.rank = me ? me.rank : null;
      this.village = rows.find(r => r.baseId && r.baseId === this.session.activeId);
      if (!this.village && this.session.activeId && this.session.backend.playerProfile && (!rows.length || rows.some(r => r.overdrivePower != null))) {
        const profile = await this.session.backend.playerProfile(this.session.user.username).catch(() => null);
        this.village = profile?.bases?.find(b => b.id === this.session.activeId);
      }
    } catch {
      this.rank = 'error';
    }
    this.render();
  }

  render() {
    const m = this.modal, s = this.scene, ses = this.session;
    if (!m.frame) return;
    m.clear();
    const stats = ses.stats;
    const best = stats.bestWave || 0;
    const league = leagueFor(best), next = nextLeague(best);
    const left = m.x + 24, inner = W - 48;

    // ---- who you are + league ----
    let y = m.y + 72;
    card(s, m, left, y, inner, 136, '');
    const bx = left + 70, by = y + 68;
    if (league && s.textures.exists(league.texture)) {
      const img = m.add(s.add.image(bx, by, league.texture));
      fitIcon(img, leagueBadgeSize(league, 108));
    } else {
      const g = m.add(s.add.graphics());
      g.fillStyle(COLORS.frame, 1).fillCircle(bx, by, 46);
      g.fillStyle(0xb9b1a2, 1).fillCircle(bx, by, 43);
      m.add(s.add.text(bx, by, '?', textStyle(40)).setOrigin(0.5));
    }
    const tx = left + 140;
    // Top right (v0.20, Brady: less wordy, with icons): the account's Prestige badge and level, and this village's
    // Overdrive Power on its icon in a crackling blue ring; the small i button explains both (infoDialog).
    const right = left + inner - 20, prestige = ses.prestigeLevel(this.gs);
    const iconX = right - 222, valX = iconX + 28, odX = right - 112;
    const pIcon = fitIcon(m.add(s.add.image(iconX, y + 30, ensurePrestigeTexture(s, Math.max(1, prestige)))), 40);
    if (!prestige) pIcon.setAlpha(0.35);
    m.add(s.add.text(valX, y + 10, `${prestige}/${CONFIG.prestige.max}`, textStyle(22, prestige ? COLORS.textGold : COLORS.textDim)));
    m.add(s.add.text(valX, y + 37, prestige ? `Prestige +${prestigeBonusPct(prestige)}%` : 'Prestige', bodyStyle(12, prestige ? COLORS.inkAccent : COLORS.inkDim, { fontStyle: 'bold' })));
    if (this.village?.overdrivePower != null) {
      const odY = y + 30;
      addElectricRing(s, m, odX, odY, 19);
      fitIcon(m.add(s.add.image(odX, odY, TEX.overdrive)), 30);
      const v = m.add(s.add.text(odX + 28, odY - 20, formatGold(this.village.overdrivePower), textStyle(22, COLORS.text)));
      m.add(s.add.text(odX + 28, odY + 7, 'Overdrive', bodyStyle(12, COLORS.inkDim, { fontStyle: 'bold' })));
      if (this.village.finaleBeaten) fitIcon(m.add(s.add.image(v.x + v.width + 14, odY - 8, 'ui_final_siege_trophy')), 20);
    }
    m.add(new Button(s, right - 4, y + 24, 30, 30, 'i', () => infoDialog(s, { title: 'Prestige and Overdrive', rows: [
      { icon: prestigeIconKey(Math.max(1, prestige)), title: `Prestige ${prestige}/${CONFIG.prestige.max}`,
        text: `Each village that beats wave ${CONFIG.rules.finale.wave} adds one. Each one gives all your villages +${CONFIG.prestige.pctPerLevel}% Bitcoin and Shakes.` },
      { icon: TEX.overdrive, title: 'Overdrive Power',
        text: `Beat wave ${CONFIG.rules.finale.wave} to open Overdrive in the RV Lab. Your power is all of this village's Overdrive levels added up.` },
      { icon: 'ui_final_siege_trophy', title: 'Siege trophy', text: `This village beat the Final Siege at wave ${CONFIG.rules.finale.wave}.` }
    ] }), { fontSize: 18, radius: 15, color: COLORS.buttonBlue }));
    fitOrTrim(m.add(s.add.text(tx, y + 16, ses.user.username, textStyle(30))), iconX - 30 - tx); // (clear of Prestige)
    const lt = m.add(s.add.text(tx, y + 54, league ? `${league.name} League` : 'No league yet', textStyle(19, league ? COLORS.textGold : COLORS.textDim)));
    if (this.news.newLeague) this.newTag(lt.x + lt.width + 10, lt.y, 'NEW!');
    m.add(s.add.text(tx, y + 82, `Furthest wave survived: ${best}`, bodyStyle(16, COLORS.ink)));
    // Progress to the next league.
    const barX = tx, barY = y + 108, barW = left + inner - 24 - tx, barH = 16;
    const from = league ? league.minWave : 0;
    const frac = next ? Math.max(0, Math.min(1, (best - from) / (next.minWave - from))) : 1;
    const g = m.add(s.add.graphics());
    g.fillStyle(COLORS.frame, 1).fillRoundedRect(barX, barY, barW, barH, barH / 2);
    g.fillStyle(0x2c261f, 1).fillRoundedRect(barX + 2, barY + 2, barW - 4, barH - 4, (barH - 4) / 2);
    if (frac > 0) g.fillStyle(0xffc83a, 1).fillRoundedRect(barX + 2, barY + 2, Math.max(barH - 4, (barW - 4) * frac), barH - 4, (barH - 4) / 2);
    const label = next
      ? `${next.minWave - best} wave${next.minWave - best === 1 ? '' : 's'} to ${next.name}` // (v0.20: shorter)
      : `Top league reached! ${LEAGUES.length} of ${LEAGUES.length}`;
    m.add(s.add.text(barX + barW, y + 82, label, bodyStyle(14, COLORS.inkAccent, { fontStyle: 'bold' })).setOrigin(1, 0));

    // ---- rank + achievements ----
    y += 150;
    const half = (inner - 16) / 2;
    card(s, m, left, y, half, 100, 'Leaderboard rank');
    if (this.rank === 'loading') {
      // v0.24: a skeleton where the rank will go, not "Loading…" (Skeleton.js).
      addSkeleton(s, (o) => m.add(o), [{ x: left + 16, y: y + 42, w: 92, h: 30 }, { x: left + 16, y: y + 78, w: 140, h: 10 }]);
    } else {
      const rankText = this.rank === 'error' ? (this.session.offline ? 'Offline' : 'Unavailable') : this.rank ? `#${this.rank}` : 'Unranked'; // (online but the server didn't answer: not "Offline")
      m.add(s.add.text(left + 16, y + 38, rankText, textStyle(this.rank > 0 ? 34 : 22, this.rank > 0 ? COLORS.textGold : COLORS.textDim)));
    }
    if (!this.rank && this.rank !== 'loading' && this.rank !== 'error') m.add(s.add.text(left + 16, y + 72, 'Survive a wave to rank', bodyStyle(13, COLORS.inkDim)));
    if (this.gs) m.add(new Button(s, left + half - 82, y + 62, 140, 46, 'Leaderboard', () => this.openLeaderboard(), { color: COLORS.buttonBlue, fontSize: 17, radius: 10 }));

    const ax = left + half + 16;
    card(s, m, ax, y, half, 100, 'Village achievements');
    const earned = ses.earnedIds().size, unclaimed = ses.unclaimed().length;
    const count = m.add(s.add.text(ax + 16, y + 36, `${earned} / ${ACHIEVEMENTS.length}`, textStyle(30, COLORS.textGold)));
    const fresh = this.news.newAchievements.length;
    if (fresh) this.newTag(count.x + count.width + 10, count.y + 6, `${fresh} NEW!`);
    const toClaim = this.gs ? `${unclaimed} reward${unclaimed === 1 ? '' : 's'} to claim!` : `${unclaimed} to claim in the village`;
    m.add(s.add.text(ax + 16, y + 72, unclaimed ? toClaim : 'All rewards claimed', bodyStyle(13, unclaimed ? COLORS.inkAccent : COLORS.inkDim, { fontStyle: 'bold' })));
    const achBtn = m.add(new Button(s, ax + half - 82, y + 62, 140, 46, 'Open', () => this.openAchievements(), { color: COLORS.buttonGood, fontSize: 17, radius: 10 }));
    if (unclaimed) {
      const rx = achBtn.x + 70 - 6, ry = achBtn.y - 23 + 2;
      drawBadge(m.add(s.add.graphics()), rx, ry, 12);
      m.add(s.add.text(rx, ry - 1, String(unclaimed), textStyle(14)).setOrigin(0.5));
    }

    // ---- every league, lined out ----
    card(s, m, left, m.y + LEAGUES_TOP, inner, LEAGUES_H, 'Leagues by furthest wave');
    addLeagueStairs(s, (o) => m.add(o), { x: left + 14, y: m.y + LEAGUES_TOP + 34, w: inner - 28, h: LEAGUES_H - 44, best });

    // ---- lifetime stats ----
    y = m.y + STATS_TOP;
    const statH = STAT_ROW, pg = pageOf(STATS, STAT_COLS * STAT_ROWS, this.statPage || 0);
    this.statPage = pg.page;
    card(s, m, left, y, inner, STATS_HEAD + STAT_ROWS * statH, 'Lifetime stats, all villages');
    if (pg.pages > 1) {
      m.add(addPager(s, { x: left + inner - 80, y: y + 20, spread: 46, w: 34, h: 28, size: 15, page: pg.page, pages: pg.pages,
        onPage: (n) => { this.statPage = n; this.render(); } }));
    }
    pg.items.forEach(([name, get], i) => {
      const { col, row } = gridSlot(i, STAT_COLS);
      const sx = left + 16 + col * (inner / STAT_COLS), sy = y + 40 + row * statH, sw = inner / STAT_COLS - 32;
      m.add(s.add.text(sx, sy, name, bodyStyle(15, COLORS.inkDim)));
      m.add(s.add.text(sx + sw, sy, formatGold(get(stats) || 0), bodyStyle(16, COLORS.ink, { fontStyle: 'bold' })).setOrigin(1, 0));
    });
  }

  /**
   * A red "NEW!" tag at (x, y). drawTag makes its label before its background, so it's built inside its own
   * container (which keeps the label on top) and the container goes in the window.
   */
  newTag(x, y, text) {
    const c = this.scene.add.container(0, 0);
    drawTag(this.scene, c, x, y, text, COLORS.badge, textStyle(13));
    this.modal.add(c);
  }

  openAchievements() {
    // Rewards are claimed into this village (not during a wave); the profile refreshes after.
    new AchievementsWindow(this.scene, { session: this.session, gs: this.gs, onClose: () => { this.render(); this.onAchievementsClosed?.(); } });
  }

  openLeaderboard() {
    new LeaderboardWindow(this.scene, {
      session: this.session,
      onOpenPlayer: (username, focusBaseId) => new PlayerCardWindow(this.scene, { session: this.session, username, focusBaseId }),
      onClose: () => { this.rank = 'loading'; this.render(); this.loadRank(); }
    });
  }
}
