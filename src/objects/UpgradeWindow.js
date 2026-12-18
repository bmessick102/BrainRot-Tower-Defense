// The "Upgrade to level N?" window (opened by the building panel's Upgrade button, UIScene.onUpgrade): the next level's
// picture, its stat bars and facts, and the price, with a red "Note!" band listing whatever is missing. The Village Hall's
// version lists what the new level unlocks as a row of cards instead of the facts. Walls upgrade all together.
// Layout: PurchasePreview.js. What can be bought: src/logic/upgradePreview.js. It redraws when the money, the hall or
// the wave changes, and buys through GameState.upgradeBuilding with the level it showed (a stale window can't buy twice).
import { openResearchWindow } from './AbilityWindow.js';
import { overdriveOffer } from '../logic/overdrive.js';
import { Modal } from './Modal.js';
import { Button } from './Button.js';
import { buildingTextureKey, showcaseFooting } from './BuildingView.js';
import { drawShowcaseCard, fitIcon, fitWidth, addCapacityBadge } from './uiDraw.js';
import { drawShowcase, drawStatBars, drawFacts, drawPurchaseFooter, PREVIEW_W, PREVIEW_H } from './PurchasePreview.js';
import { ensureEncoreTextures, ENCORE_ICON } from './EncoreIcon.js';
import { ensureAegisTexture, AEGIS_ICON } from './AegisIcon.js';
import { playSfxCapped } from '../audio.js';
import { SFX, TEX } from '../assetKeys.js';
import { requestImages } from '../assetLoader.js';
import { levelArtKey } from '../assetPlan.js';
import { COLORS, bodyStyle, textStyle } from '../theme.js';
import { buildingName, isDefense, typeConfig, HERO_TYPES } from '../logic/buildings.js';
import { towerMinRange, labPicks, tierInfo } from '../logic/abilities.js';
import { perkTiersAt } from '../abilityConfig.js';
import { upgradeBars, trimBars, infoStatBars } from '../logic/perkStats.js';
import { previewUpgrade, hallUpgradeUnlocks } from '../logic/upgradePreview.js';
import { heroStatsFor } from '../logic/heroes.js';
import { formatGold } from '../logic/economy.js';
import { hypeNeeded } from '../logic/dj.js';

const MAX_BARS = 5, UNLOCK_PAGE = 7;
const fmt = (n) => Number(Number(n).toFixed(2)).toLocaleString('en-US');

/** The icon beside a stat bar, from its label (a PurchasePreview statIcon kind, or a texture key). */
export function statIconFor(label, type) {
  if (/^(HP|Hit points|Hero health)$/.test(label)) return 'hp';
  if (/healing/i.test(label)) return 'heal'; // the Mage's Sanctuary healing
  if (/Feast/.test(label)) return TEX.feastReady;
  if (/Encore/.test(label)) return ENCORE_ICON;
  if (/Aegis/.test(label)) return AEGIS_ICON;
  if (/^Ring boost/.test(label)) return TEX.ringBell; // the Village Bell (v0.16.1): Ring the Bell's own icon
  if (/^Pulses per/.test(label)) return 'speed';
  if (/^Spell strength/.test(label)) return 'damage'; // the Fuel Station's even levels (v0.18)
  if (/^Perk tiers/.test(label)) return 'research'; // the RV Lab's odd levels (v0.18)
  if (/^Mastery tiers/.test(label)) return 'mastery'; // the RV Lab's even levels (v0.18)
  // How much it holds (a chest of Bitcoin / a cooler of Shakes); what it makes (the coin / the Shake).
  if (/^Bitcoin capacity/.test(label)) return 'gold_capacity';
  if (/^Shake capacity/.test(label) || (type === 'shakeCollector' && /^Stock/.test(label))) return 'shake_capacity';
  if (/Shake/.test(label) || type === 'shakeCollector') return 'shake';
  if (/Bitcoin|Gold/.test(label)) return 'coin';
  if (/^Gnomes/.test(label)) return 'gnomes';
  if (/^Marked/.test(label)) return 'mark'; // the F.L.O.C.K's damage bonus on marked enemies
  if (/^Pool damage/.test(label)) return 'pool';
  if (/^Beam damage/.test(label)) return 'beam';
  if (/damage|Zap/i.test(label)) return 'damage';
  if (/range|radius/i.test(label)) return 'range';
  if (/time|duration/i.test(label)) return 'time';
  if (/speed/i.test(label)) return 'speed'; // Attack speed (heroes), Firing speed boost (DJ)
  if (/slow|chill/i.test(label)) return 'slow'; // the KSI Frost Fortress's chill
  if (/research/i.test(label)) return 'research'; // the RV Lab's unlocked tier
  if (/spell/i.test(label)) return 'spells'; // the Fuel Station's unlocked spells
  return 'star';
}

/** "Single target" / "Splash, 1.5 tiles" and "Ground & Air" for a defense. */
export function defenseKind(type) {
  const cfg = typeConfig(type);
  const damage = type === 'ra' ? 'Beam that heats up on one enemy'
    : type === 'flock' ? 'None (marks enemies)'
      : type === 'mousetrap' ? 'Snaps every enemy nearby'
          : cfg.volley ? `Volleys of ${cfg.volley.balls} single shots` // the MultiTurret (v0.16)
            : cfg.splashRadius ? `Splash, ${cfg.splashRadius} tile${cfg.splashRadius === 1 ? '' : 's'}` : 'Single target';
  const targets = cfg.hitsGround && cfg.hitsAir ? 'Ground & Air' : cfg.hitsAir ? 'Air' : 'Ground';
  return { damage, targets };
}

/** A defense's facts at the next level: Range (and what it gains), how often it fires, damage type, targets. */
function defenseFacts(b, next) {
  // (Range and attack speed are bars now, v0.18: perkStats.js standard stats.)
  const facts = [];
  const min = Math.round(towerMinRange(next) * 100) / 100;
  if (b.type !== 'flock' && min) facts.push({ label: 'Blind spot', value: `${fmt(min)} tiles` });
  const kind = defenseKind(b.type);
  facts.push({ label: 'Damage type', value: kind.damage }, { label: 'Targets', value: kind.targets });
  return facts;
}

/** A hero altar's facts at the next level: how often the hero attacks, its reach, what it hits, its ability's uses. */
function heroFacts(next) {
  const st = heroStatsFor(next);
  const reach = next.type === 'mageAltar' ? `${fmt(st.attackRange)} tiles (aura ${fmt(st.auraRadius)})`
    : next.type === 'queenAltar' || next.type === 'caseoAltar' ? `Shoots ${fmt(st.attackRange)} tiles · guards ${fmt(st.guardRange)}`
      : `Guards ${fmt(st.guardRange)} tiles`;
  const charges = st.feastCharges || st.encoreCharges || st.aegisCharges || st.zeroGCharges || 1;
  return [ // (attack speed is a bar, v0.18)
    { label: 'Reach', value: reach },
    { label: 'Targets', value: next.type === 'altar' ? 'Ground' : 'Ground & Air' },
    { label: 'Ability', value: `${charges}× per wave` }
  ];
}

/** DJ Babyface's facts at the next level (its Info notes include the live hype meter, which means nothing here). */
function djFacts(b, next) {
  const from = hypeNeeded(b), to = hypeNeeded(next); // (the gnome boost is a bar, v0.18)
  return [{ label: 'Drop the Beat', value: `ready after ${to} enemies defeated`, gain: to < from ? `${to - from}` : '' }];
}

/** A building's standard stat bars as it stands (perkStats.js infoStatBars), each with its icon. */
export function infoBars(gs, b, { nextLevel = b.level, live = false, count = MAX_BARS } = {}) {
  return infoStatBars(gs, b, { nextLevel, live, count }).map((r) => ({ ...r, icon: statIconFor(r.label, b.type) }));
}

/** The fact rows under a building's bars as it stands (the Upgrade window's, at its own level). */
export function infoFacts(scene, b) {
  if (b.type === 'wall') return [];
  if (isDefense(b.type)) return defenseFacts(b, b);
  if (HERO_TYPES.includes(b.type)) return heroFacts(b);
  if (b.type === 'dj') return djFacts(b, b);
  return scene.statNotes ? scene.statNotes(b, true).slice(0, 4).map((text) => ({ text })) : []; // (a visited village: none)
}

/** Bars and facts for the next level: { bars, facts }. */
function upgradeContent(scene, b, level, nextLevel, preview) {
  const start = { ...b, level }, next = { ...b, level: nextLevel };
  // The category's standard stats (v0.18, Brady: the same bars as the Research window; perkStats.js). The Village
  // Bell's ruin has no ring yet: its bars show what Level 1 gives, with no gain.
  const rows = trimBars(upgradeBars(scene.gs, b, level, nextLevel), MAX_BARS).map((r) => ({ ...r, icon: statIconFor(r.label, b.type) }));
  let facts;
  if (b.type === 'wall') {
    facts = [{ label: 'Walls upgraded', value: `${preview.count}, all together` },
      { label: 'Price per wall', value: `${formatGold(preview.each)} Bitcoin` }];
  } else if (isDefense(b.type)) {
    facts = defenseFacts(start, next);
    // v0.24: a level that turns on a researched perk tier says so (perks work from Level 1 / 3 / 5 / 7 / 9).
    const picks = labPicks(scene.gs, b.type), had = perkTiersAt(b.type, level, picks.length), gets = perkTiersAt(b.type, nextLevel, picks.length);
    if (gets > had) facts.unshift({ label: 'New perk', value: `Tier ${gets} · ${tierInfo(b.type, picks[gets - 1], gets).name}`, ink: COLORS.inkGood });
  }
  else if (HERO_TYPES.includes(b.type)) facts = heroFacts(next);
  else if (b.type === 'dj') facts = djFacts(start, next);
  else facts = scene.statNotes(next).slice(0, 4).map((text) => ({ text }));
  return { bars: rows, facts };
}

export function openUpgradeWindow(scene, gs, b) {
  const initial = previewUpgrade(gs, b);
  if (initial.cost === null) return overdriveOffer(gs, b) ? openResearchWindow(scene, gs, { startType: b.type, startTab: 'overdrive' }) : null; // (Overdrive is bought in the RV Lab)
  const { level, nextLevel } = initial;
  const hall = b.type === 'townHall';
  const wall = b.type === 'wall';
  if (HERO_TYPES.includes(b.type)) { ensureEncoreTextures(scene); ensureAegisTexture(scene); }
  const bellRuin = b.type === 'bell' && level === 0; // v0.16: the Village Bell's ruin
  const title = hall && level === 0 ? 'Rebuild the Village Hall?' : bellRuin ? 'Rebuild the Village Bell?' : wall ? `Upgrade walls to level ${nextLevel}?` : `Upgrade to level ${nextLevel}?`;
  const m = new Modal(scene, { width: PREVIEW_W, height: PREVIEW_H, title, onClose: () => scene.refreshGuide() });
  const artKey = levelArtKey(b.type, nextLevel);
  let unlockPage = 0;

  /** The current state for the level this window shows, or null once it's gone (upgraded elsewhere, removed). */
  const live = () => {
    const current = gs.getBuilding(b.id);
    if (!current) return null;
    const status = previewUpgrade(gs, current);
    return status.level === level && status.cost !== null ? status : null;
  };

  const confirm = () => {
    const status = live();
    const result = status?.ok ? gs.upgradeBuilding(b.id, level) : { ok: false };
    if (result.ok) { m.close(); return; }
    playSfxCapped(scene, SFX.invalid, 1);
    draw();
  };

  const drawUnlocks = (g, top) => {
    const unlocks = hallUpgradeUnlocks(nextLevel);
    // The cards are centered under the heading, a short row too (v0.18, Brady).
    const step = 116, cw = 106, ch = 112;
    m.add(scene.add.text(m.cx, m.y + top, 'Unlocks:', bodyStyle(19, COLORS.ink, { fontStyle: 'bold' })).setOrigin(0.5));
    if (!unlocks.length) {
      m.add(scene.add.text(m.cx, m.y + top + 70, 'No new buildings at this level', bodyStyle(18, COLORS.inkDim)).setOrigin(0.5));
      return;
    }
    const pages = Math.ceil(unlocks.length / UNLOCK_PAGE);
    unlockPage = Math.min(unlockPage, pages - 1);
    const items = unlocks.slice(unlockPage * UNLOCK_PAGE, (unlockPage + 1) * UNLOCK_PAGE);
    const rowX = m.cx - ((items.length - 1) / 2) * step;
    const cy = m.y + top + 20;
    items.forEach((item, i) => {
      const cx = rowX + i * step, x = cx - cw / 2;
      drawShowcaseCard(g, x, cy, cw, ch, { tileY: cy + 66, tileW: 34 });
      // v0.18: a capacity that grows is its shield with the points it adds; everything else, the building's picture.
      if (item.capacity) m.add(addCapacityBadge(scene, cx, cy + 50, 60, item.capacity, `+${item.add}`));
      else m.add(fitIcon(scene.add.image(cx, cy + 74, buildingTextureKey(scene, item.type, 1)).setOrigin(0.5, 1), 84, 62));
      const tag = item.capacity ? '' : item.slots ? `+${item.add}` : item.isNew ? (item.add > 1 ? `New ×${item.add}` : 'New') : `+${item.add}`;
      if (tag) m.add(scene.add.text(x + 8, cy + 6, tag, textStyle(17)));
      fitWidth(m.add(scene.add.text(cx, cy + ch - 17, item.name || buildingName(item.type), textStyle(14)).setOrigin(0.5)), cw - 10);
    });
    if (pages > 1) {
      const nav = { color: COLORS.buttonBlue, radius: 9 };
      const y = cy + ch / 2;
      m.add(new Button(scene, m.x + 40, y, 46, 56, '', () => { unlockPage--; draw(); }, { ...nav, icon: 'left' }).setEnabled(unlockPage > 0));
      m.add(new Button(scene, m.x + m.w - 40, y, 46, 56, '', () => { unlockPage++; draw(); }, { ...nav, icon: 'right' }).setEnabled(unlockPage < pages - 1));
    }
  };

  const draw = () => {
    if (!m.frame) return;
    const status = live();
    if (!status) { m.close(); return; }
    m.clear();
    const g = m.add(scene.add.graphics());
    if (overdriveOffer(gs, b)) m.add(new Button(scene, m.x + 78, m.y + 30, 124, 38, 'Overdrive', () => { m.close(); openResearchWindow(scene, gs, { startType: b.type, startTab: 'overdrive' }); }, { color: COLORS.buttonBlue, fontSize: 16 }));
    const loaded = !artKey || scene.textures.exists(artKey);
    const shown = loaded ? nextLevel : Math.max(1, level); // the level whose picture shows
    drawShowcase(scene, m, g, {
      name: buildingName(b.type),
      picture: { key: buildingTextureKey(scene, b.type, shown), level: shown, footing: showcaseFooting(b.type, shown) },
      tag: { small: wall ? 'Wall level' : 'Level', big: (hall || bellRuin) && level === 0 ? 'Ruin → 1' : `${level} → ${nextLevel}` }
    });
    const { bars, facts } = upgradeContent(scene, gs.getBuilding(b.id), level, nextLevel, status);
    drawStatBars(scene, m, g, bars);
    if (hall) drawUnlocks(g, 402);
    else drawFacts(scene, m, g, facts, 410);
    drawPurchaseFooter(scene, m, g, {
      costs: [{ currency: status.currency || 'gold', amount: status.cost, short: status.shakes ? status.mainShort : status.short },
        ...(status.shakes ? [{ currency: 'rp', amount: status.shakes, short: status.shakesShort }] : [])], // (the bell: Bitcoin and Shakes)
      label: (hall || bellRuin) && level === 0 ? 'Rebuild' : '', notes: status.notes, onConfirm: confirm
    });
  };

  draw();
  if (artKey && !scene.textures.exists(artKey)) requestImages([artKey], { front: true }).then(() => draw());
  for (const event of ['goldChanged', 'researchPointsChanged', 'townHallUpgraded', 'buildingUpgraded', 'wallsUpgraded',
    'waveStarted', 'waveCleared', 'gameOver', 'buildingDestroyed', 'buildingRepaired', 'tutorialChanged']) gs.on(event, draw, m);
  const destroy = m.destroy.bind(m);
  m.destroy = () => { gs.offContext(m); destroy(); };
  return m;
}
