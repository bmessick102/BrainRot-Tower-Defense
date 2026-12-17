// Draws a hero: the Brisket King (src/logic/hero.js, BRISKET_VIEW) or, with QUEEN_VIEW, the Hatsune Queen
// (src/logic/queen.js, v0.8). The pose (standing, attacking, sleeping, waking up) with a little bounce while walking
// and a hop over walls, a health bar with the level on the crown, a pulsing ring under the feet while the hero's
// ability is ready (its hotbar slot) with its icon bobbing overhead, a "z Z" drifting up while asleep, and while
// napping a blue sleep bar (filling as the hero heals) with the time left above it. The Brisket King snores while
// asleep (SnoreLoop) and turns red while Brisket Feast lasts. The Hatsune Queen holds her shooting pose while she has
// a target in range, shimmers half-transparent with music notes floating up while Encore Cloak lasts, and her bolts
// in flight (state.queenBolts) are drawn here too (the Locklair's arrow, a bit bigger).
// Captain Case-O (CASEO_VIEW, src/logic/caseo.js, v0.18) hovers on his jetpack while awake, his minigun's tracers fly
// from its barrels (tracer, from the caseoShot event), a heat bar under his health shows how hot it runs (yellow,
// orange, then a blinking red), and its firing loop plays while he shoots, faster as the barrels spin up (MinigunLoop).
import { gridToScreen } from '../logic/iso.js';
import { fpW, fpH } from '../logic/grid.js';
import { heroStats, checkFeast, getAltar } from '../logic/hero.js';
import { queenStats, checkEncore, getQueenAltar } from '../logic/queen.js';
import { caseoStats, checkZeroG, getCaseoAltar } from '../logic/caseo.js';
import { ensureEncoreTextures, NOTE_TEX, ENCORE_COLOR } from './EncoreIcon.js';
import { HealthBar, HP_TEAM } from './HealthBar.js';
import { spriteHit } from './BuildingView.js';
import { groundDepth } from './depth.js';
import { floatText, artClearTop } from './Effects.js';
import { textStyle } from '../theme.js';
import { SFX, TEX, PROJECTILE_KEYS } from '../assetKeys.js';
import { darkness } from './DayNight.js';
import { sfxVolume } from '../audio.js';
import { EFFECT_COLORS, mixColor, heroEffects, topEffect, effectTint } from '../effectColors.js';
import { marksFor, drawEffectMarks } from './EffectMarks.js';
import { enemyById } from '../logic/lookup.js';

// Each hero's look. keys: the picture per pose; height: on-screen height of each pose; facesRight: which way each
// picture faces (it's flipped to face where the hero is going / the enemy being hit); noFlip: poses never flipped.
// The bar sits above the tallest standing pose, so it never covers the hero and doesn't jump on a swing.
export const BRISKET_VIEW = {
  heroKey: 'hero', getAltar, stats: heroStats, ready: checkFeast, snore: true,
  keys: {
    stand: 'hero_brisket', attack: 'hero_brisket_attack', attack2: 'hero_brisket_attack2',
    sleep: 'hero_brisket_sleep', wake: 'hero_brisket_wake', defeated: 'hero_brisket_defeated', select: 'hero_brisket_select'
  },
  height: { stand: 72, attack: 66, attack2: 68, sleep: 70, wake: 72, defeated: 60, select: 76 },
  facesRight: { stand: false, attack: true, attack2: true },
  noFlip: new Set(['sleep', 'wake', 'defeated', 'select']),
  ringColor: 0xffd34a, readyIcon: () => TEX.feastReady, readyIconW: 30
};
// The Hatsune Queen: her standing picture faces left, her shooting picture aims right. v0.9.5: her own knocked-out
// (sitting, dazed), waking (a yawn and a stretch) and clicked (a wave) pictures, like the Brisket King's.
export const QUEEN_VIEW = {
  heroKey: 'queen', getAltar: getQueenAltar, stats: queenStats, ready: checkEncore, snore: false, holdAttack: true, bolts: true,
  keys: {
    stand: 'hero_queen', attack: 'hero_queen_attack', attack2: 'hero_queen_attack',
    sleep: 'hero_queen_sleep', wake: 'hero_queen_wake', defeated: 'hero_queen_defeated', select: 'hero_queen_select'
  },
  height: { stand: 70, attack: 66, attack2: 66, sleep: 50, wake: 58, defeated: 46, select: 74 },
  facesRight: { stand: false, attack: true, attack2: true, select: false },
  noFlip: new Set(['sleep', 'wake', 'defeated', 'select']),
  ringColor: ENCORE_COLOR, readyIcon: (scene) => ensureEncoreTextures(scene), readyIconW: 32
};
// Captain Case-O (v0.18): every picture faces right; he hovers while awake (his sleep, waking and knocked-out pictures
// sit on the ground). Zero-G's icon bobs over him while it's ready.
export const CASEO_VIEW = {
  heroKey: 'caseo', getAltar: getCaseoAltar, stats: caseoStats, ready: checkZeroG, snore: false, holdAttack: true, minigun: true, hover: 14,
  keys: {
    stand: 'hero_caseo', attack: 'hero_caseo_attack', attack2: 'hero_caseo_attack',
    sleep: 'hero_caseo_sleep', wake: 'hero_caseo_wake', defeated: 'hero_caseo_defeated', select: 'hero_caseo_select'
  },
  height: { stand: 72, attack: 72, attack2: 72, sleep: 58, wake: 60, defeated: 58, select: 74 },
  facesRight: { stand: true, attack: true, attack2: true, select: true },
  noFlip: new Set(['sleep', 'wake', 'defeated']),
  ringColor: 0x7a6bff, readyIcon: () => TEX.zeroGReady, readyIconW: 32
};
// Each walking hero's view spec by its kind in src/heroList.js (v0.19.10): GameScene makes one HeroView per walking hero.
export const VIEW_OF_HERO = { brisket: BRISKET_VIEW, queen: QUEEN_VIEW, caseo: CASEO_VIEW };
// His minigun's muzzle in his firing picture (hero_caseo_attack, facing right): x = share of the picture's width right of
// its center, y = share of its height above his feet. Tracers leave from here, on the side he faces.
const MINIGUN_TIP = { x: 0.3, y: 0.56 };
const TRACER_MS = 90;           // a tracer shows this long
const TRACER_COLOR = 0xffc94a;  // yellow-orange; Red Hot rounds burn redder
const TRACER_HOT = 0xff5a2a;
const HEAT_W = 44;              // his heat bar under the health bar
const HEAT_H = 5;
const MINIGUN_VOLUME = 0.55;
const MINIGUN_FADE_S = 0.15;    // the loop fades in and out this fast
const BOLT_W = 40;              // her bolt on screen (the Locklair's arrow is 34)
const BOLT_LIFT = 34;           // px over the ground her bolts leave from when her shooting picture isn't loaded
// Her crossbow's tip in her shooting picture (hero_queen_attack, facing right; v0.8.6): x = share of the picture's width
// right of its center, y = share of its height above her feet. Her bolts leave from here, on the side she faces.
const CROSSBOW_TIP = { x: 0.37, y: 0.79 };
const ATTACK_POSE_MS = 340;     // the attack picture shows this long after each swing
const ZZZ_EVERY_MS = 1400;
const HOP_HEIGHT = 16;          // px he rises while hopping a wall
const STEP_BOUNCE = 3;          // px of bounce in his walk
const OVER_BUILDING_LIFT = 14;  // px Captain Case-O climbs while flying over a building or a wall
const AIR_DEPTH = 1000;         // added to x + y while he flies: drawn over buildings, like flying enemies (EnemyView)
const SELECT_POSE_MS = 1600;    // his select pose (clicked) shows this long
const NIGHT_GLOW_ALPHA = 0.75;  // his warm glow once it's dark (like the enemies')
const NIGHT_GLOW_COLOR = 0xffb36b;
const SLEEP_COLOR = 0x6fa8ff;   // his bar while he naps (it fills as he heals)
// Snoring: a soft loop while he's asleep, quieter when he's off screen, faded in and out.
const SNORE_VOLUME = 0.45;
const SNORE_OFFSCREEN = 0.3;    // share of the volume when he's far off screen
const SNORE_FAR_PX = 500;       // world px outside the view where he counts as far
const SNORE_EASE_S = 0.6;       // fade time constant

/** His snoring loop (like AirHum): starts when he falls asleep, eases its volume, stops once he's awake. */
class SnoreLoop {
  constructor(scene) {
    this.scene = scene;
    this.sound = null;
    this.volume = 0;
    this.onPause = () => { if (this.sound && this.sound.isPlaying) this.sound.pause(); };
    this.onResume = () => { if (this.sound && this.sound.isPaused) this.sound.resume(); };
    scene.events.on('pause', this.onPause);
    scene.events.on('resume', this.onResume);
    scene.events.once('shutdown', () => this.destroy()); // leaving the game stops it
  }

  /** `asleep`: snore; `p`: his screen point (for the off-screen fade); `dt` in seconds. */
  update(asleep, p, dt) {
    let target = 0;
    if (asleep && p) {
      const v = this.scene.cameras.main.worldView;
      const dx = Math.max(v.x - p.x, 0, p.x - v.right), dy = Math.max(v.y - p.y, 0, p.y - v.bottom);
      const near = Math.max(0, 1 - Math.hypot(dx, dy) / SNORE_FAR_PX);
      target = SNORE_VOLUME * (SNORE_OFFSCREEN + (1 - SNORE_OFFSCREEN) * near);
    }
    this.volume += (target - this.volume) * (1 - Math.exp(-dt / SNORE_EASE_S));
    if (target === 0 && this.volume < 0.005) this.volume = 0;
    if (this.volume > 0 && !this.sound) this.start();
    if (this.volume === 0 && this.sound) this.stop();
    if (this.sound) this.sound.setVolume(sfxVolume(this.volume));
  }

  start() {
    if (!this.scene.cache.audio.exists(SFX.heroSnore)) { this.volume = 0; return; }
    this.sound = this.scene.sound.add(SFX.heroSnore, { loop: true, volume: 0 });
    this.sound.play();
  }

  stop() {
    if (!this.sound) return;
    this.sound.stop();
    this.sound.destroy();
    this.sound = null;
  }

  destroy() {
    this.stop();
    this.scene.events.off('pause', this.onPause);
    this.scene.events.off('resume', this.onResume);
  }
}

/** His minigun's firing loop: plays while he shoots, its speed following the barrels' spin (0.8x to 1.15x). */
class MinigunLoop {
  constructor(scene) {
    this.scene = scene;
    this.sound = null;
    this.volume = 0;
    this.onPause = () => { if (this.sound && this.sound.isPlaying) this.sound.pause(); };
    this.onResume = () => { if (this.sound && this.sound.isPaused) this.sound.resume(); };
    scene.events.on('pause', this.onPause);
    scene.events.on('resume', this.onResume);
    scene.events.once('shutdown', () => this.destroy());
  }

  /** `firing`: he's shooting; `spin` 0..1; `dt` in seconds. */
  update(firing, spin, dt) {
    const target = firing ? MINIGUN_VOLUME : 0;
    const k = dt > 0 ? Math.min(1, dt / MINIGUN_FADE_S) : 0;
    this.volume += Math.sign(target - this.volume) * Math.min(Math.abs(target - this.volume), MINIGUN_VOLUME * k);
    if (this.volume > 0 && !this.sound) this.start();
    if (this.volume <= 0 && this.sound) this.stop();
    if (!this.sound) return;
    this.sound.setVolume(sfxVolume(this.volume));
    this.sound.setRate(0.8 + 0.35 * Math.max(0, Math.min(1, spin)));
  }

  start() {
    if (!this.scene.cache.audio.exists(SFX.caseoMinigun)) { this.volume = 0; return; }
    this.sound = this.scene.sound.add(SFX.caseoMinigun, { loop: true, volume: 0 });
    this.sound.play();
  }

  stop() {
    if (!this.sound) return;
    this.sound.stop();
    this.sound.destroy();
    this.sound = null;
    this.volume = 0;
  }

  destroy() {
    this.stop();
    this.scene.events.off('pause', this.onPause);
    this.scene.events.off('resume', this.onResume);
  }
}

export class HeroView {
  constructor(scene, spec = BRISKET_VIEW) {
    this.scene = scene;
    this.spec = spec;
    this.tallest = Math.max(spec.height.stand, spec.height.attack, spec.height.attack2, spec.height.wake);
    this.sprite = scene.add.image(0, 0, spec.keys.stand).setOrigin(0.5, 1);
    this.ring = scene.add.graphics();
    this.hpBar = new HealthBar(scene, { width: 50, height: 12, depth: 5001, color: HP_TEAM.player, badge: true, badgeStyle: 'crown' }); // his level on a dark purple crown
    this.timer = scene.add.text(0, 0, '', textStyle(13, '#d9e4ff')).setOrigin(0.5, 1).setDepth(5001).setVisible(false);
    this.pose = null;
    this.attackUntil = 0;
    this.facingRight = false;
    this.lastX = null;
    this.zzzAt = 0;
    this.hop = 0;
    this.swing = 0; // swings alternate between his two attack pictures
    const readyKey = spec.readyIcon(scene);
    this.readyIcon = scene.textures.exists(readyKey)
      ? scene.add.image(0, 0, readyKey).setOrigin(0.5, 1).setDepth(5002).setVisible(false) : null;
    if (this.readyIcon) this.readyIcon.setScale(spec.readyIconW / this.readyIcon.frame.width);
    this.selectUntil = 0;
    this.glow = scene.add.image(0, 0, TEX.light).setBlendMode('SCREEN').setTint(NIGHT_GLOW_COLOR).setVisible(false);
    this.stars = scene.add.graphics().setDepth(5002);
    this.marks = scene.add.graphics().setDepth(5002); // v0.19.4: heal and chill markers (EffectMarks.js)
    // Anger puffs while Brisket Feast is active (in the rage color, v0.16.0).
    this.anger = scene.add.particles(0, 0, TEX.light, {
      lifespan: 650, frequency: 70, speedY: { min: -90, max: -40 }, speedX: { min: -35, max: 35 },
      scale: { start: 0.22, end: 0 }, alpha: { start: 0.9, end: 0 }, tint: [EFFECT_COLORS.rage, mixColor(EFFECT_COLORS.rage, 0xffffff, 0.45)], blendMode: 'ADD', emitting: false
    }).setDepth(5002);
    // The Hatsune Queen's Encore Cloak: music notes floating up around her (in the hidden effect's cocoa, v0.16.0).
    this.notes = spec.bolts && scene.textures.exists(NOTE_TEX) ? scene.add.particles(0, 0, NOTE_TEX, {
      lifespan: 1100, frequency: 110, speedY: { min: -70, max: -35 }, speedX: { min: -40, max: 40 }, rotate: { min: -25, max: 25 },
      scale: { start: 0.75, end: 0.35 }, alpha: { start: 1, end: 0 }, tint: [0xffffff, mixColor(EFFECT_COLORS.hidden, 0xffffff, 0.55), mixColor(EFFECT_COLORS.hidden, 0xffffff, 0.3)], emitting: false
    }).setDepth(5002) : null;
    this.boltViews = new Map(); // her bolts in flight: id -> { img, startD, last, lift }
    this.snore = spec.snore ? new SnoreLoop(scene) : null;
    // Captain Case-O: his tracers and heat bar, and the minigun's loop.
    this.gun = spec.minigun ? scene.add.graphics().setDepth(2001) : null;
    this.heatGfx = spec.minigun ? scene.add.graphics().setDepth(5001) : null;
    this.tracers = [];
    this.minigun = spec.minigun ? new MinigunLoop(scene) : null;
    this.lift = 0; // how high he hovers (eased)
    this.lastSync = null;
  }

  setPose(pose) {
    if (pose === this.pose) return;
    this.pose = pose;
    const keys = this.spec.keys;
    const key = this.scene.textures.exists(keys[pose]) ? keys[pose] : keys.stand;
    this.sprite.setTexture(key);
    this.sprite.setScale(this.spec.height[pose] / this.sprite.frame.height);
  }

  /** A swing: show an attack picture for a moment (the two alternate, one per swing). */
  attackPose(time) {
    this.attackUntil = time + ATTACK_POSE_MS;
    this.swing = 1 - this.swing;
  }

  /** He was clicked: show his select pose for a moment. */
  selectPose(time) {
    this.selectUntil = time + SELECT_POSE_MS;
  }

  sync(gs, time) {
    const spec = this.spec;
    const h = gs[spec.heroKey];
    const dt = this.lastSync === null ? 0 : Math.min(0.1, Math.max(0, (time - this.lastSync) / 1000));
    this.lastSync = time;
    // Snoring while he's asleep (also in edit mode, where he isn't drawn).
    // (Night rest, h.resting: lying on the altar at night just for looks, sleeping and snoring all the same.)
    if (this.snore) this.snore.update(!!h && (h.status === 'asleep' || (h.resting && h.status === 'ready')), h ? gridToScreen(h.x, h.y) : null, dt);
    if (spec.bolts) this.syncBolts(gs);
    const show = !!h && !this.scene.editMode;
    if (this.minigun) this.minigun.update(show && h.attacking && h.status === 'ready' && !(h.overheatT > 0), h ? h.spin : 0, dt);
    if (this.gun) this.drawTracers(time, show);
    if (this.heatGfx) this.heatGfx.clear();
    this.sprite.setVisible(show);
    this.ring.setVisible(show);
    if (!show) { this.hpBar.draw(0, 0, 1, false); this.timer.setVisible(false); this.glow.setVisible(false); this.stars.clear(); this.anger.emitting = false; if (this.notes) this.notes.emitting = false; if (this.readyIcon) this.readyIcon.setVisible(false); return; }
    const altar = spec.getAltar(gs);
    const st = spec.stats(altar);
    const s = gridToScreen(h.x, h.y);
    // (The Queen holds her shooting pose while she has a target in range; his swing shows for a moment.)
    const attackPose = spec.holdAttack ? h.attacking : time < this.attackUntil;
    const resting = h.resting && h.status === 'ready'; // night rest (hero.js): asleep on the altar, just for looks
    const pose = h.status === 'down' ? 'defeated' : h.status === 'asleep' ? (h.knockedOut ? 'defeated' : 'sleep') : resting ? 'sleep' : h.status === 'waking' ? 'wake'
      : attackPose ? (this.swing ? 'attack2' : 'attack') : time < this.selectUntil && !h.moving ? 'select' : 'stand';
    this.setPose(pose);
    // Face where he's going (or the enemy he's hitting); each picture flips according to the way it faces.
    const target = h.targetId ? enemyById(gs, h.targetId) : null;
    if (target && h.attacking) this.facingRight = gridToScreen(target.x, target.y).x > s.x;
    else if (this.lastX !== null && Math.abs(s.x - this.lastX) > 0.05) this.facingRight = s.x > this.lastX;
    this.lastX = s.x;
    this.sprite.setFlipX(!spec.noFlip.has(pose) && this.facingRight !== !!spec.facesRight[pose]);
    // Breathing while asleep; a bounce in his step while walking; a hop over walls (eased).
    const bob = pose === 'sleep' || pose === 'defeated' ? Math.sin(time * 0.002) * 1.5 : h.moving ? -Math.abs(Math.sin(time * 0.012)) * STEP_BOUNCE : 0;
    this.hop += ((h.overWall && !spec.hover ? HOP_HEIGHT : 0) - this.hop) * 0.3;
    // Captain Case-O hovers on his jetpack while he's up (asleep, waking or knocked out he sits on the ground).
    // He flies over buildings and walls (caseo.js): a little higher while he's over one, and always drawn above them.
    const hovering = spec.hover && h.status === 'ready' && !resting;
    const over = hovering && h.overBuilding ? OVER_BUILDING_LIFT : 0;
    this.lift += ((hovering ? spec.hover + over + Math.sin(time * 0.004) * 3 : 0) - this.lift) * 0.2;
    this.sprite.setPosition(s.x, s.y + (hovering ? 0 : bob) - this.hop - this.lift);
    // Standing on his altar (a flat tile), he draws on top of it; elsewhere like any ground troop.
    const onAltar = altar && h.x >= altar.col && h.x < altar.col + fpW(altar) && h.y >= altar.row && h.y < altar.row + fpH(altar);
    const ground = onAltar ? altar.col + altar.row + 2 * fpW(altar) + 0.1 : groundDepth(gs.buildings, h.x, h.y);
    const depth = hovering ? h.x + h.y + AIR_DEPTH : ground; // (flying: over buildings, like a flying enemy)
    this.sprite.setDepth(depth);
    const tint = this.scene.ambientTint ?? 0xffffff;
    const raging = h.boostT > 0;
    const cloaked = h.cloakT > 0;
    // Effects (v0.16.0, src/effectColors.js): Brisket Feast rage purple, Encore Cloak cocoa shimmer (see-through below),
    // Sanctuary Aura heal green, Frigo's chill; the highest in priority shows, blended at most 55% toward it.
    const fx = topEffect(heroEffects(h));
    this.sprite.setTint(fx ? effectTint(fx, { ambient: tint, strength: 0.8 + 0.2 * Math.sin(time * 0.01) }) : tint);
    // v0.19.4: healing pluses and a frost snowflake as markers too (Brisket Feast has its anger puffs, Encore Cloak
    // its notes), over his health bar.
    const marks = h.status === 'down' ? [] : marksFor(heroEffects(h).filter((k) => k === 'heal' || k === 'chilled' || k === 'rage')); // (v0.24: + a Rage spell)
    this.marks.setVisible(marks.length > 0);
    if (marks.length) {
      const top = this.sprite.y - this.sprite.displayHeight;
      drawEffectMarks(this.marks, marks, { x: s.x, feet: this.sprite.y, top, head: top - 20, w: this.sprite.displayWidth, time, k: 1.25 });
    }
    // Encore Cloak: she shimmers, half see-through, with music notes floating up around her.
    this.sprite.setAlpha(cloaked ? 0.55 + 0.15 * Math.sin(time * 0.012) : h.spellInvisT > 0 ? 0.6 : 1); // (v0.24: Chocolate Milk too)
    if (this.notes) {
      // (From the top of her head, v0.16.0: they rose from her middle before.)
      this.notes.setPosition(s.x, this.sprite.y - this.sprite.displayHeight * (1 - artClearTop(this.sprite)));
      this.notes.emitting = cloaked;
    }
    this.anger.setPosition(s.x, this.sprite.y - this.sprite.displayHeight * 0.8);
    this.anger.emitting = raging;
    // Night: a soft warm light around him, like the other troops.
    const dark = darkness(this.scene.night || 0);
    this.glow.setVisible(dark > 0.01);
    if (dark > 0.01) {
      const w = Math.max(64, this.sprite.displayWidth * 1.6);
      this.glow.setPosition(s.x, this.sprite.y - this.sprite.displayHeight * 0.4).setDisplaySize(w, w * 0.8)
        .setAlpha(dark * NIGHT_GLOW_ALPHA).setDepth(depth - 0.3);
    }
    // Knocked out: stars circle over his head until he gets up.
    this.stars.clear();
    if (h.status === 'down') {
      const cy = this.sprite.y - this.sprite.displayHeight - 4;
      for (let i = 0; i < 3; i++) {
        const a = time * 0.004 + (i * Math.PI * 2) / 3;
        drawStar(this.stars, s.x + Math.cos(a) * 18, cy + Math.sin(a) * 5, 5 + (Math.sin(a) > 0 ? 1.5 : 0));
      }
    }
    // The ability ready (Brisket Feast, Encore Cloak): a pulsing ring at the hero's feet.
    this.ring.clear().setDepth(ground - 0.05); // (on the ground, under him, even while he flies)
    if (this.lift > 2) this.ring.fillStyle(0x000000, 0.22).fillEllipse(s.x, s.y, 34 - this.lift * 0.4, 12 - this.lift * 0.15); // his shadow while he hovers
    const feastReady = spec.ready(gs).ok;
    if (feastReady) {
      const k = 0.5 + 0.5 * Math.sin(time * 0.008);
      this.ring.lineStyle(3, spec.ringColor, 0.55 + 0.4 * k).strokeEllipse(s.x, s.y, 46 + 6 * k, 20 + 3 * k);
      this.ring.fillStyle(spec.ringColor, 0.12 + 0.1 * k).fillEllipse(s.x, s.y, 46 + 6 * k, 20 + 3 * k);
    }
    // His bar: green health while he's hurt and awake; blue while he naps, filling as he heals, with the
    // time left above it. Hidden when he's fine (his level is on the altar's own label).
    // It rides along with his picture (hops over walls, bounce in his step) and sits above his tallest pose, so
    // it never covers him and doesn't jump when he swings.
    const asleep = h.status === 'asleep';
    const down = h.status === 'down';
    const top = this.sprite.y - this.tallest;
    const barY = top - 13 - (spec.minigun ? HEAT_H + 4 : 0); // (Captain Case-O: room for his heat bar under it)
    this.hpBar.setColor(down ? HP_TEAM.enemy : asleep ? SLEEP_COLOR : HP_TEAM.player);
    this.hpBar.draw(s.x, barY, Math.max(0, h.hp) / (h.hpMax || st.maxHp), true, altar.level); // always shown (health, level, crown)
    if (this.heatGfx) this.drawHeat(h, st, s.x + 6, barY + 15, time); // (the bar spans barY..barY+12)
    if (resting && time >= this.zzzAt) { this.zzzAt = time + ZZZ_EVERY_MS; floatText(this.scene, s.x + 36, top + 10, 'z Z', '#d9e4ff', 15); }
    if (asleep) {
      if (time >= this.zzzAt) { this.zzzAt = time + ZZZ_EVERY_MS; floatText(this.scene, s.x + 36, top + 10, 'z Z', '#d9e4ff', 15); }
      const left = Math.ceil(h.sleepT);
      this.timer.setText(`Zz ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`).setPosition(s.x + 8, barY - 3).setVisible(true);
    } else this.timer.setVisible(false);
    // The ability ready: its icon bobs over the hero (the Feast's gold crown, Encore Cloak's notes), above the bar.
    if (this.readyIcon) {
      this.readyIcon.setVisible(feastReady);
      if (feastReady) {
        const barUp = this.hpBar.container.visible ? 20 : 4;
        this.readyIcon.setPosition(s.x, barY - barUp + Math.sin(time * 0.006) * 3);
      }
    }
  }

  /** Captain Case-O's heat bar: yellow, orange past half, then red blinking past 80% (and while overheated). */
  drawHeat(h, st, x, y, time) {
    const over = h.overheatT > 0;
    const k = over ? 1 : Math.max(0, Math.min(1, h.heat / (st.heatMax || 100)));
    if (k <= 0.01 || h.status !== 'ready') return;
    const g = this.heatGfx;
    const hot = over || k >= 0.8;
    const color = hot ? 0xff3b2a : k >= 0.5 ? 0xff8a2a : 0xffd34a;
    const blink = hot ? 0.55 + 0.45 * Math.sin(time * (over ? 0.02 : 0.03)) : 1;
    g.fillStyle(0x1a1020, 0.85).fillRoundedRect(x - HEAT_W / 2 - 1, y - 1, HEAT_W + 2, HEAT_H + 2, 2);
    g.fillStyle(color, blink).fillRect(x - HEAT_W / 2, y, HEAT_W * (over ? Math.max(0, h.overheatT / (st.overheatSeconds || 3)) : k), HEAT_H);
  }

  /** A bullet from his minigun (the caseoShot event): a tracer from its barrels to the target's body. */
  tracer(gs, d) {
    if (!this.gun || this.scene.editMode) return;
    const s = gridToScreen(d.x, d.y);
    const t = gridToScreen(d.tx, d.ty);
    const right = t.x >= s.x;
    const key = this.spec.keys.attack;
    const ph = this.spec.height.attack;
    let w = ph;
    if (this.scene.textures.exists(key)) { const src = this.scene.textures.get(key).getSourceImage(); w = (ph * src.width) / src.height; }
    const x0 = s.x + (right ? 1 : -1) * MINIGUN_TIP.x * w, y0 = s.y - this.lift - MINIGUN_TIP.y * ph;
    const ev = this.scene.views && this.scene.views.enemies && this.scene.views.enemies.get(d.targetId);
    const y1 = ev && ev.sprite ? ev.sprite.y - ev.sprite.displayHeight * 0.5 : t.y - (d.air ? 60 : 20);
    const spread = () => (Math.random() - 0.5) * 8;
    this.tracers.push({ x0, y0, x1: t.x + spread(), y1: y1 + spread(), until: this.scene.time.now + TRACER_MS, hot: d.hot });
    if (this.tracers.length > 24) this.tracers.shift();
  }

  drawTracers(time, show) {
    const g = this.gun.clear();
    this.tracers = this.tracers.filter((t) => t.until > time);
    if (!show) return;
    for (const t of this.tracers) {
      const a = Math.max(0, (t.until - time) / TRACER_MS);
      const color = t.hot ? TRACER_HOT : TRACER_COLOR;
      // A short bright streak running from the barrels to the target as the tracer ages.
      const p = 1 - a, q = Math.min(1, p + 0.45);
      const ax = t.x0 + (t.x1 - t.x0) * p, ay = t.y0 + (t.y1 - t.y0) * p;
      const bx = t.x0 + (t.x1 - t.x0) * q, by = t.y0 + (t.y1 - t.y0) * q;
      g.lineStyle(5, color, 0.35 * a).lineBetween(ax, ay, bx, by);
      g.lineStyle(2, mixColor(color, 0xffffff, 0.5), 0.9 * a + 0.1).lineBetween(ax, ay, bx, by);
      if (p < 0.35) g.fillStyle(0xfff2b0, 0.8 * a).fillCircle(t.x0, t.y0, 4 + 3 * a); // muzzle flash
    }
  }

  /** Is the world point on the hero (a visible pixel of the picture)? */
  hitTest(wx, wy) {
    return this.sprite.visible && spriteHit(this.scene, this.sprite, wx, wy);
  }

  /**
   * The Hatsune Queen's bolts in flight: the arrow picture, turned along its flight, lifted from her crossbow's height
   * to the middle of its target (a flyer's body high up) as it closes in. A bolt from Encore Cloak glows teal.
   */
  /**
   * Where a new bolt leaves her crossbow, from the spot it was shot at: { x: px sideways, lift: px up }. The tip of the
   * crossbow in her shooting picture (CROSSBOW_TIP), on the side of her target (the way she faces when she shoots).
   */
  crossbowTip(gs, p) {
    const key = this.spec.keys.attack;
    const h = this.spec.height.attack;
    if (!h || !this.scene.textures.exists(key)) return { x: 0, lift: BOLT_LIFT };
    const src = this.scene.textures.get(key).getSourceImage();
    const w = (h * src.width) / src.height;
    const t = enemyById(gs, p.targetId);
    const right = t ? gridToScreen(t.x, t.y).x >= gridToScreen(p.startX ?? p.x, p.startY ?? p.y).x : this.facingRight;
    return { x: (right ? 1 : -1) * CROSSBOW_TIP.x * w, lift: CROSSBOW_TIP.y * h };
  }

  syncBolts(gs) {
    const bolts = gs.queenBolts || [];
    const seen = new Set();
    const key = PROJECTILE_KEYS.archer;
    const enemyViews = this.scene.views && this.scene.views.enemies;
    for (const p of bolts) {
      seen.add(p.id);
      let v = this.boltViews.get(p.id);
      if (!v) {
        const img = this.scene.add.image(0, 0, this.scene.textures.exists(key) ? key : TEX.light).setDepth(2000);
        img.setScale((p.cloak ? BOLT_W * 1.2 : BOLT_W) / img.frame.width);
        if (p.cloak) img.setTint(0x7ff0e8);
        const from = this.crossbowTip(gs, p);
        v = { img, startD: null, last: null, lift0: from.lift, offX0: from.x, lift: from.lift, offX: from.x };
        this.boltViews.set(p.id, v);
      }
      const g = gridToScreen(p.x, p.y);
      // From her crossbow's tip, headed for the target's body while homing; straight on at the height (and the side
      // offset) it has once it pierces.
      const t = p.homing ? enemyById(gs, p.targetId) : null;
      if (t) {
        const tv = enemyViews && enemyViews.get(t.id);
        const tg = gridToScreen(t.x, t.y);
        const end = tv && tv.sprite ? tg.y - (tv.sprite.y - tv.sprite.displayHeight * 0.5) : 20;
        const d = Math.hypot(t.x - p.x, t.y - p.y);
        if (v.startD === null) v.startD = Math.max(0.5, d);
        const k = Math.max(0, Math.min(1, 1 - d / v.startD));
        v.lift = v.lift0 + (end - v.lift0) * k;
        v.offX = v.offX0 * (1 - k);
      }
      const x = g.x + v.offX, y = g.y - v.lift;
      if (v.last && Math.hypot(x - v.last.x, y - v.last.y) > 0.01) v.img.setRotation(Math.atan2(y - v.last.y, x - v.last.x));
      else if (!v.last && t) { const tg = gridToScreen(t.x, t.y); v.img.setRotation(Math.atan2(tg.y - 20 - y, tg.x - x)); }
      v.last = { x, y };
      v.img.setPosition(x, y).setVisible(!this.scene.editMode);
    }
    for (const [id, v] of this.boltViews) {
      if (!seen.has(id)) { v.img.destroy(); this.boltViews.delete(id); }
    }
  }

  destroy() {
    this.sprite.destroy();
    this.ring.destroy();
    this.hpBar.destroy();
    this.timer.destroy();
    if (this.readyIcon) this.readyIcon.destroy();
    this.glow.destroy();
    this.stars.destroy();
    this.marks.destroy();
    this.anger.destroy();
    if (this.notes) this.notes.destroy();
    for (const v of this.boltViews.values()) v.img.destroy();
    this.boltViews.clear();
    if (this.snore) this.snore.destroy();
    if (this.gun) this.gun.destroy();
    if (this.heatGfx) this.heatGfx.destroy();
    if (this.minigun) this.minigun.destroy();
  }
}

/** A little 5-point star (the knocked-out stars). */
function drawStar(g, x, y, r) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
    pts.push({ x: x + Math.cos(a) * rr, y: y + Math.sin(a) * rr });
  }
  g.fillStyle(0x5a3a00, 1).fillPoints(pts.map((p) => ({ x: p.x + (p.x - x) * 0.25, y: p.y + (p.y - y) * 0.25 })), true);
  g.fillStyle(0xffe14a, 1).fillPoints(pts, true);
}
