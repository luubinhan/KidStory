import assert from "node:assert/strict";
import {
  getClaimableMissionIds,
  getCompletedSetsByCategory,
  getTotalCompletedSets,
  isMissionSatisfied,
} from "./collections";

// 3 distinct cards in same category = 1 set; duplicates do not count as distinct
const sets1 = getCompletedSetsByCategory([
  "fruit-apple",
  "fruit-apple",
  "fruit-banana",
  "fruit-orange",
]);
assert.equal(sets1.fruit, 1);
assert.equal(sets1.animal, 0);

// 6 distinct cards = 2 sets
const sets2 = getCompletedSetsByCategory([
  "fruit-apple",
  "fruit-banana",
  "fruit-orange",
  "fruit-grape",
  "fruit-mango",
  "fruit-lemon",
  "animal-cat",
  "animal-dog",
  "animal-rabbit",
]);
assert.equal(sets2.fruit, 2);
assert.equal(sets2.animal, 1);
assert.equal(getTotalCompletedSets([
  "fruit-apple",
  "fruit-banana",
  "fruit-orange",
  "fruit-grape",
  "fruit-mango",
  "fruit-lemon",
  "animal-cat",
  "animal-dog",
  "animal-rabbit",
]), 3);

// Mission completion & card reuse across missions
assert.equal(
  isMissionSatisfied(["fruit-apple", "fruit-banana", "fruit-orange"], "mission-01"),
  true,
);
assert.equal(
  isMissionSatisfied(["fruit-apple", "fruit-banana"], "mission-01"),
  false,
);

const claimable = getClaimableMissionIds({
  wordCardIds: [
    "animal-cat",
    "animal-dog",
    "animal-rabbit",
    "fruit-lemon",
    "toy-kite",
  ],
  missionIds: ["mission-02", "mission-11"],
  completedMissionIds: ["mission-02"],
});
// animal-dog is reused in mission-11 and mission-02 is already completed
assert.deepEqual(claimable, ["mission-11"]);

console.log("collections.test.ts PASSED");
