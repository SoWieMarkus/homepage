/**
 * A tiny block-pushing puzzle, a nod to Pushy Island: walk around and push
 * the block onto the target. Pure logic, rendered by the phone screen.
 */

export type Cell = "wall" | "floor" | "target";
export interface Pos {
  x: number;
  y: number;
}
export type Dir = "up" | "down" | "left" | "right";

export interface GameState {
  grid: Cell[][];
  player: Pos;
  block: Pos;
  moves: number;
  solved: boolean;
}

// # wall  . floor  T target  P player  B block
const LEVEL = ["#######", "#.....#", "#.B..##", "#..P..#", "#.#.T.#", "#.....#", "#######"];

export function createGame(level: string[] = LEVEL): GameState {
  let player: Pos = { x: 0, y: 0 };
  let block: Pos = { x: 0, y: 0 };
  const grid = level.map((row, y) =>
    [...row].map((ch, x): Cell => {
      if (ch === "P") player = { x, y };
      if (ch === "B") block = { x, y };
      if (ch === "#") return "wall";
      return ch === "T" ? "target" : "floor";
    }),
  );
  return { grid, player, block, moves: 0, solved: false };
}

const STEP: Record<Dir, Pos> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const add = (a: Pos, b: Pos): Pos => ({ x: a.x + b.x, y: a.y + b.y });
const same = (a: Pos, b: Pos) => a.x === b.x && a.y === b.y;
const walkable = (s: GameState, p: Pos) => {
  const cell = s.grid[p.y]?.[p.x];
  return cell !== undefined && cell !== "wall";
};

/** One move; pushes the block if it is in the way. Returns a new state. */
export function move(state: GameState, dir: Dir): GameState {
  if (state.solved) return state;
  const next = add(state.player, STEP[dir]);
  if (!walkable(state, next)) return state;

  if (same(next, state.block)) {
    const pushed = add(state.block, STEP[dir]);
    if (!walkable(state, pushed)) return state;
    const solved = state.grid[pushed.y]?.[pushed.x] === "target";
    return { ...state, player: next, block: pushed, moves: state.moves + 1, solved };
  }
  return { ...state, player: next, moves: state.moves + 1 };
}

/** Direction from the player towards a tapped cell (dominant axis), if any. */
export function directionTowards(from: Pos, to: Pos): Dir | null {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (dx === 0 && dy === 0) return null;
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? "right" : "left";
  return dy > 0 ? "down" : "up";
}
