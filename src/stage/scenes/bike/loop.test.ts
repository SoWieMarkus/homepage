import { describe, expect, it } from "vitest";
import { atLight, loopAt, ridden, shoulderView, signalAt, SPACING, SPEED } from "./loop";

const times = Array.from({ length: 500 }, (_, i) => i * 0.1);

describe("green wave", () => {
  it("starts where the phone lands and never stops", () => {
    expect(ridden(0)).toBe(0);
    for (const t of times.slice(1)) expect(ridden(t)).toBeGreaterThan(ridden(t - 0.1));
    expect(loopAt(10).speed).toBe(SPEED);
  });

  it("starts smoothly", () => {
    expect(ridden(2.0001) - ridden(1.9999)).toBeCloseTo(SPEED * 0.0002, 5);
  });

  it("turns every light green before the rider reaches it", () => {
    const close = times.map((t) => loopAt(t).lights[0]).filter((l) => l.distance < 15);
    expect(close.length).toBeGreaterThan(10);
    for (const light of close) expect(light.signal).toBe("green");
  });

  it("puts the camera at the light while it switches, and back with the rider before it passes", () => {
    for (let d = 30; d >= 20; d -= 0.5) expect(atLight(d)).toBe(1);
    expect(signalAt(27)).toBe("red");
    expect(signalAt(20)).toBe("green");
    expect(atLight(6)).toBe(0);
    expect(atLight(SPACING - 1)).toBe(0);
  });

  it("opens over the shoulder, shows the glance there, and swaps to first person only while at the light", () => {
    expect(loopAt(0).shoulder).toBe(1);
    for (const s of times.map((t) => loopAt(t))) {
      if (s.onPhone) expect(s.shoulder).toBe(1);
      const d = s.lights[0].distance;
      if (s.shoulder > 0 && s.shoulder < 1 && d < 40) expect(s.atLight).toBe(1);
    }
    expect(shoulderView(10)).toBe(0);
  });

  it("glances at the phone while the camera rides along", () => {
    const glances = times.map((t) => loopAt(t)).filter((s) => s.onPhone);
    expect(glances.length).toBeGreaterThan(10);
    for (const s of glances) expect(s.atLight).toBe(0);
    expect(Math.max(...glances.map((s) => s.glanceFor))).toBeGreaterThan(1);
  });

  it("holds still with reduced motion", () => {
    expect(loopAt(5, true)).toEqual(loopAt(40, true));
    expect(loopAt(40, true).onPhone).toBe(true);
  });
});
