// The trailer's sound: the game's music, unaltered, in the game's own order (startup jingle -> title theme -> attack
// music), the jingle again under the logo, the day ambience under the end card, and the sound-effect cues (sfx.ts),
// played to its end (except Da Baby Car's line, cut after its last bass hit). Each track at one steady level; volume
// curves are only the crossfades and fades.
import React from 'react';
import { interpolate, Sequence, staticFile } from 'remotion';
import { Audio } from '@remotion/media';
import { ATTACK1, ATTACK2, ATTACK_AT, REPRISE_AT, SCENES, TITLE_AT, TOTAL_SEC, XFADE_END, f } from './timing';
import { SFX } from './sfx';
import { LEVELS, MASTER } from './levels';

const a = (p: string) => staticFile(`game/audio/${p}`);
const clampOpts = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
/** Equal-power crossfade curves (0..1). */
const fadeOut = (k: number) => Math.cos((k * Math.PI) / 2);
const fadeIn = (k: number) => Math.sin((k * Math.PI) / 2);


export const Soundtrack: React.FC = () => {
  const xf = f(XFADE_END) - f(ATTACK_AT);
  const titleLen = f(XFADE_END) - f(TITLE_AT);
  const a1Len = f(ATTACK1.end) - f(ATTACK1.at);
  const a2End = f(SCENES.title[0]) + f(1.3); // fades out through the music's own last break
  const a2Len = a2End - f(ATTACK2.at);
  return (
    <>
      {/* 0 - 4.0 s: the startup jingle (V2), whole */}
      <Sequence from={0} durationInFrames={f(4.1)} name="Music: startup jingle" layout="none">
        <Audio src={a('music_startup_jingle.mp3')} volume={MASTER * LEVELS.jingle} />
      </Sequence>
      {/* 4.05 - 15 s: the title theme, fading out over the 12 - 15 s crossfade */}
      <Sequence from={f(TITLE_AT)} durationInFrames={titleLen} name="Music: title theme" layout="none">
        <Audio src={a('music_title.mp3')} volume={(fr) => MASTER * LEVELS.title * fadeOut(interpolate(fr, [f(ATTACK_AT) - f(TITLE_AT), titleLen], [0, 1], clampOpts))} />
      </Sequence>
      {/* 12 - 31.2 s: the attack music from 30.0 s in; fades in over the crossfade, out as its quiet break starts */}
      <Sequence from={f(ATTACK1.at)} durationInFrames={a1Len} name="Music: attack (part 1)" layout="none">
        <Audio src={a('music_attack.mp3')} trimBefore={f(ATTACK1.trim)}
          volume={(fr) => MASTER * LEVELS.attack * fadeIn(interpolate(fr, [0, xf], [0, 1], clampOpts)) * fadeOut(interpolate(fr, [f(SCENES.hush[0]) - f(ATTACK1.at), a1Len], [0, 1], clampOpts))} />
      </Sequence>
      {/* 34.59 s on: the attack music again from 51.02 s in (its drop on 34.655 s, where Da Baby Car's line is cut) */}
      <Sequence from={f(ATTACK2.at)} durationInFrames={a2Len} name="Music: attack (part 2)" layout="none">
        <Audio src={a('music_attack.mp3')} trimBefore={f(ATTACK2.trim)}
          volume={(fr) => MASTER * LEVELS.attack * interpolate(fr, [0, 2], [0, 1], clampOpts) * fadeOut(interpolate(fr, [f(SCENES.title[0]) - f(ATTACK2.at), a2Len], [0, 1], clampOpts))} />
      </Sequence>
      {/* the jingle again, whole, under the logo drop */}
      <Sequence from={f(REPRISE_AT)} durationInFrames={f(4.1)} name="Music: jingle reprise" layout="none">
        <Audio src={a('music_startup_jingle.mp3')} volume={MASTER * LEVELS.jingle} />
      </Sequence>
      {/* the end card: the village's day ambience, soft */}
      {/* (it fades to silence exactly on the trailer's last frame: the audio ends cleanly at 1:30) */}
      <Sequence from={f(SCENES.playNow[0] - 0.6)} durationInFrames={f(TOTAL_SEC) - f(SCENES.playNow[0] - 0.6)} name="Ambience: day" layout="none">
        <Audio src={a('ambient_day.mp3')} volume={(fr) => MASTER * LEVELS.ambience * interpolate(fr, [0, f(1.2), f(TOTAL_SEC) - f(SCENES.playNow[0] - 0.6) - f(1.2), f(TOTAL_SEC) - f(SCENES.playNow[0] - 0.6) - 1], [0, 1, 1, 0], clampOpts)} />
      </Sequence>
      {SFX.map((s, i) => (
        <Sequence key={i} from={s.from} durationInFrames={s.len} name={`SFX: ${s.name}`} layout="none">
          <Audio src={a(s.src)} volume={s.fadeOut ? (fr) => MASTER * s.volume * interpolate(fr, [s.len - s.fadeOut, s.len], [1, 0], clampOpts) : MASTER * s.volume} />
        </Sequence>
      ))}
    </>
  );
};
