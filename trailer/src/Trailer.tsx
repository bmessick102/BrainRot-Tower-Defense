// The whole trailer: the scenes placed on the one timeline (timing.ts) plus the soundtrack. Each scene is also its
// own composition in Root.tsx (the "Scenes" folder), so it can be previewed and edited on its own in the Studio.
import React from 'react';
import { AbsoluteFill, Sequence } from 'remotion';
import { S1Opening, TeamCard } from './scenes/S1Opening';
import { S2World } from './scenes/S2World';
import { S3Battle } from './scenes/S3Battle';
import { S4Hush, S4Reveal } from './scenes/S4Reveal';
import { S5Action } from './scenes/S5Action';
import { S6Enemies } from './scenes/S6Enemies';
import { S6Climax } from './scenes/S6Climax';
import { S7Title, S8PlayNow } from './scenes/S7Title';
import { Soundtrack } from './Soundtrack';
import { INTRO, SceneKey, TOTAL, f, sceneFrom, sceneLen } from './timing';

export const SCENE_LIST: { key: SceneKey; id: string; component: React.FC<any> }[] = [
  { key: 'opening', id: 'S1-Opening', component: S1Opening },
  { key: 'world', id: 'S2-Enter-The-World', component: S2World },
  { key: 'battle', id: 'S3-Into-Battle', component: S3Battle },
  { key: 'reveal', id: 'S4-Gameplay-Reveal', component: S4Reveal },
  { key: 'hush', id: 'S4b-Boss-Break', component: S4Hush },
  { key: 'action', id: 'S5-Action', component: S5Action },
  { key: 'enemies', id: 'S6-Enemies', component: S6Enemies },
  { key: 'climax', id: 'S7-Climax', component: S6Climax },
  { key: 'title', id: 'S8-Title-Reveal', component: S7Title },
  { key: 'playNow', id: 'S9-Play-Now', component: S8PlayNow }
];

export const Trailer: React.FC = () => (
  <AbsoluteFill style={{ background: '#000' }}>
    <Sequence durationInFrames={f(INTRO)} name="Team logo card">
      <TeamCard />
    </Sequence>
    {/* everything else, picture and sound, starts after the card */}
    <Sequence from={f(INTRO)} durationInFrames={TOTAL - f(INTRO)} name="Trailer">
      {SCENE_LIST.map(({ key, id, component: Scene }) => (
        <Sequence key={key} from={sceneFrom(key)} durationInFrames={sceneLen(key)} name={id} premountFor={60}>
          {key === 'opening' ? <S1Opening fromCard /> : <Scene />}
        </Sequence>
      ))}
      <Soundtrack />
    </Sequence>
  </AbsoluteFill>
);
