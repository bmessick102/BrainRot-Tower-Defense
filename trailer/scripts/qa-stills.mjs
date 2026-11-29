// QA: render stills of the trailer at given seconds (default: two or three per scene) into out/qa/, plus a contact
// sheet (out/qa/sheet.jpg). `node scripts/qa-stills.mjs [sec ...]` ; SCALE=0.5 by default.
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import path from 'node:path';
import fs from 'node:fs';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const OUT = path.join(ROOT, 'out', 'qa');
fs.mkdirSync(OUT, { recursive: true });
const secs = process.argv.slice(2).length ? process.argv.slice(2).map(Number)
  : [0.6, 1.5, 3.0, 4.5, 7.3, 9.9, 12.4, 14.3, 16.5, 19.0, 21.8, 24.5, 27.2, 28.3, 31.4, 33.4, 35.6, 37.3, 39.6, 41.3, 43.0, 45.0, 46.6, 49.6, 51.2, 53.3, 55.0, 58.5];
const scale = Number(process.env.SCALE || 0.5);
const serveUrl = await bundle({ entryPoint: path.join(ROOT, 'src', 'index.ts'), publicDir: path.join(ROOT, 'public') });
const composition = await selectComposition({ serveUrl, id: 'iBTD-Trailer' });
const files = [];
for (const s of secs) {
  const frame = Math.round(s * 60);
  const output = path.join(OUT, `t${String(s.toFixed(1)).padStart(4, '0')}.jpg`);
  await renderStill({ composition, serveUrl, output, frame, scale, imageFormat: 'jpeg', jpegQuality: 85 });
  files.push(output);
  process.stdout.write(`${s}s `);
}
const W = 480, H = 270, cols = 4;
const rows = Math.ceil(files.length / cols);
await sharp({ create: { width: W * cols, height: H * rows, channels: 3, background: '#000' } })
  .composite(await Promise.all(files.map(async (f, i) => ({ input: await sharp(f).resize(W, H).toBuffer(), left: (i % cols) * W, top: Math.floor(i / cols) * H }))))
  .jpeg({ quality: 85 }).toFile(path.join(OUT, 'sheet.jpg'));
console.log('\nsheet: out/qa/sheet.jpg');
