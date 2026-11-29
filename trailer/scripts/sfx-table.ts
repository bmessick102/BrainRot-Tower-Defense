// Print the mix: the music tracks' steady gains and loudness, and every sound-effect cue (start, file length, plays
// until, gain, its loudness and peak as played) for checking the balance and that nothing is cut:
//   npx tsx scripts/sfx-table.ts
import { SFX, PEAK_CAP } from '../src/sfx';
import META from '../src/audioMeta.json';
import { LEVELS, MASTER, MUSIC_RMS } from '../src/levels';
import { FPS, INTRO } from '../src/timing';

const meta = META as Record<string, { duration: number; peakDb: number; activeRmsDb: number }>;
const dB = (g: number) => `${g >= 1 ? '+' : ''}${(20 * Math.log10(g)).toFixed(1)} dB`;
console.log('Music (one steady gain each, no ducking):');
console.log('| Track | Gain | Loudness as played (active RMS) | Peak as played |\n| --- | --- | --- | --- |');
for (const [k, file] of [['jingle', 'music_startup_jingle.mp3'], ['title', 'music_title.mp3'], ['attack', 'music_attack.mp3'], ['ambience', 'ambient_day.mp3']] as const) {
  const g = MASTER * LEVELS[k];
  console.log(`| \`${file}\` | x${g.toFixed(2)} (${dB(g)}) | ${(meta[file].activeRmsDb + 20 * Math.log10(g)).toFixed(1)} dB | ${(meta[file].peakDb + 20 * Math.log10(g)).toFixed(1)} dBFS |`);
}
console.log(`\nEffects (each brought to its loudness target, peak capped at ${PEAK_CAP} dBFS):`);
console.log('| Effect | File | Starts (s) | File length (s) | Plays until (s) | Gain | Loudness as played | Peak as played |');
console.log('| --- | --- | --- | --- | --- | --- | --- | --- |');
for (const c of SFX) {
  const start = c.from / FPS + INTRO, m = meta[c.src], g = MASTER * c.volume, gdb = 20 * Math.log10(g);
  const until = start + Math.min(c.len / FPS, m.duration);
  const cutNote = c.len / FPS < m.duration - 0.05 ? ` (cut, ${(c.fadeOut / FPS).toFixed(2)} s fade)` : '';
  console.log(`| ${c.name} | \`${c.src}\` | ${start.toFixed(2)} | ${m.duration.toFixed(2)} | ${until.toFixed(2)}${cutNote} | x${g.toFixed(2)} (${dB(g)}) | ${(m.activeRmsDb + gdb).toFixed(1)} dB | ${(m.peakDb + gdb).toFixed(1)} dBFS |`);
}
console.log('\nMusic loudness targets used:', JSON.stringify(Object.fromEntries(Object.entries(MUSIC_RMS).map(([k, v]) => [k, +v.toFixed(1)]))));
