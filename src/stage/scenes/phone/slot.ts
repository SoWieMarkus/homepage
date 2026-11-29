/**
 * On narrow screens the phone stands below the welcome text. The hero writes
 * where its text ends (as a share of the viewport height, page at the top),
 * and the phone camera fits the phone into the space that is left.
 */
export const heroSlot = { textBottom: 0.58 };

/** Phone size and vertical spot (shares of the viewport height) for a narrow screen. */
export function narrowPhoneFrame(textBottom: number): { heightShare: number; y: number } {
  const free = Math.max(0, 1 - textBottom - 0.02);
  const heightShare = Math.min(0.3, Math.max(0.15, free * 0.85));
  return { heightShare, y: textBottom + 0.01 + Math.max(free, heightShare) / 2 };
}
