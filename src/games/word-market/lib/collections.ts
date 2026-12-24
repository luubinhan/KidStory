import { MISSION_CARD_MAP } from "../data/missionCards";
import { WORD_CARD_MAP } from "../data/wordCards";
import type { MarketCategory, PlayerState } from "../types";

export const CATEGORIES: readonly MarketCategory[] = [
  "restaurant",
  "store",
  "people",
  "school",
  "place",
];

export function getDistinctCardsByCategory(
  wordCardIds: readonly string[],
): Record<MarketCategory, string[]> {
  const seen = new Set<string>();
  const grouped: Record<MarketCategory, string[]> = {
    restaurant: [],
    store: [],
    people: [],
    school: [],
    place: [],
  };

  for (const id of wordCardIds) {
    if (seen.has(id)) continue;
    const card = WORD_CARD_MAP[id];
    if (!card) continue;
    seen.add(id);
    grouped[card.category].push(id);
  }

  return grouped;
}

export function getCompletedSetsByCategory(
  wordCardIds: readonly string[],
): Record<MarketCategory, number> {
  const grouped = getDistinctCardsByCategory(wordCardIds);
  return {
    restaurant: Math.floor(grouped.restaurant.length / 3),
    store: Math.floor(grouped.store.length / 3),
    people: Math.floor(grouped.people.length / 3),
    school: Math.floor(grouped.school.length / 3),
    place: Math.floor(grouped.place.length / 3),
  };
}

export function getTotalCompletedSets(wordCardIds: readonly string[]): number {
  const byCategory = getCompletedSetsByCategory(wordCardIds);
  return (
    byCategory.restaurant +
    byCategory.store +
    byCategory.people +
    byCategory.school +
    byCategory.place
  );
}

export function isMissionSatisfied(
  wordCardIds: readonly string[],
  missionId: string,
): boolean {
  const mission = MISSION_CARD_MAP[missionId];
  if (!mission) return false;
  const owned = new Set(wordCardIds);
  return mission.requiredWordIds.every((reqId) => owned.has(reqId));
}

export function getClaimableMissionIds(player: Pick<PlayerState, "wordCardIds" | "missionIds" | "completedMissionIds">): string[] {
  const completed = new Set(player.completedMissionIds);
  return player.missionIds.filter(
    (id) => !completed.has(id) && isMissionSatisfied(player.wordCardIds, id),
  );
}

export function areAllMissionsCompleted(
  player: Pick<PlayerState, "missionIds" | "completedMissionIds">,
): boolean {
  if (player.missionIds.length === 0) return false;
  const completed = new Set(player.completedMissionIds);
  return player.missionIds.every((id) => completed.has(id));
}
