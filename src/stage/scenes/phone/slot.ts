/**
 * On narrow screens the phone stands below the welcome text, in a slot of its
 * own that scrolls with the page. The hero writes where its text ends (share
 * of the viewport height, page at the top) and where the slot is on the page
 * (px); the phone camera places the phone on that slot every frame.
 */
export const heroSlot = { textBottom: 0.58, slotTop: 0, slotHeight: 0 };

export type HeroSlot = typeof heroSlot;

/** Largest share of the viewport height the phone takes in its slot. */
const MAX_HEIGHT = 0.58;

/** Phone size and vertical spot (shares of the viewport height) for a narrow screen. */
export function narrowPhoneFrame(
  slot: HeroSlot,
  scrollY: number,
  viewportH: number,
): { heightShare: number; y: number } {
  if (slot.slotHeight > 0 && viewportH > 0) {
    return {
      heightShare: Math.min(MAX_HEIGHT, (0.8 * slot.slotHeight) / viewportH),
      y: (slot.slotTop + slot.slotHeight / 2 - scrollY) / viewportH,
    };
  }
  // no slot measured yet: fit the phone into the space below the text
  const free = Math.max(0, 1 - slot.textBottom - 0.02);
  const heightShare = Math.min(0.3, Math.max(0.15, free * 0.85));
  return { heightShare, y: slot.textBottom + 0.01 + Math.max(free, heightShare) / 2 };
}
