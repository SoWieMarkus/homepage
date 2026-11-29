import { describe, expect, it } from "vitest";
import { departures } from "./departures";

const lineThree = (t: number) => departures(t).find((d) => d.line === "3")?.minutes;

describe("departure board", () => {
  it("lists the next departures, soonest first", () => {
    const board = departures(0);
    expect(board).toHaveLength(6);
    expect(board[0]).toMatchObject({ line: "10", minutes: 0 });
    const minutes = board.map((d) => d.minutes);
    expect(minutes).toEqual(minutes.toSorted((a, b) => a - b));
  });

  it("counts down and comes round again", () => {
    expect(lineThree(0)).toBe(1);
    expect(lineThree(70)).toBe(0);
    expect(departures(80, 7).some((d) => d.line === "3" && d.minutes === 9)).toBe(true);
  });
});
