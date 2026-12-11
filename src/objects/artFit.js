// v0.18 (Brady: no building may hang off its tile): how low a building picture may stand on a ground diamond.
// ART_LIFT (src/artFootprints.js, measured by scripts/measure-footprints.mjs) holds, per picture, how far its bottom
// may sit below the diamond's front corner, in shares of its drawn width. A picture whose base is a full-width 2:1
// diamond keeps its spot; a flatter or off-center base (the RV Lab's slab, the Bitcoin Mine's desk) is lifted just
// enough that every column of it is on the tile.
import { ART_LIFT } from '../artFootprints.js';

import { TILE_WORLD } from '../gridConfig.js';

/** The map's ground slope (a tile's half-height / half-width); the windows' grass tile is drawn at 0.5. */
export const MAP_SLOPE = TILE_WORLD.height / TILE_WORLD.width;
/** The share of a village plot's half-width a picture's base may reach: its edge, so a building that already fits stays put. */
export const PLOT_RIM = 1;
/** The same for the windows' grass tile (its picture's soil edge is part of the tile). */
export const TILE_RIM = 0.96;

/**
 * The lowest y the bottom of picture `key`, drawn `w` wide and centered on a diamond centered at `centerY` with
 * half-width `halfW` (rim included), may have; `bottomY` (where it would stand) when that is already high enough.
 * `map`: the map's slope (MAP_SLOPE) instead of the windows' 2:1.
 */
export function fitBottom(key, w, centerY, halfW, bottomY, map = false) {
  const lift = ART_LIFT[key];
  if (!lift) return bottomY;
  return Math.min(bottomY, centerY + halfW * (map ? MAP_SLOPE : 0.5) + w * lift[map ? 1 : 0]);
}
