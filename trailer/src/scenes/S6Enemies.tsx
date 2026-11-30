// Scene 6 (53.4 - 72.4 s in trailer time, attack music):
// 1. the 8 wave enemies on one screen (two rows of four), popping in one per beat with a short line each;
// 2. MERGE YOUR TOWERS: all 10 merges recorded in the game (h_merge_<type>.mp4: the partner tapped, the flash, the
//    merged giant), the first three full screen with the merged name and its ability, then the other seven in a grid,
//    one per beat;
// 3. 6 special enemies in 3 side-by-side pairs, each with its recorded clip (e_<kind>.mp4), its ability icon, its name
//    and its ability line (src/enemies.ts).
import React from 'react';
import { AbsoluteFill, Freeze, Img, interpolate, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { Video } from '@remotion/media';
import { Embers, Flash, Vignette } from '../components/fx';
import { Clip, g, GameText } from '../components/ui';
import { HIGHLIGHT_PAIRS, Highlight, MERGES, Merge, NORMAL_ENEMIES, Enemy } from '../enemies';
import { C, E, clamp, gameText } from '../theme';
import { CLIP_FRAMES, FPS, MERGE_IMPACTS, SCENES, SHOTS, beatsIn, f } from '../timing';

const START = SCENES.enemies[0];
const lf = (t: number) => f(t) - f(START);
const S = SHOTS.enemies;
const seq = (a: number, b: number) => ({ from: lf(a), durationInFrames: f(b) - f(a) });
/** Local frames of the beats in [t0, t1) relative to t0. */
const beatFrames = (t0: number, t1: number) => beatsIn(t0, t1).map((b) => f(b) - f(t0));
/** Every h_merge clip is 130 frames, the partner tapped on frame CLIP_FRAMES.mergeTap. */
const MERGE_CLIP_LEN = 130;

/** One of the 8 wave enemies: picture, name, line. */
const Card: React.FC<{ e: Enemy; at: number; x: number; y: number; i: number }> = ({ e, at, x, y, i }) => {
  const frame = useCurrentFrame();
  const t = frame - at;
  if (t < 0) return null;
  const pop = interpolate(t, [0, 14], [0.3, 1], { ...clamp, easing: E.backOut });
  const bob = Math.sin(((frame + i * 17) / FPS) * Math.PI * 0.9) * 5;
  const w = 435, h = 390;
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

/** The 8 wave enemies: two rows of four. */
const NormalSlide: React.FC<{ len: number; beats: number[] }> = ({ len, beats }) => {
  const frame = useCurrentFrame();
  const head = interpolate(frame, [0, 12], [0, 1], { ...clamp, easing: E.punch });
  const pos = NORMAL_ENEMIES.map((_, i) => [960 + ((i % 4) - 1.5) * 455, 165 + Math.floor(i / 4) * 445]);
  return (
    <AbsoluteFill>
      <Clip name="b_front2" from={10} len={len} z0={1.12} z1={1.04} grade="brightness(0.38) saturate(0.7) blur(4px)" />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 55%, rgba(155,77,255,0.35), rgba(20,8,35,0.55) 70%)' }} />
      <Embers count={36} seed="normal" speed={1.6} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 46, display: 'flex', justifyContent: 'center', opacity: head }}>
        <GameText size={86}>Enemies</GameText>
      </div>
      {NORMAL_ENEMIES.map((e, i) => (
        <Card key={e.kind} e={e} i={i} at={beats[i] ?? beats[beats.length - 1] + 8 * (i - beats.length + 1)} x={pos[i][0]} y={pos[i][1]} />
      ))}
      <Vignette strength={0.55} />
    </AbsoluteFill>
  );
};

/** The "MERGE YOUR TOWERS" header: the words land on the first beats, then it stays over the merges (smaller in the grid). */
const MergeHeader: React.FC<{ beats: number[]; gridAt: number }> = ({ beats, gridAt }) => {
  const frame = useCurrentFrame();
  const words = ['MERGE', 'YOUR', 'TOWERS'];
  const small = interpolate(frame, [gridAt - 6, gridAt + 6], [0, 1], { ...clamp, easing: E.inOut });
  const size = 96 - small * 30;
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 34 - small * 14, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{ display: 'flex', gap: size * 0.3 }}>
        {words.map((w, i) => {
          const t = frame - (beats[i] ?? beats[0] + 8 * i);
          if (t < 0) return null;
          return <div key={w} style={{ ...gameText(size), scale: `${interpolate(t, [0, 10], [1.6, 1], { ...clamp, easing: E.punch })}`, opacity: interpolate(t, [0, 4], [0, 1], clamp) }}>{w}</div>;
        })}
      </div>
      <div style={{ ...gameText(38 - small * 12, C.gold), marginTop: 4, opacity: interpolate(frame - (beats[2] ?? 16), [4, 12], [0, 1], clamp) }}>Two top-level towers become one</div>
    </div>
  );
};

/** The merged name (in the blue name-plate style), its ability under it, and the ability's icon beside them, popping in
 *  as the merge flashes. */
const MergeTitle: React.FC<{ m: Merge; at: number; y?: number }> = ({ m, at, y = 800 }) => {
  const frame = useCurrentFrame();
  const t = frame - at;
  if (t < 0) return null;
  const size = 64;
  const s = interpolate(t, [0, 10, 18], [0.4, 1.08, 1], { ...clamp, easing: E.punch });
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: y, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 26 }}>
      <Img src={g(`ui/${m.icon}.png`)} style={{ width: 160, height: 160, objectFit: 'contain', scale: `${interpolate(t, [0, 14], [0.2, 1], { ...clamp, easing: E.backOut })}`,
        filter: 'drop-shadow(0 8px 0 rgba(0,0,0,0.5))' }} />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', scale: `${s}`, transformOrigin: '0 50%', opacity: interpolate(t, [0, 4], [0, 1], clamp) }}>
        <div style={{ padding: `${size * 0.18}px ${size * 0.42}px ${size * 0.24}px`, borderRadius: size * 0.3, border: `${Math.round(size / 10)}px solid ${C.cardEdge}`,
          background: `linear-gradient(${C.cardTop}, ${C.cardBottom})`, boxShadow: `0 ${size * 0.1}px 0 rgba(0,0,0,0.45)` }}>
          <div style={gameText(size)}>{m.name}</div>
        </div>
        <div style={{ ...gameText(size * 0.66, C.gold), marginTop: size * 0.14, marginLeft: 8, opacity: interpolate(t, [6, 12], [0, 1], clamp) }}>Ability: {m.ability}</div>
      </div>
    </div>
  );
};

/** A merge clip zoomed z (z0 -> z1 over len frames) with the merged giant (m.focus) brought toward the middle. */
const MergeVideo: React.FC<{ m: Merge; from: number; z0: number; z1: number; len: number; last?: number }> = ({ m, from, z0, z1, len, last }) => {
  const frame = useCurrentFrame();
  const z = interpolate(frame, [0, len], [z0, z1], clamp);
  const lim = ((1 - 1 / z0) / 2) * 100;
  const tx = Math.max(-lim, Math.min(lim, 50 - (m.focus[0] / 1920) * 100)), ty = Math.max(-lim, Math.min(lim, 50 - (m.focus[1] / 1080) * 100));
  const video = <Video src={staticFile(`clips/h_merge_${m.type}.mp4`)} trimBefore={from} muted objectFit="cover" style={{ width: '100%', height: '100%' }} />;
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `scale(${z}) translate(${tx}%, ${ty}%)` }}>
        {last !== undefined ? <Freeze frame={last} active={(fr) => fr >= last}>{video}</Freeze> : video}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** A full-screen merge: the clip, its push-in on the giant, and the merged name as the merge flashes (local frame `tapAt`). */
const FullMerge: React.FC<{ m: Merge; len: number; tapAt: number }> = ({ m, len, tapAt }) => (
  <AbsoluteFill>
    <MergeVideo m={m} from={CLIP_FRAMES.mergeTap - tapAt} len={len} z0={1.3} z1={1.42} />
    <AbsoluteFill style={{ background: 'linear-gradient(rgba(0,0,0,0.55), transparent 26%, transparent 66%, rgba(0,0,0,0.7))' }} />
    <MergeTitle m={m} at={tapAt + 2} />
  </AbsoluteFill>
);

/** One merge in the grid: its clip (the flash 14 frames after the tile pops, then held on its last frame), name, ability. */
const GridTile: React.FC<{ m: Merge; at: number; x: number; y: number; w: number; h: number; len: number }> = ({ m, at, x, y, w, h, len }) => {
  const frame = useCurrentFrame();
  const t = frame - at;
  if (t < 0) return null;
  const k = interpolate(t, [0, 12], [0, 1], { ...clamp, easing: E.backOut });
  const from = CLIP_FRAMES.mergeTap - 14;
  const last = MERGE_CLIP_LEN - from - 2;
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, opacity: interpolate(t, [0, 5], [0, 1], clamp), scale: `${0.7 + 0.3 * k}` }}>
      <div style={{ position: 'relative', width: w, height: h, overflow: 'hidden', borderRadius: 16, border: `5px solid ${C.frame}`, boxShadow: '0 10px 0 rgba(0,0,0,0.35)' }}>
        <Sequence from={at} layout="absolute-fill">
          <MergeVideo m={m} from={from} z0={1.8} z1={1.95} len={len} last={last} />
        </Sequence>
        <Img src={g(`ui/${m.icon}.png`)} style={{ position: 'absolute', left: 8, bottom: 8, width: 78, height: 78, objectFit: 'contain',
          scale: `${interpolate(t, [10, 22], [0.2, 1], { ...clamp, easing: E.backOut })}`, filter: 'drop-shadow(0 5px 0 rgba(0,0,0,0.5))' }} />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: 8 }}>
        <div style={gameText(m.name.length > 18 ? 30 : 34)}>{m.name}</div>
        <div style={{ ...gameText(26, C.gold), opacity: interpolate(t, [12, 20], [0, 1], clamp) }}>{m.ability}</div>
      </div>
    </div>
  );
};

/** The other seven merges: four on top, three under them, one per beat. */
const MergeGrid: React.FC<{ list: Merge[]; beats: number[]; len: number }> = ({ list, beats, len }) => {
  const w = 446, h = 300, gap = 22;
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 50%, #3a2a12, #120d06 75%)' }}>
      <Embers count={30} seed="merge" speed={1.2} />
      {list.map((m, i) => {
        const row = i < 4 ? 0 : 1, n = row ? 3 : 4, col = row ? i - 4 : i;
        const x = 960 - (n * w + (n - 1) * gap) / 2 + col * (w + gap);
        const at = beats[i] ?? beats[beats.length - 1] + 8 * (i - beats.length + 1);
        return <GridTile key={m.type} m={m} at={at} x={x} y={140 + row * 470} w={w} h={h} len={len - at} />;
      })}
    </AbsoluteFill>
  );
};

/** One side of a pair: the enemy's clip filling its half, its picture, its ability icon, name and line. */
const PairPanel: React.FC<{ e: Highlight; at: number; x: number; len: number }> = ({ e, at, x, len }) => {
  const frame = useCurrentFrame();
  const t = frame - at;
  if (t < 0) return null;
  const k = interpolate(t, [0, 12], [0, 1], { ...clamp, easing: E.punch });
  const z = interpolate(t, [0, len], [1.3, 1.2], clamp);
  return (
    <div style={{ position: 'absolute', left: x, top: 0, width: 960, height: 1080, overflow: 'hidden', opacity: k }}>
      <div style={{ position: 'absolute', inset: 0, scale: `${z}`, transformOrigin: '52% 42%' }}>
        <Sequence from={at} layout="absolute-fill">
          <Video src={staticFile(`clips/e_${e.kind}.mp4`)} trimBefore={e.from} muted objectFit="cover" style={{ width: '100%', height: '100%', objectPosition: '52% 50%' }} />
        </Sequence>
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 380, background: 'linear-gradient(transparent, rgba(0,0,0,0.85) 45%)' }} />
      <Img src={g(`enemies/enemy_${e.kind}.png`)} style={{ position: 'absolute', right: 26, bottom: 250, height: 210, scale: `${interpolate(t, [0, 14], [0.2, 1], { ...clamp, easing: E.backOut })}`,
        transformOrigin: '50% 100%', filter: 'drop-shadow(0 8px 12px rgba(0,0,0,0.7))' }} />
      <Img src={g(`ui/ui_enemy_ability_${e.kind}.png`)} style={{ position: 'absolute', left: 30, bottom: 120, height: 130, width: 130, objectFit: 'contain',
        scale: `${interpolate(t, [4, 16], [0.2, 1], { ...clamp, easing: E.backOut })}`, filter: 'drop-shadow(0 6px 0 rgba(0,0,0,0.5))' }} />
      <div style={{ position: 'absolute', left: 176, bottom: 168 }}><div style={gameText(58)}>{e.name}</div></div>
      <div style={{ position: 'absolute', left: 32, right: 32, bottom: 26, height: 90, display: 'flex', alignItems: 'center' }}>
        <div style={{ ...gameText(31, '#ffe9a8'), whiteSpace: 'normal', lineHeight: 1.15, opacity: interpolate(t, [5, 12], [0, 1], clamp) }}>{e.line}</div>
      </div>
    </div>
  );
};

const PairSlide: React.FC<{ pair: Highlight[]; len: number; beats: number[] }> = ({ pair, len, beats }) => (
  <AbsoluteFill style={{ background: '#120a1c' }}>
    {pair.map((e, i) => <PairPanel key={e.kind} e={e} at={beats[i] ?? beats[0]} x={i * 960} len={len} />)}
    <div style={{ position: 'absolute', left: 957, top: 0, width: 6, height: 1080, background: C.frame }} />
  </AbsoluteFill>
);

export const S6Enemies: React.FC = () => {
  const full: [number, number][] = [[S.merge1, S.merge2], [S.merge2, S.merge3], [S.merge3, S.grid]];
  const pairs: [number, number][] = [[S.pair1, S.pair2], [S.pair2, S.pair3], [S.pair3, S.end]];
  const mergeBeats = beatFrames(S.merge1, S.grid);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <Sequence {...seq(S.normal, S.merge1)} name="8 wave enemies">
        <NormalSlide len={f(S.merge1) - f(S.normal)} beats={beatFrames(S.normal, S.merge1).map((b) => b + 2)} />
      </Sequence>
      {full.map(([a, b], i) => (
        <Sequence key={i} {...seq(a, b)} name={`Merge ${i + 1}: ${MERGES[i].name}`}>
          <FullMerge m={MERGES[i]} len={f(b) - f(a)} tapAt={f(MERGE_IMPACTS[i]) - f(a)} />
          <Flash at={0} len={8} peak={0.45} />
        </Sequence>
      ))}
      <Sequence {...seq(S.grid, S.pair1)} name="Merges 4-10 (grid)">
        <MergeGrid list={MERGES.slice(3)} beats={beatFrames(S.grid, S.pair1).map((x) => x + 1)} len={f(S.pair1) - f(S.grid)} />
        <Flash at={0} len={8} peak={0.4} />
      </Sequence>
      <Sequence {...seq(S.merge1, S.pair1)} name="MERGE YOUR TOWERS header">
        <MergeHeader beats={mergeBeats.map((x) => x + 2)} gridAt={lf(S.grid) - lf(S.merge1)} />
      </Sequence>
      {pairs.map(([a, b], q) => (
        <Sequence key={q} {...seq(a, b)} name={`Special enemies ${q + 1}/3`}>
          <PairSlide pair={HIGHLIGHT_PAIRS[q]} len={f(b) - f(a)} beats={beatFrames(a, b).map((x) => x + 1)} />
          <Flash at={0} len={8} peak={0.45} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
