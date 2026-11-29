// Session A (daytime boss wave, wave 30): the countdown over the village, the battle at the walls, the raid boss,
// the three heroes' abilities, two spells and DJ Babyface's drop. Run 10_reset.mjs first (PHASE=day).
// ONLY=name1,name2 records just those clips (the rest of the session still plays, unfilmed, to keep the timing).
import { director } from '../director.mjs';

export default async (b, L) => {
  const D = director(b, L);
  const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
  const rec = async (name, frames, opts = {}) => {
    if (only && !only.includes(name)) { for (let i = 0; i < frames; i++) { if (opts.each) await opts.each(i); await L.step(b, 1, opts.dt); } return 'skip ' + name; }
    await L.record(b, name, frames, opts); return 'rec ' + name;
  };
  const out = [];
  // prepare: two spells brewed, DJ meter full, wave speed 1x
  out.push(await D.q(`(()=>{ const r = [gs.brewSpell('lightning'), gs.brewSpell('freeze')].map(x => x.ok ? 'ok' : x.reason);
    const dj = gs.buildings.find(x => x.type === 'dj'); if (dj) dj.hype = 999; gs.wavesCleared = 29; return 'brew ' + r.join(','); })()`));
  await D.speed(1);
  await L.freeze(b);
  await D.hud(true);
  await L.step(b, 30);
  // 1. Start Wave: the countdown banner and the red "!" markers, camera pushing in over the village
  await D.q(`gs.startWave()`);
  out.push(await rec('a_countdown', 240, { each: D.move({ z: 0.42, x: 26.5, y: 26.5 }, { z: 0.62, x: 26.5, y: 26.5 }, 240) }));
  await D.q(`gs.startWaveNow()`);
  // let the raid reach the outer wall
  await D.ff(60 * 32);
  // 2. battle at the walls (no HUD), slow drift
  await D.hud(false);
  let f = await D.front(); out.push('front ' + JSON.stringify(f));
  out.push(await rec('a_battle1', 240, { each: D.move({ z: 0.95, x: f.x - 1, y: f.y }, { z: 1.05, x: f.x + 1, y: f.y }, 240) }));
  // 3. the raid boss (Da Baby Car): slow motion, then real time
  const boss = `(() => { const e = gs.enemies.find(e => e.kind === 'babycar' && e.alive !== false); return e && { x: e.x, y: e.y }; })()`;
  out.push('boss ' + JSON.stringify(await D.q(boss)));
  out.push(await rec('a_boss_slowmo', 180, { dt: 1000 / 240, each: D.follow(boss, 1.25, 180, { z2: 1.45 }) }));
  out.push(await rec('a_boss', 200, { each: D.follow(boss, 0.9, 200, { z2: 1.0 }) }));
  await D.ff(60 * 6);
  // 4. Brisket Feast (HUD on: the hotbar shows the slot used)
  await D.hud(true);
  const king = `(gs.hero && { x: gs.hero.x, y: gs.hero.y })`;
  out.push('king ' + JSON.stringify(await D.q(king)));
  out.push(await rec('a_feast', 220, { each: D.all(D.follow(king, 1.15, 220, { z2: 1.3, smooth: 0.2 }), D.at(40, async () => out.push('feast ' + JSON.stringify(await D.q('gs.useFeast()'))))) }));
  // 5. Encore Cloak
  const queen = `(gs.queen && { x: gs.queen.x, y: gs.queen.y })`;
  out.push(await rec('a_encore', 220, { each: D.all(D.follow(queen, 1.15, 220, { z2: 1.3, smooth: 0.2 }), D.at(40, async () => out.push('encore ' + JSON.stringify(await D.q('gs.useEncore()'))))) }));
  // 6. Arcane Aegis
  const mage = `(() => { const m = gs.buildings.find(x => x.type === 'mageAltar'); return m && { x: m.col + 1, y: m.row + 1 }; })()`;
  const mp = await D.q(mage);
  out.push(await rec('a_aegis', 220, { each: D.all(D.move({ z: 0.85, x: mp.x, y: mp.y }, { z: 1.0, x: mp.x, y: mp.y }, 220), D.at(40, async () => out.push('aegis ' + JSON.stringify(await D.q('gs.useAegis()'))))) }));
  // 7. Lightning Strike and Ice Bag on the biggest group
  await D.ff(60 * 3);
  f = await D.cluster(); out.push('cluster ' + JSON.stringify(f));
  out.push(await rec('a_lightning', 180, { each: D.all(D.move({ z: 1.0, x: f.x, y: f.y }, { z: 1.12, x: f.x, y: f.y }, 180), D.at(40, async () => out.push('lightning ' + JSON.stringify(await D.q(`(()=>{const r=gs.castSpell('lightning', ${f.x}, ${f.y}); return r.ok || r.reason;})()`))))) }));
  f = await D.cluster(); out.push('cluster ' + JSON.stringify(f));
  out.push(await rec('a_freeze', 180, { each: D.all(D.move({ z: 1.0, x: f.x, y: f.y }, { z: 1.12, x: f.x, y: f.y }, 180), D.at(30, async () => out.push('freeze ' + JSON.stringify(await D.q(`(()=>{const r=gs.castSpell('freeze', ${f.x}, ${f.y}); return r.ok || r.reason;})()`))))) }));
  // 8. DJ Babyface: Drop the Beat
  const dj = await D.q(`(() => { const d = gs.buildings.find(x => x.type === 'dj'); return d && { x: d.col + 1, y: d.row + 1, id: d.id }; })()`);
  out.push(await rec('a_beat', 200, { each: D.all(D.move({ z: 0.8, x: dj.x, y: dj.y }, { z: 0.92, x: dj.x, y: dj.y }, 200), D.at(30, async () => out.push('beat ' + JSON.stringify(await D.q(`gs.dropTheBeat('${dj.id}')`))))) }));
  // 9. a wide look at the whole fight at 2x
  await D.hud(true);
  await D.speed(2);
  out.push(await rec('a_wide2x', 240, { each: D.move({ z: 0.5, x: 25, y: 27 }, { z: 0.58, x: 27, y: 25 }, 240) }));
  await D.speed(1);
  out.push(await D.q(`gs.wave.phase + ' alive ' + gs.enemies.length + ' destroyed ' + gs.buildings.filter(x=>x.destroyed).length`));
  return out;
};
