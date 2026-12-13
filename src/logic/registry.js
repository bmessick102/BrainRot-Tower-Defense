// Content lists that follow the config (v0.19.9, the scalability audit). Lists such as ENEMY_KINDS, DEFENSE_TYPES and
// SPELL_KINDS keep a hand-written order (it decides wave rounding, shop order and queue order, so it stays exactly as
// it was), but they are built with orderedKeys: anything the config defines that the list doesn't name yet joins at
// the end, and anything the list names that the config no longer has drops out. Adding content is then a config entry
// plus its assets; the order list only needs touching to place it somewhere else. tests/v0199-registry.test.js checks
// that every entry is complete (text, How to Play, capacity, icons). Pure (no Phaser).

/**
 * `listed` in its own order (duplicates and keys `defined` doesn't have dropped), then every key of `defined` that
 * `listed` doesn't name, in `defined`'s order.
 * @param {string[]} listed the hand-kept order
 * @param {string[]|object} defined the keys that exist (an array, or an object such as CONFIG.enemies)
 */
export function orderedKeys(listed, defined) {
  const keys = Array.isArray(defined) ? defined : Object.keys(defined || {});
  const exists = new Set(keys);
  const seen = new Set();
  const head = [];
  for (const k of listed) if (exists.has(k) && !seen.has(k)) { seen.add(k); head.push(k); }
  return [...head, ...keys.filter((k) => !seen.has(k))];
}
