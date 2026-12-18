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
import { drawBadge, drawTag, drawCard, drawBandCard, drawHeaderBand, drawLabelPill, drawShowcaseCard, BAND_H, fitIcon, fitWidth, fitOrTrim } from './uiDraw.js';
import { addLeagueTrack, addLeagueProgress, LEAGUE_GLOW } from './LeagueRow.js';
import { addSkeleton } from './Skeleton.js';
import { COLORS, bodyStyle, textStyle, shade } from '../theme.js';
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
const LEAGUES_TOP = 336, LEAGUES_H = 190; // (v0.24: the league staircase, taller; the cards above it a little shorter)
const STATS_TOP = LEAGUES_TOP + LEAGUES_H + 12, STAT_ROW = 28, STATS_HEAD = 50, BOTTOM_PAD = 18, STAT_COLS = 3;
// v0.19.8: at most STAT_PAGE_ROWS rows show (the window stays on screen); more stats than that page in the card.
const STAT_PAGE_ROWS = 3, STAT_ROWS = Math.min(STAT_PAGE_ROWS, gridRows(STATS.length, STAT_COLS));
const H = STATS_TOP + STATS_HEAD + STAT_ROWS * STAT_ROW + BOTTOM_PAD;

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
    const left = m.x + 24, inner = W - 48, right = left + inner;
    // v0.24 (Brady: like the RV Lab and building windows): band cards, the league badge on a showcase tile, progress
    // as steps, the stats as fact rows.
    const band = (x, y, w, h, title, color) => {
      const top = drawBandCard(m.add(s.add.graphics()), x, y, w, h, color);
      if (title) fitWidth(m.add(s.add.text(x + 16, y + 4 + BAND_H / 2, title, textStyle(16)).setOrigin(0, 0.5)), w - 40);
      return top;
    };

    // ---- who you are + league ----
    let y = m.y + 72;
    const g0 = m.add(s.add.graphics());
    drawCard(g0, left, y, inner, 140, { radius: 12, frameAlpha: 0.4 });
    const tile = { x: left + 10, y: y + 10, w: 120, h: 120 };
    drawShowcaseCard(g0, tile.x, tile.y, tile.w, tile.h, { tileY: tile.y + tile.h - 26, locked: !league });
    if (league && s.textures.exists(league.texture)) {
      fitIcon(m.add(s.add.image(tile.x + tile.w / 2, tile.y + tile.h / 2 - 6, league.texture)), leagueBadgeSize(league, 92));
    } else m.add(s.add.text(tile.x + tile.w / 2, tile.y + tile.h / 2 - 6, '?', textStyle(44)).setOrigin(0.5));
    const tx = tile.x + tile.w + 14, bandW = right - 8 - tx;
    drawHeaderBand(g0, tx, y + 8, bandW, 38, league ? shade(LEAGUE_GLOW[league.key] ?? COLORS.header, 0.72) : COLORS.header);
    // On the band: your name, then Prestige and this village's Overdrive Power as cream pills, and the i button.
    const iX = right - 30;
    m.add(new Button(s, iX, y + 27, 28, 28, 'i', () => this.openInfo(), { fontSize: 17, radius: 14, color: COLORS.buttonBlue }));
    let px = iX - 22;
    const pill = (icon, value, ring) => {
      const v = s.add.text(0, y + 27, value, textStyle(15)).setOrigin(1, 0.5);
      const w = v.width + 40;
      px -= w;
      drawLabelPill(g0, px, y + 14, w, 26, 0x000000, { rimAlpha: 0.6 });
      if (ring) addElectricRing(s, m, px + 15, y + 27, 11);
      fitIcon(m.add(s.add.image(px + 15, y + 27, icon)), 22);
      m.add(v.setX(px + w - 9));
      px -= 6;
    };
    if (this.village?.overdrivePower != null) pill(TEX.overdrive, formatGold(this.village.overdrivePower), true);
    const prestige = ses.prestigeLevel(this.gs);
    pill(ensurePrestigeTexture(s, Math.max(1, prestige)), `${prestige}/${CONFIG.prestige.max}`, false);
    fitOrTrim(m.add(s.add.text(tx + 14, y + 27, ses.user.username, textStyle(24)).setOrigin(0, 0.5)), px - tx - 20);
    // Under it: the league and the furthest wave, then the progress as steps (a block per league).
    const lt = m.add(s.add.text(tx + 4, y + 52, league ? `${league.name} League` : 'No league yet', textStyle(17, league ? COLORS.textGold : COLORS.textDim)));
    if (this.news.newLeague) this.newTag(lt.x + lt.width + 10, lt.y, 'NEW!');
    m.add(s.add.text(right - 12, y + 54, `Furthest wave ${best}`, bodyStyle(14, COLORS.inkAccent, { fontStyle: 'bold' })).setOrigin(1, 0));
    // How far you are through your league (v0.24.1: one bar, its first wave to the next league's).
    addLeagueProgress(s, (o) => m.add(o), { x: tx + 4, y: y + 90, w: right - 12 - (tx + 4), best, h: 18 });

    // ---- rank + achievements ----
    y += 152;
    const half = (inner - 16) / 2;
    let cy = band(left, y, half, 100, 'Leaderboard rank', 0x8e5bd6);
    if (this.rank === 'loading') {
      addSkeleton(s, (o) => m.add(o), [{ x: left + 16, y: cy + 4, w: 92, h: 28 }, { x: left + 16, y: cy + 38, w: 120, h: 10 }]); // (v0.24: not "Loading…")
    } else {
      const rankText = this.rank === 'error' ? (this.session.offline ? 'Offline' : 'Unavailable') : this.rank ? `#${this.rank}` : 'Unranked'; // (online but the server didn't answer: not "Offline")
      m.add(s.add.text(left + 16, cy + 12, rankText, textStyle(this.rank > 0 ? 32 : 22, this.rank > 0 ? COLORS.textGold : COLORS.textDim)).setOrigin(0, 0.5));
      if (!this.rank && this.rank !== 'error') m.add(s.add.text(left + 16, cy + 33, 'Survive a wave to rank', bodyStyle(13, COLORS.inkDim, { fontStyle: 'bold' })));
    }
    if (this.gs) m.add(new Button(s, left + half - 80, cy + 20, 136, 42, 'Leaderboard', () => this.openLeaderboard(), { color: COLORS.buttonBlue, fontSize: 16, radius: 10 }));

    const ax = left + half + 16;
    cy = band(ax, y, half, 100, 'Village achievements', 0xc98d12);
    const earned = ses.earnedIds().size, unclaimed = ses.unclaimed().length;
    const count = m.add(s.add.text(ax + 16, cy + 12, `${earned} / ${ACHIEVEMENTS.length}`, textStyle(28, COLORS.textGold)).setOrigin(0, 0.5));
    const fresh = this.news.newAchievements.length;
    if (fresh) this.newTag(count.x + count.width + 10, count.y - 10, `${fresh} NEW!`);
    const toClaim = this.gs ? `${unclaimed} reward${unclaimed === 1 ? '' : 's'} to claim!` : `${unclaimed} to claim in the village`;
    m.add(s.add.text(ax + 16, cy + 30, unclaimed ? toClaim : 'All rewards claimed', bodyStyle(13, unclaimed ? COLORS.inkAccent : COLORS.inkDim, { fontStyle: 'bold' })));
    const achBtn = m.add(new Button(s, ax + half - 80, cy + 20, 136, 42, 'Open', () => this.openAchievements(), { color: COLORS.buttonGood, fontSize: 17, radius: 10 }));
    if (unclaimed) {
      const rx = achBtn.x + 68 - 6, ry = achBtn.y - 21 + 2;
      drawBadge(m.add(s.add.graphics()), rx, ry, 12);
      m.add(s.add.text(rx, ry - 1, String(unclaimed), textStyle(14)).setOrigin(0.5));
    }

    // ---- every league, as the ladder ----
    cy = band(left, m.y + LEAGUES_TOP, inner, LEAGUES_H, 'Leagues by furthest wave', COLORS.header);
    addLeagueTrack(s, (o) => m.add(o), { x: left + 14, y: cy - 6, w: inner - 28, h: m.y + LEAGUES_TOP + LEAGUES_H - 8 - (cy - 6), best });

    // ---- lifetime stats, as fact rows ----
    y = m.y + STATS_TOP;
    const statH = STAT_ROW, pg = pageOf(STATS, STAT_COLS * STAT_ROWS, this.statPage || 0);
    this.statPage = pg.page;
    cy = band(left, y, inner, STATS_HEAD + STAT_ROWS * statH, 'Lifetime stats, all villages', 0x2f7d6d);
    if (pg.pages > 1) {
      m.add(addPager(s, { x: left + inner - 80, y: y + 4 + BAND_H / 2, spread: 46, w: 34, h: 24, size: 14, page: pg.page, pages: pg.pages,
        onPage: (n) => { this.statPage = n; this.render(); } }));
    }
    const gl = m.add(s.add.graphics());
    pg.items.forEach(([name, get], i) => {
      const { col, row } = gridSlot(i, STAT_COLS);
      const sx = left + 16 + col * (inner / STAT_COLS), sy = cy - 4 + row * statH, sw = inner / STAT_COLS - 32;
      fitWidth(m.add(s.add.text(sx, sy + statH / 2, `${name}:`, bodyStyle(14.5, '#2d5f9a', { fontStyle: 'bold' })).setOrigin(0, 0.5)), sw - 70);
      m.add(s.add.text(sx + sw, sy + statH / 2, formatGold(get(stats) || 0), bodyStyle(15, COLORS.ink, { fontStyle: 'bold' })).setOrigin(1, 0.5));
      gl.fillStyle(COLORS.frame, 0.12).fillRect(sx, sy + statH - 2, sw, 2);
    });
  }

  /** Prestige and Overdrive, explained (the i button on the name band). */
  openInfo() {
    const s = this.scene, prestige = this.session.prestigeLevel(this.gs);
    infoDialog(s, { title: 'Prestige and Overdrive', rows: [
      { icon: prestigeIconKey(Math.max(1, prestige)), title: `Prestige ${prestige}/${CONFIG.prestige.max}`,
        text: `Each village that beats wave ${CONFIG.rules.finale.wave} adds one. Each one gives all your villages +${CONFIG.prestige.pctPerLevel}% Bitcoin and Shakes.` },
      { icon: TEX.overdrive, title: 'Overdrive Power',
        text: `Beat wave ${CONFIG.rules.finale.wave} to open Overdrive in the RV Lab. Your power is all of this village's Overdrive levels added up.` },
      { icon: 'ui_final_siege_trophy', title: 'Siege trophy', text: `This village beat the Final Siege at wave ${CONFIG.rules.finale.wave}.` }
    ] });
  }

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
