// Dismiss the guide, tips and achievement toasts; hide the dev version label.
export default async (b, L) => {
  const r = await b.eval(`(()=>{ const gs=${L.GS}; const ui=${L.sc('UIScene')}; const out=[];
    for (const f of ['skipFuelGuide','skipLabGuide','hideAllTips','dismissTip']) { try { gs[f](); out.push(f); } catch(e) { out.push(f+' x '+e.message); } }
    try { ui.refreshGuide && ui.refreshGuide(); } catch(e) { out.push('rg '+e.message); }
    const v = window.__IBTD__.scene.getScene('VersionScene'); if (v) v.scene.setVisible(false);
    gs.save();
    return out.join(','); })()`);
  await L.sleep(8000);
  await b.shot('05_clean.png');
  return r;
};
