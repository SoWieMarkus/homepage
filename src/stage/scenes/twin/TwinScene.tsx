import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  type DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  type Group,
  InstancedMesh,
  type Material,
  type Mesh,
  MeshStandardMaterial,
  Object3D,
  Points,
  PointsMaterial,
  ShaderMaterial,
  Vector3,
} from "three";
import { AMBIENT } from "../../ambient";
import { directorNow, sceneTime } from "../../director";
import { showHud } from "../../Hud";
import { mulberry32 } from "../../lib/random";
import { collectTriangles } from "../../morph/collect";
import { sampleTriangles } from "../../morph/sample";
import { palette } from "../../palette";
import { type CameraPose, presenceOf, useScene, type View } from "../../registry";
import { sceneIndex } from "../../scenes";
import { hill, ISLAND_RADIUS, PV, pvTables, treeSpots } from "./land";
import { bladeGeometry, TURBINE, TURBINE_MODEL } from "./turbine";
import { LOOP, sparkline, trackerTilt, type TwinState, twinAt } from "./twin";

const INDEX = sceneIndex("twin");
const M = TURBINE_MODEL;
/** The rotor faces the camera at three quarters. */
const YAW = 0.9;
const BASE = hill(0, 0);

let cache: { clock: number; state: TwinState } = { clock: -1, state: twinAt(0) };

/** The twin right now (computed once per frame). */
export function twinNow(): TwinState {
  const { clock, reducedMotion } = directorNow();
  if (cache.clock !== clock) cache = { clock, state: twinAt(sceneTime(INDEX), reducedMotion) };
  return cache.state;
}

// --- camera ------------------------------------------------------------------

/** Nacelle centre in world space (the turbine's label hangs above it). */
const NACELLE = new Vector3(M.nacelle.x * Math.cos(YAW), BASE + M.axis, -M.nacelle.x * Math.sin(YAW));

const WIDE = { position: new Vector3(-120, 95, 300), target: new Vector3(30, 72, 0) };
const eyeAt = new Vector3();

/** Wide over the island, drifting slowly round through the day. */
function camera({ narrow }: View): CameraPose {
  const st = twinNow();
  const orbit = -0.3 + (0.6 * st.s) / LOOP;
  eyeAt
    .copy(WIDE.position)
    .sub(WIDE.target)
    .multiplyScalar(narrow ? 1.45 : 1)
    .applyAxisAngle(UP, orbit)
    .add(WIDE.target);
  return {
    position: [eyeAt.x, eyeAt.y, eyeAt.z],
    target: [WIDE.target.x, WIDE.target.y, WIDE.target.z],
    fov: 40,
    frame: narrow ? [0.5, 0.36] : [0.64, 0.5],
  };
}
const UP = new Vector3(0, 1, 0);

// --- land --------------------------------------------------------------------

function terrainGeometry(): BufferGeometry {
  // a polar grid, so the hill and the rim get enough rings
  const rings = 48;
  const segments = 120;
  const pos: number[] = [];
  const index: number[] = [];
  pos.push(0, hill(0, 0), 0);
  for (let r = 1; r <= rings; r++) {
    const radius = (r / rings) * ISLAND_RADIUS;
    for (let s = 0; s < segments; s++) {
      const a = (s / segments) * Math.PI * 2;
      const x = Math.cos(a) * radius;
      const z = Math.sin(a) * radius;
      pos.push(x, hill(x, z), z);
    }
  }
  for (let s = 0; s < segments; s++) index.push(0, 1 + ((s + 1) % segments), 1 + s);
  for (let r = 1; r < rings; r++) {
    const a0 = 1 + (r - 1) * segments;
    const b0 = 1 + r * segments;
    for (let s = 0; s < segments; s++) {
      const s1 = (s + 1) % segments;
      index.push(a0 + s, a0 + s1, b0 + s, a0 + s1, b0 + s1, b0 + s);
    }
  }
  const out = new BufferGeometry();
  out.setAttribute("position", new Float32BufferAttribute(pos, 3));
  out.setIndex(index);
  out.computeVertexNormals();
  return out;
}

/** Grass as a field of small points over the island. */
function grassPoints(): Points {
  const rand = mulberry32(21);
  const n = 9000;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const r = Math.sqrt(rand()) * ISLAND_RADIUS * 0.92;
    const a = rand() * Math.PI * 2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    pos.set([x, hill(x, z) + 0.4 + rand() * 0.6, z], i * 3);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  const p = new Points(
    g,
    new PointsMaterial({
      color: "#9fdcab",
      size: 1.6,
      sizeAttenuation: false,
      transparent: true,
      depthWrite: false,
    }),
  );
  p.userData.selfFade = true;
  p.userData.noSample = true;
  return p;
}

function treeMeshes(): InstancedMesh[] {
  const spots = treeSpots(mulberry32(5));
  const crown = new InstancedMesh(
    new ConeGeometry(4.5, 13, 7),
    new MeshStandardMaterial({ color: "#2e5a3c", roughness: 0.9, flatShading: true }),
    spots.length,
  );
  const trunk = new InstancedMesh(
    new CylinderGeometry(0.5, 0.7, 4, 6),
    new MeshStandardMaterial({ color: "#4a3b2e", roughness: 1 }),
    spots.length,
  );
  const o = new Object3D();
  spots.forEach(([x, z, k], i) => {
    const y = hill(x, z);
    o.position.set(x, y + 2 * k, z);
    o.scale.setScalar(k);
    o.updateMatrix();
    trunk.setMatrixAt(i, o.matrix);
    o.position.set(x, y + 10 * k, z);
    o.updateMatrix();
    crown.setMatrixAt(i, o.matrix);
  });
  for (const m of [crown, trunk]) {
    m.castShadow = true;
    m.receiveShadow = true;
  }
  return [crown, trunk];
}

/** Terrain, grass and trees of the island. */
class Land {
  readonly terrain = terrainGeometry();
  readonly grass = grassPoints();
  readonly trees = treeMeshes();

  update(presence: number) {
    (this.grass.material as PointsMaterial).opacity = 0.45 * presence;
    this.grass.visible = presence > 0.01;
  }

  dispose() {
    this.terrain.dispose();
    for (const o of [this.grass, ...this.trees]) {
      o.geometry.dispose();
      (o.material as Material).dispose();
    }
  }
}

// --- PV field ----------------------------------------------------------------

/** Tracker tables that turn with the sun; the posts stand still. */
class PvField {
  readonly panels: InstancedMesh;
  readonly posts: InstancedMesh;
  private readonly spots = pvTables();
  private readonly o = new Object3D();

  constructor() {
    const { length, width, post } = PV.table;
    this.panels = new InstancedMesh(
      new BoxGeometry(width, 0.12, length),
      new MeshStandardMaterial({ color: "#2b4f80", roughness: 0.25, metalness: 0.5, emissive: "#0d2140" }),
      this.spots.length,
    );
    this.posts = new InstancedMesh(
      new BoxGeometry(0.18, post, 0.18),
      new MeshStandardMaterial({ color: palette.surfaceDark, roughness: 0.7 }),
      this.spots.length,
    );
    this.spots.forEach(([x, z], i) => {
      this.o.position.set(x, hill(x, z) + post / 2, z);
      this.o.rotation.set(0, 0, 0);
      this.o.updateMatrix();
      this.posts.setMatrixAt(i, this.o.matrix);
    });
    this.panels.castShadow = this.posts.castShadow = true;
    this.panels.receiveShadow = true;
    this.update(0);
  }

  update(tilt: number) {
    const { post } = PV.table;
    this.spots.forEach(([x, z], i) => {
      this.o.position.set(x, hill(x, z) + post + 0.1, z);
      this.o.rotation.set(0, 0, tilt);
      this.o.updateMatrix();
      this.panels.setMatrixAt(i, this.o.matrix);
    });
    this.panels.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    for (const m of [this.panels, this.posts]) {
      m.geometry.dispose();
      (m.material as Material).dispose();
    }
  }
}

// --- scan --------------------------------------------------------------------

/** Points on the turbine that light up as the scan plane passes them. */
class ScanCloud {
  readonly points: Points;
  private readonly material: ShaderMaterial;

  constructor() {
    this.material = new ShaderMaterial({
      uniforms: {
        uScan: { value: -1 },
        uColor: { value: new Color(AMBIENT.twin.accent) },
        uOpacity: { value: 1 },
      },
      vertexShader: /* glsl */ `
        uniform float uScan;
        varying float vGlow;
        void main() {
          // bright right at the plane, a fading trail below it, nothing above
          float below = uScan - (modelMatrix * vec4(position, 1.0)).y;
          vGlow = below < 0.0 ? 0.0 : exp(-below / 18.0);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = 3.2;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying float vGlow;
        void main() {
          if (vGlow < 0.01) discard;
          gl_FragColor = vec4(uColor, vGlow * uOpacity);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    this.points = new Points(new BufferGeometry(), this.material);
    this.points.frustumCulled = false;
    this.points.userData.selfFade = true;
    this.points.userData.noSample = true;
  }

  /**
   * Sample `source` as it stands, in the frame of `frame` (the object these
   * points hang under), so they move with it: the rotor's points turn with it.
   */
  capture(source: Object3D, frame: Object3D, count: number, seed: number) {
    const pts = sampleTriangles(collectTriangles(source), count, mulberry32(seed));
    frame.updateWorldMatrix(true, false);
    const toFrame = frame.matrixWorld.clone().invert();
    const v = new Vector3();
    for (let i = 0; i < count; i++) {
      v.fromArray(pts, i * 3)
        .applyMatrix4(toFrame)
        .toArray(pts, i * 3);
    }
    this.points.geometry.setAttribute("position", new Float32BufferAttribute(pts, 3));
  }

  update(scanY: number | null, opacity: number) {
    const u = this.material.uniforms;
    u.uScan!.value = scanY ?? -1;
    u.uOpacity!.value = opacity;
    this.points.visible = scanY !== null && opacity > 0.01;
  }

  dispose() {
    this.points.geometry.dispose();
    this.material.dispose();
  }
}

// --- scene -------------------------------------------------------------------

const TOP = TURBINE.hub + TURBINE.rotor;
const at = new Vector3();
const sunColor = new Color();
const noon = new Color("#fff4e0");
const dawn = new Color("#ffb070");

/** Scene 3: the digital twin of one wind turbine and a PV field, one day per round. */
export function TwinScene() {
  const root = useScene(INDEX, { camera });
  const sun = useRef<DirectionalLight>(null);
  const turbine = useRef<Group>(null);
  const rotor = useRef<Group>(null);
  const scanDisc = useRef<Mesh>(null);
  const spin = useRef(0);

  const [land] = useState(() => new Land());
  const [pv] = useState(() => new PvField());
  const [scanBody] = useState(() => new ScanCloud());
  const [scanRotor] = useState(() => new ScanCloud());
  const [blade] = useState(() => bladeGeometry());
  useEffect(
    () => () => {
      land.dispose();
      pv.dispose();
      scanBody.dispose();
      scanRotor.dispose();
      blade.dispose();
    },
    [land, pv, scanBody, scanRotor, blade],
  );
  useLayoutEffect(() => {
    const t = turbine.current;
    const r = rotor.current;
    const frame = root.current;
    if (!t || !r || !frame) return;
    // tower and nacelle stay put; the rotor's points ride on the rotor
    r.userData.noSample = true;
    scanBody.capture(t, frame, 4200, 8);
    r.userData.noSample = false;
    scanRotor.capture(r, r, 3200, 9);
  }, [root, scanBody, scanRotor]);

  useFrame(({ camera: eye, size }, dt) => {
    const st = twinNow();
    const presence = presenceOf(INDEX);
    const quality = directorNow().quality;

    // the sun crosses the sky; its light warms at dawn and dusk
    const light = sun.current;
    if (light) {
      light.position.set(40 + st.sun[0] * 300, st.sun[1] * 300, st.sun[2] * 300);
      light.target.position.set(40, 0, 0);
      light.target.updateMatrixWorld();
      light.intensity = 2.6 * st.daylight * presence;
      light.color.copy(sunColor.lerpColors(dawn, noon, Math.min(1, st.sun[1] * 1.6)));
      light.castShadow = quality === "high";
    }
    pv.update(trackerTilt(st.s));
    land.update(presence);

    // rotor speed follows the wind
    spin.current += ((st.rpm / 60) * Math.PI * 2 * dt) % (Math.PI * 2);
    if (rotor.current) rotor.current.rotation.x = spin.current;

    // scan plane sweeping up the turbine
    const scanY = st.scan === null ? null : BASE + st.scan * TOP;
    scanBody.update(scanY, presence);
    scanRotor.update(scanY, presence);
    const disc = scanDisc.current;
    if (disc) {
      disc.visible = scanY !== null && presence > 0.01;
      if (scanY !== null) disc.position.y = scanY;
      const m = disc.material as Material;
      m.opacity = 0.9 * presence * Math.sin(Math.PI * (st.scan ?? 0));
    }

    // live labels
    const labels = presence * st.labels;
    at.copy(NACELLE).add(UP.clone().multiplyScalar(8));
    showHud(
      at,
      eye,
      size,
      `Wind turbine  ${st.turbineMW.toFixed(2)} MW\n${st.wind.toFixed(1)} m/s, ${st.rpm.toFixed(1)} rpm`,
      labels,
      { id: "twin-wtg", anchor: "right" },
    );
    const pvX = PV.rowX + ((PV.rows - 1) * PV.rowGap) / 2;
    at.set(pvX, hill(pvX, 0) + 8, 0);
    showHud(
      at,
      eye,
      size,
      `Solar field  ${Math.round(st.pvKW)} kW\n${Math.round(st.irradiance)} W/m²`,
      labels,
      {
        id: "twin-pv",
        anchor: "right",
        bars: sparkline(st.s),
      },
    );
  });

  const n = M.nacelle;
  return (
    <group ref={root}>
      <directionalLight
        ref={sun}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-190}
        shadow-camera-right={190}
        shadow-camera-top={190}
        shadow-camera-bottom={-190}
        shadow-camera-near={10}
        shadow-camera-far={800}
        shadow-bias={-0.0006}
      />
      <mesh geometry={land.terrain} receiveShadow>
        <meshStandardMaterial color="#3b6a49" roughness={0.95} />
      </mesh>
      <primitive object={land.grass} />
      {land.trees.map((t) => (
        <primitive key={t.uuid} object={t} />
      ))}
      <primitive object={pv.panels} />
      <primitive object={pv.posts} />

      <group ref={turbine} position={[0, BASE, 0]} rotation={[0, YAW, 0]}>
        {/* tower */}
        <mesh position={[0, TURBINE.hub / 2, 0]} castShadow>
          <cylinderGeometry args={[M.tower.top, M.tower.bottom, TURBINE.hub, 28]} />
          <meshStandardMaterial color={palette.surface} roughness={0.5} />
        </mesh>
        <group position={[0, M.axis, 0]}>
          {/* housing */}
          <RoundedBox
            args={[n.length, n.height, n.width]}
            radius={1.2}
            smoothness={3}
            position={[n.x, 0, 0]}
            castShadow
          >
            <meshStandardMaterial color={palette.surface} roughness={0.45} />
          </RoundedBox>
          <group ref={rotor} position={[M.rotorX, 0, 0]}>
            <mesh position={[-M.spinner.length / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <coneGeometry args={[M.spinner.radius, M.spinner.length, 24]} />
              <meshStandardMaterial color={palette.surface} roughness={0.4} />
            </mesh>
            {[0, 1, 2].map((i) => (
              <mesh key={i} geometry={blade} rotation={[(i * Math.PI * 2) / 3, 0, 0]} castShadow>
                <meshStandardMaterial color={palette.surface} roughness={0.45} side={DoubleSide} />
              </mesh>
            ))}
            <primitive object={scanRotor.points} />
          </group>
        </group>
      </group>

      <primitive object={scanBody.points} />
      <mesh
        ref={scanDisc}
        rotation={[-Math.PI / 2, 0, 0]}
        visible={false}
        userData={{ noSample: true, selfFade: true }}
      >
        <ringGeometry args={[TURBINE.rotor + 4, TURBINE.rotor + 6.5, 128]} />
        <meshBasicMaterial
          color={AMBIENT.twin.accent}
          transparent
          opacity={0}
          depthWrite={false}
          blending={AdditiveBlending}
          side={DoubleSide}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}
