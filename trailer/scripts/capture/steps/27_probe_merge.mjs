// Probe: how many unmerged top-level copies of each mergeable defense the test village has, and the room left.
export default async (b, L) => b.eval(`(async()=>{
  const BL = await import('/BrainRot-Tower-Defense/src/logic/buildings.js');
  const CFG = (await import('/BrainRot-Tower-Defense/src/config.js')).CONFIG;
  const gs = ${L.GS}; const out = {};
  for (const t of Object.keys(CFG.merges)) { const xs = gs.buildings.filter(x => x.type === t);
    out[t] = { name: CFG.merges[t].name, ability: CFG.merges[t].ability, max: BL.maxLevel(t), free: xs.filter(x => !x.merged && x.level >= BL.maxLevel(t)).length, merged: xs.filter(x => x.merged).length, lower: xs.filter(x => !x.merged && x.level < BL.maxLevel(t)).length, room: BL.roomFor(gs, t) }; }
  out.gold = gs.gold; out.rp = gs.researchPoints;
  return out; })()`);
