// Title: the main menu, a hub (v0.21): a big PLAY in the middle of a row of round buttons, the village it plays on a
// banner above it, a column of round buttons on the left, the profile card top-left, What's New top-right.
// Logged in (the usual way): PLAY plays your current village (or makes your first one); the row has Villages (pick,
// make, delete), Leaderboard, How to Play, Profile; the column Settings, Achievements, Find Players; Log Out sits
// under the card. Offline (no server set up): PLAY continues the browser's save or starts fresh, How to Play and
// Settings either side, New Game (only with a save; asks before overwriting) on the left.
// Playing offline as an account (the server couldn't be reached; session.offline): the logged-in layout, on
// that account's device copies, with a Reconnect button and a note that progress is sent at the next login.
import Phaser from 'phaser';
import { loadGame, deleteGame, isNewerSave, readKey, SAVE_KEYS } from '../logic/save.js';
import { getStorage } from '../state/GameState.js';
import { Button } from '../objects/Button.js';
import { addFullscreenButton } from '../objects/FullscreenButton.js';
import { MUSIC, SFX } from '../assetKeys.js';
import { IMAGE_FILES } from '../assetManifest.js';
import { playMusic, playSfx } from '../audio.js';
import { drawHudPill, drawRibbon, fitIcon, fitOrTrim } from '../objects/uiDraw.js';
import { addRoundButton, drawPlayShape, drawSearchShape, drawGearShape } from '../objects/MenuButton.js';
import { rowSlots, columnSlots, leagueProgress } from '../logic/menuLayout.js';
import { AchievementsWindow } from '../objects/AchievementsWindow.js';
import { animateDots } from '../objects/waitingDots.js';
import { defaultVillageName } from '../logic/villageName.js';
import { SettingsWindow } from '../objects/SettingsWindow.js';
import { PatchNotesWindow, patchNotesSeen, markPatchNotesSeen } from '../objects/PatchNotesWindow.js';
import { nightWaveNumber } from '../logic/waves.js';
import { COLORS, bodyStyle, textStyle } from '../theme.js';
import { session } from '../net/account.js';
import { BASE_NAME_MAX } from '../net/session.js';
import { VillagesWindow } from '../objects/VillagesWindow.js';
import { LeaderboardWindow } from '../objects/LeaderboardWindow.js';
import { PlayerCardWindow } from '../objects/PlayerCardWindow.js';
import { PlayerSearchWindow } from '../objects/PlayerSearchWindow.js';
import { ProfileWindow } from '../objects/ProfileWindow.js';
import { profileNews, markProfileSeen } from '../net/profileNews.js';
import { Modal, confirmDialog, promptDialog } from '../objects/Modal.js';
import { leagueFor, leagueBadgeSize } from '../logic/leagues.js';
import { showTitleBackdrop, setBackdropMode, setBackdropCast } from './TitleBackdropScene.js';
import { plazaHeroes } from '../logic/plazaCast.js';
import { takeTakeover } from '../objects/LockOverlay.js';
import { requestImages } from '../assetLoader.js';
import { villageImageKeys } from '../assetPlan.js';
import { VIEW } from '../renderScale.js';

// Opening a village waits at most this long for its building pictures (they stream in: src/assetPlan.js); after
// that it opens anyway, with lower-level pictures standing in until the rest arrive.
const VILLAGE_ART_WAIT_MS = 10000;

// The hub (v0.21): where things sit, in the 1280 x 720 view.
const HUB = {
  playY: 612, playR: 70,          // PLAY, big, in the middle of the bottom row
  rowY: 634, rowR: 44,            // the rest of the row (x: menuLayout rowSlots)
  labelSize: 19,
  bannerY: 508, bannerMaxW: 560,  // the village's banner above PLAY
  columnX: 62, columnTop: 232, columnStep: 116, columnR: 36,
  newsY: 40, newsR: 30,           // What's New, top-right beside full screen
  card: { x: 12, y: 10, w: 330, h: 86 }
};

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('TitleScene');
  }

  init(data) {
    this.loggingOut = false;
    this.opening = false;
    this.windowOpen = false;
    // The scene object lives on between visits: forget the windows of the last time it was open (leaving to
    // visit a village from the leaderboard or Find Players never closed them, so closing the player card on the
    // way back thought one was still open and every button stayed locked).
    this.leaderboard = null;
    this.newsButton = null;
    this.search = null;
    this.offline = !!(data && data.offline) || !session.configured; // no server set up: always offline
    this.justLoggedIn = !!(data && data.justLoggedIn);
    this.reopenPlayer = (data && data.reopenPlayer) || null; // back from visiting a village: that player's card again
    this.reopenFrom = (data && data.reopenFrom) || null;     // ...over the window it was opened from ('leaderboard' / 'search')
    this.reopenBase = (data && data.reopenBase) || null;     // ...on the village they visited (marked on the card)
    this.notice = (data && data.notice) || '';
    this.justSelected = !!(data && data.selected); // back from Villages' Select: the banner flashes the new village
    // These are one-time requests. Phaser keeps a scene's last start data when it's started again without any (Quit to
    // Title, How to Play's Back, Game Over), so left in place they replayed: after a visit, every later trip back to the
    // title screen reopened that player's card (v0.9.2 fix). `offline` is a mode and stays.
    if (data) for (const k of ['justLoggedIn', 'reopenPlayer', 'reopenFrom', 'reopenBase', 'notice', 'selected']) delete data[k];
  }

  create() {
    const { width, height } = VIEW;
    // Online play needs a login; offline play (no server set up) uses the browser's own save.
    if (!this.offline && !session.loggedIn) {
      this.scene.start('AuthScene');
      return;
    }
    this.online = !this.offline;
    this.storage = getStorage();
    this.base = this.online ? session.activeBase : null;
    // Logged in with no village open, the storage would fall through to the browser's old save: skip it.
    const save = this.online && !this.base ? { status: 'none', data: null } : loadGame(this.storage);
    this.hasSave = save.status === 'ok';
    // Start fetching this village's building pictures now, so they're in by the time PLAY is pressed.
    if (this.hasSave) requestImages(villageImageKeys(save.data.buildings), { front: true });
    this.settings = null;
    this.windowOpen = false;

    // Background: the animated title picture (its own scene, drawn under this one), with a soft shade toward
    // the bottom behind the buttons.
    showTitleBackdrop(this);
    // The plaza (v0.21): this village's heroes, and the enemies met up to the furthest wave reached.
    const villageWave = this.hasSave ? nightWaveNumber(save.data) : 0;
    setBackdropCast(this, {
      heroes: plazaHeroes(this.hasSave ? save.data.buildings : null),
      wave: Math.max(villageWave, this.online ? session.stats.bestWave || 0 : 0)
    });
    setBackdropMode(this, 'menu');
    const shadeH = 240, steps = 24, shadeG = this.add.graphics();
    for (let i = 0; i < steps; i++) { // whole-pixel strips that never overlap (overlaps show as lines)
      const y0 = Math.round((i * shadeH) / steps), y1 = Math.round(((i + 1) * shadeH) / steps);
      shadeG.fillStyle(0x000000, 0.5 * ((i + 1) / steps) ** 1.6).fillRect(0, height - shadeH + y0, width, y1 - y0);
    }

    // The title picture's logo already shows the game name; without the logo art it's written out.
    if (!IMAGE_FILES.some((f) => f.key === 'title_logo')) {
      this.add.text(width / 2, 80, 'Italian Brainrot\nTower Defense', textStyle(40, COLORS.textGold, { align: 'center' })).setOrigin(0.5);
    }

    // v0.21 (Brady): the menu is a hub. PLAY big in the middle of a row of round buttons along the bottom, the
    // village it plays on a banner above it, a column of round buttons down the left, the profile card top-left,
    // What's New and full screen top-right. Layout numbers: logic/menuLayout.js.
    const caption = this.captionFor(save);
    if (caption) this.buildVillageBanner(caption.text, caption.bad);
    this.buildHub();
    addFullscreenButton(this, width - 36, 34);

    if (this.online) {
      this.buildProfileCard();
      // "Reload here and take over" (LockOverlay.js): straight back into that village, taking it from the other tab.
      const takeover = takeTakeover();
      if (takeover && session.baseById(takeover)) { this.playVillage(session.baseById(takeover)); return; }
      // First login on a device that has a village from before accounts: offer to bring it along.
      if (this.justLoggedIn && !session.bases.length && session.legacyVillage() && !session.legacyDeclined) this.offerImport();
    } else if (session.configured) {
      // Playing this browser's own save because the server couldn't be reached: a way back to the login.
      new Button(this, 94, 36, 160, 48, 'Log In', () => { if (!this.windowOpen) this.scene.start('AuthScene'); }, { color: COLORS.buttonBlue, fontSize: 20, radius: 12 });
    }

    playMusic(this, MUSIC.title);
    if (this.online && this.reopenPlayer && !this.windowOpen) {
      // Back from a visit (v0.8.0): the leaderboard or Find Players again, with the player's card on top, so closing
      // the card lands where the player was.
      if (this.reopenFrom === 'leaderboard') this.openLeaderboard();
      else if (this.reopenFrom === 'search') this.openSearch();
      this.openPlayerCard(this.reopenPlayer, this.reopenBase); // (on the village just visited)
      return;
    }
    // Patch notes, once per version: returning players see what changed; a brand-new player has nothing to compare
    // (their notes are just marked seen).
    if (!patchNotesSeen(this.storage)) {
      const returning = this.hasSave || (this.online && session.bases.length > 0);
      if (returning && !this.windowOpen) this.openPatchNotes();
      else if (!returning) markPatchNotesSeen(this.storage);
    }
  }

  // ---------- the hub (v0.21) ----------
  /** What PLAY does and where: the village's name, wave and hall, or a warning (`bad`). Null: nothing to say. */
  captionFor(save) {
    const bad = save.status === 'invalid';
    if (this.notice) return { text: this.notice, bad: true };
    if (this.online) {
      const b = this.base;
      if (!b) return { text: 'No village yet  ·  Play makes your first one', bad };
      if (this.hasSave) return { text: `${b.name}  ·  Wave ${Math.max(1, nightWaveNumber(save.data))}  ·  Village Hall ${save.data.townHallLevel}`, bad };
      return { text: bad ? `${b.name}  ·  save can’t be read  ·  kept safe` : `${b.name}  ·  new village`, bad };
    }
    if (this.hasSave) return { text: `Continue  ·  Wave ${nightWaveNumber(save.data)}  ·  Village Hall ${save.data.townHallLevel}`, bad };
    return bad ? { text: 'Save can’t be read  ·  kept safe', bad } : null;
  }

  /**
   * The banner above PLAY with the caption on it. Online it is a button too: Villages, to pick another (v0.21). Just
   * back from selecting one, it pops and flashes so the change shows.
   */
  buildVillageBanner(text, bad) {
    const cx = VIEW.width / 2, y = HUB.bannerY;
    const t = this.add.text(cx, y, text, textStyle(20, bad ? COLORS.textBad : COLORS.text)).setOrigin(0.5).setDepth(6);
    fitOrTrim(t, HUB.bannerMaxW);
    const w = Math.min(HUB.bannerMaxW, t.displayWidth) + 56;
    const g = this.add.graphics().setDepth(5);
    drawRibbon(g, 0, -19, w, 36, bad ? 0x6b2a24 : 0x6a3f9e);
    g.setPosition(cx, y);
    if (this.online) {
      const zone = this.add.zone(cx, y + 6, w + 40, 46).setDepth(7).setInteractive({ useHandCursor: true });
      zone.on('pointerover', () => g.setAlpha(0.88));
      zone.on('pointerout', () => g.setAlpha(1));
      zone.on('pointerdown', () => { if (this.windowOpen || this.loggingOut || this.opening) return; playSfx(this, SFX.uiClick); this.openVillages(); });
    }
    if (this.justSelected) {
      const flash = this.add.graphics().setDepth(6).setPosition(cx, y).setBlendMode(Phaser.BlendModes.ADD);
      flash.fillStyle(0xffffff, 0.55).fillRoundedRect(-w / 2, -19, w, 36, 10);
      this.tweens.add({ targets: flash, alpha: 0, duration: 700, ease: 'Quad.easeOut', onComplete: () => flash.destroy() });
      for (const o of [g, t]) {
        const s0 = o.scale;
        o.setScale(s0 * 0.6);
        this.tweens.add({ targets: o, scale: s0, duration: 380, ease: 'Back.easeOut' });
      }
    }
  }

  /** PLAY, the bottom row and the left column, What's New. */
  buildHub() {
    const { width } = VIEW;
    const free = () => !this.windowOpen && !this.loggingOut && !this.opening;
    const round = (x, y, r, fn, o) => addRoundButton(this, x, y, r, () => { if (free()) fn(); }, { enabled: free, ...o });
    const menuIcon = (id, ...more) => [`ui_menu_${id}`, ...more];
    const news = this.online ? profileNews(session) : null;
    const league = this.online ? leagueFor(session.stats.bestWave) : null;
    const B = {
      villages: { label: 'Villages', icons: menuIcon('villages', 'bld_townHall_lv4'), iconFill: 0.82, color: COLORS.button, fn: () => this.openVillages() },
      leaderboard: { label: 'Leaderboard', icons: menuIcon('leaderboard', 'ui_medal_1'), color: 0x8e5bd6, fn: () => this.openLeaderboard() },
      howtoplay: { label: 'How to Play', icons: menuIcon('howtoplay'), glyph: '?', color: COLORS.buttonBlue, fn: () => this.scene.start('HowToPlayScene') },
      profile: { label: 'Profile', icons: menuIcon('profile', league && league.texture, 'ui_hero_crown'), color: 0x2f9e8f, badge: news ? news.count : 0, fn: () => this.openProfile() },
      newgame: { label: 'New Game', icons: menuIcon('newgame'), glyph: '+', color: COLORS.button, fn: () => this.confirmNewGame() },
      settings: { label: 'Settings', icons: menuIcon('settings'), draw: drawGearShape, color: COLORS.buttonDark, fn: () => this.openSettings() },
      achievements: { label: 'Achievements', icons: menuIcon('achievements', 'ui_achievement'), color: 0xc9892a, fn: () => this.openAchievements() },
      findplayers: { label: 'Find Players', icons: menuIcon('findplayers'), draw: drawSearchShape, color: COLORS.buttonBlue, fn: () => this.openSearch() }
    };
    const connected = this.online && !session.offline;
    // Online: the village's things left of PLAY, learning and you right of it. Offline: How to Play and Settings
    // either side; New Game (only with a save to replace: PLAY already starts fresh without one) heads the column.
    const left = this.online ? ['villages', 'leaderboard'] : ['howtoplay'];
    const right = this.online ? ['howtoplay', 'profile'] : ['settings'];
    const column = this.online ? ['settings', ...(connected ? ['achievements', 'findplayers'] : [])] : (this.hasSave ? ['newgame'] : []);
    const row = rowSlots(left.length, right.length, { cx: width / 2 });
    const side = (id, x, y, r) => { const b = B[id]; round(x, y, r, b.fn, { ...b, labelSize: HUB.labelSize }); };
    left.forEach((id, i) => side(id, row.left[i], HUB.rowY, HUB.rowR));
    right.forEach((id, i) => side(id, row.right[i], HUB.rowY, HUB.rowR));
    columnSlots(column.length, { top: HUB.columnTop, step: HUB.columnStep }).forEach((y, i) => side(column[i], HUB.columnX, y, HUB.columnR));
    round(row.play, HUB.playY, HUB.playR, () => this.pressPlay(), {
      label: 'PLAY', labelSize: 30, icons: ['ui_menu_play'], iconFill: 0.8, draw: drawPlayShape, color: COLORS.buttonGood, depth: 6
    });
    // What's New: this release's patch notes (they also open by themselves once per version), a ribbon until seen.
    this.newsButton = round(width - 36 - 26 - 16 - HUB.newsR, HUB.newsY, HUB.newsR, () => this.openPatchNotes(), {
      label: 'What’s New', labelSize: 17, icons: ['ui_menu_whatsnew', 'ui_stat_star'], color: COLORS.buttonBlue,
      ribbon: patchNotesSeen(this.storage) ? null : 'New'
    });
  }

  /** PLAY: the current village online, or this browser's save (or a new game) offline. */
  pressPlay() {
    if (this.online) this.startOnline();
    else if (this.hasSave) this.continueGame();
    else if (loadGame(this.storage).status === 'invalid') {
      // This browser's save can't be read (v0.15.5): say so; New Game keeps it in the backup slot.
      this.windowOpen = true;
      this.showUnreadable(isNewerSave(readKey(this.storage, SAVE_KEYS.save)), () => this.newGame());
    } else this.newGame();
  }

  /** Achievements from the title: to look at; rewards are claimed in the village (no village is being played here). */
  openAchievements() {
    this.windowOpen = true;
    new AchievementsWindow(this, { session, gs: null, onClose: () => { this.windowOpen = false; } });
  }

  // ---------- account (online) ----------
  /**
   * Top-left: the profile card (v0.21): league badge, name, the bar toward the next league, Prestige. Tapping it opens
   * the Profile. Log Out (and Reconnect when playing offline) under it.
   */
  buildProfileCard() {
    const C = HUB.card, x = C.x, y = C.y;
    const lp = leagueProgress(session.stats.bestWave);
    const prestige = session.prestigeLevel(null);
    const g = this.add.graphics().setDepth(4);
    drawHudPill(g, x, y, C.w, C.h);
    // The badge in a round frame on the left.
    const px = x + C.h / 2, py = y + C.h / 2, pr = C.h / 2 - 6;
    g.fillStyle(COLORS.frame, 1).fillCircle(px, py, pr + 2);
    g.fillStyle(0x3a3150, 1).fillCircle(px, py, pr);
    if (lp.league && this.textures.exists(lp.league.texture)) fitIcon(this.add.image(px, py, lp.league.texture).setDepth(5), leagueBadgeSize(lp.league, pr * 2));
    else this.add.text(px, py, '?', textStyle(30, COLORS.textDim)).setOrigin(0.5).setDepth(5);
    const tx = x + C.h + 6, tw = C.w - C.h - 20;
    const name = this.add.text(tx, y + 20, session.user.username, textStyle(22)).setOrigin(0, 0.5).setDepth(5);
    let nameW = tw;
    if (prestige > 0 && this.textures.exists(`ui_prestige_${Math.min(5, prestige)}`)) {
      fitIcon(this.add.image(x + C.w - 22, y + 20, `ui_prestige_${Math.min(5, prestige)}`).setDepth(5), 30);
      nameW -= 30;
    }
    fitOrTrim(name, nameW);
    const sub = lp.league ? `${lp.league.name} League` : 'No league yet';
    this.add.text(tx, y + 44, sub, textStyle(14, COLORS.textGold)).setOrigin(0, 0.5).setDepth(5);
    // The bar toward the next league.
    const by = y + 58, bh = 18;
    g.fillStyle(COLORS.frame, 1).fillRoundedRect(tx - 2, by - 2, tw + 4, bh + 4, (bh + 4) / 2);
    g.fillStyle(0x2a2236, 1).fillRoundedRect(tx, by, tw, bh, bh / 2);
    const fw = Math.round(tw * lp.frac);
    if (fw >= bh) g.fillStyle(0x9b5de5, 1).fillRoundedRect(tx, by, fw, bh, bh / 2);
    if (fw >= bh) g.fillStyle(0xffffff, 0.25).fillRoundedRect(tx + 4, by + 2, fw - 8, bh * 0.35, 3);
    const label = lp.next ? `${lp.text} to ${lp.next.name}` : lp.text;
    fitOrTrim(this.add.text(tx + tw / 2, by + bh / 2, label, textStyle(13)).setOrigin(0.5).setDepth(5), tw - 10);
    // Tap: the Profile.
    const hover = this.add.graphics().setDepth(5).setVisible(false);
    hover.fillStyle(0xffffff, 0.1).fillRoundedRect(x, y, C.w, C.h, C.h / 2);
    const zone = this.add.zone(x, y, C.w, C.h).setOrigin(0).setDepth(6).setInteractive({ useHandCursor: true });
    zone.on('pointerover', () => hover.setVisible(true));
    zone.on('pointerout', () => hover.setVisible(false));
    zone.on('pointerdown', () => { playSfx(this, SFX.uiClick); this.openProfile(); });

    const ly = y + C.h + 28;
    new Button(this, x + 60, ly, 120, 40, 'Log Out', () => this.logOut(), { color: COLORS.buttonDark, fontSize: 17, radius: 10 });
    if (session.offline) {
      // Played from this device's copies (the server couldn't be reached): Reconnect tries the login again.
      new Button(this, x + 60 + 130, ly, 130, 40, 'Reconnect', () => {
        if (this.windowOpen || this.loggingOut) return;
        session.endOffline();
        this.scene.start('AuthScene');
      }, { color: COLORS.buttonBlue, fontSize: 17, radius: 10 });
    }
    const note = session.offline ? 'Playing offline: progress stays on this device and is sent when you log in again'
      : session.syncState === 'offline' ? 'Not connected: progress is kept on this device for now' : null;
    if (note) this.add.text(VIEW.width / 2, HUB.bannerY - 52, note, textStyle(15, COLORS.textBad)).setOrigin(0.5).setDepth(6);
  }

  /**
   * The Profile from the title (v0.19): the account's league, rank, Prestige and stats. No village is being played, so
   * its achievements open to look at only; opening it counts as seeing what's new, like in game.
   */
  openProfile() {
    if (this.windowOpen || this.loggingOut) return;
    this.windowOpen = true;
    const news = profileNews(session);
    markProfileSeen(session);
    new ProfileWindow(this, { session, gs: null, news, onClose: () => { this.windowOpen = false; this.scene.restart(); } });
  }

  async logOut() {
    if (this.windowOpen || this.loggingOut) return;
    this.loggingOut = true;
    const t = animateDots(this, this.add.text(VIEW.width / 2, 540, 'Logging out…', textStyle(22)).setOrigin(0.5).setDepth(50));
    await session.signOut();
    if (t.active) this.scene.start('AuthScene');
  }

  openVillages() {
    this.windowOpen = true;
    new VillagesWindow(this, {
      session,
      onSelect: () => this.scene.restart({ selected: true }), // (v0.21: PLAY enters it)
      onClose: () => this.scene.restart() // the caption may have changed
    });
  }

  openLeaderboard() {
    this.windowOpen = true;
    this.leaderboard = new LeaderboardWindow(this, {
      session, onClose: () => { this.windowOpen = false; this.leaderboard = null; },
      onOpenPlayer: (name, baseId) => this.openPlayerCard(name, baseId)
    });
  }

  // ---------- other players (v0.7) ----------
  /** A player's card, over whatever window opened it; `baseId`: the village it's about (a leaderboard row's), marked on it. */
  openPlayerCard(username, baseId = null) {
    this.windowOpen = true;
    if (this.search) this.search.setFieldVisible(false);
    new PlayerCardWindow(this, {
      session, username, focusBaseId: baseId,
      onVisit: (profile, baseId) => this.visitVillage(profile.username, baseId, profile.bases),
      onClose: () => {
        if (this.search) this.search.setFieldVisible(true);
        this.windowOpen = !!(this.search || this.leaderboard);
      }
    });
  }

  /** Look at a village (VisitScene), from a player's card; Back returns to the card over the window it came from. */
  visitVillage(username, baseId, bases) {
    if (this.opening) return;
    this.opening = true;
    const from = this.search ? 'search' : this.leaderboard ? 'leaderboard' : null;
    if (this.search) this.lastSearch = this.search.filters; // (its onClose never runs when the scene changes)
    this.scene.start('VisitScene', { baseId, username, bases, from });
  }

  /** Find Players (from Settings). */
  openSearch() {
    this.windowOpen = true;
    this.search = new PlayerSearchWindow(this, {
      session, filters: this.lastSearch,
      onOpenPlayer: (name) => this.openPlayerCard(name),
      onClose: () => { if (this.search) this.lastSearch = this.search.filters; this.search = null; this.windowOpen = false; }
    });
  }

  /** PLAY (online): the current village, or make the first one. */
  startOnline() {
    const b = session.activeBase;
    if (b) { this.playVillage(b); return; }
    this.windowOpen = true;
    promptDialog(this, {
      title: 'Your First Village',
      label: 'Name',
      value: defaultVillageName(session.user.username, BASE_NAME_MAX), // ("Home Village" when "<name>'s Village" won't fit: v0.15.8)
      maxLength: BASE_NAME_MAX,
      confirmLabel: 'Create & Play',
      note: 'You can have several villages: manage them from Villages.',
      onConfirm: async (name) => { const nb = await session.createBase(name); this.playVillage(nb); },
      onCancel: () => { this.windowOpen = false; }
    });
  }

  /**
   * Open the village here (any other tab of this browser playing it is told and stops saving it, then it is
   * read again so this tab starts from its newest copy) and play it.
   */
  async playVillage(b) {
    if (this.opening) return;
    this.opening = true;
    this.windowOpen = true;
    const t = animateDots(this, this.add.text(VIEW.width / 2, 540, 'Opening…', textStyle(22)).setOrigin(0.5).setDepth(50));
    const ok = await session.openBase(b.id);
    if (!this.sys.isActive()) return;
    const nb = session.activeBase;
    if (!ok || !nb || nb.id !== b.id) {
      this.opening = false;
      t.destroy();
      if (!session.lock) this.scene.restart({ notice: 'That village isn’t available any more.' });
      return;
    }
    // A save this version can't read is never replaced without asking (v0.15.5): say what happened and wait.
    const unreadable = nb.save ? session.unreadableSave(nb.id) : null;
    if (unreadable || (nb.save && loadGame(getStorage()).status === 'invalid')) {
      this.opening = false;
      t.destroy();
      this.showUnreadable(!!(unreadable && unreadable.newer), () => {
        if (!session.startFresh(nb.id)) { this.scene.restart(); return; }
        this.scene.start('GameScene', { mode: 'new' });
      });
      return;
    }
    if (nb.save) await this.waitForVillageArt(loadGame(getStorage()), t);
    if (!this.sys.isActive()) return;
    this.scene.start('GameScene', { mode: nb.save ? 'continue' : 'new' });
  }

  /**
   * A village's save can't be read (damaged, or `newer`: saved by a newer version of the game). Nothing was changed:
   * Reload (gets the newest game too), Start Fresh (asks again first; `startFresh` keeps the old save on this device
   * as a backup, then starts the village over), or close and stay here. v0.15.5.
   */
  showUnreadable(newer, startFresh) {
    this.windowOpen = true;
    const W = 640, H = 330;
    const m = new Modal(this, { width: W, height: H, title: 'Village Can’t Be Opened', header: 56, onClose: () => { this.windowOpen = false; } });
    const lines = newer
      ? ['This village was saved by a newer version of the game.', 'It was kept safe: nothing has been changed. Reload to update the game. If it still won’t open, that update isn’t out yet: your village waits for it.']
      : ['This village’s save couldn’t be read.', 'It was kept safe: nothing has been changed. Reload to try again, or update the game if it was saved by a newer version.'];
    m.add(this.add.text(m.cx, m.y + 100, lines[0], bodyStyle(22, COLORS.ink, { align: 'center', wordWrap: { width: W - 60 } })).setOrigin(0.5));
    m.add(this.add.text(m.cx, m.y + 170, lines[1], bodyStyle(17, COLORS.inkDim, { align: 'center', wordWrap: { width: W - 80 } })).setOrigin(0.5));
    const by = m.y + H - 50;
    m.add(new Button(this, m.cx - 130, by, 230, 54, 'Reload', () => location.reload(), { color: COLORS.buttonGood, fontSize: 21 }));
    m.add(new Button(this, m.cx + 130, by, 230, 54, 'Start Fresh', () => {
      m.destroy();
      confirmDialog(this, {
        title: 'Start Over?',
        lines: ['Start this village over from the beginning?', 'Its old save stays on this device as a backup,', 'to bring back once an update can read it.'],
        confirmLabel: 'Start Over',
        width: 600,
        onConfirm: startFresh,
        onCancel: () => { this.windowOpen = false; }
      });
    }, { color: COLORS.buttonDanger, fontSize: 21 }));
    return m;
  }

  offerImport() {
    const v = session.legacyVillage();
    this.windowOpen = true;
    confirmDialog(this, {
      title: 'Your Village',
      lines: ['Bring your village into this account?', `This browser has a Village Hall ${v.save.townHallLevel} village saved from before.`, 'It becomes one of your villages, and a copy stays here too.'],
      confirmLabel: 'Import',
      confirmColor: COLORS.buttonGood,
      cancelLabel: 'Start Fresh',
      width: 640,
      onConfirm: async () => {
        try {
          await session.importLegacy('My Village');
          this.scene.restart();
        } catch (e) {
          this.scene.restart({ notice: e.message || 'Import failed' });
        }
      },
      onCancel: () => { session.declineLegacy(); this.windowOpen = false; }
    });
  }

  /** The Patch Notes window (PatchNotesWindow.js); opening it marks this version's notes as seen. */
  openPatchNotes() {
    this.windowOpen = true;
    if (this.newsButton) this.newsButton.clearMark(); // (opening marks them seen)
    this.patchNotes = new PatchNotesWindow(this, { storage: this.storage, onClose: () => { this.windowOpen = false; this.patchNotes = null; } });
  }

  openSettings() {
    if (this.settings || this.dialog) return;
    let deleted = false;
    this.settings = new SettingsWindow(this, {
      storage: this.storage,
      hasSave: this.hasSave,
      account: this.online ? { username: session.user.username, email: session.user.email } : null,
      // v0.7: Find Players and "Let others view my villages" (online only).
      backend: this.online && !session.offline ? session.backend : null,
      onFindPlayers: this.online && !session.offline ? () => this.openSearch() : null,
      onDeleteSave: () => { deleteGame(this.storage); deleted = true; },
      onClose: () => {
        this.settings = null;
        if (deleted) this.scene.restart(); // the caption and button row change without a save
      }
    });
  }

  async continueGame() {
    if (this.opening) return;
    this.opening = true;
    await this.waitForVillageArt(loadGame(this.storage));
    if (!this.sys.isActive()) return;
    this.scene.start('GameScene', { mode: 'continue' });
  }

  /**
   * Before a village opens: wait for its building pictures (most often already in, fetched when this screen
   * opened), at most VILLAGE_ART_WAIT_MS, saying so in `label` (or a new "Loading village…" text).
   */
  async waitForVillageArt(save, label = null) {
    const keys = save && save.status === 'ok' ? villageImageKeys(save.data.buildings) : [];
    if (!keys.length) return;
    const done = requestImages(keys, { front: true });
    let ready = false;
    done.then(() => { ready = true; });
    await Promise.resolve(); // (already loaded: no label at all)
    if (ready) return;
    const t = animateDots(this, label || this.add.text(VIEW.width / 2, 540, '', textStyle(22)).setOrigin(0.5).setDepth(50));
    t.setText('Loading village…');
    await Promise.race([done, new Promise((r) => setTimeout(r, VILLAGE_ART_WAIT_MS))]);
    if (!label && t.active) t.destroy();
  }

  newGame() {
    deleteGame(this.storage);
    this.scene.start('GameScene', { mode: 'new' });
  }

  /** "Overwrite your saved game?" (v0.19.7: the shared confirm dialog, in the RV Lab / Fuel Station look). */
  confirmNewGame() {
    if (this.dialog) return;
    this.dialog = confirmDialog(this, {
      title: 'New Game', lines: ['Overwrite your saved game?', 'Your village starts over from the beginning.'], confirmLabel: 'Overwrite',
      onConfirm: () => { this.dialog = null; this.newGame(); }, onCancel: () => { this.dialog = null; }
    });
  }
}
