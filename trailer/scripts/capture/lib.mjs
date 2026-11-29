// Helpers for driving the game in the capture browser (the dev build exposes the Phaser game as window.__IBTD__).
import fs from 'node:fs';
import path from 'node:path';
import { OUT, sleep } from './cdp.mjs';

export const PORT = Number(process.env.GAME_PORT || 5350);
/** The local dev server with the in-browser backend: no account, no server, no email anywhere. */
export const URL = `http://localhost:${PORT}/BrainRot-Tower-Defense/?backend=local`;
export const sc = (n) => `window.__IBTD__.scene.getScene('${n}')`;
export const GS = `window.__IBTD__.registry.get('gameState')`;
export const active = (b) => b.eval(`window.__IBTD__.scene.getScenes(true).map(s=>s.sys.settings.key).join(',')`);

/** Load the game and wait for the title or login screen (tapping "Tap to start" if the browser asks for it). */
export async function toTitle(b) {
  await b.goto(URL); await sleep(1500);
  await b.waitFor(`window.__IBTD__ && window.__IBTD__.scene.getScenes(true).length>0`, 90000);
  await b.waitFor(`(()=>{const a=window.__IBTD__.scene.getScenes(true).map(s=>s.sys.settings.key); return a.includes('TitleScene')||a.includes('AuthScene')||(()=>{const s=window.__IBTD__.scene.getScene('BootScene'); return s&&s.children.list.some(o=>/to start/i.test(o.text||''))})()})()`, 180000);
  if ((await active(b)).includes('BootScene')) await b.click(960, 900);
  await b.waitFor(`window.__IBTD__.scene.isActive('TitleScene')||window.__IBTD__.scene.isActive('AuthScene')`, 90000);
}

/** Visible text objects of a scene (with screen positions in view px: the HUD is laid out in 1280 x 720). */
export const findText = (b, scene, pat) => b.eval(`(()=>{const s=${sc(scene)}; const re=new RegExp(${JSON.stringify(pat)}); const res=[]; const walk=(l)=>{for(const o of l){ if(o.text!==undefined&&o.visible&&o.alpha>0&&re.test(String(o.text))){ let v=o, ok=true; while(v){ if(v.visible===false){ok=false;break;} v=v.parentContainer;} if(ok){ const m=o.getWorldTransformMatrix(); res.push({x:m.tx, y:m.ty, t:String(o.text)}); } } if(o.list) walk(o.list);} }; walk(s.children.list); return res;})()`);

/**
 * Deterministic clock: stop Phaser's requestAnimationFrame loop and drive the game by hand, one 60 fps step at a
 * time, with Date.now / performance.now returning the same virtual time (the tween manager reads Date.now). Each
 * step is then screenshotted, so a clip plays back perfectly smooth however slow the capture browser is.
 */
export async function freeze(b) {
  return b.eval(`(()=>{
    const g = window.__IBTD__;
    if (window.__vt) return 'already';
    g.loop.sleep();
    const realNow = performance.now.bind(performance), realDate = Date.now;
    const t0 = realNow(), d0 = realDate();
    window.__vt = { t: t0 };
    performance.now = () => window.__vt.t;
    Date.now = () => d0 + (window.__vt.t - t0);
    return 'frozen';
  })()`);
}

/** Advance the game by n steps of dt ms (rendering each one). */
export const step = (b, n = 1, dt = 1000 / 60) => b.eval(`(()=>{ const g=window.__IBTD__; for(let i=0;i<${n};i++){ window.__vt.t += ${dt}; g.step(window.__vt.t, ${dt}); } return window.__vt.t; })()`);

/** Give the real event loop a moment (image decodes, the asset loader) without moving game time. */
export async function settle(b, ms = 300) { await sleep(ms); await b.eval('1'); }

/**
 * Record `frames` frames into out/capture/clips/<name>/f00000.jpg. `each(i)` runs before frame i (optional, for
 * camera moves or actions). Returns the folder.
 */
export async function record(b, name, frames, { each, dt = 1000 / 60, quality = 92 } = {}) {
  const dir = path.join(OUT, 'clips', name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const t0 = Date.now();
  for (let i = 0; i < frames; i++) {
    if (each) await each(i);
    await step(b, 1, dt);
    const buf = await b.shotBuffer('jpeg', quality);
    fs.writeFileSync(path.join(dir, `f${String(i).padStart(5, '0')}.jpg`), buf);
    if (i % 60 === 0) process.stdout.write(`${name} ${i}/${frames} ${Math.round((Date.now() - t0) / 1000)}s\n`);
  }
  return dir;
}

/**
 * Point the map camera: zoom (per view pixel, like the game's own zoom numbers) centered on grid tile (col, row).
 * The game scene works in canvas pixels, and the capture canvas is 1.5x the 1280 x 720 view.
 */
export const cam = (b, zoom, col, row) => b.eval(`(async()=>{
  const ISO = await import('/BrainRot-Tower-Defense/src/logic/iso.js');
  const s = ${sc('GameScene')}; const c = s.cameras.main; const p = ISO.gridToScreen(${col}, ${row});
  c.setZoom(${zoom} * 1.5); c.centerOn(p.x, p.y); return [p.x, p.y, c.zoom];
})()`);

/** Hide the HUD (UIScene) and the dev version label, or show the HUD again. */
export const hud = (b, show) => b.eval(`(()=>{ const g=window.__IBTD__; const u=g.scene.getScene('UIScene'); if(u) u.scene.setVisible(${!!show}); const v=g.scene.getScene('VersionScene'); if(v) v.scene.setVisible(false); return 1; })()`);

export { sleep, OUT };
