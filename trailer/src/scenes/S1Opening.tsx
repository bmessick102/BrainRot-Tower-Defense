// Scene 1 (0 - 3.9 s, the startup jingle): the title world before dawn. The camera starts tight on the loaded mortar
// and its gnome; on the jingle's second phrase (1.17 s) the mortar fires its one shot, exactly as on the game's
// title screen, the light comes up, and the camera follows the man up his arc to the hover (he pops into the
// arms-out pose on the phrase's last note).
import React from 'react';
import { AbsoluteFill, Img, interpolate, useCurrentFrame } from 'remotion';
import { g } from '../components/ui';
import { TitleWorld, flightAt } from '../components/TitleWorld';
import { Flash, Rays } from '../components/fx';
import { E, clamp } from '../theme';
import { FPS, JINGLE, f } from '../timing';

/** `fromCard`: the trailer opens on the team-logo card (TeamCard), so the logo is already in place at frame 0. */
export const S1Opening: React.FC<{ fromCard?: boolean }> = ({ fromCard = false }) => {
  const frame = useCurrentFrame();
  const fire = f(JINGLE.hit);
  // camera: tight on the mortar, a slow push; after the shot, pull back and tilt up to the sky, following the arc
  const push = interpolate(frame, [0, fire], [0, 1], clamp);
  const rt = (frame - fire) / FPS;
  const mortar = { x: 360 + push * 15, y: 820 - push * 10 };
  const man = flightAt(rt);
  const follow = interpolate(rt, [0, 0.7], [0, 1], { ...clamp, easing: E.inOut });
  const settle = interpolate(rt, [1.3, 2.4], [0, 1], { ...clamp, easing: E.inOut });
  const cam = {
    x: interpolate(settle, [0, 1], [interpolate(follow, [0, 1], [mortar.x, man.x]), 1300]),
    y: interpolate(settle, [0, 1], [interpolate(follow, [0, 1], [mortar.y, man.y + 60]), 430]),
    z: interpolate(rt, [-10, 0, 1.4, 2.6], [2.05, 2.17, 1.5, 1.3], clamp)
  };
  const night = interpolate(frame, [0, fire - 4, fire + f(1.1)], [1, 0.85, 0], clamp);
  const fadeIn = interpolate(frame, [0, f(JINGLE.phrase1) + 10], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <AbsoluteFill style={{ opacity: fadeIn }}>
        <TitleWorld cam={cam} fireAt={fire} showHeroes={false} showEnemies={false} night={night} vacaAt={99999} planeAt={[]} embers={1}>
          <Rays x={1720} y={-60} opacity={interpolate(frame, [fire, fire + f(1.4)], [0, 0.55], clamp)} />
        </TitleWorld>
      </AbsoluteFill>
      <Flash at={fire} len={10} peak={0.35} color="#fff3d0" />
      <TeamLogo fire={fire} fromCard={fromCard} />
    </AbsoluteFill>
  );
};

/** The team's logo (Tung Tung Tung Team), centered over the opening while the mortar fires: it scales in over the
 *  first 0.3 s, holds through the shot, and fades out as the camera starts to follow the flying man. A soft dark glow
 *  behind it keeps it readable over the painting. */
const TEAM_AR = 1093 / 1216; // the trimmed picture
const TeamLogo: React.FC<{ fire: number; fromCard: boolean }> = ({ fire, fromCard }) => {
  const frame = useCurrentFrame();
  const inK = fromCard ? 1 : interpolate(frame, [f(0.05), f(0.35)], [0, 1], { ...clamp, easing: E.punch });
  const out = interpolate(frame, [fire + f(0.25), fire + f(0.6)], [0, 1], { ...clamp, easing: E.in });
  const a = inK * (1 - out);
  if (a <= 0) return null;
  const h = 780;
  const s = (0.86 + 0.14 * inK) * (1 + 0.04 * out) * (1 + 0.015 * interpolate(frame, [fromCard ? 0 : f(0.35), fire + f(0.25)], [0, 1], clamp));
  return (
    <AbsoluteFill style={{ opacity: a, pointerEvents: 'none' }}>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 34% 46% at 50% 50%, rgba(0,0,0,0.62), rgba(0,0,0,0.38) 55%, rgba(0,0,0,0) 100%)' }} />
      <Img src={g('title/team_logo.png')} style={{ position: 'absolute', left: 960 - (h * TEAM_AR) / 2, top: 540 - h / 2, height: h, width: h * TEAM_AR, scale: `${s}`,
        filter: 'drop-shadow(0 10px 30px rgba(0,0,0,0.7))' }} />
    </AbsoluteFill>
  );
};

/** The 1-second card before the opening: the team logo, centered on black, at exactly the size and place the opening's
 *  overlay starts with, so it stays put while the opening fades in behind it. Silent. */
export const TeamCard: React.FC = () => {
  const frame = useCurrentFrame();
  const a = interpolate(frame, [0, f(0.3)], [0, 1], { ...clamp, easing: E.punch });
  const h = 780;
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <Img src={g('title/team_logo.png')} style={{ position: 'absolute', left: 960 - (h * TEAM_AR) / 2, top: 540 - h / 2, height: h, width: h * TEAM_AR, opacity: a,
        scale: `${0.94 + 0.06 * a}`, filter: 'drop-shadow(0 10px 30px rgba(0,0,0,0.7))' }} />
    </AbsoluteFill>
  );
};
