// Builds the app and browser icons from one square master picture (v0.23). Run `npm run make-icons` after replacing
// docs/branding/app_icon.png (1024 x 1024 or larger, square, the art filling the whole square, no rounded corners).
// An optional docs/branding/app_icon_small.png (square too) is used for the 32 px tab icon instead, for art simplified
// so it still reads that small.
//
// Writes into public/ (linked from index.html and public/manifest.webmanifest):
//   apple-touch-icon.png   180, square: iOS rounds the corners itself
//   icon-maskable-512.png  512, square: Android crops it to its own shape (keep the subject in the middle 80%)
//   favicon-32.png, favicon-192.png, icon-512.png  rounded app-style corners baked in (CORNER of the side)
// Usage: node scripts/make-icons.mjs [master.png] [outDir]
import sharp from 'sharp';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const MASTER = process.argv[2] || 'docs/branding/app_icon.png';
const SMALL = 'docs/branding/app_icon_small.png';
const OUT = process.argv[3] || 'public';
const CORNER = 0.225; // corner radius as a share of the side (the v0.8.1 icons' rounding)

const meta = await sharp(MASTER).metadata();
if (meta.width !== meta.height) throw new Error(`${MASTER} must be square, it is ${meta.width} x ${meta.height}`);
if (meta.width < 512) throw new Error(`${MASTER} must be at least 512 px, it is ${meta.width}`);

const resized = (src, size) => sharp(src).resize(size, size, { kernel: 'lanczos3' }).ensureAlpha();

/** The picture at `size` with rounded corners (a rounded-square mask, cut at 4x and scaled down for smooth edges). */
async function rounded(src, size) {
  const big = size * 4, r = big * CORNER;
  const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${big}" height="${big}"><rect width="${big}" height="${big}" rx="${r}" ry="${r}" fill="#fff"/></svg>`);
  const cut = await sharp(src).resize(big, big, { kernel: 'lanczos3' }).ensureAlpha()
    .composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
  return sharp(cut).resize(size, size, { kernel: 'lanczos3' }).png({ compressionLevel: 9 });
}

const jobs = [
  ['apple-touch-icon.png', () => resized(MASTER, 180).png({ compressionLevel: 9 })],
  ['icon-maskable-512.png', () => resized(MASTER, 512).png({ compressionLevel: 9 })],
  ['favicon-32.png', () => rounded(existsSync(SMALL) ? SMALL : MASTER, 32)],
  ['favicon-192.png', () => rounded(MASTER, 192)],
  ['icon-512.png', () => rounded(MASTER, 512)]
];
for (const [name, make] of jobs) {
  await (await make()).toFile(join(OUT, name));
  console.log(`  ok  ${join(OUT, name)}`);
}
