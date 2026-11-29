// Run one capture step against the capture browser.
//   node scripts/capture/run.mjs start          start the muted headless Chrome (port 9350) and leave it running
//   node scripts/capture/run.mjs <step.mjs>     attach to it and run the step's default export (b, lib)
//   node scripts/capture/run.mjs stop           close it
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { launch } from './cdp.mjs';
import * as lib from './lib.mjs';

const arg = process.argv[2];
const port = Number(process.env.CDP_PORT || 9350);
if (arg === 'start') {
  const b = await launch({ port, swiftshader: process.env.GPU !== '1' });
  console.log('chrome up on', port, 'pid', b.proc && b.proc.pid);
  b.detach();
  process.exit(0);
}
const b = await launch({ port, attach: true });
if (arg === 'stop') { await b.close(); console.log('closed'); process.exit(0); }
const mod = await import(pathToFileURL(path.resolve(arg)).href + '?' + Date.now());
try {
  const r = await mod.default(b, lib);
  if (r !== undefined) console.log(typeof r === 'string' ? r : JSON.stringify(r, null, 1));
} catch (e) { console.log('ERROR', e.stack || e.message); }
const errs = b.logs.filter((l) => /EXC|error/i.test(l));
if (errs.length) console.log('PAGE LOGS:\n' + errs.slice(-12).join('\n'));
b.detach();
process.exit(0);
