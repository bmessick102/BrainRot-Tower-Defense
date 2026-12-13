// The page switcher every window shares (v0.19.5 look, a component since v0.19.8): rounded blue arrows that grey out
// on the first and last page, with "2 / 5" in the game's bold type between them. What's New, How to Play,
// Achievements, the Fuel Station and the Profile use it; page math is src/logic/paging.js.
import { Button } from './Button.js';
import { COLORS, textStyle } from '../theme.js';

/**
 * Arrows and a count centered on (x, y). Returns the three objects for the caller to add to its window, page or
 * container. `onPage(n)` gets the new page number.
 * @param {Phaser.Scene} scene
 * @param {object} o
 * @param {number} o.page  the page showing, from 0
 * @param {number} o.pages how many pages
 * @param {(page: number) => void} o.onPage
 * @param {number} [o.spread] from the center to each arrow's center
 * @param {number} [o.w] arrow width
 * @param {number} [o.h] arrow height
 * @param {number} [o.size] the count's font size
 */
export function addPager(scene, { x, y, page, pages, onPage, spread = 65, w = 52, h = 46, size = 19 }) {
  const arrow = { radius: 10, color: COLORS.buttonBlue, disabledColor: COLORS.buttonBlueDisabled };
  const prev = new Button(scene, x - spread, y, w, h, '', () => onPage(page - 1), { icon: 'left', ...arrow }).setEnabled(page > 0);
  const next = new Button(scene, x + spread, y, w, h, '', () => onPage(page + 1), { icon: 'right', ...arrow }).setEnabled(page < pages - 1);
  const count = scene.add.text(x, y - 2, `${page + 1} / ${pages}`, textStyle(size)).setOrigin(0.5);
  return [prev, next, count];
}
