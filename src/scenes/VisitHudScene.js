// The bar over a visited village (VisitScene, v0.7): Back on the left, whose village it is in the middle (name,
// Village Hall, best wave), a switcher for the owner's other villages on the right, and a card for the tapped
// building at the bottom left. v0.7.1: the card looks like the game's own building windows: a slate header with the
// name and gold level, a red X, the building's picture on its blue showcase card with its stats beside it, and
// its researched perks as chips in their path's color.
import Phaser from 'phaser';
import { Button } from '../objects/Button.js';
import { drawHudPill, drawWindow, drawGlossy, fitWidth, fitIcon, addHeroBadge, heroKindOf, fillGradientRounded } from '../objects/uiDraw.js';
import { buildingTextureKey, buildingPictureKey, MERGE_GEAR, showcaseFooting } from '../objects/BuildingView.js';
import { COLORS, bodyStyle, textStyle } from '../theme.js';
import { buildingName, maxLevel, displayName, mergedConfigOf, HERO_TYPES } from '../logic/buildings.js';
import { picksOf, hasAbilities } from '../logic/abilities.js';
import { ABILITIES, PATH_COLORS, MASTERY_BUTTONS } from '../abilityConfig.js';
import { VIEW } from '../renderScale.js';
import { drawStatBars, drawFacts, drawShowcaseTile } from '../objects/PurchasePreview.js';
import { infoBars, infoFacts } from '../objects/UpgradeWindow.js';
import { masteryLevel, masteryTier, masteryPathName } from '../logic/merge.js';
import { abilityIcon } from '../objects/MergeIcons.js';
import { animateDots } from '../objects/waitingDots.js';
import { ownedVillageName } from '../logic/villageName.js';
import { requestImages } from '../assetLoader.js';
import { imagePath } from '../assetPlan.js';

export class VisitHudScene extends Phaser.Scene {
  constructor() {
    super('VisitHudScene');
  }

  init(data) {
    this.visit = data.visit;
    this.statusText = null;
    this.card = null;
  }

  create() {
    const { width } = VIEW;
    // The scene object lives on between visits: once stopped (Back, or switching villages), forget its texts and card.
    // They're destroyed with the scene, and the next VisitScene talks to this object before it is created again
    // (setting text on a destroyed one threw in VisitScene.create: a stuck screen on the second visit).
    this.events.once('shutdown', () => { this.statusText = null; this.card = null; });
    this.add.existing(new Button(this, 74, 40, 120, 48, 'Back', () => this.visit.leave(), { color: COLORS.buttonDanger, fontSize: 20 }));
    this.titleG = this.add.graphics();
    this.title = this.add.text(width / 2, 30, `${this.visit.username}'s village`, textStyle(22)).setOrigin(0.5);
    this.sub = this.add.text(width / 2, 56, '', bodyStyle(15, COLORS.text)).setOrigin(0.5);
    this.statusText = animateDots(this, this.add.text(width / 2, VIEW.height / 2, this.visit.statusMsg || '', textStyle(24)).setOrigin(0.5).setAlign('center')); // ("Loading village…" animates)
    this.card = null;
    this.drawSwitcher();
    this.drawTitle();
    if (this.visit.gs && this.visit.base) this.showVillage(this.visit.base); // the village came in before this started
    this.add.text(width / 2, VIEW.height - 16, 'Visiting: look around, tap a building to see it. Nothing here can be changed.', bodyStyle(14, COLORS.text)).setOrigin(0.5, 1).setAlpha(0.85);
  }

  /** Is the screen point on the HUD (the top bar or the building card)? Then the map ignores it. */
  covers(x, y) {
    if (y < 80) return true;
    const c = this.card;
    return !!(c && c.cardW && x >= c.x && x <= c.x + c.cardW && y >= c.y && y <= c.y + c.cardH);
  }

  setStatus(text) { if (this.statusText) this.statusText.setText(text || ''); }

  drawTitle() {
    const w = Math.max(this.title.displayWidth, this.sub.displayWidth) + 48, x = VIEW.width / 2 - w / 2; // (as drawn, after fitWidth)
    this.titleG.clear();
    drawHudPill(this.titleG, x, 8, w, 64);
  }

  showVillage(base) {
    this.title.setText(ownedVillageName(base.username, base.name)); // (no "Kim's Kim's Village": v0.15.7)
    fitWidth(this.title.setScale(1), 560); // (from full size each time: switching to a shorter name used to keep the last shrink)
    this.sub.setText(`Village Hall ${base.townHall || '-'}  ·  Best wave ${base.bestWave || 0}`);
    this.drawTitle();
  }

  /** ◀ village i / n ▶ when the owner has more than one village to show. */
  drawSwitcher() {
    const bases = this.visit.bases || [];
    if (bases.length < 2) return;
    const { width } = VIEW;
    const i = Math.max(0, bases.findIndex((b) => b.id === this.visit.baseId));
    const go = (d) => this.visit.switchTo(bases[(i + d + bases.length) % bases.length].id);
    const x = width - 150;
    const g = this.add.graphics();
    drawHudPill(g, x - 128, 14, 256, 52);
    this.add.existing(new Button(this, x - 100, 40, 40, 40, '', () => go(-1), { color: COLORS.buttonBlue, icon: 'left', radius: 9 }));
    this.add.existing(new Button(this, x + 100, 40, 40, 40, '', () => go(1), { color: COLORS.buttonBlue, icon: 'right', radius: 9 }));
    const name = this.add.text(x, 32, bases[i].name, textStyle(16)).setOrigin(0.5);
    fitWidth(name, 140);
    this.add.text(x, 52, `Village ${i + 1} of ${bases.length}`, bodyStyle(13, COLORS.text)).setOrigin(0.5);
  }

  /** The tapped building's card (bottom left), or none. */
  showBuilding(b) {
    if (this.card) { this.card.destroy(true); this.card = null; }
    if (!b) return;
    const merge = mergedConfigOf(b);
    const mastery = merge ? masteryLevel(this.visit.gs, b.type) : 0;
    const W = mastery > 3 ? 558 : 500;
    const HEADER = 62, PIC = { w: 128, h: 150 }, pad = 18;
    const c = this.add.container(0, 0).setDepth(10);
    const bg = this.add.graphics();
    c.add(bg);
    // A click on the card stays on the card (the map under it doesn't pan or pick another building).
    const blocker = this.add.zone(0, 0, W, 10).setOrigin(0).setInteractive();
    c.add(blocker);

    // Header: name, and the level in gold (like the building panel in the game).
    const name = this.add.text(pad, 10, displayName(b), textStyle(22)); // (a merged defense: "Mega Cannon")
    fitWidth(name, W - pad - 60);
    const ruin = b.type === 'townHall' && b.level === 0;
    const lv = this.add.text(pad, 37, ruin ? 'In ruins' : `Level ${b.level} / ${maxLevel(b.type)}${merge ? '  ·  Merged' : ''}`, textStyle(15, COLORS.textGold));
    c.add([name, lv]);
    c.add(new Button(this, W - 10, 10, 40, 40, '', () => this.visit.select(null), { color: COLORS.buttonDanger, icon: 'x', radius: 9 }));

    // v0.19: the picture on its grass tile (the info panel's and Upgrade window's look), stats beside it.
    const top = HEADER + 10;
    const t = { x: 0, y: 0, add: (o) => { c.add(o); return o; } };
    const pg = this.add.graphics();
    c.add(pg);
    const key = b.level >= 1 ? buildingPictureKey(this, b) : buildingTextureKey(this, b.type, 1); // (a merged one's own art)
    if (key && this.textures.exists(key)) {
      const footing = key.startsWith(`bld_${b.type}_lv`) ? showcaseFooting(b.type, b.level) : null;
      drawShowcaseTile(this, t, pg, { cx: pad + PIC.w / 2, tileY: top + PIC.h - 44, hw: 62,
        picture: { key, footing }, box: [PIC.w - 12, PIC.h - 34], topY: top + 2 });
    }
    if (HERO_TYPES.includes(b.type)) c.add(addHeroBadge(this, pad + PIC.w - 22, top + 22, 32, heroKindOf(b.type))); // the hero's portrait
    if (merge && this.textures.exists(MERGE_GEAR)) c.add(fitIcon(this.add.image(pad + PIC.w - 20, top + 20, MERGE_GEAR), 32)); // merged: the gear
    // v0.18 (Brady): the standard stat bars of the Upgrade and Research windows (perkStats.js), then its facts.
    const col = pad + PIC.w + 16, colW = W - col - pad;
    const sg = this.add.graphics();
    c.add(sg);
    const bars = ruin ? [] : infoBars(this.visit.gs, b);
    let sy = bars.length ? drawStatBars(this, t, sg, bars, { y: top + 2, x: col, width: colW, step: 36, font: 14 }) - 6 : top;
    let y = Math.max(top + PIC.h, sy) + 10;
    const facts = ruin ? [] : infoFacts(this, b);
    if (facts.length) y = drawFacts(this, t, sg, facts, y, { x: pad, width: W - pad * 2, size: 15, rowH: 27 }) + 10;
    // A merged defense: its ability in the RV Lab's gold ability box.
    if (merge) y += this.abilityBox(c, pad, y, W - pad * 2, { icon: merge.abilityIcon, title: `Ability: ${merge.ability}`,
      text: merge.abilityShort }) + 12;

    // Perks: a chip per researched tier, in its path's color (the RV Lab's look).
    if (hasAbilities(b.type)) {
      c.add(this.add.text(pad, y, 'Perks', textStyle(17)));
      y += 28;
      const picks = picksOf(b);
      const tiers = picks.map((p, t) => {
        const path = ABILITIES[b.type] && ABILITIES[b.type][p];
        const tier = path && path.tiers[t];
        return tier ? { name: tier.name, t, color: PATH_COLORS[p] } : null;
      }).filter(Boolean);
      if (!tiers.length) {
        c.add(this.add.text(pad, y, 'No perks researched yet', bodyStyle(15, COLORS.inkDim, { fontStyle: 'bold' })));
        y += 26;
      }
      const chipW = (W - pad * 2 - 8) / 2;
      tiers.forEach((tier, i) => {
        const x = pad + i % 2 * (chipW + 8), top = y + Math.floor(i / 2) * 34;
        const pg2 = this.add.graphics();
        drawGlossy(pg2, x, top, chipW, 30, tier.color, { radius: 9, lip: 3, shadow: false });
        const tag = this.add.text(x + 10, top + 14, `Tier ${tier.t + 1}`, textStyle(13)).setOrigin(0, 0.5);
        const tn = this.add.text(x + 59, top + 14, tier.name, textStyle(15)).setOrigin(0, 0.5);
        fitWidth(tn, chipW - 68);
        c.add([pg2, tag, tn]);
      });
      y += Math.ceil(tiers.length / 2) * 34;
    }

    if (merge) {
      c.add(this.add.text(pad, y, mastery ? `Mastery ${b.masteryPath === 'b' ? 'B' : 'A'} · ${masteryPathName(b.type, b.masteryPath === 'b' ? 'b' : 'a')}` : 'Mastery', textStyle(17)));
      y += 25;
      if (!mastery) {
        c.add(this.add.text(pad, y, 'No mastery perks researched yet', bodyStyle(15, COLORS.inkDim, { fontStyle: 'bold' })));
        y += 22;
      }
      const pathB = b.masteryPath === 'b';
      // Its Mastery icons stream in like the RV Lab's (deferred, src/assetPlan.js): asked for once, then the card
      // redraws if it still shows this building; the merged ability's icon stands in meanwhile.
      const want = [];
      for (let tier = 1; tier <= mastery; tier++) {
        const k = `ui_perk_${b.type}_${pathB ? 'n' : 'm'}${tier}`;
        if (!this.textures.exists(k) && imagePath(k)) want.push(k);
      }
      if (want.length) requestImages(want, { front: true }).then((ok) => { if (ok && this.card === c && this.card.building === b) this.showBuilding(b); });
      for (let tier = 1; tier <= mastery; tier++) {
        const info = masteryTier(b.type, tier, b.masteryPath); // (v0.19: its Mastery path)
        const icon = `ui_perk_${b.type}_${pathB ? 'n' : 'm'}${tier}`;
        y += this.abilityBox(c, pad, y, W - pad * 2, { icon: this.textures.exists(icon) ? icon : merge.abilityIcon,
          title: `Tier ${tier} · ${info.name}`, text: info.desc, edge: pathB ? MASTERY_BUTTONS.b : 0xc99a2c, small: true }) + 6;
      }
    }
    y += 6;
    drawWindow(bg, 0, 0, W, y, { header: HEADER });
    blocker.setSize(W, y);
    blocker.input.hitArea.setSize(W, y);
    const scale = Math.min(1, (VIEW.height - 110) / y);
    c.setScale(scale).setPosition(16, VIEW.height - 34 - y * scale);
    c.cardW = W; c.cardH = y; c.building = b;
    this.card = c;
  }

  /**
   * A gold-edged box with an icon, a gold title and a line of text (the RV Lab's merged ability box, AbilityWindow.js),
   * added to container `c`. Returns its height.
   */
  abilityBox(c, x, y, w, { icon, title, text, edge = 0xc99a2c, small = false }) {
    const size = small ? 40 : 52, tx = x + size + 26, tw = w - (tx - x) - 14;
    const g = this.add.graphics();
    const head = this.add.text(tx, y + 9, title, textStyle(small ? 16 : 18, COLORS.textGold));
    fitWidth(head, tw);
    const desc = this.add.text(tx, y + 9 + head.displayHeight + 2, text, bodyStyle(14, COLORS.ink, { wordWrap: { width: tw } }));
    const h = Math.max(size + 16, head.displayHeight + desc.height + 20);
    g.fillStyle(edge, 1).fillRoundedRect(x, y, w, h, 12);
    fillGradientRounded(g, x + 3, y + 3, w - 6, h - 6, 10, 0xfff4d2, 0xf3e1b0);
    c.add([g, abilityIcon(this, icon, x + 12 + size / 2, y + h / 2, size), head, desc]);
    return h;
  }
}
