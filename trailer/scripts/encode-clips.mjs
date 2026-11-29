// Turn the captured frame folders (out/capture/clips/<name>/f00000.jpg ...) into the 60 fps H.264 clips the trailer
// plays (public/clips/<name>.mp4), with Remotion's bundled ffmpeg. Short keyframe interval so seeking is exact and
// fast. `node scripts/encode-clips.mjs [name ...]` (default: every folder).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(process.env.CAPTURE_DIR || path.join(os.tmpdir(), 'ibtd-trailer-capture'), 'clips');
const DEST = path.resolve(HERE, '..', 'public', 'clips');
fs.mkdirSync(DEST, { recursive: true });
/** Remotion's own ffmpeg (installed with @remotion/compositor-*); FFMPEG=... overrides. */
const FFMPEG = process.env.FFMPEG || path.resolve(HERE, '..', 'node_modules', '@remotion', `compositor-${process.platform}-${process.arch}${process.platform === 'win32' ? '-msvc' : process.platform === 'linux' ? '-gnu' : ''}`, process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg');
const names = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(SRC).filter((d) => fs.statSync(path.join(SRC, d)).isDirectory());
for (const n of names) {
  const dir = path.join(SRC, n);
  const count = fs.readdirSync(dir).filter((x) => x.endsWith('.jpg')).length;
  if (!count) { console.log('empty: ' + n); continue; }
  const out = path.join(DEST, `${n}.mp4`);
  execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-framerate', '60', '-i', path.join(dir, 'f%05d.jpg'),
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-g', '30', '-movflags', '+faststart', out],
  { stdio: 'inherit' });
  console.log(`${n}: ${count} frames -> ${(fs.statSync(out).size / 1e6).toFixed(1)} MB`);
}
