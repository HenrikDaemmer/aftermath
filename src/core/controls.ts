import Phaser from 'phaser';
import type { Era } from '../shared/types';

/** Key bindings per player. Change keys here only. */
export const BINDINGS: Record<Era, { left: string; right: string; up: string; down: string; use?: string; cycle?: string; slots?: string[] }> = {
  past: { left: 'A', right: 'D', up: 'W', down: 'S', use: 'E', cycle: 'Q', slots: ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE'] },
  future: { left: 'LEFT', right: 'RIGHT', up: 'UP', down: 'DOWN', use: 'ENTER' },
};

export interface PlayerKeys {
  left: Phaser.Input.Keyboard.Key;
  right: Phaser.Input.Keyboard.Key;
  up: Phaser.Input.Keyboard.Key;
  down: Phaser.Input.Keyboard.Key;
  use?: Phaser.Input.Keyboard.Key;
  cycle?: Phaser.Input.Keyboard.Key;
  /** Direct inventory slot selection (1, 2, 3…). */
  slots?: Phaser.Input.Keyboard.Key[];
}

export function bindKeys(scene: Phaser.Scene, era: Era): PlayerKeys {
  const kb = scene.input.keyboard!;
  const b = BINDINGS[era];
  const k = (name: string) => kb.addKey(Phaser.Input.Keyboard.KeyCodes[name as keyof typeof Phaser.Input.Keyboard.KeyCodes]);
  return {
    left: k(b.left),
    right: k(b.right),
    up: k(b.up),
    down: k(b.down),
    use: b.use ? k(b.use) : undefined,
    cycle: b.cycle ? k(b.cycle) : undefined,
    slots: b.slots?.map(k),
  };
}
