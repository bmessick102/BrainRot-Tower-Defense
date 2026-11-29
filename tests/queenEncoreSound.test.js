// v0.15.8 (FS-33): the Hatsune Queen's Encore Cloak has its own sound (Brady's clip); selecting her altar keeps the
// shared altar sound.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { playQueenEncore, playBuildingSelect } from '../src/audio.js';
import { SFX, SPELL_SFX } from '../src/assetKeys.js';
import { AUDIO_FILES } from '../src/assetManifest.js';

function fakeScene(loaded) {
  const sounds = [];
  const scene = {
    cache: { audio: { exists: (k) => loaded.includes(k) } },
    sound: {
      locked: false,
      getAll: (key) => sounds.filter((s) => s.key === key),
      add: (key, config) => {
        const s = { key, config, manager: {}, pendingRemove: false, isPlaying: false, isPaused: false, handlers: {},
          once(ev, fn) { (this.handlers[ev] ||= []).push(fn); return this; }, play() { this.isPlaying = true; },
          setVolume() {}, stop() { this.isPlaying = false; }, destroy() { this.pendingRemove = true; } };
        sounds.push(s);
        return s;
      }
    }
  };
  return { scene, sounds };
}

describe("the Hatsune Queen's sounds (v0.15.8)", () => {
  // (playSfx skips a sound asked for again within a few ms: each test starts well after the last.)
  let clock = 1e9;
  beforeEach(() => { clock += 1e6; vi.spyOn(performance, 'now').mockImplementation(() => clock); });
  afterEach(() => vi.restoreAllMocks());
  it('Encore Cloak plays sfx_queen_encore, which the game ships and loads', () => {
    expect(SFX.queenEncore).toBe('sfx_queen_encore');
    expect(AUDIO_FILES.some((f) => f.key === 'sfx_queen_encore')).toBe(true);
    const { scene, sounds } = fakeScene([SFX.queenEncore, SPELL_SFX.invisibility]);
    expect(playQueenEncore(scene)).toBe('sfx_queen_encore');
    expect(sounds.map((s) => s.key)).toEqual(['sfx_queen_encore']);
  });

  it('never stacks: a second Encore while it still plays adds nothing', () => {
    const { scene, sounds } = fakeScene([SFX.queenEncore]);
    playQueenEncore(scene);
    clock += 5000; // (past the repeat gap: only the cap can stop it)
    playQueenEncore(scene);
    expect(sounds).toHaveLength(1);
    sounds[0].isPlaying = false; // finished: the next Encore plays
    clock += 5000;
    playQueenEncore(scene);
    expect(sounds).toHaveLength(2);
  });

  it('falls back to the sound it used before (Invisibility) while the new one is not loaded', () => {
    const { scene } = fakeScene([SPELL_SFX.invisibility]);
    expect(playQueenEncore(scene)).toBe(SPELL_SFX.invisibility);
  });

  it("selecting her altar still plays the shared altar sound", () => {
    const { scene, sounds } = fakeScene([SFX.altarSelect, SFX.queenEncore, SFX.queenSelect, SFX.buildingSelect]);
    playBuildingSelect(scene, 'queenAltar');
    expect(sounds.at(-1).key).toBe(SFX.altarSelect);
  });
});
