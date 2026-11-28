import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, PHYSICS } from './shared/constants';
import { BootScene } from './core/BootScene';
import { MenuScene } from './core/MenuScene';
import { EraScene } from './core/EraScene';
import { UIScene } from './ui/UIScene';
import { RENDER_SCALE } from './core/display';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  // Real canvas pixels. Cameras zoom by RENDER_SCALE, so the game is laid out in 1280x720 (see core/display.ts).
  width: Math.round(GAME_WIDTH * RENDER_SCALE),
  height: Math.round(GAME_HEIGHT * RENDER_SCALE),
  backgroundColor: '#0d1117',
  pixelArt: false,
  antialias: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade', arcade: { gravity: { x: 0, y: PHYSICS.gravity }, debug: new URLSearchParams(location.search).has('debug') } },
  // Order matters: later scenes draw on top. UI must be last.
  scene: [BootScene, MenuScene, new EraScene('past'), new EraScene('future'), UIScene],
});

// Add ?debug to the URL to see physics bodies.
// Handy in the browser console while tuning: __game.scene.getScene('past')
(window as unknown as { __game: Phaser.Game }).__game = game;
