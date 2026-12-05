// The merge-partner highlight (v0.16, design doc section 10). While picking a partner for a merge, every partner pulses
// green (BuildingView.sync tints its picture), its tile glows green (GameScene.updateMergePick), and an arrow
// (ui_merge_arrow) floats and bobs over it. Pure numbers and helpers here; the scene draws them.

/**
 * The partner's picture pulses between these two (it was gold 0xffc040 before v0.16). A light green: the tint multiplies
 * the picture, so a deeper green (0x56e06a at first) turned its orange and gold trim olive and the turret dark.
 */
export const MERGE_PULSE = { from: 0xa6eeae, to: 0xe6ffe6, speed: 0.008 };
/** The partner's tile glow: fill and outline. */
export const MERGE_TILE = { fill: 0x56e06a, line: 0xd8ffd0 };
/**
 * The arrow over each partner: 36 px wide, its tip 30 px above the picture's top, bobbing 6 px up and down over 1.2 s,
 * at 70% opacity pulsing 0.6-0.8 (with the bob).
 */
export const MERGE_ARROW = { key: 'ui_merge_arrow', width: 36, above: 30, bob: 6, period: 1200, alpha: 0.7, alphaPulse: 0.1 };

/** Blend two 0xRRGGBB colors (k 0..1). */
function mix(a, b, k) {
  const ch = (c, s) => (c >> s) & 0xff;
  const m = (s) => Math.round(ch(a, s) + (ch(b, s) - ch(a, s)) * k) << s;
  return m(16) | m(8) | m(0);
}

/** The partner's tint at `time` (ms). */
export function mergePulseTint(time) {
  return mix(MERGE_PULSE.from, MERGE_PULSE.to, 0.5 + 0.5 * Math.sin(time * MERGE_PULSE.speed));
}

/**
 * The arrow's pose at `time` (ms): `dy` (px, 0 at rest down to -bob at the top of its bob) and `alpha` (0.6-0.8, brightest
 * at the top).
 */
export function mergeArrowPose(time) {
  const A = MERGE_ARROW;
  const s = Math.sin((2 * Math.PI * time) / A.period);
  return { dy: -(A.bob / 2) * (1 + s), alpha: A.alpha + A.alphaPulse * s };
}

/**
 * Which arrows to add and remove: `have` (ids with an arrow now: an iterable) against `want` (the partners' ids).
 * Returns { add: [...], remove: [...] }.
 */
export function mergeArrowDiff(have, want) {
  const h = new Set(have), w = new Set(want);
  return { add: [...w].filter((id) => !h.has(id)), remove: [...h].filter((id) => !w.has(id)) };
}
