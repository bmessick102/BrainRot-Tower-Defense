import React from 'react';
import { Composition, Folder } from 'remotion';
import { SCENE_LIST, Trailer } from './Trailer';
import { FPS, H, TOTAL, W, sceneLen } from './timing';

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="iBTD-Trailer" component={Trailer} width={W} height={H} fps={FPS} durationInFrames={TOTAL} />
    <Folder name="Scenes">
      {SCENE_LIST.map(({ key, id, component }) => (
        <Composition key={key} id={id} component={component} width={W} height={H} fps={FPS} durationInFrames={sceneLen(key)} />
      ))}
    </Folder>
  </>
);
