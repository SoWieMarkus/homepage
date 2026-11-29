import type { Lang } from "./types";

/** "2025-05" → "05/2025". */
export function formatMonth(value: string): string {
  const [year, month] = value.split("-");
  return month ? `${month}/${year}` : (year ?? value);
}

export function formatRange(start: string, end: string | undefined, lang: Lang): string {
  const to = end ? formatMonth(end) : lang === "de" ? "heute" : "today";
  return `${formatMonth(start)} – ${to}`;
}

/** Newest first, ongoing entries before finished ones. */
export function byRecency<T extends { start: string; end?: string }>(a: T, b: T): number {
  const endA = a.end ?? "9999";
  const endB = b.end ?? "9999";
  return endB.localeCompare(endA) || b.start.localeCompare(a.start);
}

/** Newest start first. */
export function byStart<T extends { start: string }>(a: T, b: T): number {
  return b.start.localeCompare(a.start);
}
