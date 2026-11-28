import Phaser from 'phaser';
import type { Facing, Rect } from '../shared/types';
import { PHYSICS, PLAYER_SIZE } from '../shared/constants';
import type { PlayerKeys } from './controls';

/**
 * Platformer character: run, jump (with coyote time and jump buffering), climb.
 * Knows nothing about items or eras. The scene tells it when it overlaps
 * something climbable.
 */
export class Player {
  readonly sprite: Phaser.Physics.Arcade.Sprite;
  facing: Facing = 1;
  climbing = false;
  private lastGrounded = -Infinity;
  private jumpPressedAt = -Infinity;
  private wasGrounded = true;

  constructor(private scene: Phaser.Scene, feetX: number, feetY: number, texture: string, private keys: PlayerKeys) {
    this.sprite = scene.physics.add.sprite(feetX, feetY - PLAYER_SIZE.h / 2, texture);
    this.sprite.setDepth(10);
    this.sprite.setCollideWorldBounds(true);
    const body = this.body;
    body.setSize(PLAYER_SIZE.w, PLAYER_SIZE.h);
    body.setMaxVelocityY(900);
  }

  get body(): Phaser.Physics.Arcade.Body {
    return this.sprite.body as Phaser.Physics.Arcade.Body;
  }

  get onGround(): boolean {
    return this.body.blocked.down || this.body.touching.down;
  }

  get feet(): { x: number; y: number } {
    return { x: this.body.center.x, y: this.body.bottom };
  }

  get bounds(): Rect {
    return { x: this.body.x, y: this.body.y, w: this.body.width, h: this.body.height };
  }

  update(time: number, canClimb: boolean, frozen: boolean): void {
    const b = this.body;
    const k = this.keys;
    if (frozen) {
      b.setVelocityX(0);
      return;
    }

    const dir = (k.right.isDown ? 1 : 0) - (k.left.isDown ? 1 : 0);
    if (dir !== 0) this.facing = dir as Facing;
    this.sprite.setFlipX(this.facing < 0);

    // --- climbing ---
    if (canClimb && (k.up.isDown || (k.down.isDown && !this.onGround))) this.climbing = true;
    if (!canClimb) this.climbing = false;
    if (this.climbing) {
      b.setAllowGravity(false);
      b.setVelocityX(dir * PHYSICS.runSpeed * 0.6);
      b.setVelocityY(k.up.isDown ? -PHYSICS.climbSpeed : k.down.isDown ? PHYSICS.climbSpeed : 0);
      if (k.down.isDown && this.onGround) this.climbing = false;
      return;
    }
    b.setAllowGravity(true);

    // --- run ---
    b.setVelocityX(dir * PHYSICS.runSpeed);

    // --- jump ---
    const grounded = this.onGround;
    if (grounded) this.lastGrounded = time;
    if (Phaser.Input.Keyboard.JustDown(k.up)) this.jumpPressedAt = time;
    const canJump = time - this.lastGrounded <= PHYSICS.coyoteMs;
    const wantsJump = time - this.jumpPressedAt <= PHYSICS.jumpBufferMs;
    if (canJump && wantsJump) {
      b.setVelocityY(-PHYSICS.jumpVelocity);
      this.lastGrounded = -Infinity;
      this.jumpPressedAt = -Infinity;
      this.squash(0.8, 1.2);
    }
    // Short hop when the key is released early.
    if (!k.up.isDown && b.velocity.y < -PHYSICS.jumpVelocity * 0.45) b.setVelocityY(-PHYSICS.jumpVelocity * 0.45);

    if (grounded && !this.wasGrounded) this.squash(1.2, 0.85);
    this.wasGrounded = grounded;
  }

  respawn(feetX: number, feetY: number): void {
    this.climbing = false;
    this.body.reset(feetX, feetY - PLAYER_SIZE.h / 2);
    this.sprite.setAlpha(0);
    this.scene.tweens.add({ targets: this.sprite, alpha: 1, duration: 400, repeat: 2, yoyo: false });
  }

  private squash(sx: number, sy: number): void {
    this.scene.tweens.add({ targets: this.sprite, scaleX: sx, scaleY: sy, duration: 70, yoyo: true, ease: 'Quad.out' });
  }
}
