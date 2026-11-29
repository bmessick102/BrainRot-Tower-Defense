// Music levels: one steady gain per track for its whole run (no ducking under effects); crossfades between tracks only.
import META from './audioMeta.json';

export const LEVELS = { jingle: 1.0, title: 0.75, attack: 0.5, ambience: 0.3 };
/** Master trim on everything: keeps the mix's peaks under -1 dBFS (sums of music and effects). */
export const MASTER = 0.76;

const m = META as Record<string, { activeRmsDb: number }>;
const db = (g: number) => 20 * Math.log10(g);
/** Each track's loudness as played (active RMS, dB): the effects are balanced against these (sfx.ts). */
export const MUSIC_RMS = {
  jingle: m['music_startup_jingle.mp3'].activeRmsDb + db(LEVELS.jingle),
  title: m['music_title.mp3'].activeRmsDb + db(LEVELS.title),
  attack: m['music_attack.mp3'].activeRmsDb + db(LEVELS.attack)
};
