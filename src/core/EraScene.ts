import Phaser from 'phaser';
import type { Era } from '../shared/types';
import { RIPPLE_DELAY_MS, VIEWPORTS } from '../shared/constants';
import { overlaps } from '../shared/geometry';
import { getSession } from '../game/Session';
import { WorldView } from './WorldView';
import { Player } from './Player';
import { bindKeys, type PlayerKeys } from './controls';
import { drawBackground } from './render';

/**
 * One era = one scene with its own camera viewport and its own physics world.
 * The same class runs twice: key 'past' (top) and key 'future' (bottom).
 */
export class EraScene extends Phaser.Scene {
  private view!: WorldView;
  private player!: Player;
  private keys!: PlayerKeys;
  private ghost?: Phaser.GameObjects.Graphics;

  constructor(private readonly era: Era) {
    super(era);
  }

  create(): void {
    const session = getSession();
    const world = session.worlds[this.era];
    const vp = VIEWPORTS[this.era];

    const cam = this.cameras.main;
    cam.setViewport(vp.x, vp.y, vp.w, vp.h);
    cam.setBounds(0, 0, world.width, world.height);
    this.physics.world.setBounds(0, -400, world.width, world.height + 800);
    this.physics.world.setBoundsCollision(true, true, false, false);

    drawBackground(this, world.width, world.height, this.era);
    this.view = new WorldView(this, this.era);
    this.view.build(world);

    this.keys = bindKeys(this, this.era);
    this.player = new Player(this, world.spawn.x, world.spawn.y, `player-${this.era}`, this.keys);
    cam.startFollow(this.player.sprite, true, 0.12, 0.12);

    this.physics.add.collider(this.player.sprite, this.view.solids);
    // One-way platforms: only land on them from above, never while climbing or holding down.
    this.physics.add.collider(this.player.sprite, this.view.platforms, undefined, (_p, plat) => {
      const b = this.player.body;
      const top = ((plat as Phaser.GameObjects.Zone).body as Phaser.Physics.Arcade.StaticBody).top;
      return !this.player.climbing && !this.keys.down.isDown && b.velocity.y >= 0 && b.prev.y + b.height <= top + 6;
    });

    if (this.era === 'past') this.ghost = this.add.graphics().setDepth(30);

    const offs = [
      session.on('level:loaded', () => this.scene.restart()),
      session.on('worlds:changed', ({ worlds, diff, cause }) => {
        // The era that acted changes instantly; the other one a beat later, with a ripple.
        const isEcho = cause.era !== this.era;
        const mine = diff[this.era];
        this.view.applyDiff(mine, worlds[this.era], isEcho ? RIPPLE_DELAY_MS : 0);
        if (isEcho && (mine.added.length || mine.removed.length)) {
          const focus = mine.added[0] ?? mine.removed[0];
          const at = cause.era === 'past' ? cause.at : { x: focus.x + focus.w / 2, y: focus.y + focus.h };
          this.timeRipple(at.x, at.y);
        }
      }),
    ];
    this.events.once('shutdown', () => offs.forEach((off) => off()));
  }

  update(time: number): void {
    const session = getSession();
    const world = session.worlds[this.era];
    const frozen = session.levelComplete;
    const p = this.player;

    const canClimb = !!this.view.touching(p.bounds, 'climbable');
    p.update(time, canClimb, frozen);

    if (this.view.touching(p.bounds, 'hazard') || p.body.y > world.height + 60) {
      this.splash();
      p.respawn(world.spawn.x, world.spawn.y);
    }

    session.setAtExit(this.era, overlaps(p.bounds, world.exit));

    if (this.era === 'past' && !frozen) this.updatePastPlayer();
    if (this.era === 'future') this.updateFuturePlayer(frozen);
  }

  /** History books: stand at one and press the use key to rewrite it. Future only. */
  private updateFuturePlayer(frozen: boolean): void {
    const session = getSession();
    const book = frozen ? undefined : this.view.touchingTag(this.player.bounds, 'history');
    session.setFocusedRecord(book ? String(book.props?.recordId) : null);
    if (book && this.keys.use && Phaser.Input.Keyboard.JustDown(this.keys.use)) {
      if (session.rewriteFocused()) this.cameras.main.shake(120, 0.003);
    }
  }

  /** Item selection, ghost preview and placement. Past only. */
  private updatePastPlayer(): void {
    const session = getSession();
    const p = this.player;
    const { x, y } = p.feet;
    if (this.keys.cycle && Phaser.Input.Keyboard.JustDown(this.keys.cycle)) session.cycleSelection(1);

    const preview = session.preview(x, y, p.facing, p.onGround);
    const g = this.ghost!;
    g.clear();
    if (preview) {
      const ok = preview.reason === null;
      for (const e of preview.entities) {
        g.fillStyle(ok ? 0x7dff9a : 0xff6b6b, 0.18).fillRect(e.x, e.y, e.w, e.h);
        g.lineStyle(1, ok ? 0x7dff9a : 0xff6b6b, 0.7).strokeRect(e.x, e.y, e.w, e.h);
      }
    }

    if (this.keys.use && Phaser.Input.Keyboard.JustDown(this.keys.use)) {
      if (session.useSelected(x, y, p.facing, p.onGround)) this.cameras.main.shake(120, 0.003);
    }
  }

  /** Expanding ring in the future where the past acted. */
  private timeRipple(x: number, y: number): void {
    const ring = this.add.circle(x, y - 20, 10).setStrokeStyle(4, 0x9ff7ff, 1).setDepth(25);
    this.tweens.add({ targets: ring, radius: 260, alpha: 0, duration: RIPPLE_DELAY_MS + 500, ease: 'Cubic.out', onComplete: () => ring.destroy() });
    this.time.delayedCall(RIPPLE_DELAY_MS, () => this.cameras.main.flash(250, 160, 240, 255));
  }

  private splash(): void {
    const { x, y } = this.player.feet;
    const p = this.add.particles(x, y, 'particle', { speed: { min: 60, max: 220 }, angle: { min: 200, max: 340 }, lifespan: 600, scale: { start: 1, end: 0 }, tint: 0x9fd4f5, emitting: false });
    p.setDepth(20).explode(24);
    this.time.delayedCall(700, () => p.destroy());
  }
}
