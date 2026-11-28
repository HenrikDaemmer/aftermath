/** Layout and tuning constants shared by core and UI. */

export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

export const HUD_HEIGHT = 44;
export const DIVIDER = 4;
/** Height of each era's viewport. Levels are usually this tall. */
export const VIEW_HEIGHT = (GAME_HEIGHT - HUD_HEIGHT - DIVIDER) / 2; // 336

export const VIEWPORTS = {
  past: { x: 0, y: HUD_HEIGHT, w: GAME_WIDTH, h: VIEW_HEIGHT },
  future: { x: 0, y: HUD_HEIGHT + VIEW_HEIGHT + DIVIDER, w: GAME_WIDTH, h: VIEW_HEIGHT },
} as const;

export const ERA_YEARS = { past: 1926, future: 2026 } as const;
export const YEARS_APART = 100;

export const PHYSICS = {
  gravity: 1200,
  runSpeed: 220,
  jumpVelocity: 480, // ~96px jump height
  climbSpeed: 150,
  coyoteMs: 90,
  jumpBufferMs: 110,
} as const;

export const PLAYER_SIZE = { w: 26, h: 40 } as const;

/** Delay between a past action and its future consequence appearing (ms). Pure drama. */
export const RIPPLE_DELAY_MS = 450;
