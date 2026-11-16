/** Pixel layout of the phone display canvas, shared by drawing and hit tests. */

export const SCREEN = { width: 512, height: 1040 } as const;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const inside = (r: Rect, x: number, y: number) =>
  x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

const MARGIN = 40;
const GAP = 24;
const TILE_W = (SCREEN.width - 2 * MARGIN - GAP) / 2;
const TILE_H = 250;
const TILES_Y = 190;

/** 2×2 home screen: three apps and the puzzle. */
export function tileRect(index: number): Rect {
  const col = index % 2;
  const row = Math.floor(index / 2);
  return { x: MARGIN + col * (TILE_W + GAP), y: TILES_Y + row * (TILE_H + GAP), w: TILE_W, h: TILE_H };
}

export const TILE_COUNT = 4;

export function hitTile(x: number, y: number): number | null {
  for (let i = 0; i < TILE_COUNT; i++) if (inside(tileRect(i), x, y)) return i;
  return null;
}

// --- puzzle --------------------------------------------------------------

export const BACK: Rect = { x: 24, y: 76, w: 140, h: 52 };
export const RESET: Rect = { x: SCREEN.width - 24 - 140, y: 76, w: 140, h: 52 };
export const GRID = { x: 46, y: 300, cell: 60, size: 7 } as const;

/** Grid cell under a canvas point, if any. */
export function hitCell(x: number, y: number): { x: number; y: number } | null {
  const cx = Math.floor((x - GRID.x) / GRID.cell);
  const cy = Math.floor((y - GRID.y) / GRID.cell);
  if (cx < 0 || cy < 0 || cx >= GRID.size || cy >= GRID.size) return null;
  return { x: cx, y: cy };
}

/** Texture UV (origin bottom-left) → canvas pixels (origin top-left). */
export const uvToCanvas = (u: number, v: number) => ({ x: u * SCREEN.width, y: (1 - v) * SCREEN.height });
