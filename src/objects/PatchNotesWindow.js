// The Patch Notes window ("What's New"): a few era tabs (v0.20, Brady; src/patchNotes.js patchEras: the latest update,
// then the older ones five minor updates to a tab), each tab its patches in pages, newest first: a heading per patch
// ("v0.19.9 · Patch", repeated when it carries onto the next page) and its changes under it, each with a picture (the
// building, enemy or spell it's about), a bold title, a tag in its section's color (New, Change, Balance, Fix) and a
// short note. The same blue page arrows as the shop and How to Play; "Got it!" closes it. TitleScene opens it once
// per version and from its button.
import { addPager } from './Pager.js';
import { pageOf, pageOfIndex } from '../logic/paging.js';
import { Modal } from './Modal.js';
import { Button } from './Button.js';
import { drawShowcaseCard, drawGlossy, drawLabelPill, fitIcon, fitWidth, addHeroBadge } from './uiDraw.js';
import { buildingTextureKey } from './BuildingView.js';
import { enemyKey, spellArtKey } from '../assetKeys.js';
import { ensurePrestigeTexture } from './PrestigeIcon.js';
import { ensurePoundTexture, POUND_ICON } from './PoundIcon.js';
import { COLORS, bodyStyle, textStyle } from '../theme.js';
import { PATCH_NOTES, PATCH_SECTIONS, SECTION_TAGS, patchEras, erasPatches } from '../patchNotes.js';
import { readKey, writeKey, SAVE_KEYS } from '../logic/save.js';

const W = 900, H = 640, HEADER = 60;
const TABS_H = 58, TAB_H = 40, TAB_W = 200, TAB_GAP = 10; // the era tabs under the title
const LATEST_TAB_W = 130; // the Latest tab's width once the tabs get narrow (v0.17)
const MAX_TABS = 14, TAB_ARROW_W = 40; // more updates than this: the older tabs page (v0.19.8)
const ROW_H = 84, ICON = 72, HEAD_H = 36;
const PATCH_COLOR = 0x3d6fa8; // a patch's heading
const ROOM = H - HEADER - TABS_H - 18 - 74; // the page's height for rows (between the tabs and the footer)

/** A patch's heading: "v0.19.9 · Patch", or "v0.19 · Update" for a minor update's first release. */
export const patchLabel = (version) => (/\.0$/.test(version) ? `v${version.replace(/\.0$/, '')} · Update` : `v${version} · Patch`);

/**
 * An era's notes laid out in pages: [[{ patch, continued } | { entry, section }]]. Patches newest first; a patch that
 * starts (or carries on) on a page gets its heading there.
 */
export function patchPages(era) {
  const pages = [];
  let page = [], used = 0;
  for (const patch of erasPatches(era)) {
    let headed = false;
    patch.entries.forEach(({ entry, section }, i) => {
      const need = ROW_H + (headed ? 0 : HEAD_H);
      if (used + need > ROOM && page.length) { pages.push(page); page = []; used = 0; headed = false; }
      if (!headed) { page.push({ patch: patch.version, continued: i > 0 }); used += HEAD_H; headed = true; }
      page.push({ entry, section });
      used += ROW_H;
    });
  }
  if (page.length) pages.push(page);
  return pages;
}

/** Has this device seen this release's patch notes? */
export function patchNotesSeen(storage) {
  return readKey(storage, SAVE_KEYS.patchNotes) === PATCH_NOTES.version;
}

/** Remember that this device has seen them (they come back for the next version). */
export function markPatchNotesSeen(storage) {
  writeKey(storage, SAVE_KEYS.patchNotes, PATCH_NOTES.version);
}

export class PatchNotesWindow {
  constructor(scene, { storage = null, onClose = null } = {}) {
    this.scene = scene;
    this.releases = patchEras(); // (v0.20: the era tabs)
    if (storage) markPatchNotesSeen(storage);
    this.modal = new Modal(scene, { width: W, height: H, title: PATCH_NOTES.title, header: HEADER, depth: 1200, onClose });
    this.showRelease(0);
  }

  /** Open era `i`'s tab (0 = the latest update) at its first page. */
  showRelease(i) {
    this.tab = Math.max(0, Math.min(this.releases.length - 1, i));
    const era = this.releases[this.tab];
    this.layout = patchPages(era);
    this.pages = this.layout.length;
    this.modal.setTitle(era.title);
    this.show(0);
  }

  /**
   * The update tabs under the title: green for the open one; tabs shrink to fit if there are many. Past MAX_TABS
   * (v0.19.8) the Latest tab stays first and the older ones page behind small arrows at the row's ends, so a new minor
   * update never squeezes the row past readable.
   */
  drawTabs(m) {
    const s = this.scene, all = this.releases.map((rel, i) => ({ rel, i }));
    let shown = all, arrows = 0;
    if (all.length > MAX_TABS) {
      const per = MAX_TABS - 3; // the Latest tab, then `per` older ones between the two arrows
      const older = all.slice(1);
      if (this.tabPage === undefined) this.tabPage = this.tab > 0 ? pageOfIndex(this.tab - 1, per) : 0;
      const p = pageOf(older, per, this.tabPage);
      this.tabPage = p.page;
      shown = [all[0], ...p.items];
      arrows = TAB_ARROW_W + 6;
      const y = m.y + HEADER + 18 + TAB_H / 2, nav = { radius: 10, color: COLORS.buttonBlue, disabledColor: COLORS.buttonBlueDisabled };
      const turn = (d) => { this.tabPage += d; this.show(this.page); };
      m.add(new Button(s, m.x + 34 + TAB_ARROW_W / 2, y, TAB_ARROW_W, TAB_H, '', () => turn(-1), { icon: 'left', ...nav }).setEnabled(p.page > 0));
      m.add(new Button(s, m.x + W - 34 - TAB_ARROW_W / 2, y, TAB_ARROW_W, TAB_H, '', () => turn(1), { icon: 'right', ...nav }).setEnabled(p.page < p.pages - 1));
    }
    const n = shown.length;
    // v0.17: twelve tabs. Once they get narrow, the Latest tab keeps room for its "v0.17 · Latest" label and the
    // older ones share the rest, with smaller gaps.
    const gap = n > 10 ? 6 : TAB_GAP, room = W - 68 - arrows * 2 - gap * (n - 1);
    let w = Math.min(TAB_W, room / n), first = w;
    if (w < LATEST_TAB_W && n > 1) { first = LATEST_TAB_W; w = (room - first) / (n - 1); }
    const y = m.y + HEADER + 18 + TAB_H / 2;
    shown.forEach(({ rel, i }, k) => {
      const bw = k === 0 ? first : w, x = k === 0 ? first / 2 : first + gap + (k - 1) * (w + gap) + w / 2;
      const btn = new Button(s, m.x + 34 + arrows + x, y, bw, TAB_H, rel.label,
        () => { if (i !== this.tab) this.showRelease(i); },
        { color: i === this.tab ? COLORS.buttonGood : COLORS.buttonDark, fontSize: 18, radius: 10 });
      if (btn.label) fitWidth(btn.label, bw - 14); // (v0.14: nine tabs, so "v0.14 · Latest" shrinks to fit its narrower tab)
      m.add(btn);
    });
  }

  /** The picture for an entry, fitted in an ICON-sized card at (x, y). */
  icon(m, entry, x, y) {
    const s = this.scene, ic = entry.icon || {};
    const g = s.add.graphics();
    drawShowcaseCard(g, x, y, ICON, ICON, { tileY: y + ICON - 22, tileW: 40 });
    m.add(g);
    if (ic.hero) { m.add(addHeroBadge(s, x + ICON / 2, y + ICON / 2, 60)); return; }
    // v0.19: the Prestige badges and Ground Pound's icon are drawn stand-ins until their pictures exist.
    if (ic.texture?.startsWith('ui_prestige_')) ensurePrestigeTexture(s, Number(ic.texture.slice(12)));
    if (ic.texture === POUND_ICON) ensurePoundTexture(s);
    const key = ic.building ? buildingTextureKey(s, ic.building, ic.level || 1)
      : ic.enemy ? enemyKey(ic.enemy) : ic.spell ? spellArtKey(ic.spell) : ic.texture;
    if (!key || !s.textures.exists(key)) return;
    const img = s.add.image(x + ICON / 2, y + ICON - 12, key).setOrigin(0.5, 1);
    fitIcon(img, ICON - 14, ICON - 18);
    m.add(img);
  }

  show(page) {
    const m = this.modal, s = this.scene;
    this.page = Math.max(0, Math.min(this.pages - 1, page));
    m.clear();
    this.drawTabs(m);
    const left = m.x + 34, textX = left + ICON + 20, textW = W - (textX - m.x) - 34;
    let y = m.y + HEADER + TABS_H + 18;
    for (const row of this.layout[this.page] || []) {
      if (row.patch) {
        // A patch's heading: its version in a blue pill, and a rule across.
        const label = s.add.text(left + 14, y + HEAD_H / 2 - 2, `${patchLabel(row.patch)}${row.continued ? ', continued' : ''}`, textStyle(17)).setOrigin(0, 0.5);
        const g = s.add.graphics();
        drawGlossy(g, left, y + 3, label.width + 28, HEAD_H - 10, PATCH_COLOR, { radius: 9, lip: 3, shadow: false });
        g.fillStyle(PATCH_COLOR, 0.35).fillRect(left + label.width + 36, y + HEAD_H / 2 - 2, W - 68 - label.width - 36, 2);
        m.add(g, label);
        label.setDepth(m.depth + 2); // (over its tab)
        y += HEAD_H;
        continue;
      }
      const e = row.entry;
      this.icon(m, e, left, y);
      // Title, with its section as a small tag at its end, in the section's color (v0.20: the patch is the heading).
      const sec = PATCH_SECTIONS[row.section];
      // v0.24: the tag is a label pill like the game's others (rim, face, shine, the display font), not a flat chip.
      const tag = sec ? s.add.text(0, y + 12, SECTION_TAGS[row.section], textStyle(13)).setOrigin(0, 0.5) : null;
      const t = s.add.text(textX, y + 2, e.title, textStyle(19));
      fitWidth(t, textW - (tag ? tag.width + 22 : 0));
      if (tag) {
        tag.setX(textX + t.displayWidth + 18);
        const tg = s.add.graphics();
        drawLabelPill(tg, tag.x - 10, y + 1, tag.width + 20, 23, sec.color);
        m.add(tg, tag);
        tag.setDepth(m.depth + 2); // (over its pill)
      }
      const body = s.add.text(textX, y + 28, e.text, bodyStyle(14.5, COLORS.ink, { wordWrap: { width: textW }, lineSpacing: 2 }));
      for (let size = 14; body.height > ROW_H - 28 && size >= 12; size--) body.setFontSize(size);
      m.add(t, body);
      y += ROW_H;
    }
    // Footer: page arrows and count (blue like every pager), and Got it!
    const fy = m.y + H - 44;
    const pager = addPager(s, { x: m.x + 125, y: fy, page: this.page, pages: this.pages, onPage: (n) => this.show(n) });
    const done = new Button(s, m.x + W - 120, fy, 190, 52, this.page < this.pages - 1 ? 'Next' : 'Got it!',
      () => (this.page < this.pages - 1 ? this.show(this.page + 1) : m.close()), { color: COLORS.buttonGood, fontSize: 22 });
    m.add(...pager, done);
  }

  close() {
    this.modal.close();
  }
}
