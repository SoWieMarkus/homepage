import { createRef } from "react";
import type { Group, Mesh } from "three";

/** The phone's body mesh (chapter 1 owns it, chapter 2 aims the gaze at it). */
export const phoneBody = createRef<Mesh>();

/** Bike + rider body; phone and face share its scan extent. */
export const bikeFrame = createRef<Group>();
