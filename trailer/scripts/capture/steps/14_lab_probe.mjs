// Probe the Fuel Station and RV Lab windows (real time, screenshots).
export default async (b, L) => {
  const out = {};
  const ids = await b.eval(`(()=>{ const gs=${L.GS}; const f=gs.buildings.find(x=>x.type==='fuelStation'); const r=gs.buildings.find(x=>x.type==='rvlab'); return { f: f && {id:f.id,c:f.col,r:f.row}, r: r && {id:r.id,c:r.col,r:r.row} }; })()`);
  out.ids = ids;
  await L.hud(b, true);
  await L.cam(b, 1.0, ids.f.c + 1, ids.f.r + 1);
  await b.eval(`${L.sc('GameScene')}.select('${ids.f.id}')`);
  await L.sleep(1000);
  out.fq = (await L.findText(b, 'UIScene', '.')).filter(t => t.y > 580).map(t => `${Math.round(t.x)},${Math.round(t.y)} ${t.t}`);
  await b.shot('14_fuel_sel.png');
  return out;
};
