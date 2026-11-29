/*
 * A made-up departure board for the DVB app on the phone: a few Dresden
 * lines that keep coming round, so the countdown never runs out.
 */

export interface Departure {
  line: string;
  destination: string;
  /** whole minutes until departure; 0 = now */
  minutes: number;
  tram: boolean;
}

interface Service {
  line: string;
  destination: string;
  /** seconds between two departures */
  every: number;
  /** seconds until the first one, at time 0 */
  offset: number;
  tram: boolean;
}

const SERVICES: Service[] = [
  { line: "3", destination: "Wilder Mann", every: 600, offset: 70, tram: true },
  { line: "7", destination: "Pennrich", every: 600, offset: 190, tram: true },
  { line: "8", destination: "Hellerau", every: 600, offset: 290, tram: true },
  { line: "9", destination: "Prohlis", every: 600, offset: 380, tram: true },
  { line: "11", destination: "Bühlau", every: 600, offset: 470, tram: true },
  { line: "66", destination: "Lockwitz", every: 1200, offset: 540, tram: false },
  { line: "10", destination: "Messe Dresden", every: 600, offset: 25, tram: true },
];

/** The next `count` departures at `time` (seconds), soonest first. */
export function departures(time: number, count = 6): Departure[] {
  return SERVICES.map((s) => {
    const left = (((s.offset - time) % s.every) + s.every) % s.every;
    return { line: s.line, destination: s.destination, tram: s.tram, left };
  })
    .toSorted((a, b) => a.left - b.left)
    .slice(0, count)
    .map(({ line, destination, tram, left }) => ({
      line,
      destination,
      tram,
      minutes: Math.floor(left / 60),
    }));
}
