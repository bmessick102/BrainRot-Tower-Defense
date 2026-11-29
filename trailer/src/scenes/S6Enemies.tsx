// The enemies (53.4 - 72.4 s). First the 8 normal enemies on one screen, popping in one per beat with a short line
// each; then the 16 special enemies in four split screens of four, each tile popping in on a beat with its
// recorded clip (the enemy doing its ability), its name and its ability line (src/enemies.ts).
import React from 'react';
import { AbsoluteFill, Img, interpolate, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { Video } from '@remotion/media';
import { Embers, Flash, Vignette } from '../components/fx';
import { Clip, g, GameText } from '../components/ui';
import { NORMAL_ENEMIES, SPECIAL_GROUPS, Enemy } from '../enemies';
import { C, E, clamp, gameText } from '../theme';
import { FPS, SCENES, SHOTS, beatsIn, f } from '../timing';

const START = SCENES.enemies[0];
const lf = (t: number) => f(t) - f(START);
const S = SHOTS.enemies;
const seq = (a: number, b: number) => ({ from: lf(a), durationInFrames: f(b) - f(a) });
/** Local frames of the beats in [t0, t1) relative to t0. */
const beatFrames = (t0: number, t1: number) => beatsIn(t0, t1).map((b) => f(b) - f(t0));

/** One of the 8 normal enemies: picture, name, line. */
const Card: React.FC<{ e: Enemy; at: number; x: number; y: number; i: number }> = ({ e, at, x, y, i }) => {
  const frame = useCurrentFrame();
  const t = frame - at;
  if (t < 0) return null;
  const pop = interpolate(t, [0, 14], [0.3, 1], { ...clamp, easing: E.backOut });
  const bob = Math.sin(((frame + i * 17) / FPS) * Math.PI * 0.9) * 5;
  const w = 430, h = 390;
  return (
    <div style={{ position: 'absolute', left: x - w / 2, top: y, width: w, height: h, opacity: interpolate(t, [0, 5], [0, 1], clamp) }}>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 150, borderRadius: 20, border: `5px solid ${C.frame}`,
        background: 'linear-gradient(rgba(59,67,76,0.94), rgba(27,23,18,0.94))', boxShadow: '0 10px 0 rgba(0,0,0,0.35)' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 260, display: 'flex', justifyContent: 'center', alignItems: 'flex-end' }}>
        <Img src={g(`enemies/enemy_${e.kind}.png`)} style={{ maxHeight: 250, maxWidth: w - 30, objectFit: 'contain', scale: `${pop}`, translate: `0 ${bob}px`,
          transformOrigin: '50% 100%', filter: 'drop-shadow(0 12px 18px rgba(0,0,0,0.6))' }} />
      </div>
      <div style={{ position: 'absolute', left: 6, right: 6, bottom: 78, display: 'flex', justifyContent: 'center' }}>
        <div style={gameText(e.name.length > 19 ? 32 : 38)}>{e.name}</div>
      </div>
      <div style={{ position: 'absolute', left: 14, right: 14, bottom: 10, height: 66, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ ...gameText(24, '#ffe9a8'), whiteSpace: 'normal', textAlign: 'center', lineHeight: 1.15, opacity: interpolate(t, [6, 14], [0, 1], clamp) }}>{e.line}</div>
      </div>
    </div>
  );
};

const NormalSlide: React.FC<{ len: number; beats: number[] }> = ({ len, beats }) => {
  const frame = useCurrentFrame();
  const head = interpolate(frame, [0, 12], [0, 1], { ...clamp, easing: E.punch });
  return (
    <AbsoluteFill>
      <Clip name="b_front2" from={10} len={len} z0={1.12} z1={1.04} grade="brightness(0.38) saturate(0.7) blur(4px)" />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 55%, rgba(155,77,255,0.35), rgba(20,8,35,0.55) 70%)' }} />
      <Embers count={36} seed="normal" speed={1.6} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 46, display: 'flex', justifyContent: 'center', alignItems: 'baseline', gap: 26, opacity: head }}>
        <GameText size={86}>Enemies</GameText>
        <GameText size={50} color={C.gold}>8 normal, 16 special</GameText>
      </div>
      {NORMAL_ENEMIES.map((e, i) => (
        <Card key={e.kind} e={e} i={i} at={beats[i] ?? beats[beats.length - 1] + 8 * (i - beats.length + 1)} x={960 + ((i % 4) - 1.5) * 445} y={170 + Math.floor(i / 4) * 445} />
      ))}
      <Vignette strength={0.55} />
    </AbsoluteFill>
  );
};

/** One special enemy's tile: its clip, its picture in the corner, its name and its ability line. */
const Tile: React.FC<{ e: Enemy & { from: number }; at: number; x: number; y: number; len: number }> = ({ e, at, x, y, len }) => {
  const frame = useCurrentFrame();
  const t = frame - at;
  if (t < 0) return null;
  const k = interpolate(t, [0, 12], [0, 1], { ...clamp, easing: E.punch });
  const W2 = 960, H2 = 540;
  const z = interpolate(t, [0, len], [1.08, 1.0], clamp);
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: W2, height: H2, overflow: 'hidden', opacity: k, scale: `${0.9 + 0.1 * k}`,
      borderRight: `4px solid ${C.frame}`, borderBottom: `4px solid ${C.frame}` }}>
      <div style={{ position: 'absolute', inset: 0, scale: `${z}` }}>
        <Sequence from={at} layout="absolute-fill">
          <Video src={staticFile(`clips/e_${e.kind}.mp4`)} trimBefore={e.from} muted objectFit="cover" style={{ width: '100%', height: '100%' }} />
        </Sequence>
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 210, background: 'linear-gradient(transparent, rgba(0,0,0,0.82) 45%)' }} />
      <Img src={g(`enemies/enemy_${e.kind}.png`)} style={{ position: 'absolute', right: 18, bottom: 112, height: 170, scale: `${interpolate(t, [0, 14], [0.2, 1], { ...clamp, easing: E.backOut })}`,
        transformOrigin: '50% 100%', filter: 'drop-shadow(0 8px 12px rgba(0,0,0,0.7))' }} />
      <Img src={g(`ui/ui_enemy_ability_${e.kind}.png`)} style={{ position: 'absolute', left: 18, bottom: 16, height: 112, width: 112, objectFit: 'contain',
        scale: `${interpolate(t, [4, 16], [0.2, 1], { ...clamp, easing: E.backOut })}`, filter: 'drop-shadow(0 6px 0 rgba(0,0,0,0.5))' }} />
      <div style={{ position: 'absolute', left: 140, bottom: 82 }}><div style={gameText(46)}>{e.name}</div></div>
      <div style={{ position: 'absolute', left: 142, right: 24, bottom: 14, height: 66, display: 'flex', alignItems: 'center' }}>
        <div style={{ ...gameText(25, '#ffe9a8'), whiteSpace: 'normal', lineHeight: 1.15, opacity: interpolate(t, [5, 12], [0, 1], clamp) }}>{e.line}</div>
      </div>
    </div>
  );
};

const QuadSlide: React.FC<{ group: (Enemy & { from: number })[]; len: number; beats: number[] }> = ({ group, len, beats }) => (
  <AbsoluteFill style={{ background: '#120a1c' }}>
    {group.map((e, i) => <Tile key={e.kind} e={e} at={beats[i] ?? beats[beats.length - 1]} x={(i % 2) * 960} y={Math.floor(i / 2) * 540} len={len} />)}
  </AbsoluteFill>
);

export const S6Enemies: React.FC = () => {
  const quads = [[S.quad1, S.quad2], [S.quad2, S.quad3], [S.quad3, S.quad4], [S.quad4, S.end]];
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <Sequence {...seq(S.normal, S.quad1)} name="8 normal enemies">
        <NormalSlide len={f(S.quad1) - f(S.normal)} beats={beatFrames(S.normal, S.quad1).map((b) => b + 2)} />
      </Sequence>
      {quads.map(([a, b], q) => (
        <Sequence key={q} {...seq(a, b)} name={`Special enemies ${q + 1}/4`}>
          <QuadSlide group={SPECIAL_GROUPS[q]} len={f(b) - f(a)} beats={beatFrames(a, b).map((x) => x + 1)} />
          <Flash at={0} len={8} peak={0.45} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
