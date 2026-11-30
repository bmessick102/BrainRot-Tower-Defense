// Session I (v0.15.11): (1) i_rankup + i_leader (day; ONLY=i_rankup): the account's furthest wave is set to 159 and
// the village's waves cleared to 159, wave 160 is started and then cleared (its queue emptied, its enemies gone: the
// game's own checkWaveCleared runs on the next frame), so the game announces "Wave 160 cleared!" and the account
// tracker's promotion() raises the "New league!" toast for the WarLord league (UIScene leaguePromoted -> queueToast;
// 10_reset.mjs mutes toasts, so the game's own queueToast is put back first); then the game's Leaderboard window opens.
// (2) i_gnomes (night; ONLY=i_gnomes): a wave attacking with its spawning paused, a few buildings by a Villager House
// damaged, and the camera close on the gnomes coming out and repairing them (villagers.js stepGnomeRepairs).
// Run 10_reset.mjs first (PHASE=day for i_rankup, PHASE=night for i_gnomes). Clip frames: the wave clears on
// i_rankup frame 20.
import { director } from '../director.mjs';

export const CLEAR_AT = 20;
export default async (b, L) => {
  const D = director(b, L);
  const out = [];
  const GSc = L.sc('GameScene'), UI = L.sc('UIScene');
  const only = (process.env.ONLY || '').split(',').filter(Boolean);
  const want = (n) => !only.length || only.includes(n);
  await D.speed(1);
  await L.freeze(b);

  if (want('i_rankup')) {
    await D.hud(true);
    out.push(await b.eval(`(async()=>{ const { session } = await import('/BrainRot-Tower-Defense/src/net/account.js'); const gs=${L.GS}; const ui=${UI};
      delete ui.queueToast; // (10_reset.mjs muted the toasts on this instance) the game's own toasts again
      session.stats.bestWave = 159; gs.wavesCleared = 159; gs.gold = 2e6;
      gs.startWave(); gs.startWaveNow(); return 'best ' + session.stats.bestWave + ' wave ' + gs.wave.number + ' ' + gs.wave.phase; })()`));
    for (let i = 0; i < 40 && (await D.q('gs.wave.phase')) !== 'active'; i++) await L.step(b, 15);
    await L.step(b, 60);
    out.push('phase ' + await D.q('gs.wave.phase + " " + gs.wave.number + " enemies " + gs.enemies.length'));
    const h = await D.q(`(()=>{ const x = gs.buildings.find(o => o.type === 'townHall'); return { x: x.col + 1.5, y: x.row + 1.5 }; })()`);
    await L.cam(b, 0.95, h.x, h.y + 1);
    await D.q(`(()=>{ window.__events = []; if (!window.__evHook2) { window.__evHook2 = true; const o = gs.emit.bind(gs); gs.emit = (n, d) => { (window.__events = window.__events || []).push(n + (d && d.key ? ':' + d.key : '')); return o(n, d); }; } return 1; })()`);
    await L.record(b, 'i_rankup', 170, { each: async (i) => {
      if (i === CLEAR_AT - 1) await D.q(`(()=>{ gs.wave.queues = {}; gs.enemies.length = 0; return 1; })()`);
    } });
    out.push('events ' + await D.q(`(window.__events || []).filter(n => /wave|league|achiev/i.test(n)).join(' ')`));
    out.push('best now ' + await b.eval(`(async()=>{ const { session } = await import('/BrainRot-Tower-Defense/src/net/account.js'); return session.stats.bestWave; })()`));
    // the Leaderboard (the game's own window), loaded before filming
    await b.eval(`(async()=>{ const { session } = await import('/BrainRot-Tower-Defense/src/net/account.js'); const { LeaderboardWindow } = await import('/BrainRot-Tower-Defense/src/objects/LeaderboardWindow.js');
      window.__lb = new LeaderboardWindow(${UI}, { session, onClose: () => {} }); return 1; })()`);
    for (let i = 0; i < 20; i++) { await L.settle(b, 300); await L.step(b, 2); }
    await L.record(b, 'i_leader', 150);
    await b.eval(`(()=>{ try { window.__lb.modal.close(); } catch {} return 1; })()`);
    await L.step(b, 10);
  }

  if (want('i_gnomes')) {
    await D.hud(false);
    out.push(await D.q(`(()=>{ gs.startWave(); gs.startWaveNow(); return gs.wave.phase; })()`));
    for (let i = 0; i < 40 && (await D.q('gs.wave.phase')) !== 'active'; i++) await L.step(b, 15);
    await D.q(`(()=>{ gs.wave.spawnTimer = 1e9; gs.wave.openTimer = 1e9; gs.enemies.length = 0; return 1; })()`); // (the queue stays: the wave stays on)
    // a Villager House in the outer ring and the three buildings (not walls) nearest it, hurt to an eighth (so their health bars climb all through the shot)
    const pick = await b.eval(`(async()=>{ const BL = await import('/BrainRot-Tower-Defense/src/logic/buildings.js'); const gs=${L.GS};
      const hall = gs.buildings.find(o => o.type === 'townHall');
      const ctr = (o) => { const d = BL.footprintDims(o.type, o.orient || 'x'); return { x: o.col + d.w / 2, y: o.row + d.h / 2 }; };
      const houses = gs.buildings.filter(o => o.type === 'house' && !o.destroyed);
      const house = houses.sort((a, c) => Math.hypot(ctr(a).x - hall.col, ctr(a).y - hall.row) - Math.hypot(ctr(c).x - hall.col, ctr(c).y - hall.row))[0];
      const hc = ctr(house);
      const near = gs.buildings.filter(o => o.type !== 'wall' && o.type !== 'house' && !o.destroyed).sort((a, c) => Math.hypot(ctr(a).x - hc.x, ctr(a).y - hc.y) - Math.hypot(ctr(c).x - hc.x, ctr(c).y - hc.y)).slice(0, 3);
      for (const o of near) { o.hp = BL.maxHp(o) * 0.12; o.underFire = 0; }
      return { house: hc, targets: near.map(o => ({ id: o.id, type: o.type, ...ctr(o) })) }; })()`);
    out.push('gnomes pick ' + JSON.stringify(pick));
    const t0 = pick.targets[0];
    // let the gnomes come out and reach the first building (about 4 s), then film them repairing it
    await L.cam(b, 2.5, t0.x - 0.6, t0.y - 0.6);
    await L.step(b, 240);
    const gn = await b.eval(`(()=>{ const v = ${GSc}.villagers; const out = []; for (const g of v.gnomes.values()) out.push({ s: g.state, job: String(g.job || ''), x: g.x, y: g.y, pose: g.pose }); return out; })()`);
    // close on a gnome at work on a repair (the building with the most repairers), between it and its building
    const working = gn.filter((g) => g.s === 'working' && g.job.startsWith('repair:'));
    const count = (id) => working.filter((g) => g.job.split(':')[1] === id).length;
    working.sort((a, c) => count(c.job.split(':')[1]) - count(a.job.split(':')[1]));
    const g0 = working[0];
    const tgt = g0 ? pick.targets.find((t) => t.id === g0.job.split(':')[1]) || t0 : t0;
    const fx = g0 ? (g0.x + tgt.x) / 2 - 0.5 : t0.x - 0.6, fy = g0 ? (g0.y + tgt.y) / 2 - 0.5 : t0.y - 0.6;
    out.push('gnomes working ' + working.length + ' on ' + (g0 ? g0.job : 'none') + ' focus ' + fx.toFixed(1) + ',' + fy.toFixed(1));
    await L.record(b, 'i_gnomes', 200, { each: async (i) => { await L.cam(b, 3.0 + 0.2 * i / 199, fx, fy); } });
    out.push('phase ' + await D.q('gs.wave.phase'));
  }
  return out;
};
