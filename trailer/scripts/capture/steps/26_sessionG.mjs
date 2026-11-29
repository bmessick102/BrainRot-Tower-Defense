// Session G (night): a close-up of the Great Pyramid of Rah (merged Tower of Rah) burning a group of tough enemies,
// its beam heating up to the Solar Lance. A wave is started with spawning paused, and a few Tanks and Grimace Golems (HP x12 so
// they last) are placed by the game's own spawnEnemy() a few tiles from the pyramid.
// Run 10_reset.mjs with PHASE=night first.
import { director } from '../director.mjs';

export default async (b, L) => {
  const D = director(b, L);
  const out = [];
  await D.speed(1);
  await L.freeze(b);
  await D.hud(false);
  await D.q(`(()=>{ gs.wavesCleared = 29; gs.startWave(); gs.startWaveNow(); return 1; })()`);
  await L.step(b, 2);
  await D.q(`(()=>{ gs.wave.spawnTimer = 1e9; gs.wave.openTimer = 1e9; return 1; })()`);
  const ra = await D.q(`(() => { const r = gs.buildings.find(x => x.type === 'ra' && x.merged); return r && { x: r.col + 1, y: r.row + 1, id: r.id }; })()`);
  out.push('ra ' + JSON.stringify(ra));
  out.push(await b.eval(`(async()=>{
    const EN = await import('/BrainRot-Tower-Defense/src/logic/enemies.js');
    const gs = ${L.GS};
    gs.enemies.length = 0;
    const spots = [[3.5, 0.5], [3.2, 1.6], [4.2, -0.8], [2.6, -1.8], [4.6, 1.2]];
    spots.forEach(([dx, dy], i) => { const e = EN.spawnEnemy(gs, i % 2 ? 'grimace' : 'tank', 'right', 12); e.x = ${ra.x} + dx; e.y = ${ra.y} + dy; delete e.entry; e.route = []; e.targetId = (EN.pickTarget(gs, e) || {}).id ?? null; });
    return gs.enemies.length + ' enemies placed';
  })()`));
  await L.step(b, 20);
  await L.record(b, 'g_rah_close', 300, { each: D.move({ z: 1.75, x: ra.x + 1.0, y: ra.y - 0.4 }, { z: 2.0, x: ra.x + 0.9, y: ra.y - 0.5 }, 300) });
  out.push('alive ' + await D.q(`gs.enemies.length`));
  return out;
};
