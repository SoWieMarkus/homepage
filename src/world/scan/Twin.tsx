import { extend, type ThreeElement, useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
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
import type { Reveal } from "../../story/progress";
import { palette } from "../palette";
import { applyScan, createScanUniforms, scanFronts } from "./scanMaterial";

interface TwinProps {
  /** Called every frame; how far this twin is built. */
  reveal: () => Reveal;
  /** Sweep direction of the scan plane. */
  direction?: [number, number, number];
  /** Crease angle (degrees) above which an edge is drawn in the wireframe. */
  edgeAngle?: number;
  children: ReactNode;
}

const isMesh = (o: Object3D): o is Mesh => (o as Mesh).isMesh === true;
const SKIP = "scanSkip";

/**
 * Wraps plain meshes and gives them the digital-twin transition:
 * a glowing scan plane sweeps through, turning the object into a wireframe
 * twin and then into a solid (or the other way round).
 */
export function Twin({ reveal, direction = [0, 1, 0], edgeAngle = 25, children }: TwinProps) {
  const group = useRef<Group>(null);
  const plane = useRef<Mesh>(null);
  const uniforms = useMemo(() => createScanUniforms(palette.accent), []);
  const extent = useRef({ min: 0, max: 1, center: new Vector3(), size: 1 });
  const [dx, dy, dz] = direction;
  const dir = useMemo(() => new Vector3(dx, dy, dz).normalize(), [dx, dy, dz]);

  useLayoutEffect(() => {
    const root = group.current;
    if (!root) return;
    uniforms.uScanDir.value.copy(dir);

    const meshes: Mesh[] = [];
    root.traverse((o) => {
      if (isMesh(o) && !o.userData[SKIP]) meshes.push(o);
    });

    const lines: LineSegments[] = [];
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
      lines.push(line);
    }

    // extent along the sweep direction, measured once in world space
    root.updateWorldMatrix(true, true);
    const box = new Box3();
    for (const mesh of meshes) box.expandByObject(mesh, true);
    const corners = [box.min, box.max].flatMap((a) =>
      [box.min, box.max].flatMap((b) => [box.min, box.max].map((c) => new Vector3(a.x, b.y, c.z))),
    );
    const along = corners.map((c) => c.dot(dir));
    const size = box.getSize(new Vector3()).length();
    extent.current = { min: Math.min(...along), max: Math.max(...along), center: box.getCenter(new Vector3()), size };
    uniforms.uScanBand.value = size * 0.06;
    uniforms.uScanCell.value = size * 0.012;

    if (plane.current) {
      plane.current.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), dir));
      plane.current.scale.setScalar(size * 1.1);
    }

    return () => {
      for (const line of lines) {
        line.removeFromParent();
        line.geometry.dispose();
        (line.material as Material).dispose();
      }
    };
  }, [uniforms, dir, edgeAngle]);

  useFrame(() => {
    const root = group.current;
    if (!root) return;
    const { value, exiting } = reveal();
    root.visible = value > 0.001;
    if (!root.visible) return;

    const { min, max, center } = extent.current;
    const f = scanFronts(value, exiting, min, max, uniforms.uScanBand.value);
    uniforms.uSolidFront.value = f.solid;
    uniforms.uWireFront.value = f.wire;
    uniforms.uScanSign.value = exiting ? -1 : 1;

    const p = plane.current;
    if (p) {
      p.visible = f.intensity > 0.01;
      // put the plane on the front, through the object's center
      p.position.copy(center).addScaledVector(dir, f.plane - center.dot(dir));
      p.parent?.worldToLocal(p.position);
      (p.material as ShaderMaterial).uniforms.uIntensity!.value = f.intensity;
    }
  });

  return (
    <group ref={group}>
      {children}
      <mesh ref={plane} userData={{ [SKIP]: true }} raycast={() => {}} renderOrder={10}>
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
          float a = (0.05 + grid * 0.35) * fade * uIntensity;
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
