// Pause menu: Resume, Save, Music and Effects volume sliders (0-100%, saved to ibtd.settings), Graphics quality,
// Tips on / off (v0.18: TipsToggle.js, saved to ibtd.tips), Save and Quit (to the title screen; it saves first
// unless a wave is active: "Quit to Title" until v0.15.5).
// (v0.17: guides and tips close from their own messages, with the X on each: no Skip all button here.)
// (Achievements moved to the in-game Profile, top left: src/objects/ProfileWindow.js.)
import Phaser from 'phaser';
import { saveSettings } from '../logic/save.js';
import { getStorage } from '../state/GameState.js';
import { addVolumeSlider } from '../objects/VolumeSlider.js';
import { addGraphicsToggle } from '../objects/GraphicsToggle.js';
import { addTipsToggle } from '../objects/TipsToggle.js';
import { isWaveActive } from '../logic/util.js';
import { Button } from '../objects/Button.js';
import { addFullscreenButton } from '../objects/FullscreenButton.js';
import { stopMusic, getMusicLevel, getSfxLevel, setMusicLevel, setSfxLevel } from '../audio.js';
import { drawWindow, drawCard, drawHeaderBand, drawTray } from '../objects/uiDraw.js';
import { COLORS, textStyle } from '../theme.js';
import { session } from '../net/account.js';
import { VIEW } from '../renderScale.js';
import { animateDots } from '../objects/waitingDots.js';

const BANNER_MS = 2500;

export class PauseScene extends Phaser.Scene {
  constructor() {
    super('PauseScene');
  }

  create() {
    const { width, height } = VIEW;
    this.gs = this.registry.get('gameState');
    this.add.rectangle(0, 0, width, height, 0x000000, 0.55).setOrigin(0).setInteractive();
    const pw = 440, ph = 600, px = width / 2 - pw / 2, py = height / 2 - ph / 2, header = 64;
    const g = this.add.graphics();
    drawWindow(g, px, py, pw, ph, { header });
    this.add.text(width / 2, py + 4 + header / 2, 'Paused', textStyle(38)).setOrigin(0.5);
    new Button(this, px + pw - 14, py + 14, 52, 50, '', () => this.resume(), { color: COLORS.buttonDanger, icon: 'x', radius: 10 });
    addFullscreenButton(this, px + 14, py + 14); // top-left corner, mirroring the close button

    // v0.19.7: the RV Lab / Fuel Station look. Resume and Save side by side in a tray, the options on a light card
    // under a glossy header band, Save and Quit in a tray at the bottom.
    const ix = px + 20, iw = pw - 40;
    drawTray(g, ix, py + 82, iw, 76);
    new Button(this, width / 2 - 98, py + 120, 184, 54, 'Resume', () => this.resume(), { color: COLORS.buttonGood, fontSize: 23 });
    new Button(this, width / 2 + 98, py + 120, 184, 54, 'Save', () => this.save(), { color: COLORS.buttonBlue, fontSize: 23 });
    const rows = this.gs ? 4 : 3, bandY = py + 176, cardY = bandY + 38;
    drawHeaderBand(g, ix, bandY, iw, 32, COLORS.buttonBlue);
    this.add.text(width / 2, bandY + 15, 'Options', textStyle(17)).setOrigin(0.5);
    drawCard(g, ix, cardY, iw, rows * 60 + 14, { band: COLORS.buttonBlue });
    this.buildVolume(width / 2, cardY + 40);
    drawTray(g, ix, py + ph - 96, iw, 76);
    new Button(this, width / 2, py + ph - 58, 290, 54, 'Save and Quit', () => this.quit(), { color: COLORS.buttonDanger, fontSize: 23 });

    this.banner = this.add.text(width / 2, py - 34, '', textStyle(26, COLORS.textGold)).setOrigin(0.5);
    this.input.keyboard.on('keydown-ESC', () => this.resume());
  }

  buildVolume(cx, y) {
    const storage = this.gs ? this.gs.storage : getStorage();
    const save = () => saveSettings(storage, { music: getMusicLevel(), sfx: getSfxLevel() });
    const x = cx - 62, width = 174;
    addVolumeSlider(this, { x, y, width, label: 'Music', get: getMusicLevel, set: (v) => { setMusicLevel(v); save(); } });
    addVolumeSlider(this, { x, y: y + 60, width, label: 'Effects', get: getSfxLevel, set: (v) => { setSfxLevel(v); save(); } });
    addGraphicsToggle(this, { x, y: y + 120, width, storage });
    if (this.gs) addTipsToggle(this, { x, y: y + 180, width, gs: this.gs });
  }

  showBanner(text) {
    animateDots(this, this.banner).setText(text).setAlpha(1); // ("Saving…" animates)
    this.tweens.killTweensOf(this.banner);
    this.tweens.add({ targets: this.banner, alpha: 0, delay: BANNER_MS - 300, duration: 300 });
  }

  save() {
    if (!this.gs.save()) {
      this.showBanner(isWaveActive(this.gs) ? "Can't save during a wave" : 'Save failed');
      return;
    }
    if (!(session.loggedIn && session.activeBase)) { this.showBanner('Saved'); return; }
    // Logged in: upload now and say whether it reached the server.
    this.showBanner('Saving…');
    session.flush().then((ok) => { if (this.sys.isActive()) this.showBanner(ok ? 'Saved' : 'Offline: saved on this device'); });
  }

  resume() {
    this.scene.resume('GameScene');
    this.scene.resume('UIScene');
    this.scene.stop();
  }

  /** Autosaves first, unless a wave is active (then the last save stays as it is). */
  quit() {
    this.gs.save();
    stopMusic();
    this.scene.stop('UIScene');
    this.scene.stop('GameScene');
    this.scene.start('TitleScene');
  }
}
