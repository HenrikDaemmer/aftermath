import Phaser from 'phaser';
import type { CollisionType, EntityState, Era, Rect, WorldDiff, WorldState } from '../shared/types';
import { overlaps } from '../shared/geometry';
import { drawEntity, drawExit } from './render';
import { TEX_SCALE } from './display';

interface Live {
  e: EntityState;
  view: Phaser.GameObjects.Container;
  body?: Phaser.GameObjects.Zone;
}

/**
 * Renders a WorldState and owns its physics bodies. Knows nothing about
 * items or timelines: it only reads `collision` and `visual`.
 */
export class WorldView {
  readonly solids: Phaser.Physics.Arcade.StaticGroup;
  readonly platforms: Phaser.Physics.Arcade.StaticGroup;
  private live = new Map<string, Live>();
  /** Kinds that are drawn invisibly (e.g. a key the player already picked up). Presentation only. */
  private hiddenKinds = new Set<string>();
  private world!: WorldState;

  constructor(private scene: Phaser.Scene, private era: Era) {
    this.solids = scene.physics.add.staticGroup();
    this.platforms = scene.physics.add.staticGroup();
  }

  build(world: WorldState): void {
    this.world = world;
    drawExit(this.scene, world.exit.x, world.exit.y, world.exit.w, world.exit.h, this.era);
    for (const e of world.entities) this.addEntity(e, false);
  }

  /**
   * Apply a change. Animated: removed things crumble, added things grow.
   * Not animated: the world simply IS different (hidden consequences).
   */
  applyDiff(diff: WorldDiff, world: WorldState, delayMs = 0, animate = true): void {
    this.world = world;
    for (const e of diff.removed) this.removeEntity(e.id, delayMs, animate);
    for (const e of diff.added) this.addEntity(e, animate, delayMs);
  }

  hideKind(kind: string): void {
    this.hiddenKinds.add(kind);
    for (const l of this.live.values()) if (l.e.kind === kind) this.scene.tweens.add({ targets: l.view, alpha: 0, scale: 1.6, duration: 250 });
  }

  /** Does `r` touch any entity with this collision type? */
  touching(r: Rect, type: CollisionType): EntityState | undefined {
    return this.world.entities.find((e) => e.collision === type && overlaps(r, e));
  }

  /** Does `r` touch any entity carrying this tag? */
  touchingTag(r: Rect, tag: string): EntityState | undefined {
    return this.world.entities.find((e) => e.tags?.includes(tag) && overlaps(r, e));
  }

  private addEntity(e: EntityState, animate: boolean, delayMs = 0): void {
    const view = drawEntity(this.scene, e, this.era);
    if (this.hiddenKinds.has(e.kind)) view.setVisible(false);
    const live: Live = { e, view };
    this.live.set(e.id, live);
    const enableBody = () => {
      if (this.live.get(e.id) !== live) return; // removed again before it finished growing
      if (e.collision === 'solid' || e.collision === 'platform') {
        const z = this.scene.add.zone(e.x + e.w / 2, e.y + e.h / 2, e.w, e.h);
        this.scene.physics.add.existing(z, true);
        (e.collision === 'solid' ? this.solids : this.platforms).add(z);
        live.body = z;
      }
    };
    if (!animate) return enableBody();

    view.setScale(1, 0).setAlpha(0);
    this.scene.tweens.add({
      targets: view,
      scaleY: 1,
      alpha: 1,
      delay: delayMs,
      duration: 750,
      ease: 'Back.out',
      onStart: () => this.burst(e, 0xbfff8a),
      onComplete: enableBody,
    });
  }

  private removeEntity(id: string, delayMs: number, animate = true): void {
    const live = this.live.get(id);
    if (!live) return;
    this.live.delete(id);
    if (!animate) {
      live.body?.destroy();
      live.view.destroy();
      return;
    }
    const finish = () => {
      live.body?.destroy();
      this.scene.tweens.add({
        targets: live.view,
        alpha: 0,
        y: live.view.y + 30,
        angle: 4,
        duration: 600,
        ease: 'Quad.in',
        onStart: () => this.burst(live.e, 0x6b4a2f),
        onComplete: () => live.view.destroy(),
      });
    };
    if (delayMs) this.scene.time.delayedCall(delayMs, finish);
    else finish();
  }

  private burst(e: Rect, tint: number): void {
    const p = this.scene.add.particles(e.x + e.w / 2, e.y + e.h / 2, 'particle', {
      speed: { min: 40, max: 160 },
      lifespan: 700,
      scale: { start: 1 / TEX_SCALE, end: 0 },
      quantity: 18,
      tint,
      emitting: false,
      emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(-e.w / 2, -e.h / 2, e.w, e.h), quantity: 18 },
    } as Phaser.Types.GameObjects.Particles.ParticleEmitterConfig);
    p.setDepth(20);
    p.explode(18);
    this.scene.time.delayedCall(900, () => p.destroy());
  }
}
