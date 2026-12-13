// The title menu's layout (v0.21, Brady: a hub like a big mobile tower defense game, in this game's style): a row of
// round buttons along the bottom with PLAY in the middle, a column down the left, and the profile card's league bar.
// Pure numbers, so tests can check them; TitleScene draws.
import { leagueFor, nextLeague } from './leagues.js';

/**
 * The bottom row: `left` buttons before PLAY, `right` after it, PLAY at `cx`. The nearest neighbour on each side sits
 * `clear` from the center (PLAY is bigger), the rest `step` apart. Returns { play, left: [x], right: [x] }, in order.
 */
export function rowSlots(leftCount, rightCount, { cx = 640, clear = 172, step = 152 } = {}) {
  const left = [], right = [];
  for (let i = 0; i < leftCount; i++) left.push(cx - clear - (leftCount - 1 - i) * step);
  for (let i = 0; i < rightCount; i++) right.push(cx + clear + i * step);
  return { play: cx, left, right };
}

/** The left column: `count` buttons from `top`, `step` apart. Returns their y centers. */
export function columnSlots(count, { top = 236, step = 118 } = {}) {
  return Array.from({ length: count }, (_, i) => top + i * step);
}

/**
 * The profile card's bar: from the current league's first wave to the next league's. { league, next, frac, text }.
 * Below Bronze the bar starts at wave 0; at the top league it is full.
 */
export function leagueProgress(bestWave) {
  const wave = Math.max(0, Math.floor(bestWave || 0));
  const league = leagueFor(wave), next = nextLeague(wave);
  if (!next) return { league, next: null, frac: 1, text: `Best wave ${wave}` };
  const from = league ? league.minWave : 0;
  const frac = Math.max(0, Math.min(1, (wave - from) / (next.minWave - from)));
  return { league, next, frac, text: `Wave ${wave} / ${next.minWave}` };
}
