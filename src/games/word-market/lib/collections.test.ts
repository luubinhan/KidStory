import assert from "node:assert/strict";
import {
  areAllMissionsCompleted,
  getClaimableMissionIds,
  getCompletedSetsByCategory,
  getTotalCompletedSets,
  isMissionSatisfied,
} from "./collections";

// 3 distinct cards in same category = 1 set; duplicates do not count as distinct
const sets1 = getCompletedSetsByCategory([
  "restaurant-cherry",
  "restaurant-cherry",
  "restaurant-banana",
  "restaurant-orange",
]);
assert.equal(sets1.restaurant, 1);
assert.equal(sets1.store, 0);

// 6 distinct cards = 2 sets
const sets2 = getCompletedSetsByCategory([
  "store-hat",
  "store-t-shirt",
  "store-shorts",
  "store-dress",
  "store-pants",
  "store-skirt",
  "restaurant-cherry",
  "restaurant-orange",
  "restaurant-banana",
]);
assert.equal(sets2.store, 2);
assert.equal(sets2.restaurant, 1);
assert.equal(getTotalCompletedSets([
  "store-hat",
  "store-t-shirt",
  "store-shorts",
  "store-dress",
  "store-pants",
  "store-skirt",
  "restaurant-cherry",
  "restaurant-orange",
  "restaurant-banana",
]), 3);

// Mission completion & card reuse across missions
assert.equal(
  isMissionSatisfied(["restaurant-cherry", "restaurant-orange", "restaurant-banana"], "mission-01"),
  true,
);
assert.equal(
  isMissionSatisfied(["restaurant-cherry", "restaurant-banana"], "mission-01"),
  false,
);

const claimable = getClaimableMissionIds({
  wordCardIds: [
    "store-hat",
    "store-t-shirt",
    "store-shorts",
    "restaurant-banana",
    "people-sister",
  ],
  missionIds: ["mission-02", "mission-11"],
  completedMissionIds: ["mission-02"],
});
// store-hat is reused in mission-11 and mission-02 is already completed
assert.deepEqual(claimable, ["mission-11"]);

// Place category sets
const placeSets = getCompletedSetsByCategory([
  "place-school",
  "place-hospital",
  "place-park",
]);
assert.equal(placeSets.place, 1);
assert.equal(getTotalCompletedSets(["place-school", "place-hospital", "place-park"]), 1);

// Mission set completion check
assert.equal(
  areAllMissionsCompleted({
    missionIds: ["mission-01", "mission-02"],
    completedMissionIds: ["mission-01"],
  }),
  false,
);
assert.equal(
  areAllMissionsCompleted({
    missionIds: ["mission-01", "mission-02"],
    completedMissionIds: ["mission-01", "mission-02"],
  }),
  true,
);
assert.equal(
  areAllMissionsCompleted({
    missionIds: [],
    completedMissionIds: [],
  }),
  false,
);

console.log("collections.test.ts PASSED");
