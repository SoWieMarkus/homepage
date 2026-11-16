import { COLS, ROWS } from "./cortex";

/*
 * The data hall's layout (metres, hall-local: floor at y = 0, rows of racks
 * along x, aisles along x between them). Racks stand shoulder to shoulder,
 * all facing +z, so from the demo's viewpoint every server front (and every
 * server that slides out) is in sight.
 */

export const HALL = { width: 22, depth: 26, wall: 4.5 } as const;
export const RACK = { w: 0.6, h: 2.2, d: 1.1, slots: 14 } as const;
const ROW_PITCH = 3.8;

/** Height of one server and the gap below the first one (m). */
export const SERVER = { h: 0.118, base: 0.2, depth: 0.95 } as const;
/** The slot (from the bottom) that holds each rack's schedulable host. */
export const HOST_SLOT = 7;

export const rowZ = (row: number) => (row - (ROWS - 1) / 2) * ROW_PITCH;
export const colX = (col: number) => (col - (COLS - 1) / 2) * RACK.w;
/** +1 if the rack's front faces +z, −1 if it faces −z (all face the demo camera). */
export const facing = (_row: number) => 1;
/** Centre height of a server slot. */
export const slotY = (slot: number) => SERVER.base + (slot + 0.5) * SERVER.h;

/** The floor hatch where the fibre comes up: at the head of the middle aisle. */
export const HATCH = { x: colX(0) - 1.6, z: (rowZ(2) + rowZ(3)) / 2 } as const;
