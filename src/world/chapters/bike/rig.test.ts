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
  PHONE_REST,
  phonePose,
  sceneState,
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

  it("points the mounted display at the rider and slightly up", () => {
    const normal = new Vector3(0, 0, 1).applyQuaternion(phonePose(1.2).rotation);
    expect(normal.x).toBeLessThan(-0.8);
    expect(normal.y).toBeGreaterThan(0.4);
  });

  it("hovers above the mount until the bike has arrived", () => {
    expect(phonePose(0.98).position.y).toBeGreaterThan(PHONE_REST.y + 0.5);
  });

  it("converts the scene to a twin and keeps phone + face for the lab", () => {
    expect(sceneState(1.3)).toMatchObject({ solid: 0 });
    expect(sceneState(1.75).solid).toBe(1);
    expect(sceneState(1.85).wireOpacity).toBe(0);
    expect(focusState(1.85).wireOpacity).toBeGreaterThan(0.9);
    expect(focusState(2.1).wireOpacity).toBe(0);
  });
});
