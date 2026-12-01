// Session J (v0.15.11): the boss-wave lead-in (j_leadin, day). The boss wave (wave 30) is started; its second Da Baby
// Car is moved to lead the next entrance's queue (its troops behind it), and the wave's own entrance opening is timed
// (openTimer) so that side opens on clip frame OPEN_AT: the game shows its
// side-opening warning there (the red "!" marker and ring pulses, and its horn, GameScene 'entranceOpened'), then the car
// and its troops roll in. The camera pushes in slowly toward that entrance. Run 10_reset.mjs (PHASE=day) first.
import { director } from '../director.mjs';

export const OPEN_AT = 40;
export default async (b, L) => {
  const D = director(b, L);
  const out = [];
  const GSc = L.sc('GameScene');
  await D.speed(1);
  await L.freeze(b);
  await D.hud(false);
  out.push(await D.q(`(()=>{ gs.wavesCleared = 29; gs.gold = 2e5; gs.startWave(); gs.startWaveNow(); return gs.wave.number + ' ' + gs.wave.special + ' ' + gs.wave.phase; })()`));
  for (let i = 0; i < 40 && (await D.q('gs.wave.phase')) !== 'active'; i++) await L.step(b, 15);
  // The boss wave's two Da Baby Cars lead the two entrances that open first and spawn at once. The second car (still
  // off screen at its entrance) is moved to the front of the next entrance's queue, so it leads that side in when it
  // opens (the wave still has its two cars); that side's opening is then timed for the shot.
  const pick = await D.q(`(()=>{ const w = gs.wave; const open = w.open ?? w.paths.length; const path = w.paths[open];
    const cars = gs.enemies.filter(e => e.kind === 'babycar'); const moved = cars.length > 1 ? cars[cars.length - 1] : null;
    if (moved) { gs.enemies.splice(gs.enemies.indexOf(moved), 1); w.queues[path].unshift('babycar'); }
    w.openTimer = 1e9; return { path, open, of: w.paths.length, moved: !!moved, q: w.queues[path].slice(0, 6) }; })()`);
  out.push('car entrance ' + JSON.stringify(pick));
  const ap = await b.eval(`(()=>{ const s=${GSc}; const p = s.waveMarkers.alertPoint(${JSON.stringify(pick.path)}); return p ? { x: p.x, y: p.y } : null; })()`);
  const hall = await b.eval(`(async()=>{ const ISO = await import('/BrainRot-Tower-Defense/src/logic/iso.js'); const gs=${L.GS}; const h = gs.buildings.find(o => o.type === 'townHall'); return ISO.gridToScreen(h.col + 1.5, h.row + 1.5); })()`);
  out.push('alert point ' + JSON.stringify(ap) + ' hall ' + JSON.stringify(hall));
  // aim a little inside the entrance (toward the village), so the car rolling in stays in frame
  const aim = { x: ap.x + (hall.x - ap.x) * 0.02, y: ap.y - 110 }; // the marker in the lower third, the map edge out of frame
  const camAt = (z) => b.eval(`(()=>{ const c = ${GSc}.cameras.main; c.setZoom(${z} * 1.5); c.centerOn(${aim.x}, ${aim.y}); return 1; })()`);
  await camAt(1.4);
  await L.step(b, 5);
  await D.q(`(()=>{ window.__events = []; if (!window.__evHookJ) { window.__evHookJ = true; const o = gs.emit.bind(gs); gs.emit = (n, d) => { if (/entranceOpened|enemySpawned/.test(n)) (window.__events = window.__events || []).push((window.__fi ?? -1) + ':' + n + (d && d.kind ? ':' + d.kind : '')); return o(n, d); }; } return 1; })()`);
  await L.record(b, 'j_leadin', 170, { each: async (i) => {
    await b.eval(`window.__fi = ${i}`);
    const k = i / 169, e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    await camAt(1.4 + 0.4 * e);
    if (i === OPEN_AT - 1) await D.q(`(()=>{ gs.wave.openTimer = 0.001; gs.wave.spawnTimer = Math.min(gs.wave.spawnTimer, 0.001); return 1; })()`);
  } });
  out.push('events ' + await D.q(`(window.__events || []).slice(0, 12).join(' ')`));
  return out;
};
