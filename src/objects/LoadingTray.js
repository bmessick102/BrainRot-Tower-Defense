// The loading tray (v0.20.x, Brady: a Clash-style loading screen in the game's look): a dark rounded tray across the
// bottom of the screen, a thick purple bar on its top edge with a gold "Loading" tag over it, and one line of text
// inside: story lines and tips in turn (loadingTips.js pickLoadingLine). BootScene shows it while the files load and
// AuthScene keeps it up while it connects, so the player sees one bar from start to the menu: the files fill it to
// LOAD_SHARE, connecting takes it the rest of the way. Where the bar is and which line shows carry over between the
// two scenes through the game registry.
import { COLORS, textStyle, shade } from '../theme.js';
import { pickLoadingLine } from '../loadingTips.js';
import { clampHeight } from './uiDraw.js';

/** How much of the bar loading the files fills; connecting fills the rest. */
export const LOAD_SHARE = 0.9;
const LINE_MS = 4500;          // how long each line stays up
const PURPLE = 0x9b4fd6;
const REG = { progress: 'loadingTrayProgress', line: 'loadingTrayLine', count: 'loadingTrayCount' };
// Layout on the 1280 x 720 view.
export const TRAY = { x: 64, y: 606, w: 1152, h: 96, bar: { w: 700, h: 36 }, lineW: 1060 };

/** The bar: a dark frame and trough, a glossy purple fill (p = 0..1) and a shine. */
function drawBar(g, x, y, w, h, p) {
  const r = h / 2;
  g.clear();
  g.fillStyle(0x000000, 0.4).fillRoundedRect(x + 1, y + 4, w, h, r);
  g.fillStyle(COLORS.frame, 1).fillRoundedRect(x, y, w, h, r);
  const ix = x + 4, iy = y + 4, iw = w - 8, ih = h - 8, ir = ih / 2;
  g.fillStyle(0x241a30, 1).fillRoundedRect(ix, iy, iw, ih, ir);
  g.fillStyle(0x000000, 0.35).fillRoundedRect(ix, iy, iw, ih * 0.4, { tl: ir, tr: ir, bl: 0, br: 0 });
  const fw = Math.max(0, Math.min(1, p)) * iw;
  if (fw <= 0) return;
  const w2 = Math.max(ih, fw); // never thinner than a circle, so the rounded ends stay round
  g.fillStyle(shade(PURPLE, 0.7), 1).fillRoundedRect(ix, iy, w2, ih, ir);
  g.fillStyle(PURPLE, 1).fillRoundedRect(ix, iy, w2, ih - 4, (ih - 4) / 2);
  g.fillStyle(0xffffff, 0.35).fillRoundedRect(ix + 6, iy + 3, Math.max(0, w2 - 12), ih * 0.3, ih * 0.15);
}

/**
 * Put the tray up in `scene` at `depth`. Returns { setProgress(p), progress, setLabel(text), pulse(on), destroy() }.
 * The bar starts where the last tray left it (registry), and the line keeps rotating every LINE_MS.
 */
export function addLoadingTray(scene, { depth = 1000, label = 'Loading' } = {}) {
  const reg = scene.registry, T = TRAY, cx = T.x + T.w / 2;
  const objs = [];
  const add = (o) => { objs.push(o.setDepth(depth + objs.length)); return o; };

  // A soft shade up from the bottom edge, so the tray reads over any picture.
  const shadeG = add(scene.add.graphics());
  for (let i = 0; i < 16; i++) shadeG.fillStyle(0x000000, 0.028 * (i + 1)).fillRect(0, 560 + i * 10, 1280, 10);

  const tray = add(scene.add.graphics());
  tray.fillStyle(0x000000, 0.35).fillRoundedRect(T.x + 2, T.y + 6, T.w, T.h, 20);
  tray.fillStyle(COLORS.frame, 1).fillRoundedRect(T.x, T.y, T.w, T.h, 20);
  tray.fillStyle(0x2a2236, 0.9).fillRoundedRect(T.x + 3, T.y + 3, T.w - 6, T.h - 6, 18);
  tray.fillStyle(0xffffff, 0.06).fillRoundedRect(T.x + 10, T.y + 6, T.w - 20, 14, 8);

  const bar = { x: cx - T.bar.w / 2, y: T.y - T.bar.h / 2, w: T.bar.w, h: T.bar.h };
  const barG = add(scene.add.graphics());
  // The gold tag over the bar's middle, "Loading" / "Connecting" / "Tap to start".
  const tagG = add(scene.add.graphics());
  const tag = add(scene.add.text(cx, bar.y - 16, label, textStyle(22)).setOrigin(0.5));
  const drawTag = () => {
    const w = tag.width + 34, h = 30, x = cx - w / 2, y = tag.y - h / 2 - 1;
    tagG.clear();
    tagG.fillStyle(COLORS.frame, 1).fillRoundedRect(x, y, w, h, 11);
    tagG.fillStyle(0xd9a21b, 1).fillRoundedRect(x + 2, y + 2, w - 4, h - 4, 10);
    tagG.fillStyle(0xffffff, 0.25).fillRoundedRect(x + 6, y + 4, w - 12, 7, 4);
  };
  drawTag();

  const lineY = T.y + T.h / 2 + 10;
  const line = add(scene.add.text(cx, lineY, '', textStyle(21, COLORS.text, { align: 'center', wordWrap: { width: T.lineW }, lineSpacing: 2 })).setOrigin(0.5));
  const showLine = (text) => {
    line.setFontSize(21).setText(text);
    if (line.height > T.h - 34) line.setFontSize(18);
    clampHeight(line, T.h - 30);
    reg.set(REG.line, text);
  };
  showLine(reg.get(REG.line) || pickLoadingLine(0));
  const rotate = scene.time.addEvent({
    delay: LINE_MS, loop: true,
    callback: () => scene.tweens.add({
      targets: line, alpha: 0, duration: 220, yoyo: true,
      onYoyo: () => {
        const n = (reg.get(REG.count) || 0) + 1;
        reg.set(REG.count, n);
        showLine(pickLoadingLine(n, line.text));
      }
    })
  });

  let progress = reg.get(REG.progress) || 0, pulseTween = null;
  drawBar(barG, bar.x, bar.y, bar.w, bar.h, progress);
  const api = {
    get progress() { return progress; },
    /** Fill the bar to p (0..1); it never goes back. */
    setProgress(p) {
      progress = Math.max(progress, Math.min(1, p));
      reg.set(REG.progress, progress);
      if (barG.scene) drawBar(barG, bar.x, bar.y, bar.w, bar.h, progress);
      return api;
    },
    /** Ease the bar up to p over `ms`. */
    fillTo(p, ms = 600) {
      const from = { v: progress };
      scene.tweens.add({ targets: from, v: p, duration: ms, ease: 'Sine.easeOut', onUpdate: () => api.setProgress(from.v) });
      return api;
    },
    setLabel(text) {
      if (tag.scene) { tag.setText(text); drawTag(); }
      return api;
    },
    /** The tag gently pulses ("Tap to start"). */
    pulse(on = true) {
      if (pulseTween) { pulseTween.stop(); pulseTween = null; tag.setScale(1); }
      if (on) pulseTween = scene.tweens.add({ targets: tag, scale: 1.08, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      return api;
    },
    destroy() {
      rotate.remove();
      if (pulseTween) pulseTween.stop();
      objs.forEach((o) => { if (o.scene) o.destroy(); });
    }
  };
  return api;
}
