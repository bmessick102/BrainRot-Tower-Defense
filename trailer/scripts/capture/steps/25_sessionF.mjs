// Session F (day, between waves): the RV Lab (its panel -> Research -> a Cannon perk picked and bought) and the Fuel
// Station (Brew Spells: Energy Drink then Ice Bag brewed with Shakes). Real clicks on the game's own windows
// (positions measured with steps/15_probe2.mjs on the 1920 x 1080 capture canvas). Run 10_reset.mjs first.
// Clip moments (src/timing.ts CLIP_FRAMES): perk bought 100; spells brewed 85 and 150.
import { director } from '../director.mjs';

export default async (b, L) => {
  const D = director(b, L);
  const out = [];
  const GSc = L.sc('GameScene');
  const ids = await D.q(`(()=>{ const f=gs.buildings.find(x=>x.type==='fuelStation'); const r=gs.buildings.find(x=>x.type==='rvlab'); gs.researchPoints = 20000; return { f: {id:f.id,x:f.col+1,y:f.row+1}, r: {id:r.id,x:r.col+1,y:r.row+1} }; })()`);
  out.push(JSON.stringify(ids));
  await L.freeze(b);
  await D.hud(true);
  // ---- f_rvlab ----
  await L.cam(b, 1.0, ids.r.x + 1.5, ids.r.y);
  await b.eval(`${GSc}.select('${ids.r.id}')`); await L.step(b, 20);
  await L.record(b, 'f_rvlab', 200, { each: async (i) => {
    if (i === 15) await b.click(1407, 735);   // Research (its panel)
    if (i === 60) await b.click(1637, 795);   // Research 80 (Powder Keg, picked by default)
    if (i === 100) await b.click(780, 635);   // confirm: Research 80
  } });
  out.push('cannon perks ' + await D.q(`JSON.stringify(gs.research && gs.research.cannon)`));
  await b.click(1872, 116); await L.step(b, 20);  // close the window
  await b.eval(`(()=>{ try { ${L.sc('UIScene')}.hideInfo(); } catch {} ${GSc}.select(null); return 1; })()`); await L.step(b, 10);
  // ---- f_fuel ----
  await L.cam(b, 1.0, ids.f.x, ids.f.y + 0.5);
  await b.eval(`${GSc}.select('${ids.f.id}')`); await L.step(b, 20);
  await L.record(b, 'f_fuel', 220, { each: async (i) => {
    if (i === 10) await b.click(1260, 960);   // Brew (quick bar)
    if (i === 50) await b.click(906, 730);    // Energy Drink
    if (i === 85) await b.click(1370, 740);   // Brew
    if (i === 120) await b.click(500, 570);   // Ice Bag
    if (i === 150) await b.click(1370, 740);  // Brew
  } });
  out.push('spells ' + await D.q(`JSON.stringify(gs.spells)`));
  await b.click(1628, 128); await L.step(b, 10);
  return out;
};
