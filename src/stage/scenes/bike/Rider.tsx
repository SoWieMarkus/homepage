import { useFrame } from "@react-three/fiber";
import { useEffect, useState } from "react";
import { BufferGeometry, Color, Float32BufferAttribute, Points, ShaderMaterial } from "three";
import { palette } from "../../palette";
import { BONE_SHAPE, BONES, packPose, riderCloud, riderPose } from "./skeleton";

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
    vec3 p = mix(a, b, t) + d * over + normal * r * cap;

    // simple light from above and in front
    vLight = 0.55 + 0.45 * max(0.0, dot(normalize(normal), normalize(vec3(0.4, 1.0, 0.5))));

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * uPixelRatio;
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uBody;
  uniform float uOpacity;
  varying float vLight;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    if (dot(c, c) > 0.25) discard;
    gl_FragColor = vec4(uBody * vLight, uOpacity);
  }
`;

class RiderCloudObject {
  readonly points: Points;
  private readonly material: ShaderMaterial;
  private readonly from = new Float32Array(N * 3);
  private readonly to = new Float32Array(N * 3);

  constructor() {
    const cloud = riderCloud();
    const geometry = new BufferGeometry();
    // positions are computed on the GPU; the attribute only sets the count
    geometry.setAttribute("position", new Float32BufferAttribute(new Float32Array(cloud.bone.length * 3), 3));
    geometry.setAttribute("aBone", new Float32BufferAttribute(cloud.bone, 1));
    geometry.setAttribute("aAlong", new Float32BufferAttribute(cloud.along, 1));
    geometry.setAttribute("aAngle", new Float32BufferAttribute(cloud.angle, 1));
    geometry.setAttribute("aRadial", new Float32BufferAttribute(cloud.radial, 1));

    this.material = new ShaderMaterial({
      uniforms: {
        uFrom: { value: this.from },
        uTo: { value: this.to },
        uRadiusFrom: { value: BONES.map((b) => BONE_SHAPE[b].from) },
        uRadiusTo: { value: BONES.map((b) => BONE_SHAPE[b].to) },
        uDepth: { value: BONES.map((b) => BONE_SHAPE[b].depth) },
        uSize: { value: 2.2 },
        uPixelRatio: { value: 1 },
        uBody: { value: new Color(palette.body) },
        uOpacity: { value: 1 },
      },
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
    });
    this.points = new Points(geometry, this.material);
    this.points.frustumCulled = false;
    this.points.userData.selfFade = true;
  }

  /** Pose the skeleton; the points follow it on the GPU. */
  update(crank: number, opacity: number, pixelRatio: number) {
    packPose(riderPose(crank), this.from, this.to);
    const u = this.material.uniforms;
    u.uOpacity!.value = opacity;
    u.uPixelRatio!.value = pixelRatio;
    this.points.visible = opacity > 0.01;
  }

  dispose() {
    this.points.geometry.dispose();
    this.material.dispose();
  }
}

interface RiderProps {
  /** crank angle (radians) and opacity, read every frame */
  state: () => { crank: number; opacity: number };
}

/**
 * The rider as a point cloud on a skeleton: legs pedal with the cranks.
 * The head is separate (it turns to look).
 */
export function Rider({ state }: RiderProps) {
  const [rider] = useState(() => new RiderCloudObject());
  useEffect(() => () => rider.dispose(), [rider]);
  useFrame(({ gl }) => {
    const s = state();
    rider.update(s.crank, s.opacity, gl.getPixelRatio());
  });
  return <primitive object={rider.points} />;
}
