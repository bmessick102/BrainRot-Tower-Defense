// One source of truth for the trailer's timeline. Times are worked out in seconds (from the beat analysis in
// analysis/beat_data.json, made by scripts/analyze_music.py) and turned into frames only here.
export const FPS = 60;
export const W = 1920;
export const H = 1080;
export const f = (sec: number) => Math.round(sec * FPS);

// ---------- music layout (the game's tracks, unaltered) ----------
/** music_startup_jingle.mp3 (Brady's V2, 4.02 s) plays whole from 0. */
export const JINGLE_LEN = 4.023;
/** Note onsets of the V2 jingle (seconds into it, librosa): its first phrase, the hit, and the two notes after it.
 *  The game's 1.3 s Bounce.easeOut logo drop bounces 0.47 s and 0.71 s after its first landing: on n2 and n3. */
export const JINGLE = { phrase1: 0.3, hit: 1.022, n2: 1.486, n3: 1.707, peak: 2.183, end: 4.0 };
/** music_title.mp3 starts at 4.05 s, right after the jingle (the game plays them in that order). */
export const TITLE_AT = 4.05;
/** music_attack.mp3 enters at 12 s, crossfading with the title theme over 12-15 s. */
export const ATTACK_AT = 12.0;
export const XFADE_END = 15.0;
/**
 * The attack music plays in two parts, both unaltered:
 *  1) from 30.0 s into the track at 12 s: its energy comes in at 31.06 s (13.06 s in the trailer); it fades out as
 *     its own quiet break starts (48.85 s in the track = 30.85 s), where Da Baby Car's voice line plays in full;
 *  2) from 51.02 s into the track at 34.59 s, as Da Baby Car's line is cut right after its last bass hit, so the
 *     drop beat (51.08 s) lands on the scene change, 34.655 s; its last break (95.65 s) falls on 79.22 s, where the
 *     title reveal begins.
 */
export const ATTACK1 = { at: ATTACK_AT, trim: 30.0, end: 31.2 };
/** Da Baby Car's voice line (file starts 30.75 s) is cut just after its last bass hit (3.855 s into the file), and the
 *  scene change and the drop come right there, 34.655 s; part 2 starts 0.064 s before its drop (51.0839 s beat). */
export const BABYCAR = { start: 30.75, lastBassHit: 3.855, cut: 3.95 };
export const DROP_AT = BABYCAR.start + BABYCAR.lastBassHit + 0.05;
export const ATTACK2 = { at: DROP_AT - (51.0839 - 51.02), trim: 51.02 };
/** How much earlier everything after the break is than in draft v2 (where part 2 started at 35.07 s). */
export const EARLIER = 35.07 - ATTACK2.at;
/** Track time of music_attack.mp3 -> trailer time (part 1 up to 49.5 s in the track, part 2 after). */
export const atk = (trackSec: number) => (trackSec < 49.5 ? ATTACK1.at + trackSec - ATTACK1.trim : ATTACK2.at + trackSec - ATTACK2.trim);
/** The jingle again under the logo (the trailer's musical ending): its hit lands where the attack music would have
 *  come back from its last break (97.97 s in the track = 82.02 s). */
export const REPRISE_AT = atk(97.97) - JINGLE.hit;
/** The end of the Play Now card: the whole trailer is exactly 1:30 (5,400 frames) with the 1-second logo card (INTRO). */
export const TOTAL_SEC = 89.0;

/** Beats of music_attack.mp3 (librosa beat_track, track seconds) over the parts that are used, in trailer time. */
export const ATTACK_BEATS = [
  30.0582, 30.5807, 31.0799, 31.6024, 32.1248, 32.6473, 33.1697, 33.6922, 34.2146, 34.7835, 35.3524, 35.9097, 36.4321,
  36.9429, 37.4654, 37.9878, 38.4987, 39.0211, 39.5436, 40.066, 40.5885, 41.1109, 41.6102, 42.121, 42.6318, 43.1659,
  43.6883, 44.2108, 44.7565, 45.3137, 45.8594, 46.4167, 46.9507, 47.4616, 47.984, 48.5065,
  51.0839, 51.6063, 52.1172, 52.628, 53.1505, 53.6729, 54.1954, 54.7062, 55.2171, 55.7395, 56.2503, 56.738,
  57.2256, 57.7132, 58.2008, 58.7, 59.2109, 59.7217, 60.2326, 60.7318, 61.2542, 61.7651, 62.2411, 62.7171, 63.1931,
  63.6923, 64.2032, 64.7256, 65.2365, 65.7473, 66.2581, 66.769, 67.2914, 67.8139, 68.3363, 68.8472, 69.3696, 69.8805,
  70.3913, 70.9137, 71.4362, 71.9586, 72.4695, 73.0035, 73.5376, 74.0833, 74.6173, 75.163, 75.6971, 76.2311, 76.7652,
  77.2876, 77.8101, 78.3209, 78.8201, 79.3078, 79.7954, 80.283, 80.7706, 81.2815, 81.7923, 82.3031, 82.814, 83.3248,
  83.8356, 84.3581, 84.8689, 85.3682, 85.8674, 86.3666, 86.8542, 87.3419, 87.8295, 88.3287, 88.8395, 89.362, 89.8728,
  90.3953, 90.9061, 91.4286, 91.951, 92.4619, 92.9843, 93.5068, 94.0989, 94.6678, 95.2134, 95.7359
].map(atk);
/** Beats of music_title.mp3 (track seconds 0.093 ...) in trailer time. */
export const TITLE_BEATS = [0.093, 0.453, 0.824, 1.184, 1.532, 1.881, 2.252, 2.624, 2.995, 3.355, 3.715, 4.075, 4.435,
  4.795, 5.155, 5.503, 5.851, 6.2, 6.536, 6.885, 7.233, 7.57, 7.918].map((t) => TITLE_AT + t);

/** The trailer time of the attack beat nearest a TRACK time of music_attack.mp3 (shots are written in track time). */
export const A = (trackSec: number) => ATTACK_BEATS.reduce((a, b) => (Math.abs(b - atk(trackSec)) < Math.abs(a - atk(trackSec)) ? b : a));
/** The beats from trailer time t0 (inclusive, within half a frame) up to t1 (exclusive). */
export const beatsIn = (t0: number, t1: number) => ATTACK_BEATS.filter((b) => b >= t0 - 0.008 && b < t1 - 0.008);
/** Frames from a shot's start to its 2nd beat (where a hero's ability fires). */
export const secondBeat = (t0: number, t1: number) => { const b = beatsIn(t0, t1); return f(b[1] ?? b[0]) - f(t0); };

// ---------- scenes (trailer seconds) ----------
export const SCENES = {
  opening: [0, TITLE_AT + 0.093],                     // the jingle: the mortar launch
  world: [TITLE_AT + 0.093, ATTACK_AT],               // the title theme: the title world and its characters
  battle: [ATTACK_AT, A(33.1697)],                    // crossfade into the attack music: Start Game -> the countdown
  reveal: [A(33.1697), atk(48.85)],                   // build, upgrade, Village Hall, the Shop, collect, defend, rank up
  hush: [atk(48.85), A(51.0839)],                     // the music's break: the raid boss and its voice line
  action: [A(51.0839), A(69.3696)],                   // the drop: RV Lab, heroes, Fuel Station, spells, DJ, night
  enemies: [A(69.3696), A(88.3287)],                  // the 5 wave enemies, the 10 merges, 6 special enemies in pairs
  climax: [A(88.3287), atk(95.65)],                   // the Great Pyramid of Rah, the walls, the pull-out
  title: [atk(95.65), 84.6 - EARLIER],                // the last break, then the jingle and the logo
  playNow: [84.6 - EARLIER, TOTAL_SEC]
} as const;
export type SceneKey = keyof typeof SCENES;
export const sceneFrom = (k: SceneKey) => f(SCENES[k][0]);
export const sceneLen = (k: SceneKey) => f(SCENES[k][1]) - f(SCENES[k][0]);
/** The team-logo card before the opening (silent): everything else, picture and sound, starts INTRO seconds later
 *  in the full trailer (Trailer.tsx shifts it all); the times in this file are counted from the opening's start. */
export const INTRO = 1.0;
export const TOTAL = f(TOTAL_SEC) + f(INTRO);

/** The 3 full-screen merges: the strong beats of the attack music their impact (the merge sound's hit and the merge
 *  flash on screen) lands on: track 74.6173 s (beat 142, kick), 75.6971 s (beat 144, the bar's downbeat) and 76.7652 s
 *  (beat 146, kick on the beat). MERGE_LEAD: frames from a cut to its merge's impact (2nd and 3rd merge). */
export const MERGE_IMPACTS = [A(74.6173), A(75.6971), A(76.7652)];
export const MERGE_LEAD = 14;

/** Shot boundaries inside the scenes, in trailer seconds (on beats of the attack music). */
export const SHOTS = {
  // (v0.15.11: build, upgrade, shop and collect a beat shorter each, the Village Hall too, to make room for the rank-up)
  // (the daytime gnome shot is gone: defend moves up; then the rank-up, the Leaderboard and the boss-wave lead-in)
  reveal: { build: A(33.1697), upgrade: A(34.7835), hall: A(36.4321), shop: A(39.0211), collect: A(41.1109), defend: A(42.6318), rankup: A(44.7565), leader: A(46.4167), leadin: A(47.4616), end: atk(48.85) },
  action: { boss: A(51.0839), rvlab: A(53.1505), feast: A(55.2171), encore: A(57.2256), aegis: A(59.2109), fuel: A(61.2542), lightning: A(63.1931), freeze: A(64.2032), dj: A(65.2365), night: A(67.2914), end: A(69.3696) },
  // the 8 wave enemies; MERGE YOUR TOWERS (3 full-screen merges, each merge's impact on a strong beat (MERGE_IMPACTS), the
  // 2nd and 3rd cut MERGE_LEAD frames before theirs; then the other 7 in a grid, one per beat, held 2 beats); then 6
  // special enemies in 3 side-by-side pairs of 4 beats each
  enemies: { normal: A(69.3696), merge1: A(74.0833), merge2: A(75.6971) - MERGE_LEAD / FPS, merge3: A(76.7652) - MERGE_LEAD / FPS, grid: A(77.8101), pair1: A(82.3031), pair2: A(84.3581), pair3: A(86.3666), end: A(88.3287) },
  climax: { gnomes: A(88.3287), front: A(90.3953), pull: A(92.4619), end: atk(95.65) }
};

// ---------- moments inside the recorded clips (frame numbers in each clip, set by the capture sessions) ----------
export const CLIP_FRAMES = {
  editDrop: 93, upgradeBuy: 92, hallBuy: 125, shopTap: 8, cardTap: 54, shopPlaced: 104, mergeTap: 40, toastShown: 21, leadinOpen: 39, mineTap: 30, collectorTap: 100,
  perkBuy: 100, brew1: 85, brew2: 150, feast: 40, encore: 40, aegis: 40, lightning: 40, freeze: 30, beat: 30
};
/** Where each reveal clip starts (frames skipped), so its moment lands inside its (shorter, v0.15.11) shot. */
/** The rank-up shot on the attack music: wave 160's clear (the fanfare's attack, the toast's first visible frame and its
 *  chime) on beat 85 (track 45.3137 s); "CLIMB" on beat 86, "THE" on the half beat after it, "LEAGUES" and the cut to
 *  the Leaderboard on beat 87 (track 46.4167 s). */
export const RANKUP_SYNC = { clear: A(45.3137), climb: A(45.8594), the: (A(45.8594) + A(46.4167)) / 2, leagues: A(46.4167) };
/** The boss-wave lead-in: the push-in starts on beat 89 (track 47.4616 s), the new side's warning (the marker's "!"
 *  and the game's horn) on beat 90 (track 47.984 s, the strongest kick here). */
export const LEADIN_SYNC = { push: A(47.4616), horn: A(47.984) };
export const REVEAL_FROM = { build: 30, upgrade: 25, shop: 8, collect: 20,
  // the i_rankup clip starts so the toast's first visible frame (clip frame 21: the wave clears on frame 19, the toast
  // starts fading in on 21) lands on beat 85's frame (negative: S4Reveal holds the clip's first frame that long)
  rankup: CLIP_FRAMES.toastShown - (f(RANKUP_SYNC.clear) - f(SHOTS.reveal.rankup)),
  // the j_leadin clip starts so the side opening (clip frame 39) lands on beat 90's frame
  leadin: CLIP_FRAMES.leadinOpen - (f(LEADIN_SYNC.horn) - f(SHOTS.reveal.leadin)) };
/** The clip that starts at trailer time `at` (with `from` frames trimmed) shows its frame `fr` at this time. */
export const clipTime = (at: number, fr: number, from = 0, rate = 1) => at + (fr - from) / rate / FPS;
