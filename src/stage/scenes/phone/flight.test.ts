import { Quaternion, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { rest } from "../../flow";
import { sceneIndex } from "../../scenes";
import { bikePresence, flightEase, flightPose, flightProgress, morphT, phonePresence } from "./flight";

const PHONE = sceneIndex("phone");
const BIKE = sceneIndex("bike");
const TWIN = sceneIndex("twin");

describe("phone flight", () => {
  it("follows the handoff in both directions", () => {
    expect(flightProgress(rest(PHONE))).toBe(0);
    expect(flightProgress({ from: PHONE, to: BIKE, t: 0.3 })).toBeCloseTo(0.3);
    expect(flightProgress({ from: BIKE, to: PHONE, t: 0.3 })).toBeCloseTo(0.7);
    expect(flightProgress(rest(BIKE))).toBe(1);
    expect(flightProgress({ from: BIKE, to: TWIN, t: 0.5 })).toBe(1);
    expect(flightProgress({ from: PHONE, to: TWIN, t: 0.5 })).toBe(0);
  });

  it("stays solid on the way to the bike and leaves with it", () => {
    expect(phonePresence({ from: PHONE, to: BIKE, t: 0.5 })).toBe(1);
    expect(phonePresence(rest(BIKE))).toBe(1);
    expect(phonePresence({ from: BIKE, to: TWIN, t: 0.5 })).toBe(0);
    expect(phonePresence(rest(TWIN))).toBe(0);
  });

  it("starts and lands exactly on its poses", () => {
    const from = {
      position: new Vector3(1, 1, 2),
      rotation: new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -0.3),
    };
    const to = {
      position: new Vector3(0.4, 1, 0),
      rotation: new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.9),
    };
    const p = new Vector3();
    const q = new Quaternion();
    flightPose(0, from, to, p, q);
    expect(p.distanceTo(from.position)).toBeLessThan(1e-6);
    expect(Math.abs(q.dot(from.rotation))).toBeCloseTo(1);
    flightPose(1, from, to, p, q);
    expect(p.distanceTo(to.position)).toBeLessThan(1e-6);
    expect(Math.abs(q.dot(to.rotation))).toBeCloseTo(1);
    // a flat glide: never far above the line, so it stays in the shot
    for (let e = 0; e <= 1; e += 0.05) {
      flightPose(e, from, to, p, q);
      expect(p.y).toBeLessThan(1.05);
    }
  });

  it("builds the bike before the phone lands on it", () => {
    const handoff = (t: number) => ({ from: PHONE, to: BIKE, t });
    const solidAt = [...Array(101).keys()].find((i) => bikePresence(handoff(i / 100)) > 0.99) ?? 100;
    const landedAt = [...Array(101).keys()].find((i) => flightEase(i / 100) > 0.99) ?? 100;
    expect(solidAt).toBeLessThan(landedAt);
    expect(morphT(handoff(0.3))).toBeGreaterThan(0.3);
    // the same picture in both directions
    expect(bikePresence({ from: BIKE, to: PHONE, t: 0.4 })).toBeCloseTo(bikePresence(handoff(0.6)));
  });
});
