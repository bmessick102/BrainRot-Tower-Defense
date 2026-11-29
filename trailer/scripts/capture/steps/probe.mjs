export default async (b, L) => {
  await L.toTitle(b);
  const r = await b.eval(`(()=>{const g=window.__IBTD__; const gl=g.renderer.gl; const d=gl&&gl.getExtension('WEBGL_debug_renderer_info'); return {type:g.renderer.type, w:g.canvas.width, h:g.canvas.height, gpu: d?gl.getParameter(d.UNMASKED_RENDERER_WEBGL):'?'}})()`);
  await b.shot('probe_title.png');
  return r;
};
