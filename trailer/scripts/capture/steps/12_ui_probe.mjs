// Probe the upgrade / merge / edit UI positions (real time, screenshots), to script session C.
export default async (b, L) => {
  const out = {};
  const ids = await b.eval(`(()=>{ const gs=${L.GS}; return gs.buildings.filter(x=>x.type==='wizard'&&!x.merged).map(x=>({id:x.id,lv:x.level,c:x.col,r:x.row})); })()`);
  out.ids = ids;
  const w9 = ids.find(x => x.lv === 9);
  await L.hud(b, true);
  await L.cam(b, 0.95, w9.c + 1, w9.r + 1);
  await b.eval(`${L.sc('GameScene')}.select('${w9.id}')`);
  await L.sleep(800);
  out.qb = await L.findText(b, 'UIScene', 'Upgrade|Merge|Info');
  const up = out.qb.find(t => t.t === 'Upgrade');
  await b.click(up.x * 1.5, up.y * 1.5);
  await L.sleep(1200);
  await b.shot('12_upgrade_window.png');
  out.win = await L.findText(b, 'UIScene', '.');
  return out;
};
