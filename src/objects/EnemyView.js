// Draws one enemy: sprite at its grid position, HP bar after the first hit, hit flash, and (when the art
// exists) an attack pose on each hit and a death pose left where it falls.
// Placeholder shapes draw at their own size. Real art (art-source/enemies/) is scaled to DISPLAY_HEIGHT,
// flipped to face the way it's walking (draw it facing right), and flyers get a ground shadow.
import { CONFIG } from '../config.js';
import { darkness } from './DayNight.js';
import { gridToScreen } from '../logic/iso.js';
import { isAirKind, LANDING_SECONDS, enemyLevel } from '../logic/enemies.js';
import { enemyKey, TEX } from '../assetKeys.js';
import { HealthBar, HP_TEAM } from './HealthBar.js';
import { groundDepth } from './depth.js';
import { isLowQuality } from '../quality.js';
import { EFFECT_COLORS, enemyEffects, topEffect, effectTint } from '../effectColors.js';

const ENEMY_BADGE = 0x8e1f2a; // level badge on enemy health bars (buildings' is blue)

// On-screen height in pixels for real enemy art at zoom 1 (a 2x2 building is 128 px wide).
const DISPLAY_HEIGHT = {
  grunt: 40, slinger: 44, bomber: 46, tank: 62, shark: 50, thief: 50, breaker: 46, balloon: 84, neegy: 48, babycar: 78, toilet: 50,
  pork: 54, skeleton: 52, bones: 38, vaca: 64, yahu: 56, patapim: 82,
  lirili: 82, chimp: 40, bicus: 56, frigo: 58, bombo: 60, // v0.7
  quandale: 54, grimace: 80, // v0.8
  ballerina: 50, fruli: 38, glurbo: 80, bobrini: 52, // v0.16 (Glurbo as tall as Grimace; Fruli a small swarm bird)
  // v0.17 bosses: each about as big as Da Baby Car (106 x 78 px) or a little bigger, measured by visible area (the
  // Catapult is tall for its width: the loaded Glurbo sits on top). The Drill's planted picture: POSE_HEIGHT_BY_KIND.
  blimp: 98, tronco: 99, glurbocat: 112, drill: 86
};
// A dropped Neegy starts this far up (px) and floats down over its landing time.
const DROP_HEIGHT = 95;
// Real flyer art floats this far above its shadow (the placeholder has the shadow built in).
const FLY_HEIGHT = 24;
// Some flyers float higher (the Neegy Balloon drifts well above the building it drops onto).
const FLY_HEIGHT_BY_KIND = { balloon: 80, vaca: 46, bombo: 44, blimp: 80 }; // v0.17: the Brainrot Blimp floats as high as the balloon
// Pictures drawn facing left, by texture key (the rest face right or front). Each pose has its own
// picture, so facing is per picture: enemies always face where they're going.
const FACES_LEFT = new Set([
  'enemy_bomber', 'enemy_shark', 'enemy_balloon', 'enemy_babycar',
  'enemy_shark_attack', 'enemy_shark_death', 'enemy_tank_death', 'enemy_thief_death',
  'enemy_bones', 'enemy_bones_attack',
  'enemy_bicus', 'enemy_frigo', 'enemy_frigo_attack', 'enemy_frigo_death', // v0.7
  'enemy_quandale', 'enemy_quandale_attack', 'enemy_quandale_death', // v0.8 (Grimace's pictures face right / front)
  // v0.16: Fruli and Glurbo face left (Glurbo's death picture lies facing right); Ballerina's attack lunges left, her
  // other pictures face front; Bobrini faces right.
  'enemy_fruli', 'enemy_fruli_attack', 'enemy_fruli_death', 'enemy_glurbo', 'enemy_glurbo_attack', 'enemy_ballerina_attack',
  // v0.17: Da Baby Car's defeated picture and the Glurbo Catapult face left (the Blimp, Tronco and Drill face right).
  'enemy_babycar_death', 'enemy_glurbocat', 'enemy_glurbocat_death'
]);
// Extra poses: enemy_<kind>_attack / enemy_<kind>_death in art-source/enemies/, used when present. v0.6 abilities have
// their own: enemy_pork_call (John Pork on the phone, while he calls) and enemy_skeleton_rage (Rahhh Skeleton's shield
// bash as he summons: it flashes BASH_FLASHES times while the bash lasts).
const ATTACK_POSE_MS = 320;          // the attack picture shows this long after each hit
const BASH_FLASHES = 3;
const POSE_HEIGHT = { walk: 1, attack: 1, call: 1, rage: 1, death: 0.85 }; // share of DISPLAY_HEIGHT (lying down is lower)
// Per-kind overrides of POSE_HEIGHT: Mr. Least is tall and thin standing up but lies stretched out flat, so
// his death picture is drawn lower to stay about as long as he is tall.
// Ballerina Cappuccina's spin picture is mostly coffee haze around a smaller figure: drawn larger so she matches her
// idle picture (v0.16, measured against the cup and figure height).
// v0.17: the bosses' death pictures are drawn as big as their living ones (same canvas scale; measured from the
// originals), not lying lower; Da Baby Car's defeated picture is matched by width (its smoke puff makes it taller).
const POSE_HEIGHT_BY_KIND = {
  thief: { death: 0.68 }, ballerina: { spin: 1.2 },
  babycar: { death: 1.25 }, blimp: { death: 0.99 }, tronco: { death: 1 }, glurbocat: { death: 0.94 },
  drill: { death: 1, planted: 1.16, planted_death: 1.12 }
};
// Ballerina's Pirouette (e.spinT > 0): the picture flips this often (ms) and wobbles in scale; a light foam swirl.
const SPIN_FLIP_MS = 70;
const SPIN_WOBBLE = 0.04;
const SPIN_FOAM = EFFECT_COLORS.spinning; // the effect color Spinning (cream foam)
const DEATH_HOLD_MS = 650;           // the death picture stays this long...
const DEATH_FADE_MS = 450;           // ...then fades out
// Invisible enemies (Mr. Least before he's revealed) are drawn see-through with a faint shimmer.
const HIDDEN_ALPHA = 0.38;
const UNDERGROUND_SEEN_ALPHA = 0.45; // a tunneling Skibidi Toilet seen by a F.L.O.C.K Tower
const HIDDEN_SHIMMER = 0.07;
// Enemies of a wave that has stalled too long (see src/logic/enrage.js) are tinted this red.
const ENRAGED_TINT = 0xff7a6a;
const RESTLESS_TINT = 0xffc2b8; // night attackers (restless nights)
const DASH_TRAIL_MS = 45;       // Quandale's dash leaves an afterimage this often
// v0.17 bosses: a wider health bar; the Glurbo Catapult's ammo count; the recoil squash after a shot; the Skibidi
// Drill's crack line (a trail of the last CRACK_POINTS spots, one every CRACK_STEP tiles) while it drills.
const BOSS_BAR_WIDTH = 60;
const RECOIL_SQUASH = 0.1;
const CRACK_POINTS = 10;
const CRACK_STEP = 0.35;
/** Blend two 0xRRGGBB colors (t 0..1). */
function lerpColor(a, b, t) {
  const ch = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s;
  return ch(16) | ch(8) | ch(0);
}
/** Multiply two 0xRRGGBB colors channel by channel. */
function mulColor(a, b) {
  const ch = (s) => Math.round((((a >> s) & 255) * ((b >> s) & 255)) / 255) << s;
  return ch(16) | ch(8) | ch(0);
}
/**
 * How strong an effect's tint is right now (0..1 of its cap): frozen is solid, short flashes (Bell knockback, heal,
 * shock) fade out with their timers, the rest pulse gently so they read as alive.
 */
function effectStrength(fx, e, t) {
  if (fx === 'frozen') return 1;
  if (fx === 'knockback') return Math.min(1, (e.knockFlashT || 0) / 0.3);
  if (fx === 'heal' && e.healFlashT > 0) return Math.min(1, e.healFlashT / 0.3);
  if (fx === 'shocked') return Math.sin(t * 0.05) > -0.3 ? 1 : 0.4; // a crackling flicker
  return 0.8 + 0.2 * Math.sin(t * 0.01);
}

/** Ids of the enemies caught in an open Sky Net this frame (the nets keep the list; worked out once per frame). */
function nettedIds(scene) {
  const gs = scene.gs, now = scene.time ? scene.time.now : 0;
  if (scene._nettedAt === now && scene._netted) return scene._netted;
  const set = new Set();
  for (const n of (gs && gs.nets) || []) if (!(n.delay > 0)) for (const id of n.caught || []) set.add(id);
  scene._nettedAt = now;
  scene._netted = set;
  return set;
}

// Wall jumpers arc up this high while they're over a wall.
const HOP_HEIGHT = 30;
// Night visibility: a soft warm glow around each enemy, only once it's dark (DARK_AT), fading in from there.
const NIGHT_GLOW_ALPHA = 0.75;
const NIGHT_GLOW_COLOR = 0xffb36b;

export class EnemyView {
  constructor(scene, e) {
    this.scene = scene;
    this.id = e.id;
    this.kind = e.kind;
    this.air = isAirKind(e.kind);
    // Crowd cap: a packed enemy (it stands for several) is drawn a little bigger: +12% per doubling.
    const boost = CONFIG.rules.crowdCap ? CONFIG.rules.crowdCap.maxSizeBoost : 0;
    this.packScale = e.pack > 1 ? 1 + Math.min(boost, 0.12 * Math.log2(e.pack)) : 1;
    const key = enemyKey(e.kind);
    const placeholders = scene.registry.get('placeholderKeys');
    this.realArt = !(placeholders && placeholders.has(key));
    const real = (k) => scene.textures.exists(k) && !(placeholders && placeholders.has(k));
    const pose = (suffix) => (real(`${key}_${suffix}`) ? `${key}_${suffix}` : null);
    this.keys = { walk: key, attack: pose('attack'), death: pose('death'), call: pose('call'), rage: pose('rage'), spin: pose('spin'),
      planted: pose('planted'), planted_death: pose('planted_death') }; // (the Skibidi Drill planted, v0.17)
    const cfg = CONFIG.enemies[e.kind];
    this.boss = !!cfg.boss;
    // v0.17: a boss faces the way it came in (bossOnSpawn sets e.faceLeft from its side of the screen) for good.
    this.fixedFacing = this.boss && e.faceLeft !== undefined;
    this.pose = 'walk';
    this.attackUntil = 0;
    this.movingLeft = this.fixedFacing ? !!e.faceLeft : false;
    this.sprite = scene.add.image(0, 0, key).setOrigin(0.5, 1);
    if (this.realArt) {
      this.sprite.setScale(this.poseHeight('walk') / this.sprite.frame.height);
      if (this.fixedFacing) this.applyFacing();
      if (this.air) this.shadow = scene.add.ellipse(0, 0, this.sprite.displayWidth * 0.7, 10, 0x000000, 0.35);
    }
    this.lift = this.realArt && this.air ? (FLY_HEIGHT_BY_KIND[e.kind] ?? FLY_HEIGHT) : 0;
    // Level badge on the left end, like buildings', in a dark enemy red (enemyLevel: how tough it is).
    this.hpBar = new HealthBar(scene, { width: this.boss ? BOSS_BAR_WIDTH : 40, height: 10, depth: 5000, color: HP_TEAM.enemy, badge: true, badgeColor: ENEMY_BADGE });
    this.eye = scene.add.image(0, 0, TEX.markEye).setDepth(5001).setVisible(false); // F.L.O.C.K mark
    // Skibidi Toilet: a moving dirt mound while it tunnels (the Skibidi Drill: a crack line behind it instead).
    this.mound = cfg.burrows ? scene.add.graphics().setVisible(false) : null;
    this.crack = cfg.drills ? [] : null;
    // Glurbo Catapult: how many Glurbos it still carries, under its health bar.
    if (cfg.ammo) {
      this.ammoIcon = scene.add.image(0, 0, enemyKey('glurbo')).setDepth(5000).setVisible(false);
      this.ammoIcon.setScale(22 / this.ammoIcon.frame.height);
      this.ammoText = scene.add.text(0, 0, '', { fontFamily: 'Arial Black, Arial', fontSize: '17px', color: '#ffffff', stroke: '#3a1d4f', strokeThickness: 5 })
        .setOrigin(0, 0.5).setDepth(5000).setVisible(false);
    }
    this.glow = scene.add.image(0, 0, TEX.light).setBlendMode('SCREEN').setTint(NIGHT_GLOW_COLOR).setVisible(false);
    this.phase = Math.random() * Math.PI * 2; // so swarms don't bob in sync
    this.flashUntil = 0;
    this.lastX = null;
    this.hop = 0; // current hop height (eases up over a wall, back down after)
    this.alpha = e.hidden ? HIDDEN_ALPHA : 1; // eases to full when revealed
    this.sync(e, 0);
  }

  /**
   * A summoned Skeleton climbing out of the ground (e.rising while e.landing counts down): only the part of the
   * picture above the ground shows, growing from nothing to all of it. Returns how far down (px) to draw the sprite
   * so that part stands on the ground.
   */
  riseCrop(e) {
    const s = this.sprite, f = s.frame;
    if (!(e.landing > 0)) { this.rose = true; s.setCrop(); return 0; }
    const total = CONFIG.enemies.skeleton.summon.riseSeconds;
    const shown = Math.min(1, Math.max(0.05, 1 - e.landing / total));
    s.setCrop(0, 0, f.width, f.height * shown);
    return s.displayHeight * (1 - shown);
  }

  sync(e, time) {
    const s = gridToScreen(e.x, e.y);
    const bob = this.air ? Math.sin(time * 0.004 + this.phase) * 2 : -Math.abs(Math.sin(time * 0.012 + this.phase)) * 2;
    this.hop += ((e.overWall ? HOP_HEIGHT : 0) - this.hop) * 0.3;
    // A dropped Neegy floating down; a summoned Skeleton climbing out of the ground instead (riseCrop below).
    // (A Glurbo dazed after being thrown stands where it landed: e.dazed, no drop.)
    const fall = e.landing > 0 && !e.rising && !e.dazed ? (e.landing / LANDING_SECONDS) * DROP_HEIGHT : 0;
    const sink = this.sink = e.rising && !this.rose ? this.riseCrop(e) : 0;
    // Firework Grounding Burst: a flyer knocked down drops to the ground (and floats back up after).
    this.groundedLift = this.groundedLift ?? 0;
    this.groundedLift += ((e.grounded > 0 ? this.lift : 0) - this.groundedLift) * 0.25;
    this.sprite.setPosition(s.x, s.y + bob - this.lift + this.groundedLift - this.hop - fall + sink);
    // Ground enemies use the shared draw-order rule so they never vanish behind a building they're in front of.
    const depth = this.air ? e.x + e.y + 1000 : groundDepth(this.scene.gs ? this.scene.gs.buildings : [], e.x, e.y);
    this.sprite.setDepth(depth);
    // Tunneling: unseen it's just a dirt mound; seen by a F.L.O.C.K, a faint shape under the dirt.
    const tunneling = !!e.underground && e.alive;
    const wantAlpha = tunneling ? (e.flockSeen ? UNDERGROUND_SEEN_ALPHA : 0)
      : e.hidden ? HIDDEN_ALPHA + Math.sin(time * 0.006 + this.phase) * HIDDEN_SHIMMER : 1;
    if (this.crack) this.drawCrack(e, tunneling, depth, time);
    else if (this.mound) {
      this.mound.setVisible(tunneling);
      if (tunneling) {
        const wob = Math.sin(time * 0.02 + this.phase) * 1.5;
        this.mound.clear().setDepth(depth - 0.2);
        this.mound.fillStyle(0x000000, 0.25).fillEllipse(s.x, s.y + 2, 30, 10);
        this.mound.fillStyle(0x6b4a2b, 1).fillEllipse(s.x, s.y, 26, 10);
        this.mound.fillStyle(0x8f673d, 1).fillEllipse(s.x - 3 + wob, s.y - 3, 15, 7);
        this.mound.fillStyle(0xa98250, 1).fillCircle(s.x + 6 - wob, s.y - 4, 2.5).fillCircle(s.x - 8 + wob, s.y - 1, 2);
      }
    }
    this.alpha += (wantAlpha - this.alpha) * 0.2;
    this.sprite.setAlpha(this.alpha);
    if (this.shadow) this.shadow.setPosition(s.x, s.y).setDepth(depth - 0.5);
    // Pose: John Pork on the phone while he calls; Rahhh Skeleton's summoning bash flashing between his rage picture
    // and his stance; the attack picture right after a hit (or while Brr Brr Patapim stomps); otherwise walking.
    let pose = this.keys.attack && (time < this.attackUntil || e.stompT > 0) ? 'attack' : 'walk';
    if (this.keys.attack && e.dashT > 0 && e.alive) pose = 'attack'; // Quandale's dash: his punching picture
    if (this.keys.call && e.callT > 0 && e.alive) pose = 'call';
    if (this.keys.rage && e.bashT > 0 && e.alive) {
      const total = CONFIG.enemies[e.kind].summon?.poseSeconds || 0.8;
      const step = Math.floor(((total - e.bashT) / total) * BASH_FLASHES * 2); // rage, stance, rage, stance, rage, stance
      pose = step % 2 === 0 ? 'rage' : 'walk';
    }
    const spinning = e.spinT > 0 && e.alive; // Ballerina's Pirouette (v0.16)
    if (this.keys.spin && spinning) pose = 'spin';
    if (this.keys.planted && e.planted) pose = 'planted'; // the Skibidi Drill planted (v0.17)
    if (pose !== this.pose) this.setPose(pose);
    // Face the direction of travel (a boss keeps the facing it came in with).
    if (this.realArt && !this.fixedFacing && this.lastX !== null && Math.abs(s.x - this.lastX) > 0.05) {
      this.movingLeft = s.x < this.lastX;
      this.applyFacing();
    }
    this.lastX = s.x;
    if (this.pose === 'spin') {
      this.sprite.setFlipX(Math.floor(time / SPIN_FLIP_MS) % 2 === 0);
      this.sprite.setScale((this.poseHeight('spin') / this.sprite.frame.height) * (1 + SPIN_WOBBLE * Math.sin(time * 0.03 + this.phase)));
    }
    this.drawSwirl(spinning, s, depth, time);
    if (this.realArt && this.boss) {
      // v0.17: a quick squash after each boss shot (scale only: it stays where it is).
      const base = this.poseHeight(this.pose) / this.sprite.frame.height, k = Math.min(1, (e.recoilT || 0) / 0.3);
      this.sprite.setScale(base * (1 + RECOIL_SQUASH * 0.6 * k), base * (1 - RECOIL_SQUASH * k));
    }
    if (e.dashT > 0 && e.alive && !isLowQuality()) this.dashTrail(time);
    // Armored (Bri Bri Bicus Dicus): its bar shows from the start, with the armor bar and shield while it holds.
    const armor = e.maxArmor ? e.armor / e.maxArmor : null;
    this.hpBar.draw(s.x, s.y - this.lift - this.sprite.displayHeight - 10, e.hp / e.maxHp, (e.hit || armor > 0) && e.alive && !(tunneling && !e.flockSeen), enemyLevel(e), armor);
    // Marked by a F.L.O.C.K Tower: an eye floats over its head (above the HP bar once it shows).
    const marked = (e.markBonus || 0) > 0 && e.alive;
    this.eye.setVisible(marked);
    if (marked) this.eye.setPosition(s.x, s.y - this.lift - this.sprite.displayHeight - (e.hit ? 26 : 12) + Math.sin(time * 0.006 + this.phase) * 1.5);
    this.drawAmmo(e, s, time);
    this.drawDazed(e, s, depth, time);
    this.drawPin(e, s, depth);
    this.drawVuln(e, s, depth, time);
    this.drawKnock(e, s, depth);
    if (this.flashUntil && time > this.flashUntil) this.flashUntil = 0;
    if (!this.flashUntil) {
      // Moonlit at night. Effects (v0.16.0, src/effectColors.js): one color per effect, the highest in priority
      // shows, blended at most 55% toward it (frozen 70%). With none, a stalled wave's enraged enemies glow angry red.
      const base = this.scene.ambientTint ?? 0xffffff;
      const fx = topEffect(enemyEffects(e, { netted: nettedIds(this.scene).has(e.id) }));
      if (fx) this.sprite.setTint(effectTint(fx, { ambient: base, strength: effectStrength(fx, e, time + this.phase * 300) }));
      else {
        const w = this.scene.gs && this.scene.gs.wave;
        // Enraged (a stalled wave): angry red. Restless (attacking at night): a lighter red flush.
        this.sprite.setTint(w && w.enraged ? mulColor(base, ENRAGED_TINT) : w && w.restless ? mulColor(base, RESTLESS_TINT) : base);
      }
    }
    const dark = darkness(this.scene.night || 0); // 0 until it's dark enough, then up to 1
    const night = dark;
    const gooOn = e.gooT > 0 && e.alive && !isLowQuality(); // enraged by goo: a purple glow too (the night glow's picture)
    const glowOn = (dark > 0.01 || gooOn) && !isLowQuality(); // (low graphics quality: no glows, one sprite less per enemy)
    this.glow.setVisible(glowOn);
    if (glowOn) {
      const w = Math.max(48, this.sprite.displayWidth * 1.5);
      const cy = this.air ? s.y - this.lift - this.sprite.displayHeight * 0.4 : s.y - 4;
      this.glow.setPosition(s.x, cy).setDisplaySize(w, this.air ? w * 0.8 : w * 0.55)
        .setAlpha(gooOn ? (0.55 + 0.25 * Math.sin(time * 0.012 + this.phase)) * this.alpha : night * NIGHT_GLOW_ALPHA * this.alpha).setDepth(depth - 0.3)
        .setTint(gooOn ? EFFECT_COLORS.goo : NIGHT_GLOW_COLOR);
    }
  }

  /**
   * Ballerina's Pirouette: a light cream-foam swirl around her while she spins: two ellipse rings turning opposite ways
   * (open arcs, so the turning shows) and a few foam puffs drifting round and up. Kept light: the spin picture already
   * has its coffee haze.
   */
  drawSwirl(on, s, depth, time) {
    if (!on || isLowQuality()) { if (this.swirl) this.swirl.setVisible(false); return; }
    if (!this.swirl) this.swirl = this.scene.add.graphics();
    const g = this.swirl.setVisible(true).setDepth(depth + 0.1).setAlpha(this.alpha);
    g.clear();
    const h = (DISPLAY_HEIGHT[this.kind] || 40) * this.packScale, rx = h * 0.42, ry = h * 0.14;
    const ring = (cy, a0, alpha) => {
      const pts = [];
      for (let i = 0; i <= 18; i++) { const a = a0 + (i / 18) * Math.PI * 1.4; pts.push({ x: s.x + Math.cos(a) * rx, y: cy + Math.sin(a) * ry }); }
      g.lineStyle(2, SPIN_FOAM, alpha).strokePoints(pts);
    };
    ring(s.y - h * 0.12, time * 0.012 + this.phase, 0.55);
    ring(s.y - h * 0.5, -time * 0.015 + this.phase, 0.4);
    for (let i = 0; i < 4; i++) {
      const a = time * 0.01 + this.phase + (i * Math.PI) / 2, rise = ((time * 0.0006 + i * 0.25) % 1);
      g.fillStyle(SPIN_FOAM, 0.5 * (1 - rise)).fillCircle(s.x + Math.cos(a) * rx * 0.9, s.y - h * (0.1 + rise * 0.7) + Math.sin(a) * ry, 2.5);
    }
  }

  /** Quandale's dash: a fading, stretched afterimage of him left behind every few ms (not in low quality). */
  dashTrail(time) {
    if (time < (this.nextTrail || 0)) return;
    this.nextTrail = time + DASH_TRAIL_MS;
    const s = this.sprite;
    const img = this.scene.add.image(s.x, s.y, s.texture.key).setOrigin(0.5, 1).setScale(s.scaleX, s.scaleY)
      .setFlipX(s.flipX).setDepth(s.depth - 0.1).setTint(0xcfe6ff).setAlpha(0.45);
    this.scene.tweens.add({ targets: img, alpha: 0, duration: 260, onComplete: () => img.destroy() });
  }

  poseHeight(pose) {
    const share = (POSE_HEIGHT_BY_KIND[this.kind] && POSE_HEIGHT_BY_KIND[this.kind][pose]) ?? POSE_HEIGHT[pose];
    return (DISPLAY_HEIGHT[this.kind] || 40) * share * this.packScale;
  }

  setPose(pose) {
    const key = this.keys[pose];
    if (!key || !this.realArt) return;
    this.pose = pose;
    this.sprite.setTexture(key);
    this.sprite.setScale(this.poseHeight(pose) / this.sprite.frame.height);
    this.applyFacing();
  }

  /** Flip the current picture so it faces the way the enemy last moved. */
  applyFacing() {
    if (!this.realArt) return;
    const artFacesLeft = FACES_LEFT.has(this.sprite.texture.key);
    this.sprite.setFlipX(artFacesLeft ? !this.movingLeft : this.movingLeft);
  }

  /** It just hit something: show the attack picture for a moment. */
  attackPose(time) {
    if (this.keys.attack) this.attackUntil = time + ATTACK_POSE_MS;
  }

  /**
   * It died: leave its death picture where it fell (the view itself is about to be removed). It pops
   * in, holds, then fades and sinks a little.
   */
  spawnCorpse() {
    const planted = this.pose === 'planted' && this.keys.planted_death; // a planted Skibidi Drill collapses (v0.17)
    const key = planted ? this.keys.planted_death : this.keys.death;
    if (!key || !this.realArt) return;
    const scene = this.scene;
    // (On the ground, even mid-rise. v0.16 fix: this comment used to swallow the origin and depth, so every death
    // picture since v0.6.1 was centered on the feet at depth 0.)
    const img = scene.add.image(this.sprite.x, this.sprite.y + this.hop - (this.sink || 0), key).setOrigin(0.5, 1).setDepth(this.sprite.depth);
    const scale = this.poseHeight(planted ? 'planted_death' : 'death') / img.frame.height;
    if (CONFIG.enemies[this.kind].fliesToHall) {
      // The Brainrot Blimp's wreck falls out of the sky onto the ground where it crashed (v0.17).
      img.setFlipX(FACES_LEFT.has(key) ? !this.movingLeft : this.movingLeft).setTint(scene.ambientTint ?? 0xffffff).setScale(scale);
      scene.tweens.chain({
        targets: img,
        tweens: [
          { y: img.y + this.lift - this.groundedLift, duration: 320, ease: 'Quad.easeIn' },
          { alpha: 0, y: img.y + this.lift - this.groundedLift + 5, delay: DEATH_HOLD_MS + 400, duration: DEATH_FADE_MS, ease: 'Quad.easeIn' }
        ],
        onComplete: () => img.destroy()
      });
      return;
    }
    const artFacesLeft = FACES_LEFT.has(key);
    img.setFlipX(artFacesLeft ? !this.movingLeft : this.movingLeft).setTint(scene.ambientTint ?? 0xffffff).setScale(scale * 1.1).setAlpha(this.alpha);
    scene.tweens.chain({
      targets: img,
      tweens: [
        { scale, duration: 140, ease: 'Back.easeOut' },
        { alpha: 0, y: img.y + 5, delay: DEATH_HOLD_MS, duration: DEATH_FADE_MS, ease: 'Quad.easeIn' }
      ],
      onComplete: () => img.destroy()
    });
  }

  flash(time) {
    this.sprite.setTintFill(0xffffff);
    this.flashUntil = time + 80;
  }

  /**
   * The Skibidi Drill drilling (v0.17): a jagged crack in the ground along the way it came, with dirt kicking up at its
   * head; the drill itself shows faintly only while a F.L.O.C.K Tower sees it (as a tunneling Toilet).
   */
  drawCrack(e, tunneling, depth, time) {
    if (!tunneling) { this.mound.setVisible(false); this.crack.length = 0; return; }
    const last = this.crack[this.crack.length - 1];
    if (!last || Math.hypot(e.x - last.x, e.y - last.y) >= CRACK_STEP) {
      this.crack.push({ x: e.x, y: e.y, j: (Math.random() - 0.5) * 6 });
      if (this.crack.length > CRACK_POINTS) this.crack.shift();
    }
    const g = this.mound.setVisible(true).clear().setDepth(depth - 0.2);
    const pts = this.crack.map((p) => { const s = gridToScreen(p.x, p.y); return { x: s.x + p.j, y: s.y + p.j * 0.4 }; });
    const head = gridToScreen(e.x, e.y);
    pts.push({ x: head.x, y: head.y });
    for (let i = 1; i < pts.length; i++) {
      const a = (i / pts.length) * 0.9; // older cracks fade out
      g.lineStyle(9, 0x3a2414, a * 0.5).lineBetween(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y);
      g.lineStyle(3.5, 0x1a0f08, a).lineBetween(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y);
    }
    const wob = Math.sin(time * 0.03 + this.phase) * 2;
    g.fillStyle(0x6b4a2b, 1).fillEllipse(head.x, head.y, 34, 13);
    g.fillStyle(0xa98250, 1).fillCircle(head.x + 6 - wob, head.y - 5 + wob * 0.5, 2.5).fillCircle(head.x - 7 + wob, head.y - 3, 2).fillCircle(head.x + wob, head.y - 8, 1.8);
  }

  /** The Glurbo Catapult's ammo: a small Glurbo and "x4" under its health bar (gone once it has none left). */
  drawAmmo(e, s, time) {
    if (!this.ammoText) return;
    const on = e.alive && e.ammo > 0;
    this.ammoIcon.setVisible(on);
    this.ammoText.setVisible(on);
    if (!on) return;
    const y = s.y + 12; // (on the ground under it: the health bar and F.L.O.C.K eye are overhead)
    this.ammoIcon.setPosition(s.x - 13, y).setFlipX(true);
    this.ammoText.setText(`x${e.ammo}`).setPosition(s.x - 1, y + 1);
  }

  /**
   * Dazed (v0.17): a Glurbo that was just thrown, or a Skibidi Drill forced up by the Village Bell: little stars
   * circling its head until it comes to.
   */
  drawDazed(e, s, depth, time) {
    const on = e.alive && ((e.dazed && e.landing > 0) || e.phase === 'dazed');
    if (!on || isLowQuality()) { if (this.dazeGfx) this.dazeGfx.setVisible(false); return; }
    if (!this.dazeGfx) this.dazeGfx = this.scene.add.graphics();
    const g = this.dazeGfx.setVisible(true).setDepth(depth + 0.3).clear();
    const cy = s.y - this.lift - this.sprite.displayHeight * 0.92, rx = Math.max(12, this.sprite.displayWidth * 0.3);
    for (let i = 0; i < 3; i++) {
      const a = time * 0.008 + (i * Math.PI * 2) / 3;
      const x = s.x + Math.cos(a) * rx, y = cy + Math.sin(a) * rx * 0.3, r = 4;
      g.fillStyle(0xffe066, 1).fillTriangle(x, y - r, x - r * 0.9, y + r * 0.6, x + r * 0.9, y + r * 0.6)
        .fillTriangle(x, y + r, x - r * 0.9, y - r * 0.6, x + r * 0.9, y - r * 0.6);
    }
  }

  /**
   * Pinned by a Locklair Citadel's Ballista Bolt: a big bolt stuck through it at an angle and a ring on the ground (or
   * under a flyer's body), fading as the pin runs out.
   */
  drawPin(e, s, depth) {
    const on = e.pinT > 0 && e.alive;
    if (!on) { if (this.pinGfx) this.pinGfx.setVisible(false); return; }
    if (!this.pinGfx) this.pinGfx = this.scene.add.graphics();
    const g = this.pinGfx.setVisible(true).setDepth(depth + 0.2).setAlpha(Math.min(1, e.pinT / 0.3));
    g.clear();
    const body = s.y - this.lift - this.sprite.displayHeight * 0.45, r = Math.max(10, this.sprite.displayWidth * 0.32);
    g.lineStyle(2, EFFECT_COLORS.pinned, 0.9).strokeEllipse(s.x, s.y - this.lift + 2, r * 2.2, r * 0.9); // pinned: steel grey
    // The bolt: from upper left through the body, its steel head poking out low right.
    const x0 = s.x - r * 1.3, y0 = body - r * 1.1, x1 = s.x + r * 0.9, y1 = body + r * 0.7;
    g.lineStyle(5, 0x3a2412, 1).lineBetween(x0, y0, x1, y1);
    g.lineStyle(3, 0xb07a3c, 1).lineBetween(x0, y0, x1, y1);
    const a = Math.atan2(y1 - y0, x1 - x0), hx = x1 + Math.cos(a) * 7, hy = y1 + Math.sin(a) * 7;
    g.fillStyle(0xdfe6ee, 1).fillTriangle(hx, hy, x1 + Math.cos(a + 2.4) * 6, y1 + Math.sin(a + 2.4) * 6, x1 + Math.cos(a - 2.4) * 6, y1 + Math.sin(a - 2.4) * 6);
    g.fillStyle(0xd23c3c, 1).fillTriangle(x0, y0, x0 - Math.cos(a - 0.5) * 9, y0 - Math.sin(a - 0.5) * 9, x0 - Math.cos(a + 0.5) * 9, y0 - Math.sin(a + 0.5) * 9);
  }

  /**
   * Vulnerable (Hex, Spotlight, Tenderizer, net / freeze vulnerability): a crimson outline ring at its feet (under a
   * flyer's body), pulsing, while it takes extra damage. (A ring, not a tint, so it adds to whatever color it shows.)
   */
  drawVuln(e, s, depth, time) {
    const on = e.vulnTimer > 0 && (e.vuln || 0) > 0 && e.alive && !e.underground;
    if (!on) { if (this.vulnGfx) this.vulnGfx.setVisible(false); return; }
    if (!this.vulnGfx) this.vulnGfx = this.scene.add.graphics();
    const g = this.vulnGfx.setVisible(true).setDepth(depth - 0.4).setAlpha(Math.min(1, e.vulnTimer / 0.3) * this.alpha);
    const r = Math.max(12, this.sprite.displayWidth * 0.42), k = 0.5 + 0.5 * Math.sin(time * 0.012 + this.phase);
    g.clear();
    g.lineStyle(4, 0x000000, 0.3).strokeEllipse(s.x, s.y - this.lift + 2, r * 2.2, r * 0.95);
    g.lineStyle(2.5, EFFECT_COLORS.vulnerable, 0.75 + 0.25 * k).strokeEllipse(s.x, s.y - this.lift + 2, r * 2.2, r * 0.95);
  }

  /** Pushed back by the Village Bell's pulse (v0.16, knockFlashT): a bronze ring widening around its feet as it fades. */
  drawKnock(e, s, depth) {
    const on = e.knockFlashT > 0 && e.alive;
    if (!on) { if (this.knockGfx) this.knockGfx.setVisible(false); return; }
    if (!this.knockGfx) this.knockGfx = this.scene.add.graphics();
    const k = Math.min(1, e.knockFlashT / 0.3), r = Math.max(12, this.sprite.displayWidth * 0.4) * (1.5 - 0.5 * k);
    const g = this.knockGfx.setVisible(true).setDepth(depth + 0.2).setAlpha(k);
    g.clear();
    g.lineStyle(4, 0x5a3412, 0.6).strokeEllipse(s.x, s.y - this.lift + 2, r * 2.2, r * 0.95);
    g.lineStyle(2.5, EFFECT_COLORS.knockback, 1).strokeEllipse(s.x, s.y - this.lift + 2, r * 2.2, r * 0.95);
  }

  destroy() {
    if (this.vulnGfx) this.vulnGfx.destroy();
    if (this.knockGfx) this.knockGfx.destroy();
    if (this.pinGfx) this.pinGfx.destroy();
    if (this.swirl) this.swirl.destroy();
    if (this.dazeGfx) this.dazeGfx.destroy();
    if (this.ammoIcon) { this.ammoIcon.destroy(); this.ammoText.destroy(); }
    this.sprite.destroy();
    if (this.shadow) this.shadow.destroy();
    this.glow.destroy();
    this.eye.destroy();
    if (this.mound) this.mound.destroy();
    this.hpBar.destroy();
  }
}
