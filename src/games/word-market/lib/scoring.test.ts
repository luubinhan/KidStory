import assert from "node:assert/strict";
import type { PlayerState } from "../types";
import { emptyBuffs } from "./engine";
import { buildGameResult, calculatePlayerScore } from "./scoring";

function makePlayer(overrides: Partial<PlayerState>): PlayerState {
  return {
    id: "host",
    name: "Host",
    avatar: "🦊",
    position: 0,
    coins: 0,
    wordCardIds: [],
    missionIds: [],
    completedMissionIds: [],
    buffs: emptyBuffs(),
    ...overrides,
  };
}

// Score formula: coins + card values + sets*3 + mission bonusPoints
const p1 = makePlayer({
  id: "host",
  coins: 5,
  wordCardIds: ["restaurant-cherry", "restaurant-banana", "restaurant-pineapple"], // 1 + 1 + 3 = 5, 1 set = +3
  completedMissionIds: ["mission-01"], // +3
});
const s1 = calculatePlayerScore(p1);
assert.equal(s1.coins, 5);
assert.equal(s1.cardPoints, 5);
assert.equal(s1.completedSets, 1);
assert.equal(s1.setBonusPoints, 3);
assert.equal(s1.missionBonusPoints, 3);
assert.equal(s1.totalScore, 16);

// Tie-breaker 1: more completed missions wins when totalScore equal
const hostTie1 = makePlayer({
  id: "host",
  coins: 3,
  completedMissionIds: ["mission-01"], // 3 + 3 = 6
});
const guestTie1 = makePlayer({
  id: "guest",
  name: "Guest",
  coins: 6,
  completedMissionIds: [], // 6
});
const r1 = buildGameResult({ host: hostTie1, guest: guestTie1 }, "time_expired");
assert.equal(r1.isTie, false);
assert.equal(r1.winnerId, "host");

// Exact tie -> shared victory
const hostExact = makePlayer({ id: "host", coins: 10 });
const guestExact = makePlayer({ id: "guest", name: "Guest", coins: 10 });
const r2 = buildGameResult({ host: hostExact, guest: guestExact }, "time_expired");
assert.equal(r2.isTie, true);
assert.equal(r2.winnerId, null);

console.log("scoring.test.ts PASSED");
