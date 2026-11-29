// Try a wave: how strong, where they come from. Snapshots every 4 s of game time.
export default async (b, L) => {
  const n = Number(process.env.WAVE || 30);
  const out = [];
  await L.freeze(b);
  out.push(await b.eval(`(()=>{ const gs=${L.GS}; gs.wavesCleared=${n - 1}; const r=gs.startWave(); gs.startWaveNow(); return JSON.stringify({r, w: gs.wave && {phase: gs.wave.phase, number: gs.wave.number, theme: gs.wave.theme}}); })()`));
  await L.cam(b, 0.5, 26, 26);
  for (let i = 0; i < 10; i++) {
    await L.step(b, 240);
    out.push(await b.eval(`(()=>{ const gs=${L.GS}; const k={}; for(const e of gs.enemies) k[e.kind]=(k[e.kind]||0)+1; return ${i}+' '+gs.wave.phase+' alive '+gs.enemies.length+' '+JSON.stringify(k)+' destroyed '+gs.buildings.filter(x=>x.destroyed).length; })()`));
    await b.shot(`07_w${n}_${i}.png`);
  }
  return out;
};
