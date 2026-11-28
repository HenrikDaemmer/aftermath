import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, YEARS_APART } from '../shared/constants';
import { getSession } from '../game/Session';
import { SERIF, crisp, fitCameraToScreen } from './display';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('menu');
  }

  create(): void {
    const s = getSession();
    fitCameraToScreen(this.cameras.main);
    const cx = GAME_WIDTH / 2;
    const g = this.add.graphics();
    g.fillGradientStyle(0xf0a96b, 0xf0a96b, 0x17283a, 0x17283a, 1).fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    g.fillStyle(0x000000, 0.35).fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    this.add.text(cx, 190, 'AFTERMATH', crisp({ fontFamily: SERIF, fontSize: '96px', color: '#fff4dc', fontStyle: 'bold' }))
      .setOrigin(0.5).setShadow(0, 6, '#000000', 12, true, true);
    this.add.text(cx, 270, `Two players. One landscape. ${YEARS_APART} years apart.`, crisp({ fontFamily: SERIF, fontSize: '24px', color: '#ffe6bf' })).setOrigin(0.5);

    // Controls as a small table, so columns line up in any font.
    const rows: [string, string, string, string][] = [
      ['PAST  (top)', 'W A S D  move · jump · climb', 'Q or 1-3  pick item', 'E  use item'],
      ['FUTURE  (bottom)', '← ↑ → ↓  move · jump · climb', 'ENTER  rewrite a chronicle', ''],
    ];
    const cols = [190, 400, 660, 860];
    rows.forEach((row, r) => row.forEach((cell, c) => {
      this.add.text(cols[c], 360 + r * 34, cell, crisp({ fontSize: '18px', color: c === 0 ? '#ffd27a' : '#ffffff', fontStyle: c === 0 ? 'bold' : 'normal' }));
    }));
    this.add.text(cx, 448, 'R  reset level (items come back)        K K  restart the whole campaign', crisp({ fontSize: '15px', color: '#c8d6e5' })).setOrigin(0.5);

    const progressed = s.store.levelIndex > 0 || s.store.state.interventions.length > 0 || s.campaignComplete;
    const prompt = this.add.text(cx, 540, progressed ? 'ENTER  continue      N  new campaign' : 'Press ENTER to start', crisp({
      fontSize: '28px', fontStyle: 'bold', color: '#ffd27a',
    })).setOrigin(0.5);
    this.tweens.add({ targets: prompt, alpha: 0.35, duration: 800, yoyo: true, repeat: -1 });
    this.add.text(cx, 680, 'CamHack 2026 · theme: Mismatch', crisp({ fontSize: '14px', color: '#c8d6e5' })).setOrigin(0.5);

    const start = (fresh: boolean) => {
      if (fresh || s.campaignComplete) s.store.restart();
      s.loadCurrentLevel();
      this.scene.launch('past');
      this.scene.launch('future');
      this.scene.launch('ui');
      this.scene.stop();
    };
    this.input.keyboard!.once('keydown-ENTER', () => start(false));
    this.input.keyboard!.once('keydown-N', () => start(true));
  }
}
