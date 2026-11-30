// Session E (day): each of the 16 special enemies on its own, doing its thing, for the enemy segment. A wave is
// started and its spawning paused (so it never ends); then for each kind the field is cleared, the enemy is spawned
// by the game's own spawnEnemy() at the east entrance and placed a few tiles outside the outer wall, and the camera
// follows it for 4.5 s. Tougher than normal (HP x MULT) so the maxed village doesn't kill it before its ability
// shows (the Da Baby Car and Bri Bri Bicus Dicus stay near normal so the burst and the armor break happen).
// ONLY=kind1,kind2 records just those. Run 10_reset.mjs (PHASE=day) first.
import { director } from '../director.mjs';

const KINDS = [
  { k: 'thief', mult: 10 }, { k: 'breaker', mult: 4 }, { k: 'babycar', mult: 0.6, frames: 330 }, { k: 'toilet', mult: 14, dist: 4 },
  { k: 'balloon', mult: 5 }, { k: 'pork', mult: 16, dist: 3 }, { k: 'skeleton', mult: 16 }, { k: 'vaca', mult: 6, dist: 7 },
  { k: 'yahu', mult: 8, dist: 8 }, { k: 'lirili', mult: 6 }, { k: 'patapim', mult: 8, dist: 6, frames: 330 }, { k: 'bicus', mult: 3 },
  { k: 'frigo', mult: 8 }, { k: 'bombo', mult: 5 }, { k: 'quandale', mult: 12 }, { k: 'grimace', mult: 8 }
];
/** Zoom for the special-enemy tiles (they are shown at half size, so closer than the other shots). */
const ZOOM = Number(process.env.ZOOM || 1.8);

export default async (b, L) => {
  const D = director(b, L);
  const out = [];
  const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
  await D.speed(1);
  await L.freeze(b);
  await D.hud(false);
  await L.step(b, 10);
  out.push(await D.q(`(()=>{ gs.wavesCleared = 29; gs.startWave(); gs.startWaveNow(); return gs.wave.phase; })()`));
  await L.step(b, 2);
  await D.q(`(()=>{ gs.wave.spawnTimer = 1e9; gs.wave.openTimer = 1e9; return 1; })()`);
  // log the game's own events with the clip frame they happen on (to find each ability's moment)
  await D.q(`(()=>{ if (!window.__evHook) { window.__evHook = true; const orig = gs.emit.bind(gs); gs.emit = (n, d) => { (window.__events = window.__events || []).push([window.__fi ?? -1, n]); return orig(n, d); }; } return 1; })()`);
  for (const spec of KINDS) {
    if (only && !only.includes(spec.k)) continue;
    // a clean field: no enemies, every building standing again, spawning still paused
    const setup = await b.eval(`(async()=>{
      const EN = await import('/BrainRot-Tower-Defense/src/logic/enemies.js');
      const BL = await import('/BrainRot-Tower-Defense/src/logic/buildings.js');
      const gs = ${L.GS};
      gs.enemies.length = 0;
      for (const x of gs.buildings) if (x.destroyed || x.hp < BL.maxHp(x)) { x.destroyed = false; x.hp = BL.maxHp(x); }
      gs.wave.spawnTimer = 1e9; gs.wave.stallTime = 0; gs.wave.enraged = false;
      const h = gs.buildings.find(x => x.type === 'townHall'); const C = { x: h.col + 1.5, y: h.row + 1.5 };
      const e = EN.spawnEnemy(gs, '${spec.k}', 'right', ${spec.mult});
      e.x = C.x + 12.5 + ${spec.dist ?? 2}; e.y = C.y + 0.8;
      delete e.entry; e.route = [];
      if (!EN.enemyConfig('${spec.k}').drops) e.targetId = (EN.pickTarget(gs, e) || {}).id ?? null;
      return { id: e.id, x: e.x, y: e.y, hp: e.hp };
    })()`);
    await L.step(b, 2);
    const follow = `(() => { const e = gs.enemies.find(o => o.id === '${setup.id}'); return e ? { x: e.x, y: e.y } : null; })()`;
    let last = { x: setup.x - 0.6, y: setup.y };
    const frames = spec.frames || 270;
    await D.q(`(()=>{ window.__events = []; return 1; })()`);
    await L.record(b, `e_${spec.k}`, frames, { each: async (i) => {
      const p = await b.eval(`(()=>{ window.__fi = ${i}; const gs = ${L.GS}; const e = gs.enemies.find(o => o.id === '${setup.id}'); return e ? { x: e.x, y: e.y } : null; })()`);
      if (p) last = { x: last.x + (p.x - 0.4 - last.x) * 0.2, y: last.y + (p.y - 0.3 - last.y) * 0.2 };
      await L.cam(b, ZOOM, last.x, last.y);
    } });
    const ev = await D.q(`(window.__events || []).filter(([i, n]) => !/^(enemyHit|towerFired|projectile|buildingDamaged|enemySpawned|coin|rp)/.test(n)).map(([i, n]) => i + ':' + n).join(' ')`);
    out.push(`${spec.k} events: ${ev.slice(0, 600)}`);
    out.push(`${spec.k}: ` + await D.q(`(() => { const e = gs.enemies.find(o => o.id === '${setup.id}'); return (e ? 'alive hp ' + Math.round(e.hp) : 'gone') + ', enemies ' + gs.enemies.length + ', destroyed ' + gs.buildings.filter(x => x.destroyed).length; })()`));
  }
  return out;
};
