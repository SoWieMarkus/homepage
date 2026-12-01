/*
 * A made-up Cup of the Day leaderboard for the COTD app on the phone:
 * fictional players, ranked by cup wins.
 */

export interface LeaderboardEntry {
  rank: number;
  player: string;
  wins: number;
}

const PLAYERS: [player: string, wins: number][] = [
  ["Kurvenkratzer", 214],
  ["noBrakeNils", 187],
  ["Pixelpilot", 159],
  ["ElbeDrifter", 132],
  ["SpeedyKarla", 118],
  ["TurboTobi", 97],
];

/** The top `count` players, most cup wins first. */
export function leaderboard(count = 6): LeaderboardEntry[] {
  return PLAYERS.toSorted((a, b) => b[1] - a[1])
    .slice(0, count)
    .map(([player, wins], i) => ({ rank: i + 1, player, wins }));
}
