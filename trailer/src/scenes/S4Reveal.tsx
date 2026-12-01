// Scene 4 (15.2 - 30.9 s, attack music): the core loop in recorded gameplay, one idea per shot, cut on the beat:
// build (Edit Mode), upgrade a defense, upgrade the Village Hall (its window lists what the next level unlocks),
// buy a new building in the Shop, collect Bitcoin and Shakes, defend, then rank up (wave 160 cleared: the WarLord
// league's toast and the Leaderboard), and the boss wave gathering at an entrance as a new side opens. Then the music's break (30.9 -
// 35.1 s): the raid boss rolls in, in slow motion, while its own voice line plays to the end.
import React from 'react';
import { AbsoluteFill, Freeze, interpolate, Sequence, useCurrentFrame } from 'remotion';
import { Flash, Vignette } from '../components/fx';
import { BandShot, Caption, Clip, GameText, NamePlate } from '../components/ui';
import { C, E, clamp } from '../theme';
import { LEADIN_SYNC, RANKUP_SYNC, REVEAL_FROM, SCENES, SHOTS, beatsIn, f } from '../timing';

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
const FROM = REVEAL_FROM;

const RANK_Z = 2.15, RANK_OY = 37;
/** The boss wave gathering: a slow push-in on the entrance where a new side opens (the game's "!" marker, showing the
 *  Da Baby Car, and its horn on beat 90), the picture darkening as the music settles into its break. */
const LeadIn: React.FC = () => {
  const frame = useCurrentFrame();
  const len = f(S.end) - f(S.leadin);
  const horn = f(LEADIN_SYNC.horn) - f(S.leadin);
  const dark = interpolate(frame, [0, len], [0, 0.38], clamp);
  return (
    <AbsoluteFill>
      <Clip name="j_leadin" from={FROM.leadin} len={len} z0={1.12} z1={1.32} ox={47} oy={74} />
      <AbsoluteFill style={{ background: `rgba(0,0,0,${dark})` }} />
      <Vignette strength={0.5 + dark} />
      <Caption words={['BOSS', 'WAVE', 'INCOMING']} at={[2, Math.round(horn / 2), horn - 1]} out={len + 30} color={C.textBad} kicker="Led by the raid boss" align="center" x={0} y={110} size={112} />
    </AbsoluteFill>
  );
};
/** Clearing wave 160: the game's "New league!" toast for the WarLord league (zoomed on it), then the Leaderboard. */
const RankUp: React.FC = () => {
  const lenA = f(S.leader) - f(S.rankup), lenB = f(S.leadin) - f(S.leader);
  const hold = Math.max(0, -FROM.rankup);
  return (
    <AbsoluteFill>
      {/* Framed on the toast: at 2.15x around 37% of the height the game's top banner is entirely above the frame (the
          wave was cleared by removing its enemies, so the banner's reward would read +0: it is never shown). The clip is
          held on its first frame (before the clear) for `hold` frames so the toast's first visible frame lands on beat
          88's frame. */}
      <Sequence durationInFrames={hold} name="(held: before the clear)">
        <Freeze frame={0}><Clip name="i_rankup" from={0} len={lenA} z0={RANK_Z} z1={RANK_Z} ox={50} oy={RANK_OY} /></Freeze>
      </Sequence>
      <Sequence from={hold} durationInFrames={lenA - hold} name="New league! toast">
        <Clip name="i_rankup" from={Math.max(0, FROM.rankup)} len={lenA - hold} z0={RANK_Z} z1={RANK_Z} ox={50} oy={RANK_OY} />
      </Sequence>
      <Sequence from={lenA} durationInFrames={lenB} name="Leaderboard">
        <Clip name="i_leader" from={10} len={lenB} z0={1.45} z1={1.52} ox={50} oy={27} />
        <Flash at={0} len={6} peak={0.3} />
      </Sequence>
      <AbsoluteFill style={{ background: 'linear-gradient(transparent 62%, rgba(0,0,0,0.7))' }} />
      {/* (a word shows from the frame after its `at`: each lands on its beat's frame) */}
      <Caption words={['CLIMB', 'THE', 'LEAGUES']} at={[RANKUP_SYNC.climb, RANKUP_SYNC.the, RANKUP_SYNC.leagues].map((t) => f(t) - f(S.rankup) - 1)} out={lenA + lenB + 30} kicker="WarLord League: wave 160" align="center" x={0} y={850} size={104} />
    </AbsoluteFill>
  );
};
/** A window shot (BandShot) whose caption words land on the shot's beats. */
const Band: React.FC<{ clip: string; from?: number; words: string[]; t0: number; t1: number; kicker?: string; half?: boolean }> = ({ clip, from, words, t0, t1, kicker, half }) => {
  const beats = beatsIn(t0, t1).map((b) => f(b) - f(t0) + 4);
  const at = half ? halfBeats(t0, t1, words.length) : words.map((_, i) => beats[Math.min(i, beats.length - 1)] + (i >= beats.length ? 8 : 0));
  return <BandShot clip={clip} from={from} len={f(t1) - f(t0)} words={words} kicker={kicker} at={at} />;
};
/** Caption words every half beat from the shot's start (for the 3-beat shots: every word is up well before the cut). */
const halfBeats = (t0: number, t1: number, n: number) => {
  const b = beatsIn(t0, t1); const half = b.length > 1 ? (f(b[1]) - f(b[0])) / 2 : 15;
  return Array.from({ length: n }, (_, i) => 4 + Math.round(i * half));
};

export const S4Reveal: React.FC = () => (
  <AbsoluteFill style={{ background: '#000' }}>
    <Sequence {...seq(S.build, S.upgrade)} name="Build (Edit Mode)">
      <Shot clip="c_edit" from={FROM.build} words={['BUILD', 'YOUR', 'VILLAGE']} t0={S.build} t1={S.upgrade} kicker="Edit Mode" wordBeats={halfBeats(S.build, S.upgrade, 3)} />
    </Sequence>
    <Sequence {...seq(S.upgrade, S.hall)} name="Upgrade a defense">
      <Band clip="c_upgrade" from={FROM.upgrade} words={['UPGRADE', 'EVERY', 'DEFENSE']} t0={S.upgrade} t1={S.hall} kicker="Up to Level 10" half />
    </Sequence>
    <Sequence {...seq(S.hall, S.shop)} name="Upgrade the Village Hall">
      <Band clip="d_hall" words={['UPGRADE', 'YOUR', 'VILLAGE', 'HALL']} t0={S.hall} t1={S.shop} kicker="Unlock new buildings and higher levels" />
    </Sequence>
    <Sequence {...seq(S.shop, S.collect)} name="The Shop: buy a new building">
      <Band clip="h_shop" from={FROM.shop} words={['BUILD', 'NEW', 'DEFENSES']} t0={S.shop} t1={S.collect} kicker="Open the Shop" />
    </Sequence>
    <Sequence {...seq(S.collect, S.defend)} name="Collect Bitcoin and Shakes">
      <Shot clip="d_collect" from={FROM.collect} z0={1.1} z1={1.02} ox={60} oy={35} words={['COLLECT', 'BITCOIN', 'AND', 'SHAKES']} t0={S.collect} t1={S.defend} kicker="Bitcoin Mines and Shake Collectors" wordBeats={halfBeats(S.collect, S.defend, 4)} />
    </Sequence>
    <Sequence {...seq(S.defend, S.rankup)} name="Defend">
      <Shot clip="a_battle1" from={20} words={['SURVIVE', 'ENDLESS', 'WAVES']} t0={S.defend} t1={S.rankup} z0={1.0} z1={1.08} ox={60} oy={60} />
    </Sequence>
    <Sequence {...seq(S.rankup, S.leadin)} name="Rank up: a new league">
      <RankUp />
    </Sequence>
    <Sequence {...seq(S.leadin, S.end)} name="Boss wave lead-in">
      <LeadIn />
    </Sequence>
    {[S.upgrade, S.hall, S.shop, S.collect, S.defend, S.rankup].map((t) => <Flash key={t} at={lf(t)} len={7} peak={0.35} />)}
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
