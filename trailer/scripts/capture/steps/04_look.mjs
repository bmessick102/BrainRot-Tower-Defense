export default async (b, L) => {
  const z = Number(process.env.ZOOM || 0);
  const r = await b.eval(`(()=>{ const s=${L.sc('GameScene')}; const c=s.cameras.main; ${z ? `c.setZoom(${z});` : ''} return {zoom:c.zoom, min:c.minZoom||null, sx:c.scrollX, sy:c.scrollY, w:c.width, h:c.height, mid:c.midPoint}; })()`);
  await L.sleep(1500);
  await b.shot(process.env.NAME || '04_look.png');
  return r;
};
