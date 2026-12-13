// Game over: wave reached, Retry (loads the checkpoint from just before that wave), Quit to Title.
import Phaser from 'phaser';
import { restoreCheckpoint } from '../logic/save.js';
import { getStorage } from '../state/GameState.js';
import { Button } from '../objects/Button.js';
import { TEX } from '../assetKeys.js';
import { drawWindow, drawRibbon, drawCard, drawTray } from '../objects/uiDraw.js';
import { COLORS, bodyStyle, textStyle } from '../theme.js';
import { VIEW } from '../renderScale.js';

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOverScene');
  }

  init(data) {
    this.restartWave = data?.restartWave;
    this.rewound = data?.rewound;
    this.wave = (data && data.wave) || 0;
  }

  create() {
    const { width, height } = VIEW;
    const bg = this.add.image(width / 2, height / 2, TEX.titleBackground);
    bg.setScale(Math.max(width / bg.frame.width, height / bg.frame.height)).setTint(0x664444);
    this.add.rectangle(0, 0, width, height, 0x200000, 0.55).setOrigin(0);

    // v0.19.7 (Brady: the RV Lab / Fuel Station look): what happened on a light card with a red band, the buttons in the
    // recessed tray at the bottom.
    const pw = 640, header = 70, cardTop = 88, cardH = 150, trayH = 88, ph = cardTop + cardH + 14 + trayH + 18;
    const px = width / 2 - pw / 2, py = height / 2 - ph / 2;
    const g = this.add.graphics();
    drawWindow(g, px, py, pw, ph, { header });
    this.add.text(width / 2, py + 4 + header / 2, 'Defeat!', textStyle(44, COLORS.textBad)).setOrigin(0.5);
    drawCard(g, px + 20, py + cardTop, pw - 40, cardH, { band: COLORS.buttonDanger });
    this.add.text(width / 2, py + cardTop + 46, this.restartWave ? (this.rewound ? `Run over: back to wave ${this.restartWave}` : 'Checkpoint unavailable · last save kept') : 'Your Village Hall was destroyed', bodyStyle(25, COLORS.ink, { fontStyle: 'bold' })).setOrigin(0.5);
    drawRibbon(this.add.graphics(), width / 2, py + cardTop + 78, 280, 48);
    this.add.text(width / 2, py + cardTop + 100, `Wave reached: ${this.wave}`, textStyle(26)).setOrigin(0.5);

    const ty = py + cardTop + cardH + 14;
    drawTray(g, px + 20, ty, pw - 40, trayH);
    new Button(this, width / 2 - 140, ty + trayH / 2 - 1, 240, 62, 'Retry', () => this.retry(), { color: COLORS.buttonGood, fontSize: 26 });
    new Button(this, width / 2 + 140, ty + trayH / 2 - 1, 240, 62, 'Quit to Title', () => this.scene.start('TitleScene'), { color: COLORS.buttonDanger, fontSize: 26 });
  }

  retry() {
    if (this.restartWave) { this.scene.start('GameScene', { mode: 'retry' }); return; }
    const restored = restoreCheckpoint(getStorage());
    this.scene.start('GameScene', { mode: restored ? 'retry' : 'new' });
  }
}
