export type TeamTilesRankEntry = {
  teamIndex: 0 | 1;
  score: number;
  rank: number;
};

export function isTie(scores: readonly [number, number]): boolean {
  return scores[0] === scores[1];
}

export function rankTeams(
  scores: readonly [number, number],
): TeamTilesRankEntry[] {
  const entries: TeamTilesRankEntry[] = [
    { teamIndex: 0, score: scores[0], rank: 1 },
    { teamIndex: 1, score: scores[1], rank: 1 },
  ];
  entries.sort((a, b) => b.score - a.score);
  if (entries[0]!.score === entries[1]!.score) {
    entries[0]!.rank = 1;
    entries[1]!.rank = 1;
  } else {
    entries[0]!.rank = 1;
    entries[1]!.rank = 2;
  }
  return entries;
}
