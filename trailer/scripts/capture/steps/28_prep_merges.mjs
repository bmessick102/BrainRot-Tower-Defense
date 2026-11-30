// Prep for session H (the 10 merges on camera): every mergeable defense needs two unmerged top-level copies. Where the
// test village has only one (Missile Silo, Gandolf Tower, Diddy Trebuchet after the earlier merges), place one more
// next to it with the game's own placeNew and raise it to its top level with upgradeBuilding, then save.
// Run 10_reset.mjs afterwards (it reloads the village).
export default async (b, L) => b.eval(`(async()=>{
  const BL = await import('/BrainRot-Tower-Defense/src/logic/buildings.js');
  const CFG = (await import('/BrainRot-Tower-Defense/src/config.js')).CONFIG;
  const gs = ${L.GS}; const out = [];
  const rich = () => { gs.gold = 1e9; gs.researchPoints = 1e8; };
  const dims = (o) => BL.footprintDims(o.type, o.orient || 'x');
  const busy = (c, r, w, h) => gs.buildings.some(o => o.type !== 'wall' && o.col < c + w + 1 && o.col + dims(o).w > c - 1 && o.row < r + h + 1 && o.row + dims(o).h > r - 1);
  for (const t of Object.keys(CFG.merges)) {
    const top = BL.maxLevel(t);
    const free = gs.buildings.filter(x => x.type === t && !x.merged && x.level >= top);
    if (free.length >= 2) { out.push(t + ' ok ' + free.length); continue; }
    const near = free[0] || gs.buildings.find(x => x.type === t);
    const { w, h } = BL.footprintDims(t, 'x');
    const cands = [];
    for (let dc = -8; dc <= 8; dc++) for (let dr = -8; dr <= 8; dr++) cands.push([near.col + dc, near.row + dr, Math.hypot(dc, dr)]);
    cands.sort((a, c) => a[2] - c[2]);
    let id = null;
    for (const [c, r] of cands) { if (busy(c, r, w, h)) continue; rich(); const res = gs.placeNew(t, c, r); if (res.ok) { id = res.id; break; } }
    if (!id) { out.push(t + ' no spot'); continue; }
    const nb = gs.getBuilding(id);
    for (let i = 0; i < 25 && nb.level < top; i++) { rich(); const r = gs.upgradeBuilding(id); if (!r.ok) { out.push(t + ' stuck ' + r.reason); break; } }
    out.push(t + ' placed ' + id + ' at ' + nb.col + ',' + nb.row + ' L' + nb.level + ' (next to ' + near.col + ',' + near.row + ')');
  }
  gs.gold = 2e6; gs.researchPoints = 5e5;
  gs.save();
  return out.join(' | ');
})()`);
