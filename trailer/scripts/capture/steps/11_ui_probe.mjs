export default async (b, L) => {
  const r = await b.eval(`(async()=>{
    const BL = await import('/BrainRot-Tower-Defense/src/logic/buildings.js');
    const gs=${L.GS}; const h=gs.buildings.find(x=>x.type==='townHall');
    const ws = gs.buildings.filter(x=>x.type==='wizard'&&!x.merged).map(x=>({id:x.id,c:x.col,r:x.row,lv:x.level,d:Math.hypot(x.col-h.col,x.row-h.row)})).sort((a,b)=>a.d-b.d);
    return ws;
  })()`);
  const w = r[0];
  await L.cam(b, 0.9, w.c + 1, w.r + 1);
  await b.eval(`(()=>{ const gs=${L.GS}; const x=gs.getBuilding('${w.id}'); x.level=9; ${L.sc('GameScene')}.select('${w.id}'); return 1; })()`);
  await L.sleep(1200);
  await b.shot('11_selected.png');
  return { r, texts: await L.findText(b, 'UIScene', '.') };
};
