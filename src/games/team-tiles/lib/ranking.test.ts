import assert from "node:assert/strict";
import { isTie, rankTeams } from "./ranking";

assert.equal(isTie([10, 10]), true);
assert.equal(isTie([10, 11]), false);

{
  const r = rankTeams([30, 10]);
  assert.deepEqual(r, [
    { teamIndex: 0, score: 30, rank: 1 },
    { teamIndex: 1, score: 10, rank: 2 },
  ]);
}
{
  const r = rankTeams([10, 30]);
  assert.equal(r[0]!.teamIndex, 1);
  assert.equal(r[0]!.rank, 1);
}
{
  const r = rankTeams([20, 20]);
  assert.equal(r[0]!.rank, 1);
  assert.equal(r[1]!.rank, 1);
}

console.log("ranking.test.ts: ok");
