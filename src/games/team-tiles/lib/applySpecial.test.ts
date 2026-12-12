import assert from "node:assert/strict";
import {
  applySpecial,
  advanceAfterQuestion,
  clampScore,
  otherTeamIndex,
} from "./applySpecial";

assert.equal(clampScore(-5), 0);
assert.equal(clampScore(12), 12);
assert.equal(otherTeamIndex(0), 1);
assert.equal(otherTeamIndex(1), 0);
assert.equal(advanceAfterQuestion(0), 1);
assert.equal(advanceAfterQuestion(1), 0);

{
  const r = applySpecial([10, 20], 0, { type: "bonus", value: 20 }, 1);
  assert.deepEqual(r.scores, [30, 20]);
  assert.equal(r.nextTeamIndex, 1);
}
{
  const r = applySpecial([10, 0], 0, { type: "double" }, 1);
  assert.deepEqual(r.scores, [20, 0]);
  assert.equal(r.nextTeamIndex, 1);
}
{
  const r = applySpecial([15, 40], 0, { type: "lose_points", value: 20 }, 1);
  assert.deepEqual(r.scores, [0, 40]);
}
{
  const r = applySpecial([15, 40], 0, { type: "lose_all" }, 1);
  assert.deepEqual(r.scores, [0, 40]);
}
{
  const r = applySpecial([10, 50], 0, { type: "swap" }, 1);
  assert.deepEqual(r.scores, [50, 10]);
}
{
  const r = applySpecial([5, 30], 0, { type: "steal", value: 20 }, 1);
  assert.deepEqual(r.scores, [25, 10]);
}
{
  const r = applySpecial([15, 0], 0, { type: "give", value: 20 }, 1);
  assert.deepEqual(r.scores, [0, 15]);
}
{
  const r = applySpecial([10, 10], 0, { type: "extra_turn" }, 1);
  assert.equal(r.nextTeamIndex, 0);
}
{
  const r = applySpecial([10, 10], 0, { type: "skip_turn" }, 1);
  assert.equal(r.nextTeamIndex, 0); // +2 mod 2
}

console.log("applySpecial.test.ts: ok");
