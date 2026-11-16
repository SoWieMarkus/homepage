import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Reveal } from "../../story/progress";
import styles from "./annotations.module.css";

interface LabelProps {
  position: [number, number, number];
  children: string;
  /** The label shows once its chapter is (almost) fully built. */
  reveal: () => Reveal;
  align?: "left" | "right";
}

/** Monospace annotation pinned to a point, with a leader tick. */
export function Label({ position, children, reveal, align = "left" }: LabelProps) {
  const el = useRef<HTMLDivElement>(null);

  useFrame(() => {
    const div = el.current;
    if (!div) return;
    const { value } = reveal();
    const opacity = Math.min(1, Math.max(0, (value - 0.85) / 0.15));
    div.style.opacity = String(opacity);
    div.style.visibility = opacity > 0 ? "visible" : "hidden";
  });

  return (
    <Html position={position} zIndexRange={[5, 0]} pointerEvents="none">
      <div ref={el} className={`${styles.label} ${align === "right" ? styles.right : ""}`}>
        {children}
      </div>
    </Html>
  );
}
