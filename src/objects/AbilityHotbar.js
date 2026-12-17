// The ability hotbar (UIScene, bottom middle): one slot per ability the player triggers by hand, from
// src/logic/hotbar.js: Brisket Feast, the Hatsune Queen's Encore Cloak, DJ Babyface's Drop the Beat, and the brewed Fuel Station spells. It shows
// while a wave is coming or on (and there is something to put on it). v0.18.1 (Brady: in the game's look): the cream
// window and tray of the edit-mode hotbar, the slots in two groups (Abilities: heroes and DJ booths; Spells) under
// glossy name pills like What's New's sections, and every slot the same tile as the RV Lab's type strip: a framed cream
// face with its icon, a slate key chip, the red count badge, charge pips (or the DJ's hype bar) in the slot's color,
// warm gold with a pulsing gold ring when ready, grey when not, and a sleeping hero's seconds left over it. A
// tooltip on hover. Clicking a slot (or pressing its number) uses it; a spell starts aiming on the map
// (GameScene.beginSpellAim: click the map to cast, right click / Esc / the slot again to cancel).
import { drawWindow, drawBadge, fitIcon, fitWidth, drawGuideRing, drawGuideArrow, drawTray, drawCard, drawHeaderBand, drawLabelPill } from './uiDraw.js';
import { spellStats, levelPower, fuelLevel } from '../logic/spells.js';
import { IS_TOUCH } from '../device.js';
import { spellIconTexture, SPELL_COLORS } from './SpellIcons.js';
import { Modal } from './Modal.js';
import { COLORS, bodyStyle, textStyle, shade } from '../theme.js';
import { TEX } from '../assetKeys.js';
import { playClick, playInvalid } from '../audio.js';
import { hotbarSlots, slotForKey } from '../logic/hotbar.js';
import { ensureEncoreTextures, ENCORE_COLOR } from './EncoreIcon.js';
import { ensureAegisTexture, AEGIS_COLOR } from './AegisIcon.js';
import { ensurePoundTexture, POUND_COLOR } from './PoundIcon.js'; // v0.19
import { EFFECT_COLORS } from '../effectColors.js';

const S = 60, GAP = 8, PAD = 10;          // slot size, gap, panel padding
const GROUP_GAP = 22, TOP = 12;           // room between the two groups (a divider), and above the panel for the name pills
const FACE = 0xf3ecdd, FACE_READY = 0xffe39a, FACE_OFF = 0xd6cfc0, GOLD_RING = 0xffc83a;
const GROUPS = { abilities: { label: 'Abilities', color: 0xe0a21a }, spells: { label: 'Spells', color: 0x8a5cc8 } };
const BOTTOM = 712;                       // the panel's bottom edge on screen
const DEPTH = 450;                        // over the quick bar / info panel (400), under the shop (500) and guide (700)
const TIP_W = 270;
const HOLD_MS = 380; // (v0.24, touch: press this long to read a slot's tooltip)

export class AbilityHotbar {
  constructor(scene, gs, world) {
    this.scene = scene;
    this.gs = gs;
    this.world = world;
    this.c = scene.add.container(0, 0).setDepth(DEPTH).setVisible(false);
    this.bg = scene.add.graphics();
    this.blocker = scene.add.zone(0, 0, 10, 10).setOrigin(0).setInteractive(); // clicks between slots stay off the map
    this.c.add([this.bg, this.blocker]);
    this.slotViews = [];
    this.sig = '';
    this.shownRect = null;
    this.tip = null;
    this.hoverId = null;
    this.avoid = [];                       // screen rects to keep clear of (UIScene: the guide bubble)
    this.extraAvoid = null;                // ...and a tall info panel that couldn't move out of the way
    scene.input.keyboard.on('keydown', (ev) => this.onKey(ev));
    // (v0.24, touch: a tooltip opened by press-and-hold closes at the next tap anywhere)
    if (IS_TOUCH) scene.input.on('pointerdown', () => { if (this.tip && !this.pressed) { this.hoverId = null; this.hideTip(); } });
  }

  /** The panel's screen rect while it shows, else null. */
  rect() {
    return this.c.visible ? this.shownRect : null;
  }

  /** Should the bar show? While a wave counts down or attacks, outside edit mode, with something on it. */
  wanted(slots) {
    const w = this.gs.wave;
    const on = !!w && (w.phase === 'active' || w.phase === 'countdown');
    return on && !this.gs.gameOver && !this.world.editMode && slots.length > 0;
  }

  /** Number keys 1-9 use the slots (F stays a shortcut for Brisket Feast, G for Encore Cloak, H for Arcane Aegis, J for Zero-G). */
  onKey(ev) {
    if (!this.c.visible || Modal.isOpen(this.scene)) return;
    const slots = this.slots || [];
    const key = ev.key;
    const slot = key === 'f' || key === 'F' ? slots.find((s) => s.type === 'feast')
      : key === 'g' || key === 'G' ? slots.find((s) => s.type === 'encore')
        : key === 'h' || key === 'H' ? slots.find((s) => s.type === 'aegis')
          : key === 'j' || key === 'J' ? slots.find((s) => s.type === 'zerog') : slotForKey(slots, key);
    if (slot) this.activate(slot);
  }

  /** Use a slot: Feast and Drop the Beat go off at once; a spell starts (or stops) aiming. */
  activate(slot) {
    const aiming = this.world.spellAim && this.world.spellAim.kind;
    if (slot.type === 'spell' && aiming === slot.kind) { playClick(this.scene); this.world.cancelSpellAim(); return; }
    if (!slot.ready) { playInvalid(this.scene); return; }
    if (slot.type === 'feast') this.gs.useFeast(); // its sound and effects play from the heroFeast event
    else if (slot.type === 'pound') this.gs.usePound(); // ...and Ground Pound's from heroPound (v0.19)
    else if (slot.type === 'encore') this.gs.useEncore(); // ...and Encore Cloak's from queenEncore
    else if (slot.type === 'aegis') this.gs.useAegis(); // ...and Arcane Aegis's from mageAegis
    else if (slot.type === 'zerog') this.gs.useZeroG(); // ...and Zero-G's from caseoZeroG
    else if (slot.type === 'beat') this.gs.dropTheBeat(slot.buildingId);
    else if (slot.type === 'spell') { playClick(this.scene); this.world.beginSpellAim(slot.kind); }
  }

  /**
   * Where the panel goes: bottom middle, nudged sideways (or up) to keep clear of the `avoid` rects (the guide
   * bubble) and `extraAvoid` (a tall info panel with no room to move: UIScene.placeInfoPanel).
   */
  place(w, h, withExtra = true) {
    const list = [...this.avoid, ...(withExtra && this.extraAvoid ? [this.extraAvoid] : [])];
    // Centered, but never under the Edit / Shop buttons on the right (v0.18.1: the groups made it wider).
    let x = Math.max(16, Math.min(Math.round(640 - w / 2), 1004 - w)), y = BOTTOM - h;
    const hit = (r, px, py) => r && px < r.x + r.w + 8 && px + w > r.x - 8 && py < r.y + r.h + 8 && py + h > r.y - 8;
    for (const r of list) {
      if (!hit(r, x, y)) continue;
      // Slide right of it, or left of it, whichever stays on screen (clear of the Edit / Shop buttons on the
      // right); else lift the bar above it.
      const right = r.x + r.w + 8, left = r.x - 8 - w;
      if (right + w <= 1004 && !list.some((o) => o !== r && hit(o, right, y))) x = right;
      else if (left >= 16 && !list.some((o) => o !== r && hit(o, left, y))) x = left;
      else y = r.y - 8 - h;
    }
    return { x, y, w, h };
  }

  /** Where the bar would be without stepping around the info panel (so the panel can decide whether to move). */
  naturalRect() {
    const r = this.rect();
    return r ? this.place(r.w, r.h, false) : null;
  }

  /** Every frame: rebuild when the slots change, otherwise refresh their state. */
  update(time) {
    const slots = hotbarSlots(this.gs);
    this.slots = slots;
    const show = this.wanted(slots);
    if (!show) {
      if (this.c.visible) { this.c.setVisible(false); this.hideTip(); }
      return;
    }
    const sig = slots.map((s) => s.id).join('|');
    const xs = slotXs(slots), w = xs[xs.length - 1] + S + PAD, h = S + PAD * 2 + TOP;
    const r = this.place(w, h);
    if (sig !== this.sig || !this.c.visible) this.build(slots, w, h);
    if (!this.shownRect || r.x !== this.shownRect.x || r.y !== this.shownRect.y) this.c.setPosition(r.x, r.y);
    this.shownRect = r;
    this.c.setVisible(true);
    const aiming = this.world.spellAim && this.world.spellAim.kind;
    slots.forEach((s, i) => this.drawSlot(this.slotViews[i], s, time, s.type === 'spell' && aiming === s.kind));
    if (this.hoverId) {
      const s = slots.find((x) => x.id === this.hoverId);
      if (s) this.showTip(s, slots.indexOf(s)); else this.hideTip();
    }
  }

  build(slots, w, h) {
    const sc = this.scene;
    this.sig = slots.map((s) => s.id).join('|');
    for (const v of this.slotViews) v.c.destroy();
    for (const o of this.groupParts || []) o.destroy();
    this.slotViews = [];
    this.hideTip();
    const xs = this.xs = slotXs(slots);
    this.bg.clear();
    drawWindow(this.bg, 0, TOP, w, h - TOP, { radius: 14 });
    drawTray(this.bg, 6, TOP + 6, w - 12, h - TOP - 12); // (v0.24: the shared tray)
    this.blocker.setSize(w, h);
    if (this.blocker.input) this.blocker.input.hitArea.setSize(w, h);
    // The groups: a divider between them and each one's name on a glossy pill across the panel's top edge.
    this.groupParts = [];
    const pills = sc.add.graphics();
    this.groupParts.push(pills);
    const split = slots.findIndex((s) => s.type === 'spell');
    if (split > 0) this.bg.fillStyle(COLORS.frame, 0.22).fillRoundedRect(xs[split] - GROUP_GAP / 2 - GAP / 2 - 1, TOP + 14, 3, h - TOP - 26, 1.5);
    const groups = [['abilities', 0, split < 0 ? slots.length : split], ['spells', Math.max(0, split), split < 0 ? 0 : slots.length]];
    for (const [key, from, to] of groups) {
      if (to <= from) continue;
      const G = GROUPS[key], mid = (xs[from] + xs[to - 1] + S) / 2;
      const label = sc.add.text(0, TOP - 1, G.label, textStyle(13)).setOrigin(0.5);
      const pw = Math.round(label.width + 20);
      drawLabelPill(pills, Math.round(mid - pw / 2), TOP - 12, pw, 22, G.color); // (v0.24: a label, not a button)
      label.setX(mid);
      this.groupParts.push(label);
    }
    this.c.add(this.groupParts);
    slots.forEach((s, i) => {
      const c = sc.add.container(xs[i], TOP + PAD);
      const glow = sc.add.graphics();
      const face = sc.add.graphics();
      const icon = this.iconFor(s);
      const meter = sc.add.graphics();
      const chip = sc.add.graphics();
      chip.fillStyle(COLORS.frame, 1).fillRoundedRect(-3, -3, 19, 18, 6);
      chip.fillStyle(COLORS.header, 1).fillRoundedRect(-2, -2, 17, 16, 5);
      const key = sc.add.text(6.5, 5.5, String(i + 1), textStyle(12)).setOrigin(0.5);
      const badge = sc.add.graphics();
      const count = sc.add.text(S - 4, 3, '', textStyle(12)).setOrigin(0.5);
      const wait = sc.add.text(S / 2, S / 2 - 4, '', textStyle(20)).setOrigin(0.5);
      const ring = sc.add.graphics();
      const zone = sc.add.zone(0, 0, S, S).setOrigin(0).setInteractive({ useHandCursor: true });
      const cur = () => this.slots.find((x) => x.id === s.id);
      if (!IS_TOUCH) {
        zone.on('pointerover', () => { this.hoverId = s.id; this.showTip(cur() || s, i); });
        zone.on('pointerout', () => { if (this.hoverId === s.id) { this.hoverId = null; this.hideTip(); } });
        zone.on('pointerdown', (p, lx, ly, ev) => { if (ev) ev.stopPropagation(); const c2 = cur(); if (c2) this.activate(c2); });
      } else {
        // v0.24: on a touch screen, press and hold a slot to read its tooltip; a quick tap still uses it.
        zone.on('pointerdown', (p, lx, ly, ev) => {
          if (ev) ev.stopPropagation();
          this.hideTip();
          this.hoverId = null;
          // (held: its tooltip opens with the click sound; let go sooner: pointerup uses it, with its own sound)
          this.pressed = { id: s.id, timer: sc.time.delayedCall(HOLD_MS, () => { this.pressed = null; this.hoverId = s.id; playClick(sc); this.showTip(cur() || s, i); }) };
        });
        zone.on('pointerup', () => {
          const pr = this.pressed;
          if (!pr || pr.id !== s.id) return;
          pr.timer.remove();
          this.pressed = null;
          const c2 = cur();
          if (c2) this.activate(c2);
        });
        zone.on('pointerout', () => { if (this.pressed && this.pressed.id === s.id) { this.pressed.timer.remove(); this.pressed = null; } });
      }
      c.add([glow, face, icon, meter, wait, ring, chip, key, badge, count, zone]);
      this.c.add(c);
      this.slotViews.push({ c, glow, face, icon, meter, wait, key, badge, count, ring, lastBadge: null, lastFace: null });
    });
  }

  /** The slot's picture: the Feast crown and beat art when loaded, the spell's picture (or its drawn icon). */
  iconFor(s) {
    const sc = this.scene;
    const key = s.type === 'spell' ? spellIconTexture(sc, s.kind) : s.type === 'feast' ? TEX.feastReady : s.type === 'pound' ? ensurePoundTexture(sc) : s.type === 'encore' ? ensureEncoreTextures(sc) : s.type === 'aegis' ? ensureAegisTexture(sc) : s.type === 'zerog' ? TEX.zeroGReady : TEX.beatReady;
    if (sc.textures.exists(key)) return fitIcon(sc.add.image(S / 2, S / 2 - 2, key), s.type === 'spell' ? 48 : 44);
    return sc.add.text(S / 2, S / 2 - 3, s.type === 'feast' ? 'FEAST' : s.type === 'pound' ? 'POUND' : s.type === 'encore' ? 'ENCORE' : s.type === 'aegis' ? 'AEGIS' : s.type === 'zerog' ? 'ZERO-G' : 'DROP', textStyle(13, '#ffe2ff')).setOrigin(0.5);
  }

  drawSlot(v, s, time, aiming) {
    if (!v) return;
    const ready = s.ready, lit = ready || aiming;
    const color = slotColor(s);
    // The tile: dark frame, then the face (warm gold when ready or aiming, cream when waiting, grey when it can't be
    // used), with the white shine of the RV Lab's tiles.
    const faceKey = lit ? 'lit' : s.wait ? 'wait' : s.empty ? 'empty' : 'off';
    if (faceKey !== v.lastFace) {
      v.lastFace = faceKey;
      v.face.clear();
      v.face.fillStyle(COLORS.frame, 1).fillRoundedRect(0, 0, S, S, 11);
      v.face.fillStyle(lit ? FACE_READY : s.wait ? FACE : FACE_OFF, 1).fillRoundedRect(2, 2, S - 4, S - 5, 10);
      // v0.24: a band in the slot's own color across the top (its spell's, its hero's), like the windows' cards.
      v.face.fillStyle(color, s.empty ? 0.35 : lit ? 1 : 0.6).fillRoundedRect(2, 2, S - 4, 7, { tl: 10, tr: 10, bl: 0, br: 0 });
      v.face.fillStyle(0xffffff, lit ? 0.35 : 0.25).fillRoundedRect(5, 10, S - 10, 7, 3);
    }
    if (v.icon.setTint) { if (lit) v.icon.clearTint(); else v.icon.setTint(0x8a8a8a); }
    v.icon.setAlpha(lit ? 1 : s.empty ? 0.3 : s.wait ? 0.45 : 0.6);
    v.wait.setText(s.wait ? `${s.wait}s` : '');
    // Along the bottom: a pip per charge (left ones in the slot's color), or the DJ's hype as a bar.
    v.meter.clear();
    if (s.charges) {
      const n = s.charges, left = Math.round((s.meter || 0) * n), pw = (S - 14 - (n - 1) * 3) / n;
      for (let d = 0; d < n; d++) {
        v.meter.fillStyle(COLORS.frame, 0.55).fillRoundedRect(6 + d * (pw + 3), S - 11, pw + 2, 7, 3.5);
        v.meter.fillStyle(d < left ? color : 0xa89f8c, 1).fillRoundedRect(7 + d * (pw + 3), S - 10, pw, 5, 2.5);
      }
    } else if (s.meter !== null && s.meter !== undefined) {
      v.meter.fillStyle(COLORS.frame, 0.55).fillRoundedRect(6, S - 11, S - 12, 7, 3.5);
      v.meter.fillStyle(0xa89f8c, 1).fillRoundedRect(7, S - 10, S - 14, 5, 2.5);
      if (s.meter > 0) v.meter.fillStyle(color, 1).fillRoundedRect(7, S - 10, Math.max(5, (S - 14) * Math.min(1, s.meter)), 5, 2.5);
    }
    // Count badge (spells brewed, charges left).
    const n = s.count;
    if (n !== v.lastBadge) {
      v.lastBadge = n;
      v.badge.clear();
      if (n !== null && n !== undefined) { drawBadge(v.badge, S - 4, 3, 10); v.count.setText(String(n)).setVisible(true); } else v.count.setVisible(false);
    }
    // Aiming: a steady gold ring. The guide's free Karuba Coffee: the guides' ring and arrow. Ready: a pulsing gold
    // ring with a soft glow in the slot's color.
    v.glow.clear();
    v.ring.clear();
    if (aiming) {
      v.ring.lineStyle(7, COLORS.frame, 1).strokeRoundedRect(-4, -4, S + 8, S + 8, 14);
      v.ring.lineStyle(4, GOLD_RING, 1).strokeRoundedRect(-4, -4, S + 8, S + 8, 14);
      v.ring.lineStyle(1.5, 0xffffff, 0.9).strokeRoundedRect(-1.5, -1.5, S + 3, S + 3, 12);
    } else if (s.guide) {
      const k = 0.5 + 0.5 * Math.sin(time * 0.01);
      drawGuideRing(v.ring, 0, 0, S, S, k, { radius: 12, pad: 5 });
      drawGuideArrow(v.ring, S / 2, -14 - Math.abs(Math.sin(time * 0.006)) * 10, 'down', 0.75);
    } else if (ready) {
      const k = 0.5 + 0.5 * Math.sin(time * 0.006);
      v.glow.fillStyle(color, 0.25 + 0.25 * k).fillRoundedRect(-4 - 2 * k, -4 - 2 * k, S + 8 + 4 * k, S + 8 + 4 * k, 14);
      v.ring.lineStyle(5, COLORS.frame, 0.35 + 0.35 * k).strokeRoundedRect(-3, -3, S + 6, S + 6, 13);
      v.ring.lineStyle(3, GOLD_RING, 0.75 + 0.25 * k).strokeRoundedRect(-3, -3, S + 6, S + 6, 13);
    }
  }

  /** Tooltip above a slot: name, key, what it does, and whether it's ready (or why not). */
  showTip(s, i) {
    const sc = this.scene;
    const aiming = this.world.spellAim && this.world.spellAim.kind === s.kind && s.type === 'spell';
    const status = aiming ? 'Click the map to cast · right click or Esc to cancel'
      : s.ready ? (s.type === 'spell' ? 'Ready: click, then click the map' : 'Ready!') : s.reason || '';
    const key = `${s.id}|${status}|${s.desc}`;
    if (this.tip && this.tip.key === key) return;
    this.hideTip();
    const c = sc.add.container(0, 0).setDepth(DEPTH + 5);
    const g = sc.add.graphics();
    const title = sc.add.text(14, 10, `${s.name}`, textStyle(17));
    fitWidth(title, TIP_W - 100);
    const hint = IS_TOUCH ? sc.add.text(0, 0, '') : sc.add.text(TIP_W - 14, 13, `key ${i + 1}${s.type === 'feast' ? ' / F' : s.type === 'encore' ? ' / G' : s.type === 'aegis' ? ' / H' : s.type === 'zerog' ? ' / J' : ''}`, bodyStyle(12, '#d9d4c8', { fontStyle: 'bold' })).setOrigin(1, 0);
    const desc = sc.add.text(14, 44, s.desc || '', bodyStyle(13, COLORS.ink, { wordWrap: { width: TIP_W - 28 }, lineSpacing: 2 }));
    // v0.24: a spell's numbers as it would be cast now, on a strip under the text.
    const nums = s.type === 'spell' ? spellNumbers(this.gs, s.kind) : '';
    const stats = nums ? sc.add.text(14, desc.y + desc.height + 8, nums, bodyStyle(12.5, '#2d5f9a', { fontStyle: 'bold' })) : null;
    const below = stats ? stats.y + stats.height + 6 : desc.y + desc.height + 6;
    const st = sc.add.text(14, below, status, bodyStyle(13, s.ready || aiming ? COLORS.inkGood : COLORS.inkBad, { fontStyle: 'bold', wordWrap: { width: TIP_W - 28 } }));
    const h = st.y + st.height + 12;
    // v0.24: the RV Lab / Fuel Station card with a header band in the slot's color.
    drawCard(g, 0, 0, TIP_W, h, { frameAlpha: 1, radius: 12 });
    drawHeaderBand(g, 4, 4, TIP_W - 8, 32, shade(slotColor(s), 0.8));
    if (stats) { g.fillStyle(0x2d5f9a, 0.08).fillRoundedRect(8, stats.y - 3, TIP_W - 16, stats.height + 6, 6); }
    c.add([g, title, hint, desc, ...(stats ? [stats] : []), st]);
    const r = this.shownRect || { x: 0, y: BOTTOM };
    const sx = r.x + (this.xs ? this.xs[i] : PAD + i * (S + GAP)) + S / 2;
    c.setPosition(Math.max(8, Math.min(1280 - 8 - TIP_W, Math.round(sx - TIP_W / 2))), r.y + TOP - h - 18);
    this.tip = { c, key };
  }

  hideTip() {
    if (this.tip) { this.tip.c.destroy(); this.tip = null; }
  }
}

/** Each slot's x in the panel: one row, with a wider gap (the divider) where the spells start. */
function slotXs(slots) {
  const split = slots.findIndex((s) => s.type === 'spell');
  return slots.map((s, i) => PAD + i * (S + GAP) + (split > 0 && i >= split ? GROUP_GAP : 0));
}

/** A spell's numbers as it would be cast now: "4 tiles · 8 s · power x1.36". */
function spellNumbers(gs, kind) {
  const st = spellStats(gs, kind), power = levelPower(fuelLevel(gs));
  const parts = [`${st.radius} tiles`];
  if (st.duration) parts.push(`${st.duration} s`);
  if (power > 1) parts.push(`power x${power.toFixed(2).replace(/0$/, '')}`);
  return parts.join(' · ');
}

/** The slot's own color: its spell's, or its hero's / the DJ's. */
function slotColor(s) {
  return s.type === 'spell' ? SPELL_COLORS[s.kind] : s.type === 'beat' ? 0xc070ff : s.type === 'encore' ? ENCORE_COLOR
    : s.type === 'aegis' ? AEGIS_COLOR : s.type === 'zerog' ? EFFECT_COLORS.zeroG : s.type === 'pound' ? POUND_COLOR : 0xffb52e;
}
