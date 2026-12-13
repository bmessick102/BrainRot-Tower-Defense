// Finding an enemy or building by id without scanning the whole list (v0.19.10, scalability audit). Projectiles, heroes,
// harpoons, nets and the views look up their target by id many times a step; with hundreds of enemies a scan each time
// adds up. Each list gets an id -> position index, kept on the state and rebuilt only when it can't be trusted.
//
// The answer is always the same as list.find((x) => x.id === id) || null:
//   - a hit is checked against the list itself (the item at that position still has that id), so a stale index can
//     never return the wrong item: a mismatch rebuilds the index and looks again;
//   - a miss is trusted only while the list is the same array with the same length, first and last items. Every way
//     the game changes these lists (push, splice, filter into a new array, pop) changes one of those; anything else
//     (an item replaced in the middle) is caught by the hit check above or rebuilds on the next change.

function indexOf(state, key) {
  const list = state[key];
  const cacheKey = key === 'enemies' ? '_enemyIndex' : '_buildingIndex';
  let ix = state[cacheKey];
  if (!ix || ix.list !== list || ix.length !== list.length || ix.first !== list[0] || ix.last !== list[list.length - 1]) {
    ix = rebuild(state, key, cacheKey);
  }
  return ix;
}

function rebuild(state, key, cacheKey) {
  const list = state[key];
  const at = new Map();
  for (let i = 0; i < list.length; i++) {
    const id = list[i] && list[i].id;
    if (id !== undefined && !at.has(id)) at.set(id, i); // the first one, like Array.find
  }
  const ix = { list, length: list.length, first: list[0], last: list[list.length - 1], at };
  // Not enumerable: never copied by a spread or written into a save.
  Object.defineProperty(state, cacheKey, { value: ix, writable: true, configurable: true, enumerable: false });
  return ix;
}

function lookup(state, key, id) {
  if (id === undefined || id === null || !state || !Array.isArray(state[key])) return null;
  let ix = indexOf(state, key);
  let i = ix.at.get(id);
  let item = i === undefined ? undefined : ix.list[i];
  if (i !== undefined && !(item && item.id === id)) {
    // Moved or replaced since the index was made: make it again and look once more.
    ix = rebuild(state, key, key === 'enemies' ? '_enemyIndex' : '_buildingIndex');
    i = ix.at.get(id);
    item = i === undefined ? undefined : ix.list[i];
  }
  return item && item.id === id ? item : null;
}

/** The enemy with this id, or null. Same answer as state.enemies.find((e) => e.id === id) || null. */
export function enemyById(state, id) {
  return lookup(state, 'enemies', id);
}

/** The building with this id, or null. Same answer as state.buildings.find((b) => b.id === id) || null. */
export function buildingById(state, id) {
  return lookup(state, 'buildings', id);
}
