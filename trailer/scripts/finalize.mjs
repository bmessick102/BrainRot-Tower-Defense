// The last step of `npm run render`: Remotion's MP4 carries AAC audio padded to whole 1024-sample packets (90.005 s
// against the 90.000 s picture), so the final file takes the picture as rendered (copied, not re-encoded) and the
// soundtrack from Remotion's lossless WAV render, encoded once to AAC 320 kbps and trimmed to the trailer's exact
// length (an edit list marks the end), so both streams are exactly 1:30 (5,400 frames).
//   node scripts/finalize.mjs [video.mp4] [audio.wav] [out.mp4]
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const BIN = path.join(ROOT, 'node_modules', '@remotion', `compositor-${process.platform}-${process.arch}${process.platform === 'win32' ? '-msvc' : process.platform === 'linux' ? '-gnu' : ''}`);
const FFMPEG = process.env.FFMPEG || path.join(BIN, process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg');
const [video = 'out/iBTD_Trailer_render.mp4', audio = 'out/iBTD_Trailer_audio.wav', out = 'out/iBTD_Trailer.mp4'] = process.argv.slice(2);
const SECONDS = '90.000';
execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-i', path.resolve(ROOT, video), '-i', path.resolve(ROOT, audio),
  '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-af', `atrim=0:${SECONDS}`,
  '-t', SECONDS, '-movflags', '+faststart', path.resolve(ROOT, out)], { stdio: 'inherit' });
console.log('final: ' + out);
