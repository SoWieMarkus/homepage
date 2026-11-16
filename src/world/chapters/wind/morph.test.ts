import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { isVisible } from "../../scan/scanMaterial";
import { terrainHeight } from "./countryside";
import {
  allGreen,
  CENTRE,
  riderOnRoute,
  signalGreen,
  landPoint,
  ROUTE,
  streetCloud,
  T,
  TURBINE,
  turbinePositions,
} from "./geo";
import {
  builtProgress,
  createStream,
  departure,
  MORPH,
  morphProgress,
  settleProgress,
  turbineState,
} from "./morph";

describe("city → wind farm morph", () => {
  const city = streetCloud();
  const stream = createStream(city);
  const count = stream.position.length / 3;

  it("sends every point of the city, our street included", () => {
    const total = (city.major.position.length + city.minor.position.length) / 3;
    expect(count).toBe(total);
    expect(stream.route.length).toBe(count);
    expect(stream.route.some((r) => r >= 0)).toBe(true);
  });

  it("lets the green wave finish before the city lifts off", () => {
    expect(riderOnRoute(T.morph[0])).toBe(ROUTE.length);
    expect(allGreen(T.morph[0])).toBe(1);
    expect(riderOnRoute(T.greenWave[0])).toBe(0);
  });

  it("switches each signal green just before the cyclist gets there", () => {
    const mid = (T.greenWave[0] + T.greenWave[1]) / 2;
    const at = riderOnRoute(mid);
    expect(signalGreen(at + ROUTE.spacing * 0.3, mid)).toBe(true);
    expect(signalGreen(at + ROUTE.spacing * 2, mid)).toBe(false);
    // slow enough to follow: at most one signal per 0.005 of progress on average
    expect(ROUTE.length / ROUTE.spacing / ((T.greenWave[1] - T.greenWave[0]) / 0.005)).toBeLessThan(1);
  });

  it("times departures and flights to end exactly when the morph ends", () => {
    expect(MORPH.lead + MORPH.flight).toBeCloseTo(1, 9);
  });

  it("lands every point on a turbine", () => {
    const sites = turbinePositions().map(([x, z]) => landPoint(x, z, terrainHeight(x, z)));
    const p = new Vector3();
    for (let i = 0; i < count; i += 7) {
      p.fromArray(stream.target, i * 3);
      const nearest = Math.min(...sites.map((s) => s.distanceTo(p)));
      expect(nearest).toBeLessThan(TURBINE.hub + TURBINE.rotor + 10);
      expect(stream.dest[i * 3 + 2]).toBeGreaterThanOrEqual(0);
    }
  });

  it("peels the city away from the side facing the wind farm", () => {
    const toward = departure(CENTRE.x + 2000, CENTRE.z - 500, 0.5);
    const middle = departure(CENTRE.x, CENTRE.z, 0.5);
    const away = departure(CENTRE.x - 2000, CENTRE.z + 500, 0.5);
    expect(toward).toBeLessThan(middle);
    expect(middle).toBeLessThan(away);
    // every point leaves within the first `lead` of the morph
    for (let i = 0; i < stream.position.length; i += 3 * 13) {
      const d = departure(stream.position[i]!, stream.position[i + 1]!, stream.position[i + 2]!);
      expect(d).toBeGreaterThanOrEqual(0);
      expect(d).toBeLessThanOrEqual(MORPH.lead);
    }
  });

  it("builds the twin only after the points have arrived", () => {
    expect(isVisible(turbineState(T.morph[0]))).toBe(false);
    expect(isVisible(turbineState(2.5))).toBe(false);
    expect(morphProgress(T.twinWire[0])).toBeGreaterThan(0.85);
    expect(turbineState(T.park[0] + 0.1)).toMatchObject({ solid: 1, wire: 1 });
    expect(builtProgress(T.twinSolid[1])).toBe(1);
    expect(settleProgress(T.settle[1])).toBe(1);
  });
});
