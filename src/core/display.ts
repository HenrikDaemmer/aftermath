import type Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../shared/constants';

/**
 * CRISP RENDERING
 *
 * The whole game is laid out in a logical 1280x720 space. On a high-DPI
 * screen that canvas used to be stretched by the browser (blurry). Instead we
 * make the real canvas RENDER_SCALE times bigger and zoom every camera by the
 * same factor, so vector shapes and text are drawn at the screen's real
 * pixel density. Game logic never sees RENDER_SCALE; only cameras, text and
 * generated textures do.
 */
function computeRenderScale(): number {
  if (typeof window === 'undefined') return 1;
  const dpr = window.devicePixelRatio || 1;
  // Size for the largest the game can get (full screen), not just the current window.
  const w = Math.max(window.innerWidth, window.screen?.width ?? 0);
  const h = Math.max(window.innerHeight, window.screen?.height ?? 0);
  const fit = Math.min(w / GAME_WIDTH, h / GAME_HEIGHT);
  const ideal = Math.ceil(dpr * fit * 4) / 4;
  return Math.min(3, Math.max(1, ideal));
}

export const RENDER_SCALE = computeRenderScale();

/** Generated textures are drawn at this integer scale and displayed at 1/TEX_SCALE. */
export const TEX_SCALE = Math.ceil(RENDER_SCALE);

export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
export const SERIF = 'Georgia, "Times New Roman", serif';

/** Text style with the right internal resolution. Use for every Text object. */
export const crisp = (style: Phaser.Types.GameObjects.Text.TextStyle): Phaser.Types.GameObjects.Text.TextStyle => ({
  fontFamily: FONT,
  resolution: RENDER_SCALE,
  ...style,
});

/** A camera that shows the logical screen space 1:1 (UI, menu). */
export function fitCameraToScreen(cam: Phaser.Cameras.Scene2D.Camera): void {
  cam.setOrigin(0, 0).setZoom(RENDER_SCALE);
}

/**
 * A camera zoomed around its centre shifts objects with scrollFactor < 1.
 * Offset such an object by this amount (in world units) to put it back where
 * it would be without zoom. `viewW/viewH` are the logical viewport size.
 */
export function parallaxOffset(scrollFactor: number, viewW: number, viewH: number): { x: number; y: number } {
  const k = (1 - scrollFactor) * (RENDER_SCALE - 1);
  return { x: (k * viewW) / 2, y: (k * viewH) / 2 };
}
