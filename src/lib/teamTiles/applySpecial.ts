import type { TeamTilesSpecialDef } from "../../types/teamTiles";

export function clampScore(n: number): number {
  return n < 0 ? 0 : n;
}

export function otherTeamIndex(current: 0 | 1): 0 | 1 {
  return current === 0 ? 1 : 0;
}

export function advanceAfterQuestion(currentTeamIndex: 0 | 1): 0 | 1 {
  return otherTeamIndex(currentTeamIndex);
}

export function applySpecial(
  scores: readonly [number, number],
  currentTeamIndex: 0 | 1,
  special: Pick<TeamTilesSpecialDef, "type" | "value">,
  targetTeamIndex: 0 | 1,
): { scores: [number, number]; nextTeamIndex: 0 | 1 } {
  let next: [number, number] = [scores[0], scores[1]];
  const cur = currentTeamIndex;
  const tgt = targetTeamIndex;
  const value = special.value ?? 0;

  switch (special.type) {
    case "bonus":
      next[cur] = clampScore(next[cur] + value);
      break;
    case "double":
      next[cur] = clampScore(next[cur] * 2);
      break;
    case "lose_points":
      next[cur] = clampScore(next[cur] - value);
      break;
    case "lose_all":
      next[cur] = 0;
      break;
    case "swap": {
      const a = next[cur];
      next[cur] = next[tgt];
      next[tgt] = a;
      break;
    }
    case "steal": {
      const take = Math.min(value, next[tgt]);
      next[tgt] = clampScore(next[tgt] - take);
      next[cur] = clampScore(next[cur] + take);
      break;
    }
    case "give": {
      const give = Math.min(value, next[cur]);
      next[cur] = clampScore(next[cur] - give);
      next[tgt] = clampScore(next[tgt] + give);
      break;
    }
    case "extra_turn":
    case "skip_turn":
      break;
  }

  let nextTeamIndex: 0 | 1;
  if (special.type === "extra_turn") {
    nextTeamIndex = cur;
  } else if (special.type === "skip_turn") {
    nextTeamIndex = ((cur + 2) % 2) as 0 | 1;
  } else {
    nextTeamIndex = otherTeamIndex(cur);
  }

  return { scores: next, nextTeamIndex };
}
