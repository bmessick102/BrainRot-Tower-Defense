// Scene 8 (79.7 - 84.6 s): the battle music breaks; the title world returns at dusk. At 81.0 s the startup jingle (V2)
// plays again and the logo drops in with the game's own Bounce.easeOut drop (1.3 s): its first three contacts land
// on the jingle's hit and the two notes after it (82.02, 82.49, 82.71 s). Then the team credit.
// Scene 9 (84.6 - 89.6 s): Play Now (with Brady's "Play Now" voice): the live address, a QR code that opens it, and
// the credits.
import React from 'react';
import { AbsoluteFill, Img, interpolate, useCurrentFrame } from 'remotion';
import { TitleWorld } from '../components/TitleWorld';
import { Burst, Flash, Glint, Rays, Ring, Shake } from '../components/fx';
import { g, GameButton, GameText } from '../components/ui';
import { PLAY_URL, QR } from '../components/QR';
import { C, E, clamp } from '../theme';
import { FPS, JINGLE, REPRISE_AT, SCENES, f } from '../timing';

const START = SCENES.title[0];
const lf = (t: number) => f(t) - f(START);
const DROP_MS = 1300;
const DROP_AT = lf(REPRISE_AT + JINGLE.hit) - Math.round((0.3636 * DROP_MS * FPS) / 1000); // first contact on the hit
const LAND = lf(REPRISE_AT + JINGLE.hit);
const LOGO_AR = 1640 / 873;

/** The logo at its big reveal spot (center x, y, width) and its end-card spot. */
export const LOGO_BIG = { x: 960, y: 450, w: 1160 };
export const LOGO_CARD = { x: 960, y: 250, w: 760 };

export const S7Title: React.FC = () => {
  const frame = useCurrentFrame();
  const len = f(SCENES.title[1]) - f(START);
  const t = Math.max(0, Math.min(1, (frame - DROP_AT) / ((DROP_MS / 1000) * FPS)));
  const y = frame < DROP_AT ? -500 : interpolate(E.bounceOut(t), [0, 1], [-500, LOGO_BIG.y]);
  const pulse = frame > DROP_AT + f(1.3) ? 1 + 0.03 * (0.5 - 0.5 * Math.cos(((frame - DROP_AT - f(1.3)) / (1.5 * FPS)) * Math.PI)) : 1;
  // the last half second: the logo glides up to the end-card spot (scene 8 starts with it there)
  const toCard = interpolate(frame, [len - f(0.55), len], [0, 1], { ...clamp, easing: E.inOut });
  const lx = LOGO_BIG.x, ly = interpolate(toCard, [0, 1], [y, LOGO_CARD.y]), lw = interpolate(toCard, [0, 1], [LOGO_BIG.w, LOGO_CARD.w]);
  const dusk = interpolate(frame, [0, f(1.2)], [0.75, 0.5], clamp);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <Shake at={LAND} len={16} amp={16}>
        <AbsoluteFill style={{ filter: `blur(${interpolate(frame, [LAND, LAND + 20], [0, 4], clamp)}px)` }}>
          <TitleWorld fireAt={null} night={dusk} cam={{ x: 960, y: 560, z: interpolate(frame, [0, len], [1.16, 1.06], clamp) }} planeAt={[f(0.4)]}>
            <Rays x={960} y={LOGO_BIG.y} opacity={interpolate(frame, [LAND, LAND + 30], [0, 0.55], clamp)} />
          </TitleWorld>
        </AbsoluteFill>
        <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 30%, rgba(0,0,0,0.45) 100%)' }} />
        <Ring at={LAND} x={960} y={LOGO_BIG.y + 160} len={26} r0={260} r1={1100} color="rgba(255,226,140,0.6)" width={12} />
        <Burst at={LAND} x={960} y={LOGO_BIG.y + 120} count={40} angle={-90} spread={80} speed={[200, 620]} life={[0.5, 1.1]} size={[6, 14]} gravity={600} colors={['#ffd27a', '#fff1b0', '#ffb347', '#d9a0ff']} additive seed="logo" />
        {frame >= DROP_AT && (
          <div style={{ position: 'absolute', left: lx - lw / 2, top: ly - lw / LOGO_AR / 2, width: lw, height: lw / LOGO_AR, scale: `${pulse}` }}>
            <Img src={g('title/title_logo.png')} style={{ width: '100%', height: '100%', filter: 'drop-shadow(0 18px 30px rgba(0,0,0,0.55))' }} />
            <div style={{ position: 'absolute', inset: 0, WebkitMaskImage: `url(${g('title/title_logo.png')})`, WebkitMaskSize: '100% 100%', maskImage: `url(${g('title/title_logo.png')})`, maskSize: '100% 100%' }}>
              <Glint at={LAND + f(0.9)} len={44} />
            </div>
          </div>
        )}
        <div style={{ position: 'absolute', left: 0, right: 0, top: LOGO_BIG.y + 340, display: 'flex', justifyContent: 'center',
          flexDirection: 'column', alignItems: 'center', gap: 10,
          opacity: interpolate(frame, [LAND + f(0.75), LAND + f(0.75) + 12], [0, 1], clamp) * (1 - toCard) }}>
          <GameText size={52}>Created by Tung Tung Tung Team</GameText>
          <GameText size={38} color={C.gold}>Members: Brady, Cole, Rob, Nathan</GameText>
        </div>
      </Shake>
      <Flash at={0} len={22} peak={1} />
      <Flash at={LAND} len={12} peak={0.55} color="#fff3d0" />
    </AbsoluteFill>
  );
};

export const S8PlayNow: React.FC = () => {
  const frame = useCurrentFrame();
  const pop = (at: number) => interpolate(frame, [at, at + 16], [0.3, 1], { ...clamp, easing: E.backOut });
  const fade = (at: number) => interpolate(frame, [at, at + 8], [0, 1], clamp);
  const pulse = 1 + 0.035 * (0.5 - 0.5 * Math.cos((Math.max(0, frame - 30) / (0.75 * FPS)) * Math.PI));
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <AbsoluteFill style={{ filter: 'blur(4px)' }}>
        <TitleWorld fireAt={null} night={0.5} cam={{ x: 960, y: 560, z: 1.06 }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0.05) 25%, rgba(0,0,0,0.55) 100%)' }} />
      <Img src={g('title/title_logo.png')} style={{ position: 'absolute', left: LOGO_CARD.x - LOGO_CARD.w / 2, top: LOGO_CARD.y - LOGO_CARD.w / LOGO_AR / 2, width: LOGO_CARD.w,
        filter: 'drop-shadow(0 18px 30px rgba(0,0,0,0.55))' }} />
      {/* left: Play Now + the address; right: the QR in a game window */}
      <div style={{ position: 'absolute', left: 230, top: 520, display: 'flex', flexDirection: 'column', alignItems: 'center', width: 900 }}>
        <div style={{ scale: `${pop(4) * pulse}`, opacity: fade(4) }}>
          <GameButton label="PLAY NOW" size={118} />
        </div>
        <GameText size={46} style={{ marginTop: 44, opacity: fade(14) }}>bmessick102.github.io/BrainRot-Tower-Defense</GameText>
        <GameText size={34} color={C.gold} style={{ marginTop: 16, opacity: fade(20) }}>Play in your browser. Nothing to install.</GameText>
      </div>
      <div style={{ position: 'absolute', left: 1250, top: 470, scale: `${pop(10)}`, opacity: fade(10), transformOrigin: '50% 30%' }}>
        <div style={{ width: 400, borderRadius: 22, border: `6px solid ${C.frame}`, background: `linear-gradient(${C.body} 55%, ${C.bodyShade})`, overflow: 'hidden',
          boxShadow: '0 14px 0 rgba(0,0,0,0.35), 0 24px 60px rgba(0,0,0,0.45)' }}>
          <div style={{ background: `linear-gradient(${C.headerLight}, ${C.header})`, padding: '10px 0 12px', borderBottom: `5px solid ${C.frame}`, display: 'flex', justifyContent: 'center' }}>
            <GameText size={40}>Scan to play</GameText>
          </div>
          <div style={{ padding: 26, display: 'flex', justifyContent: 'center' }}>
            <div style={{ borderRadius: 10, overflow: 'hidden', border: `4px solid ${C.frame}` }}><QR text={PLAY_URL} size={330} /></div>
          </div>
        </div>
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 30, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, opacity: fade(22) }}>
        <GameText size={40}>Created by Tung Tung Tung Team</GameText>
        <GameText size={30} color={C.gold}>Members: Brady, Cole, Rob, Nathan</GameText>
        <GameText size={22} color={C.body}>Menu music: "Bomboclat Wallahi" by TR3N TEN</GameText>
      </div>
    </AbsoluteFill>
  );
};
