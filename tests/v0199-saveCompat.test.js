// v0.19.9 (scalability audit, stage 3): a save that names content this version doesn't have (removed, or renamed)
// still opens. Renamed ids follow RENAMED; anything unknown is set aside in `retired`, kept and saved back, never lost.
import { describe, it, expect, afterEach } from 'vitest';
import { serializeGame, parseSave, RENAMED, retireUnknownContent, validRetired } from '../src/logic/save.js';
import { makeStateWithTownHall, addBuilding } from './helpers.js';

function sampleSave() {
  const state = makeStateWithTownHall({ gold: 640, wavesCleared: 2, tutorialStep: 11, tutorialDone: true }, 3);
  addBuilding(state, 'mine', 15, 19, 2);
  addBuilding(state, 'cannon', 19, 15, 3);
  return serializeGame(state);
}

afterEach(() => { for (const m of Object.values(RENAMED)) for (const k of Object.keys(m)) delete m[k]; });

describe('removed content', () => {
  it('a building of a type the game no longer has is set aside; the rest of the village opens', () => {
    const save = sampleSave();
    const gone = { id: 'b999', type: 'oldTower', level: 4, col: 30, row: 30 };
    save.buildings.push(gone);
    const { status, data } = parseSave(JSON.stringify(save));
    expect(status).toBe('ok');
    expect(data.buildings.map((b) => b.type)).not.toContain('oldTower');
    expect(data.buildings.filter((b) => b.type === 'cannon')).toHaveLength(1);
    expect(data.retired.buildings).toEqual([gone]);
  });

  it('unknown spells, decor kinds and per-type records go to retired too', () => {
    const save = sampleSave();
    save.spells = 'rage,oldSpell,heal';
    save.research = { ...(save.research || {}), oldTower: 'aa' };
    save.overdrive = { ...save.overdrive, oldTower: 3 };
    save.decor = [...(save.decor || []), { kind: 'oldBush', col: 2, row: 2 }];
    const { status, data } = parseSave(JSON.stringify(save));
    expect(status).toBe('ok');
    expect(data.spells).toBe('rage,heal');
    expect(data.retired.spells).toEqual(['oldSpell']);
    expect(data.retired.research).toEqual({ oldTower: 'aa' });
    expect(data.retired.overdrive).toEqual({ oldTower: 3 });
    expect(data.retired.decor).toEqual([{ kind: 'oldBush', col: 2, row: 2 }]);
  });

  it('retired content is saved back as it was, and adds up across loads', () => {
    const state = makeStateWithTownHall({ gold: 10, wavesCleared: 1, tutorialStep: 11, tutorialDone: true }, 2);
    state.retired = { buildings: [{ id: 'b500', type: 'oldTower', level: 2, col: 1, row: 1 }] };
    const save = serializeGame(state);
    expect(save.retired).toEqual(state.retired);
    save.spells = 'oldSpell';
    const { data } = parseSave(JSON.stringify(save));
    expect(data.retired.buildings).toHaveLength(1);
    expect(data.retired.spells).toEqual(['oldSpell']);
  });

  it('a save with nothing unknown has no retired record and is unchanged', () => {
    const save = sampleSave();
    expect(retireUnknownContent(save)).toEqual(save);
    expect(parseSave(JSON.stringify(save)).data.retired).toBeUndefined();
  });

  it('a retired record that is not an object, or absurdly large, is rejected', () => {
    expect(validRetired(undefined)).toBe(true);
    expect(validRetired([])).toBe(false);
    expect(validRetired({ buildings: ['x'.repeat(60000)] })).toBe(false);
  });
});

describe('renamed content', () => {
  it('an old id loads as its new one', () => {
    RENAMED.building.oldCannon = 'cannon';
    RENAMED.spell.oldRage = 'rage';
    const save = sampleSave();
    save.buildings.find((b) => b.type === 'cannon').type = 'oldCannon';
    save.spells = 'oldRage';
    const { status, data } = parseSave(JSON.stringify(save));
    expect(status).toBe('ok');
    expect(data.buildings.filter((b) => b.type === 'cannon')).toHaveLength(1);
    expect(data.spells).toBe('rage');
    expect(data.retired).toBeUndefined();
  });
});
