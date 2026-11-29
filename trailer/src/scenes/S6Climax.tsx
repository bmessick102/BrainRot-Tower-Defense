// Scene 7 (72.4 - 79.7 s): the night battle builds. A close-up of the Great Pyramid of Rah (the merged Tower of Rah)
// and its beam, the fight at the walls, then the camera pulls out over the whole village at 4x until the music breaks.
import React from 'react';
import { AbsoluteFill, Sequence } from 'remotion';
import { Flash } from '../components/fx';
import { Caption, Clip, NamePlate } from '../components/ui';
import { SCENES, SHOTS, f } from '../timing';

const START = SCENES.climax[0];
const lf = (t: number) => f(t) - f(START);
const S = SHOTS.climax;
const seq = (a: number, b: number) => ({ from: lf(a), durationInFrames: f(b) - f(a) });

export const S6Climax: React.FC = () => (
  <AbsoluteFill style={{ background: '#000' }}>
    <Sequence {...seq(S.rah, S.front)} name="Great Pyramid of Rah (close-up)">
      <Clip name="g_rah_close" from={30} len={f(S.front) - f(S.rah)} z0={1.0} z1={1.12} />
      <NamePlate name="Great Pyramid of Rah" sub="Two Towers of Rah, merged" at={8} x={120} y={110} size={56} />
    </Sequence>
    <Sequence {...seq(S.front, S.pull)} name="Night battle">
      <Clip name="b_front" from={40} len={f(S.pull) - f(S.front)} z0={1.06} z1={1.0} />
      <Caption words={['HOLD', 'THE', 'LINE']} at={[6, 20, 34]} out={999} align="center" y={760} />
    </Sequence>
    <Sequence {...seq(S.pull, S.end)} name="Pull out, 4x">
      <Clip name="b_wide4x" from={0} len={f(S.end) - f(S.pull)} z0={1.25} z1={1.0} />
      <Flash at={f(S.end) - f(S.pull) - 6} len={12} peak={1} />
    </Sequence>
    <Flash at={lf(S.front)} len={8} peak={0.4} />
    <Flash at={lf(S.pull)} len={10} peak={0.6} />
  </AbsoluteFill>
);
