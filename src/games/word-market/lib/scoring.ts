import { MISSION_CARD_MAP } from "../data/missionCards";
import { WORD_CARD_MAP } from "../data/wordCards";
import type { GameResult, PlayerId, PlayerScoreBreakdown, PlayerState } from "../types";
import { getTotalCompletedSets } from "./collections";

export function calculatePlayerScore(player: PlayerState): PlayerScoreBreakdown {
  const cardPoints = player.wordCardIds.reduce((sum, id) => {
    const card = WORD_CARD_MAP[id];
    return sum + (card ? card.value : 0);
  }, 0);

  const completedSets = getTotalCompletedSets(player.wordCardIds);
  const setBonusPoints = completedSets * 3;

  const missionBonusPoints = player.completedMissionIds.reduce((sum, id) => {
    const mission = MISSION_CARD_MAP[id];
    return sum + (mission ? mission.bonusPoints : 0);
  }, 0);

  const totalScore =
    player.coins + cardPoints + setBonusPoints + missionBonusPoints;

  return {
    playerId: player.id,
    name: player.name,
    avatar: player.avatar,
    coins: player.coins,
    cardPoints,
    completedSets,
    setBonusPoints,
    completedMissions: player.completedMissionIds.length,
    missionBonusPoints,
    totalScore,
  };
}

export function buildGameResult(
  players: Record<PlayerId, PlayerState>,
  reason: "collection_race" | "time_expired",
  raceWinnerId?: PlayerId,
): GameResult {
  const hostScore = calculatePlayerScore(players.host);
  const guestScore = calculatePlayerScore(players.guest);

  const ordered: [PlayerScoreBreakdown, PlayerScoreBreakdown] =
    compareScores(hostScore, guestScore) >= 0
      ? [hostScore, guestScore]
      : [guestScore, hostScore];

  if (reason === "collection_race" && raceWinnerId) {
    const winnerFirst: [PlayerScoreBreakdown, PlayerScoreBreakdown] =
      raceWinnerId === "host" ? [hostScore, guestScore] : [guestScore, hostScore];
    return {
      reason,
      winnerId: raceWinnerId,
      isTie: false,
      scores: winnerFirst,
    };
  }

  const cmp = compareScores(hostScore, guestScore);
  if (cmp === 0) {
    return {
      reason,
      winnerId: null,
      isTie: true,
      scores: ordered,
    };
  }

  return {
    reason,
    winnerId: cmp > 0 ? "host" : "guest",
    isTie: false,
    scores: ordered,
  };
}

function compareScores(a: PlayerScoreBreakdown, b: PlayerScoreBreakdown): number {
  if (a.totalScore !== b.totalScore) return a.totalScore - b.totalScore;
  if (a.completedMissions !== b.completedMissions) {
    return a.completedMissions - b.completedMissions;
  }
  if (a.completedSets !== b.completedSets) {
    return a.completedSets - b.completedSets;
  }
  return 0;
}
