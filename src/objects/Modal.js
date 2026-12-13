// A window over a dim backdrop, in the same look as Settings: light stone body, slate header with the title,
// red X to close (and ESC: only the top window closes). Content added with add() is cleared by clear().
// Plus two ready-made dialogs: confirmDialog (yes / no) and promptDialog (type a name).
import { Button } from './Button.js';
import { drawWindow, fitWidth, fitIcon, drawCard, drawTray } from './uiDraw.js';
import { addTextField } from './TextField.js';
import { animateDots } from './waitingDots.js';
import { COLORS, bodyStyle, textStyle } from '../theme.js';
import { VIEW } from '../renderScale.js';

const open = []; // every open Modal, oldest first

export class Modal {
  /** True while any Modal is open in `scene`. */
  static isOpen(scene) { return open.some((m) => m.scene === scene); }

  /**
   * @param {Phaser.Scene} scene
   * @param {object} o
   * @param {number} o.width
   * @param {number} o.height
   * @param {string} o.title
   * @param {number} [o.y] top edge (centered when left out)
   * @param {number} [o.depth]
   * @param {boolean} [o.closable] X button + ESC (default true)
   * @param {() => void} [o.onClose]
   */
  constructor(scene, { width, height, title, y = null, depth = 1000, header = 60, closable = true, onClose = null }) {
    this.scene = scene;
    this.w = width;
    this.h = height;
    this.header = header;
    // Stacked dialogs sit above every window still open (v0.19.7: above the top one too, after a lower one closed).
    this.depth = Math.max(depth + open.length * 10, ...open.map((o) => o.depth + 10));
    this.onClose = onClose;
    const { width: sw, height: sh } = VIEW;
    this.x = Math.round(sw / 2 - width / 2);
    this.y = y === null ? Math.round(sh / 2 - height / 2) : y;
    this.cx = sw / 2;

    const shade = scene.add.rectangle(0, 0, sw, sh, 0x000000, 0.6).setOrigin(0).setInteractive();
    const g = scene.add.graphics();
    drawWindow(g, this.x, this.y, width, height, { header });
    this.titleText = scene.add.text(this.cx, this.y + 4 + header / 2, title, textStyle(Math.round(header * 0.53))).setOrigin(0.5);
    this.frame = [shade, g, this.titleText];
    this.setTitle(title);
    if (closable) {
      this.frame.push(new Button(scene, this.x + width - 14, this.y + 14, 52, 50, '', () => this.close(), { color: COLORS.buttonDanger, icon: 'x', radius: 10 }));
    }
    this.frame.forEach((o) => o.setDepth(this.depth));
    this.content = [];
    open.push(this);
    if (closable && scene.input.keyboard) {
      this.onEsc = () => { if (open[open.length - 1] === this) this.close(); };
      scene.input.keyboard.on('keydown-ESC', this.onEsc);
    }
    // A scene that shuts down takes its windows with it.
    scene.events.once('shutdown', this.onShutdown = () => this.destroy());
  }

  /**
   * A new height, staying centered (the RV Lab window grows for a merged type's Mastery row). Redraws the frame and moves
   * the title and close button; content uses m.y, so redraw it after.
   */
  resize(height) {
    if (!this.frame || height === this.h) return this;
    const sh = VIEW.height;
    const dy = Math.round(sh / 2 - height / 2) - this.y;
    this.h = height;
    this.y += dy;
    const [, g, title, close] = this.frame;
    g.clear();
    drawWindow(g, this.x, this.y, this.w, height, { header: this.header });
    title.y += dy;
    if (close) close.y += dy;
    return this;
  }

  setTitle(text) {
    this.titleText.setText(text).setScale(1);
    const room = this.w - 150; // clear of the close button on the right (and balanced on the left)
    fitWidth(this.titleText, room);
    return this;
  }

  /** Add content objects (drawn above the window). Returns the first one for chaining convenience. */
  add(...objs) {
    const list = objs.flat();
    for (const o of list) {
      if (o.setDepth) o.setDepth(this.depth + 1);
      this.content.push(o);
    }
    return list[0];
  }

  /** Remove all content (keeps the window). */
  clear() {
    this.content.forEach((o) => o.destroy());
    this.content = [];
  }

  close() {
    if (!this.frame) return;
    this.destroy();
    if (this.onClose) this.onClose();
  }

  destroy() {
    if (!this.frame) return;
    const i = open.indexOf(this);
    if (i >= 0) open.splice(i, 1);
    if (this.onEsc && this.scene.input.keyboard) this.scene.input.keyboard.off('keydown-ESC', this.onEsc);
    if (this.onShutdown) this.scene.events.off('shutdown', this.onShutdown);
    this.clear();
    this.frame.forEach((o) => o.destroy());
    this.frame = null;
  }
}

// v0.19.7 (Brady: every window in the RV Lab / Fuel Station look): the two dialogs below put their text on a light card
// with a colored band (the confirm button's color) and their buttons in the recessed tray at the bottom.
const CARD_TOP = 74, TRAY_H = 80, PAD = 20;

/**
 * Yes / no question. `lines`: the question text (string or array; the first line is drawn bigger and bold).
 * onConfirm runs after the dialog closes. Returns the Modal.
 */
export function confirmDialog(scene, { title, lines, confirmLabel = 'OK', confirmColor = COLORS.buttonDanger, cancelLabel = 'Cancel', onConfirm, onCancel = null, width = 540, costs = null }) {
  const list = Array.isArray(lines) ? lines : [lines];
  const m = new Modal(scene, { width, height: 300, title, header: 56, onClose: onCancel });
  const g = m.add(scene.add.graphics()); // (made first, so the card is drawn under the text)
  const texts = list.map((line, i) => m.add(scene.add.text(m.cx, 0, line, bodyStyle(i === 0 ? 21 : 17, i === 0 ? COLORS.ink : COLORS.inkDim,
    { align: 'center', fontStyle: i === 0 ? 'bold' : 'normal', wordWrap: { width: width - PAD * 2 - 44 }, lineSpacing: 2 })).setOrigin(0.5, 0)));
  const textH = texts.reduce((h, t, i) => h + t.height + (i ? 10 : 0), 0);
  const cardH = textH + 44;
  m.resize(CARD_TOP + cardH + 14 + TRAY_H + 18);
  drawCard(g, m.x + PAD, m.y + CARD_TOP, width - PAD * 2, cardH, { band: confirmColor });
  let y = m.y + CARD_TOP + 26;
  for (const t of texts) { t.setY(y); y += t.height + 10; }
  const ty = m.y + CARD_TOP + cardH + 14;
  drawTray(g, m.x + PAD, ty, width - PAD * 2, TRAY_H);
  const by = ty + TRAY_H / 2 - 1;
  const confirm = m.add(new Button(scene, m.cx - 118, by, 206, 54, confirmLabel, () => { m.destroy(); onConfirm(); }, { color: confirmColor, fontSize: 21 }));
  if (costs?.length) confirm.setCosts(costs, confirmLabel);
  m.add(new Button(scene, m.cx + 118, by, 206, 54, cancelLabel, () => m.close(), { color: COLORS.buttonDark, fontSize: 21 }));
  return m;
}

/**
 * An explainer with one OK button (v0.20): `rows` of { icon (texture key), title, text } on the light card, each icon on
 * the left. Opened by the small info buttons (ProfileWindow's Prestige and Overdrive). Returns the Modal.
 */
export function infoDialog(scene, { title, rows, width = 560, okLabel = 'Got it' }) {
  const m = new Modal(scene, { width, height: 300, title, header: 56 });
  const g = m.add(scene.add.graphics());
  const ICON = 46, textX = m.x + PAD + 22 + ICON + 14, textW = width - (textX - m.x) - PAD - 22;
  const y0 = m.y, objs = [];
  let y = m.y + CARD_TOP + 20;
  const placed = rows.map((r) => {
    const head = m.add(scene.add.text(textX, y, r.title, bodyStyle(18, COLORS.ink, { fontStyle: 'bold' })));
    const body = m.add(scene.add.text(textX, y + head.height + 2, r.text, bodyStyle(15, COLORS.inkDim, { wordWrap: { width: textW }, lineSpacing: 2 })));
    objs.push(head, body);
    const h = Math.max(ICON, head.height + 2 + body.height);
    if (r.icon && scene.textures.exists(r.icon)) objs.push(fitIcon(m.add(scene.add.image(m.x + PAD + 22 + ICON / 2, y + ICON / 2 + 2, r.icon)), ICON));
    const top = y;
    y += h + 16;
    return { top, h };
  });
  const cardH = y - (m.y + CARD_TOP) + 4;
  m.resize(CARD_TOP + cardH + 14 + TRAY_H + 18);
  // resize centers the window again: move what's placed by as much.
  const dy = m.y - y0;
  for (const o of objs) o.y += dy;
  for (const p of placed) p.top += dy;
  drawCard(g, m.x + PAD, m.y + CARD_TOP, width - PAD * 2, cardH, { band: COLORS.buttonBlue });
  for (const p of placed.slice(1)) g.lineStyle(1, 0x000000, 0.08).lineBetween(m.x + PAD + 18, p.top - 8, m.x + width - PAD - 18, p.top - 8);
  const ty = m.y + CARD_TOP + cardH + 14;
  drawTray(g, m.x + PAD, ty, width - PAD * 2, TRAY_H);
  m.add(new Button(scene, m.cx, ty + TRAY_H / 2 - 1, 220, 54, okLabel, () => m.close(), { color: COLORS.buttonGood, fontSize: 21 }));
  return m;
}

/**
 * Ask for a short text (a village name). onConfirm(value, setError, setBusy) may be async: the dialog stays
 * open (buttons disabled) until it resolves; throw or call setError to show a message and keep it open.
 */
export function promptDialog(scene, { title, label, value = '', placeholder = '', maxLength = 20, confirmLabel = 'OK', note = '', onConfirm, onCancel = null }) {
  const width = 540, cardH = note ? 132 : 104;
  const height = CARD_TOP + cardH + 14 + TRAY_H + 18;
  const m = new Modal(scene, { width, height, title, header: 56, onClose: onCancel });
  const g = m.add(scene.add.graphics());
  drawCard(g, m.x + PAD, m.y + CARD_TOP, width - PAD * 2, cardH, { band: COLORS.buttonGood });
  const rowY = m.y + CARD_TOP + 40;
  m.add(scene.add.text(m.x + PAD + 22, rowY, label, textStyle(19)).setOrigin(0, 0.5));
  const labelW = 110;
  const submit = async () => {
    if (ok.enabled === false) return;
    const v = field.value.trim();
    if (!v) { msg.setText('Type a name first.'); return; }
    ok.setEnabled(false); cancel.setEnabled(false); msg.setColor(COLORS.inkDim).setText('Working…');
    try {
      await onConfirm(v);
      m.destroy();
    } catch (e) {
      if (!m.frame) return;
      ok.setEnabled(true); cancel.setEnabled(true);
      msg.setColor(COLORS.inkBad).setText(e && e.message ? e.message : String(e));
    }
  };
  const fieldX = m.x + PAD + 22 + labelW;
  const field = m.add(addTextField(scene, fieldX, rowY, m.x + width - PAD - 18 - fieldX, { value, placeholder, maxLength, onEnter: submit }));
  const msg = m.add(animateDots(scene, scene.add.text(m.cx, rowY + 40, '', bodyStyle(16, COLORS.inkBad, { align: 'center', wordWrap: { width: width - 80 } })).setOrigin(0.5))); // ("Working…" animates)
  if (note) m.add(scene.add.text(m.cx, rowY + 68, note, bodyStyle(15, COLORS.inkDim, { align: 'center', wordWrap: { width: width - 80 } })).setOrigin(0.5));
  const ty = m.y + CARD_TOP + cardH + 14;
  drawTray(g, m.x + PAD, ty, width - PAD * 2, TRAY_H);
  const by = ty + TRAY_H / 2 - 1;
  const ok = m.add(new Button(scene, m.cx - 118, by, 206, 54, confirmLabel, submit, { color: COLORS.buttonGood, fontSize: 21 }));
  const cancel = m.add(new Button(scene, m.cx + 118, by, 206, 54, 'Cancel', () => m.close(), { color: COLORS.buttonDark, fontSize: 21 }));
  scene.time.delayedCall(50, () => { if (m.frame) field.focus(); });
  return m;
}
