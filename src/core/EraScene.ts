import Phaser from 'phaser';
import type { Era } from '../shared/types';
import { PLAYER_SIZE, RIPPLE_DELAY_MS, VIEWPORTS } from '../shared/constants';
import { overlaps } from '../shared/geometry';
import { getSession, type ItemPreview } from '../game/Session';
import { getItem } from '../items/registry';
import { WorldView } from './WorldView';
import { Player } from './Player';
import { bindKeys, type PlayerKeys } from './controls';
import { drawBackground } from './render';
import { RENDER_SCALE, TEX_SCALE, crisp } from './display';

const GHOST_OK = 0x7dff9a;
const FUTURE_GHOST = 0x9ff7ff;

/**
 * One era = one scene with its own camera viewport and its own physics world.
 * The same class runs twice: key 'past' (top) and key 'future' (bottom).
 */
export class EraScene extends Phaser.Scene {
  private view!: WorldView;
  private player!: Player;
  private keys!: PlayerKeys;
  /** Past: where the selected item would go. Future: what it would become. */
  private ghost!: Phaser.GameObjects.Graphics;
  /** Past: "E · Oak Seed" above the player. Future: "IN 2026: ancient oak". */
  private ghostLabel!: Phaser.GameObjects.Text;
  private shownFuturePreview: ItemPreview | null = null;
  private padlock?: Phaser.GameObjects.Container;

  constructor(private readonly era: Era) {
    super(era);
  }

  create(): void {
    const session = getSession();
    const world = session.worlds[this.era];
    const vp = VIEWPORTS[this.era];

    // The viewport is in real canvas pixels; the zoom maps the logical layout onto it (see display.ts).
    const cam = this.cameras.main;
    cam.setViewport(vp.x * RENDER_SCALE, vp.y * RENDER_SCALE, vp.w * RENDER_SCALE, vp.h * RENDER_SCALE);
    cam.setZoom(RENDER_SCALE);
    cam.setBounds(0, 0, world.width, world.height);
    this.physics.world.setBounds(0, -400, world.width, world.height + 800);
    this.physics.world.setBoundsCollision(true, true, false, false);

    drawBackground(this, world.width, world.height, this.era);
    this.view = new WorldView(this, this.era);
    this.view.build(world);
    if (session.level.exitRequires?.[this.era]) this.padlock = this.drawPadlock(world.exit.x + world.exit.w / 2, world.exit.y + world.exit.h / 2);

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

    this.ghost = this.add.graphics().setDepth(30);
    this.ghostLabel = this.add.text(0, 0, '', crisp({ fontSize: '13px', fontStyle: 'bold', color: '#0d1117', padding: { x: 6, y: 3 } }))
      .setOrigin(0.5, 1).setDepth(31).setVisible(false);
    if (this.era === 'future') {
      this.tweens.add({ targets: this.ghost, alpha: 0.45, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }

    const offs = [
      session.on('level:loaded', () => this.scene.restart()),
      session.on('worlds:changed', ({ worlds, diff, cause }) => {
        // The era that acted changes instantly; the other one a beat later, with a ripple.
        const isEcho = cause.era !== this.era;
        const mine = diff[this.era];
        // Hidden consequences: on puzzle levels, what the past did just IS so in the future. No ripple, no animation.
        if (isEcho && cause.era === 'past' && !session.revealsConsequences) {
          this.view.applyDiff(mine, worlds[this.era], 0, false);
          return;
        }
        this.view.applyDiff(mine, worlds[this.era], isEcho ? RIPPLE_DELAY_MS : 0);
        if (isEcho && (mine.added.length || mine.removed.length)) {
          const focus = mine.added[0] ?? mine.removed[0];
          const at = cause.era === 'past' ? cause.at : { x: focus.x + focus.w / 2, y: focus.y + focus.h };
          this.timeRipple(at.x, at.y);
        }
      }),
    ];
    if (this.era === 'future') {
      offs.push(
        session.on('history:rewritten', () => this.historyDistortion()),
        session.on('pickup', ({ kind }) => {
          this.view.hideKind(kind);
          if (this.padlock && session.level.exitRequires?.future?.pickup === kind) this.openPadlock();
        }),
      );
    }
    this.events.once('shutdown', () => offs.forEach((off) => off()));
  }

  update(time: number): void {
    const session = getSession();
    const world = session.worlds[this.era];
    const frozen = session.levelComplete;
    const p = this.player;

    const canClimb = !!this.view.touching(p.bounds, 'climbable');
    // While reading the history book the future player stands still (arrows drive the book).
    p.update(time, canClimb, frozen || (this.era === 'future' && session.bookOpen));

    if (this.view.touching(p.bounds, 'hazard') || p.body.y > world.height + 60) {
      this.splash();
      p.respawn(world.spawn.x, world.spawn.y);
    }

    session.setAtExit(this.era, overlaps(p.bounds, world.exit));

    if (this.era === 'past') this.updatePastPlayer(frozen);
    if (this.era === 'future') this.updateFuturePlayer(frozen);
  }

  /** Chronicles (opened with ENTER by the UI) and pickups. Future only. */
  private updateFuturePlayer(frozen: boolean): void {
    const session = getSession();
    const book = frozen ? undefined : this.view.touchingTag(this.player.bounds, 'history');
    session.setFocusedRecord(book ? String(book.props?.recordId) : null);
    const pickup = frozen ? undefined : this.view.touchingTag(this.player.bounds, 'pickup');
    if (pickup) session.pickUp(pickup);
    this.drawFuturePreview(frozen ? null : session.currentPreview);
  }

  /** History changed: a brief warp of the future view. Cheap: one barrel FX tween (WebGL) + flash + shake. */
  private historyDistortion(): void {
    const cam = this.cameras.main;
    cam.shake(220, 0.004);
    cam.flash(300, 243, 230, 196);
    const fx = cam.postFX?.addBarrel(1);
    if (fx) {
      this.tweens.add({
        targets: fx, amount: 1.12, duration: 160, yoyo: true, ease: 'Sine.inOut',
        onComplete: () => cam.postFX.remove(fx),
      });
    }
  }

  private drawPadlock(x: number, y: number): Phaser.GameObjects.Container {
    const g = this.add.graphics();
    g.lineStyle(4, 0xe8c45a, 1).strokeCircle(0, -8, 9);
    g.fillStyle(0xe8c45a, 1).fillRoundedRect(-13, -4, 26, 20, 4);
    g.fillStyle(0x3b2a17, 1).fillCircle(0, 4, 3).fillRect(-1.5, 4, 3, 7);
    return this.add.container(x, y, [g]).setDepth(12);
  }

  private openPadlock(): void {
    const lock = this.padlock;
    if (!lock) return;
    this.padlock = undefined;
    this.tweens.add({ targets: lock, y: lock.y + 40, angle: 40, alpha: 0, duration: 700, ease: 'Quad.in', onComplete: () => lock.destroy() });
  }

  /** Item selection, ghost preview and placement. Past only. */
  private updatePastPlayer(frozen: boolean): void {
    const session = getSession();
    const g = this.ghost;
    g.clear();
    this.ghostLabel.setVisible(false);
    if (frozen) return;

    const p = this.player;
    const { x, y } = p.feet;
    if (this.keys.cycle && Phaser.Input.Keyboard.JustDown(this.keys.cycle)) session.cycleSelection(1);
    this.keys.slots?.forEach((k, i) => {
      if (Phaser.Input.Keyboard.JustDown(k)) session.selectSlot(i);
    });

    const preview = session.preview(x, y, p.facing, p.onGround);
    if (preview) {
      const name = getItem(preview.itemId).name;
      const labelY = y - PLAYER_SIZE.h - 14;
      if (preview.reason === null) {
        // Allowed: a clear green ghost and a prompt.
        for (const e of preview.entities) {
          g.fillStyle(GHOST_OK, 0.22).fillRect(e.x, e.y, e.w, e.h);
          g.lineStyle(2, GHOST_OK, 0.9).strokeRect(e.x, e.y, e.w, e.h);
        }
        this.ghostLabel.setText(`E · ${name}`).setBackgroundColor('#7dff9a').setColor('#0d1117')
          .setPosition(x, labelY).setVisible(true);
      }
      // Not allowed here: show nothing. Pressing E explains why (toast in the past view).
    }

    if (this.keys.use && Phaser.Input.Keyboard.JustDown(this.keys.use)) {
      if (session.useSelected(x, y, p.facing, p.onGround)) this.cameras.main.shake(120, 0.003);
    }
  }

  /** In the future, outline what the past player's item would become here, so both players can plan together. */
  private drawFuturePreview(preview: ItemPreview | null): void {
    const show = preview && preview.reason === null && preview.future.length ? preview : null;
    if (show === this.shownFuturePreview) return;
    this.shownFuturePreview = show;
    const g = this.ghost;
    g.clear();
    this.ghostLabel.setVisible(false);
    if (!show) return;

    let minX = Infinity, maxX = -Infinity, minY = Infinity;
    for (const e of show.future) {
      g.fillStyle(FUTURE_GHOST, 0.16).fillRect(e.x, e.y, e.w, e.h);
      g.lineStyle(2, FUTURE_GHOST, 0.9).strokeRect(e.x, e.y, e.w, e.h);
      minX = Math.min(minX, e.x);
      maxX = Math.max(maxX, e.x + e.w);
      minY = Math.min(minY, e.y);
    }
    const labels = [...new Set(show.future.map((e) => e.label))].join(' + ');
    const label = this.ghostLabel.setText(`IN ${getSession().years.future}: ${labels}`).setBackgroundColor('#9ff7ff').setColor('#0d1117');
    const half = label.width / 2 + 6;
    const x = Phaser.Math.Clamp((minX + maxX) / 2, half, getSession().worlds.future.width - half);
    label.setPosition(x, Math.max(24, minY - 6)).setVisible(true);
  }

  /** Expanding ring in the future where the past acted. */
  private timeRipple(x: number, y: number): void {
    const ring = this.add.circle(x, y - 20, 10).setStrokeStyle(4, 0x9ff7ff, 1).setDepth(25);
    this.tweens.add({ targets: ring, radius: 260, alpha: 0, duration: RIPPLE_DELAY_MS + 500, ease: 'Cubic.out', onComplete: () => ring.destroy() });
    this.time.delayedCall(RIPPLE_DELAY_MS, () => this.cameras.main.flash(250, 160, 240, 255));
  }

  private splash(): void {
    const { x, y } = this.player.feet;
    const p = this.add.particles(x, y, 'particle', {
      speed: { min: 60, max: 220 }, angle: { min: 200, max: 340 }, lifespan: 600,
      scale: { start: 1 / TEX_SCALE, end: 0 }, tint: 0x9fd4f5, emitting: false,
    });
    p.setDepth(20).explode(24);
    this.time.delayedCall(700, () => p.destroy());
  }
}
