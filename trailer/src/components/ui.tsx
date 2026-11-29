// Text and panels in the game's UI language: Lilita One with a heavy black outline, stone windows with a dark frame
// and a slate header, glossy beveled buttons, the blue shop card.
import React from 'react';
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { Video } from '@remotion/media';
import { C, E, clamp, gameText } from '../theme';
import { FPS } from '../timing';

export const g = (p: string) => staticFile(`game/${p}`);

/** One line of the game's outlined display text. */
export const GameText: React.FC<{ size: number; color?: string; style?: React.CSSProperties; children: React.ReactNode }> = ({ size, color, style, children }) => (
  <div style={{ ...gameText(size, color), ...style }}>{children}</div>
);

/**
 * A kinetic caption: each word slams in (scale 1.7 -> 1 with overshoot, a small tilt) on its own frame, then the
 * line holds and slides out. `at` = frame of each word (local), `out` = frame it leaves.
 */
export const Caption: React.FC<{ words: string[]; at: number[]; out: number; size?: number; color?: string; kicker?: string; kickerColor?: string;
  x?: number; y?: number; align?: 'left' | 'center' }> = ({ words, at, out, size = 118, color = C.white, kicker, kickerColor = C.gold, x = 120, y = 640, align = 'left' }) => {
  const frame = useCurrentFrame();
  const leave = interpolate(frame, [out - 8, out], [0, 1], { ...clamp, easing: E.in });
  if (frame < at[0] - 1) return null;
  return (
    <div style={{ position: 'absolute', left: align === 'left' ? x : 0, right: align === 'center' ? 0 : undefined, top: y, display: 'flex', flexDirection: 'column',
      alignItems: align === 'left' ? 'flex-start' : 'center', opacity: 1 - leave, translate: `${-leave * 60}px 0` }}>
      {kicker && (
        <div style={{ ...gameText(44, kickerColor), marginBottom: 6, opacity: interpolate(frame, [at[0], at[0] + 10], [0, 1], clamp),
          translate: `${interpolate(frame, [at[0], at[0] + 14], [-40, 0], { ...clamp, easing: E.punch })}px 0` }}>{kicker}</div>
      )}
      <div style={{ display: 'flex', gap: size * 0.06 }}>
        {words.map((w, i) => {
          const t = frame - at[i];
          if (t < 0) return <div key={i} style={{ ...gameText(size, color), opacity: 0 }}>{w}</div>;
          const s = interpolate(t, [0, 9, 16], [1.7, 0.94, 1], { ...clamp, easing: E.punch });
          const r = interpolate(t, [0, 12], [i % 2 ? 6 : -6, 0], { ...clamp, easing: E.punch });
          return <div key={i} style={{ ...gameText(size, color), scale: `${s}`, rotate: `${r}deg`, opacity: interpolate(t, [0, 3], [0, 1], clamp), transformOrigin: '50% 70%' }}>{w}</div>;
        })}
      </div>
    </div>
  );
};

/**
 * A window shot: the clip shrunk to 85% at the top of the frame (so the game window it shows is never covered),
 * and the caption in a dark band underneath.
 */
export const BandShot: React.FC<{ clip: string; from?: number; len: number; words: string[]; at: number[]; kicker?: string; size?: number }> = ({ clip, from = 0, len, words, at, kicker, size = 80 }) => (
  <AbsoluteFill style={{ background: 'linear-gradient(#10140f 70%, #1b1712)' }}>
    <Clip name={clip} from={from} len={len} z0={0.83} z1={0.845} ox={50} oy={0} />
    <AbsoluteFill style={{ background: 'linear-gradient(transparent 82%, rgba(0,0,0,0.65) 86%)' }} />
    <Caption words={words} at={at} out={len + 30} kicker={kicker} size={size} x={0} y={kicker ? 905 : 950} align="center" />
  </AbsoluteFill>
);

/** The game's window: light stone body, dark frame, slate header band with a white title. */
export const GameWindow: React.FC<{ title: string; width: number; children?: React.ReactNode; style?: React.CSSProperties; headerColor?: string }> = ({ title, width, children, style, headerColor = C.header }) => (
  <div style={{ width, borderRadius: 22, border: `6px solid ${C.frame}`, background: `linear-gradient(${C.body} 55%, ${C.bodyShade})`, overflow: 'hidden',
    boxShadow: '0 14px 0 rgba(0,0,0,0.35), 0 24px 60px rgba(0,0,0,0.45)', ...style }}>
    <div style={{ background: `linear-gradient(${C.headerLight}, ${headerColor})`, padding: '14px 26px 16px', borderBottom: `5px solid ${C.frame}`, display: 'flex', justifyContent: 'center' }}>
      <div style={gameText(50)}>{title}</div>
    </div>
    {children}
  </div>
);

/** A glossy beveled button like the game's (green by default). */
export const GameButton: React.FC<{ label: string; color?: string; size?: number; style?: React.CSSProperties }> = ({ label, color = C.green, size = 64, style }) => (
  <div style={{ display: 'inline-flex', padding: `${size * 0.32}px ${size * 0.7}px ${size * 0.4}px`, borderRadius: size * 0.42, border: `${Math.round(size / 11)}px solid ${C.frame}`,
    background: `linear-gradient(rgba(255,255,255,0.45), rgba(255,255,255,0.08) 48%, rgba(0,0,0,0) 52%, rgba(0,0,0,0.18)), ${color}`,
    boxShadow: `inset 0 -${size * 0.12}px 0 rgba(0,0,0,0.25), 0 ${size * 0.12}px 0 rgba(0,0,0,0.45)`, ...style }}>
    <div style={gameText(size)}>{label}</div>
  </div>
);

/**
 * Recorded gameplay (public/clips/<name>.mp4, 1920 x 1080 at 60 fps, captured by scripts/capture). `from` skips into
 * the clip (frames), `rate` changes its speed, and a slow push-in can be added (zoom from z0 to z1 around ox, oy).
 */
export const Clip: React.FC<{ name: string; from?: number; rate?: number; z0?: number; z1?: number; ox?: number; oy?: number; len: number; style?: React.CSSProperties; grade?: string }> = ({
  name, from = 0, rate = 1, z0 = 1, z1 = 1, ox = 50, oy = 50, len, style, grade
}) => {
  const frame = useCurrentFrame();
  const z = interpolate(frame, [0, len], [z0, z1], clamp);
  return (
    <AbsoluteFill style={{ overflow: 'hidden', ...style }}>
      <AbsoluteFill style={{ scale: `${z}`, transformOrigin: `${ox}% ${oy}%`, filter: grade }}>
        <Video src={staticFile(`clips/${name}.mp4`)} trimBefore={Math.max(0, from)} playbackRate={rate} muted objectFit="cover" style={{ width: '100%', height: '100%' }} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** A character name plate in the blue shop-card style, with a gold kicker line under it. */
export const NamePlate: React.FC<{ name: string; sub?: string; at: number; x: number; y: number; size?: number; anchor?: 'left' | 'right' | 'center' }> = ({ name, sub, at, x, y, size = 58, anchor = 'left' }) => {
  const frame = useCurrentFrame();
  const t = frame - at;
  if (t < 0) return null;
  const s = interpolate(t, [0, 10, 18], [0.4, 1.08, 1], { ...clamp, easing: E.punch });
  const tx = anchor === 'left' ? '0' : anchor === 'right' ? '-100%' : '-50%';
  return (
    <div style={{ position: 'absolute', left: x, top: y, translate: `${tx} 0`, scale: `${s}`, transformOrigin: anchor === 'left' ? '0 50%' : anchor === 'right' ? '100% 50%' : '50% 50%',
      opacity: interpolate(t, [0, 4], [0, 1], clamp), display: 'flex', flexDirection: 'column', alignItems: anchor === 'right' ? 'flex-end' : anchor === 'left' ? 'flex-start' : 'center' }}>
      <div style={{ padding: `${size * 0.18}px ${size * 0.42}px ${size * 0.24}px`, borderRadius: size * 0.3, border: `${Math.round(size / 10)}px solid ${C.cardEdge}`,
        background: `linear-gradient(${C.cardTop}, ${C.cardBottom})`, boxShadow: `0 ${size * 0.1}px 0 rgba(0,0,0,0.45)` }}>
        <div style={gameText(size)}>{name}</div>
      </div>
      {sub && <div style={{ ...gameText(size * 0.62, C.gold), marginTop: size * 0.14, opacity: interpolate(t, [6, 12], [0, 1], clamp) }}>{sub}</div>}
    </div>
  );
};

/** A picture that pops in (Back.easeOut) at `at`, optionally bobbing. */
export const PopImg: React.FC<{ src: string; at: number; x: number; y: number; h: number; flip?: boolean; bob?: number; style?: React.CSSProperties }> = ({ src, at, x, y, h, flip, bob = 0, style }) => {
  const frame = useCurrentFrame();
  const t = frame - at;
  if (t < 0) return null;
  const s = interpolate(t, [0, 14], [0.2, 1], { ...clamp, easing: E.backOut });
  const dy = bob ? Math.sin((frame / FPS) * Math.PI * 0.8) * bob : 0;
  return <Img src={src} style={{ position: 'absolute', left: x, top: y + dy, height: h, translate: '-50% -100%', transformOrigin: '50% 100%', scale: `${flip ? -s : s} ${s}`, ...style }} />;
};
