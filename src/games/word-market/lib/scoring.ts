import type {
  GameResult,
  PlayerId,
  PlayerResultSummary,
  PlayerState,
} from "../types";

export function buildPlayerResultSummary(
  player: PlayerState,
): PlayerResultSummary {
  return {
    playerId: player.id,
    name: player.name,
    avatar: player.avatar,
    coins: player.coins,
    wordCardCount: player.wordCardIds.length,
    completedMissions: player.completedMissionIds.length,
    totalMissions: player.missionIds.length,
  };
}

export function buildGameResult(
  players: Record<PlayerId, PlayerState>,
  winnerId: PlayerId,
): GameResult {
  const hostSummary = buildPlayerResultSummary(players.host);
  const guestSummary = buildPlayerResultSummary(players.guest);

  const ordered: [PlayerResultSummary, PlayerResultSummary] =
    winnerId === "host"
      ? [hostSummary, guestSummary]
      : [guestSummary, hostSummary];

  return {
    reason: "mission_set",
    winnerId,
    players: ordered,
  };
}
