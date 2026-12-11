// Pause menu row "Tips: On | Off" (v0.18, Brady): first-time tips on or off on this device (saved as ibtd.tips:
// src/logic/save.js loadTipsSetting). It took over from the tip bubble's "No more tips" button, so closing one set of
// tips with the bubble's X no longer has to mean stopping them all. Laid out like the Graphics row (GraphicsToggle.js).
import { Button } from './Button.js';
import { COLORS, textStyle } from '../theme.js';

/**
 * @param {Phaser.Scene} scene
 * @param {object} o
 * @param {number} o.x left end (lines up with the volume sliders' tracks)
 * @param {number} o.y vertical center
 * @param {number} [o.width] total width of the two buttons
 * @param {import('../state/GameState.js').GameState} o.gs
 * @param {number} [o.depth]
 * @returns {Phaser.GameObjects.GameObject[]} everything created
 */
export function addTipsToggle(scene, { x, y, width = 250, gs, depth = 0 }) {
  const gap = 8, h = 40, bw = (width - gap) / 2;
  const name = scene.add.text(x - 18, y, 'Tips', textStyle(20)).setOrigin(1, 0.5);
  const choices = [['On', true], ['Off', false]];
  const buttons = choices.map(([label, on], i) => new Button(scene, x + bw / 2 + i * (bw + gap), y, bw, h, label, () => {
    gs.setTipsOn(on);
    draw();
  }, { fontSize: 17, radius: 10 }));
  const draw = () => buttons.forEach((b, i) => {
    b.color = choices[i][1] === !gs.tipsOff ? COLORS.buttonGood : COLORS.buttonDark;
    b.redraw();
  });
  draw();
  const objs = [name, ...buttons];
  objs.forEach((o) => o.setDepth(depth));
  return objs;
}
