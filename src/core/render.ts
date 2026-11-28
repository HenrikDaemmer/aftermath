import Phaser from 'phaser';
import type { EntityState, Era } from '../shared/types';

/**
 * Procedural drawing for every VisualShape. No art needed to play.
 * When real sprites exist, set `visual.texture` on the kind and this will
 * draw the texture stretched to the entity instead.
 *
 * Each entity is a Container anchored at its BOTTOM-CENTRE so a scaleY tween
 * from 0 to 1 reads as "growing out of the ground".
 */

const FUTURE_TINT = 0x35566a;

export function mix(a: number, b: number, t: number): number {
  const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255;
  const br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
  return (Math.round(ar + (br - ar) * t) << 16) | (Math.round(ag + (bg - ag) * t) << 8) | Math.round(ab + (bb - ab) * t);
}

/** Colour grading per era: the future is cooler and a bit darker. */
export const grade = (c: number, era: Era): number => (era === 'future' ? mix(c, FUTURE_TINT, 0.28) : mix(c, 0xffe2b0, 0.08));

/** Deterministic pseudo-random from a string, so textures don't flicker between rebuilds. */
function rng(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

export function drawEntity(scene: Phaser.Scene, e: EntityState, era: Era): Phaser.GameObjects.Container {
  const c = scene.add.container(e.x + e.w / 2, e.y + e.h);
  c.setDepth(e.visual.depth ?? 0);
  const ox = -e.w / 2;
  const oy = -e.h;

  if (e.visual.texture && scene.textures.exists(e.visual.texture)) {
    const img = scene.add.image(0, 0, e.visual.texture).setOrigin(0.5, 1).setDisplaySize(e.w, e.h);
    c.add(img);
    return c;
  }

  const g = scene.add.graphics();
  c.add(g);
  const col = grade(e.visual.color, era);
  const acc = grade(e.visual.accent ?? e.visual.color, era);
  const alpha = e.visual.alpha ?? 1;
  const r = rng(e.id);
  const { w, h } = e;

  switch (e.visual.shape) {
    case 'block': {
      g.fillStyle(col, alpha).fillRect(ox, oy, w, h);
      g.fillStyle(mix(col, 0x000000, 0.2), 1);
      for (let i = 0; i < (w * h) / 900; i++) g.fillRect(ox + r() * (w - 6), oy + 12 + r() * (h - 16), 4 + r() * 4, 3);
      if (e.visual.accent !== undefined) {
        g.fillStyle(acc, 1).fillRect(ox, oy, w, 8);
        for (let x = 0; x < w; x += 6) g.fillRect(ox + x, oy - 3 - r() * 3, 2, 5);
      }
      break;
    }
    case 'stone': {
      g.fillStyle(col, alpha).fillRect(ox, oy, w, h);
      g.lineStyle(1, mix(col, 0x000000, 0.35), 1);
      const bh = Math.min(14, h);
      for (let y = 0, row = 0; y < h; y += bh, row++) {
        g.lineBetween(ox, oy + y, ox + w, oy + y);
        for (let x = (row % 2) * 14; x < w; x += 28) g.lineBetween(ox + x, oy + y, ox + x, oy + Math.min(y + bh, h));
      }
      g.fillStyle(acc, 1).fillRect(ox, oy, w, 3);
      if (e.kind.includes('mossy')) {
        g.fillStyle(grade(0x5f8f4a, era), 1);
        for (let x = 0; x < w; x += 10 + r() * 14) g.fillRect(ox + x, oy - 2, 8 + r() * 10, 4 + r() * 6);
      }
      break;
    }
    case 'water': {
      g.fillStyle(col, alpha).fillRect(ox, oy, w, h);
      const wave = scene.add.graphics();
      wave.lineStyle(2, acc, 0.9);
      for (let x = 0; x < w; x += 24) wave.lineBetween(ox + x, oy + 2, ox + x + 12, oy + 2);
      c.add(wave);
      scene.tweens.add({ targets: wave, x: 12, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      break;
    }
    case 'ice': {
      g.fillStyle(col, alpha).fillRect(ox, oy, w, h);
      g.lineStyle(2, acc, 0.8);
      for (let x = 10; x < w; x += 40) g.lineBetween(ox + x, oy + 6, ox + x + 14, oy + 20);
      break;
    }
    case 'trunk': {
      g.fillStyle(col, 1).fillRect(ox, oy, w, h);
      g.fillTriangle(ox - 14, 0, ox, 0, ox, -26).fillTriangle(ox + w + 14, 0, ox + w, 0, ox + w, -26);
      g.lineStyle(2, acc, 1);
      for (let x = 6; x < w; x += 9) g.lineBetween(ox + x, oy + 10, ox + x + (r() - 0.5) * 4, -6);
      break;
    }
    case 'canopy': {
      // Foliage blobs around the walkable branch.
      const blobs = Math.ceil(w / 34);
      for (let i = 0; i < blobs; i++) {
        const bx = ox + 10 + (i / Math.max(1, blobs - 1)) * (w - 20);
        const by = oy - 18 - r() * 30;
        g.fillStyle(i % 2 ? col : acc, 1).fillCircle(bx, by, 26 + r() * 14);
      }
      g.fillStyle(acc, 1).fillCircle(0, oy - 60, 44);
      g.fillStyle(grade(0x5a3b22, era), 1).fillRect(ox + 8, oy, w - 16, h);
      g.fillStyle(col, 1).fillRect(ox, oy - 4, w, 6);
      break;
    }
    case 'plank': {
      g.lineStyle(2, acc, 1).lineBetween(ox, oy - 22, ox + w, oy - 16).lineBetween(ox, oy - 22, ox, oy).lineBetween(ox + w, oy - 22, ox + w, oy);
      for (let x = 0; x < w; x += 20) {
        g.fillStyle(r() > 0.5 ? col : mix(col, 0x000000, 0.12), 1).fillRect(ox + x, oy, 18, h);
        g.lineStyle(1, acc, 1).lineBetween(ox + x + 9, oy - 19, ox + x + 9, oy);
      }
      break;
    }
    case 'sprout': {
      const flower = e.visual.accent !== undefined && e.kind === 'flowers';
      if (flower) {
        for (let i = 0; i < 5; i++) {
          const fx = ox + 3 + r() * (w - 6);
          g.lineStyle(2, col, 1).lineBetween(fx, 0, fx, oy + 4 + r() * 4);
          g.fillStyle(acc, 1).fillCircle(fx, oy + 4, 3);
        }
      } else {
        g.lineStyle(3, col, 1).lineBetween(0, 0, 0, oy + 4);
        g.fillStyle(acc, 1).fillEllipse(-5, oy + 6, 10, 6).fillEllipse(5, oy + 3, 10, 6);
      }
      break;
    }
    case 'rubble': {
      g.fillStyle(col, 0.9);
      for (let i = 0; i < Math.max(3, w / 8); i++) {
        const px = ox + r() * (w - 6);
        g.fillRect(px, oy + r() * h, 4 + r() * 8, 3 + r() * 5);
      }
      g.fillRect(ox + 2, oy, 6, h + 10 + r() * 10);
      break;
    }
    case 'book': {
      // Lectern with an open, glowing chronicle.
      const glow = scene.add.ellipse(0, oy + 4, w + 34, 30, 0xfff1b0, 0.25);
      c.addAt(glow, 0);
      scene.tweens.add({ targets: glow, alpha: 0.05, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      g.fillStyle(col, 1).fillRect(-4, oy + 12, 8, h - 12).fillRect(ox + 4, -4, w - 8, 4);
      g.fillStyle(mix(col, 0x000000, 0.25), 1).fillTriangle(ox, oy + 14, ox + w, oy + 6, ox + w, oy + 14).fillRect(ox, oy + 14, w, 3);
      g.fillStyle(acc, 1).fillTriangle(ox + 2, oy + 12, 0, oy + 2, 0, oy + 10).fillTriangle(ox + w - 2, oy + 6, 0, oy + 2, 0, oy + 10);
      g.lineStyle(1, mix(acc, 0x000000, 0.4), 1).lineBetween(ox + 6, oy + 9, -3, oy + 6).lineBetween(4, oy + 6, ox + w - 6, oy + 7);
      break;
    }
    case 'decor': {
      g.fillStyle(col, 1).fillRect(-3, oy, 6, h);
      g.fillStyle(acc, 1).fillRect(ox, oy + 2, w, 12);
      g.lineStyle(1, col, 1).strokeRect(ox, oy + 2, w, 12);
      break;
    }
  }
  return c;
}

export function drawExit(scene: Phaser.Scene, x: number, y: number, w: number, h: number, era: Era): Phaser.GameObjects.Container {
  const c = scene.add.container(x + w / 2, y + h).setDepth(6);
  const glowCol = era === 'past' ? 0xffd27a : 0x7af0ff;
  const glow = scene.add.ellipse(0, -h / 2, w + 30, h + 30, glowCol, 0.25);
  const g = scene.add.graphics();
  g.fillStyle(0x1a1a1a, 0.55).fillRoundedRect(-w / 2, -h, w, h, { tl: w / 2, tr: w / 2, bl: 0, br: 0 });
  g.lineStyle(3, glowCol, 1).strokeRoundedRect(-w / 2, -h, w, h, { tl: w / 2, tr: w / 2, bl: 0, br: 0 });
  const label = scene.add.text(0, -h - 14, 'EXIT', { fontFamily: 'monospace', fontSize: '11px', color: '#ffffff' }).setOrigin(0.5);
  c.add([glow, g, label]);
  scene.tweens.add({ targets: glow, alpha: 0.05, scale: 1.15, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  return c;
}

/** Sky, sun/haze and two parallax hill layers. */
export function drawBackground(scene: Phaser.Scene, width: number, height: number, era: Era): void {
  const sky = scene.add.graphics().setScrollFactor(0).setDepth(-100);
  const [top, bottom] = era === 'past' ? [0xf6d7a0, 0xf0a96b] : [0x17283a, 0x3e6276];
  sky.fillGradientStyle(top, top, bottom, bottom, 1).fillRect(0, 0, scene.scale.width, height);

  const deco = scene.add.graphics().setScrollFactor(0.1).setDepth(-90);
  if (era === 'past') {
    deco.fillStyle(0xfff1c9, 0.9).fillCircle(width * 0.78, 70, 34);
  } else {
    const r = rng('stars');
    deco.fillStyle(0xffffff, 0.7);
    for (let i = 0; i < 60; i++) deco.fillRect(r() * width, r() * height * 0.6, 2, 2);
    deco.fillStyle(0xd7e8ff, 0.8).fillCircle(width * 0.2, 60, 20);
  }

  const layers: [number, number, number][] = era === 'past'
    ? [[0.25, 0xd59a6a, 0.8], [0.5, 0xb97d55, 0.9]]
    : [[0.25, 0x203646, 0.9], [0.5, 0x2a4556, 0.95]];
  layers.forEach(([sf, color, a], li) => {
    const hills = scene.add.graphics().setScrollFactor(sf).setDepth(-80 + li);
    const r = rng(`hills${li}${era}`);
    hills.fillStyle(color, a);
    const pts: Phaser.Types.Math.Vector2Like[] = [{ x: 0, y: height }];
    for (let x = 0; x <= width * 1.6; x += 80) pts.push({ x, y: height * (0.45 + li * 0.15) + r() * 40 });
    pts.push({ x: width * 1.6, y: height });
    hills.fillPoints(pts, true);
    if (era === 'future' && li === 0) {
      // A distant skyline: the world moved on.
      hills.fillStyle(0x18293a, 1);
      for (let x = 40; x < width * 1.5; x += 70 + r() * 60) hills.fillRect(x, height * 0.38 - r() * 50, 18 + r() * 20, 200);
    }
  });
}
