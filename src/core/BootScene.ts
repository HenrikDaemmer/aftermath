import Phaser from 'phaser';
import { PLAYER_SIZE } from '../shared/constants';
import { TEX_SCALE } from './display';

/** Transparent space above the player's body in its texture (room for a hat or antenna). */
export const PLAYER_TEX_PAD = 8;

/**
 * Generates placeholder textures. When real art lands in public/assets/,
 * load it in preload() here with the same keys and nothing else changes.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  preload(): void {
    // e.g. this.load.image('player-past', 'assets/player-past.png');
  }

  create(): void {
    this.makePlayer('player-past', 0xd9822b, (g) => {
      g.fillStyle(0x5a3b22, 1).fillRect(-2, 0, PLAYER_SIZE.w + 4, 5).fillRect(4, -7, PLAYER_SIZE.w - 8, 8); // hat
    });
    this.makePlayer('player-future', 0x3fb6c9, (g) => {
      g.fillStyle(0x9ff7ff, 1).fillRect(3, 9, PLAYER_SIZE.w - 6, 7); // visor
      g.fillStyle(0xffffff, 1).fillRect(PLAYER_SIZE.w / 2 - 1, -6, 2, 7).fillCircle(PLAYER_SIZE.w / 2, -7, 2); // antenna
    });
    // Textures are drawn TEX_SCALE times larger and displayed scaled down, so they stay sharp.
    const p = this.make.graphics({ x: 0, y: 0 }, false);
    p.fillStyle(0xffffff, 1).fillCircle(4 * TEX_SCALE, 4 * TEX_SCALE, 4 * TEX_SCALE);
    p.generateTexture('particle', 8 * TEX_SCALE, 8 * TEX_SCALE);
    p.destroy();
    this.scene.start('menu');
  }

  private makePlayer(key: string, color: number, extra: (g: Phaser.GameObjects.Graphics) => void): void {
    const { w, h } = PLAYER_SIZE;
    const pad = PLAYER_TEX_PAD;
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.scaleCanvas(TEX_SCALE, TEX_SCALE);
    g.translateCanvas(0, pad);
    g.fillStyle(color, 1).fillRoundedRect(0, 0, w, h, 7);
    g.fillStyle(0x000000, 0.18).fillRect(0, h - 10, w, 10);
    g.fillStyle(0xffffff, 1).fillCircle(w * 0.62, 13, 4.5).fillCircle(w * 0.88, 13, 3.5);
    g.fillStyle(0x111111, 1).fillCircle(w * 0.67, 13, 2).fillCircle(w * 0.9, 13, 1.7);
    extra(g);
    g.generateTexture(key, w * TEX_SCALE, (h + pad) * TEX_SCALE);
    g.destroy();
  }
}
