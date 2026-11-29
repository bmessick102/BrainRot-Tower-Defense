// Minimal Chrome DevTools Protocol driver for the gameplay capture (headless Chrome, Node's built-in WebSocket).
// Every Chrome started here is MUTED (--mute-audio): headless Chrome otherwise plays the game's sound out loud.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

/**
 * Raw captures (frames, screenshots) and the capture browser's profile live OUTSIDE the repo (CAPTURE_DIR, default
 * <temp>/ibtd-trailer-capture): a Chrome profile holds locked files, and any dev server watching the repo (Vite)
 * crashes on them. scripts/encode-clips.mjs reads the frames from the same place.
 */
export const OUT = process.env.CAPTURE_DIR || path.join(os.tmpdir(), 'ibtd-trailer-capture');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Start a muted headless Chrome with remote debugging (it keeps running until `close`), or attach to one. */
export async function launch({ port = 9350, width = 1920, height = 1080, profile = 'profile', attach = false, swiftshader = true } = {}) {
  fs.mkdirSync(OUT, { recursive: true });
  const dir = path.join(OUT, profile);
  const gl = swiftshader ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [];
  const proc = attach ? null : spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`,
    `--window-size=${width},${height}`, '--no-first-run', '--no-default-browser-check', '--mute-audio',
    '--autoplay-policy=no-user-gesture-required', ...gl, 'about:blank'], { stdio: 'ignore', detached: true });
  if (proc) proc.unref();
  let targets;
  for (let i = 0; i < 75; i++) {
    try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (targets.find((t) => t.type === 'page')) break; } catch { /* not up yet */ }
    await sleep(200);
  }
  const page = targets.find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let id = 0;
  const pending = new Map();
  const logs = [];
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) { const { res, rej } = pending.get(msg.id); pending.delete(msg.id); msg.error ? rej(new Error(JSON.stringify(msg.error))) : res(msg.result); }
    if (msg.method === 'Runtime.consoleAPICalled') logs.push(msg.params.type + ': ' + msg.params.args.map((a) => a.value ?? a.description).join(' '));
    if (msg.method === 'Runtime.exceptionThrown') logs.push('EXCEPTION: ' + JSON.stringify(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text));
  });
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  const api = {
    send, logs, proc,
    async goto(url) { await send('Page.navigate', { url }); },
    async eval(expr) {
      const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error('eval: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
      return r.result.value;
    },
    async shotBuffer(format = 'jpeg', quality = 95) {
      const r = await send('Page.captureScreenshot', { format, quality: format === 'jpeg' ? quality : undefined, optimizeForSpeed: true });
      return Buffer.from(r.data, 'base64');
    },
    async shot(file) {
      fs.mkdirSync(path.dirname(path.resolve(OUT, file)), { recursive: true });
      fs.writeFileSync(path.resolve(OUT, file), await api.shotBuffer('png'));
      return path.resolve(OUT, file);
    },
    async click(x, y) {
      for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
    },
    async move(x, y) { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); },
    async waitFor(expr, ms = 20000) {
      const t0 = Date.now();
      while (Date.now() - t0 < ms) { try { if (await api.eval(expr)) return true; } catch { /* not yet */ } await sleep(150); }
      throw new Error('timeout waiting for ' + expr);
    },
    async close() { try { await send('Browser.close'); } catch { /* gone */ } try { proc && proc.kill(); } catch { /* gone */ } },
    detach() { ws.close(); }
  };
  return api;
}
