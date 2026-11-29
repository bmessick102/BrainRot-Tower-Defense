// The game's own visual language (src/theme.js in the game): Lilita One, white display text with a heavy black
// outline and drop shadow, light stone windows with a dark frame, glossy beveled buttons, the gold bar's yellow and
// the Shakes purple. Motion follows the game's tweens: Bounce.easeOut (the logo drop), Back.easeOut (pops),
// Sine.easeInOut (breathing, bobbing).
import { loadFont } from '@remotion/fonts';
import { Easing, staticFile } from 'remotion';

export const FONT_FAMILY = 'Lilita One';
export const FONT = `"${FONT_FAMILY}", "Arial Black", sans-serif`;

loadFont({ family: FONT_FAMILY, url: staticFile('game/fonts/LilitaOne-Regular.ttf'), weight: '400' });

export const C = {
  frame: '#1b1712',
  body: '#efe9dc',
  bodyShade: '#dcd4c3',
  header: '#3b434c',
  headerLight: '#4d5762',
  green: '#6cbf2c',
  greenDark: '#4f8f1f',
  orange: '#f2a227',
  red: '#e2442f',
  blue: '#3d8fe0',
  cardTop: '#9be2ff',
  cardBottom: '#2a8cd4',
  cardEdge: '#0f3a5c',
  gold: '#ffd84a',
  goldDeep: '#f2a227',
  white: '#ffffff',
  textBad: '#ff6b5b',
  textGood: '#9bf07a',
  shake: '#9b4dff',
  shakeLight: '#d7a8ff',
  shakeDark: '#6420b8',
  ember: ['#ffb347', '#ffd27a', '#fff1b0', '#d9a0ff'],
  night: '#0b1024'
};

/**
 * The game's textStyle(): a black outline of size / 5.5 and a 65% black drop shadow of size / 12. The outline is
 * built from text-shadows in a ring (round corners; -webkit-text-stroke leaves miter spikes on Lilita's corners).
 */
const outlineCache = new Map<number, string>();
const outline = (r: number, drop: number) => {
  const key = r * 1000 + drop;
  if (!outlineCache.has(key)) {
    const parts: string[] = [];
    for (const rr of [r, r * 0.66, r * 0.33]) {
      const n = Math.max(12, Math.round(rr * 2.2));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        parts.push(`${(Math.cos(a) * rr).toFixed(1)}px ${(Math.sin(a) * rr).toFixed(1)}px 0 #000`);
      }
    }
    // the drop shadow, under the outline
    const n = Math.max(12, Math.round(r * 2.2));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      parts.push(`${(Math.cos(a) * r).toFixed(1)}px ${(Math.sin(a) * r + drop).toFixed(1)}px 0 rgba(0,0,0,0.65)`);
    }
    outlineCache.set(key, parts.join(','));
  }
  return outlineCache.get(key)!;
};
export const gameText = (size: number, color = C.white): React.CSSProperties => ({
  fontFamily: FONT,
  fontSize: size,
  color,
  lineHeight: 1.05,
  textShadow: outline(Math.max(2, Math.round(size / 5.5)), Math.max(1, Math.round(size / 12))),
  letterSpacing: 0.5,
  whiteSpace: 'nowrap',
  padding: `0 ${Math.round(size / 5.5)}px`
});

// Easings (Phaser names), as Remotion easing functions
const bounceOut = (t: number) => {
  const n1 = 7.5625, d1 = 2.75;
  if (t < 1 / d1) return n1 * t * t;
  if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
  if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
  return n1 * (t -= 2.625 / d1) * t + 0.984375;
};
export const E = {
  bounceOut,
  backOut: Easing.bezier(0.34, 1.56, 0.64, 1),
  /** "Energetic bold" motion token (video-shotcraft pipeline preset): fast out, long settle. */
  punch: Easing.bezier(0.16, 1, 0.3, 1),
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
  sine: Easing.inOut(Easing.sin),
  in: Easing.bezier(0.5, 0, 0.75, 0)
};

export const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
