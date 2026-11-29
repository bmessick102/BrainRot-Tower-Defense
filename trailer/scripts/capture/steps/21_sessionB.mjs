// Session B (the same boss wave at night: light pools, glowing enemies, beams). Run 10_reset.mjs with PHASE=night
// first. ONLY=... as in session A.
import { director } from '../director.mjs';

export default async (b, L) => {
  const D = director(b, L);
  const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
  const rec = async (name, frames, opts = {}) => {
    if (only && !only.includes(name)) { for (let i = 0; i < frames; i++) { if (opts.each) await opts.each(i); await L.step(b, 1, opts.dt); } return 'skip ' + name; }
    await L.record(b, name, frames, opts); return 'rec ' + name;
  };
  const out = [];
  out.push(await D.q(`(()=>{ gs.wavesCleared = 29; return JSON.stringify(gs.clock); })()`));
  await D.speed(1);
  await L.freeze(b);
  await D.hud(false);
  await L.step(b, 30);
  await D.q(`gs.startWave()`);
  await D.q(`gs.startWaveNow()`);
  await D.ff(60 * 30);
  let f = await D.front(); out.push('front ' + JSON.stringify(f));
  out.push(await rec('b_front', 220, { each: D.move({ z: 1.0, x: f.x + 1.5, y: f.y }, { z: 1.12, x: f.x - 0.5, y: f.y }, 220) }));
  // the Great Pyramid of Rah (merged Tower of Rah): its beam heats up to the Solar Lance
  const ra = await D.q(`(() => { const r = gs.buildings.find(x => x.type === 'ra' && x.merged); return r && { x: r.col + 1, y: r.row + 1 }; })()`);
  out.push('ra ' + JSON.stringify(ra));
  await D.ff(60 * 8);
  out.push(await rec('b_rah', 220, { each: D.move({ z: 1.05, x: ra.x + 2, y: ra.y - 1 }, { z: 1.2, x: ra.x + 2.5, y: ra.y - 1.5 }, 220) }));
  // Gandolf the Grand (merged Gandolf Tower): You Shall Not Pass walls
  const wz = await D.q(`(() => { const r = gs.buildings.find(x => x.type === 'wizard' && x.merged); return r && { x: r.col + 1, y: r.row + 1 }; })()`);
  out.push('wizard ' + JSON.stringify(wz));
  f = await D.front(); out.push('front ' + JSON.stringify(f));
  out.push(await rec('b_front2', 220, { each: D.move({ z: 0.95, x: f.x, y: f.y + 1 }, { z: 1.05, x: f.x + 1, y: f.y }, 220) }));
  // wide over the whole village at night, 2x, then 4x
  await D.speed(2);
  out.push(await rec('b_wide', 240, { each: D.move({ z: 0.72, x: 26.5, y: 26.5 }, { z: 0.5, x: 26.5, y: 26.5 }, 240) }));
  await D.speed(4);
  await D.hud(true);
  out.push(await rec('b_wide4x', 220, { each: D.move({ z: 0.55, x: 24, y: 28 }, { z: 0.6, x: 28, y: 24 }, 220) }));
  await D.speed(1);
  out.push(await D.q(`gs.wave.phase + ' alive ' + gs.enemies.length + ' destroyed ' + gs.buildings.filter(x=>x.destroyed).length + ' clock ' + JSON.stringify(gs.clock)`));
  return out;
};
