import { BIKE_REST, M } from "../bike/rig";
import { Flow } from "./Flow";
import { DataCenter } from "./DataCenter";
import { Globe } from "./Globe";
import { Links } from "./Links";

/**
 * Chapter 4: the data hall at Walldorf with the Cortex demo, then the land
 * sphere seen as a globe with all regions linked up as the finale.
 */
export function CloudChapter() {
  return (
    <group position={BIKE_REST} scale={M}>
      <Flow />
      <DataCenter />
      <Globe />
      <Links />
    </group>
  );
}
