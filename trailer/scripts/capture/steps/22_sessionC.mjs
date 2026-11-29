// Session C (daytime, between waves): Edit Mode (a building carried and dropped), the upgrade window (Level 9 -> 10,
// bought), a merge (two Level 10 Gandolf Towers into Gandolf the Grand) and a building's Info panel. Real clicks on
// the game's own buttons, dispatched between the hand-stepped frames. Run 03_build.mjs + 10_reset.mjs first.
// The moments land on fixed clip frames (src/timing.ts CLIP_FRAMES): edit drop 93, upgrade bought 92, merge tap 118.
import { director } from '../director.mjs';

export default async (b, L) => {
  const D = director(b, L);
  const out = [];
  const GSc = L.sc('GameScene'), UI = L.sc('UIScene');
  /** Screen px (capture canvas) of grid point (x, y) under the current map camera. */
  const scr = (x, y) => b.eval(`(async()=>{ const ISO = await import('/BrainRot-Tower-Defense/src/logic/iso.js'); const s=${GSc}; const p = ISO.gridToScreen(${x}, ${y}); return s.worldToScreen(p.x, p.y); })()`);
  const btn = async (pat) => { const t = (await L.findText(b, 'UIScene', pat)); if (!t.length) throw new Error('no button ' + pat); const p = t[t.length - 1]; return { x: p.x * 1.5, y: p.y * 1.5 }; };
  // (never Escape: with nothing open it pauses the game) close any window and deselect
  const esc = () => b.eval(`(()=>{ const u=${UI}; try { if (window.__m) window.__m.close(); } catch {} try { u.hideInfo(); } catch {} try { ${GSc}.select(null); } catch {} return 1; })()`);
  // the upgrade on camera saves the village: put the first spare Gandolf Tower back to Level 9 each run
  await b.eval(`(async()=>{ const BL = await import('/BrainRot-Tower-Defense/src/logic/buildings.js'); const gs=${L.GS};
    const ws = gs.buildings.filter(x=>x.type==='wizard'&&!x.merged); if (ws.length && !ws.some(x=>x.level===9)) { ws[0].level = 9; ws[0].hp = BL.maxHp(ws[0]); } gs.gold = 733500; gs.researchPoints = 500000; return 1; })()`);
  const ids = await D.q(`gs.buildings.filter(x=>x.type==='wizard'&&!x.merged).map(x=>({id:x.id,lv:x.level,c:x.col,r:x.row}))`);
  const w9 = ids.find((x) => x.lv === 9), wA = ids.filter((x) => x.lv === 10)[0], wB = ids.filter((x) => x.lv === 10)[1];
  out.push('wizards ' + JSON.stringify(ids));
  await L.freeze(b);
  await D.hud(true);
  await L.step(b, 20);

  // ---- c_edit: pick up an archer tower in the outer ring and move it to a free spot nearby ----
  const pick = await D.q(`(()=>{ const h = gs.buildings.find(x=>x.type==='townHall');
    const xs = gs.buildings.filter(x => x.type === 'archer' && !x.merged).map(x => ({ id: x.id, c: x.col, r: x.row, d: Math.hypot(x.col - h.col - 5, x.row - h.row + 6) })).sort((a, c) => a.d - c.d);
    return xs[0]; })()`);
  const spot = await b.eval(`(async()=>{ const G = await import('/BrainRot-Tower-Defense/src/logic/grid.js'); const gs=${L.GS};
    const me = gs.getBuilding('${pick.id}'); const others = gs.buildings.filter(x => x.id !== me.id);
    const cands = []; for (let dc = -4; dc <= 4; dc++) for (let dr = -4; dr <= 4; dr++) { if (Math.abs(dc) + Math.abs(dr) < 3) continue; const c = me.col + dc, r = me.row + dr; if (G.canPlaceRect(others, c, r, 2, 2).ok) cands.push({ c, r, d: Math.abs(Math.hypot(dc, dr) - 3.2) }); }
    cands.sort((a, b) => a.d - b.d); return cands[0]; })()`);
  out.push('edit ' + JSON.stringify(pick) + ' -> ' + JSON.stringify(spot));
  const mid = { x: (pick.c + spot.c) / 2 + 1, y: (pick.r + spot.r) / 2 + 1 };
  await L.cam(b, 1.0, mid.x, mid.y);
  const ebtn = { x: 1062 * 1.5, y: 650 * 1.5 };
  await b.click(ebtn.x, ebtn.y); await L.step(b, 40);
  out.push('editMode ' + await b.eval(`${GSc}.editMode`));
  const p0 = await scr(pick.c + 1, pick.r + 1), p1 = await scr(spot.c + 1, spot.r + 1);
  await b.move(p0.x, p0.y);
  await L.record(b, 'c_edit', 160, { each: async (i) => {
    if (i === 20) await b.click(p0.x, p0.y);
    if (i > 24 && i <= 88) { const k = (i - 24) / 64; const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; await b.move(p0.x + (p1.x - p0.x) * e, p0.y + (p1.y - p0.y) * e); }
    if (i === 93) await b.click(p1.x, p1.y);
  } });
  out.push('moved to ' + JSON.stringify(await D.q(`(()=>{ const d = ${GSc}.layoutDraft || ${GSc}.draft; return d ? 'draft' : 'no draft'; })()`)));
  // leave edit mode without saving (the village stays as it was)
  await b.eval(`(()=>{ const s=${GSc}; if (s.setEditMode) s.setEditMode(false, true); return s.editMode; })()`);
  await L.step(b, 30);

  // ---- c_upgrade: the Level 9 Gandolf Tower: quick bar -> Upgrade -> the window -> buy ----
  await L.cam(b, 1.0, w9.c + 1, w9.r + 0.4);
  await b.eval(`${GSc}.select('${w9.id}')`); await L.step(b, 20);
  const up = await btn('^Upgrade$');
  let buy = null;
  await L.record(b, 'c_upgrade', 160, { each: async (i) => {
    if (i === 12) await b.click(up.x, up.y);
    if (i === 40) { buy = await btn('^307,200$'); }
    if (i === 92) await b.click(buy.x, buy.y);
  } });
  out.push('after upgrade L' + await D.q(`gs.getBuilding('${w9.id}').level`));
  await esc(); await L.step(b, 20);

  // ---- c_merge: two Level 10 Gandolf Towers -> Gandolf the Grand ----
  const mc = { x: (wA.c + wB.c) / 2 + 1, y: (wA.r + wB.r) / 2 + 1 };
  await D.q(`(()=>{ gs.gold = 733500; gs.researchPoints = Math.max(gs.researchPoints, 20000); return 1; })()`); // (the upgrade spent most of the gold)
  await L.cam(b, 0.78, mc.x, mc.y);
  await b.eval(`${GSc}.select('${wA.id}')`); await L.step(b, 20);
  const mb = await btn('^Merge$');
  let conf = null; const pB = await scr(wB.c + 1, wB.r + 1);
  await L.record(b, 'c_merge', 200, { each: async (i) => {
    if (i === 10) await b.click(mb.x, mb.y);
    if (i === 40) { const t = await L.findText(b, 'UIScene', '^307,200$'); conf = { x: t[t.length - 1].x * 1.5 - 60, y: t[t.length - 1].y * 1.5 }; }
    if (i === 60) await b.click(conf.x, conf.y);
    if (i === 118) await b.click(pB.x, pB.y);
  } });
  out.push('merged ' + await D.q(`JSON.stringify(gs.buildings.filter(x=>x.type==='wizard'&&x.merged).map(x=>x.id))`));
  await esc(); await L.step(b, 30);

  // ---- c_info: the Great Pyramid of Rah's Info panel (Stats tab) ----
  const ra = await D.q(`(() => { const r = gs.buildings.find(x => x.type === 'ra' && x.merged); return r && { id: r.id, x: r.col + 1, y: r.row + 1 }; })()`);
  await L.cam(b, 1.0, ra.x, ra.y + 0.5);
  await b.eval(`${GSc}.select('${ra.id}')`); await L.step(b, 20);
  const info = await btn('^Info$');
  await L.record(b, 'c_info', 170, { each: async (i) => {
    if (i === 10) await b.click(info.x, info.y);
    if (i === 80) { const t = await L.findText(b, 'UIScene', '^Stats$'); if (t.length) await b.click(t[0].x * 1.5, t[0].y * 1.5); }
  } });
  await esc(); await L.step(b, 10);
  return out;
};
