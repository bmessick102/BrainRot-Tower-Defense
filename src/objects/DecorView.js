// The village's trees, groves and fireflies (v0.16, logic/decor.js), shared by GameScene (your village) and VisitScene
// (someone else's, read-only).
//  - Trees and groves stand on their tiles like buildings (depth-sorted with them by their front corner), tinted with the
//    time of day.
//  - Fireflies: hidden by day; as night falls (nightAmount) their glow fades in, and each dot glows, flickers on its own
//    and drifts slowly (additive). A building standing on them hides them.
//  - Removing a tree: it tips over and fades, with a puff of leaves (fall()); rocks sink and crumble in grey dust.
//  - v0.19.5: a piece growing back (logic/decor.js stepDecorRegrow) pops up out of the ground with a puff (grow()).
import { gridToScreen } from '../logic/iso.js';
import { decorKind, decorId, coveredTiles } from '../logic/decor.js';
import { MAP } from '../mapTiles.js';
import { darkness } from './DayNight.js';

// Picture keys and how each stands on its tiles. width: the picture's width in tiles' widths (the canopy reaches past its
// tile; the trunk and its flowers sit on it). base: the share of the picture's height (from its top) that goes on the
// footprint's ground point, `front` of the way from its center to its front corner. Measured on the game copies (deco_tree
// 256 x 410, deco_grove 256 x 272): the tree's roots and flowers end ~4% above its bottom edge, the grove's stones ~3%.
export const DECOR_ART = {
  tree: { key: 'deco_tree', width: 1.15, base: 0.97, front: 0.45 },     // (v0.16.1: 1.45 before, Brady: smaller)
  // v0.22.3 (Brady: its base fits the 2 x 2 board): its ground patch (rocks, mushrooms, ferns) is a diamond as wide as the
  // picture, so the picture is the footprint's width (1.15 before, v0.16.1; 1.05 before that) and its bottom edge sits 0.81
  // of the way to the front corner (it sat 0.53 of the way, the patch behind the board): checked on the map with the board
  // drawn, only the ferns' tips reach its side corners.
  grove: { key: 'deco_grove', width: 1.0, base: 1, front: 0.81 },
  fireflies: { key: 'deco_fireflies', width: 1.6 },
  // v0.19.5 (Brady's picture, 256 x 191). v0.22.3 (Brady: inside the one tile it's on): 1.2 tiles wide before, it spilled
  // over its tile. Measured from the picture's grass patch (each column's lowest pixel and the patch's sides in its lower
  // 45%), the largest that stays inside 96% of the tile's diamond is 0.76 of a tile wide, its bottom edge 0.74 of the way
  // from the tile's center to its front corner.
  rocks: { key: 'deco_rocks', width: 0.76, base: 1, front: 0.74 }
};
const FIREFLY_DEPTH = 4900;   // over buildings and enemies, under labels
const DOTS = 7;               // dots per firefly group
const LEAVES = [0x3f9a3a, 0x63b84a, 0x2f7d34, 0x9bd06a];
const ROCK_BITS = [0x8a8f96, 0xb4b8bd, 0x6c7178, 0x7fa05a];

/** A village's decor on the map. `list` is read again by sync() (removed pieces disappear). */
export class DecorLayer {
  constructor(scene) {
    this.scene = scene;
    this.pieces = new Map(); // decorId -> { d, sprite, dots }
    this.dotGfx = scene.add.graphics().setDepth(FIREFLY_DEPTH + 1).setBlendMode('ADD');
    this.covered = new Set();
  }

  /** Make / drop sprites to match `list` ({ kind, col, row }). */
  setList(list) {
    const keep = new Set();
    for (const d of list || []) {
      const id = decorId(d);
      keep.add(id);
      if (this.pieces.has(id)) continue;
      const art = DECOR_ART[d.kind];
      if (!art || !this.scene.textures.exists(art.key)) continue;
      const n = decorKind(d.kind).size;
      const sprite = this.scene.add.image(0, 0, art.key);
      const w = n * MAP.tileWidth * art.width;
      sprite.setDisplaySize(w, (w * sprite.frame.height) / sprite.frame.width);
      if (d.kind === 'fireflies') {
        const c = gridToScreen(d.col + 0.5, d.row + 0.5);
        sprite.setOrigin(0.5, 0.75).setPosition(c.x, c.y).setDepth(FIREFLY_DEPTH).setBlendMode('ADD').setAlpha(0);
        const dots = [];
        for (let i = 0; i < DOTS; i++) {
          dots.push({ ox: (Math.random() - 0.5) * w * 0.8, oy: -Math.random() * w * 0.45, ph: Math.random() * 6.28, sp: 0.6 + Math.random() * 0.8, r: 2 + Math.random() * 1.6 });
        }
        this.pieces.set(id, { d, sprite, dots, x: c.x, y: c.y });
      } else {
        const center = gridToScreen(d.col + n / 2, d.row + n / 2), front = gridToScreen(d.col + n, d.row + n);
        sprite.setOrigin(0.5, art.base).setPosition(center.x + (front.x - center.x) * art.front, center.y + (front.y - center.y) * art.front);
        sprite.setDepth(d.col + d.row + 2 * n - 0.02); // like a building on the same tiles (BuildingView.placeBuildingSprite)
        this.pieces.set(id, { d, sprite });
      }
    }
    for (const [id, p] of this.pieces) if (!keep.has(id) && !p.falling) { p.sprite.destroy(); this.pieces.delete(id); }
  }

  /** Fireflies under a building hide (call when the layout changes). */
  layout(buildings) {
    this.covered = coveredTiles(buildings || []);
  }

  /** Each frame: tint by the time of day; fireflies by night. */
  update(time, night, tint) {
    const dark = darkness(night || 0);
    const g = this.dotGfx;
    g.clear();
    for (const p of this.pieces.values()) {
      if (p.falling) continue;
      if (p.d.kind !== 'fireflies') { p.sprite.setTint(tint ?? 0xffffff); continue; }
      const hidden = this.covered.has(p.d.col * 100 + p.d.row);
      const a = hidden ? 0 : dark;
      p.sprite.setVisible(a > 0.01).setAlpha(a * (0.55 + 0.15 * Math.sin(time * 0.002 + p.dots[0].ph)));
      if (a <= 0.01) continue;
      for (const dot of p.dots) {
        const t = time * 0.001 * dot.sp + dot.ph;
        const x = p.x + dot.ox + Math.sin(t * 0.7) * 6, y = p.y + dot.oy + Math.cos(t * 0.5) * 4;
        const flick = Math.max(0, 0.45 + 0.55 * Math.sin(t * 3.1) * Math.sin(t * 1.7 + 1));
        g.fillStyle(0xfff27a, 0.18 * a * flick).fillCircle(x, y, dot.r * 3.2);
        g.fillStyle(0xfffbd0, 0.9 * a * flick).fillCircle(x, y, dot.r);
      }
    }
  }

  /** The tree or grove whose picture is under world point (x, y) (frontmost first), or null. */
  hitTest(wx, wy) {
    const list = [...this.pieces.values()].filter((p) => p.d.kind !== 'fireflies' && !p.falling).sort((a, b) => b.sprite.depth - a.sprite.depth);
    for (const p of list) {
      const s = p.sprite, left = s.x - s.displayWidth / 2, top = s.y - s.displayHeight * s.originY;
      if (wx < left || wx > left + s.displayWidth || wy < top || wy > top + s.displayHeight) continue;
      const px = Math.floor(((wx - left) / s.displayWidth) * s.frame.width), py = Math.floor(((wy - top) / s.displayHeight) * s.frame.height);
      const alpha = this.scene.textures.getPixelAlpha(px, py, s.texture.key, s.frame.name);
      if (alpha === null || alpha === undefined || alpha > 40) return p.d;
    }
    return null;
  }

  /** A puff of `count` small bits from around (x, y): leaves for trees, grey dust and pebbles for rocks. */
  puff(x, y, n, depth, colors, count = 16) {
    const scene = this.scene;
    for (let i = 0; i < count * n; i++) {
      const bit = scene.add.ellipse(x + (Math.random() - 0.5) * 30 * n, y - Math.random() * 30 * n, 7, 4,
        colors[i % colors.length]).setDepth(depth).setAngle(Math.random() * 180);
      scene.tweens.add({
        targets: bit, x: bit.x + (Math.random() - 0.5) * 70 * n, y: bit.y - 10 - Math.random() * 30 * n, angle: bit.angle + 200,
        alpha: 0, duration: 650 + Math.random() * 350, ease: 'Quad.easeOut', onComplete: () => bit.destroy()
      });
    }
  }

  /** v0.19.5: a piece that grew back (setList made its sprite): it pops up from the ground with a puff. */
  grow(d) {
    const p = this.pieces.get(decorId(d));
    if (!p || p.d.kind === 'fireflies') return;
    const s = p.sprite, sx = s.scaleX, sy = s.scaleY;
    s.setScale(sx * 0.2, 0.05 * sy);
    this.scene.tweens.add({ targets: s, scaleX: sx, scaleY: sy, duration: 520, ease: 'Back.easeOut' });
    const n = decorKind(d.kind).size, c = gridToScreen(d.col + n / 2, d.row + n / 2);
    this.puff(c.x, c.y, n, s.depth + 0.01, d.kind === 'rocks' ? ROCK_BITS : LEAVES, 10);
  }

  /** A removed tree: it tips over away from the camera's left, fades, and leaves a puff of leaves. Rocks sink and
   *  crumble in a puff of grey dust instead. */
  fall(d) {
    const p = this.pieces.get(decorId(d));
    if (!p) return;
    p.falling = true;
    const s = p.sprite, scene = this.scene;
    if (d.kind === 'rocks') {
      const n = decorKind(d.kind).size, c = gridToScreen(d.col + n / 2, d.row + n / 2);
      scene.tweens.add({ targets: s, scaleY: s.scaleY * 0.25, scaleX: s.scaleX * 1.1, alpha: 0, duration: 480, ease: 'Quad.easeIn',
        onComplete: () => { s.destroy(); this.pieces.delete(decorId(d)); } });
      this.puff(c.x, c.y, n, s.depth + 0.01, ROCK_BITS, 18);
      return;
    }
    const dir = Math.random() < 0.5 ? -1 : 1;
    scene.tweens.add({ targets: s, angle: 78 * dir, duration: 520, ease: 'Quad.easeIn' });
    scene.tweens.add({ targets: s, alpha: 0, delay: 360, duration: 300, onComplete: () => { s.destroy(); this.pieces.delete(decorId(d)); } });
    const n = decorKind(d.kind).size;
    const c = gridToScreen(d.col + n / 2, d.row + n / 2);
    scene.time.delayedCall(420, () => this.puff(c.x, c.y, n, s.depth + 0.01, LEAVES));
  }

  destroy() {
    for (const p of this.pieces.values()) p.sprite.destroy();
    this.pieces.clear();
    this.dotGfx.destroy();
  }
}
