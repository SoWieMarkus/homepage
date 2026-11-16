import { BufferGeometry, Euler, Float32BufferAttribute, Vector3 } from "three";
import { TURBINE } from "./geo";

/*
 * One wind turbine's shape (metres, local frame: tower up +y, rotor axis along
 * x with the rotor facing −x). The 3D model and the points that fly in from
 * Hamburg both use it, so the points land exactly on the surfaces.
 */

export const TURBINE_MODEL = {
  tower: { bottom: 2.3, top: 1.35 },
  /** nacelle box (rounded), centred at x on top of the tower */
  nacelle: { x: 1.8, length: 12, height: 4.2, width: 4.2 },
  /** height of the rotor axis above the tower foot */
  axis: TURBINE.hub + 1.5,
  /** the hub's front, where the spinner sits */
  rotorX: -4.6,
  spinner: { radius: 1.9, length: 3.4 },
  blade: {
    /** distance from the rotor axis to the blade root */
    offset: 1.6,
    length: TURBINE.rotor - 1.6,
    rootChord: 1.8,
    maxChord: 3.4,
    tipChord: 0.45,
    /** fraction of the span where the blade is widest */
    shoulder: 0.18,
    twist: 0.38,
  },
} as const;

const smooth = (t: number) => t * t * (3 - 2 * t);

/** Blade cross-section at span fraction s (0 root … 1 tip): chord, thickness, twist. */
export function bladeSection(s: number): { chord: number; thickness: number; twist: number } {
  const b = TURBINE_MODEL.blade;
  if (s < b.shoulder) {
    // round root growing into the airfoil
    const k = smooth(s / b.shoulder);
    const chord = b.rootChord + (b.maxChord - b.rootChord) * k;
    return { chord, thickness: chord * (1 - 0.75 * k), twist: b.twist };
  }
  const k = (s - b.shoulder) / (1 - b.shoulder);
  const chord = b.maxChord + (b.tipChord - b.maxChord) * k ** 0.8;
  return { chord, thickness: chord * 0.25 * (1 - 0.4 * k), twist: b.twist * (1 - k) ** 1.5 };
}

/**
 * Point on the blade surface (blade frame: span along +y from the rotor axis,
 * chord in the rotor plane along z, thickness along the axis x).
 */
export function bladePoint(s: number, angle: number, out = new Vector3()): Vector3 {
  const b = TURBINE_MODEL.blade;
  const { chord, thickness, twist } = bladeSection(s);
  // pitch axis at a quarter chord from the leading edge
  const z = (chord / 2) * Math.cos(angle) - chord * 0.15;
  const x = (thickness / 2) * Math.sin(angle);
  return out.set(
    x * Math.cos(twist) - z * Math.sin(twist),
    b.offset + s * b.length,
    x * Math.sin(twist) + z * Math.cos(twist),
  );
}

/** The blade as a closed lofted mesh. */
export function bladeGeometry(spans = 20, around = 12): BufferGeometry {
  const position: number[] = [];
  const index: number[] = [];
  const p = new Vector3();
  for (let i = 0; i < spans; i++) {
    // denser near the root, where the shape changes most
    const s = (i / (spans - 1)) ** 1.4 * 0.995;
    for (let j = 0; j < around; j++) {
      bladePoint(s, (j / around) * Math.PI * 2, p);
      position.push(p.x, p.y, p.z);
    }
  }
  for (let i = 0; i < spans - 1; i++) {
    for (let j = 0; j < around; j++) {
      const a = i * around + j;
      const b = i * around + ((j + 1) % around);
      const c = a + around;
      const d = b + around;
      index.push(a, b, c, b, d, c);
    }
  }
  // tip and root caps
  const tip = position.length / 3;
  position.push(0, TURBINE_MODEL.blade.offset + TURBINE_MODEL.blade.length, -0.05);
  const root = tip + 1;
  position.push(0, TURBINE_MODEL.blade.offset, 0);
  const last = (spans - 1) * around;
  for (let j = 0; j < around; j++) {
    index.push(last + j, last + ((j + 1) % around), tip);
    index.push((j + 1) % around, j, root);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(position, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** A point on the surface of one turbine, in its local frame, with the rotor at `rotor` radians. */
export function turbineSurfacePoint(rotor: number, rand: () => number, out: Vector3): Vector3 {
  const m = TURBINE_MODEL;
  const pick = rand();
  const a = rand() * Math.PI * 2;
  if (pick < 0.32) {
    // tower: tapered cylinder
    const h = rand();
    const r = m.tower.bottom + (m.tower.top - m.tower.bottom) * h;
    return out.set(Math.cos(a) * r, h * TURBINE.hub, Math.sin(a) * r);
  }
  if (pick < 0.47) {
    // nacelle
    const n = m.nacelle;
    return out.set(
      n.x + (rand() - 0.5) * n.length,
      m.axis + (rand() - 0.5) * n.height,
      (rand() - 0.5) * n.width,
    );
  }
  if (pick < 0.52) {
    // spinner: a cone in front of the hub
    const k = rand();
    const r = m.spinner.radius * (1 - k);
    return out.set(m.rotorX - k * m.spinner.length, m.axis + Math.cos(a) * r, Math.sin(a) * r);
  }
  // one of three blades
  const blade = Math.floor(rand() * 3);
  bladePoint(rand() ** 0.8, a, out);
  out.applyEuler(new Euler(rotor + (blade * Math.PI * 2) / 3, 0, 0));
  return out.add(new Vector3(m.rotorX, m.axis, 0));
}
