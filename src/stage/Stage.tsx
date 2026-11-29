import { Canvas } from "@react-three/fiber";
import { Component, type ReactNode } from "react";
import { CameraRig } from "./CameraRig";
import { useDirector } from "./director";
import { PointMorph } from "./morph/PointMorph";
import { PhoneScene } from "./scenes/phone/PhoneScene";
import { BikeScene } from "./scenes/bike/BikeScene";
import { CloudScene } from "./scenes/cloud/CloudScene";
import { CvScene } from "./scenes/cv/CvScene";
import { TwinScene } from "./scenes/twin/TwinScene";
import { StageLights } from "./StageLights";
import { HudLayer } from "./Hud";
import styles from "./Stage.module.css";

/** The fixed 3D stage behind the page. Lazy-loaded (three.js is big). */
export default function Stage() {
  const quality = useDirector((s) => s.quality);
  return (
    <WebGLBoundary>
      <div className={styles.stage}>
        {/* decoration for the page text; the phone is the only thing to touch */}
        <Canvas
          aria-hidden="true"
          dpr={quality === "low" ? [1, 1.5] : [1, 2]}
          shadows={quality === "high"}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
          camera={{ fov: 40, near: 0.02, far: 2000, position: [0, 0, 3] }}
        >
          <CameraRig />
          <StageLights />
          <PhoneScene />
          <BikeScene />
          <TwinScene />
          <CloudScene />
          <CvScene />
          <PointMorph />
        </Canvas>
        <HudLayer />
      </div>
    </WebGLBoundary>
  );
}

/** If WebGL fails, drop the stage silently; the texts and the CV still work. */
class WebGLBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
