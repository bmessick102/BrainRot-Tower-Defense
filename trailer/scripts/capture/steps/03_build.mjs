// Build the trailer's test village through the game's own actions (placeNew, upgradeBuilding, mergeBuilding,
// upgradeWalls): Village Hall 20, two rings of walls, a tidy layout with a path tile between buildings, everything
// at its top level, one merged copy of each mergeable defense, plus two spare Level 10 Gandolf Towers (merged on
// camera) and one Level 9 Gandolf Tower (upgraded on camera). Run 10_reset.mjs afterwards (it reloads the village).
export default async (b, L) => b.eval(`(async()=>{
  const BL = await import('/BrainRot-Tower-Defense/src/logic/buildings.js');
  const gs = ${L.GS};
  const out = [];
  const rich = () => { gs.gold = 1e9; gs.researchPoints = 1e8; };
  try { gs.skipTutorial(); } catch {}
  try { gs.skipFuelGuide(); gs.skipLabGuide(); gs.hideAllTips(); } catch {}
  const hall = gs.buildings.find(x => x.type === 'townHall');
  gs.buildings = [hall];
  for (let i = 0; i < 25 && hall.level < 20; i++) { rich(); const r = gs.upgradeBuilding(hall.id); if (!r.ok) { out.push('hall: ' + r.reason); break; } }
  const C = hall.col + 1, R = hall.row + 1; // the hall's middle tile
  const cheb = (c, r) => Math.max(Math.abs(c - C), Math.abs(r - R));
  const RINGS = [7, 12];
  let walls = 0;
  for (const rad of RINGS) for (let dc = -rad; dc <= rad; dc++) for (let dr = -rad; dr <= rad; dr++) {
    if (Math.max(Math.abs(dc), Math.abs(dr)) !== rad) continue;
    rich(); if (gs.placeNew('wall', C + dc, R + dr).ok) walls++;
  }
  out.push('walls ' + walls);
  // a building needs a free tile all round it (walls may touch that margin)
  const busy = (c, r, w, h) => gs.buildings.some(o => o.type !== 'wall' && o.col < c + w + 1 && o.col + BL.footprintDims(o.type, o.orient || 'x').w > c - 1 && o.row < r + h + 1 && o.row + BL.footprintDims(o.type, o.orient || 'x').h > r - 1);
  const zoneOf = (c, r, w, h) => { let lo = 99, hi = 0; for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) { const d = cheb(c + i, r + j); lo = Math.min(lo, d); hi = Math.max(hi, d); } if (hi < RINGS[0]) return 0; if (lo > RINGS[0] && hi < RINGS[1]) return 1; if (lo > RINGS[1]) return 2; return -1; };
  const spots = [];
  for (let c = 0; c < 52; c++) for (let r = 0; r < 52; r++) spots.push([c, r, cheb(c + 0.5, r + 0.5) + 0.02 * Math.hypot(c - C, r - R)]);
  spots.sort((a, b) => a[2] - b[2]);
  const place = (t, zone) => { const { w, h } = BL.footprintDims(t, 'x');
    for (const [c, r] of spots) { if (zoneOf(c, r, w, h) !== zone || busy(c, r, w, h)) continue; rich(); const res = gs.placeNew(t, c, r); if (res.ok) return res.id; }
    return null; };
  const plan = [
    [0, ['altar', 'queenAltar', 'mageAltar', 'ra', 'ra', 'wizard', 'wizard', 'wizard', 'wizard', 'wizard', 'cannon', 'cannon', 'ksi', 'ksi', 'catapult', 'catapult', 'archer', 'archer', 'flock', 'flock', 'mortar', 'mortar', 'dj', 'rvlab']],
    [1, ['fuelStation', 'spear', 'spear', 'firework', 'firework', 'cannon', 'cannon', 'cannon', 'cannon', 'archer', 'archer', 'archer', 'archer', 'mortar', 'mortar', 'mortar', 'ksi', 'ksi', 'ra', 'ra', 'ra', 'flock', 'flock', 'flock', 'spear', 'catapult', 'firework', 'cannon', 'archer', 'cannon', 'archer', 'mortar', 'spear', 'ksi', 'ra', 'flock', 'flock', 'mousetrap', 'mousetrap', 'mousetrap', 'mousetrap', 'mousetrap']],
    [2, ['mine', 'mine', 'mine', 'mine', 'mine', 'mine', 'storage', 'storage', 'storage', 'shakeCollector', 'shakeCollector', 'shakeStorage', 'shakeStorage', 'house', 'house', 'house', 'house', 'mine', 'mine', 'storage']]
  ];
  const ids = {};
  let placed = 0; const failed = [];
  for (const [zone, list] of plan) for (const t of list) { const id = BL.roomFor(gs, t) > 0 ? (place(t, zone) || place(t, zone + 1) || place(t, zone + 2)) : null; if (id) { placed++; (ids[t] = ids[t] || []).push(id); } else failed.push(t + '@' + zone); }
  out.push('placed ' + placed + (failed.length ? ' failed ' + failed.join(',') : ''));
  for (const x of gs.buildings) { if (x.type === 'wall' || x.type === 'townHall') continue; for (let i = 0; i < 25 && x.level < BL.maxLevel(x.type); i++) { rich(); const r = gs.upgradeBuilding(x.id); if (!r.ok) { out.push(x.type + ' stuck ' + x.level + ' ' + r.reason); break; } } }
  for (let i = 0; i < 12; i++) { rich(); if (!gs.upgradeWalls().ok) break; }
  for (const t of ['cannon', 'archer', 'mortar', 'wizard', 'firework', 'flock', 'spear', 'ksi', 'catapult', 'ra']) {
    const xs = (ids[t] || []).map(id => gs.getBuilding(id)).filter(x => x && !x.merged);
    if (xs.length < 2) { out.push(t + ' only ' + xs.length); continue; }
    rich(); const r = gs.mergeBuilding(xs[0].id, xs[1].id); out.push(t + ' merge ' + (r.ok ? 'ok' : r.reason));
  }
  // the camera props: wizard #3 back to Level 9 (upgraded on camera); #4 and #5 stay Level 10 (merged on camera)
  const wz = (ids.wizard || []).map(id => gs.getBuilding(id)).filter(x => x && !x.merged);
  if (wz[0]) { wz[0].level = 9; wz[0].hp = BL.maxHp(wz[0]); out.push('L9 wizard ' + wz[0].id); }
  out.push('spare wizards ' + wz.slice(1).map(x => x.id + ':' + x.level).join(' '));
  gs.wavesCleared = 29;
  gs.gold = 2e6; gs.researchPoints = 5e5;
  gs.save();
  return out.join(' | ') + ' | count ' + gs.buildings.length;
})()`);
