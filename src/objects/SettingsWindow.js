// Home screen Settings window: a Settings tab (Music / Effects volume, Graphics quality, Delete Saved Game with a
// confirm step) and a Credits tab. Built at the scene root on a dim backdrop; destroy() removes it all.
import { addPager } from './Pager.js';
import { Button } from './Button.js';
import { addSkeleton } from './Skeleton.js';
import { addVolumeSlider } from './VolumeSlider.js';
import { addGraphicsToggle } from './GraphicsToggle.js';
import { drawWindow, drawGlossy, drawCard, drawHeaderBand } from './uiDraw.js';
import { COLORS, bodyStyle, textStyle } from '../theme.js';
import { getMusicLevel, getSfxLevel, setMusicLevel, setSfxLevel } from '../audio.js';
import { saveSettings } from '../logic/save.js';
import { CREDITS_SECTIONS, CREDITS_DISCLAIMER } from '../credits.js';
import { VIEW } from '../renderScale.js';
import { VERSION } from '../version.js';

// v0.18.1: 720 x 540 (560 x 490 before) so the credits fit as two columns of cards.
const W = 720, H = 540, HEADER = 60, DEPTH = 1000;
const FACT_LABEL = '#2d5f9a'; // the Upgrade window's fact labels

export class SettingsWindow {
  /**
   * @param {Phaser.Scene} scene
   * @param {object} o
   * @param {Storage|null} o.storage where settings are saved
   * @param {boolean} o.hasSave whether Delete Saved Game is available
   * @param {{username: string, email: string}|null} [o.account] logged in: show the account instead of Delete Saved Game
   * @param {() => void} o.onDeleteSave deletes the save (the caller owns save handling)
   * @param {() => void} o.onClose
   */
  constructor(scene, { storage, hasSave, onDeleteSave, onClose, account = null, backend = null, onFindPlayers = null }) {
    this.scene = scene;
    this.account = account;
    this.backend = backend;             // v0.7: the account's backend ("Let others view my villages")
    this.onFindPlayers = onFindPlayers; // v0.7: Find Players
    this.publicBases = null;            // (loaded when the Options tab opens)
    this.storage = storage;
    this.hasSave = hasSave;
    this.onDeleteSave = onDeleteSave;
    this.onClose = onClose;
    this.tab = 'settings';
    this.confirming = false;
    this.notice = '';

    const { width, height } = VIEW;
    this.px = Math.round(width / 2 - W / 2);
    this.py = Math.round(height / 2 - H / 2);
    const shade = scene.add.rectangle(0, 0, width, height, 0x000000, 0.6).setOrigin(0).setInteractive();
    const g = scene.add.graphics();
    drawWindow(g, this.px, this.py, W, H, { header: HEADER });
    const title = scene.add.text(width / 2, this.py + 4 + HEADER / 2, 'Settings', textStyle(32)).setOrigin(0.5);
    const close = new Button(scene, this.px + W - 14, this.py + 14, 52, 50, '', () => this.close(), { color: COLORS.buttonDanger, icon: 'x', radius: 10 });
    const tabW = 170, tabY = this.py + HEADER + 34;
    this.tabs = {
      settings: new Button(scene, width / 2 - tabW / 2 - 6, tabY, tabW, 38, 'Options', () => this.show('settings'), { fontSize: 19, radius: 10 }),
      credits: new Button(scene, width / 2 + tabW / 2 + 6, tabY, tabW, 38, 'Credits', () => this.show('credits'), { fontSize: 19, radius: 10 })
    };
    this.frame = [shade, g, title, close, ...Object.values(this.tabs)];
    this.frame.forEach((o) => o.setDepth(DEPTH));
    this.content = [];
    this.escKey = scene.input.keyboard ? scene.input.keyboard.addKey('ESC') : null;
    if (this.escKey) this.escKey.on('down', this.onEsc = () => this.close());
    this.show('settings');
  }

  show(tab) {
    this.tab = tab;
    this.confirming = tab === 'settings' && this.confirming;
    for (const [k, b] of Object.entries(this.tabs)) {
      b.color = k === tab ? COLORS.buttonGood : COLORS.buttonDark;
      b.redraw();
    }
    this.content.forEach((o) => o.destroy());
    this.content = [];
    if (tab === 'settings') this.buildSettings();
    else this.buildCredits();
  }

  add(...objs) {
    for (const o of objs.flat()) {
      if (!o.depth) o.setDepth(DEPTH + 1);
      this.content.push(o);
    }
  }

  buildSettings() {
    const s = this.scene, cx = VIEW.width / 2;
    const save = () => saveSettings(this.storage, { music: getMusicLevel(), sfx: getSfxLevel() });
    // v0.19.7: the RV Lab / Fuel Station look: each group on a light card under a glossy header band.
    const g = s.add.graphics();
    const ix = this.px + 24, iw = W - 48;
    drawHeaderBand(g, ix, this.py + 122, iw, 32, COLORS.buttonBlue);
    drawCard(g, ix, this.py + 160, iw, 180, { band: COLORS.buttonBlue });
    const section = this.account ? 'Account' : 'Saved Game';
    const tone = this.account ? COLORS.buttonGood : COLORS.buttonDanger;
    drawHeaderBand(g, ix, this.py + 350, iw, 32, tone);
    drawCard(g, ix, this.py + 388, iw, H - 388 - 14, { band: tone });
    if (this.account) g.fillStyle(COLORS.frame, 0.16).fillRect(ix + 16, this.py + 464, iw - 32, 2);
    this.add(g);
    this.add(s.add.text(cx, this.py + 137, 'Sound and Graphics', textStyle(17)).setOrigin(0.5));
    this.add(s.add.text(cx, this.py + 365, section, textStyle(17)).setOrigin(0.5));
    const x = cx - 80, sw = 250; // the sliders stay centered whatever the window's width
    this.add(addVolumeSlider(s, { x, y: this.py + 202, width: sw, label: 'Music', get: getMusicLevel, set: (v) => { setMusicLevel(v); save(); }, depth: DEPTH + 1 }));
    this.add(addVolumeSlider(s, { x, y: this.py + 254, width: sw, label: 'Effects', get: getSfxLevel, set: (v) => { setSfxLevel(v); save(); }, depth: DEPTH + 1 }));
    this.add(addGraphicsToggle(s, { x, y: this.py + 306, width: sw, storage: this.storage, depth: DEPTH + 1 }));

    const by = this.py + H - 54;
    if (this.account) {
      this.add(s.add.text(this.px + 44, this.py + 422, `Signed in as ${this.account.username}`, bodyStyle(19)).setOrigin(0, 0.5));
      this.add(s.add.text(this.px + 44, this.py + 446, this.account.email || '', bodyStyle(15, COLORS.inkDim)).setOrigin(0, 0.5));
      // v0.7: Find Players, and whether others can look at your villages.
      if (this.onFindPlayers) {
        this.add(new Button(s, this.px + W - 44 - 100, this.py + 434, 200, 44, 'Find Players', () => { const go = this.onFindPlayers; this.close(); go(); }, { color: COLORS.buttonBlue, fontSize: 19 }));
      }
      if (this.backend && this.backend.getPublicBases) this.buildPrivacy(this.py + 496);
      return;
    }
    if (this.confirming) {
      this.add(s.add.text(cx, this.py + 428, 'Delete your saved village? This can\'t be undone.', bodyStyle(18, COLORS.inkBad)).setOrigin(0.5));
      this.add(new Button(s, cx - 110, by, 200, 54, 'Delete', () => this.deleteSave(), { color: COLORS.buttonDanger, fontSize: 21 }));
      this.add(new Button(s, cx + 110, by, 200, 54, 'Cancel', () => { this.confirming = false; this.show('settings'); }, { color: COLORS.buttonDark, fontSize: 21 }));
      return;
    }
    const info = this.notice || (this.hasSave ? 'Starts you over from the tutorial. Settings are kept.' : 'There is no saved game.');
    this.add(s.add.text(cx, this.py + 428, info, bodyStyle(17, this.notice ? COLORS.inkGood : COLORS.inkDim)).setOrigin(0.5));
    const del = new Button(s, cx, by, 300, 54, 'Delete Saved Game', () => { this.confirming = true; this.show('settings'); }, { color: COLORS.buttonDanger, fontSize: 21 });
    del.setEnabled(this.hasSave);
    this.add(del);
  }

  /** "Let others view my villages: On / Off" (v0.7), from the account. */
  buildPrivacy(y) {
    const s = this.scene;
    this.add(s.add.text(this.px + 44, y, 'Let others view my villages', bodyStyle(18)).setOrigin(0, 0.5));
    const label = this.publicBases === null ? '…' : this.publicBases ? 'On' : 'Off';
    const btn = new Button(s, this.px + W - 44 - 70, y, 140, 42, label, async () => {
      if (this.publicBases === null) return;
      const next = !this.publicBases;
      btn.setEnabled(false);
      try {
        await this.backend.setPublicBases(next);
        this.publicBases = next;
      } catch (e) {
        this.privacyNote = e.message || 'Couldn’t change that right now.';
      }
      if (this.tab === 'settings' && this.frame.length) this.show('settings');
    }, { color: this.publicBases === false ? COLORS.buttonDark : COLORS.buttonGood, fontSize: 19 });
    btn.setEnabled(this.publicBases !== null);
    this.add(btn);
    // v0.24: until the account answers, a grey block where the switch will be (Skeleton.js), not "…".
    if (this.publicBases === null) { btn.setVisible(false); this.add(addSkeleton(s, (o) => o, [{ x: btn.x - 70, y: y - 21, w: 140, h: 42, r: 12 }])); }
    if (this.privacyNote) this.add(s.add.text(this.px + 44, y + 22, this.privacyNote, bodyStyle(14, COLORS.inkBad)).setOrigin(0, 0.5));
    if (this.publicBases === null && !this.loadingPrivacy) {
      this.loadingPrivacy = true;
      this.backend.getPublicBases()
        .then((on) => { this.publicBases = on; })
        .catch(() => { this.privacyNote = 'Not available until the server is updated.'; })
        .finally(() => { this.loadingPrivacy = false; if (this.tab === 'settings' && this.frame.length) this.show('settings'); });
    }
  }

  /**
   * The credits (src/credits.js) in the game's window look (v0.18.1): each section is a cream card with its color strip
   * and a glossy name pill like What's New's sections, people as fact rows (name in blue on the left, what they did on
   * the right, as in the Upgrade window) and notes as plain rows. The cards sit two to a row, level with each other
   * (both as tall as the taller); the game's name and version and the fan-content notice sit under them. If the cards run past the
   * notice, the text shrinks a step at a time until they fit.
   */
  buildCredits() {
    const top = this.py + HEADER + 60, colGap = 16, colW = Math.floor((W - 40 - colGap) / 2);
    const s = this.scene, cx = VIEW.width / 2, objs = [];
    const fine = s.add.text(cx, this.py + H - 14, CREDITS_DISCLAIMER, bodyStyle(12, COLORS.inkDim, { align: 'center', wordWrap: { width: W - 56 } })).setOrigin(0.5, 1);
    const name = s.add.text(cx, fine.y - fine.height - 4, `Italian Brainrot Tower Defense v${VERSION}`, textStyle(17)).setOrigin(0.5, 1);
    objs.push(fine, name);
    const limit = name.y - name.height - 8;
    // Measure each card, then lay them out two to a row, both cards of a row as tall as the taller one (Brady: every
    // box level with its neighbor). Too tall: the text shrinks a step at a time; still too tall at the smallest step
    // (v0.19.8), the rows go on pages with the shared pager beside the tabs.
    const rowsAt = (f) => {
      const heights = CREDITS_SECTIONS.map((sec) => { const c = this.creditCard(sec, 0, 0, colW, f); c.objs.forEach((o) => o.destroy()); return c.h; });
      const rows = [];
      for (let i = 0; i < heights.length; i += 2) rows.push({ secs: [i, i + 1].filter((k) => k < heights.length), h: Math.max(heights[i], heights[i + 1] || 0) });
      return rows;
    };
    const fits = (rs) => rs.reduce((h, r) => h + r.h + 10, 0) - 10 <= limit - top;
    let f = 1, rows = null;
    for (const step of [1, 0.94, 0.88, 0.82, 0.76]) {
      f = step; rows = rowsAt(f);
      if (fits(rows)) break;
    }
    if (!fits(rows)) { f = 1; rows = rowsAt(f); } // pages at full size read better than one page at the smallest
    const pages = [];
    let page = [], used = 0;
    for (const r of rows) {
      if (page.length && used + r.h > limit - top) { pages.push(page); page = []; used = 0; }
      page.push(r); used += r.h + 10;
    }
    if (page.length) pages.push(page);
    this.creditPage = Math.max(0, Math.min(pages.length - 1, this.creditPage || 0));
    let y = top;
    for (const r of pages[this.creditPage] || []) {
      r.secs.forEach((k, col) => objs.push(...this.creditCard(CREDITS_SECTIONS[k], this.px + 20 + col * (colW + colGap), y, colW, f, r.h).objs));
      y += r.h + 10;
    }
    if (pages.length > 1) {
      objs.push(...addPager(s, { x: this.px + W - 110, y: this.py + HEADER + 34, spread: 48, w: 40, h: 36, size: 17,
        page: this.creditPage, pages: pages.length, onPage: (n) => { this.creditPage = n; this.show('credits'); } }));
    }
    this.add(objs);
  }

  /** One credits card at (x, y), w wide (at least minH tall), its text scaled by f. Returns its objects and height. */
  creditCard(sec, x, y, w, f, minH = 0) {
    const s = this.scene, objs = [], color = sec.color || COLORS.buttonBlue;
    const g = s.add.graphics();
    objs.push(g);
    const ix = x + 14, iw = w - 28, size = (n) => Math.max(11, Math.round(n * f));
    const label = s.add.text(ix + 14, y + 29, sec.title, textStyle(size(16))).setOrigin(0, 0.5);
    objs.push(label);
    let cy = y + 48;
    const rows = [...(sec.people || []).map((p) => ({ p })), ...(sec.lines || []).map((line) => ({ line }))];
    rows.forEach((row, i) => {
      let h;
      if (row.p) {
        const who = s.add.text(ix, cy + 3, row.p.name, bodyStyle(size(15), FACT_LABEL, { fontStyle: 'bold' }));
        const what = s.add.text(ix + iw, cy + 3, [].concat(row.p.role).join('\n'), bodyStyle(size(14), COLORS.ink, { fontStyle: 'bold', align: 'right', wordWrap: { width: iw - who.width - 14 }, lineSpacing: 1 })).setOrigin(1, 0);
        objs.push(who, what);
        h = Math.max(who.height, what.height) + 8;
      } else {
        const t = s.add.text(ix, cy + 3, row.line, bodyStyle(size(13), COLORS.ink, { wordWrap: { width: iw }, lineSpacing: 1 }));
        objs.push(t);
        h = t.height + 8;
      }
      if (i < rows.length - 1) g.fillStyle(COLORS.frame, 0.16).fillRect(ix, cy + h - 2, iw, 2);
      cy += h;
    });
    const h = Math.max(cy - y + 8, minH);
    // The card under its text: a faint frame, the cream face, the color strip on top and the name pill.
    g.fillStyle(COLORS.frame, 0.12).fillRoundedRect(x, y, w, h, 14);
    g.fillStyle(0xf6f1e6, 1).fillRoundedRect(x + 2, y + 2, w - 4, h - 4, 13);
    g.fillStyle(color, 1).fillRoundedRect(x + 2, y + 2, w - 4, 8, { tl: 13, tr: 13, bl: 0, br: 0 });
    drawGlossy(g, ix, y + 17, label.width + 28, 26, color, { radius: 9, lip: 3, shadow: false });
    return { objs, h };
  }

  deleteSave() {
    this.onDeleteSave();
    this.hasSave = false;
    this.confirming = false;
    this.notice = 'Saved game deleted.';
    this.show('settings');
  }

  close() {
    this.destroy();
    if (this.onClose) this.onClose();
  }

  destroy() {
    if (this.escKey) { this.escKey.off('down', this.onEsc); this.scene.input.keyboard.removeKey(this.escKey); this.escKey = null; }
    [...this.content, ...this.frame].forEach((o) => o.destroy());
    this.content = [];
    this.frame = [];
  }
}
