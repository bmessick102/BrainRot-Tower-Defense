// Leaderboard: the top villages by furthest wave survived (v0.8: one row per village, so a player can have several;
// each row shows the player's name with the village's name small under it), each
// with their league badge (src/logic/leagues.js), your own row highlighted, and added at the bottom if
// you're not in the top list. The footer shows your league and what the next one takes. v0.7: click a row for that
// player's card (PlayerCardWindow); so does its green Profile button (v0.8.0; visiting their villages is on the card). Medals are graded
// (gold biggest, bronze smallest) and ranks 4+ sit on a dark rank badge so the numbers stand out.
// v0.8.3: paged, LEADERBOARD_PAGE villages at a time (the server sends one page: paging.js); the arrows beside the
// subtitle step through the pages, and your own best village shows under the list when it isn't on the page.
import { Modal } from './Modal.js';
import { Button } from './Button.js';
import { playClick } from '../audio.js';
import { COLORS, bodyStyle, textStyle } from '../theme.js';
import { leagueFor, nextLeague, leagueBadgeSize } from '../logic/leagues.js';
import { fitIcon, fitWidth, drawCard, drawHeaderBand, drawTray } from './uiDraw.js';
import { profileButton, VISIT_W } from './PlayerCardWindow.js';
import { LEADERBOARD_PAGE } from '../net/paging.js';
import { animateDots } from './waitingDots.js';
import { addSkeleton } from './Skeleton.js';

const W = 640, H = 640, TOP = 40, TOP_N = LEADERBOARD_PAGE, ROW_H = 38, ROW_GAP = 2;
const MEDALS = [0xffc83a, 0xc9d1da, 0xd08a4a];
const HEAD_COLOR = 0x8e5bd6; // the column header band: the title screen's purple Leaderboard button
// Medal sizes by rank: gold is a touch bigger than silver, and bronze a touch smaller, so the podium reads in order.
const MEDAL_SIZE = [36, 34, 32];
// Rank badge for ranks 4+: a small dark pill with the number on it (your own row uses the orange button colour).
const BADGE_W = 34, BADGE_H = 26;

export class LeaderboardWindow {
  constructor(scene, { session, onClose = null, onOpenPlayer = null }) {
    this.scene = scene;
    this.session = session;
    this.onOpenPlayer = onOpenPlayer;
    this.page = 0;
    this.loading = false;
    this.sent = false;     // your newest best wave goes up once, before the first page
    this.lastPage = null;  // the page on screen (kept while the next one loads)
    this.modal = new Modal(scene, { width: W, height: H, title: 'Leaderboard', y: TOP, onClose });
    this.load();
  }

  /** Load page `page` (0 = the top). Presses while a page is loading are ignored. */
  async load(page = this.page) {
    // Offline, nothing is sent: your waves reach the board when you log in again.
    if (this.session.offline) { this.show('You’re playing offline.\nThe leaderboard needs a connection: your progress is sent when you log in again.'); return; }
    if (this.loading || page < 0) return;
    this.loading = true;
    if (!this.lastPage) this.skeleton(); // (v0.24: content-shaped blocks, not "Loading…")
    let emptyPage = false;
    try {
      if (!this.sent) { await this.session.sendOutbox(); this.sent = true; } // your newest best wave first
      const res = await this.session.backend.leaderboardPage(page * TOP_N, TOP_N);
      if (page > 0 && !res.rows.length) emptyPage = true; // the board got shorter since: step back
      else {
        this.page = page;
        this.lastPage = res;
        this.render(res);
      }
    } catch (e) {
      this.lastPage = null;
      this.show(e.message || 'Couldn’t load the leaderboard.', true);
    } finally {
      this.loading = false;
    }
    if (emptyPage) this.load(page - 1);
  }

  /** v0.24: while the first page loads, the board's shape in grey: its header band and a card per row (Skeleton.js). */
  skeleton() {
    const m = this.modal, s = this.scene;
    if (!m.frame) return;
    m.clear();
    const left = m.x + 28, w = W - 56, hy = m.y + 120;
    drawHeaderBand(m.add(s.add.graphics()), left, hy - 14, w, 28, HEAD_COLOR);
    const g = m.add(s.add.graphics()), shapes = [];
    const rows = Math.min(TOP_N, Math.floor((H - 200) / (ROW_H + ROW_GAP)));
    for (let i = 0; i < rows; i++) {
      const y = m.y + 140 + i * (ROW_H + ROW_GAP);
      drawCard(g, left, y, w, ROW_H, { stripe: 0xb9b1a2, radius: 9 });
      shapes.push({ x: left + 22, y: y + 9, w: 24, h: 20, r: 10 }, { x: left + 78, y: y + 12, w: 150 + (i * 47) % 120, h: 14 },
        { x: left + w - 250, y: y + 12, w: 60, h: 14 }, { x: left + w - 130, y: y + 12, w: 44, h: 14 });
    }
    addSkeleton(s, (o) => m.add(o), shapes);
  }

  /** A status message in the middle (with Retry for errors). */
  show(text, error = false) {
    const m = this.modal, s = this.scene;
    if (!m.frame) return;
    m.clear();
    m.add(animateDots(s, s.add.text(m.cx, m.y + H / 2 - 20, text, bodyStyle(20, error ? COLORS.inkBad : COLORS.inkDim, { align: 'center', wordWrap: { width: W - 80 } })).setOrigin(0.5))); // ("Loading…" animates)
    if (error) m.add(new Button(s, m.cx, m.y + H / 2 + 50, 200, 52, 'Retry', () => this.load(), { color: COLORS.buttonBlue, fontSize: 21 }));
  }

  render({ rows: top, mine, hasMore }) {
    const m = this.modal, s = this.scene;
    if (!m.frame) return;
    m.clear();
    const first = this.page * TOP_N + 1;
    const range = top.length ? `  ·  places ${first}-${first + top.length - 1}` : '';
    fitWidth(m.add(s.add.text(m.cx, m.y + 84, `Furthest wave survived, by village${range}`, bodyStyle(18, COLORS.inkDim)).setOrigin(0.5)), W - 150);
    // Page arrows either side of the subtitle (greyed out at either end).
    const prevBtn = m.add(new Button(s, m.x + 46, m.y + 84, 44, 36, '', () => this.load(this.page - 1), { color: COLORS.buttonBlue, icon: 'left', radius: 9 }));
    const nextBtn = m.add(new Button(s, m.x + W - 46, m.y + 84, 44, 36, '', () => this.load(this.page + 1), { color: COLORS.buttonBlue, icon: 'right', radius: 9 }));
    prevBtn.setEnabled(this.page > 0);
    nextBtn.setEnabled(!!hasMore);
    const left = m.x + 28, w = W - 56;
    const cols = { rank: left + 34, badge: left + 82, name: left + 110, hall: left + w - 220, wave: left + w - 110 };
    const hasPower = [...top, mine].some(r => r?.overdrivePower != null);
    if (hasPower) { cols.hall = left + w - 282; cols.power = left + w - 190; }
    // v0.19.7 (Brady: the RV Lab / Fuel Station look): the column names on a glossy header band, each village on a
    // light card, the league line in the recessed tray at the bottom.
    const hy = m.y + 120;
    drawHeaderBand(m.add(s.add.graphics()), left, hy - 14, w, 28, HEAD_COLOR);
    m.add(s.add.text(cols.rank, hy, 'Rank', textStyle(14)).setOrigin(0.5));
    m.add(s.add.text(cols.name, hy, 'Player · Village', textStyle(14)).setOrigin(0, 0.5));
    m.add(s.add.text(cols.hall, hy, 'Village Hall', textStyle(14)).setOrigin(0.5));
    if (hasPower) m.add(s.add.text(cols.power, hy, 'Overdrive Power', textStyle(13)).setOrigin(0.5));
    m.add(s.add.text(cols.wave, hy, 'Wave', textStyle(14)).setOrigin(0.5));

    let y = m.y + 140;
    if (!top.length && this.page === 0) {
      m.add(s.add.text(m.cx, y + 160, 'Nobody is on the board yet.\nSurvive a wave to be the first!', bodyStyle(20, COLORS.inkDim, { align: 'center', lineSpacing: 8 })).setOrigin(0.5));
    }
    for (const r of top) { this.row(r, left, y, w, cols); y += ROW_H + ROW_GAP; }
    if (mine) {
      m.add(s.add.text(m.cx, y + 5, '· · ·', bodyStyle(18, COLORS.inkDim)).setOrigin(0.5));
      this.row(mine, left, y + 16, w, cols);
    }
    // Footer: your league, and the wave the next one needs.
    const me = this.session.stats.bestWave, myLeague = leagueFor(me), next = nextLeague(me);
    const parts = [];
    if (myLeague) parts.push(`Your league: ${myLeague.name}`);
    if (next) parts.push(`${next.name} at wave ${next.minWave}`);
    else if (myLeague) parts.push('the top league!');
    const foot = me > 0 ? parts.join('  ·  ') : `Survive a wave to join the board in ${next.name} league`;
    const fy = m.y + H - 26;
    drawTray(m.add(s.add.graphics()), left, fy - 18, w, 38);
    const ft = m.add(s.add.text(m.cx, fy, foot, bodyStyle(17, COLORS.inkDim)).setOrigin(0.5));
    if (myLeague && s.textures.exists(myLeague.texture)) {
      const img = m.add(s.add.image(ft.x - ft.width / 2 - 22, fy, myLeague.texture));
      fitIcon(img, 34);
    }
  }

  row(r, x, y, w, cols) {
    const m = this.modal, s = this.scene;
    const g = m.add(s.add.graphics());
    drawCard(g, x, y, w, ROW_H, { stripe: r.isMe ? COLORS.button : r.rank <= 3 ? MEDALS[r.rank - 1] : 0xb9b1a2, selected: r.isMe,
      face: r.isMe ? 0xfff1c4 : 0xfffaf0, radius: 9 });
    const cy = y + ROW_H / 2;
    if (r.rank <= 3 && s.textures.exists(`ui_medal_${r.rank}`)) {
      fitIcon(m.add(s.add.image(cols.rank, cy, `ui_medal_${r.rank}`)), MEDAL_SIZE[r.rank - 1]); // v0.7: the gold / silver / bronze medal
    } else if (r.rank <= 3) {
      g.fillStyle(COLORS.frame, 1).fillCircle(cols.rank, cy + 1, 15);
      g.fillStyle(MEDALS[r.rank - 1], 1).fillCircle(cols.rank, cy, 13);
      m.add(s.add.text(cols.rank, cy, String(r.rank), textStyle(16)).setOrigin(0.5));
    } else {
      // A dark pill with a lighter face on top, so the white number reads clearly against the stone row.
      // Your own row gets the orange button colour instead, so it pops out of the list.
      const base = r.isMe ? COLORS.button : 0x4a4f5a, face = r.isMe ? 0xffc45c : 0x5d6370;
      const bx = cols.rank - BADGE_W / 2, by = cy - BADGE_H / 2;
      g.fillStyle(COLORS.frame, 1).fillRoundedRect(bx, by, BADGE_W, BADGE_H, 8);
      g.fillStyle(base, 1).fillRoundedRect(bx + 2, by + 2, BADGE_W - 4, BADGE_H - 4, 6);
      g.fillStyle(face, 1).fillRoundedRect(bx + 4, by + 3, BADGE_W - 8, 8, 4);
      m.add(s.add.text(cols.rank, cy, String(r.rank), textStyle(17, '#ffffff')).setOrigin(0.5));
    }
    const wave = r.bestWave; // the server only counts waves it has verified, so a village can be a little behind after a long offline stretch
    const league = leagueFor(wave);
    if (league && s.textures.exists(league.texture)) {
      const img = m.add(s.add.image(cols.badge, cy, league.texture));
      fitIcon(img, leagueBadgeSize(league, 36)); // v0.7.1: bigger for higher leagues, like the medals
    }
    // The player's name, with the village's name small under it (hidden villages and the old one-per-player board have none).
    const hasVillage = !!r.villageName, maxW = cols.hall - cols.name - 40;
    const name = m.add(s.add.text(cols.name, hasVillage ? cy - 7 : cy, r.username, bodyStyle(hasVillage ? 16 : 18)).setOrigin(0, 0.5));
    fitWidth(name, maxW - (r.isMe ? 44 : 0));
    if (r.isMe) m.add(s.add.text(cols.name + name.displayWidth + 6, name.y, '(you)', bodyStyle(13, COLORS.inkAccent)).setOrigin(0, 0.5));
    if (hasVillage) fitWidth(m.add(s.add.text(cols.name, cy + 9, r.villageName, bodyStyle(12, COLORS.inkDim)).setOrigin(0, 0.5)), maxW);
    m.add(s.add.text(cols.hall, cy, String(r.bestTownHall || '-'), bodyStyle(18, COLORS.ink)).setOrigin(0.5));
    if (cols.power && r.overdrivePower != null) {
      if (r.finaleBeaten) fitIcon(m.add(s.add.image(cols.power - 27, cy, 'ui_final_siege_trophy')), 25);
      fitWidth(m.add(s.add.text(cols.power + 9, cy, String(r.overdrivePower), bodyStyle(16, COLORS.ink)).setOrigin(0.5)), 44);
    }
    m.add(s.add.text(cols.wave, cy, String(wave), textStyle(22, COLORS.textGold)).setOrigin(0.5));
    // The row opens the player's card, and so does its Profile button.
    if (this.onOpenPlayer) {
      const zone = m.add(s.add.zone(x, y, w - VISIT_W - 12, ROW_H).setOrigin(0).setInteractive({ useHandCursor: true }));
      zone.on('pointerup', () => { playClick(s); this.onOpenPlayer(r.username, r.baseId); }); // (on that village: its rank and numbers)
    }
    if (this.onOpenPlayer) m.add(profileButton(s, x + w - 6, cy, 30, () => this.onOpenPlayer(r.username, r.baseId)));
  }

  close() { this.modal.close(); }
}
