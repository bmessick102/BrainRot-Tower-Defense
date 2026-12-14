// v0.18 (Brady): every button, tab, card and node answers a tap with a sound. Button.js plays the click itself (and a
// greyed-out Button buzzes); anything else that is tapped wires its own pointerdown / pointerup handler, and that
// handler has to play the click, the "can't do that" buzz or a sound of its own.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const SRC = join(__dirname, '..', 'src');
const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? files(join(dir, e.name)) : e.name.endsWith('.js') ? [join(dir, e.name)] : []);

// A handler counts as answered when it plays a sound, or hands the tap to code that does (the hotbar slot's
// activate, a hotbar card's pickFromHotbar: both play their own; v0.21.5 the menu characters' playTap, a sound of
// their own unless the spam guard holds it back). Map input (`this.input.on`) is not a button, and
// the hotbar's empty background only drops a held building.
const SOUND = /play(Click|Invalid|Sfx|SfxCapped|BuildingSelect)\(|this\.activate\(|pickFromHotbar\(|cancelPlacement\(|this\.playTap\(/;

describe('click sounds', () => {
  it('every tap handler outside Button plays a sound', () => {
    const silent = [];
    for (const f of files(SRC)) {
      if (f.endsWith('Button.js')) continue;
      const text = readFileSync(f, 'utf8');
      for (const m of text.matchAll(/(\w+)\.on\('(pointerdown|pointerup)'/g)) {
        if (m[1] === 'input') continue;
        const body = text.slice(m.index, m.index + 420);
        if (!SOUND.test(body)) silent.push(`${f.slice(SRC.length + 1)}:${text.slice(0, m.index).split('\n').length}`);
      }
    }
    expect(silent).toEqual([]);
  });

  it('a Button clicks when tapped and buzzes when greyed out, unless told not to', () => {
    const src = readFileSync(join(SRC, 'objects', 'Button.js'), 'utf8');
    expect(src).toMatch(/this\.invalidFeedback = opts\.invalidFeedback \?\? true;/);
    expect(src).toMatch(/if \(this\.invalidFeedback\) playInvalid\(scene\);/);
    expect(src).toMatch(/playClick\(scene\);\s*this\.squash\(\);/);
  });
});
