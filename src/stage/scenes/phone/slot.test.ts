import { describe, expect, it } from "vitest";
import { narrowPhoneFrame } from "./slot";

describe("narrowPhoneFrame", () => {
  const slot = { textBottom: 0.8, slotTop: 600, slotHeight: 560 };

  it("puts the phone on the slot centre and moves it up with the page", () => {
    const top = narrowPhoneFrame(slot, 0, 800);
    expect(top.y).toBeCloseTo(880 / 800);
    const scrolled = narrowPhoneFrame(slot, 400, 800);
    expect(scrolled.y).toBeCloseTo(480 / 800);
    expect(scrolled.heightShare).toBe(top.heightShare);
  });

  it("caps the phone's size", () => {
    expect(narrowPhoneFrame({ ...slot, slotHeight: 2000 }, 0, 800).heightShare).toBe(0.58);
  });

  it("falls back to the space below the text without a slot", () => {
    const frame = narrowPhoneFrame({ textBottom: 0.58, slotTop: 0, slotHeight: 0 }, 300, 800);
    expect(frame.heightShare).toBeCloseTo(0.3);
    expect(frame.y).toBeGreaterThan(0.58);
  });
});
