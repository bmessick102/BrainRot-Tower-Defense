// START GAME -> name the first village -> Create & Play, then wait for the village.
export default async (b, L) => {
  const sc = L.sc('TitleScene');
  await b.click(960, 735); await L.sleep(1500);
  const p = await b.eval(`(()=>{const s=${sc}; let f=null; const w=(l)=>{for(const o of l){ if(o.text==='Create & Play'){ const m=o.parentContainer||o; f={x:m.x,y:m.y}; } if(o.list) w(o.list);} }; w(s.children.list); return f;})()`);
  if (p) await b.click(p.x * 1.5, p.y * 1.5);
  await b.waitFor(`window.__IBTD__.scene.isActive('UIScene')`, 90000);
  await L.sleep(4000);
  await b.shot('02_village.png');
  return L.active(b);
};
