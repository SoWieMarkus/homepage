import { Line } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { type ComponentRef, useMemo, useRef } from "react";
import { Vector3 } from "three";
import type { Reveal } from "../../story/progress";
import { palette } from "../palette";
import { Label } from "./Label";

interface DimensionProps {
  from: [number, number, number];
  to: [number, number, number];
  /** Direction of the end ticks. */
  tick?: [number, number, number];
  label: string;
  reveal: () => Reveal;
}

const Z: [number, number, number] = [0, 0, 1];

/** Engineering dimension line: line, end ticks and a measurement label. */
export function Dimension({ from, to, tick = Z, label, reveal }: DimensionProps) {
  const line = useRef<ComponentRef<typeof Line>>(null);

  const points = useMemo(() => {
    const a = new Vector3(...from);
    const b = new Vector3(...to);
    const t = new Vector3(...tick).multiplyScalar(a.distanceTo(b) * 0.04);
    // tick, line, tick as one segment list
    return [a.clone().sub(t), a.clone().add(t), a, b, b.clone().sub(t), b.clone().add(t)];
  }, [from, to, tick]);

  const mid = useMemo<[number, number, number]>(
    () => [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2],
    [from, to],
  );

  useFrame(() => {
    const l = line.current;
    if (!l) return;
    const v = reveal().value;
    l.material.opacity = Math.min(1, Math.max(0, (v - 0.85) / 0.15)) * 0.8;
    l.visible = l.material.opacity > 0;
  });

  return (
    <>
      <Line
        ref={line}
        points={points}
        segments
        color={palette.accent}
        lineWidth={1}
        transparent
        opacity={0}
      />
      <Label position={mid} reveal={reveal}>
        {label}
      </Label>
    </>
  );
}
