import { Quaternion, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import {
  BIKE,
  BIKE_REST,
  bikePosition,
  bikeToWorld,
  focusState,
  M,
  MOUNT_ROTATION,
  MOUNT_TILT,
  PHONE_REST,
  phonePose,
  sceneState,
  collapseProgress,
  lookPresence,
  SIGNAL_SWITCH,
  signalDistance,
  signalState,
  T,
} from "./rig";

describe("bike chapter rig", () => {
  it("parks the bike so its mount sits exactly under the phone", () => {
    const mount = bikeToWorld(BIKE.phoneMount);
    expect(mount.distanceTo(PHONE_REST)).toBeLessThan(1e-9);
  });

  it("keeps the bike far off to the left during chapter 1", () => {
    const pos = bikePosition(0.5);
    // the whole bike (≈ 1.8 m long) stays well left of the phone
    expect(pos.x + 1 * M).toBeLessThan(-20);
    expect(bikePosition(1.5).equals(BIKE_REST)).toBe(true);
  });

  it("starts the phone upright at the origin and ends it on the mount", () => {
    const start = phonePose(0);
    expect(start.position.length()).toBe(0);
    expect(start.rotation.angleTo(new Quaternion())).toBeLessThan(1e-6);

    const end = phonePose(1.2);
    expect(end.position.distanceTo(PHONE_REST)).toBeLessThan(1e-9);
    expect(end.rotation.angleTo(new Quaternion().setFromEuler(MOUNT_ROTATION))).toBeLessThan(1e-6);
  });

  it("points the mounted display back at the rider and up, leaning back like a bar mount", () => {
    const normal = new Vector3(0, 0, 1).applyQuaternion(phonePose(1.2).rotation);
    expect(normal.x).toBeLessThan(-0.55);
    expect(normal.y).toBeGreaterThan(0.7);
    // the display's up direction leans back towards the rider
    expect(normal.y).toBeCloseTo(Math.sin(MOUNT_TILT), 6);
  });

  it("hovers above the mount until the bike has arrived", () => {
    expect(phonePose(0.98).position.y).toBeGreaterThan(PHONE_REST.y + 0.5);
  });

  it("keeps the bike solid while riding, then a wireframe under the stick figure until the exit", () => {
    expect(sceneState(1.5)).toMatchObject({ solid: 0 });
    expect(sceneState(T.convert[1]).solid).toBe(1);
    expect(sceneState(1.85).wireOpacity).toBeGreaterThan(0.6);
    expect(sceneState(2.1).wireOpacity).toBe(0);
    expect(focusState(1.85).wireOpacity).toBeGreaterThan(0.9);
    expect(focusState(2.1).wireOpacity).toBe(0);
  });

  it("lets the rider see a red light ahead turn green before passing it", () => {
    expect(signalState(T.signal[0])).toBe("red");
    expect(signalState(SIGNAL_SWITCH.amber + 0.005)).toBe("redAmber");
    expect(signalState(SIGNAL_SWITCH.green)).toBe("green");
    // still ahead when it switches, behind the rider at the end
    expect(signalDistance(SIGNAL_SWITCH.green)).toBeGreaterThan(10);
    expect(signalDistance(T.signal[1])).toBeLessThan(0);
  });

  it("only allows looking around through the rider's eyes", () => {
    expect(lookPresence(T.look[0] - 0.01)).toBe(0);
    expect(lookPresence((T.look[0] + T.look[1]) / 2)).toBe(1);
    expect(lookPresence(T.look[1] + 0.01)).toBe(0);
  });

  it("collapses the point cloud only in the twin", () => {
    expect(collapseProgress(1.6)).toBe(0);
    expect(collapseProgress(T.collapse[1])).toBe(1);
  });
});
