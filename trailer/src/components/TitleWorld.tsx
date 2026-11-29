// The game's title screen (TitleBackdropScene.js) rebuilt from its own pictures and layout numbers, at 1.5x (the
// game lays it out in 1280 x 720; this is 1920 x 1080): the painted landscape, Gandolf, the archer and the worker
// gnome on the left, the mortar in front of them, the enemy crowd on the right, the crocodile plane, the balloon and
// La Vaca Saturno in the sky, embers and a vignette. It adds a camera with parallax (each layer moves by its depth).
import React from 'react';
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { E, clamp } from '../theme';
import { FPS, W, H } from '../timing';
import { Burst, Embers, Vignette } from './fx';

const S = 1.5; // game design px -> trailer px
const g = (p: string) => staticFile(`game/${p}`);

export type Cam = { x: number; y: number; z: number };
export const CENTER: Cam = { x: W / 2, y: H / 2, z: 1 };

/** Picture sizes (trimmed) for aspect ratios, from public/game (see scripts/copy-assets.mjs). */
const AR: Record<string, number> = {
  wizard: 950 / 1269, archer: 1075 / 1163, gnome: 485 / 1231, mortarIdle: 1211 / 1244, mortarFire: 1157 / 1262,
  flyer: 1081 / 1032, flyerPose: 1241 / 1156, bomber: 1739 / 820, balloon: 857 / 1255, vaca: 1141 / 1188,
  patapim: 1075 / 1242, tank: 1, grunt: 741 / 1498, skeleton: 1, pork: 1, thief: 1, shark: 1, toilet: 1, breaker: 1
};

/** A picture standing on its feet at (x, y), h px tall, breathing like the title's characters. */
export const Figure: React.FC<{ src: string; x: number; y: number; h: number; ar?: number; flip?: boolean; breathe?: number; style?: React.CSSProperties; seed?: number }> = ({
  src, x, y, h, ar, flip, breathe = 1, style, seed = 0
}) => {
  const frame = useCurrentFrame();
  const period = (1.0 + ((seed * 0.37) % 0.6)) * 2 * FPS;
  const k = breathe ? 1 + 0.03 * breathe * (0.5 - 0.5 * Math.cos(((frame + seed * 23) / period) * Math.PI * 2)) : 1;
  return (
    <Img src={src} style={{ position: 'absolute', left: x, top: y - h, height: h, width: ar ? h * ar : undefined, translate: ar ? `${-h * ar / 2}px 0` : '-50% 0',
      transformOrigin: '50% 100%', scale: `${flip ? -1 : 1} ${k}`, ...style }} />
  );
};

const ENEMIES = [
  { key: 'patapim', x: 985, y: 606, h: 330, flip: true, d: 0.1 },
  { key: 'tank', x: 1150, y: 630, h: 300, flip: true, d: 0.2 },
  { key: 'grunt', x: 1238, y: 664, h: 300, flip: true, d: 0.45 },
  { key: 'skeleton', x: 902, y: 650, h: 255, flip: true, d: 0.5 },
  { key: 'pork', x: 1072, y: 690, h: 262, flip: false, d: 0.62 },
  { key: 'thief', x: 1178, y: 700, h: 268, flip: true, d: 0.66 },
  { key: 'shark', x: 1130, y: 716, h: 200, flip: false, d: 0.8 },
  { key: 'toilet', x: 990, y: 718, h: 190, flip: false, d: 0.85 },
  { key: 'breaker', x: 862, y: 718, h: 180, flip: true, d: 0.9 }
];

/** A layer under the parallax camera: depth p (0 = fixed far away, 1 = moves with the camera fully). */
const Layer: React.FC<{ cam: Cam; p: number; children: React.ReactNode; style?: React.CSSProperties; bounds?: [number, number, number, number] }> = ({ cam, p, children, style, bounds }) => {
  const z = 1 + (cam.z - 1) * p;
  let fx = W / 2 + (cam.x - W / 2) * p, fy = H / 2 + (cam.y - H / 2) * p;
  if (bounds) { // keep the view inside this layer's picture (x0, y0, x1, y1)
    const hw = W / 2 / z, hh = H / 2 / z;
    fx = Math.min(Math.max(fx, bounds[0] + hw), bounds[2] - hw);
    fy = Math.min(Math.max(fy, bounds[1] + hh), bounds[3] - hh);
  }
  return (
    <AbsoluteFill style={{ transformOrigin: '0 0', transform: `translate(${W / 2}px, ${H / 2}px) scale(${z}) translate(${-fx}px, ${-fy}px)`, ...style }}>
      {children}
    </AbsoluteFill>
  );
};

export type TitleWorldProps = {
  cam?: Cam;
  /** Frame (local) the mortar fires its last shot; null = already fired (the man hovers, as on the title menu). */
  fireAt?: number | null;
  showHeroes?: boolean;
  showEnemies?: boolean;
  showSky?: boolean;
  /** 0..1: how dark / blue the scene is (0 = the plain painting). */
  night?: number;
  /** Frame La Vaca Saturno starts flying in (null: already there). */
  vacaAt?: number | null;
  /** Plane passes start (local frames). */
  planeAt?: number[];
  embers?: number;
  children?: React.ReactNode;
};

export const TitleWorld: React.FC<TitleWorldProps> = ({ cam = CENTER, fireAt = null, showHeroes = true, showEnemies = true, showSky = true,
  night = 0, vacaAt = null, planeAt = [], embers = 1, children }) => {
  const frame = useCurrentFrame();
  const sec = frame / FPS;
  // background drift: +-10 game px over 9 s (yoyo)
  const drift = Math.sin((sec / 9) * Math.PI) * 10 * S;
  const grade = `brightness(${1 - night * 0.62}) saturate(${1 - night * 0.45}) hue-rotate(${night * 14}deg)`;

  // mortar and its man
  const M = { x: 150 * S, y: 714 * S, idleH: 394 * 0.68 * S, fireH: 371 * 0.68 * 1.2308 * S };
  const muzzle = { x: M.x + 100 * 0.68 * S, y: M.y - 329 * 0.68 * S };
  const fired = fireAt === null || frame >= fireAt;
  const rt = fireAt === null ? 99 : (frame - fireAt) / FPS; // seconds since the shot
  const recoil = fireAt !== null && rt >= 0 && rt < 0.5
    ? (rt < 0.07 ? { sx: interpolate(rt, [0, 0.07], [1, 1.06]), sy: interpolate(rt, [0, 0.07], [1, 0.9]), dy: interpolate(rt, [0, 0.07], [0, 6 * S]) }
      : { sx: interpolate(rt, [0.07, 0.49], [1.06, 1], { ...clamp, easing: E.backOut }), sy: interpolate(rt, [0.07, 0.49], [0.9, 1], { ...clamp, easing: E.backOut }), dy: interpolate(rt, [0.07, 0.49], [6 * S, 0], { ...clamp, easing: E.backOut }) })
    : { sx: 1, sy: 1, dy: 0 };
  // the flight: a thrown arc whose top is the hover point (1058, 202), 1.5 s
  const HOV = { x: 1058 * S, y: 202 * S };
  const flightT = Math.min(1, Math.max(0, rt / 1.5));
  const DX = HOV.x - muzzle.x, rise = (2 * (muzzle.y - HOV.y)) / DX;
  const c = (HOV.y - muzzle.y + rise * DX) / (DX * DX);
  const fpos = (t: number) => ({ x: muzzle.x + DX * t, y: muzzle.y - rise * DX * t + c * DX * DX * t * t });
  const fp = fpos(flightT), fq = fpos(Math.min(1, flightT + 0.01));
  const heading = Math.atan2(fq.y - fp.y, fq.x - fp.x);
  const tilt = Math.max(-14, Math.min(14, ((heading * 180) / Math.PI + 40) * 0.2));
  const flyH = 130 * S * Math.min(1, 0.6 + flightT * 1.6);
  const hovering = rt >= 1.5;
  const popK = fireAt === null ? 1 : interpolate(rt, [1.5, 1.5 + 0.26], [0.85, 1], { ...clamp, easing: E.backOut });
  const poseH = 242 * (130 / 210) * (62 / 53.5) * 1.08 * S * popK;
  const bob = Math.sin((sec / 1.5) * Math.PI) * 7 * S;
  const sway = Math.sin((sec / 2.4) * Math.PI) * 3;

  // the plane passes left to right along the top band in 6.5 s
  const planes = planeAt.map((p, i) => {
    const k = (frame - p) / (6.5 * FPS);
    if (k < 0 || k > 1) return null;
    const x = -180 * S + k * (W + 360 * S);
    return <Figure key={i} src={g('enemies/enemy_bomber.png')} x={x} y={(40 + 33 + Math.sin(k * Math.PI * 4) * 6) * S} h={66 * S} ar={AR.bomber} flip breathe={0} style={{ rotate: '-5deg' }} />;
  });
  const vacaX = vacaAt === null ? 302 * S : interpolate(frame, [vacaAt, vacaAt + 1.9 * FPS], [-170 * S, 302 * S], { ...clamp, easing: Easing_sineOut });

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#10140f' }}>
      <Layer cam={cam} p={0.55} bounds={[-W * 0.02 + drift, -H * 0.02, W * 1.02 + drift, H * 1.02]}>
        <Img src={g('title/title_bg.png')} style={{ position: 'absolute', left: -W * 0.02 + drift, top: -H * 0.02, width: W * 1.04, height: H * 1.04, filter: grade }} />
      </Layer>
      {showSky && (
        <Layer cam={cam} p={0.7} style={{ filter: grade }}>
          {planes}
          <Figure src={g('enemies/enemy_balloon.png')} x={1222 * S} y={(96 + 70) * S + Math.sin((sec / 2.3) * Math.PI) * 9 * S} h={140 * S} ar={AR.balloon} breathe={0} style={{ rotate: `${Math.sin((sec / 3.9) * Math.PI) * 2.5}deg` }} />
          <Figure src={g('enemies/enemy_vaca.png')} x={vacaX} y={(154 + 69) * S + Math.sin((sec / 1.9) * Math.PI) * 8 * S} h={138 * S} ar={AR.vaca} breathe={0} style={{ rotate: `${Math.sin((sec / 3) * Math.PI) * 4}deg` }} />
        </Layer>
      )}
      <Layer cam={cam} p={0.92} style={{ filter: grade }}>
        {showEnemies && ENEMIES.map((e, i) => (
          <Figure key={e.key} seed={i + 3} src={g(`enemies/enemy_${e.key}.png`)} x={e.x * S} y={e.y * S} h={e.h * S} flip={e.flip} style={{ zIndex: Math.round(e.d * 100) }} />
        ))}
      </Layer>
      <Layer cam={cam} p={1} style={{ filter: grade }}>
        {showHeroes && (
          <>
            <Figure seed={1} src={g('title/title_wizard.png')} x={138 * S} y={568 * S} h={372 * S} ar={AR.wizard} />
            <OrbGlow x={138 * S + (0.315 - 0.5) * 372 * S * AR.wizard} y={568 * S - (1 - 0.095) * 372 * S} />
            <Figure seed={2} src={g('title/title_archer.png')} x={332 * S} y={566 * S} h={300 * S} ar={AR.archer} />
          </>
        )}
        {/* the mortar: idle (loaded) until it fires, then the firing picture, with its recoil */}
        <div style={{ position: 'absolute', left: M.x, top: M.y + recoil.dy, width: 0, height: 0, scale: `${recoil.sx} ${recoil.sy}`, transformOrigin: '0 0' }}>
          {!fired
            ? <Img src={g('title/bld_mortar_lv4_r.png')} style={{ position: 'absolute', height: M.idleH, left: -0.486 * M.idleH * AR.mortarIdle, top: -M.idleH }} />
            : <Img src={g('title/title_mortar_fire.png')} style={{ position: 'absolute', height: M.fireH, left: -0.456 * M.fireH * AR.mortarFire, top: -M.fireH }} />}
        </div>
        <Figure seed={4} src={g('title/villager_gnome.png')} x={62 * S} y={714 * S} h={235 * S} ar={AR.gnome} />
        {fireAt !== null && rt >= 0 && (
          <>
            <Burst at={fireAt} x={muzzle.x} y={muzzle.y} count={14} angle={-40} spread={20} speed={[50, 170]} life={[0.7, 1.1]} size={[22, 40]} grow={3} gravity={-30} colors={['#d8d4cc', '#b8b2a8', '#eeeae2']} seed="smoke" />
            <Burst at={fireAt} x={muzzle.x} y={muzzle.y} count={18} angle={-40} spread={26} speed={[160, 360]} life={[0.3, 0.6]} size={[7, 12]} gravity={380} colors={['#ffd27a', '#ff9a3c', '#fff1b0']} additive seed="spark" />
            <MuzzleFlash at={fireAt} x={muzzle.x} y={muzzle.y} />
          </>
        )}
        {fired && <Wisps x={muzzle.x} y={muzzle.y} from={fireAt ?? -999} />}
        {fireAt !== null && rt >= 0 && !hovering && (
          <Img src={g('title/title_flyer.png')} style={{ position: 'absolute', left: fp.x - (flyH * AR.flyer) / 2, top: fp.y - flyH / 2, height: flyH, rotate: `${tilt}deg` }} />
        )}
        {(hovering || fireAt === null) && (
          <Img src={g('title/title_flyer_pose.png')} style={{ position: 'absolute', left: HOV.x - (poseH * AR.flyerPose) / 2, top: HOV.y - poseH / 2 - bob, height: poseH, rotate: `${-3 + sway}deg` }} />
        )}
      </Layer>
      {embers > 0 && <Embers opacity={embers} />}
      <Vignette />
      {children}
    </AbsoluteFill>
  );
};

const Easing_sineOut = (t: number) => Math.sin((t * Math.PI) / 2);

/** Where the mortar's man is `rt` seconds after the shot (trailer px): the same arc TitleWorld draws. */
export const flightAt = (rt: number) => {
  const muzzle = { x: 150 * S + 100 * 0.68 * S, y: 714 * S - 329 * 0.68 * S };
  const HOV = { x: 1058 * S, y: 202 * S };
  const t = Math.min(1, Math.max(0, rt / 1.5));
  const DX = HOV.x - muzzle.x, rise = (2 * (muzzle.y - HOV.y)) / DX;
  const c = (HOV.y - muzzle.y + rise * DX) / (DX * DX);
  return { x: muzzle.x + DX * t, y: muzzle.y - rise * DX * t + c * DX * DX * t * t };
};

const OrbGlow: React.FC<{ x: number; y: number }> = ({ x, y }) => {
  const frame = useCurrentFrame();
  const k = 0.5 - 0.5 * Math.cos((frame / (0.9 * FPS)) * Math.PI);
  const s = 70 * S * (1 + 0.45 * k);
  return <div style={{ position: 'absolute', left: x - s / 2, top: y - s / 2, width: s, height: s, borderRadius: '50%', mixBlendMode: 'screen',
    background: 'radial-gradient(circle, rgba(180,92,255,0.95) 0%, rgba(180,92,255,0.5) 35%, rgba(180,92,255,0) 70%)', opacity: 0.55 + 0.4 * k }} />;
};

const MuzzleFlash: React.FC<{ at: number; x: number; y: number }> = ({ at, x, y }) => {
  const frame = useCurrentFrame();
  const k = (frame - at) / (0.2 * FPS);
  if (k < 0 || k > 1) return null;
  const s = 64 * S * (0.4 + 2.0 * (1 - Math.pow(1 - k, 2)));
  return <div style={{ position: 'absolute', left: x - s / 2, top: y - s / 2, width: s, height: s, borderRadius: '50%', mixBlendMode: 'screen',
    background: 'radial-gradient(circle, rgba(255,240,200,1) 0%, rgba(255,210,122,0.8) 35%, rgba(255,210,122,0) 70%)', opacity: 1 - k }} />;
};

/** Smoke curling from the barrel after the shot (a puff every 0.26 s, each living 1.7 s). */
const Wisps: React.FC<{ x: number; y: number; from: number }> = ({ x, y, from }) => {
  const frame = useCurrentFrame();
  const every = 0.26 * FPS, life = 1.7 * FPS;
  const out: React.ReactNode[] = [];
  const first = Math.max(0, Math.floor((frame - life - from) / every));
  for (let n = first; ; n++) {
    const born = from + n * every;
    if (born > frame) break;
    const k = (frame - born) / life;
    if (k > 1) continue;
    const a = ((-40 - 30 + ((n * 37) % 35)) * Math.PI) / 180;
    const v = (12 + ((n * 13) % 22)) * S * (life / FPS);
    const s = 24 * S * (0.3 + 1.0 * k) * 1.5;
    out.push(<div key={n} style={{ position: 'absolute', left: x + Math.cos(a) * v * k - s / 2, top: y + Math.sin(a) * v * k - 18 * S * k * k - s / 2, width: s, height: s, borderRadius: '50%',
      background: 'radial-gradient(circle, rgba(225,221,212,0.8) 0%, rgba(225,221,212,0) 70%)', opacity: 0.35 * (1 - k) }} />);
  }
  return <>{out}</>;
};
