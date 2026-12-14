// v0.15.8 (FS-35): How to Play shows each special enemy's ability (name, icon, one line) like a merged defense's.
import { describe, it, expect } from 'vitest';
import { enemyAbility, ENEMY_ABILITIES, ENEMY_ORDER } from '../src/enemyText.js';
import { CONFIG } from '../src/config.js';
import { IMAGE_FILES } from '../src/assetManifest.js';
import { isDeferredImage } from '../src/assetPlan.js';

const ICONED = ['thief', 'breaker', 'babycar', 'toilet', 'balloon', 'pork', 'skeleton', 'vaca', 'yahu', 'lirili', 'patapim', 'bicus', 'frigo', 'bombo', 'quandale', 'grimace', 'ballerina', 'bobrini', 'steve', 'rizzler', 'keys', 'sixseven', 'nick', 'cheese']; // (v0.19.6: + Family Friendly Filter, Brady's icon; v0.22.2: + Cheese Heist)
// (v0.16: + Pirouette, Coconut Water; v0.17: + Level Up, Dazzle, Brady's icons; v0.19.2: + Key Ring)
// v0.17 boss (Tropy): its ability icon is still to be drawn (docs/design/v0.17.0-icon-prompts.md); until then How to Play
// shows its own picture in the icon's place.
const BOSSES = ['tropy'];
const SPECIAL = [...ICONED, ...BOSSES];
const PLAIN = ['grunt', 'slinger', 'tank', 'bomber', 'shark', 'bones', 'neegy', 'chimp', 'fruli', 'glurbo'];

describe('special enemy abilities (How to Play)', () => {
  it('the 25 special enemies have one each, the 10 plain troops none, and every enemy is one or the other', () => {
    expect(Object.keys(ENEMY_ABILITIES).sort()).toEqual([...SPECIAL].sort());
    for (const k of PLAIN) expect(enemyAbility(k)).toBe(null);
    expect([...SPECIAL, ...PLAIN].sort()).toEqual([...ENEMY_ORDER].sort());
  });

  it('each has a name, its icon key and a one-line text', () => {
    const names = new Set();
    for (const k of SPECIAL) {
      const a = enemyAbility(k);
      expect(a.icon).toBe(`ui_enemy_ability_${k}`);
      expect(a.name.length).toBeGreaterThan(3);
      expect(a.text).toMatch(/\.$/);
      expect(a.text).not.toMatch(/undefined|NaN/);
      expect(`${a.name}: ${a.text}`.length).toBeLessThanOrEqual(92); // one line on the page, barely shrunk
      names.add(a.name);
    }
    expect(names.size).toBe(SPECIAL.length);
  });

  it('the numbers come from the config, so the text follows the game', () => {
    const e = CONFIG.enemies;
    expect(enemyAbility('frigo').text).toContain(`${e.frigo.chillAura.slowPct}% slower`);
    expect(enemyAbility('lirili').text).toContain(`for ${e.lirili.timeStop.seconds} s. Its quakes hit walls ${e.lirili.quake.wallMult}x`); // (v0.22.3: Time Stop)
    expect(enemyAbility('pork').text).toContain(`silent for ${e.pork.call.seconds} s`);
    expect(enemyAbility('bombo').text).toContain(`${e.bombo.breath.splashPct}%`);
    expect(enemyAbility('quandale').text).toContain(`${e.quandale.dash.stunSeconds} s stun`);
    expect(enemyAbility('bicus').text).toContain(`${e.bicus.armor} armor`);
    expect(enemyAbility('balloon').text).toContain('Neegies');
    expect(enemyAbility('thief').text).toContain(`${e.thief.preferredDamageMultiplier}x damage`);
    expect(enemyAbility('steve').text).toContain(`+${Math.round(e.steve.levelUp.hpPer * 100)}% health`);
    expect(enemyAbility('rizzler').text).toContain(`${e.rizzler.dazzle.seconds} s at ${Math.round(e.rizzler.dazzle.damageMult * 100)}% damage`);
  });

  it('every icon is installed (v0.15.9) and loads with the game, so no enemy picture stands in', () => {
    for (const k of ICONED) {
      const key = enemyAbility(k).icon;
      const file = IMAGE_FILES.find((f) => f.key === key);
      expect(file && file.path).toBe(`assets/images/ui/${key}.webp`);
      expect(isDeferredImage(key)).toBe(false);
    }
  });
});
