import { useFrame } from "@react-three/fiber";
import { useEffect, useState } from "react";
import { BufferGeometry, Color, Float32BufferAttribute, Points, ShaderMaterial } from "three";
import { smoothstep } from "../../../story/progress";
import { storyNow } from "../../../story/store";
import { palette } from "../../palette";
import { LAND_GLSL } from "../wind/cloudMaterial";
import { FLOW, flowPoints, flowProgress } from "./bundle";
import { T } from "./timing";

/*
 * The fibre of points from the wind farm to the data hall. Each point leaves
 * its turbine, joins the bundle (a tube around the spine, see flow.ts), rides
 * it with bright packets running along, and fans out onto a server front.
 */

const vertexShader = /* glsl */ `
  attribute vec3 aDest;
  attribute vec3 aShape;
  uniform float uFlow;
  uniform float uTime;
  uniform float uShow;
  uniform float uSize;
  uniform float uPixelRatio;
  varying float vPacket;
  varying float vShade;

  const float PI = 3.14159265;
  const float LEAD = ${FLOW.lead.toFixed(3)};
  const float RADIUS = ${FLOW.radius.toFixed(1)};
  const float GATHER = ${FLOW.gather.toFixed(3)};
  const float SPREAD = ${FLOW.spread.toFixed(3)};
  const vec2 FROM = vec2(${FLOW.from.x.toFixed(1)}, ${FLOW.from.z.toFixed(1)});
  const vec2 TO = vec2(${FLOW.to.x.toFixed(1)}, ${FLOW.to.z.toFixed(1)});
  const float H_FROM = ${FLOW.from.h.toFixed(1)};
  const float H_TO = ${FLOW.to.h.toFixed(1)};
  const float ARC = ${FLOW.arc.toFixed(1)};
  ${LAND_GLSL}

  // a point of the bundle: on the spine at u, r out from it at angle a
  vec3 bundle(float u, float a, float r) {
    vec2 d = normalize(TO - FROM);
    vec2 side = vec2(-d.y, d.x);
    vec2 xz = mix(FROM, TO, u) + side * r * cos(a);
    float h = mix(H_FROM, H_TO, u) + ARC * sin(PI * u) + r * sin(a);
    return drape(xz, h);
  }

  void main() {
    float t = clamp((uFlow - aShape.x) / (1.0 - LEAD), 0.0, 1.0);
    // the bundle twists slowly, like strands in a cable
    float a = aShape.y + uTime * 0.25;
    float r = RADIUS * aShape.z;
    vec3 p;
    float u = 0.0;
    if (t < GATHER) {
      // lift off the turbine and join the bundle
      float k = smoothstep(0.0, GATHER, t);
      p = mix(position, bundle(0.0, a, r), k);
    } else if (t < 1.0 - SPREAD) {
      u = (t - GATHER) / (1.0 - GATHER - SPREAD);
      p = bundle(u, a, r);
    } else {
      // fan out and settle onto a server front
      float k = smoothstep(1.0 - SPREAD, 1.0, t);
      p = mix(bundle(1.0, a, r), aDest, k);
      u = 1.0;
    }
    // packets: bright bands running along the bundle towards the hall
    float inBundle = step(GATHER, t) * step(t, 1.0 - SPREAD);
    vPacket = inBundle * pow(fract(u * 12.0 - uTime * 0.7), 14.0);
    vShade = 0.7 + 0.3 * aShape.z;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uShow * uSize * uPixelRatio * (1.0 + 1.4 * vPacket);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uAccent;
  uniform float uOpacity;
  varying float vPacket;
  varying float vShade;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    if (dot(c, c) > 0.25) discard;
    gl_FragColor = vec4(mix(uColor * vShade, uAccent, vPacket), uOpacity * mix(0.85, 1.0, vPacket));
  }
`;

function createFlow(): Points {
  const data = flowPoints();
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(data.source, 3));
  geometry.setAttribute("aDest", new Float32BufferAttribute(data.dest, 3));
  geometry.setAttribute("aShape", new Float32BufferAttribute(data.shape, 3));
  const material = new ShaderMaterial({
    uniforms: {
      uFlow: { value: 0 },
      uTime: { value: 0 },
      uShow: { value: 0 },
      uSize: { value: 2.3 },
      uPixelRatio: { value: 1 },
      uColor: { value: new Color(palette.wire) },
      uAccent: { value: new Color(palette.accent) },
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
  return points;
}

function updateFlow(points: Points, p: number, time: number, pixelRatio: number) {
  // the points appear as the turbines dissolve and fade once they have landed
  const show = smoothstep(T.dissolve[0], T.dissolve[1], p) * (1 - smoothstep(T.settle[0], T.settle[1], p));
  points.visible = show > 0.001;
  const u = (points.material as ShaderMaterial).uniforms;
  u.uFlow!.value = flowProgress(p);
  u.uTime!.value = time;
  u.uShow!.value = show;
  u.uOpacity!.value = Math.min(1, show * 1.2);
  u.uPixelRatio!.value = pixelRatio;
}

export function Flow() {
  const [points] = useState(createFlow);
  useEffect(
    () => () => {
      points.geometry.dispose();
      (points.material as ShaderMaterial).dispose();
    },
    [points],
  );
  useFrame(({ clock, gl }) => {
    const { progress, reducedMotion } = storyNow();
    updateFlow(points, progress, reducedMotion ? 0 : clock.elapsedTime, gl.getPixelRatio());
  });
  return <primitive object={points} />;
}
