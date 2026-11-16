import { BIKE_REST, M } from "../bike/rig";
import { DataCenter } from "./DataCenter";
import { Globe } from "./Globe";

/** Chapter 4: the land sphere seen as a globe, regions, and the data hall at Walldorf. */
export function CloudChapter() {
  return (
    <group position={BIKE_REST} scale={M}>
      <Globe />
      <DataCenter />
    </group>
  );
}
