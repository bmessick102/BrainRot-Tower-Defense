// "Your Villages": the account's villages (up to MAX_BASES), each with its Village Hall picture, level and
// waves, a Rename button beside its name, a Select button and a Delete button (asks first). v0.21 (Brady): Select
// picks the village the menu's PLAY enters (it used to be Play, straight into the game); the selected one says so. Below: New Village, and Import from this device
// when the browser still has a village saved from before accounts, or a backup of one of this account's villages
// (a device copy that lost to a newer server copy: Restore puts it back into its village). Other accounts'
// device copies are never offered. Offline (session.offline), only backups can be restored.
import { Modal, confirmDialog, promptDialog } from './Modal.js';
import { Button } from './Button.js';
import { buildingTextureKey } from './BuildingView.js';
import { MAX_BASES, BASE_NAME_MAX } from '../net/session.js';
import { COLORS, bodyStyle, textStyle } from '../theme.js';
import { fitWidth, fitIcon } from './uiDraw.js';
import { animateDots } from './waitingDots.js';

const W = 720, H = 600, ROW_H = 74, ROW_GAP = 8;

/** "Village Hall 7 · 23 buildings · 4,210 Bitcoin" */
function describeVillage(save) {
  const n = (save.buildings || []).filter((b) => b.type !== 'wall').length;
  return `Village Hall ${save.townHallLevel}  ·  ${n} buildings  ·  ${Math.floor(save.gold).toLocaleString('en-US')} Bitcoin`;
}

/** "saved Nov 11, 3:42 PM" */
function savedWhen(save) {
  const d = new Date(save.savedAt);
  return Number.isNaN(d.getTime()) ? 'save date unknown' : `saved ${d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`;
}

export class VillagesWindow {
  /**
   * @param {Phaser.Scene} scene
   * @param {object} o
   * @param {import('../net/session.js').Session} o.session
   * @param {(base: object) => void} o.onSelect the window has closed; this village is now the selected one
   * @param {() => void} [o.onClose] closed without selecting (the list may have changed)
   */
  constructor(scene, { session, onSelect, onClose = null }) {
    this.scene = scene;
    this.session = session;
    this.onSelect = onSelect;
    this.message = '';
    this.modal = new Modal(scene, { width: W, height: H, title: 'Your Villages', y: 50, onClose });
    this.render();
  }

  render() {
    const m = this.modal, s = this.scene, ses = this.session;
    if (!m.frame) return;
    m.clear();
    const n = ses.bases.length;
    m.add(s.add.text(m.cx, m.y + 86, `${n} / ${MAX_BASES} villages  ·  each village has its own progress`, bodyStyle(17, COLORS.inkDim)).setOrigin(0.5));

    const left = m.x + 24, right = m.x + W - 24;
    let y = m.y + 110;
    if (!n) {
      m.add(s.add.text(m.cx, y + 120, 'No villages yet.\nMake your first one below!', bodyStyle(22, COLORS.inkDim, { align: 'center', lineSpacing: 8 })).setOrigin(0.5));
    }
    for (const b of ses.bases) {
      this.row(b, left, y, right - left);
      y += ROW_H + ROW_GAP;
    }

    this.msg = m.add(animateDots(s, s.add.text(m.cx, m.y + H - 98, this.message, bodyStyle(16, COLORS.inkBad, { align: 'center', wordWrap: { width: W - 60 } })).setOrigin(0.5))); // ("Deleting…" / "Restoring…" animate)

    // Backups of this account's own villages (baseId) restore into their village, so they're offered even with
    // no room for a new village, and offline; anything else becomes a new village.
    const all = ses.deviceVillages();
    const found = n < MAX_BASES && !ses.offline ? all : all.filter((v) => v.baseId);
    const legacy = found[0] || null;
    const by = m.y + H - 50;
    const newBtn = new Button(s, legacy ? m.cx - 160 : m.cx, by, 260, 56, 'New Village', () => this.newVillage(), { color: COLORS.button, fontSize: 22 });
    if (ses.offline) newBtn.setLabel('New Village', 'Needs a connection').setEnabled(false);
    else if (n >= MAX_BASES) newBtn.setLabel('New Village', `Limit ${MAX_BASES}: delete one first`).setEnabled(false);
    m.add(newBtn);
    if (legacy) {
      const sub = found.length > 1 ? `${found.length} villages found in this browser`
        : legacy.baseId ? `Backup of “${legacy.name}”` : `Village Hall ${legacy.save.townHallLevel} village in this browser`;
      m.add(new Button(s, m.cx + 160, by, 300, 56, 'Import from this device', () => this.importLegacy(found), { color: COLORS.buttonBlue, fontSize: 20 })
        .setLabel('Import from this device', sub));
    }
  }

  /** One village: picture, name, progress, Select (or Selected) / Delete. */
  row(b, x, y, w) {
    const m = this.modal, s = this.scene;
    const active = b.id === this.session.activeId;
    const g = s.add.graphics();
    g.fillStyle(COLORS.frame, 1).fillRoundedRect(x, y, w, ROW_H, 12);
    g.fillStyle(active ? 0xfff1c4 : 0xe6e0d2, 1).fillRoundedRect(x + 3, y + 3, w - 6, ROW_H - 6, 10);
    if (active) g.lineStyle(3, COLORS.button, 1).strokeRoundedRect(x + 3, y + 3, w - 6, ROW_H - 6, 10);
    m.add(g);

    // The village's hall as its picture.
    const th = b.save ? b.save.townHallLevel || 0 : 0;
    try {
      const key = buildingTextureKey(s, 'townHall', th);
      if (key && s.textures.exists(key)) {
        const img = s.add.image(x + 44, y + ROW_H / 2, key);
        fitIcon(img, 60);
        m.add(img);
      }
    } catch { /* no picture */ }

    const name = m.add(s.add.text(x + 84, y + 24, b.name, textStyle(22)).setOrigin(0, 0.5));
    // The name, its Rename button and the Select button all share the row: a long name shrinks to leave room.
    const maxName = w - 230 - 84 - 12 - 78 - 8;
    fitWidth(name, maxName);
    const detail = b.save
      ? `Village Hall ${th}  ·  Wave ${Math.max(1, b.wave || 0)}  ·  Best wave survived: ${b.bestWave || 0}`
      : 'New village · not started yet';
    // It has to end before the Select button (x + w - 230): shorter wording, then a smaller font, if it doesn't fit.
    const room = w - 84 - 230;
    const line = s.add.text(x + 84, y + 52, detail, bodyStyle(15, COLORS.inkDim)).setOrigin(0, 0.5);
    if (b.save && line.width > room) line.setText(`Village Hall ${th}  ·  Wave ${Math.max(1, b.wave || 0)}  ·  Best: ${b.bestWave || 0}`);
    fitWidth(line, room);
    m.add(line);
    // Rename, just right of the name.
    const rx = x + 84 + name.displayWidth + 12, rw = 78;
    m.add(new Button(s, rx + rw / 2, y + 24, rw, 28, 'Rename', () => this.rename(b), { color: COLORS.buttonDark, fontSize: 14, radius: 8 }));

    const cy = y + ROW_H / 2 - 1;
    const pick = new Button(s, x + w - 172, cy, 116, 48, active ? 'Selected' : 'Select', () => this.select(b), { color: COLORS.buttonGood, disabledColor: COLORS.button, fontSize: active ? 18 : 21, invalidFeedback: false });
    if (active) pick.setEnabled(false);
    m.add(pick);
    m.add(new Button(s, x + w - 60, cy, 96, 48, 'Delete', () => this.confirmDelete(b), { color: COLORS.buttonDanger, fontSize: 18 }));
  }

  setMessage(text) {
    this.message = text;
    if (this.msg && this.msg.active) this.msg.setText(text);
  }

  /** Select: this village is the one PLAY enters; back to the menu. */
  select(b) {
    this.session.selectBase(b.id);
    this.modal.destroy();
    this.onSelect(b);
  }

  rename(b) {
    promptDialog(this.scene, {
      title: 'Rename Village',
      label: 'Name',
      value: b.name,
      maxLength: BASE_NAME_MAX,
      confirmLabel: 'Rename',
      onConfirm: async (name) => {
        await this.session.renameBase(b.id, name);
        this.message = '';
        this.render();
      }
    });
  }

  confirmDelete(b) {
    const th = b.save ? b.save.townHallLevel || 0 : 0;
    confirmDialog(this.scene, {
      title: 'Delete Village',
      lines: [`Delete “${b.name}”?`, b.save ? `Village Hall ${th}, best wave ${b.bestWave || 0}. This can’t be undone.` : 'This can’t be undone.',
        'Your achievements and leaderboard rank stay.'],
      confirmLabel: 'Delete',
      onConfirm: async () => {
        this.setMessage('Deleting…');
        try {
          await this.session.deleteBase(b.id);
          this.message = '';
        } catch (e) {
          this.message = e.message || String(e);
        }
        this.render();
      }
    });
  }

  newVillage() {
    const n = this.session.bases.length;
    promptDialog(this.scene, {
      title: 'New Village',
      label: 'Name',
      value: `Village ${n + 1}`,
      maxLength: BASE_NAME_MAX,
      confirmLabel: 'Create',
      note: 'Starts from the ruined Village Hall, with the tutorial.',
      onConfirm: async (name) => {
        const b = await this.session.createBase(name); // (and selects it)
        this.select(b);
      }
    });
  }

  /** One village found: name it. Several: pick one first (newest at the top). */
  importLegacy(all) {
    const found = all.slice(0, 6); // the newest few fit the window
    if (found.length === 1) { this.pickDevice(found[0]); return; }
    const s = this.scene, rowH = 64, w = 640;
    const pick = new Modal(s, { width: w, height: 130 + found.length * (rowH + 8) + 20, title: 'Villages in This Browser', header: 56 });
    pick.add(s.add.text(pick.cx, pick.y + 82, 'Pick the village to copy into your account', bodyStyle(17, COLORS.inkDim)).setOrigin(0.5));
    found.forEach((v, i) => {
      const x = pick.x + 20, y = pick.y + 110 + i * (rowH + 8), rw = w - 40;
      const g = pick.add(s.add.graphics());
      g.fillStyle(COLORS.frame, 1).fillRoundedRect(x, y, rw, rowH, 10);
      g.fillStyle(0xe6e0d2, 1).fillRoundedRect(x + 3, y + 3, rw - 6, rowH - 6, 8);
      pick.add(s.add.text(x + 16, y + 20, describeVillage(v.save), bodyStyle(17)).setOrigin(0, 0.5));
      pick.add(s.add.text(x + 16, y + 44, `${v.source}  ·  ${savedWhen(v.save)}`, bodyStyle(14, COLORS.inkDim)).setOrigin(0, 0.5));
      pick.add(new Button(s, x + rw - 70, y + rowH / 2 - 1, 110, 44, v.baseId ? 'Restore' : 'Import', () => { pick.destroy(); this.pickDevice(v); }, { color: COLORS.buttonBlue, fontSize: 19 }));
    });
  }

  /** A backup goes back into its own village; anything else becomes a new one. */
  pickDevice(v) {
    if (v.baseId) this.confirmRestore(v);
    else this.nameImport(v);
  }

  /** Put a backup back into its village (what the village has now is kept as a backup in turn). */
  confirmRestore(v) {
    const b = this.session.baseById(v.baseId);
    if (!b) return;
    confirmDialog(this.scene, {
      title: 'Restore Backup',
      lines: [`Put this copy back into “${b.name}”?`, `${describeVillage(v.save)}  ·  ${savedWhen(v.save)}`,
        'What the village has now is kept as a backup, so nothing is lost.'],
      confirmLabel: 'Restore',
      confirmColor: COLORS.buttonGood,
      width: 620,
      onConfirm: async () => {
        this.setMessage('Restoring…');
        try {
          await this.session.restoreBackup(v.key);
          this.message = '';
        } catch (e) {
          this.message = e.message || String(e);
        }
        this.render();
      }
    });
  }

  nameImport(v) {
    promptDialog(this.scene, {
      title: 'Import Village',
      label: 'Name',
      value: String(v.name || 'My Village').slice(0, BASE_NAME_MAX),
      maxLength: BASE_NAME_MAX,
      confirmLabel: 'Import',
      note: `${describeVillage(v.save)}. The original stays where it is.`,
      onConfirm: async (name) => {
        await this.session.importLegacy(name, v.key);
        this.message = '';
        this.render();
      }
    });
  }
}
