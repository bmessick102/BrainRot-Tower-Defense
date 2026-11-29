// Scene 3 (12 - 15.1 s, the title theme crossfading into the attack music): the title world dims, the game's own
// START GAME button rises and is pressed on the beat, and we drop into the village (recorded: Start Wave pressed,
// the 30-second countdown running) with the first big hit on the attack music's strong kick.
import React from 'react';
import { AbsoluteFill, Img, interpolate, Sequence, useCurrentFrame } from 'remotion';
import { TitleWorld } from '../components/TitleWorld';
import { Flash, Ring, Shake } from '../components/fx';
import { Caption, Clip, g } from '../components/ui';
import { E, clamp } from '../theme';
import { ATTACK_BEATS, SCENES, f } from '../timing';

const START = SCENES.battle[0];
const lf = (t: number) => f(t) - f(START);
const B = ATTACK_BEATS; // 12.024 12.547 13.058 13.568 14.091 14.613 15.132 ...
const PRESS = lf(B[1]);
const DIVE = lf(B[2]);
const HIT = lf(B[4]);

export const S3Battle: React.FC = () => {
  const frame = useCurrentFrame();
  const len = f(SCENES.battle[1]) - f(START);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <Sequence durationInFrames={DIVE + 6} name="Start Game">
        <StartGame />
      </Sequence>
      <Sequence from={DIVE} durationInFrames={len - DIVE} name="Village (recorded)">
        <Shake at={HIT - DIVE} len={22} amp={20}>
          <Clip name="a_countdown" from={40} len={len - DIVE} z0={1.12} z1={1.0} />
          <Caption words={['DEFEND', 'THE', 'VILLAGE']} at={[HIT - DIVE, HIT - DIVE + 5, HIT - DIVE + 10]} out={len - DIVE + 20} size={130} align="center" y={430} />
        </Shake>
        <Flash at={0} len={14} />
        <Flash at={HIT - DIVE} len={16} peak={0.8} color="#fff6d8" />
      </Sequence>
      {frame < 0 && null}
    </AbsoluteFill>
  );
};

const StartGame: React.FC = () => {
  const frame = useCurrentFrame();
  const rise = interpolate(frame, [0, 22], [0, 1], { ...clamp, easing: E.punch });
  const press = frame >= PRESS ? interpolate(frame - PRESS, [0, 5, 16], [1, 0.9, 1.06], { ...clamp, easing: E.punch }) : 1;
  const zoomIn = interpolate(frame, [PRESS + 6, DIVE + 6], [1, 3.2], { ...clamp, easing: E.in });
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ filter: `brightness(${interpolate(frame, [0, 20], [1, 0.45], clamp)}) blur(${interpolate(frame, [0, 20], [0, 6], clamp)}px)` }}>
        <TitleWorld fireAt={null} cam={{ x: 960, y: 540, z: interpolate(frame, [0, DIVE], [1.05, 1.25], clamp) }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ scale: `${zoomIn}`, transformOrigin: '50% 56%' }}>
        <Img src={g('ui/ui_start_button.png')} style={{ position: 'absolute', left: 960, top: 600, width: 760, translate: '-50% -50%',
          scale: `${(0.6 + 0.4 * rise) * press}`, opacity: rise, filter: `brightness(${frame >= PRESS ? interpolate(frame - PRESS, [0, 4, 14], [1, 1.5, 1.15], clamp) : 1})` }} />
        <Ring at={PRESS} x={960} y={600} len={24} r0={200} r1={900} color="rgba(255,226,140,0.9)" width={18} />
      </AbsoluteFill>
      <Flash at={DIVE - 2} len={8} peak={0.9} />
    </AbsoluteFill>
  );
};
