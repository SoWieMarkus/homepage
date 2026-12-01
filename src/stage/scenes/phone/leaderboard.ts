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
  ["GranaDyy", 214],
  ["Scrapie", 187],
  ["h3llomarc", 159],
  ["rioluTM", 132],
  ["Torsten", 118],
  ["PhilippGuy", 97],
];

/** The top `count` players, most cup wins first. */
export function leaderboard(count = 6): LeaderboardEntry[] {
  return PLAYERS.toSorted((a, b) => b[1] - a[1])
    .slice(0, count)
    .map(([player, wins], i) => ({ rank: i + 1, player, wins }));
}
