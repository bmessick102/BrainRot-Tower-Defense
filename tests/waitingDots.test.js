import { describe, it, expect } from 'vitest';
import { animateDots, waitingWord, dotFrame, DOT_MS } from '../src/objects/waitingDots.js';

/** A stand-in for a Phaser Text: 10 px per character, an anchor (origin), a destroy event. */
function fakeText(text, originX = 0.5) {
  const handlers = {};
  return {
    text, x: 300, originX, originY: 0.5, active: true,
    get width() { return this.text.length * 10; },
    setText(v) { this.text = String(v); return this; },
    setOrigin(x, y) { this.originX = x; this.originY = y; return this; },
    setX(x) { this.x = x; return this; },
    once(ev, fn) { handlers[ev] = fn; return this; },
    destroy() { if (handlers.destroy) handlers.destroy(); this.active = false; }
  };
}

/** A stand-in for scene.time: timers run only when tick() says. */
function fakeScene() {
  const timers = new Set();
  return {
    timers,
    time: { addEvent({ delay, callback }) { const t = { delay, callback, remove: () => timers.delete(t) }; timers.add(t); return t; } },
    tick() { for (const t of [...timers]) t.callback(); }
  };
}

describe('waiting messages animate their dots (v0.15.5, every "…" message)', () => {
  it('finds the word of a waiting message, and nothing else', () => {
    expect(waitingWord('Opening…')).toBe('Opening');
    expect(waitingWord('Loading village...')).toBe('Loading village');
    expect(waitingWord('Some pictures are slow to load, trying again…')).toBe('Some pictures are slow to load, trying again');
    expect(waitingWord('Saved')).toBe(null);
    expect(waitingWord('…')).toBe(null); // a bare placeholder (Settings) is not a message
    expect(waitingWord(null)).toBe(null);
    expect([1, 2, 3, 4].map((n) => dotFrame('Saving', n))).toEqual(['Saving.', 'Saving..', 'Saving...', 'Saving.']);
    expect(DOT_MS).toBe(400);
  });

  it('steps . .. ... while the word stays put, then stops and re-centers for any other text', () => {
    const s = fakeScene(), t = fakeText('Opening…');
    animateDots(s, t);
    expect(t.text).toBe('Opening.');
    expect(s.timers.size).toBe(1);
    expect([...s.timers][0].delay).toBe(DOT_MS);
    const left = t.x;
    expect(t.originX).toBe(0);
    expect(left).toBe(300 - 'Opening...'.length * 10 * 0.5); // the left edge "Opening..." has when centered
    s.tick(); expect(t.text).toBe('Opening..');
    s.tick(); expect(t.text).toBe('Opening...');
    s.tick(); expect(t.text).toBe('Opening.');
    expect(t.x).toBe(left);
    // A new waiting message (Opening -> Loading village) animates in its place; the same one again keeps stepping.
    t.setText('Loading village…');
    expect(t.text).toBe('Loading village.');
    expect(s.timers.size).toBe(1);
    s.tick(); t.setText('Loading village…');
    expect(t.text).toBe('Loading village..');
    // Anything else: the dots stop and the text goes back to its own anchor.
    t.setText('That village isn’t available any more.');
    expect(s.timers.size).toBe(0);
    expect(t.text).toBe('That village isn’t available any more.');
    expect(t.originX).toBe(0.5);
    expect(t.x).toBe(300);
  });

  it('a text that shows a waiting message later (Saving…, Working…) animates then; destroying it ends the timer', () => {
    const s = fakeScene(), t = fakeText('');
    expect(animateDots(s, t)).toBe(t);
    expect(s.timers.size).toBe(0);
    expect(animateDots(s, t)).toBe(t); // a second call changes nothing
    t.setText('Saving…');
    expect(t.text).toBe('Saving.');
    expect(s.timers.size).toBe(1);
    t.destroy();
    expect(s.timers.size).toBe(0);
  });

  it('a left-anchored text keeps its left edge', () => {
    const s = fakeScene(), t = fakeText('Loading…', 0);
    animateDots(s, t);
    expect(t.x).toBe(300);
    s.tick();
    expect(t.x).toBe(300);
  });
});
