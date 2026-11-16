import { useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { type Object3D, Vector3 } from "three";
import type { Reveal } from "../../story/progress";
import styles from "./annotations.module.css";
import { labelId, useLabels } from "./labels";

interface LabelProps {
  position: [number, number, number];
  children: string;
  /** The label shows once its chapter is (almost) fully built. */
  reveal: () => Reveal;
  align?: "left" | "right";
}

/** Monospace annotation pinned to a point in the scene. */
export function Label({ position, children, reveal, align = "left" }: LabelProps) {
  const anchor = useRef<Object3D>(null);
  const [id] = useState(labelId);

  useEffect(() => {
    if (!anchor.current) return;
    const { add, remove } = useLabels.getState();
    add({ id, text: children, align, anchor: anchor.current, reveal });
    return () => remove(id);
  }, [id, children, align, reveal]);

  return <object3D ref={anchor} position={position} />;
}

const world = new Vector3();

/** Inside the canvas: moves every label's DOM node to its projected position. */
export function LabelProjector() {
  useFrame(({ camera, size }) => {
    for (const label of useLabels.getState().labels) {
      const el = label.el;
      if (!el) continue;
      const v = label.reveal().value;
      const opacity = Math.min(1, Math.max(0, (v - 0.85) / 0.15));
      label.anchor.getWorldPosition(world).project(camera);
      const visible = opacity > 0 && world.z < 1;
      el.style.visibility = visible ? "visible" : "hidden";
      if (!visible) continue;
      const x = (world.x * 0.5 + 0.5) * size.width;
      const y = (-world.y * 0.5 + 0.5) * size.height;
      el.style.opacity = String(opacity);
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    }
  });
  return null;
}

/** Outside the canvas: the DOM overlay holding all labels. */
export function LabelLayer() {
  const labels = useLabels((s) => s.labels);
  return (
    <div className={styles.layer}>
      {labels.map((label) => (
        <div
          key={label.id}
          ref={(el) => {
            label.el = el;
          }}
          className={styles.anchor}
        >
          <span className={`${styles.label} ${label.align === "right" ? styles.right : ""}`}>
            {label.text}
          </span>
        </div>
      ))}
    </div>
  );
}
