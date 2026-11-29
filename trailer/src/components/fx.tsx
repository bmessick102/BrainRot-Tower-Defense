// Small reusable layers: embers, vignette, flashes, shake, light rays, smoke and spark bursts. All deterministic
// (seeded with remotion's random()), driven by useCurrentFrame().
import React from 'react';
import { AbsoluteFill, interpolate, random, useCurrentFrame } from 'remotion';
import { C, clamp } from '../theme';
import { FPS, W, H } from '../timing';

/** The title screen's rising embers (gold, cream and violet glowing dots). */
export const Embers: React.FC<{ count?: number; seed?: string; opacity?: number; speed?: number; size?: number }> = ({
  count = 70, seed = 'embers', opacity = 1, speed = 1, size = 1
}) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ mixBlendMode: 'screen', opacity, pointerEvents: 'none' }}>
      {new Array(count).fill(0).map((_, i) => {
        const life = (7 + random(`${seed}l${i}`) * 4) * FPS / speed;
        const t = ((frame + random(`${seed}o${i}`) * life) % life) / life;
        const x = random(`${seed}x${i}`) * W + Math.sin((frame / FPS) * (0.6 + random(`${seed}w${i}`)) + i) * 18;
        const rise = (14 + random(`${seed}r${i}`) * 20) * 1.5 * (life / FPS);
        const y = H + 20 - t * rise * 1.6;
        const s = (5 + random(`${seed}s${i}`) * 9) * size * (1 - t * 0.6);
        const col = C.ember[Math.floor(random(`${seed}c${i}`) * C.ember.length)];
        const a = interpolate(t, [0, 0.1, 0.8, 1], [0, 0.9, 0.5, 0]);
        return (
          <div key={i} style={{ position: 'absolute', left: x, top: y, width: s, height: s, borderRadius: '50%', background: col,
            boxShadow: `0 0 ${s * 2.5}px ${s}px ${col}`, opacity: a }} />
        );
      })}
    </AbsoluteFill>
  );
};

/** Dark edges, like the title backdrop's vignette (alpha 0.55 at the corners). */
export const Vignette: React.FC<{ strength?: number }> = ({ strength = 0.55 }) => (
  <AbsoluteFill style={{ pointerEvents: 'none', background: `radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(0,0,0,${strength * 0.45}) 72%, rgba(0,0,0,${strength}) 100%)` }} />
);

/** A full-frame flash that fades out over `len` frames from frame `at` (white by default). */
export const Flash: React.FC<{ at: number; len?: number; color?: string; peak?: number }> = ({ at, len = 14, color = '#fff', peak = 1 }) => {
  const frame = useCurrentFrame();
  const a = interpolate(frame, [at - 1, at, at + len], [0, peak, 0], clamp);
  if (a <= 0) return null;
  return <AbsoluteFill style={{ background: color, opacity: a, pointerEvents: 'none' }} />;
};

/** Shake its children for `len` frames from `at` (one of the trailer's few whole-frame hits). */
export const Shake: React.FC<{ at: number; len?: number; amp?: number; children: React.ReactNode }> = ({ at, len = 18, amp = 22, children }) => {
  const frame = useCurrentFrame();
  const k = frame >= at && frame < at + len ? Math.pow(1 - (frame - at) / len, 2) : 0;
  const dx = k ? (random(`sx${frame}`) - 0.5) * 2 * amp * k : 0;
  const dy = k ? (random(`sy${frame}`) - 0.5) * 2 * amp * k : 0;
  return <AbsoluteFill style={{ translate: `${dx}px ${dy}px` }}>{children}</AbsoluteFill>;
};

/** Soft god rays from a point (a light source), rotating slowly. */
export const Rays: React.FC<{ x: number; y: number; opacity?: number; color?: string; size?: number }> = ({ x, y, opacity = 0.5, color = '255,236,170', size = 2600 }) => {
  const frame = useCurrentFrame();
  const stops = new Array(24).fill(0).map((_, i) => `rgba(${color},${i % 2 ? 0 : 0.35}) ${(i * 15)}deg ${(i * 15 + 7)}deg`).join(',');
  return (
    <div style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, opacity, mixBlendMode: 'screen', pointerEvents: 'none',
      background: `conic-gradient(from ${frame * 0.12}deg, ${stops})`, WebkitMaskImage: 'radial-gradient(circle, black 0%, transparent 62%)', maskImage: 'radial-gradient(circle, black 0%, transparent 62%)' }} />
  );
};

/** A burst of soft particles from a point at frame `at` (smoke puffs or additive sparks), like the mortar's shot. */
export const Burst: React.FC<{ at: number; x: number; y: number; count?: number; angle?: number; spread?: number; speed?: [number, number];
  life?: [number, number]; size?: [number, number]; grow?: number; gravity?: number; colors: string[]; additive?: boolean; seed?: string }> = ({
  at, x, y, count = 16, angle = -40, spread = 24, speed = [160, 360], life = [0.3, 0.6], size = [10, 22], grow = 1, gravity = 0, colors, additive = false, seed = 'b'
}) => {
  const frame = useCurrentFrame();
  const t0 = (frame - at) / FPS;
  if (t0 < 0) return null;
  return (
    <AbsoluteFill style={{ mixBlendMode: additive ? 'screen' : 'normal', pointerEvents: 'none' }}>
      {new Array(count).fill(0).map((_, i) => {
        const L = life[0] + random(`${seed}L${i}`) * (life[1] - life[0]);
        if (t0 > L) return null;
        const a = ((angle + (random(`${seed}a${i}`) - 0.5) * 2 * spread) * Math.PI) / 180;
        const v = (speed[0] + random(`${seed}v${i}`) * (speed[1] - speed[0])) * 1.5;
        const px = x + Math.cos(a) * v * t0;
        const py = y + Math.sin(a) * v * t0 + 0.5 * gravity * 1.5 * t0 * t0;
        const k = t0 / L;
        const s = (size[0] + random(`${seed}s${i}`) * (size[1] - size[0])) * 1.5 * (1 + (grow - 1) * k);
        const col = colors[i % colors.length];
        return <div key={i} style={{ position: 'absolute', left: px - s / 2, top: py - s / 2, width: s, height: s, borderRadius: '50%',
          background: `radial-gradient(circle, ${col} 0%, ${col} 35%, transparent 70%)`, opacity: (1 - k) * (additive ? 1 : 0.6) }} />;
      })}
    </AbsoluteFill>
  );
};

/** A widening ring (an impact shockwave). */
export const Ring: React.FC<{ at: number; x: number; y: number; len?: number; r0?: number; r1?: number; color?: string; width?: number }> = ({
  at, x, y, len = 24, r0 = 40, r1 = 600, color = 'rgba(255,240,190,0.9)', width = 14
}) => {
  const frame = useCurrentFrame();
  const k = (frame - at) / len;
  if (k < 0 || k > 1) return null;
  const r = r0 + (r1 - r0) * (1 - Math.pow(1 - k, 3));
  return <div style={{ position: 'absolute', left: x - r, top: y - r * 0.55, width: r * 2, height: r * 1.1, borderRadius: '50%',
    border: `${width * (1 - k)}px solid ${color}`, opacity: 1 - k, pointerEvents: 'none' }} />;
};

/** A slow vertical light sweep across an element's box (one glint, not a shower). */
export const Glint: React.FC<{ at: number; len?: number }> = ({ at, len = 40 }) => {
  const frame = useCurrentFrame();
  const k = (frame - at) / len;
  if (k < 0 || k > 1) return null;
  return <AbsoluteFill style={{ background: `linear-gradient(105deg, transparent ${k * 140 - 30}%, rgba(255,255,255,0.55) ${k * 140 - 18}%, transparent ${k * 140 - 6}%)`,
    mixBlendMode: 'overlay', pointerEvents: 'none' }} />;
};
