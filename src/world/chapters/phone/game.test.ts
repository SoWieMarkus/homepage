import { describe, expect, it } from "vitest";
import { createGame, directionTowards, move } from "./game";

describe("block puzzle", () => {
  it("parses the level", () => {
    const g = createGame();
    expect(g.player).toEqual({ x: 3, y: 3 });
    expect(g.block).toEqual({ x: 2, y: 2 });
    expect(g.grid[4]?.[4]).toBe("target");
  });

  it("does not walk into walls", () => {
    const g = createGame(["###", "#P#", "###"]);
    expect(move(g, "up")).toBe(g);
  });

  it("pushes the block, but not into walls", () => {
    const g = createGame(["#####", "#PB.#", "#####"]);
    const pushed = move(g, "right");
    expect(pushed.block).toEqual({ x: 3, y: 1 });
    expect(pushed.player).toEqual({ x: 2, y: 1 });
    expect(move(pushed, "right")).toBe(pushed);
  });

  it("is solved when the block lands on the target", () => {
    let g = createGame(["#####", "#PBT#", "#####"]);
    g = move(g, "right");
    expect(g.solved).toBe(true);
    expect(move(g, "left")).toBe(g);
  });

  it("has a solvable default level", () => {
    // block (2,2) → target (4,4): push right twice, then down twice
    let g = createGame();
    for (const d of ["left", "left", "up", "right", "right"] as const) g = move(g, d);
    expect(g.block).toEqual({ x: 4, y: 2 });
    for (const d of ["up", "right", "down", "down"] as const) g = move(g, d);
    expect(g.solved).toBe(true);
    expect(g.moves).toBe(9);
  });

  it("maps taps to the dominant direction", () => {
    expect(directionTowards({ x: 3, y: 3 }, { x: 5, y: 4 })).toBe("right");
    expect(directionTowards({ x: 3, y: 3 }, { x: 3, y: 1 })).toBe("up");
    expect(directionTowards({ x: 3, y: 3 }, { x: 3, y: 3 })).toBeNull();
  });
});
