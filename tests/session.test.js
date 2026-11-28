import { describe, it, expect, beforeEach, vi } from 'vitest';

// These tests sign up and log in through the browser-only backend, which waits ~120 ms per call, so several take
// 1-2 s on an idle machine. Give them room: under load the default 5 s limit made one fail now and then.
vi.setConfig({ testTimeout: 30000 });
import { Session, MAX_BASES, saveWave, passwordProblem } from '../src/net/session.js';
import { LocalBackend } from '../src/net/localBackend.js';
import { serializeGame, loadGame, writeGame, SAVE_KEYS } from '../src/logic/save.js';
import { makeStateWithTownHall } from './helpers.js';

function memoryStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), map: m };
}

/** Timers that only run when told to (so uploads happen exactly when a test says). */
function manualTimers() {
  const list = new Map();
  let n = 0;
  return {
    set: (fn) => { list.set(++n, fn); return n; },
    clear: (id) => list.delete(id),
    async runAll() { const fns = [...list.values()]; list.clear(); for (const f of fns) await f(); },
    get size() { return list.size; }
  };
}

const village = (th = 3, gold = 500) => serializeGame(makeStateWithTownHall({ gold, wavesCleared: 2, tutorialStep: 11, tutorialDone: true }, th));

describe('new passwords', () => {
  it('need 8+ characters with a letter and a number', () => {
    expect(passwordProblem('abc12')).toMatch(/at least 8/);
    expect(passwordProblem('abcdefgh')).toMatch(/letter and one number/);
    expect(passwordProblem('12345678')).toMatch(/letter and one number/);
    expect(passwordProblem('brainrot67')).toBe('');
  });
});

describe('Session (accounts, villages, sync)', () => {
  let device, backend, timers, session;
  const make = () => new Session({ backend, storage: device, timers });

  beforeEach(async () => {
    device = memoryStorage();            // this browser's localStorage
    backend = new LocalBackend(memoryStorage()); // "the server" (its own storage)
    timers = manualTimers();
    session = make();
    await session.signUp('ann@example.com', 'secret123', 'Ann');
  });

  it('signs up into an empty account, logs out, and logs back in', async () => {
    expect(session.user.username).toBe('Ann');
    expect(session.bases).toEqual([]);
    expect(session.activeBase).toBe(null);
    await session.signOut();
    expect(session.loggedIn).toBe(false);
    await expect(session.signIn('ann@example.com', 'wrong!')).rejects.toThrow(/Wrong email or password/);
    await session.signIn('ann@example.com', 'secret123');
    expect(session.user.username).toBe('Ann');
  });

  it('with no village open, the game storage is plain device storage', () => {
    session.storage.setItem('ibtd.settings', '{"music":0.5}');
    expect(device.getItem('ibtd.settings')).toBe('{"music":0.5}');
    session.storage.setItem(SAVE_KEYS.save, 'x');
    expect(device.getItem(SAVE_KEYS.save)).toBe('x');
  });

  it('a village saves into itself, is mirrored on the device, and uploads', async () => {
    const b = await session.createBase('Home');
    expect(session.activeId).toBe(b.id);
    const state = makeStateWithTownHall({ gold: 777, wavesCleared: 1, tutorialStep: 11, tutorialDone: true }, 4);
    writeGame(session.storage, state);
    expect(device.getItem(SAVE_KEYS.save)).toBe(null);            // not the old shared slot
    expect(loadGame(session.storage).data.gold).toBe(777);
    expect(session.activeBase.townHall).toBe(4);
    expect(session.activeBase.wave).toBe(saveWave(session.activeBase.save));
    expect(JSON.parse(device.getItem(`ibtd.cloud.${b.id}`)).dirty).toBe(true);
    expect(timers.size).toBe(2); // the village upload, and the account stats (its 1 wave cleared now counts)
    await timers.runAll();
    const [remote] = await backend.listBases();
    expect(remote.save.gold).toBe(777);
    expect(remote.townHall).toBe(4);
    expect(JSON.parse(device.getItem(`ibtd.cloud.${b.id}`)).dirty).toBe(false);
  });

  it("a village's own progress carries over to the account's furthest wave (league badge, leaderboard)", async () => {
    const b = await session.createBase('Home');
    expect(session.stats.bestWave).toBe(0);
    // Played far without the account tracking it (offline, before tracking ...): 126 waves cleared.
    writeGame(session.storage, makeStateWithTownHall({ wavesCleared: 126, tutorialStep: 11, tutorialDone: true }, 10));
    expect(session.activeBase.bestWave).toBe(126);
    expect(session.stats.bestWave).toBe(126);
    // It never goes down.
    writeGame(session.storage, makeStateWithTownHall({ wavesCleared: 3, tutorialStep: 11, tutorialDone: true }, 10));
    expect(session.stats.bestWave).toBe(126);
    await timers.runAll();
    // On the next login, a village the server has but the stats don't reflect catches up too.
    await backend.updateBase(b.id, { save: serializeGame(makeStateWithTownHall({ wavesCleared: 200, tutorialStep: 11, tutorialDone: true }, 10)) });
    await session.signOut();
    await session.signIn('ann@example.com', 'secret123');
    expect(session.stats.bestWave).toBe(200);
    expect(session.baseById(b.id).bestWave).toBe(200);
  });

  it('renames a village (trimmed, length-capped, saved on the server)', async () => {
    const b = await session.createBase('Home');
    await session.renameBase(b.id, '  67 City  ');
    expect(session.baseById(b.id).name).toBe('67 City');
    expect((await backend.listBases())[0].name).toBe('67 City');
    await session.renameBase(b.id, 'x'.repeat(40));
    expect(session.baseById(b.id).name.length).toBe(20);
    await expect(session.renameBase(b.id, '   ')).rejects.toThrow(/Type a name/);
  });

  it('each village keeps its own save and checkpoint', async () => {
    const a = await session.createBase('A');
    session.storage.setItem(SAVE_KEYS.save, JSON.stringify(village(2, 100)));
    const b = await session.createBase('B');
    expect(session.storage.getItem(SAVE_KEYS.save)).toBe(null);
    session.storage.setItem(SAVE_KEYS.save, JSON.stringify(village(5, 900)));
    session.selectBase(a.id);
    expect(loadGame(session.storage).data.gold).toBe(100);
    session.selectBase(b.id);
    expect(loadGame(session.storage).data.gold).toBe(900);
  });

  it('a change that never reached the server is recovered from the device on the next login', async () => {
    const b = await session.createBase('Home');
    session.storage.setItem(SAVE_KEYS.save, JSON.stringify({ ...village(3, 111), savedAt: '2026-01-01T00:00:00.000Z' }));
    await timers.runAll();
    // Later change, then the tab closes before it uploads.
    session.storage.setItem(SAVE_KEYS.save, JSON.stringify({ ...village(6, 222), savedAt: '2026-01-02T00:00:00.000Z' }));
    const fresh = make();
    await fresh.restore();
    expect(fresh.baseById(b.id).save.gold).toBe(222);
    await timers.runAll();
    expect((await backend.listBases())[0].save.gold).toBe(222);
  });

  it('remembers the last played village per account', async () => {
    await session.createBase('A');
    const b = await session.createBase('B');
    const fresh = make();
    await fresh.restore();
    expect(fresh.activeId).toBe(b.id);
  });

  it('deletes a village (and its device copy); the next one becomes current', async () => {
    const a = await session.createBase('A');
    const b = await session.createBase('B');
    session.storage.setItem(SAVE_KEYS.save, JSON.stringify(village()));
    await session.deleteBase(b.id);
    expect(session.bases.map((x) => x.id)).toEqual([a.id]);
    expect(session.activeId).toBe(a.id);
    expect(device.getItem(`ibtd.cloud.${b.id}`)).toBe(null);
    expect((await backend.listBases()).length).toBe(1);
  });

  it(`allows at most ${MAX_BASES} villages`, async () => {
    for (let i = 0; i < MAX_BASES; i++) await session.createBase(`V${i}`);
    await expect(session.createBase('one too many')).rejects.toThrow(/up to 5/);
  });

  it('imports the village this browser saved before accounts, once', async () => {
    const old = village(6, 1234);
    device.setItem(SAVE_KEYS.save, JSON.stringify(old));
    device.setItem(SAVE_KEYS.checkpoint, JSON.stringify(old));
    expect(session.legacyVillage().save.gold).toBe(1234);
    const b = await session.importLegacy('My Village');
    expect(session.activeId).toBe(b.id);
    expect(loadGame(session.storage).data.gold).toBe(1234);
    expect(device.getItem(SAVE_KEYS.save)).not.toBe(null);   // the original stays on the device
    expect(session.legacyVillage()).toBe(null);              // but isn't offered again
    expect(session.stats.bestTownHall).toBe(6);
    expect(session.stats.bestWave).toBe(2); // its waves cleared
  });

  it('finds villages anywhere in this browser: the New Game backup and browser-only (dev) accounts', async () => {
    const backup = { ...village(4, 400), savedAt: '2026-11-01T00:00:00.000Z' };
    const dev = { ...village(7, 700), savedAt: '2026-11-10T00:00:00.000Z' };
    device.setItem('ibtd.save.backup', JSON.stringify(backup));
    device.setItem('ibtd.dev.db', JSON.stringify({ users: [{ id: 'u1', username: 'Old' }], bases: [{ id: 'b1', userId: 'u1', name: 'Kingdom', save: dev, checkpoint: null }, { id: 'b2', userId: 'u1', name: 'Same', save: dev }] }));
    device.setItem(SAVE_KEYS.save, '{ broken');
    const found = session.deviceVillages();
    expect(found.map((v) => [v.key, v.save.gold])).toEqual([['dev:b1', 700], ['backup', 400]]); // newest first, copies once, broken skipped
    expect(found[0].source).toMatch(/Old/);
    await session.importLegacy('Kingdom', 'dev:b1');
    expect(loadGame(session.storage).data.gold).toBe(700);
    expect(session.deviceVillages().map((v) => v.key)).toEqual(['backup']);
    // Another account on the same browser can still import it.
    await session.signOut();
    const other = make();
    await other.signUp('cat@example.com', 'secret789', 'Cat');
    expect(other.deviceVillages().map((v) => v.key)).toEqual(['dev:b1', 'backup']);
  });

  it('stats keep their best, and earned / claimed achievements reach the server', async () => {
    await session.createBase('Home');
    session.recordWave(4);
    session.recordWave(2);
    session.bump('kills', 3);
    session.bump('nonsense', 3);
    expect(session.stats.bestWave).toBe(4);
    expect(session.activeBase.bestWave).toBe(4);
    session.earn(['wave1']);
    expect(session.unclaimed()).toEqual(['wave1']);
    expect(session.claim('wave1')).toBe(true);
    expect(session.claim('wave1')).toBe(false);              // only once
    await session.flush();
    const s = await backend.getStats();
    expect(s.bestWave).toBe(4);
    expect(s.counters).toEqual({ kills: 3 });
    const [a] = await backend.listAchievements();
    expect(a.id).toBe('wave1');
    expect(a.claimedAt).toBeTruthy();
    const board = await backend.leaderboard();
    expect(board[0]).toMatchObject({ rank: 1, username: 'Ann', bestWave: 4, isMe: true });
  });

  it('stats and claims made offline are kept on the device and sent at the next login', async () => {
    await session.createBase('Home');
    session.earn(['wave1']);
    await session.flush();
    const realSave = backend.saveStats.bind(backend), realClaim = backend.claimAchievement.bind(backend);
    backend.saveStats = async () => { throw new Error('offline'); };
    backend.claimAchievement = async () => { throw new Error('offline'); };
    session.recordWave(7);
    session.claim('wave1');
    await session.flush();
    expect(session.syncState).toBe('offline');
    backend.saveStats = realSave;
    backend.claimAchievement = realClaim;
    const fresh = make();
    await fresh.restore();
    expect(fresh.stats.bestWave).toBe(7);
    expect(fresh.unclaimed()).toEqual([]);
    await fresh.flush();
    expect((await backend.getStats()).bestWave).toBe(7);
    expect((await backend.listAchievements())[0].claimedAt).toBeTruthy();
  });

  it('earns and claims the same achievement independently in each village', async () => {
    const home = await session.createBase('Home', { save: village(5) });
    session.bump('kills', 110);
    session.earn(['kills100']);
    const outpost = await session.createBase('Outpost', { save: village(1) });
    expect(session.earnedIds()).toEqual(new Set());
    expect(session.villageAchievementStats()).toEqual({ bestTownHall: 1, bestWave: 2, counters: {} });
    session.bump('kills', 3);
    expect(session.villageAchievementStats().counters).toEqual({ kills: 3 });
    expect(session.claim('kills100', home.id)).toBe(false);
    session.earn(['kills100']);
    expect(session.claim('kills100')).toBe(true);
    await session.flush();
    const fresh = make();
    await fresh.restore();
    expect(fresh.earnedIds(home.id)).toEqual(new Set(['kills100']));
    expect(fresh.unclaimed(home.id)).toEqual(['kills100']);
    expect(fresh.earnedIds(outpost.id)).toEqual(new Set(['kills100']));
    expect(fresh.unclaimed(outpost.id)).toEqual([]);
    expect(fresh.villageAchievementStats(home.id).counters).toEqual({ kills: 110 });
    expect(fresh.villageAchievementStats(outpost.id).counters).toEqual({ kills: 3 });
    expect((await backend.playerProfile('Ann')).achievements).toEqual(expect.arrayContaining([
      expect.objectContaining({ baseId: home.id, id: 'kills100' }),
      expect.objectContaining({ baseId: outpost.id, id: 'kills100' })
    ]));
  });

  it('shows pending awards by village in your profile and keeps them on disk during an upload', async () => {
    const home = await session.createBase('Home', { save: village(5) });
    const outpost = await session.createBase('Outpost', { save: village(1) });
    session.selectBase(home.id);
    session.earn(['kills100']);
    const earn = backend.earnAchievements.bind(backend);
    let finishUpload;
    const hold = new Promise((resolve) => { finishUpload = resolve; });
    backend.earnAchievements = async (awards) => {
      await hold;
      await earn(awards);
    };
    const sending = session.sendOutbox();
    session.selectBase(outpost.id);
    session.earn(['wave1']);
    const awaitingBoth = session.sendOutbox();
    const awards = [
      expect.objectContaining({ baseId: home.id, id: 'kills100' }),
      expect.objectContaining({ baseId: outpost.id, id: 'wave1' })
    ];
    try {
      expect((await session.playerProfile('Ann')).achievements).toEqual(awards);
      const fresh = make();
      await fresh.restore();
      expect(fresh.earnedIds(home.id)).toEqual(new Set(['kills100']));
      expect(fresh.earnedIds(outpost.id)).toEqual(new Set(['wave1']));
    } finally {
      finishUpload();
      await Promise.all([sending, awaitingBoth]);
    }
    expect((await backend.playerProfile('Ann')).achievements).toEqual(awards);
  });

  it('accounts never see each other’s villages', async () => {
    await session.createBase('Ann’s');
    await session.signOut();
    const bob = make();
    await bob.signUp('bob@example.com', 'secret456', 'Bob');
    expect(bob.bases).toEqual([]);
    await expect(bob.signUp('ann@example.com', 'xpass1234', 'Ann2')).rejects.toThrow(/already has an account/);
    expect(await backend.usernameAvailable('ann')).toBe(false); // names are unique ignoring case
  });
});

describe('the leaderboard catches up with the game', () => {
  it('keeps what the server verified, and offers the stats again while it is behind', async () => {
    const device = memoryStorage(), backend = new LocalBackend(memoryStorage()), timers = manualTimers();
    const session = new Session({ backend, storage: device, timers });
    await session.signUp('lee@example.com', 'secret123', 'Lee');
    await session.createBase('Home');
    writeGame(session.storage, makeStateWithTownHall({ wavesCleared: 126, tutorialStep: 11, tutorialDone: true }, 10));
    expect(session.stats.bestWave).toBe(126);
    await timers.runAll();
    for (let i = 0; i < 60 && session.serverBestWave !== 126; i++) await new Promise((r) => setTimeout(r, 50)); // the stats upload the timer started
    // The browser-only test backend keeps what it is sent; the server would keep only what it verified.
    expect(session.serverBestWave).toBe(126);
    const rows = await backend.leaderboard(10);
    expect(rows.find((r) => r.isMe).bestWave).toBe(126);
  });
});

describe('one device at a time per account (v0.15.4)', () => {
  // Two devices: each its own browser storage and its own connection to the same server.
  const setup = async () => {
    const server = memoryStorage();
    const phone = { device: memoryStorage(), timers: manualTimers() };
    const laptop = { device: memoryStorage(), timers: manualTimers() };
    const open = (d) => new Session({ backend: new LocalBackend(server), storage: d.device, timers: d.timers });
    phone.session = open(phone);
    await phone.session.signUp('kim@example.com', 'secret123', 'Kim');
    await phone.session.createBase('Home');
    writeGame(phone.session.storage, makeStateWithTownHall({ gold: 300, tutorialStep: 11, tutorialDone: true }, 3));
    await phone.timers.runAll();
    return { server, phone, laptop, open };
  };

  it('the newest login wins: the first device is told, stops saving, and the server refuses its saves', async () => {
    const { phone, laptop, open } = await setup();
    expect(phone.session.deviceOn).toBe(true);
    laptop.session = open(laptop);
    await laptop.session.signIn('kim@example.com', 'secret123');
    expect(laptop.session.deviceOn).toBe(true);
    // The phone's next save is refused by the server, and the phone stops (keeping that progress as a backup).
    writeGame(phone.session.storage, makeStateWithTownHall({ gold: 999, tutorialStep: 11, tutorialDone: true }, 3));
    await phone.timers.runAll();
    expect(phone.session.lock).toMatchObject({ reason: 'device', name: 'Home' });
    expect(phone.session.canSend).toBe(false);
    expect((await laptop.session.backend.listBases())[0].save.gold).toBe(300);
    expect([...phone.device.map.keys()].some((k) => k.startsWith('ibtd.backup.'))).toBe(true);
    // ...and saves no more: nothing is scheduled.
    writeGame(phone.session.storage, makeStateWithTownHall({ gold: 5, tutorialStep: 11, tutorialDone: true }, 3));
    expect(phone.timers.size).toBe(0);
    // The laptop saves as usual.
    writeGame(laptop.session.storage, makeStateWithTownHall({ gold: 444, tutorialStep: 11, tutorialDone: true }, 3));
    await laptop.timers.runAll();
    expect((await laptop.session.backend.listBases())[0].save.gold).toBe(444);
    expect(laptop.session.lock).toBe(null);
  });

  it('the first device notices on its next check, even without saving', async () => {
    const { phone, laptop, open } = await setup();
    expect(await phone.session.checkDevice()).toBe(true);
    laptop.session = open(laptop);
    await laptop.session.signIn('kim@example.com', 'secret123');
    expect(await phone.session.checkDevice()).toBe(false);
    expect(phone.session.lock.reason).toBe('device');
  });

  it('a reload on the first device takes the account back', async () => {
    const { phone, laptop, open } = await setup();
    laptop.session = open(laptop);
    await laptop.session.signIn('kim@example.com', 'secret123');
    const reloaded = open(phone); // the phone reloads the page: its saved login is picked up and claims the account again
    await reloaded.restore();
    expect(reloaded.deviceOn).toBe(true);
    expect(await laptop.session.checkDevice()).toBe(false);
    expect(laptop.session.lock.reason).toBe('device');
    writeGame(reloaded.storage, makeStateWithTownHall({ gold: 777, tutorialStep: 11, tutorialDone: true }, 3));
    await phone.timers.runAll();
    expect((await reloaded.backend.listBases())[0].save.gold).toBe(777);
  });

  it('the tabs of one browser share a device (the tab guard handles those)', async () => {
    const { phone, open } = await setup();
    const tab2 = open(phone);
    await tab2.restore();
    expect(tab2.deviceIdNow()).toBe(phone.session.deviceIdNow());
    expect(await phone.session.checkDevice()).toBe(true);
  });

  it('a device the account moved away from can no longer make or delete a village (v0.15.5)', async () => {
    const { phone, laptop, open } = await setup();
    laptop.session = open(laptop);
    await laptop.session.signIn('kim@example.com', 'secret123');
    const home = (await laptop.session.backend.listBases())[0];
    // The phone hasn't noticed yet: deleting is refused by the server, and the phone stops and says so.
    await expect(phone.session.deleteBase(home.id)).rejects.toMatchObject({ sessionReplaced: true });
    expect(phone.session.lock).toMatchObject({ reason: 'device' });
    expect((await laptop.session.backend.listBases()).map((b) => b.name)).toEqual(['Home']);
    // A second stale phone (another fresh tab state) can't make one either.
    const stale = open({ device: phone.device, timers: manualTimers() });
    await stale.restore(); // (this logs in again and would take the account back...)
    laptop.session = open(laptop);
    await laptop.session.signIn('kim@example.com', 'secret123'); // (...so the laptop takes it once more)
    await expect(stale.createBase('Farm')).rejects.toMatchObject({ sessionReplaced: true });
    expect(stale.lock).toMatchObject({ reason: 'device' });
    expect((await laptop.session.backend.listBases()).map((b) => b.name)).toEqual(['Home']);
    // The account's device makes and deletes villages as usual.
    const farm = await laptop.session.createBase('Farm');
    await laptop.session.deleteBase(farm.id);
    expect((await laptop.session.backend.listBases()).map((b) => b.name)).toEqual(['Home']);
    expect(laptop.session.lock).toBe(null);
  });

  it('a server without it (migration not run yet) works exactly as before', async () => {
    const server = memoryStorage();
    const plain = (d) => {
      const be = new LocalBackend(server);
      be.claimSession = undefined; be.sessionActive = undefined; // an older server
      return new Session({ backend: be, storage: d, timers: manualTimers() });
    };
    const a = plain(memoryStorage());
    await a.signUp('old@example.com', 'secret123', 'Old');
    expect(a.deviceOn).toBe(false);
    expect(a.deviceSession()).toBe(null);
    const b = plain(memoryStorage());
    await b.signIn('old@example.com', 'secret123');
    expect(await a.checkDevice()).toBe(true);
    expect(a.lock).toBe(null);
    // Making and deleting villages too (v0.15.5): no device id goes along, nothing is refused.
    const v = await a.createBase('Old');
    await a.deleteBase(v.id);
    expect(a.lock).toBe(null);
  });
});
