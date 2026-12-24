import assert from "node:assert/strict";
import type { PlayerState } from "../types";
import { emptyBuffs } from "./engine";
import { buildGameResult, buildPlayerResultSummary } from "./scoring";

function makePlayer(overrides: Partial<PlayerState>): PlayerState {
  return {
    id: "host",
    name: "Host",
    avatar: "🦊",
    position: 0,
    coins: 0,
    wordCardIds: [],
    missionIds: ["mission-01", "mission-02"],
    completedMissionIds: [],
    buffs: emptyBuffs(),
    ...overrides,
  };
}

// Player result summary tracks coins, word cards, and missions without bonusPoints
const p1 = makePlayer({
  id: "host",
  coins: 12,
  wordCardIds: ["restaurant-cherry", "restaurant-banana", "restaurant-orange"],
  completedMissionIds: ["mission-01"],
});
const s1 = buildPlayerResultSummary(p1);
assert.equal(s1.coins, 12);
assert.equal(s1.wordCardCount, 3);
assert.equal(s1.completedMissions, 1);
assert.equal(s1.totalMissions, 2);

// Game result places winner first with reason "mission_set"
const host = makePlayer({
  id: "host",
  name: "Host",
  coins: 8,
  completedMissionIds: ["mission-01"],
});
const guest = makePlayer({
  id: "guest",
  name: "Guest",
  coins: 15,
  completedMissionIds: ["mission-01", "mission-02"],
});
const result = buildGameResult({ host, guest }, "guest");
assert.equal(result.reason, "mission_set");
assert.equal(result.winnerId, "guest");
assert.equal(result.players[0].playerId, "guest");
assert.equal(result.players[1].playerId, "host");
assert.equal(result.players[0].completedMissions, 2);

console.log("scoring.test.ts PASSED");
