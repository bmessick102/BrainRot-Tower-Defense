// Session D (daytime, between waves): collecting from a Bitcoin Mine and a Shake Collector (coins and Shakes fly to
// the bars), the worker gnomes at the mines, and a Village Hall upgrade (Level 4 -> 5: its window lists what Level 5
// unlocks, including the new KSI Tower and DJ Babyface, and the hall's picture changes). Run 10_reset.mjs first.
// Clip moments (src/timing.ts CLIP_FRAMES): mine tapped 30, collector tapped 100, hall bought 125.
import { director } from '../director.mjs';

export default async (b, L) => {
  const D = director(b, L);
  const out = [];
  const GSc = L.sc('GameScene');
  const scr = (x, y) => b.eval(`(async()=>{ const ISO = await import('/BrainRot-Tower-Defense/src/logic/iso.js'); const s=${GSc}; const p = ISO.gridToScreen(${x}, ${y}); return s.worldToScreen(p.x, p.y); })()`);
  const btn = async (pat) => { const t = await L.findText(b, 'UIScene', pat); if (!t.length) throw new Error('no button ' + pat); const p = t[t.length - 1]; return { x: p.x * 1.5, y: p.y * 1.5 }; };
  const closeAll = () => b.eval(`(()=>{ try { if (window.__m) window.__m.close(); } catch {} try { ${L.sc('UIScene')}.hideInfo(); } catch {} try { ${GSc}.select(null); } catch {} return 1; })()`);

  // ---- d_collect: full mines and collectors, bars part-full, then tap a mine and a collector ----
  const pick = await b.eval(`(async()=>{
    const E = await import('/BrainRot-Tower-Defense/src/logic/economy.js');
    const S = await import('/BrainRot-Tower-Defense/src/logic/shakes.js');
    const gs = ${L.GS};
    for (const x of gs.buildings) { if (x.type === 'mine') x.stock = E.mineStockCap(x); if (x.type === 'shakeCollector') x.stock = S.collectorStockCap(x); }
    gs.gold = 180000; gs.researchPoints = 6000;
    const cs = gs.buildings.filter(x => x.type === 'shakeCollector');
    const ms = gs.buildings.filter(x => x.type === 'mine');
    let best = null;
    for (const c of cs) for (const m of ms) { const d = Math.hypot(c.col - m.col, c.row - m.row); if (!best || d < best.d) best = { d, c: { id: c.id, x: c.col + 1, y: c.row + 1 }, m: { id: m.id, x: m.col + 1, y: m.row + 1 } }; }
    return best;
  })()`);
  out.push('collect ' + JSON.stringify(pick));
  await L.freeze(b);
  await D.hud(true);
  await L.cam(b, 1.15, (pick.c.x + pick.m.x) / 2, (pick.c.y + pick.m.y) / 2 - 0.5);
  await L.step(b, 30);
  const pm = await scr(pick.m.x, pick.m.y - 0.6), pc = await scr(pick.c.x, pick.c.y - 0.6);
  await L.record(b, 'd_collect', 170, { each: async (i) => {
    if (i === 30) await b.click(pm.x, pm.y);
    if (i === 100) await b.click(pc.x, pc.y);
  } });
  out.push('after collect gold ' + await D.q(`Math.round(gs.gold) + ' shakes ' + Math.round(gs.researchPoints)`));
  await closeAll(); await L.step(b, 10);

  // ---- d_gnomes: follow a gnome working a mine ----
  const gnome = `(() => { const v = ${GSc}.villagers; if (!v || !v.gnomes) return null; let g = [...v.gnomes.values()].find(o => o.job === 'mine' && o.sprite.visible) || [...v.gnomes.values()].find(o => o.sprite.visible); return g && { wx: g.sprite.x, wy: g.sprite.y, job: g.job, state: g.state }; })()`;
  out.push('gnome ' + JSON.stringify(await b.eval(gnome)));
  let cur = null;
  await L.record(b, 'd_gnomes', 150, { each: async () => {
    const p = await b.eval(gnome);
    if (!p) return;
    cur = cur ? { x: cur.x + (p.wx - cur.x) * 0.15, y: cur.y + (p.wy - cur.y) * 0.15 } : { x: p.wx, y: p.wy };
    await b.eval(`(()=>{ const c=${GSc}.cameras.main; c.setZoom(1.5 * 1.5); c.centerOn(${cur.x}, ${cur.y - 30}); return 1; })()`);
  } });

  // ---- d_hall: the Village Hall at Level 4 -> 5 (its picture changes at odd levels) ----
  const hall = await b.eval(`(async()=>{ const BL = await import('/BrainRot-Tower-Defense/src/logic/buildings.js'); const gs=${L.GS};
    const h = gs.buildings.find(x => x.type === 'townHall'); h.level = 4; h.hp = BL.maxHp(h); gs.gold = 700000; return { id: h.id, x: h.col + 1.5, y: h.row + 1.5 }; })()`);
  await L.step(b, 20);
  await L.cam(b, 1.25, hall.x, hall.y - 0.6);
  await b.eval(`${GSc}.select('${hall.id}')`); await L.step(b, 20);
  const up = await btn('^Upgrade$');
  let buy = null;
  await L.record(b, 'd_hall', 220, { each: async (i) => {
    if (i === 12) await b.click(up.x, up.y);
    if (i === 60) { const t = await L.findText(b, 'UIScene', '^[0-9][0-9,]+$'); out.push('hall window prices ' + JSON.stringify(t.slice(-3))); const p = t[t.length - 1]; buy = { x: p.x * 1.5, y: p.y * 1.5 }; }
    if (i === 125) await b.click(buy.x, buy.y);
  } });
  out.push('hall now L' + await D.q(`gs.buildings.find(x => x.type === 'townHall').level`));
  // put the hall back to 20 for the other sessions
  await b.eval(`(async()=>{ const BL = await import('/BrainRot-Tower-Defense/src/logic/buildings.js'); const gs=${L.GS}; const h = gs.buildings.find(x => x.type === 'townHall'); h.level = 20; h.hp = BL.maxHp(h); gs.save(); return 1; })()`);
  await closeAll();
  return out;
};
