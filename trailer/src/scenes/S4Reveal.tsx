// Scene 4 (15.2 - 30.9 s, attack music): the core loop in recorded gameplay, one idea per shot, cut on the beat:
// build (Edit Mode), upgrade a defense, upgrade the Village Hall (its window lists what the next level unlocks),
// buy a new building in the Shop, collect Bitcoin and Shakes (and the gnomes who work the mines), defend. Then the music's break (30.9 -
// 35.1 s): the raid boss rolls in, in slow motion, while its own voice line plays to the end.
import React from 'react';
import { AbsoluteFill, interpolate, Sequence, useCurrentFrame } from 'remotion';
import { Flash, Vignette } from '../components/fx';
import { BandShot, Caption, Clip, GameText, NamePlate } from '../components/ui';
import { C, E, clamp } from '../theme';
import { SCENES, SHOTS, beatsIn, f } from '../timing';

const START = SCENES.reveal[0];
const lf = (t: number) => f(t) - f(START);
const S = SHOTS.reveal;

/** One beat-cut gameplay shot; its caption's words land on the shot's beats. */
const Shot: React.FC<{ clip: string; from?: number; words: string[]; t0: number; t1: number; kicker?: string; z0?: number; z1?: number; ox?: number; oy?: number; rate?: number; wordBeats?: number[] }> = ({
  clip, from = 0, words, t0, t1, kicker, z0 = 1.04, z1 = 1.0, ox, oy, rate, wordBeats
}) => {
  const len = f(t1) - f(t0);
  const beats = beatsIn(t0, t1).map((b) => f(b) - f(t0) + 4);
  const at = wordBeats ?? words.map((_, i) => beats[Math.min(i, beats.length - 1)] + (i >= beats.length ? 8 * (i - beats.length + 1) : 0));
  return (
    <AbsoluteFill>
      <Clip name={clip} from={from} len={len} z0={z0} z1={z1} ox={ox} oy={oy} rate={rate} />
      <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(0,0,0,0.5), transparent 55%)' }} />
      <Caption words={words} at={at} out={len + 30} kicker={kicker} y={620} size={words.join(' ').length > 20 ? 96 : 118} />
    </AbsoluteFill>
  );
};

const seq = (a: number, b: number) => ({ from: lf(a), durationInFrames: f(b) - f(a) });
/** A window shot (BandShot) whose caption words land on the shot's beats. */
const Band: React.FC<{ clip: string; words: string[]; t0: number; t1: number; kicker?: string }> = ({ clip, words, t0, t1, kicker }) => {
  const beats = beatsIn(t0, t1).map((b) => f(b) - f(t0) + 4);
  return <BandShot clip={clip} len={f(t1) - f(t0)} words={words} kicker={kicker} at={words.map((_, i) => beats[Math.min(i, beats.length - 1)] + (i >= beats.length ? 8 : 0))} />;
};

export const S4Reveal: React.FC = () => (
  <AbsoluteFill style={{ background: '#000' }}>
    <Sequence {...seq(S.build, S.upgrade)} name="Build (Edit Mode)">
      <Shot clip="c_edit" words={['BUILD', 'YOUR', 'VILLAGE']} t0={S.build} t1={S.upgrade} kicker="Edit Mode" />
    </Sequence>
    <Sequence {...seq(S.upgrade, S.hall)} name="Upgrade a defense">
      <Band clip="c_upgrade" words={['UPGRADE', 'EVERY', 'DEFENSE']} t0={S.upgrade} t1={S.hall} kicker="Up to Level 10" />
    </Sequence>
    <Sequence {...seq(S.hall, S.shop)} name="Upgrade the Village Hall">
      <Band clip="d_hall" words={['UPGRADE', 'YOUR', 'VILLAGE', 'HALL']} t0={S.hall} t1={S.shop} kicker="Unlock new buildings and higher levels" />
    </Sequence>
    <Sequence {...seq(S.shop, S.collect)} name="The Shop: buy a new building">
      <Band clip="h_shop" words={['BUILD', 'NEW', 'DEFENSES']} t0={S.shop} t1={S.collect} kicker="Open the Shop" />
    </Sequence>
    <Sequence {...seq(S.collect, S.gnomes)} name="Collect Bitcoin and Shakes">
      <Shot clip="d_collect" z0={1.1} z1={1.02} ox={60} oy={35} words={['COLLECT', 'BITCOIN', 'AND', 'SHAKES']} t0={S.collect} t1={S.gnomes} kicker="Bitcoin Mines and Shake Collectors" />
    </Sequence>
    <Sequence {...seq(S.gnomes, S.defend)} name="Gnomes at work">
      <Clip name="d_gnomes" from={20} len={f(S.defend) - f(S.gnomes)} z0={1.0} z1={1.06} />
      <Caption words={['COLLECT', 'BITCOIN', 'AND', 'SHAKES']} at={[-99, -99, -99, -99]} out={999} kicker="Gnomes work the mines" y={620} size={96} />
    </Sequence>
    <Sequence {...seq(S.defend, S.end)} name="Defend">
      <Shot clip="a_battle1" from={20} words={['SURVIVE', 'ENDLESS', 'WAVES']} t0={S.defend} t1={S.end} z0={1.0} z1={1.08} ox={60} oy={60} />
    </Sequence>
    {[S.upgrade, S.hall, S.shop, S.collect, S.defend].map((t) => <Flash key={t} at={lf(t)} len={7} peak={0.35} />)}
  </AbsoluteFill>
);

/** The break in the music: the raid boss (Da Baby Car) in slow motion, darkened, named, while its voice line plays. */
export const S4Hush: React.FC = () => {
  const frame = useCurrentFrame();
  const len = f(SCENES.hush[1]) - f(SCENES.hush[0]);
  const dark = interpolate(frame, [0, 10], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <Clip name="a_boss_slowmo" from={10} rate={0.68} len={len} z0={1.05} z1={1.25} grade={`brightness(${1 - dark * 0.35}) saturate(${1 - dark * 0.35}) contrast(1.1)`} />
      <Vignette strength={0.85} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 120, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <GameText size={140} color={C.textBad} style={{ scale: `${interpolate(frame, [4, 20], [1.5, 1], { ...clamp, easing: E.punch })}`, opacity: interpolate(frame, [4, 10], [0, 1], clamp) }}>
          BOSS WAVE
        </GameText>
      </div>
      <NamePlate name="Da Baby Car" sub="Raid boss" at={26} x={960} y={850} size={56} anchor="center" />
    </AbsoluteFill>
  );
};
