import { useFrame } from "@react-three/fiber";
import { useRef, useState } from "react";
import { type Group, Vector3 } from "three";
import { storyNow } from "../../../story/store";
import { Label } from "../../annotations/Label";
import { phoneBody } from "./refs";
import { lookPresence } from "./rig";

/** How close (radians) the view must point at the phone to count as looking at it. */
const ON_PHONE = 0.22;

const forward = new Vector3();
const toPhone = new Vector3();
const below = new Vector3();

const reveal = () => ({ value: 0.85 + 0.15 * lookPresence(storyNow().progress), exiting: false });

/**
 * While the visitor looks around through the rider's eyes, a small gaze
 * readout sits just under the centre of the view: it says LOOKING when the
 * view rests on the phone and ROAD when it is back on the street, which is
 * exactly what the thesis measured.
 */
export function FirstPersonGaze() {
  const anchor = useRef<Group>(null);
  const [looking, setLooking] = useState(false);
  const lookingRef = useRef(false);

  useFrame(({ camera }) => {
    const a = anchor.current;
    const phone = phoneBody.current;
    if (!a || !phone || lookPresence(storyNow().progress) <= 0) return;

    camera.getWorldDirection(forward);
    phone.getWorldPosition(toPhone).sub(camera.position).normalize();
    const hit = forward.angleTo(toPhone) < ON_PHONE;

    // keep the readout a little below the centre of the view
    below.set(0, -0.32, 0).applyQuaternion(camera.quaternion);
    a.position.copy(camera.position).addScaledVector(forward, 2).add(below);

    if (hit !== lookingRef.current) {
      lookingRef.current = hit;
      setLooking(hit);
    }
  });

  return (
    <group ref={anchor}>
      <Label position={[0, 0, 0]} reveal={reveal}>
        {looking ? "GAZE → PHONE · LOOKING ✓" : "GAZE → ROAD"}
      </Label>
    </group>
  );
}
