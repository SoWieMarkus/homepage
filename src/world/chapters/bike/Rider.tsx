import { useFrame } from "@react-three/fiber";
import { useEffect, useState } from "react";
import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  LineBasicMaterial,
  LineSegments,
  Points,
  ShaderMaterial,
} from "three";
import { storyNow } from "../../../story/store";
import { palette } from "../../palette";
import { BONE_SHAPE, BONES, packPose, riderCloud, riderPose } from "./skeleton";
import { collapseProgress, riderPresence } from "./rig";

const N = BONES.length;

const vertexShader = /* glsl */ `
  attribute float aBone;
  attribute float aAlong;
  attribute float aAngle;
  attribute float aRadial;
  uniform vec3 uFrom[${N}];
  uniform vec3 uTo[${N}];
  uniform float uRadiusFrom[${N}];
  uniform float uRadiusTo[${N}];
  uniform float uDepth[${N}];
  uniform float uCollapse;
  uniform float uSize;
  uniform float uPixelRatio;
  varying float vLight;

  void main() {
    int i = int(aBone + 0.5);
    vec3 a = uFrom[i];
    vec3 b = uTo[i];
    vec3 axis = b - a;
    float len = length(axis);
    vec3 d = len > 1e-5 ? axis / len : vec3(0.0, 1.0, 0.0);
    vec3 ref = abs(d.z) < 0.9 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
    vec3 n1 = normalize(cross(d, ref));
    vec3 n2 = cross(d, n1);
    // n1 lies in the bone's side view (depth), n2 across it (width)
    vec3 normal = n1 * cos(aAngle) * uDepth[i] + n2 * sin(aAngle);

    // rounded ends: past either end of the bone the body narrows like a capsule
    float t = clamp(aAlong, 0.0, 1.0);
    float over = (aAlong - t) * len;
    float r = mix(uRadiusFrom[i], uRadiusTo[i], t) * aRadial;
    float cap = sqrt(max(0.0, 1.0 - (over * over) / (r * r)));
    vec3 p = mix(a, b, t) + d * over + normal * r * cap * (1.0 - uCollapse);

    // simple light from above and in front
    vLight = 0.55 + 0.45 * max(0.0, dot(normalize(normal), normalize(vec3(0.4, 1.0, 0.5))));

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * uPixelRatio * (1.0 - 0.5 * uCollapse);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uBody;
  uniform vec3 uWire;
  uniform float uCollapse;
  uniform float uOpacity;
  varying float vLight;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    if (dot(c, c) > 0.25) discard;
    vec3 color = mix(uBody * vLight, uWire, uCollapse);
    gl_FragColor = vec4(color, uOpacity * (1.0 - 0.75 * uCollapse));
  }
`;

function createRider() {
  const cloud = riderCloud();
  const geometry = new BufferGeometry();
  // positions are computed on the GPU; the attribute only sets the count
  geometry.setAttribute("position", new Float32BufferAttribute(new Float32Array(cloud.bone.length * 3), 3));
  geometry.setAttribute("aBone", new Float32BufferAttribute(cloud.bone, 1));
  geometry.setAttribute("aAlong", new Float32BufferAttribute(cloud.along, 1));
  geometry.setAttribute("aAngle", new Float32BufferAttribute(cloud.angle, 1));
  geometry.setAttribute("aRadial", new Float32BufferAttribute(cloud.radial, 1));

  const from = new Float32Array(N * 3);
  const to = new Float32Array(N * 3);
  const material = new ShaderMaterial({
    uniforms: {
      uFrom: { value: from },
      uTo: { value: to },
      uRadiusFrom: { value: BONES.map((b) => BONE_SHAPE[b].from) },
      uRadiusTo: { value: BONES.map((b) => BONE_SHAPE[b].to) },
      uDepth: { value: BONES.map((b) => BONE_SHAPE[b].depth) },
      uCollapse: { value: 0 },
      uSize: { value: 2.2 },
      uPixelRatio: { value: 1 },
      uBody: { value: new Color(palette.body) },
      uWire: { value: new Color(palette.wire) },
      uOpacity: { value: 1 },
    },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  points.raycast = () => {};

  // the stick figure the cloud collapses onto
  const lineGeometry = new BufferGeometry();
  lineGeometry.setAttribute("position", new Float32BufferAttribute(new Float32Array(N * 6), 3));
  const stick = new LineSegments(
    lineGeometry,
    new LineBasicMaterial({ color: palette.wire, transparent: true, opacity: 0, depthWrite: false }),
  );
  stick.frustumCulled = false;
  stick.raycast = () => {};

  return { points, stick, material, from, to };
}
type RiderObjects = ReturnType<typeof createRider>;

function disposeRider(r: RiderObjects) {
  r.points.geometry.dispose();
  r.material.dispose();
  r.stick.geometry.dispose();
  (r.stick.material as LineBasicMaterial).dispose();
}

/** Pose the skeleton, then let points and stick figure follow it. */
function updateRider(r: RiderObjects, crank: number, collapse: number, presence: number, pixelRatio: number) {
  packPose(riderPose(crank), r.from, r.to);
  const u = r.material.uniforms;
  u.uCollapse!.value = collapse;
  u.uOpacity!.value = presence;
  u.uPixelRatio!.value = pixelRatio;
  r.points.visible = presence > 0.01;

  const pos = r.stick.geometry.getAttribute("position") as Float32BufferAttribute;
  for (let i = 0; i < N; i++) {
    pos.setXYZ(i * 2, r.from[i * 3]!, r.from[i * 3 + 1]!, r.from[i * 3 + 2]!);
    pos.setXYZ(i * 2 + 1, r.to[i * 3]!, r.to[i * 3 + 1]!, r.to[i * 3 + 2]!);
  }
  pos.needsUpdate = true;
  const line = r.stick.material as LineBasicMaterial;
  line.opacity = collapse * presence * 0.95;
  r.stick.visible = line.opacity > 0.01;
}

/**
 * The rider as a point cloud on a skeleton: legs pedal with the cranks
 * (`crank()` gives the angle), and in the twin the cloud collapses onto a
 * stick figure. The head belongs to the gaze head.
 */
export function Rider({ crank }: { crank: () => number }) {
  const [rider] = useState(createRider);
  useEffect(() => () => disposeRider(rider), [rider]);

  useFrame(({ gl }) => {
    const p = storyNow().progress;
    updateRider(rider, crank(), collapseProgress(p), riderPresence(p), gl.getPixelRatio());
  });

  return (
    <>
      <primitive object={rider.points} />
      <primitive object={rider.stick} />
    </>
  );
}
