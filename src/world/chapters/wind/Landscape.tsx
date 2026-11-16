import { useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import {
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  type Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  SRGBColorSpace,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { palette } from "../../palette";
import { M } from "../bike/rig";
import { GLOBE_CENTRE } from "../cloud/earth";
import { landPoint, landUpright, RADIUS, turbinePositions } from "./geo";
import { type Field, type FieldKind, fieldLayout, TERRAIN, terrainHeight, treeSpots } from "./countryside";

/** Muted night colours per kind of field, a few shades each. */
const COLOURS: Record<FieldKind, string[]> = {
  crop: ["#2c3a23", "#38392a", "#2f3427", "#3a3322"],
  meadow: ["#1f3829", "#243f2d", "#1c3326", "#28412e"],
  wood: ["#14271d", "#16291f", "#13241b", "#172a20"],
};
const HEDGE = "#0f1d16";
const TEXTURE = 2048;
const SEGMENTS = 170;
/** Above this altitude (m) the countryside is hidden. */
export const LANDSCAPE_CEILING = 5000;

const u = (x: number) => (x - TERRAIN.x0) / (TERRAIN.x1 - TERRAIN.x0);
const v = (z: number) => (z - TERRAIN.z0) / (TERRAIN.z1 - TERRAIN.z0);

/** Paint the fields, their drill rows and the hedgerows into a texture. */
function paintFields(fields: Field[]): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = TEXTURE;
  canvas.height = TEXTURE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2d canvas unavailable");
  const px = (c: [number, number]): [number, number] => [u(c[0]) * TEXTURE, v(c[1]) * TEXTURE];
  const outline = (f: Field) => {
    ctx.beginPath();
    f.corners.forEach((c, i) => (i === 0 ? ctx.moveTo(...px(c)) : ctx.lineTo(...px(c))));
    ctx.closePath();
  };

  ctx.fillStyle = palette.background;
  ctx.fillRect(0, 0, TEXTURE, TEXTURE);
  for (const f of fields) {
    outline(f);
    ctx.fillStyle = COLOURS[f.kind][f.shade % 4]!;
    ctx.fill();
    if (f.kind === "crop") {
      // drill rows, a few metres apart
      ctx.save();
      outline(f);
      ctx.clip();
      const xs = f.corners.map((c) => px(c)[0]);
      const ys = f.corners.map((c) => px(c)[1]);
      ctx.strokeStyle = "rgba(220, 230, 200, 0.07)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (f.rows === 0) {
        for (let y = Math.min(...ys); y < Math.max(...ys); y += 4) {
          ctx.moveTo(Math.min(...xs), y);
          ctx.lineTo(Math.max(...xs), y);
        }
      } else {
        for (let x = Math.min(...xs); x < Math.max(...xs); x += 4) {
          ctx.moveTo(x, Math.min(...ys));
          ctx.lineTo(x, Math.max(...ys));
        }
      }
      ctx.stroke();
      ctx.restore();
    }
  }
  // hedgerows between the fields
  ctx.strokeStyle = HEDGE;
  ctx.lineWidth = 3;
  for (const f of fields) {
    outline(f);
    ctx.stroke();
  }
  // soften the edges into the dark ground
  const fade = (TERRAIN.fade / (TERRAIN.x1 - TERRAIN.x0)) * TEXTURE * 0.8;
  const edge = (x0: number, y0: number, x1: number, y1: number) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, palette.background);
    g.addColorStop(1, "rgba(11, 24, 33, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, TEXTURE, TEXTURE);
  };
  edge(0, 0, fade, 0);
  edge(TEXTURE, 0, TEXTURE - fade, 0);
  edge(0, 0, 0, fade);
  edge(0, TEXTURE, 0, TEXTURE - fade);

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.flipY = false;
  texture.anisotropy = 8;
  return texture;
}

/** The terrain patch: a grid draped on the sphere with the hills on top. */
function terrainGeometry(): BufferGeometry {
  const t = TERRAIN;
  const n = SEGMENTS;
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const p = new Vector3();
  for (let j = 0; j <= n; j++) {
    for (let i = 0; i <= n; i++) {
      const x = t.x0 + ((t.x1 - t.x0) * i) / n;
      const z = t.z0 + ((t.z1 - t.z0) * j) / n;
      // a hair above the globe so the flat rim never flickers against it
      landPoint(x, z, terrainHeight(x, z) + 0.4, p);
      position.push(p.x, p.y, p.z);
      uv.push(i / n, j / n);
    }
  }
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i;
      const b = a + 1;
      const c = a + n + 1;
      const d = c + 1;
      index.push(a, c, b, b, c, d);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(position, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** A low-poly tree (crown and trunk), standing at the origin, about 12 m tall. */
function treeGeometry(): BufferGeometry {
  const crown = new ConeGeometry(3.6, 10, 6).translate(0, 7.5, 0);
  const trunk = new CylinderGeometry(0.35, 0.5, 3, 5).translate(0, 1.5, 0);
  const merged = mergeGeometries([crown.toNonIndexed(), trunk.toNonIndexed()]);
  crown.dispose();
  trunk.dispose();
  if (!merged) throw new Error("could not merge tree geometry");
  return merged;
}

function createTrees(fields: Field[]): InstancedMesh {
  const spots = treeSpots(fields, turbinePositions());
  const count = spots.length / 3;
  const mesh = new InstancedMesh(
    treeGeometry(),
    new MeshStandardMaterial({ color: "#ffffff", roughness: 1, flatShading: true }),
    count,
  );
  const m = new Matrix4();
  const pos = new Vector3();
  const rot = new Quaternion();
  const scale = new Vector3();
  const tint = new Color();
  const greens = ["#1d3a28", "#21422d", "#1a3424", "#26462f"].map((c) => new Color(c));
  for (let i = 0; i < count; i++) {
    const x = spots[i * 3]!;
    const z = spots[i * 3 + 1]!;
    const s = spots[i * 3 + 2]!;
    landPoint(x, z, terrainHeight(x, z), pos);
    landUpright(x, z, rot);
    scale.set(s, s * (0.85 + ((i * 7) % 5) * 0.08), s);
    mesh.setMatrixAt(i, m.compose(pos, rot, scale));
    mesh.setColorAt(i, tint.copy(greens[i % greens.length]!));
  }
  mesh.raycast = () => {};
  return mesh;
}

function createLandscape() {
  const fields = fieldLayout();
  const ground = new Mesh(
    terrainGeometry(),
    new MeshStandardMaterial({ map: paintFields(fields), roughness: 1, metalness: 0 }),
  );
  ground.raycast = () => {};
  return { ground, trees: createTrees(fields) };
}
type LandscapeObjects = ReturnType<typeof createLandscape>;

function disposeLandscape(l: LandscapeObjects) {
  l.ground.geometry.dispose();
  const m = l.ground.material as MeshStandardMaterial;
  m.map?.dispose();
  m.dispose();
  l.trees.geometry.dispose();
  (l.trees.material as MeshStandardMaterial).dispose();
}

/**
 * The countryside around the wind farm: rolling hills, a patchwork of fields
 * with drill rows and hedgerows, woods and single trees. It goes away with
 * altitude, before the globe's real geography takes over.
 */
export function Landscape() {
  const [land] = useState(createLandscape);
  useEffect(() => () => disposeLandscape(land), [land]);
  const group = useRef<Group>(null);

  useFrame(({ camera }) => {
    if (!group.current) return;
    const altitude = camera.position.distanceTo(GLOBE_CENTRE) / M - RADIUS;
    // (on this small globe the farm sits ~9° east of Hamburg: from high up it would float over the Baltic)
    group.current.visible = altitude < LANDSCAPE_CEILING;
  });

  return (
    <group ref={group}>
      <primitive object={land.ground} />
      <primitive object={land.trees} />
    </group>
  );
}
