/** The MW mark from favicon.svg, drawn in currentColor. */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <path
        d="M 16,50 L 16,14 L 33,40 L 50,14 L 50,50 L 50,86 L 67,60 L 84,86 L 84,50"
        stroke="currentColor"
        strokeWidth="8"
        fill="none"
        strokeLinecap="square"
      />
    </svg>
  );
}
