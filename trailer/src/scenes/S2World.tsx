// Scene 2 (3.9 - 12 s, the title theme "Bomboclat Wallahi"): the title world in full daylight. A wide dolly over the
// whole picture, a truck across the enemy crowd with their in-game names popping on the beat, then the intro cards (three towers, the Blade Gnome, the Bitcoin Mine).
import React from 'react';
import { AbsoluteFill, Img, interpolate, Sequence, useCurrentFrame } from 'remotion';
import { TitleWorld, Cam } from '../components/TitleWorld';
import { Embers, Flash, Vignette } from '../components/fx';
import { NamePlate, g, GameText } from '../components/ui';
import { C, E, clamp, gameText } from '../theme';
import { FPS, H, SCENES, TITLE_BEATS, W, f } from '../timing';

const START = SCENES.world[0];
const lf = (t: number) => f(t) - f(START); // trailer seconds -> local frame

/** Where a title-world point (trailer px, enemy layer p = 0.92) lands on screen under camera c. */
const onScreen = (c: Cam, x: number, y: number, p = 0.92) => {
  const z = 1 + (c.z - 1) * p;
  const fx = W / 2 + (c.x - W / 2) * p, fy = H / 2 + (c.y - H / 2) * p;
  return { x: (x - fx) * z + W / 2, y: (y - fy) * z + H / 2 };
};

const WIDE_END = lf(TITLE_BEATS[7]);
const CROWD_END = lf(TITLE_BEATS[13]);
const HEROES_END = lf(12.0);

export const S2World: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <Sequence durationInFrames={CROWD_END} name="World + crowd">
        <WorldShots />
      </Sequence>
      <Sequence from={CROWD_END} durationInFrames={HEROES_END - CROWD_END} name="Intro cards">
        <Heroes />
      </Sequence>
      <Flash at={0} len={12} peak={0.5} />
      <Flash at={CROWD_END} len={10} peak={0.45} />
      {frame < 0 && null}
    </AbsoluteFill>
  );
};

const WorldShots: React.FC = () => {
  const frame = useCurrentFrame();
  // 1) wide: from a little in, out to the whole title picture; 2) truck right across the crowd, tighter
  const wide = frame < WIDE_END;
  const cam: Cam = wide
    ? { x: interpolate(frame, [0, WIDE_END], [1000, 960], clamp), y: interpolate(frame, [0, WIDE_END], [560, 540], clamp), z: interpolate(frame, [0, WIDE_END], [1.22, 1.04], { ...clamp, easing: E.punch }) }
    : { x: interpolate(frame, [WIDE_END, CROWD_END], [1390, 1250], { ...clamp, easing: E.inOut }), y: 740, z: interpolate(frame, [WIDE_END, CROWD_END], [1.7, 1.6], clamp) };
  // crowd names on the title theme's beats (the in-game names, from the game's config.js)
  const names = [
    { name: 'Brr Brr Patapim', x: 985, y: 606 - 300, t: TITLE_BEATS[8] },
    { name: 'John Pork', x: 1072, y: 690 - 250, t: TITLE_BEATS[10] },
    { name: 'Tralalero Tralala', x: 1130, y: 716 - 200, t: TITLE_BEATS[12] }
  ];
  return (
    <AbsoluteFill>
      <TitleWorld cam={cam} fireAt={null} vacaAt={f(0.3)} planeAt={[f(0.2)]} />
      {!wide && names.map((n, i) => {
        // one name at a time, centered over that character's head (kept inside the frame)
        const next = names[i + 1] ? lf(names[i + 1].t) : CROWD_END;
        if (frame >= next) return null;
        const p = onScreen(cam, n.x * 1.5, n.y * 1.5);
        return <NamePlate key={i} name={n.name} at={lf(n.t)} x={Math.min(Math.max(p.x, 340), W - 340)} y={Math.max(70, p.y - 40)} size={58} anchor="center" />;
      })}
      {wide && (
        <div style={{ position: 'absolute', left: 0, right: 0, top: 70, display: 'flex', justifyContent: 'center',
          opacity: interpolate(frame, [lf(TITLE_BEATS[2]), lf(TITLE_BEATS[2]) + 10, WIDE_END - 10, WIDE_END], [0, 1, 1, 0], clamp) }}>
          <GameText size={64} color={C.gold} style={{ scale: `${interpolate(frame, [lf(TITLE_BEATS[2]), lf(TITLE_BEATS[2]) + 14], [1.4, 1], { ...clamp, easing: E.punch })}` }}>
            Welcome to the village
          </GameText>
        </div>
      )}
    </AbsoluteFill>
  );
};

/** The intro cards after the crowd, in two rows: the Litman Mortar, Gandolf Tower and Locklair Tower (named as in the
 *  game, at their top normal level, Level 5) on top; the Bitcoin Mine and the Blade Gnome (the worker gnome who works it)
 *  centered under them. Each line is from the game's own building text (src/buildingText.js). They pop in one per beat
 *  of the title theme, towers first. `ar` is the trimmed picture's width / height: each picture fits its row's box
 *  (ROWS), so the towers stand about as tall as one another. */
export const CREW = [
  { src: 'title/bld_mortar_lv5.png', ar: 1240 / 1254, name: 'Litman Mortar', line: 'Lobs shells that splash ground enemies far away.', t: TITLE_BEATS[13], row: 0, x: 960 - 560 },
  { src: 'title/bld_wizard_lv5.png', ar: 976 / 1508, name: 'Gandolf Tower', line: 'Throws fireballs that burst on impact.', t: TITLE_BEATS[14], row: 0, x: 960 },
  { src: 'title/bld_archer_lv5.png', ar: 1006 / 1461, name: 'Locklair Tower', line: 'Shoots fast arrows at ground and air enemies.', t: TITLE_BEATS[15], row: 0, x: 960 + 560 },
  { src: 'title/bld_mine_lv5.png', ar: 1365 / 1149, name: 'Bitcoin Mine', line: 'Makes Bitcoin all the time. Click it when its Bitcoin shows to collect.', t: TITLE_BEATS[16], row: 1, x: 960 - 300 },
  { src: 'title/villager_gnome.png', ar: 486 / 1231, name: 'Blade Gnome', line: 'Mines extra Bitcoin by day and repairs buildings during attacks.', t: TITLE_BEATS[17], row: 1, x: 960 + 300 }
];
/** Per row: the picture box (w x h, standing on `foot`), the name plate's top and the line's top. */
const ROWS = [
  { w: 420, h: 330, foot: 367, plate: 376, line: 462 },
  { w: 400, h: 320, foot: 860, plate: 869, line: 955 }
];
const PLATE = 48, LINE = 28, LINE_W = 520;

/** The cards pop in one by one on the beat, over the title landscape (soft focus), each with its name and its line. */
const Heroes: React.FC = () => {
  const frame = useCurrentFrame();
  const base = f(TITLE_BEATS[13]);
  const push = interpolate(frame, [0, f(12.0) - base], [1, 1.08], clamp);
  const out = interpolate(frame, [f(TITLE_BEATS[21]) - base, f(12.0) - base], [0, 1], { ...clamp, easing: E.in });
  const cardPush = 1 + (push - 1) * 0.35; // the cards drift in less than the background, so the outer ones stay inside
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <AbsoluteFill style={{ scale: `${push * (1 + out * 0.25)}`, opacity: 1 - out * 0.85 }}>
        <Img src={g('title/title_bg.png')} style={{ position: 'absolute', inset: -40, width: W + 80, height: H + 80, filter: 'blur(7px) brightness(0.62) saturate(1.1)' }} />
        <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 85%, rgba(255,214,120,0.35), transparent 60%)' }} />
        <Embers count={50} seed="hero" />
      </AbsoluteFill>
      <AbsoluteFill style={{ scale: `${cardPush * (1 + out * 0.25)}`, opacity: 1 - out * 0.85 }}>
        {CREW.map((h, i) => {
          const t = frame - (f(h.t) - base);
          if (t < 0) return null;
          const R = ROWS[h.row], x = h.x;
          const ph = Math.min(R.h, R.w / h.ar);
          const y = interpolate(t, [0, 16], [140, 0], { ...clamp, easing: E.punch });
          const s = interpolate(t, [0, 10, 18], [0.7, 1.05, 1], { ...clamp, easing: E.punch });
          const breathe = 1 + 0.02 * (0.5 - 0.5 * Math.cos((frame / (1.3 * FPS)) * Math.PI * 2 + i));
          return (
            <React.Fragment key={h.name}>
              <div style={{ position: 'absolute', left: x - 170, top: R.foot - 25, width: 340, height: 50, borderRadius: '50%', background: 'radial-gradient(rgba(0,0,0,0.55), transparent 70%)', opacity: interpolate(t, [0, 10], [0, 1], clamp) }} />
              <Img src={g(h.src)} style={{ position: 'absolute', left: x, top: R.foot - ph + y, height: ph, translate: '-50% 0', scale: `${s} ${s * breathe}`, transformOrigin: '50% 100%',
                opacity: interpolate(t, [0, 5], [0, 1], clamp), filter: 'drop-shadow(0 0 30px rgba(255,220,140,0.35))' }} />
              <NamePlate name={h.name} at={f(h.t) - base + 4} x={x} y={R.plate} size={PLATE} anchor="center" />
              <div style={{ position: 'absolute', left: x - LINE_W / 2, top: R.line, width: LINE_W, display: 'flex', justifyContent: 'center',
                opacity: interpolate(t, [10, 18], [0, 1], clamp) }}>
                <div style={{ ...gameText(LINE, C.gold), whiteSpace: 'normal', textAlign: 'center', lineHeight: 1.15 }}>{h.line}</div>
              </div>
            </React.Fragment>
          );
        })}
        <Vignette strength={0.6} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
