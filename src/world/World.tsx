import { Canvas } from "@react-three/fiber";
import { Component, type ReactNode, useEffect, useRef } from "react";
import { useStory } from "../story/store";
import { LabelLayer, LabelProjector } from "./annotations/Label";
import { CameraRig } from "./CameraRig";
import { BikeChapter } from "./chapters/bike/BikeChapter";
import { CloudChapter } from "./chapters/cloud/CloudChapter";
import { CortexConsole } from "./chapters/cloud/CortexConsole";
import { LandChapter } from "./chapters/wind/LandChapter";
import { TurbinePanel, TurbinePanelProjector } from "./chapters/wind/panel";
import { PhoneChapter } from "./chapters/phone/PhoneChapter";
import { palette } from "./palette";
import styles from "./World.module.css";

/** The one continuous 3D world behind the story. Lazy-loaded (three.js is big). */
export default function World() {
  const quality = useStory((s) => s.quality);
  const container = useRef<HTMLDivElement>(null);

  // dim the world into a backdrop as the CV scrolls in, without re-rendering
  useEffect(() => {
    const dim = (landing: number) => {
      if (container.current) container.current.style.opacity = String(1 - 0.85 * landing);
    };
    // this component loads lazily, so apply the state it may have missed
    dim(useStory.getState().landing);
    return useStory.subscribe((s) => dim(s.landing));
  }, []);

  return (
    <WebGLBoundary>
      <div ref={container} className={styles.world}>
        {/* the scene is decoration for the story text; only the console is real UI */}
        <Canvas
          aria-hidden="true"
          dpr={quality === "low" ? [1, 1.5] : [1, 2]}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
          camera={{ fov: 40, near: 0.01, far: 100, position: [0, 0.2, 1.4] }}
        >
          <fog attach="fog" args={[palette.background, 10, 60]} />
          <CameraRig />
          <LabelProjector />
          <hemisphereLight args={[palette.surface, palette.background, 1.4]} />
          <directionalLight position={[3, 5, 4]} intensity={1.6} />
          <PhoneChapter />
          <BikeChapter />
          <LandChapter />
          <TurbinePanelProjector />
          <CloudChapter />
        </Canvas>
        <div aria-hidden="true">
          <LabelLayer />
          <TurbinePanel />
        </div>
        <CortexConsole />
      </div>
    </WebGLBoundary>
  );
}

/** If WebGL fails, drop the world silently; the story text and CV still work. */
class WebGLBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
