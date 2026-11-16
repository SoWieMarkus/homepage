import { extend, type ThreeElement, useFrame } from "@react-three/fiber";
import { type ReactNode, type RefObject, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  AdditiveBlending,
  Box3,
  DoubleSide,
  EdgesGeometry,
  type Group,
  LineBasicMaterial,
  LineSegments,
  type Material,
  type Mesh,
  type Object3D,
  Quaternion,
  ShaderMaterial,
  Vector3,
} from "three";
import { setOpacity } from "../mutate";
import { palette } from "../palette";
import { applyScan, createScanUniforms, isVisible, type ScanState, scanFronts } from "./scanMaterial";

interface TwinProps {
  /** Called every frame: what the twin shows right now. */
  state: () => ScanState;
  /** Sweep direction of the scan plane. */
  direction?: [number, number, number];
  /** Crease angle (degrees) above which an edge is drawn in the wireframe. */
  edgeAngle?: number;
  /**
   * Measure the sweep extent from this object instead of the twin itself,
   * so several twins can share one scan (e.g. rider, phone and bike).
   */
  extentFrom?: RefObject<Object3D | null>;
  /** Re-measure every frame (for twins that move). */
  dynamic?: boolean;
  /** Draw the glowing scan plane. */
  showPlane?: boolean;
  children: ReactNode;
}

const isMesh = (o: Object3D): o is Mesh => (o as Mesh).isMesh === true;
const SKIP = "scanSkip";
const UP: [number, number, number] = [0, 1, 0];

interface Extent {
  min: number;
  max: number;
  center: Vector3;
  size: number;
  corners: Vector3[];
}

function measure(target: Object3D, dir: Vector3): Extent {
  target.updateWorldMatrix(true, true);
  const box = new Box3();
  target.traverse((o) => {
    if (isMesh(o) && !o.userData[SKIP] && o.visible) box.expandByObject(o, false);
  });
  const corners = [box.min, box.max].flatMap((a) =>
    [box.min, box.max].flatMap((b) => [box.min, box.max].map((c) => new Vector3(a.x, b.y, c.z))),
  );
  const along = corners.map((c) => c.dot(dir));
  return {
    min: Math.min(...along),
    max: Math.max(...along),
    center: box.getCenter(new Vector3()),
    size: box.getSize(new Vector3()).length(),
    corners,
  };
}

/**
 * Wraps plain meshes and gives them the digital-twin look: a glowing scan
 * plane sweeps through and switches parts between solid and wireframe twin.
 */
export function Twin({
  state,
  direction = UP,
  edgeAngle = 25,
  extentFrom,
  dynamic = false,
  showPlane = true,
  children,
}: TwinProps) {
  const group = useRef<Group>(null);
  const plane = useRef<Mesh>(null);
  // three.js objects are mutated every frame, so they live in refs
  const [initialUniforms] = useState(() => createScanUniforms(palette.accent));
  const uniformsRef = useRef(initialUniforms);
  const lines = useRef<LineSegments[]>([]);
  const extent = useRef<Extent | null>(null);
  const [dx, dy, dz] = direction;
  const dir = useMemo(() => new Vector3(dx, dy, dz).normalize(), [dx, dy, dz]);

  useLayoutEffect(() => {
    const root = group.current;
    if (!root) return;
    const uniforms = uniformsRef.current;
    uniforms.uScanDir.value.copy(dir);

    const meshes: Mesh[] = [];
    root.traverse((o) => {
      if (isMesh(o) && !o.userData[SKIP]) meshes.push(o);
    });

    const added: LineSegments[] = [];
    for (const mesh of meshes) {
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of materials) applyScan(m as Material, uniforms, "solid");

      const edges = new EdgesGeometry(mesh.geometry, edgeAngle);
      const material = new LineBasicMaterial({ color: palette.wire, transparent: true, opacity: 0.75 });
      applyScan(material, uniforms, "wire");
      const line = new LineSegments(edges, material);
      line.userData[SKIP] = true;
      line.raycast = () => {};
      mesh.add(line);
      added.push(line);
    }
    lines.current = added;
    extent.current = null;

    return () => {
      for (const line of added) {
        line.removeFromParent();
        line.geometry.dispose();
        (line.material as Material).dispose();
      }
      lines.current = [];
    };
  }, [dir, edgeAngle]);

  useFrame(() => {
    const root = group.current;
    if (!root) return;
    const s = state();
    root.visible = isVisible(s);
    if (!root.visible) return;

    if (!extent.current || dynamic || extentFrom) {
      const e = measure(extentFrom?.current ?? root, dir);
      const uniforms = uniformsRef.current;
      // band scales with the depth swept through
      uniforms.uScanBand.value = (e.max - e.min) * 0.06 + e.size * 0.01;
      extent.current = e;
    }
    const { min, max, center, corners } = extent.current;
    const uniforms = uniformsRef.current;
    const f = scanFronts(s, min, max, uniforms.uScanBand.value);
    uniforms.uSolidFront.value = f.solid;
    uniforms.uWireFront.value = f.wire;
    uniforms.uScanSign.value = s.sign;
    setOpacity(
      lines.current.map((l) => l.material as LineBasicMaterial),
      s.wireOpacity,
    );

    const p = plane.current;
    if (!p) return;
    p.visible = showPlane && f.intensity > 0.01;
    if (!p.visible) return;
    // fit the plane to the outline as seen along the sweep, centred on the front
    const q = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), dir);
    const spread = (axis: Vector3) => {
      const d = corners.map((c) => c.dot(axis));
      return Math.max(...d) - Math.min(...d);
    };
    p.quaternion.copy(q);
    p.scale.set(
      spread(new Vector3(1, 0, 0).applyQuaternion(q)) * 1.15,
      spread(new Vector3(0, 1, 0).applyQuaternion(q)) * 1.15,
      1,
    );
    p.position.copy(center).addScaledVector(dir, f.plane - center.dot(dir));
    if (p.parent) {
      p.parent.worldToLocal(p.position);
      // undo parent rotation/scale so the plane stays world-aligned
      const parentQ = p.parent.getWorldQuaternion(new Quaternion()).invert();
      p.quaternion.premultiply(parentQ);
      const ps = p.parent.getWorldScale(new Vector3());
      p.scale.divide(ps);
    }
    (p.material as ShaderMaterial).uniforms.uIntensity!.value = f.intensity;
  });

  return (
    <group ref={group}>
      {children}
      <mesh ref={plane} userData={{ [SKIP]: true }} raycast={() => {}} renderOrder={10} visible={false}>
        <planeGeometry args={[1, 1, 1, 1]} />
        <scanPlaneMaterial />
      </mesh>
    </group>
  );
}

// --- scan plane -------------------------------------------------------------

class ScanPlaneMaterial extends ShaderMaterial {
  constructor() {
    super({
      uniforms: {
        uIntensity: { value: 0 },
        uColor: { value: palette.accentColor },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uIntensity;
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          vec2 c = abs(vUv - 0.5) * 2.0;
          float fade = 1.0 - smoothstep(0.55, 1.0, max(c.x, c.y));
          vec2 g = abs(fract(vUv * 24.0) - 0.5);
          float grid = 1.0 - smoothstep(0.0, 0.06, min(g.x, g.y));
          float a = (0.012 + grid * 0.22) * fade * uIntensity;
          gl_FragColor = vec4(uColor, a);
        }
      `,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
    });
  }
}

declare module "@react-three/fiber" {
  interface ThreeElements {
    scanPlaneMaterial: ThreeElement<typeof ScanPlaneMaterial>;
  }
}

extend({ ScanPlaneMaterial });
