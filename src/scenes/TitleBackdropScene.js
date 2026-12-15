// The animated title / loading backdrop: a layered scene drawn behind the loading bar (BootScene), the login
// screen, the title menu and How to Play. It's its own scene, listed right after PreloadScene in main.js, so it
// draws under every screen that shows it and keeps running (no restart, no second logo drop) as they change.
// PreloadScene loads TITLE_ART_KEYS before anything else, so the whole picture is up while the game loads.
// It stops itself as soon as the game (GameScene) starts.
// v0.21: two modes, 'loading' and 'menu' (setBackdropMode): where the logo sits, and Brady's cover art once it exists.
// While the game loads, the mortar sits loaded and idle (it used to fire every few seconds, which on a slow phone
// meant several shots before anything was ready). When loading finishes (BootScene emits LOADED_EVENT and sets the
// registry flag LOADED_FLAG), it fires its one shot and he stays hovering, arms out, at the top of his arc; the
// title menu keeps that picture.
//
// Layout follows unused-assets/public/assets/images/ui/ui_title_background.png (a layout reference only; never shown):
// logo top center; the wizard, archer and a worker gnome at the left with the mortar in front of them; the enemies grouped at
// the right facing left; the crocodile plane and the balloon up top, La Vaca Saturno hovering over the heroes left of
// the logo (as the mortar's man hovers over the enemies right of it); the bottom center kept clear for the bar
// and tips. Draw order (back to front) is DEPTH below. Design size 1280x720.
import { playClick, playSfxClip } from '../audio.js';
import { buildingName } from '../logic/buildings.js';
import Phaser from 'phaser';
import { isLowQuality, onQualityChange } from '../quality.js';
import { CONFIG } from '../config.js';
import { textStyle } from '../theme.js';
import { drawHudPill } from '../objects/uiDraw.js';
import { FACES_LEFT } from '../objects/EnemyView.js';
import { enemyKey } from '../assetKeys.js';
import { IMAGE_FILES } from '../assetManifest.js';
import { heroByKind } from '../heroList.js';
import { plazaHeroes, metEnemies, nextEnemy, paradeGroup, paradeSpots, enemyTapSound, heroTapSound, tapVolume, CAST_TAP_SFX, ENEMY_TAP_DEFAULT } from '../logic/plazaCast.js';

// ---------- art (texture keys; all loaded by PreloadScene) ----------
// The loading screen's key art (v0.22.4, Brady): the original and three alternates (a sunset battle, a night village, a dawn).
// One is picked at random each time the page loads (a restart of the game; the menu keeps it) from the ones the manifest
// has, and only that one is loaded (PreloadScene), so an alternate costs nothing until it's picked.
export const SPLASH_KEYS = ['title_splash', 'title_splash_alt1', 'title_splash_night', 'title_splash_dawn'];
export const pickSplash = (random = Math.random) => {
  const have = SPLASH_KEYS.filter((k) => IMAGE_FILES.some((f) => f.key === k));
  return have.length ? have[Math.floor(random() * have.length)] : SPLASH_KEYS[0];
};
const SPLASH = pickSplash();

const ART = {
  bg: 'title_bg',                  // painted landscape with no characters
  logo: 'title_logo',
  wizard: 'title_wizard',          // Gandolf, staff raised
  archer: 'title_archer',          // aiming right
  gnome: 'villager_gnome',         // the in-game worker gnome (drawn facing right)
  mortarIdle: 'bld_mortar_lv4_r',  // the in-game Level 4 mortar (right-facing), loaded with the man in the barrel
  mortarFire: 'title_mortar_fire', // the same mortar firing
  flyer: 'title_flyer',            // the man shot out of the mortar
  flyerPose: 'title_flyer_pose',   // ...arms out, hovering at the top of his last arc once loading is done
  bomber: 'enemy_bomber',          // crocodile plane
  balloon: 'enemy_balloon',
  vaca: 'enemy_vaca',              // La Vaca Saturno (v0.6), flying over the heroes
  splash: SPLASH,                  // v0.20.x: the loading screen's key art (Brady's), over the scene while it loads (v0.22.4: one of four at random)
  hub: 'menu_hub'                  // v0.20.x: the main menu's village plaza (Brady's), over the scene on the menu
};
/** Every texture the backdrop shows; PreloadScene loads these before the loading screen appears. */
export const TITLE_ART_KEYS = [
  ...Object.values(ART), // (title_splash and menu_hub load only once they exist: PreloadScene loads what the manifest has)
  'enemy_grunt', 'enemy_tank', 'enemy_shark', 'enemy_toilet', 'enemy_thief', 'enemy_breaker',
  'enemy_patapim', 'enemy_pork', 'enemy_skeleton' // v0.6: Brr Brr Patapim, John Pork, Rahhh Skeleton
];
// Effect textures drawn at runtime (no files).
const FX_DOT = 'title_fx_dot';           // soft white dot: embers, sparks, smoke, dust, glows
const FX_VIGNETTE = 'title_fx_vignette'; // dark edges

const W = 1280, H = 720;
/** Game event BootScene emits (and registry flag it sets) when all the game's assets have loaded. */
export const LOADED_EVENT = 'ibtd-assets-loaded';
export const LOADED_FLAG = 'assetsLoaded';

// ---------- draw order (back to front); the loading bar and tips draw above all of it ----------
const DEPTH = { bg: 0, flyers: 10, enemies: 20, heroes: 30, mortar: 40, flyer: 45, particles: 50, cover: 52, cast: 53, plazaBg: 25, vignette: 55, logo: 60 };

// ---------- modes (v0.21, Brady: a Clash-style loading screen and a Bloons-style menu hub) ----------
// 'loading' (BootScene, AuthScene connecting): the logo small at the top left, over the animated scene, or under
// Brady's key art (title_splash) once it exists, slowly zooming. 'menu' (TitleScene, the login form, How to Play): the
// logo smaller at the top center, and the live plaza: Brady's empty plaza (menu_hub; until it exists the title's own
// painted landscape, title_bg) with your heroes on the left, a parade of the enemies you've met on the right and the
// next one to meet as a dark silhouette (logic/plazaCast.js; TitleScene says who with setBackdropCast). Tap anyone:
// their name, and a hop. setBackdropMode switches; mode and cast are kept in the registry for a backdrop started later.
const MODE_KEY = 'titleBackdropMode';
const CAST_KEY = 'titleBackdropCast';
const LOGO_SPOT = { loading: { x: 196, y: 98, w: 330 }, menu: { x: 640, y: 82, w: 280 } };
const COVER_FADE_MS = 450;
const SPLASH_ZOOM = { to: 1.06, ms: 20000 };       // the key art's slow push in (yoyo)
// The plaza (feet at x, y; h px tall), placed around the menu's buttons: heroes left of PLAY, the parade right of it.
// The title's own cast stays on the menu (Brady): Gandolf, the archer, the Blade Gnome and the Litman mortar keep their
// spots on the left, above the plaza picture (DEPTH.plazaBg sits under them and over the lineup of enemies). Your
// heroes stand in the middle distance, one per unlocked hero in HEROES order (with all four: the Brisket King, the
// Hatsune Queen, the Locklair Mage's statue, Captain Case-O). A 5th hero needs a spot added here.
// The King and Queen stand on top of the low stone wall in front of the Village Hall; the Locklair statue (grey stone,
// lost against the Hall) stands on the path right of the Shake Collector, leaving it in view (v0.21.5); Case-O hovers over the
// wall in front of the Hall, right of the archer's arrow.
const HERO_SPOTS = [
  { x: 672, y: 450, h: 156 }, { x: 762, y: 448, h: 146 }, { x: 974, y: 470, h: 172 }, { x: 586, y: 448, h: 140 }
];
const HERO_STATUE_SCALE = 0.9;                     // a hero with no standing picture shows its altar (the Locklair Mage's statue)
const PARADE_SLOTS = [{ x: 1012, y: 652 }, { x: 1088, y: 620 }, { x: 1162, y: 660 }, { x: 1238, y: 626 }]; // walkers, on menu_hub's dirt path below the Bitcoin rubble
// Flyers hover in a row above the walkers' heads (v0.21.5, Brady), every other one `lift` higher, at most maxW wide
// (v0.21.6: three in the row hid each other, and the plane reached the Locklair statue).
const PARADE_AIR = { x0: 1112, x1: 1232, y: 414, lift: 58, maxW: 160 };
const PARADE = { h: 186, bossH: 212, airH: 120, maxW: 210, everyMs: 16000, inMs: 1900, outMs: 1700, staggerMs: 170, offPx: 560, stepPx: 7, stepMs: 190 };
const TEASER = { x: 1056, y: 452, h: 80, alpha: 0.85 }; // the next enemy, far off between your heroes and the parade
const TAG_MS = 1800;
const LUNGE = { everyMs: [2600, 4200], px: 12, deg: 3, ms: 130 }; // the heroes' idle strike
const HERO_HOVER = { lift: 78, bobPx: 8, bobMs: 1500, shadowW: 70, shadowH: 16 }; // a hero that floats (HEROES `hovers`: Captain Case-O)
const HOP = { px: 26, ms: 180 };
// Spam guard for tap sounds (v0.21.5, Brady): a character stays quiet until its last sound has finished (at least
// minMs), taps closer than gapMs are ignored, and at most maxAtOnce tap sounds play together.
// v0.21.6 (Brady): no tap sound plays longer than maxSeconds (it fades out over fadeMs).
const TAP = { gapMs: 250, minMs: 400, maxAtOnce: 2, maxSeconds: 4, fadeMs: 300 }; // (v0.22.2: 4 s, was 3)

// ---------- background ----------
const BG_DRIFT_PX = 10;            // slow sideways drift, each way
const BG_DRIFT_MS = 9000;          // one way (yoyo)
const BG_OVERSCAN = 1.04;          // scaled up past the screen so drift and camera shake never show an edge

// ---------- logo ----------
const LOGO_DROP_FROM_Y = -220;   // (where it lands: LOGO_SPOT, by mode)
const LOGO_DROP_DELAY_MS = 250, LOGO_DROP_MS = 1300;
const LOGO_PULSE = 1.03, LOGO_PULSE_MS = 1500;

// ---------- heroes (left; x, y = feet, h = height on screen) ----------
// v0.21: placed for the menu picture (menu_hub), the only place they show now that title_splash covers the loading
// screen, feet on its ground (v0.21.2): Gandolf on the mossy stone block, the archer on the end of the low wall, the
// mortar on the lower-left ledge right of the button column, the gnome on a stair step beside it.
const WIZARD = { x: 280, y: 514, h: 236 };
const ARCHER = { x: 420, y: 458, h: 204 };
// The worker gnome (his default picture), in the foreground at the mortar's side, as if he loads it.
const GNOME = { x: 238, y: 616, h: 150 }; // on the third stone step's tread
// The wizard's staff orb, as a share of his picture (0..1 from its left / top edge).
const WIZARD_ORB = { u: 0.315, v: 0.095 };
const ORB_GLOW_COLOR = 0xb45cff;
const ORB_GLOW_SIZE = 70;          // px
const ORB_PULSE_MS = 900;
// v0.22 (Brady): a hero statue's staff gem glows and sparkles on the menu like Gandolf's orb: its place as a share of the
// picture (u from its left, v from its top), its color, and the glow's size as a share of Gandolf's.
const STATUE_GEMS = { bld_mageAltar_lv1: { u: 0.725, v: 0.08, color: 0xc06bff, size: 0.75 } }; // the Locklair Mage's purple crystal

// ---------- enemies (right, facing left; x, y = feet, h = height on screen) ----------
// One big overlapping group in the foreground, all standing on the ground line near the bottom, kept right of
// the title menu's Start Game button (x < 820 above y 540). Each has its own layer (`depth`, 0..1, lower = further
// back; without one, taller = further back) so everyone stays visible. flip: the picture faces right, so it's mirrored
// to face the heroes. v0.6 added Brr Brr Patapim, Rahhh Skeleton and John Pork and moved the rest to make room;
// v0.6.1 took the gold Neegy out.
const ENEMIES = [
  { key: 'enemy_patapim', x: 985, y: 606, h: 330, flip: true, depth: 0.1 },  // Brr Brr Patapim (v0.6): the tree giant, at the very back
  { key: 'enemy_tank', x: 1150, y: 630, h: 300, flip: true, depth: 0.2 },    // Tripi Tropi, the fish giant, back right (v0.8: 380 -> 300)
  { key: 'enemy_grunt', x: 1238, y: 664, h: 300, flip: true, depth: 0.45 },  // Tung Tung Sahur, at the right edge
  { key: 'enemy_skeleton', x: 902, y: 650, h: 255, flip: true, depth: 0.5 }, // Rahhh Skeleton (v0.6), left, shield up
  { key: 'enemy_pork', x: 1072, y: 690, h: 262, flip: false, depth: 0.62 },  // John Pork (v0.6, faces front), middle
  { key: 'enemy_thief', x: 1178, y: 700, h: 268, flip: true, depth: 0.66 },  // Mr. Least
  { key: 'enemy_shark', x: 1130, y: 716, h: 200, flip: false, depth: 0.8 },  // Tralalero Tralala (art faces left), front
  { key: 'enemy_toilet', x: 990, y: 718, h: 190, flip: false, depth: 0.85 }, // Skibidi Toilet (faces front), front
  { key: 'enemy_breaker', x: 862, y: 718, h: 180, flip: true, depth: 0.9 }   // Frog Tire (the Wall Breaker), front left
];

// ---------- idle breathing (every hero and enemy) ----------
const BREATHE_SCALE = 1.03;        // scaleY peak
const BREATHE_MS = [1000, 1600];   // one way, picked per character
const BREATHE_DELAY_MS = [0, 1200];

// ---------- flyers ----------
const BALLOON = { x: 1222, y: 96, h: 140, bobPx: 9, bobMs: 2300, swayDeg: 2.5 };
const PLANE = {
  y: 40, h: 66,                    // a band along the very top (the mortar's man always stays below it)
  fromX: -180, toX: W + 180,       // crosses the whole screen, left to right
  crossMs: 6500,
  everyMs: [8000, 12000],          // a new pass starts this long after the last one started
  firstMs: 1800,
  tiltDeg: -5,                     // nose slightly up
  bobPx: 6
};

// La Vaca Saturno (v0.6): flies in from the left once the logo has dropped and hovers in the open sky between the
// castle tower and the logo, above the archer's bow: the enemy side's flyer over the heroes, mirroring the mortar's man
// over the enemies (about his size). x, y: her center.
const VACA = { x: 432, y: 176, h: 128, fromX: -170, inDelayMs: LOGO_DROP_DELAY_MS + 700, inMs: 1900, bobPx: 8, bobMs: 1900, swayDeg: 4 };

// ---------- mortar (bottom left, in front of the heroes) ----------
// x, y: the bottom tip of its stone base. The firing picture is drawn so its base sits exactly on the idle one.
const MORTAR = { x: 146, y: 610, idleScale: 0.42 };
const MORTAR_IDLE_ORIGIN = { x: 0.486, y: 1 };
const MORTAR_FIRE_ORIGIN = { x: 0.456, y: 1 };
const MORTAR_FIRE_SCALE_RATIO = 1.2308;          // firing picture scale / idle picture scale (same-size base)
const MUZZLE_OFFSET = { x: 100, y: -329 };      // barrel opening, idle-picture px from the base tip
const BARREL_ANGLE_DEG = -40;                    // up-right (Phaser angles: 0 = right, negative = up)
const RECOIL = { squashX: 1.06, squashY: 0.9, dropPx: 6, hitMs: 70, springMs: 420 };
const SHAKE = { ms: 110, intensity: 0.0022 };
// The man shot out of the barrel never spins (his picture has its smoke trail painted on): he only tilts a little
// to follow his arc. FLIGHT.h: his on-screen height in flight.
const FLIGHT = { h: 130 };
const FLYER_ART_ANGLE_DEG = -40;   // the direction he's drawn flying in
const FLYER_TILT_FOLLOW = 0.2;     // share of the arc's turn he follows...
const FLYER_TILT_MAX_DEG = 14;     // ...up to this much tilt
// Loading done: one last, longer shot (about 38 degrees up, passing behind the logo), and he stays at the top of
// its arc, arms out, hovering forward of the mortar in the sky right of the logo: below the plane's band, clear
// of the logo and the Start Game button, just over the fish giant's head. The mortar keeps smoking.
const HOVER = { x: 1058, y: 202, riseMs: 1500, bobPx: 7, bobMs: 1500, swayDeg: 3 };
// The arms-out pose is drawn at the in-flight picture's body size (matched by head width, since the two pictures
// have different padding and trails), times HOVER_POP_SCALE so the swap reads as a pop, not a shrink.
const HEAD_PX = { flyer: 62, pose: 53.5 }; // head width in title_flyer.png / title_flyer_pose.png (exported px)
const HOVER_POP_SCALE = 1.08;
const LAST_SHOT_DELAY_MS = 350;    // after the mortar reloads (or right away if it's idle)
const WISPS = { everyMs: 260, lifeMs: 1700 }; // smoke curling from the barrel afterwards

// ---------- ambient particles ----------
const EMBERS = { everyMs: 320, lifeMs: [7000, 11000], riseSpeed: [14, 34], colors: [0xffb347, 0xffd27a, 0xfff1b0, 0xd9a0ff] };

// ---------- vignette ----------
const VIGNETTE_ALPHA = 0.55;       // darkest, at the corners
const VIGNETTE_INNER = 0.45;       // share of the half-diagonal left clear

const between = ([a, b]) => Phaser.Math.Between(a, b);

/**
 * A thrown arc from (x0, y0) to (x1, y1) that leaves at slope `rise` (tan of the launch angle, up = positive):
 * x moves evenly, y follows the parabola. Returns position at t = 0..1.
 */
function ballistic(x0, y0, x1, y1, rise) {
  const DX = x1 - x0;
  const c = (y1 - y0 + rise * DX) / (DX * DX);
  return (t) => { const dx = DX * t; return { x: x0 + dx, y: y0 - rise * dx + c * dx * dx }; };
}

/** Make sure the backdrop is running under the calling scene (title, login, How to Play). */
export function showTitleBackdrop(scene) {
  if (scene.scene.isSleeping('TitleBackdropScene')) scene.scene.wake('TitleBackdropScene');
  else if (!scene.scene.isActive('TitleBackdropScene')) scene.scene.launch('TitleBackdropScene');
}

/**
 * Put the backdrop to sleep under a village or a visit (v0.22.3 fix, Brady: its characters answered clicks there, and
 * it kept animating unseen): no updates, drawing or input until a menu scene shows it again (showTitleBackdrop).
 */
export function hideTitleBackdrop(scene) {
  if (scene.scene.isActive('TitleBackdropScene')) scene.scene.sleep('TitleBackdropScene');
}

/** Who stands on the menu's plaza (v0.21): { heroes: [hero kinds], wave } (the furthest wave reached). */
export function setBackdropCast(scene, cast) {
  scene.registry.set(CAST_KEY, cast);
  const b = scene.scene.get('TitleBackdropScene');
  if (b && b.sys.isActive() && b.applyCast) b.applyCast(cast);
}

/** Switch the backdrop to 'loading' or 'menu' (v0.21): the logo's spot and the cover art. */
export function setBackdropMode(scene, mode) {
  scene.registry.set(MODE_KEY, mode);
  const b = scene.scene.get('TitleBackdropScene');
  if (b && b.sys.isActive() && b.applyMode) b.applyMode(mode);
}

export class TitleBackdropScene extends Phaser.Scene {
  constructor() {
    super('TitleBackdropScene');
  }

  create() {
    this.makeFxTextures();
    this.buildBackground();
    this.buildFlyers();
    this.buildEnemies();
    this.buildHeroes();
    this.buildMortar();
    this.buildEmbers();
    this.buildVignette();
    this.mode = this.registry.get(MODE_KEY) || 'loading';
    this.logo = null; this.logoLanded = false; this.logoPulse = null; // (the scene object outlives a restart)
    this.buildCover();
    this.buildLogo();
    // Low graphics quality (quality.js): the always-on ambient effects (rising embers, orb sparkles) stop.
    this.applyQuality(isLowQuality());
    const offQuality = onQualityChange((low) => this.applyQuality(low));
    this.events.once('shutdown', offQuality);
    // Loading finished (now, or before this scene started): the last shot, then the hover.
    this.done = false;
    if (this.registry.get(LOADED_FLAG)) this.onLoaded(true);
    else {
      this.game.events.on(LOADED_EVENT, this.onLoaded, this);
      this.events.once('shutdown', () => this.game.events.off(LOADED_EVENT, this.onLoaded, this));
    }
  }

  update() {
    // The game started: nothing here is visible any more.
    if (this.scene.isActive('GameScene')) { this.scene.stop(); return; }
    // A statue's gem glow stays on its gem while the statue breathes or hops.
    for (const g of this.gems || []) {
      if (!g.img.active) continue;
      const x = g.img.x + (g.u - 0.5) * g.img.displayWidth, y = g.img.y - (1 - g.v) * g.img.displayHeight;
      g.glow.setPosition(x, y);
      g.sparks.setPosition(x, y);
    }
    // Keep the staff glow on the orb while the wizard breathes.
    if (this.orbGlow) {
      const w = this.wizard;
      const x = w.x + (WIZARD_ORB.u - 0.5) * w.displayWidth;
      const y = w.y - (1 - WIZARD_ORB.v) * w.displayHeight;
      this.orbGlow.setPosition(x, y);
      this.orbSparks.setPosition(x, y);
    }
  }

  has(key) { return this.textures.exists(key); }

  /** A hero statue's glowing staff gem (STATUE_GEMS): a pulsing glow and sparkles, like Gandolf's orb, on the plaza. */
  addGem(img, gem) {
    const glow = this.add.image(0, 0, FX_DOT).setDepth(img.depth + 0.0003).setBlendMode(Phaser.BlendModes.ADD)
      .setTint(gem.color).setDisplaySize(ORB_GLOW_SIZE * gem.size, ORB_GLOW_SIZE * gem.size).setAlpha(0.8);
    glow.fullAlpha = 0.8; // (the plaza fades it in and out with the rest; the pulse is in its size)
    const s = glow.scale;
    this.tweens.add({ targets: glow, scale: s * 1.45, duration: ORB_PULSE_MS, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 });
    const sparks = this.add.particles(0, 0, FX_DOT, {
      frequency: 180, lifespan: 650, speed: { min: 8, max: 30 }, angle: { min: 0, max: 360 },
      scale: { start: 0.15, end: 0 }, alpha: { start: 0.9, end: 0 }, tint: [0xe6b8ff, 0xffffff, gem.color], blendMode: 'ADD'
    }).setDepth(img.depth + 0.0004);
    if (isLowQuality()) { sparks.stop(); sparks.setVisible(false); }
    this.plaza.push(glow, sparks);
    this.gems.push({ img, glow, sparks, u: gem.u, v: gem.v });
  }

  /** Low quality: no ambient embers or orb sparkles (the scene itself, shots and all, stays the same). */
  applyQuality(low) {
    for (const em of [this.embers, this.orbSparks, ...(this.gems || []).map((g) => g.sparks)]) {
      if (!em) continue;
      if (low) em.stop(); else em.start();
      em.setVisible(!low);
    }
  }

  /** A picture standing on its feet at (x, y), scaled to h px tall. */
  figure(key, x, y, h, depth) {
    const img = this.add.image(x, y, key).setOrigin(0.5, 1).setDepth(depth);
    img.setScale(h / img.frame.height);
    return img;
  }

  makeFxTextures() {
    if (!this.has(FX_DOT)) {
      const t = this.textures.createCanvas(FX_DOT, 64, 64);
      const ctx = t.getContext();
      const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.35, 'rgba(255,255,255,0.75)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
      t.refresh();
    }
    if (!this.has(FX_VIGNETTE)) {
      // A little bigger than the screen so a camera shake never shows its edge.
      const vw = W + 40, vh = H + 40;
      const t = this.textures.createCanvas(FX_VIGNETTE, vw, vh);
      const ctx = t.getContext();
      const r = Math.hypot(vw, vh) / 2;
      const g = ctx.createRadialGradient(vw / 2, vh / 2, r * VIGNETTE_INNER, vw / 2, vh / 2, r);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.6, `rgba(0,0,0,${VIGNETTE_ALPHA * 0.45})`);
      g.addColorStop(1, `rgba(0,0,0,${VIGNETTE_ALPHA})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, vw, vh);
      t.refresh();
    }
  }

  buildBackground() {
    if (!this.has(ART.bg)) {
      this.add.rectangle(0, 0, W, H, 0x5d8fd0).setOrigin(0).setDepth(DEPTH.bg);
      return;
    }
    const bg = this.add.image(W / 2 - BG_DRIFT_PX, H / 2, ART.bg).setDepth(DEPTH.bg);
    bg.setScale(Math.max(W / bg.frame.width, H / bg.frame.height) * BG_OVERSCAN);
    this.tweens.add({ targets: bg, x: W / 2 + BG_DRIFT_PX, duration: BG_DRIFT_MS, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 });
  }

  buildFlyers() {
    if (this.has(ART.balloon)) {
      const b = this.add.image(BALLOON.x, BALLOON.y, ART.balloon).setDepth(DEPTH.flyers + 1).setAngle(-BALLOON.swayDeg);
      b.setScale(BALLOON.h / b.frame.height);
      this.tweens.add({ targets: b, y: BALLOON.y + BALLOON.bobPx, duration: BALLOON.bobMs, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 });
      this.tweens.add({ targets: b, angle: BALLOON.swayDeg, duration: BALLOON.bobMs * 1.7, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 });
    }
    if (this.has(ART.vaca)) {
      const v = this.add.image(VACA.fromX, VACA.y, ART.vaca).setDepth(DEPTH.flyers + 1).setAngle(-VACA.swayDeg);
      v.setScale(VACA.h / v.frame.height);
      this.tweens.add({
        targets: v, x: VACA.x, delay: VACA.inDelayMs, duration: VACA.inMs, ease: 'Sine.easeOut',
        onComplete: () => {
          this.tweens.add({ targets: v, y: VACA.y + VACA.bobPx, duration: VACA.bobMs, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 });
          this.tweens.add({ targets: v, angle: VACA.swayDeg, duration: VACA.bobMs * 1.6, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 });
        }
      });
    }
    if (this.has(ART.bomber)) {
      // The plane art faces left: mirrored, it flies left to right.
      // Behind the balloon (lower depth) as it flies past it.
      const p = this.add.image(PLANE.fromX, PLANE.y, ART.bomber).setDepth(DEPTH.flyers).setFlipX(true).setAngle(PLANE.tiltDeg);
      p.setScale(PLANE.h / p.frame.height);
      const pass = () => {
        p.setPosition(PLANE.fromX, PLANE.y);
        this.tweens.add({ targets: p, x: PLANE.toX, duration: PLANE.crossMs, ease: 'Linear' });
        this.tweens.add({ targets: p, y: PLANE.y + PLANE.bobPx, duration: PLANE.crossMs / 4, ease: 'Sine.easeInOut', yoyo: true, repeat: 1 });
        this.time.delayedCall(between(PLANE.everyMs), pass);
      };
      this.time.delayedCall(PLANE.firstMs, pass);
    }
  }

  /** Slow scaleY yoyo from the feet, each character on its own timing. */
  breathe(img) {
    const base = img.scaleY;
    this.tweens.add({
      targets: img, scaleY: base * BREATHE_SCALE, duration: between(BREATHE_MS), delay: between(BREATHE_DELAY_MS),
      ease: 'Sine.easeInOut', yoyo: true, repeat: -1
    });
  }

  buildEnemies() {
    for (const e of ENEMIES) {
      if (!this.has(e.key)) continue;
      // Taller = further back, so the shorter ones in front never hide behind them (all within the enemies layer);
      // `depth` (0..1, lower = further back) overrides that.
      const img = this.figure(e.key, e.x, e.y, e.h, DEPTH.enemies + (e.depth ?? 1 - e.h / 1000)).setFlipX(e.flip);
      this.breathe(img);
    }
  }

  buildHeroes() {
    if (this.has(ART.wizard)) {
      this.wizard = this.figure(ART.wizard, WIZARD.x, WIZARD.y, WIZARD.h, DEPTH.heroes);
      this.breathe(this.wizard);
      this.tappable(this.wizard, 'Gandolf', CAST_TAP_SFX.wizard);
      // Pulsing purple glow on his staff orb, with a few sparkles.
      this.orbGlow = this.add.image(0, 0, FX_DOT).setDepth(DEPTH.heroes + 0.5).setBlendMode(Phaser.BlendModes.ADD)
        .setTint(ORB_GLOW_COLOR).setDisplaySize(ORB_GLOW_SIZE, ORB_GLOW_SIZE).setAlpha(0.55);
      const s = this.orbGlow.scale;
      this.tweens.add({ targets: this.orbGlow, scale: s * 1.45, alpha: 0.95, duration: ORB_PULSE_MS, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 });
      this.orbSparks = this.add.particles(0, 0, FX_DOT, {
        frequency: 160, lifespan: 700, speed: { min: 10, max: 38 }, angle: { min: 0, max: 360 },
        scale: { start: 0.18, end: 0 }, alpha: { start: 0.9, end: 0 }, tint: [0xd9a0ff, 0xffffff, 0xb45cff],
        blendMode: 'ADD'
      }).setDepth(DEPTH.heroes + 0.6);
      this.update();
    }
    if (this.has(ART.archer)) { // (behind Gandolf, Brady v0.21.4; still over the plaza picture)
      const archer = this.figure(ART.archer, ARCHER.x, ARCHER.y, ARCHER.h, DEPTH.heroes - 1);
      this.breathe(archer);
      this.tappable(archer, 'Locklair Archer', CAST_TAP_SFX.archer);
    }
    // The gnome stands in the foreground beside the mortar, so he's drawn just in front of it.
    if (this.has(ART.gnome)) {
      const gnome = this.figure(ART.gnome, GNOME.x, GNOME.y, GNOME.h, DEPTH.mortar + 1);
      this.breathe(gnome);
      this.tappable(gnome, 'Blade Gnome', CAST_TAP_SFX.gnome);
    }
  }

  // ---------- mortar firing loop ----------
  buildMortar() {
    if (!this.has(ART.mortarIdle)) return;
    // One container at the base tip: scaling it squashes the mortar from the ground up.
    this.mortar = this.add.container(MORTAR.x, MORTAR.y).setDepth(DEPTH.mortar);
    this.mortarIdle = this.add.image(0, 0, ART.mortarIdle).setOrigin(MORTAR_IDLE_ORIGIN.x, MORTAR_IDLE_ORIGIN.y).setScale(MORTAR.idleScale);
    this.mortar.add(this.mortarIdle);
    this.tappable(this.mortarIdle, buildingName('mortar'), CAST_TAP_SFX.mortar, { hop: false });
    if (this.has(ART.mortarFire)) {
      this.mortarFire = this.add.image(0, 0, ART.mortarFire).setOrigin(MORTAR_FIRE_ORIGIN.x, MORTAR_FIRE_ORIGIN.y)
        .setScale(MORTAR.idleScale * MORTAR_FIRE_SCALE_RATIO).setVisible(false);
      this.mortar.add(this.mortarFire);
      this.tappable(this.mortarFire, buildingName('mortar'), CAST_TAP_SFX.mortar, { hop: false });
    }
    this.muzzle = { x: MORTAR.x + MUZZLE_OFFSET.x * MORTAR.idleScale, y: MORTAR.y + MUZZLE_OFFSET.y * MORTAR.idleScale };

    const P = DEPTH.particles;
    this.flash = this.add.image(this.muzzle.x, this.muzzle.y, FX_DOT).setDepth(P).setBlendMode(Phaser.BlendModes.ADD)
      .setTint(0xffd27a).setAlpha(0);
    const along = (spread) => ({ min: BARREL_ANGLE_DEG - spread, max: BARREL_ANGLE_DEG + spread });
    this.smoke = this.add.particles(0, 0, FX_DOT, {
      emitting: false, lifespan: { min: 700, max: 1100 }, speed: { min: 50, max: 170 }, angle: along(20),
      scale: { start: 0.55, end: 1.7 }, alpha: { start: 0.55, end: 0 }, tint: [0xd8d4cc, 0xb8b2a8, 0xeeeae2],
      gravityY: -30
    }).setDepth(P);
    this.sparks = this.add.particles(0, 0, FX_DOT, {
      emitting: false, lifespan: { min: 300, max: 600 }, speed: { min: 160, max: 360 }, angle: along(26),
      scale: { start: 0.22, end: 0 }, alpha: { start: 1, end: 0.2 }, tint: [0xffd27a, 0xff9a3c, 0xfff1b0],
      gravityY: 380, blendMode: 'ADD'
    }).setDepth(P + 0.1);

    if (this.has(ART.flyer)) {
      this.flyer = this.add.image(0, 0, ART.flyer).setDepth(DEPTH.flyer).setVisible(false);
      this.flyerScale = FLIGHT.h / this.flyer.frame.height;
      this.trail = this.add.particles(0, 0, FX_DOT, {
        emitting: false, frequency: 28, lifespan: 520, speed: { min: 0, max: 18 },
        scale: { start: 0.35, end: 0.9 }, alpha: { start: 0.45, end: 0 }, tint: [0xd8d4cc, 0xc4beb4]
      }).setDepth(DEPTH.flyer - 0.1);
    }
    this.wisps = this.add.particles(0, 0, FX_DOT, {
      emitting: false, frequency: WISPS.everyMs, lifespan: WISPS.lifeMs, speed: { min: 12, max: 34 },
      angle: { min: BARREL_ANGLE_DEG - 30, max: BARREL_ANGLE_DEG + 5 }, scale: { start: 0.3, end: 1.3 },
      alpha: { start: 0.35, end: 0 }, tint: [0xd8d4cc, 0xeeeae2], gravityY: -18
    }).setDepth(DEPTH.particles - 0.5);
    // v0.6: no shots while the game loads (on a slow phone that meant several shots before anything was ready):
    // the mortar sits loaded and idle until loading is done, then fires its one shot (onLoaded).
  }

  /** Loading finished: stop the firing loop and fire the last shot (instant: already done when we started). */
  onLoaded(instant = false) {
    if (this.done) return;
    this.done = true;
    if (!this.mortar) return;
    if (instant === true) { this.showHover(true); return; }
    this.time.delayedCall(LAST_SHOT_DELAY_MS, () => this.fire());
  }

  /** Its one shot (loading is done): flash, smoke, recoil, and the man flies up to hover over the scene. */
  fire() {
    const { x, y } = this.muzzle;
    if (this.mortarFire) { this.mortarIdle.setVisible(false); this.mortarFire.setVisible(true); }
    // Muzzle flash, smoke and sparks along the barrel.
    this.flash.setPosition(x, y).setScale(0.4).setAlpha(1);
    this.tweens.add({ targets: this.flash, scale: 2.4, alpha: 0, duration: 200, ease: 'Quad.easeOut' });
    this.smoke.explode(14, x, y);
    this.sparks.explode(18, x, y);
    // Recoil: squash and a small bump down, then spring back.
    this.tweens.killTweensOf(this.mortar);
    this.mortar.setScale(1).setY(MORTAR.y);
    this.tweens.chain({
      targets: this.mortar,
      tweens: [
        { scaleX: RECOIL.squashX, scaleY: RECOIL.squashY, y: MORTAR.y + RECOIL.dropPx, duration: RECOIL.hitMs, ease: 'Quad.easeOut' },
        { scaleX: 1, scaleY: 1, y: MORTAR.y, duration: RECOIL.springMs, ease: 'Back.easeOut' }
      ]
    });
    if (!this.covered) this.cameras.main.shake(SHAKE.ms, SHAKE.intensity);
    this.flyToHover(x, y);
  }

  /** Tilt that follows the arc a little (heading in radians); no spin. */
  flyerTilt(heading) {
    const max = Phaser.Math.DegToRad(FLYER_TILT_MAX_DEG);
    return Phaser.Math.Clamp((heading - Phaser.Math.DegToRad(FLYER_ART_ANGLE_DEG)) * FLYER_TILT_FOLLOW, -max, max);
  }

  /** The last shot: he flies forward along the barrel to the top of his arc, turns to the arms-out pose and hovers there. */
  flyToHover(x0, y0) {
    if (!this.flyer) { this.showHover(false); return; }
    const f = this.flyer;
    // An arc whose top is HOVER: it leaves at 2 x rise / run up (about 38 degrees here).
    const pos = ballistic(x0, y0, HOVER.x, HOVER.y, (2 * (y0 - HOVER.y)) / (HOVER.x - x0));
    f.setVisible(true).setAlpha(1).setScale(this.flyerScale * 0.6).setPosition(x0, y0).setRotation(0);
    this.trail.startFollow(f);
    this.trail.start();
    const k = { t: 0 };
    this.tweens.add({
      targets: k, t: 1, duration: HOVER.riseMs, ease: 'Linear',
      onUpdate: () => {
        const p = pos(k.t), q = pos(Math.min(1, k.t + 0.01));
        const heading = k.t < 0.99 ? Math.atan2(q.y - p.y, q.x - p.x) : 0;
        f.setPosition(p.x, p.y).setRotation(this.flyerTilt(heading)).setScale(this.flyerScale * Math.min(1, 0.6 + k.t * 1.6));
      },
      onComplete: () => { this.trail.stop(); this.trail.stopFollow(); this.showHover(false); }
    });
  }

  /** Hovering at the top of the arc, arms out, with a gentle bob; the mortar shows it has fired and smokes. */
  showHover(instant) {
    if (this.mortarFire) { this.mortarIdle.setVisible(false); this.mortarFire.setVisible(true); }
    this.wisps.setPosition(this.muzzle.x, this.muzzle.y).start();
    const key = this.has(ART.flyerPose) ? ART.flyerPose : ART.flyer;
    if (!this.has(key)) return;
    if (this.flyer) this.flyer.setVisible(false);
    const g = this.add.image(HOVER.x, HOVER.y, key).setDepth(DEPTH.flyer).setAngle(-HOVER.swayDeg);
    const flightScale = this.flyer ? this.flyerScale : FLIGHT.h / g.frame.height;
    const s = flightScale * (key === ART.flyerPose && this.flyer ? HEAD_PX.flyer / HEAD_PX.pose : 1) * HOVER_POP_SCALE;
    if (instant) g.setScale(s).setAlpha(0);
    else g.setScale(s * 0.85);
    this.tweens.add({ targets: g, scale: s, alpha: 1, duration: instant ? 600 : 260, ease: instant ? 'Sine.easeOut' : 'Back.easeOut' });
    this.tweens.add({ targets: g, y: HOVER.y - HOVER.bobPx, duration: HOVER.bobMs, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 });
    this.tweens.add({ targets: g, angle: HOVER.swayDeg, duration: HOVER.bobMs * 1.6, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 });
    this.hoverGuy = g;
    this.tappable(g, 'Litman', CAST_TAP_SFX.litman, { hop: false });
  }

  buildEmbers() {
    this.embers = this.add.particles(0, 0, FX_DOT, {
      x: { min: 0, max: W }, y: { min: H - 20, max: H + 10 },
      frequency: EMBERS.everyMs, quantity: 1, lifespan: { min: EMBERS.lifeMs[0], max: EMBERS.lifeMs[1] },
      speedY: { min: -EMBERS.riseSpeed[1], max: -EMBERS.riseSpeed[0] }, speedX: { min: -10, max: 10 },
      scale: { start: 0.2, end: 0.05 }, alpha: { start: 0.85, end: 0 }, tint: EMBERS.colors,
      blendMode: 'ADD', advance: 6000
    }).setDepth(DEPTH.particles);
  }

  buildVignette() {
    this.add.image(W / 2, H / 2, FX_VIGNETTE).setDepth(DEPTH.vignette);
  }

  buildLogo() {
    if (!this.has(ART.logo)) return;
    const spot = LOGO_SPOT[this.mode] || LOGO_SPOT.loading;
    const logo = this.logo = this.add.image(spot.x, LOGO_DROP_FROM_Y, ART.logo).setDepth(DEPTH.logo);
    logo.setScale(spot.w / logo.frame.width);
    this.tweens.add({
      targets: logo, y: spot.y, delay: LOGO_DROP_DELAY_MS, duration: LOGO_DROP_MS, ease: 'Bounce.easeOut',
      onComplete: () => { this.logoLanded = true; this.pulseLogo(); }
    });
  }

  /** The logo's slow breathing, at its spot's size. */
  pulseLogo() {
    const s = (LOGO_SPOT[this.mode] || LOGO_SPOT.loading).w / this.logo.frame.width;
    if (this.logoPulse) this.logoPulse.stop();
    this.logo.setScale(s);
    this.logoPulse = this.tweens.add({ targets: this.logo, scale: s * LOGO_PULSE, duration: LOGO_PULSE_MS, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 });
  }

  // ---------- modes (v0.21) ----------
  /** The covers: the loading key art if it exists; the plaza (menu_hub, else title_bg). Hidden until their mode. */
  buildCover() {
    this.covers = {};
    this.plaza = [];
    this.gems = [];
    this.paraders = [];
    this.plazaCast = null;
    this.paradeTimer = null;
    this.tag = null;
    const keys = { loading: this.has(ART.splash) ? ART.splash : null, menu: this.has(ART.hub) ? ART.hub : this.has(ART.bg) ? ART.bg : null };
    for (const [mode, key] of Object.entries(keys)) {
      if (!key) continue;
      const img = this.add.image(W / 2, H / 2, key).setDepth(mode === 'menu' ? DEPTH.plazaBg : DEPTH.cover).setAlpha(0).setVisible(false);
      const fit = Math.max(W / img.frame.width, H / img.frame.height) * (mode === 'loading' ? 1 : BG_OVERSCAN);
      img.setScale(fit);
      img.baseScale = fit;
      this.covers[mode] = img;
    }
    this.applyMode(this.mode, false);
  }

  /** Show mode `mode`: its cover (cross-faded) or the animated scene, the plaza, the logo at its spot. */
  applyMode(mode, animate = true) {
    const prev = this.mode;
    this.mode = mode;
    // From the loading splash to the menu: a cut, not a fade (v0.22.4 fix, Brady: the menu's buttons appear at once, so
    // during a fade the splash showed behind them for half a second).
    const ms = animate && !(prev === 'loading' && mode === 'menu') ? COVER_FADE_MS : 0;
    for (const [m, img] of Object.entries(this.covers || {})) {
      const on = m === mode;
      this.tweens.killTweensOf(img);
      if (on) {
        img.setVisible(true);
        if (ms) this.tweens.add({ targets: img, alpha: 1, duration: ms }); else img.setAlpha(1); // (a cut: this frame, not the next)
        if (m === 'loading') {
          img.setScale(img.baseScale);
          this.tweens.add({ targets: img, scale: img.baseScale * SPLASH_ZOOM.to, duration: SPLASH_ZOOM.ms, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 });
        }
      } else if (img.visible) {
        if (ms) this.tweens.add({ targets: img, alpha: 0, duration: ms, onComplete: () => img.setVisible(false) });
        else img.setAlpha(0).setVisible(false);
      }
    }
    this.covered = mode === 'loading' && !!this.covers.loading; // (the key art hides the mortar: no camera shake)
    // The plaza's characters are made the first time the menu shows (their pictures load after this scene starts).
    if (mode === 'menu' && this.covers.menu && !this.plazaCast) this.applyCast(this.registry.get(CAST_KEY) || { heroes: [], wave: 0 });
    if (prev !== mode || !animate) {
      for (const o of this.plaza) {
        if (o.fade) o.fade.stop();
        if (mode === 'menu') { o.setVisible(true).setAlpha(0); o.fade = this.tweens.add({ targets: o, alpha: o.fullAlpha ?? 1, duration: ms }); }
        else o.setVisible(false);
      }
    }
    if (this.paradeTimer) this.paradeTimer.paused = mode !== 'menu';
    if (this.logo && prev !== mode && this.logoLanded) {
      const spot = LOGO_SPOT[mode] || LOGO_SPOT.loading;
      if (this.logoPulse) this.logoPulse.stop();
      this.tweens.add({ targets: this.logo, x: spot.x, y: spot.y, scale: spot.w / this.logo.frame.width, duration: animate ? 500 : 0, ease: 'Cubic.easeInOut',
        onComplete: () => this.pulseLogo() });
    }
  }

  // ---------- the plaza (v0.21) ----------
  /** Put `cast` ({ heroes, wave }) on the plaza; the same cast again changes nothing (the parade keeps walking). */
  applyCast(cast) {
    if (!this.covers || !this.covers.menu) return;
    const heroes = cast && cast.heroes && cast.heroes.length ? cast.heroes : plazaHeroes(null);
    const wave = Math.max(0, (cast && cast.wave) || 0);
    const id = `${heroes.join(',')}|${wave}`;
    if (this.plazaCast === id) return;
    this.plazaCast = id;
    for (const o of this.plaza) { this.tweens.killTweensOf(o); o.destroy(); }
    this.plaza = [];
    this.gems = [];
    if (this.paradeTimer) this.paradeTimer.remove();
    this.paradeTimer = null;
    for (const t of this.heroTimers || []) t.remove();
    this.heroTimers = [];
    this.paraders = [];

    heroes.slice(0, HERO_SPOTS.length).forEach((kind, i) => {
      const h = heroByKind(kind);
      if (!h) return;
      const spot = HERO_SPOTS[i];
      // In their attack pose (Brady), else standing; a hero with no picture of its own shows its altar (the statue).
      const pose = h.pic && [`${h.pic}_attack`, h.pic].find((k) => this.has(k));
      const key = pose || (this.has(`bld_${h.altar}_lv1`) ? `bld_${h.altar}_lv1` : null);
      if (!key) return;
      const lift = h.hovers ? HERO_HOVER.lift : 0;
      if (lift) { // his shadow on the ground under him, shrinking as he bobs up
        const shadow = this.add.ellipse(spot.x, spot.y - 2, HERO_HOVER.shadowW, HERO_HOVER.shadowH, 0x000000, 0.25).setDepth(DEPTH.cast + spot.y / 1000 - 0.0001);
        shadow.fullAlpha = 0.25;
        this.tweens.add({ targets: shadow, scaleX: 0.85, scaleY: 0.85, duration: HERO_HOVER.bobMs, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 });
        this.plaza.push(shadow);
      }
      const img = this.figure(key, spot.x, spot.y - lift, spot.h * (pose ? 1 : HERO_STATUE_SCALE), DEPTH.cast + spot.y / 1000);
      if (!pose && STATUE_GEMS[key]) this.addGem(img, STATUE_GEMS[key]);
      img.floating = !!lift; // (no hop when tapped: he's already bobbing)
      if (lift) this.tweens.add({ targets: img, y: spot.y - lift - HERO_HOVER.bobPx, duration: HERO_HOVER.bobMs, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 });
      else this.breathe(img);
      if (pose) this.lunge(img);
      this.tappable(img, h.title.charAt(0).toUpperCase() + h.title.slice(1), heroTapSound(h));
      this.plaza.push(img);
    });

    const next = nextEnemy(wave);
    if (next && this.has(enemyKey(next.kind))) {
      const t = this.figure(enemyKey(next.kind), TEASER.x, TEASER.y, TEASER.h, DEPTH.cast).setTintFill(0x14101c);
      t.fullAlpha = TEASER.alpha;
      t.setFlipX(!FACES_LEFT.has(enemyKey(next.kind)));
      this.tappable(t, `???  ·  Wave ${next.wave}`, ENEMY_TAP_DEFAULT);
      this.plaza.push(t);
      // Its label, always up: when it comes.
      const ly = TEASER.y - TEASER.h - 18; // (over its head: the parade walks in front of its feet)
      const label = this.add.text(TEASER.x, ly, `Next: wave ${next.wave}`, textStyle(15)).setOrigin(0.5).setDepth(DEPTH.cast + 1.001);
      const pill = this.add.graphics().setDepth(DEPTH.cast + 1);
      drawHudPill(pill, TEASER.x - label.width / 2 - 12, ly - 13, label.width + 24, 26);
      this.plaza.push(pill, label);
    }

    this.paradeKinds = metEnemies(wave).filter((k) => this.has(enemyKey(k)));
    this.lastGroup = [];
    this.marchIn();
    this.paradeTimer = this.time.addEvent({ delay: PARADE.everyMs, loop: true, callback: () => { this.marchOut(); this.marchIn(); } });
    this.paradeTimer.paused = this.mode !== 'menu';
    for (const o of this.plaza) o.setVisible(this.mode === 'menu').setAlpha(o.fullAlpha ?? 1);
  }

  /** The next group walks in from the right to the parade's spots, facing the heroes. */
  marchIn() {
    const group = paradeGroup(this.paradeKinds, PARADE_SLOTS.length, this.lastGroup);
    this.lastGroup = group;
    const spots = paradeSpots(group, (k) => CONFIG.enemies[k].type === 'air', PARADE_SLOTS, PARADE_AIR);
    this.paraders = spots.map(({ kind, air, x: sx, y }, i) => {
      const key = enemyKey(kind), c = CONFIG.enemies[kind];
      const h = air ? PARADE.airH : c.boss || (c.space || 0) >= 10 ? PARADE.bossH : PARADE.h;
      const img = this.figure(key, sx + PARADE.offPx, y, h, DEPTH.cast + y / 1000 - 0.0005).setVisible(this.mode === 'menu');
      const maxW = air ? PARADE_AIR.maxW : PARADE.maxW;
      if (img.displayWidth > maxW) img.setScale(img.scale * maxW / img.displayWidth); // (wide ones: the plane)
      img.setFlipX(!FACES_LEFT.has(key)); // facing left, toward the heroes
      this.tappable(img, c.name, enemyTapSound(kind));
      this.walk(img, sx, PARADE.inMs, i * PARADE.staggerMs, () => {
        img.walking = false;
        if (air) img.bob = this.tweens.add({ targets: img, y: y - 10, duration: 1300, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 });
        else this.breathe(img); // (idle once they've arrived)
      });
      this.plaza.push(img);
      return img;
    });
  }

  /** The group on the plaza turns round and walks off to the right, then is gone. */
  marchOut() {
    for (const [i, img] of (this.paraders || []).entries()) {
      img.setFlipX(!img.flipX);
      this.walk(img, img.x + PARADE.offPx, PARADE.outMs, i * PARADE.staggerMs * 0.5, () => {
        this.plaza = this.plaza.filter((o) => o !== img);
        img.destroy();
      });
    }
    this.paraders = [];
  }

  /** A hero's idle: every few seconds a quick strike toward the enemies (a lunge right and back). */
  lunge(img) {
    const x0 = img.x;
    this.heroTimers.push(this.time.addEvent({ delay: between(LUNGE.everyMs), loop: true, callback: () => {
      if (!img.active || img.hopping) return;
      this.tweens.add({ targets: img, x: x0 + LUNGE.px, angle: LUNGE.deg, duration: LUNGE.ms, ease: 'Quad.easeOut', yoyo: true, onComplete: () => { img.x = x0; img.angle = 0; } });
    } }));
  }

  /** Walk `img` to x (a little bob each step). */
  walk(img, x, ms, delay, done) {
    // (only its own movement stops: Phaser's killTweensOf would stop the breathing and the fade too)
    for (const t of [img.bob, ...(img.steps || [])]) if (t) t.stop();
    img.walking = true;
    const y0 = img.baseY ?? (img.baseY = img.y);
    img.y = y0;
    img.steps = [
      this.tweens.add({ targets: img, x, duration: ms, delay, ease: 'Sine.easeInOut', onComplete: () => { img.y = y0; done(); } }),
      this.tweens.add({ targets: img, y: y0 - PARADE.stepPx, duration: PARADE.stepMs, delay, ease: 'Sine.easeOut', yoyo: true, repeat: Math.floor(ms / (PARADE.stepMs * 2)) - 1 })
    ];
  }

  /**
   * A menu character you can point at (v0.21.5, Brady): hover shows its name over its head, a click plays its sound
   * (`sound`: an SFX key, or a list to pick one from; spam-guarded, TAP) and makes it hop.
   * A touch has no hover, so a tap shows the name too. Only on the menu: while loading the cover is over them.
   */
  tappable(img, name, sound, { hop = true } = {}) {
    img.setInteractive({ useHandCursor: true, pixelPerfect: true, alphaTolerance: 40 });
    img.on('pointerover', (pointer) => { if (this.tapFree(pointer)) this.showTag(img, name, true); });
    img.on('pointerout', () => this.hideTag(img));
    img.on('pointerdown', (pointer) => {
      if (!this.tapFree(pointer)) return;
      this.playTap(img, sound);
      if (pointer && pointer.wasTouch) this.showTag(img, name);
      if (!hop || img.hopping || img.walking || img.floating) return;
      img.hopping = true;
      const y0 = img.y;
      this.tweens.add({ targets: img, y: y0 - HOP.px, duration: HOP.ms, ease: 'Quad.easeOut', yoyo: true, onComplete: () => { img.hopping = false; img.y = y0; } });
    });
  }

  /**
   * Can the menu's characters be tapped right now (v0.22.2 fix, Brady: their sounds played behind open windows)? Only
   * on the menu, with no window open on the title screen, and with nothing of a scene over the backdrop (a window, its
   * shade, a button) under the pointer.
   */
  tapFree(pointer) {
    if (this.mode !== 'menu') return false;
    if (!this.scene.isActive('TitleScene')) return false; // (only the title screen: never under How to Play, a village or a visit)
    const mgr = this.scene.manager, mine = mgr.getIndex(this);
    for (const s of mgr.getScenes(true)) {
      if (s === this || mgr.getIndex(s) < mine) continue;
      if (s.windowOpen || s.settings || s.dialog) return false;
      if (pointer && s.input && s.input.hitTestPointer(pointer).length) return false;
    }
    return true;
  }

  /** A tapped character's sound (a random one of a list), unless the spam guard (TAP) holds it back; none loaded: the click. */
  playTap(img, sound) {
    const now = this.time.now;
    this.tapEnds = (this.tapEnds || []).filter((t) => t > now);
    if (now < (img.tapUntil || 0) || now - (this.lastTapAt ?? -Infinity) < TAP.gapMs || this.tapEnds.length >= TAP.maxAtOnce) return;
    const loaded = [sound].flat().filter((k) => k && this.cache.audio.exists(k));
    const key = loaded[Math.floor(Math.random() * loaded.length)];
    const ends = now + Math.max(TAP.minMs, Math.min(TAP.maxSeconds, key ? this.cache.audio.get(key)?.duration || 0 : 0) * 1000);
    img.tapUntil = ends;
    this.lastTapAt = now;
    this.tapEnds.push(ends);
    if (key) playSfxClip(this, key, { volume: tapVolume(key), maxSeconds: TAP.maxSeconds, fadeMs: TAP.fadeMs, maxAtOnce: TAP.maxAtOnce, minGapMs: 0 });
    else playClick(this); // (all at one loudness: tapVolume; never past TAP.maxSeconds)
  }

  /** A name over a character's head (its picture's bounds, so it works inside the mortar's container too).
   *  `held`: stays until hideTag (hover); else fades after TAG_MS (a tap). */
  showTag(img, name, held = false) {
    if (this.tag) this.tag.destroy();
    const b = img.getBounds();
    const tag = this.tag = this.add.container(b.centerX, Math.max(30, b.top - 18)).setDepth(DEPTH.logo + 1);
    tag.owner = img;
    const t = this.add.text(0, 0, name, textStyle(18)).setOrigin(0.5);
    const g = this.add.graphics();
    drawHudPill(g, -t.width / 2 - 14, -16, t.width + 28, 32);
    tag.add([g, t]);
    tag.setScale(0.6);
    this.tweens.add({ targets: tag, scale: 1, duration: 160, ease: 'Back.easeOut' });
    if (!held) this.time.delayedCall(TAG_MS, () => this.hideTag(img, tag));
  }

  /** Fade out the name over `img` (if it's still that one's). */
  hideTag(img, tag = this.tag) {
    if (!tag || !tag.active || tag.owner !== img || tag.fading) return;
    tag.fading = true;
    this.tweens.add({ targets: tag, alpha: 0, duration: 250, onComplete: () => tag.destroy() });
  }
}
