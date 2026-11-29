// Reload the game and open the saved test village again (a clean state between clips; the save is never mid-wave),
// then quiet it for filming: no guide, tips or achievement toasts, the dev version label hidden, every enemy
// already "met" (so waves are the normal themed / boss waves, not debut waves), and the clock set by PHASE.
export default async (b, L) => {
  await L.toTitle(b);
  await b.waitFor(`window.__IBTD__.scene.isActive('TitleScene')`, 60000);
  await L.sleep(1500);
  // a new game version opens What's New over the title once: close it (its X, top right)
  for (let i = 0; i < 3; i++) {
    const wn = await L.findText(b, 'TitleScene', "^What's New in");
    if (!wn.length) break;
    await b.click(1612, 78); await L.sleep(800);
  }
  await b.click(960, 735);
  await b.waitFor(`window.__IBTD__.scene.isActive('UIScene') && window.__IBTD__.registry.get('gameState')`, 90000);
  await L.sleep(3000);
  const phase = process.env.PHASE || 'day';
  const t = Number(process.env.PHASE_T || 30);
  const r = await b.eval(`(async()=>{
    const CFG = (await import('/BrainRot-Tower-Defense/src/config.js')).CONFIG;
    const gs = ${L.GS}; const ui = ${L.sc('UIScene')};
    ui.queueToast = () => {};
    for (const f of ['skipFuelGuide','skipLabGuide','hideAllTips']) { try { gs[f](); } catch {} }
    try { ui.refreshGuide && ui.refreshGuide(); } catch {}
    gs.debuted = Object.keys(CFG.enemies);
    gs.clock = { phase: '${phase}', t: ${t} };
    const v = window.__IBTD__.scene.getScene('VersionScene'); if (v) v.scene.setVisible(false);
    return gs.debuted.length + ' kinds; clock ' + JSON.stringify(gs.clock) + '; cleared ' + gs.wavesCleared;
  })()`);
  await L.sleep(2500);
  return r;
};
