// The bar over a visited village (VisitScene, v0.7): Back on the left, whose village it is in the middle (name,
// Village Hall, best wave), a switcher for the owner's other villages on the right, and a card for the tapped
// building at the bottom left. v0.7.1: the card looks like the game's own building windows: a slate header with the
// name and gold level, a red X, the building's picture on its blue showcase card with its stats beside it, and
// its researched perks as chips in their path's color.
import Phaser from 'phaser';
import { Button } from '../objects/Button.js';
import { drawHudPill, drawWindow, drawShowcaseCard, drawGlossy, fitWidth, fitIcon, addHeroBadge, heroKindOf } from '../objects/uiDraw.js';
import { buildingTextureKey, buildingPictureKey, MERGE_GEAR } from '../objects/BuildingView.js';
import { COLORS, bodyStyle, textStyle } from '../theme.js';
import { buildingName, maxLevel, maxHp, levelStats, typeConfig, isDefense, displayName, mergedConfigOf } from '../logic/buildings.js';
import { formatGold } from '../logic/economy.js';
import { fpW, fpH } from '../logic/grid.js';
import { picksOf, hasAbilities } from '../logic/abilities.js';
import { ABILITIES, PATH_COLORS } from '../abilityConfig.js';
import { VIEW } from '../renderScale.js';
import { inspectionRange } from '../objects/RangeCircle.js';
import { masteryLevel, masteryTier } from '../logic/merge.js';
import { abilityIcon } from '../objects/MergeIcons.js';
import { animateDots } from '../objects/waitingDots.js';
import { ownedVillageName } from '../logic/villageName.js';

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
    const HEADER = 62, PIC = { w: 112, h: 122 }, pad = 18;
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

    // Picture on its showcase card, stats beside it.
    const top = HEADER + 14;
    const pg = this.add.graphics();
    c.add(pg);
    const tileY = top + PIC.h - 32, tileW = 54;
    drawShowcaseCard(pg, pad, top, PIC.w, PIC.h, { tileY, tileW });
    const key = b.level >= 1 ? buildingPictureKey(this, b) : buildingTextureKey(this, b.type, 1); // (a merged one's own art)
    if (key && this.textures.exists(key)) {
      const pic = this.add.image(pad + PIC.w / 2, tileY + tileW * 0.3, key).setOrigin(0.5, 1);
      fitIcon(pic, PIC.w - 20, PIC.h - 40);
      c.add(pic);
    }
    if (b.type === 'altar' || b.type === 'queenAltar' || b.type === 'mageAltar') c.add(addHeroBadge(this, pad + PIC.w - 22, top + 22, 32, heroKindOf(b.type))); // the hero's portrait
    if (merge && this.textures.exists(MERGE_GEAR)) c.add(fitIcon(this.add.image(pad + PIC.w - 20, top + 20, MERGE_GEAR), 32)); // merged: the gear
    const col = pad + PIC.w + 16, colW = W - col - pad;
    let sy = top + 2;
    for (const [label, value] of this.statRows(b)) {
      const row = this.add.graphics();
      row.fillStyle(0xe6e0d2, 1).fillRoundedRect(col, sy, colW, 24, 8);
      const l = this.add.text(col + 10, sy + 12, label, bodyStyle(14, COLORS.inkDim, { fontStyle: 'bold' })).setOrigin(0, 0.5);
      const v = this.add.text(col + colW - 10, sy + 12, value, bodyStyle(15, COLORS.ink, { fontStyle: 'bold' })).setOrigin(1, 0.5);
      fitWidth(v, colW - l.width - 26);
      c.add([row, l, v]);
      sy += 27;
    }
    let y = Math.max(top + PIC.h, sy) + 14;
    // A merged defense: its ability in one line, in gold.
    if (merge) {
      const ab = this.add.text(pad, y, `${mastery ? 'Base ' : ''}${merge.ability} · ${merge.abilityShort}`, bodyStyle(14, '#8a5a00', { fontStyle: 'bold', wordWrap: { width: W - pad * 2 } }));
      c.add(ab);
      y += ab.height + 12;
    }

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
      c.add(this.add.text(pad, y, 'Mastery', textStyle(17)));
      y += 25;
      if (!mastery) {
        c.add(this.add.text(pad, y, 'No mastery perks researched yet', bodyStyle(15, COLORS.inkDim, { fontStyle: 'bold' })));
        y += 22;
      }
      for (let tier = 1; tier <= mastery; tier++) {
        const info = masteryTier(b.type, tier);
        const g = this.add.graphics();
        const desc = this.add.text(pad + 56, y + 25, info.desc, bodyStyle(14, COLORS.ink, { wordWrap: { width: W - pad * 2 - 66 } }));
        const h = Math.max(48, desc.height + 30);
        g.fillStyle(0xf5e1af, 1).fillRoundedRect(pad, y, W - pad * 2, h, 8);
        c.add([g, abilityIcon(this, merge.abilityIcon, pad + 27, y + h / 2, 34),
          this.add.text(pad + 56, y + 5, `Tier ${tier} · ${info.name}`, bodyStyle(16, '#704900', { fontStyle: 'bold' })), desc]);
        y += h + 4;
      }
    }
    y += 6;
    drawWindow(bg, 0, 0, W, y, { header: HEADER });
    blocker.setSize(W, y);
    blocker.input.hitArea.setSize(W, y);
    const scale = Math.min(1, (VIEW.height - 110) / y);
    c.setScale(scale).setPosition(16, VIEW.height - 34 - y * scale);
    c.cardW = W; c.cardH = y;
    this.card = c;
  }

  /** [label, value] rows for the card: health, and for defenses their damage, range and targets. */
  statRows(b) {
    if (b.type === 'townHall' && b.level === 0) return [['Health', formatGold(levelStats(b.type, 0).hp || 0)]];
    const rows = [['Health', formatGold(maxHp(b))], ['Size', `${fpW(b)} x ${fpH(b)} tiles`]];
    if (isDefense(b.type)) {
      const cfg = typeConfig(b.type), st = levelStats(b.type, b.level) || {};
      const m = mergedConfigOf(b); // merged: its damage per shot (per shell) and its extra range
      if (st.damage) rows.push(['Damage', m && m.triple ? `${m.triple.shells} x ${formatGold(Math.round(st.damage * m.triple.shellMult))}` : formatGold(Math.round(st.damage * (m ? m.damageMult : 1)))]);
      if (cfg.hitsGround || cfg.hitsAir) rows.push(['Targets', cfg.hitsGround && cfg.hitsAir ? 'Ground & Air' : cfg.hitsAir ? 'Air' : 'Ground']);
    }
    const range = inspectionRange(b);
    if (range > 0) rows.push(['Range', `${Math.round(range * 10) / 10} tiles`]);
    return rows;
  }
}
