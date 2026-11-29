// Camera and action helpers shared by the capture sessions (sessionA/B/C.mjs). Everything runs on the frozen,
// hand-stepped clock from lib.freeze(), so every recorded frame is exactly 1/60 s of game time apart.
export function director(b, L) {
  const GS = L.GS;
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); // ease-in-out cubic
  const lerp = (a, c, t) => a + (c - a) * t;
  const D = {
    /** Fast-forward n frames without filming. */
    ff: (n) => L.step(b, n),
    /** Wave speed (1, 2 or 4): the game's own 2x / 4x setting. */
    speed: (v) => b.eval(`(async()=>{ const F = await import('/BrainRot-Tower-Defense/src/logic/fastForward.js'); return F.setWaveSpeed(${v}); })()`),
    q: (expr) => b.eval(`(()=>{ const gs=${GS}; return (${expr}); })()`),
    /** A camera move from a to c ({ z, x, y } in grid units) over the clip, eased. */
    move: (a, c, frames, { easing = true } = {}) => async (i) => {
      const t = frames <= 1 ? 1 : i / (frames - 1);
      const k = easing ? ease(t) : t;
      await L.cam(b, lerp(a.z, c.z, k), lerp(a.x, c.x, k), lerp(a.y, c.y, k));
    },
    /** Follow a point read from the game every frame (smoothed), at zoom z (optionally drifting to z2). */
    follow: (expr, z, frames, { z2 = z, smooth = 0.12, offset = [0, 0] } = {}) => {
      let cur = null;
      return async (i) => {
        const p = await D.q(expr);
        if (p) cur = cur ? { x: lerp(cur.x, p.x, smooth), y: lerp(cur.y, p.y, smooth) } : { x: p.x, y: p.y };
        if (!cur) return;
        await L.cam(b, lerp(z, z2, ease(i / Math.max(1, frames - 1))), cur.x + offset[0], cur.y + offset[1]);
      };
    },
    /** The middle of the biggest group of live enemies (grid units), or null. */
    cluster: (filter = 'true') => D.q(`(()=>{ const es = gs.enemies.filter(e => e.alive !== false && (${filter})); if (!es.length) return null;
      let best = null, bn = -1; for (const e of es) { const n = es.filter(o => Math.hypot(o.x - e.x, o.y - e.y) < 3).length; if (n > bn) { bn = n; best = e; } }
      const near = es.filter(o => Math.hypot(o.x - best.x, o.y - best.y) < 3); return { x: near.reduce((s, o) => s + o.x, 0) / near.length, y: near.reduce((s, o) => s + o.y, 0) / near.length, n: bn }; })()`),
    /** The live enemy group nearest the Village Hall (where the fighting is). */
    front: () => D.q(`(()=>{ const h = gs.buildings.find(x => x.type === 'townHall'); const C = h.col + 1.5, R = h.row + 1.5;
      const es = gs.enemies.filter(e => e.alive !== false).sort((a, c) => Math.hypot(a.x - C, a.y - R) - Math.hypot(c.x - C, c.y - R)).slice(0, 8);
      if (!es.length) return null; return { x: es.reduce((s, o) => s + o.x, 0) / es.length, y: es.reduce((s, o) => s + o.y, 0) / es.length, n: es.length }; })()`),
    hud: (show) => L.hud(b, show),
    /** Run `each` hooks in order for the same frame. */
    all: (...fns) => async (i) => { for (const f of fns) if (f) await f(i); },
    /** Do `fn` once, at frame k. */
    at: (k, fn) => async (i) => { if (i === k) await fn(); }
  };
  return D;
}
