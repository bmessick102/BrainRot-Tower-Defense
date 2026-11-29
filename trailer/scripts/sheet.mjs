// Contact sheet of captured clips: node scripts/sheet.mjs out.jpg clip1 clip2 ... (6 frames each across the clip)
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
const CD = path.join(process.env.CAPTURE_DIR || path.join(os.tmpdir(), 'ibtd-trailer-capture'), 'clips');
const [outFile, ...names] = process.argv.slice(2);
const W = 400, H = 225, N = 6;
const comp = [];
for (let j = 0; j < names.length; j++) {
  const files = fs.readdirSync(path.join(CD, names[j])).filter((x) => x.endsWith('.jpg')).sort();
  for (let i = 0; i < N; i++) {
    const fr = files[Math.min(files.length - 1, Math.round((i / (N - 1)) * (files.length - 1)))];
    comp.push({ input: await sharp(path.join(CD, names[j], fr)).resize(W, H).toBuffer(), left: i * W, top: j * H });
  }
}
await sharp({ create: { width: W * N, height: H * names.length, channels: 3, background: '#000' } }).composite(comp).jpeg({ quality: 80 }).toFile(outFile);
