import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, YEARS_APART } from '../shared/constants';
import { getSession } from '../game/Session';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('menu');
  }

  create(): void {
    const s = getSession();
    const cx = GAME_WIDTH / 2;
    const g = this.add.graphics();
    g.fillGradientStyle(0xf0a96b, 0xf0a96b, 0x17283a, 0x17283a, 1).fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    g.fillStyle(0x000000, 0.35).fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    this.add.text(cx, 190, 'AFTERMATH', { fontFamily: 'Georgia, serif', fontSize: '96px', color: '#fff4dc', fontStyle: 'bold' })
      .setOrigin(0.5).setShadow(0, 6, '#000000', 12, true, true);
    this.add.text(cx, 270, `Two players. One landscape. ${YEARS_APART} years apart.`, { fontFamily: 'Georgia, serif', fontSize: '24px', color: '#ffe6bf' }).setOrigin(0.5);

    const controls = [
      'PAST (top)      W A S D  move/jump/climb    Q switch item    E use item',
      'FUTURE (bottom) ← ↑ → ↓  move/jump/climb    ENTER rewrite a history book',
      'R reset level (items come back)     K K restart whole campaign',
    ].join('\n');
    this.add.text(cx, 390, controls, { fontFamily: 'monospace', fontSize: '17px', color: '#ffffff', align: 'left', lineSpacing: 10 }).setOrigin(0.5);

    const progressed = s.store.levelIndex > 0 || s.store.state.interventions.length > 0 || s.campaignComplete;
    const prompt = this.add.text(cx, 540, progressed ? 'ENTER  continue      N  new campaign' : 'Press ENTER to start', {
      fontFamily: 'monospace', fontSize: '26px', color: '#ffd27a',
    }).setOrigin(0.5);
    this.tweens.add({ targets: prompt, alpha: 0.35, duration: 800, yoyo: true, repeat: -1 });
    this.add.text(cx, 680, 'CamHack 2026 · theme: Mismatch', { fontFamily: 'monospace', fontSize: '14px', color: '#c8d6e5' }).setOrigin(0.5);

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
