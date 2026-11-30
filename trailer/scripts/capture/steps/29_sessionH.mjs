// Session H (daytime, between waves; v0.15.11): (1) h_shop: open the Shop, pick the Cannon card and place the new
// Cannon on a free spot (real clicks on the game's own buttons; the ghost follows the pointer). (2) h_merge_<type>:
// all 10 merges, one clip each: the game's merge pick is started on one top-level copy (its partner glows gold), then
// the partner is clicked on screen, which runs the game's own merge (GameScene.mergePickClick -> gs.mergeBuilding):
// the flash, rings, "MERGED!" and the merge sound. Run 28_prep_merges.mjs + 10_reset.mjs first.
// Clip frames (src/timing.ts CLIP_FRAMES): shop tap 8, card tap 54, placed 104; merge tap 40 in every h_merge clip.
import { director } from '../director.mjs';

export const MERGE_TAP = 40;
export default async (b, L) => {
  const D = director(b, L);
  const out = [];
  const GSc = L.sc('GameScene'), UI = L.sc('UIScene');
  const only = (process.env.ONLY || '').split(',').filter(Boolean);
  const want = (n) => !only.length || only.includes(n);
  const scr = (x, y) => b.eval(`(async()=>{ const ISO = await import('/BrainRot-Tower-Defense/src/logic/iso.js'); const s=${GSc}; const p = ISO.gridToScreen(${x}, ${y}); return s.worldToScreen ? s.worldToScreen(p.x, p.y) : (()=>{ const c=s.cameras.main; return { x: (p.x - c.worldView.x) * c.zoom, y: (p.y - c.worldView.y) * c.zoom }; })(); })()`);
  const esc = () => b.eval(`(()=>{ const u=${UI}; try { u.closeShop(); } catch {} try { u.hideInfo(); } catch {} try { ${GSc}.cancelPlacement(); } catch {} try { ${GSc}.cancelMergePick(); } catch {} try { ${GSc}.select(null); } catch {} return 1; })()`);
  await D.q(`(()=>{ gs.gold = 5e6; gs.researchPoints = 5e5; return 1; })()`);
  await L.freeze(b);
  await D.hud(true);
  await L.step(b, 20);

  if (want('h_shop')) {
    // a free, tidy 2x2 spot (a free tile all round it) near the Village Hall, in the middle ring
    const spot = await b.eval(`(async()=>{ const BL = await import('/BrainRot-Tower-Defense/src/logic/buildings.js'); const gs=${L.GS};
      const h = gs.buildings.find(x => x.type === 'townHall'); const C = h.col + 1, R = h.row + 1;
      const dims = (o) => BL.footprintDims(o.type, o.orient || 'x');
      const busy = (c, r, w, hh) => gs.buildings.some(o => o.col < c + w + 1 && o.col + dims(o).w > c - 1 && o.row < r + hh + 1 && o.row + dims(o).h > r - 1);
      const cands = []; for (let c = C - 11; c <= C + 11; c++) for (let r = R - 11; r <= R + 11; r++) { const d = Math.max(Math.abs(c + 1 - C), Math.abs(r + 1 - R)); if (d < 8 || d > 11) continue; if (!busy(c, r, 2, 2)) cands.push({ c, r, d: Math.hypot(c - C - 6, r - R - 6) }); }
      cands.sort((a, c) => a.d - c.d); return cands[0] || null; })()`);
    out.push('shop spot ' + JSON.stringify(spot));
    await L.cam(b, 1.0, spot.c + 1 + 1.6, spot.r + 1 + 1.6);
    await b.eval(`(()=>{ const u=${UI}; u.shopTab = 'defenses'; u.shopPage = 0; return 1; })()`);
    const shopBtn = { x: 1198 * 1.5, y: 630 * 1.5 };
    await b.move(1500, 700);
    let card = null, place = null;
    await L.record(b, 'h_shop', 170, { each: async (i) => {
      if (i > 0 && i <= 6) await b.move(1500 + (shopBtn.x - 1500) * i / 6, 700 + (shopBtn.y - 700) * i / 6);
      if (i === 8) await b.click(shopBtn.x, shopBtn.y);
      if (i === 34) card = await b.eval(`(()=>{ const u=${UI}; const c = u.cardLayer.list.find(x => x.cardType === 'cannon'); if (!c) return null; const m = c.getWorldTransformMatrix(); return { x: (m.tx + c.cardW / 2) * 1.5, y: (m.ty + c.cardH / 2) * 1.5 }; })()`);
      if (i > 34 && i <= 50 && card) { const k = (i - 34) / 16, e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; await b.move(shopBtn.x + (card.x - shopBtn.x) * e, shopBtn.y + (card.y - shopBtn.y) * e); }
      if (i === 54) await b.click(card.x, card.y);
      if (i === 55) place = await scr(spot.c + 1, spot.r + 1);
      if (i > 56 && i <= 96) { const k = (i - 56) / 40, e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; await b.move(card.x + (place.x - card.x) * e, card.y + (place.y - card.y) * e); }
      if (i === 104) await b.click(place.x, place.y);
    } });
    out.push('shop card ' + JSON.stringify(card) + ' placed ' + await D.q(`gs.buildings.filter(x=>x.type==='cannon').length`));
    await esc(); await L.step(b, 20);
  }

  // ---- the 10 merges ----
  await D.hud(false);
  const types = await b.eval(`(async()=>Object.keys((await import('/BrainRot-Tower-Defense/src/config.js')).CONFIG.merges))()`);
  for (const t of types) {
    if (!want('h_merge_' + t)) continue;
    const pair = await b.eval(`(async()=>{ const BL = await import('/BrainRot-Tower-Defense/src/logic/buildings.js'); const ISO = await import('/BrainRot-Tower-Defense/src/logic/iso.js'); const gs=${L.GS};
      gs.gold = 5e6; gs.researchPoints = 5e5;
      const top = BL.maxLevel('${t}'); const xs = gs.buildings.filter(x => x.type === '${t}' && !x.merged && x.level >= top && !x.destroyed);
      const ctr = (o) => { const d = BL.footprintDims(o.type, o.orient || 'x'); return { x: o.col + d.w / 2, y: o.row + d.h / 2 }; };
      let best = null; for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) { const a = ctr(xs[i]), c = ctr(xs[j]); const d = Math.hypot(a.x - c.x, a.y - c.y); if (!best || d < best.d) best = { d, A: xs[i].id, B: xs[j].id, a, c }; }
      if (!best) return null;
      const pa = ISO.gridToScreen(best.a.x, best.a.y), pc = ISO.gridToScreen(best.c.x, best.c.y);
      best.dx = Math.abs(pa.x - pc.x); best.dy = Math.abs(pa.y - pc.y); return best; })()`);
    if (!pair) { out.push(t + ': no pair'); continue; }
    // close on the copy that becomes the giant (A), its partner (B) still in frame; a little above: the towers are tall
    const z = Math.max(1.4, Math.min(2.3, 0.8 * 1280 / (pair.dx + 260), 0.85 * 720 / (pair.dy + 250)));
    const mx = pair.a.x + 0.35 * (pair.c.x - pair.a.x) - 0.9, my = pair.a.y + 0.35 * (pair.c.y - pair.a.y) - 0.9;
    await esc(); await L.step(b, 4);
    await L.cam(b, z * 0.97, mx, my);
    const ok = await b.eval(`${GSc}.beginMergePick('${pair.A}')`);
    await L.step(b, 10);
    let pB = null;
    await L.record(b, 'h_merge_' + t, 130, { each: async (i) => {
      await L.cam(b, z * (0.97 + 0.06 * i / 129), mx, my);
      if (i === MERGE_TAP - 1) pB = await scr(pair.c.x, pair.c.y);
      if (i === MERGE_TAP) {
        await b.click(pB.x, pB.y);
        // (if the click landed on a hidden HUD area, tap the partner through the game's own tap handler)
        const done = await D.q(`!!gs.getBuilding('${pair.A}').merged`);
        if (!done) await b.eval(`(async()=>{ const ISO = await import('/BrainRot-Tower-Defense/src/logic/iso.js'); const p = ISO.gridToScreen(${pair.c.x}, ${pair.c.y}); ${GSc}.mergePickClick(p.x, p.y); return 1; })()`);
      }
    } });
    const merged = await D.q(`!!gs.getBuilding('${pair.A}').merged`);
    out.push(`${t}: pick ${ok} z ${z.toFixed(2)} d ${pair.d.toFixed(1)} merged ${merged}`);
    await L.step(b, 20);
  }
  await esc();
  return out;
};
