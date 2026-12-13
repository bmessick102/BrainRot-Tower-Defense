// Paging and grid slots for every list and card grid (v0.19.8, the scalability audit). A window decides how many
// items fit on a page; these say which items a page shows and where each sits, for any count from 0 up, so adding
// content adds pages instead of spilling out of the window. Pure functions only (no Phaser); the pager buttons are
// src/objects/Pager.js.

/**
 * Page `page` of `count` items, `perPage` to a page. Out-of-range pages clamp to the nearest one, and an empty list
 * is one empty page.
 * @returns {{ pages: number, page: number, start: number, end: number, perPage: number }} items start..end-1
 */
export function paginate(count, perPage, page = 0) {
  const per = Math.max(1, Math.floor(perPage) || 1);
  const n = Math.max(0, Math.floor(count) || 0);
  const pages = Math.max(1, Math.ceil(n / per));
  const p = Math.min(pages - 1, Math.max(0, Math.floor(page) || 0));
  const start = p * per;
  return { pages, page: p, start, end: Math.min(n, start + per), perPage: per };
}

/** The items on page `page` (a slice of `items`) and the paging facts. */
export function pageOf(items, perPage, page = 0) {
  const p = paginate(items.length, perPage, page);
  return { ...p, items: items.slice(p.start, p.end) };
}

/** The page that shows item `index`. */
export function pageOfIndex(index, perPage) {
  const per = Math.max(1, Math.floor(perPage) || 1);
  return Math.max(0, Math.floor(Math.max(0, index) / per));
}

/** Column and row of the i-th item in a grid `cols` wide, filled row by row. */
export function gridSlot(i, cols) {
  const c = Math.max(1, Math.floor(cols) || 1);
  return { col: i % c, row: Math.floor(i / c) };
}

/** How many rows `count` items take in a grid `cols` wide. */
export function gridRows(count, cols) {
  return Math.ceil(Math.max(0, count) / Math.max(1, Math.floor(cols) || 1));
}

/** How many items of size `item` with `gap` between them fit in `room` (at least one). */
export function fitCount(room, item, gap = 0) {
  return Math.max(1, Math.floor((room + gap) / (item + gap)));
}
