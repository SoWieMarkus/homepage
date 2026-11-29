import { describe, expect, it } from "vitest";
import { faceMesh, faceSurface, insideOval, irises } from "./faceMesh";

describe("face mesh", () => {
  const face = faceMesh();
  const count = face.points.length / 3;

  it("has about as many landmarks as MediaPipe (468)", () => {
    expect(count).toBeGreaterThan(380);
    expect(count).toBeLessThan(620);
  });

  it("joins only existing landmarks", () => {
    for (const i of [...face.mesh, ...face.contours]) expect(i).toBeLessThan(count);
    expect(face.mesh.length / 2).toBeGreaterThan(count * 2);
  });

  it("is symmetric and faces forward", () => {
    for (let i = 0; i < count; i++) expect(face.points[i * 3]!).toBeGreaterThan(0);
    const [nose] = faceSurface(0, -0.1);
    const [cheek] = faceSurface(0.8, -0.1);
    expect(nose).toBeGreaterThan(cheek);
    expect(faceSurface(0.5, 0.2)[0]).toBeCloseTo(faceSurface(-0.5, 0.2)[0], 9);
  });

  it("keeps the oval narrower at the chin", () => {
    expect(insideOval(0.9, 0.3)).toBe(true);
    expect(insideOval(0.9, -0.5)).toBe(false);
  });

  it("moves the irises with the gaze", () => {
    const up = new Float32Array(30);
    const down = new Float32Array(30);
    irises(0.5, up);
    irises(-0.5, down);
    expect(up[1]!).toBeGreaterThan(down[1]!);
  });
});
