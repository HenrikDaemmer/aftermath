import Phaser from 'phaser';
import type { EntityState, Era } from '../shared/types';
import { VIEWPORTS } from '../shared/constants';
import { crisp, parallaxOffset } from './display';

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
      // Kept within ~60px above the branch so the crown never leaves the viewport.
      const blobs = Math.ceil(w / 30);
      for (let i = 0; i < blobs; i++) {
        const bx = ox + 12 + (i / Math.max(1, blobs - 1)) * (w - 24);
        const by = oy - 14 - r() * 16;
        g.fillStyle(i % 2 ? col : acc, 1).fillCircle(bx, by, 18 + r() * 10);
      }
      g.fillStyle(acc, 1).fillEllipse(0, oy - 30, 120, 60);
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
      // Lectern with an open, glowing chronicle, a beacon and a label: it must be impossible to miss.
      const glow = scene.add.ellipse(0, oy + 8, w + 60, 46, 0xfff1b0, 0.35);
      c.addAt(glow, 0);
      scene.tweens.add({ targets: glow, alpha: 0.08, scale: 1.2, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      const beam = scene.add.rectangle(0, oy - 4, 6, 70, 0xfff1b0, 0.22).setOrigin(0.5, 1);
      c.addAt(beam, 0);
      const label = scene.add.text(0, oy - 30, String(e.props?.title ?? 'CHRONICLE').toUpperCase(), crisp({
        fontSize: '11px', color: '#fff1b0', fontStyle: 'bold', backgroundColor: '#00000088', padding: { x: 5, y: 2 },
      })).setOrigin(0.5, 1);
      const arrow = scene.add.triangle(0, oy - 12, -6, 0, 6, 0, 0, 8, 0xfff1b0).setOrigin(0.5, 0.5);
      c.add([label, arrow]);
      scene.tweens.add({ targets: arrow, y: oy - 18, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      g.fillStyle(col, 1).fillRect(-4, oy + 12, 8, h - 12).fillRect(ox + 4, -4, w - 8, 4);
      g.fillStyle(mix(col, 0x000000, 0.25), 1).fillTriangle(ox, oy + 14, ox + w, oy + 6, ox + w, oy + 14).fillRect(ox, oy + 14, w, 3);
      g.fillStyle(acc, 1).fillTriangle(ox + 2, oy + 12, 0, oy + 2, 0, oy + 10).fillTriangle(ox + w - 2, oy + 6, 0, oy + 2, 0, oy + 10);
      g.lineStyle(1, mix(acc, 0x000000, 0.4), 1).lineBetween(ox + 6, oy + 9, -3, oy + 6).lineBetween(4, oy + 6, ox + w - 6, oy + 7);
      break;
    }
    case 'statue': {
      const dark = mix(col, 0x000000, 0.25);
      if (e.kind.includes('lion')) {
        // Bronze lion, facing right.
        g.fillStyle(col, 1).fillEllipse(ox + w * 0.45, oy + h * 0.55, w * 0.7, h * 0.5);
        g.fillRect(ox + w * 0.15, oy + h * 0.6, 10, h * 0.4).fillRect(ox + w * 0.62, oy + h * 0.6, 10, h * 0.4);
        g.fillStyle(dark, 1).fillCircle(ox + w * 0.8, oy + h * 0.32, h * 0.32); // mane
        g.fillStyle(col, 1).fillCircle(ox + w * 0.84, oy + h * 0.34, h * 0.2);
        g.fillStyle(dark, 1).fillCircle(ox + w * 0.9, oy + h * 0.3, 2.5).fillRect(ox + w * 0.86, oy + h * 0.44, 10, 3);
        g.lineStyle(4, col, 1).lineBetween(ox + 6, oy + h * 0.5, ox - 4, oy + h * 0.2); // tail
      } else if (e.kind.includes('fragments')) {
        g.fillStyle(col, 1).fillTriangle(ox + 4, 0, ox + 22, 0, ox + 12, oy + 6);
        g.fillRect(ox + 24, oy + 12, 14, h - 12).fillCircle(ox + 50, -9, 9);
        g.fillStyle(dark, 1).fillTriangle(ox + 38, 0, ox + w, 0, ox + w - 4, -12);
      } else {
        // Marble guardian with spear and shield.
        const cx = 0;
        g.fillStyle(col, 1).fillRect(ox + 4, -8, w - 8, 8); // base
        g.fillTriangle(cx - 16, -8, cx + 16, -8, cx + 10, oy + 34).fillTriangle(cx - 16, -8, cx - 10, oy + 34, cx + 10, oy + 34);
        g.fillRect(cx - 12, oy + 22, 24, 22).fillCircle(cx, oy + 12, 10);
        g.fillStyle(acc, 1).fillEllipse(cx - 14, oy + 52, 16, 30); // shield
        g.lineStyle(3, acc, 1).lineBetween(cx + 16, -8, cx + 16, oy - 2); // spear
        g.fillStyle(acc, 1).fillTriangle(cx + 12, oy + 2, cx + 20, oy + 2, cx + 16, oy - 8);
      }
      break;
    }
    case 'plaque': {
      const style = String(e.props?.style ?? 'stone');
      const text = String(e.props?.text ?? '');
      const styles: Record<string, { bg: number; fg: string; border: number; italic?: boolean }> = {
        stone: { bg: 0xd9d0bd, fg: '#3b2f22', border: 0x8a7f6c },
        brass: { bg: 0xc9a24a, fg: '#2b1d08', border: 0x7a5d1e },
        poster: { bg: 0x2b4c7e, fg: '#ffffff', border: 0xe8c45a },
        graffiti: { bg: -1, fg: '#ff5fa2', border: -1, italic: true },
      };
      const st = styles[style] ?? styles.stone;
      if (st.bg >= 0) {
        g.fillStyle(grade(st.bg, era), 1).fillRect(ox, oy, w, h);
        g.lineStyle(2, grade(st.border, era), 1).strokeRect(ox, oy, w, h);
      }
      const size = Number(e.props?.size ?? 11);
      const t = scene.add.text(0, oy + h / 2, text, crisp({
        fontSize: `${size}px`, fontStyle: st.italic ? 'bold italic' : 'bold', color: st.fg, align: 'center', wordWrap: { width: w - 6 }, padding: { x: 1, y: 0 },
      })).setOrigin(0.5);
      // Shrink until it fits the plaque, so level authors never have to count pixels.
      for (let fs = size; fs > 7 && (t.height > h + 2 || t.width > w); fs--) t.setFontSize(fs);
      if (style === 'graffiti') t.setAngle(-4).setShadow(1, 1, '#000000', 0, false, true);
      c.add(t);
      break;
    }
    case 'key': {
      const a = e.visual.alpha ?? 1;
      g.fillStyle(col, a).fillCircle(ox + 5, oy + h / 2, 5).fillRect(ox + 8, oy + h / 2 - 1.5, w - 8, 3).fillRect(ox + w - 4, oy + h / 2, 3, 5);
      g.fillStyle(0x000000, 0.5 * a).fillCircle(ox + 5, oy + h / 2, 2);
      if (a >= 1) {
        // A small glint: the only thing that draws the eye to it.
        const glint = scene.add.star(ox + w / 2, oy + 2, 4, 1.5, 6, acc).setAlpha(0.9);
        c.add(glint);
        scene.tweens.add({ targets: glint, alpha: 0.1, scale: 0.4, angle: 90, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      }
      break;
    }
    case 'bars': {
      g.fillStyle(col, 1).fillRect(ox, oy, w, 6).fillRect(ox, -6, w, 6);
      g.lineStyle(3, acc, 1);
      for (let y = oy + 10; y < -6; y += 14) g.lineBetween(ox + 1, y, ox + w - 1, y);
      g.fillStyle(acc, 1).fillRect(ox + w / 2 - 2, oy, 4, h);
      break;
    }
    case 'facade': {
      const style = String(e.props?.style ?? 'old');
      const palette: Record<string, [number, number]> = {
        old: [0xc9a57a, 0x7a5a3a], workshop: [0xb98c5e, 0x5e3f24], gate: [0x9b9183, 0x5f574c],
        modern: [0x7f98a8, 0xcfe6f2], bank: [0xb8b2a6, 0x6d675c],
      };
      const [base, trim] = palette[style] ?? palette.old;
      const bc = grade(base, era), tc = grade(trim, era);
      g.fillStyle(bc, 1).fillRect(ox, oy, w, h);
      if (style === 'modern') {
        g.fillStyle(tc, 0.55);
        for (let y = oy + 10; y < -20; y += 26) for (let x = ox + 8; x < ox + w - 14; x += 22) g.fillRect(x, y, 16, 18);
      } else if (style === 'bank') {
        g.fillStyle(tc, 1).fillTriangle(ox - 6, oy + 4, ox + w + 6, oy + 4, ox + w / 2, oy - 22);
        g.fillStyle(mix(bc, 0xffffff, 0.15), 1);
        for (let x = ox + 6; x < ox + w; x += 40) g.fillRect(x, oy + 40, 12, h - 40);
      } else if (style === 'gate') {
        g.fillStyle(tc, 1).fillRect(ox, oy, w, 10);
        g.fillStyle(0x000000, 0.25).fillRoundedRect(ox + w / 2 - 34, oy + 40, 68, h - 40, { tl: 34, tr: 34, bl: 0, br: 0 });
      } else {
        g.fillStyle(tc, 1).fillRect(ox, oy, w, 8);
        g.fillStyle(mix(tc, 0x000000, 0.2), 0.8);
        for (let y = oy + 26; y < -40; y += 46) for (let x = ox + 14; x < ox + w - 20; x += 44) g.fillRoundedRect(x, y, 18, 28, { tl: 9, tr: 9, bl: 0, br: 0 });
      }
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
  const label = scene.add.text(0, -h - 14, 'EXIT', crisp({ fontSize: '12px', color: '#ffffff', fontStyle: 'bold' })).setOrigin(0.5);
  c.add([glow, g, label]);
  scene.tweens.add({ targets: glow, alpha: 0.05, scale: 1.15, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  return c;
}

/** Sky, sun/haze and two parallax hill layers. */
export function drawBackground(scene: Phaser.Scene, width: number, height: number, era: Era): void {
  const vp = VIEWPORTS[era];
  // Zoomed cameras shift anything with scrollFactor < 1; put it back where it belongs.
  const parallax = (g: Phaser.GameObjects.Graphics, sf: number) => {
    const o = parallaxOffset(sf, vp.w, vp.h);
    return g.setScrollFactor(sf).setPosition(o.x, o.y);
  };
  const sky = parallax(scene.add.graphics(), 0).setDepth(-100);
  const [top, bottom] = era === 'past' ? [0xf6d7a0, 0xf0a96b] : [0x17283a, 0x3e6276];
  sky.fillGradientStyle(top, top, bottom, bottom, 1).fillRect(0, 0, vp.w, Math.max(height, vp.h));

  const deco = parallax(scene.add.graphics(), 0.1).setDepth(-90);
  if (era === 'past') {
    deco.fillStyle(0xfff1c9, 0.9).fillCircle(width * 0.78, 70, 34);
  } else {
    const r = rng('stars');
    deco.fillStyle(0xffffff, 0.7);
    for (let i = 0; i < 60; i++) deco.fillRect(r() * width, r() * height * 0.6, 2, 2);
    deco.fillStyle(0xd7e8ff, 0.8).fillCircle(width * 0.6, 58, 18);
  }

  const layers: [number, number, number][] = era === 'past'
    ? [[0.25, 0xd59a6a, 0.8], [0.5, 0xb97d55, 0.9]]
    : [[0.25, 0x203646, 0.9], [0.5, 0x2a4556, 0.95]];
  layers.forEach(([sf, color, a], li) => {
    const hills = parallax(scene.add.graphics(), sf).setDepth(-80 + li);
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
