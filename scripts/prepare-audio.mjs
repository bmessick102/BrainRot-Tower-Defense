// Prepares the game's sounds. Run with: npm run prepare-audio (then npm run prepare-art to refresh the manifest
// if you added or removed a file).
//
// Reads the originals from art-source/audio/ and writes the game's copies to public/assets/audio/ (same names),
// smaller for phones (v0.6.2): music and ambience are what the game streams in when they first play, and every
// sound is decoded into memory in full (a 4-minute stereo track is about 80 MB decoded), so length and channels
// matter as much as the file size.
//   - music_*         96 kbps (stereo kept), except KEEP_AS_IS (the startup jingle, copied as supplied)
//   - ambient_*       96 kbps mono (background beds)
//   - LOOPS           long looping effects: 96 kbps mono
//   - CLIPS           effects the game only ever plays the start of (playSfxClip's maxSeconds), or voice lines cropped
//                     by request: trimmed to that, with a short fade so the cut never clicks
//   - any other sfx_* (not a loop) longer than SFX_MAX_SECONDS: trimmed to that the same way (v0.21.7, Brady: smaller
//                     files; music, ambience and LOOPS keep their length)
//   - other effects   re-encoded at 128 kbps only if the original is higher; otherwise copied as is
// Uses the `ffmpeg-static` dev dependency.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import ffmpeg from 'ffmpeg-static';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'art-source', 'audio');
const OUT = path.join(ROOT, 'public', 'assets', 'audio');

const LOOPS = new Set(['sfx_bomber_flying', 'sfx_ra_beam', 'sfx_hero_snore', 'sfx_catapult_pool', 'sfx_caseo_minigun']); // (v0.18: Captain Case-O's minigun, looped while he fires)
// Seconds kept: a little past the longest maxSeconds the game plays them for (GameScene).
const CLIPS = { sfx_patapim_quake: 2.5, sfx_pork_call: 4, sfx_skeleton_rage: 2.8, sfx_lirili_voice: 4,
  // v0.21.6 (Brady): the enemy voice clips supplied as 10-19 s songs, cut to their first line (VOICE_MAX_SECONDS)
  sfx_ballerina_voice: 4, sfx_bomber_voice: 4, sfx_bombo_voice: 4, sfx_slinger_voice: 4, sfx_vaca_voice: 4,
  sfx_breaker_deployed: 4, // v0.22.1: Boneca Ambalabu's new call (Brady's 13 s clip)
  sfx_boomerang_throw: 1.8 }; // v0.23: the Blade Tower's boomerang whooshing out and back (Brady's 7.5 s swell; a throw flies about 1.4 s)
// Clips kept from their END (v0.22.1): the last `seconds`, faded in over `fadeIn` s. The Railgun Spire's charge-up is a
// 20 s build; its last 1.3 s, the climax, fit the 1.2 s laser lock and peak as the slug fires.
const CLIP_END = { sfx_rail_charge: { seconds: 1.3, fadeIn: 0.5 } };
// Clips whose original opens with silence (up to 0.8 s): it's cut first, so the seconds kept are all sound.
const CLIP_FROM_SOUND = new Set(['sfx_ballerina_voice', 'sfx_bomber_voice', 'sfx_bombo_voice', 'sfx_slinger_voice', 'sfx_vaca_voice', 'sfx_bobrini_voice', 'sfx_breaker_deployed', 'sfx_boomerang_throw']);
const FADE = 0.15;
const SFX_MAX_SECONDS = 4; // (v0.21.7: 3; v0.22.2, Brady: 4)
// Effects supplied much quieter than the rest: raised by this many dB (v0.18: Captain Case-O's overheat hiss peaked
// at -19 dB), with a limiter so the loudest part can't clip.
const GAIN_DB = { sfx_caseo_overheat: 15, sfx_rizzler_dazzle: 6 }; // (v0.22.2, Brady: the Rizzler's rizz louder)
// Tracks that end abruptly in the original: a quick fade-out over their last seconds (v0.15: the startup jingle; its
// v0.15.8 version fades out on its own, so none is needed now).
const FADE_OUT = {};
// Copied as they are (no re-encode, the supplied quality kept): v0.15.8's startup jingle (Brady's 4 s, 174 kbps "Intro
// jingle V2"), the first thing players hear; at about 85 KB it costs little to keep.
const KEEP_AS_IS = new Set(['music_startup_jingle']);
// Effects whose original starts (and ends) with near-silence: trimmed to where the sound really is, so they play the
// moment they're triggered (v0.15.2: the guide message sound had 0.75 s of hiss before its chime). A 5 ms fade-in
// keeps the cut from clicking.
const TRIM_SILENCE = new Set(['sfx_guide_message']);
const TRIM_FILTER = 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-55dB,areverse,afade=t=in:d=0.005';

const probe = (file) => {
  let out = '';
  try { execFileSync(ffmpeg, ['-hide_banner', '-i', file], { stdio: 'pipe' }); } catch (e) { out = String(e.stderr || ''); }
  const kbps = Number((/bitrate: (\d+) kb\/s/.exec(out) || [])[1] || 0);
  const [, h, m, s] = /Duration: (\d+):(\d+):([\d.]+)/.exec(out) || [0, 0, 0, 0];
  return { kbps, seconds: Number(h) * 3600 + Number(m) * 60 + Number(s) };
};

// (-vn: some originals carry cover art, an attached picture that would otherwise be copied into the game's file.)
const encode = (src, dst, args) => execFileSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-i', src, '-map_metadata', '-1', '-vn', ...args, dst]);

fs.mkdirSync(OUT, { recursive: true });
let before = 0, after = 0;
for (const name of fs.readdirSync(SRC).sort()) {
  const ext = path.extname(name).toLowerCase();
  if (!['.mp3', '.ogg', '.wav'].includes(ext)) continue;
  const key = path.basename(name, ext);
  const src = path.join(SRC, name), dst = path.join(OUT, name);
  const { kbps } = probe(src);
  let how;
  if (ext !== '.mp3' || KEEP_AS_IS.has(key)) { fs.copyFileSync(src, dst); how = 'copied'; }
  else if (key.startsWith('music_')) {
    const fade = FADE_OUT[key] ? ['-af', `afade=t=out:st=${(probe(src).seconds - FADE_OUT[key]).toFixed(2)}:d=${FADE_OUT[key]}`] : [];
    encode(src, dst, [...fade, '-c:a', 'libmp3lame', '-b:a', '96k', '-ar', '44100']);
    how = fade.length ? `96k, ${FADE_OUT[key]} s fade-out` : '96k';
  }
  else if (key.startsWith('ambient_') || LOOPS.has(key)) { encode(src, dst, ['-c:a', 'libmp3lame', '-b:a', '96k', '-ar', '44100', '-ac', '1']); how = '96k mono'; }
  else if (CLIP_END[key]) {
    const { seconds, fadeIn } = CLIP_END[key], start = Math.max(0, probe(src).seconds - seconds);
    encode(src, dst, ['-ss', start.toFixed(2), '-af', `afade=t=in:d=${fadeIn}`, '-c:a', 'libmp3lame', '-b:a', '128k']);
    how = `its last ${seconds} s, faded in`;
  } else if (CLIPS[key] || (key.startsWith('sfx_') && probe(src).seconds > SFX_MAX_SECONDS + 0.05)) {
    const t = CLIPS[key] || SFX_MAX_SECONDS;
    // Silence cut first (CLIP_FROM_SOUND: the start; TRIM_SILENCE: both ends), so the seconds kept are all sound.
    const lead = CLIP_FROM_SOUND.has(key) ? 'silenceremove=start_periods=1:start_threshold=-50dB,afade=t=in:d=0.005,' : TRIM_SILENCE.has(key) ? `${TRIM_FILTER},` : '';
    encode(src, dst, ['-af', `${lead}atrim=end=${t},afade=t=out:st=${(t - FADE).toFixed(2)}:d=${FADE}`, '-c:a', 'libmp3lame', '-b:a', '128k']);
    how = `trimmed to ${t} s${lead ? ' from the first sound' : ''}`;
  } else if (GAIN_DB[key]) {
    encode(src, dst, ['-af', `volume=${GAIN_DB[key]}dB,alimiter=limit=0.95`, '-c:a', 'libmp3lame', '-b:a', '128k']);
    how = `raised ${GAIN_DB[key]} dB`;
  } else if (TRIM_SILENCE.has(key)) {
    encode(src, dst, ['-af', TRIM_FILTER, '-c:a', 'libmp3lame', '-b:a', '128k']);
    how = 'trimmed (silence at both ends)';
  } else if (kbps > 128) { encode(src, dst, ['-c:a', 'libmp3lame', '-b:a', '128k']); how = '128k'; }
  else { fs.copyFileSync(src, dst); how = 'copied'; }
  // An original that was already small (a low bitrate) can come out bigger: keep it as is, unless it's trimmed
  // or made mono (those save memory once it's decoded, whatever the file size).
  if (how !== 'copied' && !how.startsWith('trimmed') && !how.startsWith('raised') && !how.includes('mono') && !how.includes('fade') && fs.statSync(dst).size >= fs.statSync(src).size) {
    fs.copyFileSync(src, dst);
    how = 'copied (re-encoding was no smaller)';
  }
  const a = fs.statSync(src).size, b = fs.statSync(dst).size;
  before += a; after += b;
  console.log(`  ${key.padEnd(28)} ${String(Math.round(a / 1024)).padStart(6)} KB -> ${String(Math.round(b / 1024)).padStart(6)} KB  (${how})`);
}
console.log(`\nAudio: ${(before / 1048576).toFixed(1)} MB -> ${(after / 1048576).toFixed(1)} MB`);
