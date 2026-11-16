import { BIKE_REST, M } from "../bike/rig";
import { City } from "./City";
import { Landscape } from "./Landscape";
import { WindPark } from "./WindPark";

/** Chapter 3: the city around the cyclist and the wind farm outside it (land space, metres). */
export function LandChapter() {
  return (
    <group position={BIKE_REST} scale={M}>
      <City />
      <Landscape />
      <WindPark />
    </group>
  );
}
