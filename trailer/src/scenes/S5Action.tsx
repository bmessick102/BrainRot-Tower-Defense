// Scene 5 (35.1 - 53.4 s, from the attack music's drop): the raid boss crashes in on the drop; the RV Lab (a perk
// researched); each hero's ability on a beat (Brisket Feast, Encore Cloak, Arcane Aegis); the Fuel Station (spells
// brewed with Shakes) and two of those spells cast; DJ Babyface's Drop the Beat; night falls. All recorded gameplay;
// hero art and names come in from the side like the game's ability slots.
import React from 'react';
import { AbsoluteFill, Img, interpolate, Sequence, useCurrentFrame } from 'remotion';
import { Flash, Shake } from '../components/fx';
import { BandShot, Caption, Clip, g, NamePlate } from '../components/ui';
import { E, clamp } from '../theme';
import { CLIP_FRAMES, SCENES, SHOTS, f, secondBeat } from '../timing';

const START = SCENES.action[0];
const lf = (t: number) => f(t) - f(START);
const S = SHOTS.action;

/** A hero ability shot: the clip placed so the ability (clip frame useAt) fires on the shot's 2nd beat. */
const HeroShot: React.FC<{ clip: string; useAt: number; t0: number; t1: number; art: string; artH: number; name: string; ability: string; icon: string }> = ({
  clip, useAt, t0, t1, art, artH, name, ability, icon
}) => {
  const frame = useCurrentFrame();
  const len = f(t1) - f(t0);
  const hitAt = secondBeat(t0, t1);
  const slide = interpolate(frame, [0, 16], [-520, 0], { ...clamp, easing: E.punch });
  const iconPop = interpolate(frame, [hitAt - 2, hitAt + 10], [0.2, 1], { ...clamp, easing: E.backOut });
  return (
    <AbsoluteFill>
      <Clip name={clip} from={Math.max(0, useAt - hitAt)} len={len} z0={1.0} z1={1.07} />
      <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(0,0,0,0.55), transparent 45%)' }} />
      <Img src={g(art)} style={{ position: 'absolute', left: 60 + slide, bottom: -10, height: artH, filter: 'drop-shadow(0 10px 30px rgba(0,0,0,0.6))' }} />
      <NamePlate name={name} sub={ability} at={6} x={120} y={110} size={60} />
      {frame >= hitAt - 2 && (
        <Img src={g(icon)} style={{ position: 'absolute', right: 120, top: 250, height: 200, scale: `${iconPop}`, filter: 'drop-shadow(0 8px 0 rgba(0,0,0,0.45))' }} />
      )}
      <Flash at={hitAt} len={8} peak={0.3} color="#fff4d6" />
    </AbsoluteFill>
  );
};

const seq = (a: number, b: number) => ({ from: lf(a), durationInFrames: f(b) - f(a) });

/** The Drop the Beat icon (ui_beat_ready), popping in when the beat drops. */
const BeatIcon: React.FC<{ at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  if (frame < at - 2) return null;
  return <Img src={g('ui/ui_beat_ready.png')} style={{ position: 'absolute', right: 120, top: 250, height: 200, scale: `${interpolate(frame, [at - 2, at + 10], [0.2, 1], { ...clamp, easing: E.backOut })}`,
    filter: 'drop-shadow(0 8px 0 rgba(0,0,0,0.45))' }} />;
};

export const S5Action: React.FC = () => (
  <AbsoluteFill style={{ background: '#000' }}>
    <Sequence {...seq(S.boss, S.rvlab)} name="The drop: the raid boss">
      <Shake at={0} len={24} amp={26}>
        <Clip name="a_boss" from={0} len={f(S.rvlab) - f(S.boss)} z0={1.18} z1={1.0} />
      </Shake>
      <Flash at={0} len={18} />
    </Sequence>
    <Sequence {...seq(S.rvlab, S.feast)} name="RV Lab: research a perk">
      <BandShot clip="f_rvlab" len={f(S.feast) - f(S.rvlab)} words={['RESEARCH', 'PERKS']} at={[6, 36]} kicker="RV Lab: perks for every building of a type" />
    </Sequence>
    <Sequence {...seq(S.feast, S.encore)} name="Brisket Feast">
      <HeroShot clip="a_feast" useAt={CLIP_FRAMES.feast} t0={S.feast} t1={S.encore} art="heroes/hero_brisket_attack.png" artH={520} name="Brisket King" ability="Brisket Feast" icon="ui/ui_feast_ready.png" />
    </Sequence>
    <Sequence {...seq(S.encore, S.aegis)} name="Encore Cloak">
      <HeroShot clip="a_encore" useAt={CLIP_FRAMES.encore} t0={S.encore} t1={S.aegis} art="heroes/hero_queen_attack.png" artH={520} name="Hatsune Queen" ability="Encore Cloak" icon="ui/ui_encore_ready.png" />
    </Sequence>
    <Sequence {...seq(S.aegis, S.fuel)} name="Arcane Aegis">
      <HeroShot clip="a_aegis" useAt={CLIP_FRAMES.aegis} t0={S.aegis} t1={S.fuel} art="heroes/bld_mageAltar_lv5.png" artH={560} name="Locklair Mage" ability="Arcane Aegis" icon="ui/ui_aegis_ready.png" />
    </Sequence>
    <Sequence {...seq(S.fuel, S.lightning)} name="Fuel Station: brew spells">
      <BandShot clip="f_fuel" from={CLIP_FRAMES.brew1 - secondBeat(S.fuel, S.lightning)} len={f(S.lightning) - f(S.fuel)} words={['BREW', 'SPELLS']} at={[6, 36]} kicker="Fuel Station: brew spells with Shakes" />
    </Sequence>
    <Sequence {...seq(S.lightning, S.freeze)} name="Spell: Lightning Strike">
      <Clip name="a_lightning" from={CLIP_FRAMES.lightning - 10} len={f(S.freeze) - f(S.lightning)} z0={1.08} z1={1.0} />
      <Caption words={['CAST', 'SPELLS']} at={[4, 14]} out={999} kicker="Energy Drink: Lightning Strike" size={104} />
      <Flash at={10} len={8} peak={0.5} color="#e9f3ff" />
    </Sequence>
    <Sequence {...seq(S.freeze, S.dj)} name="Spell: Ice Bag">
      <Clip name="a_freeze" from={CLIP_FRAMES.freeze - 8} len={f(S.dj) - f(S.freeze)} z0={1.08} z1={1.0} />
      <Caption words={['CAST', 'SPELLS']} at={[-99, -99]} out={999} kicker="Ice Bag: Freeze" kickerColor="#bfe9ff" size={104} />
    </Sequence>
    <Sequence {...seq(S.dj, S.night)} name="Drop the Beat">
      <Clip name="a_beat" from={Math.max(0, CLIP_FRAMES.beat - secondBeat(S.dj, S.night))} len={f(S.night) - f(S.dj)} z0={1.0} z1={1.08} />
      <NamePlate name="DJ Babyface" sub="Drop the Beat" at={4} x={120} y={110} size={58} />
      <BeatIcon at={secondBeat(S.dj, S.night)} />
    </Sequence>
    <Sequence {...seq(S.night, S.end)} name="Night falls">
      <Clip name="b_wide" from={0} len={f(S.end) - f(S.night)} z0={1.1} z1={1.0} />
      <Caption words={['NIGHT', 'RAIDS']} at={[secondBeat(S.night, S.end), secondBeat(S.night, S.end) + 26]} out={999} kicker="Restless enemies, +25% loot" kickerColor="#ffb3a8" />
    </Sequence>
    {[S.rvlab, S.feast, S.encore, S.aegis, S.fuel, S.lightning, S.dj, S.night].map((t) => <Flash key={t} at={lf(t)} len={6} peak={0.3} />)}
  </AbsoluteFill>
);
