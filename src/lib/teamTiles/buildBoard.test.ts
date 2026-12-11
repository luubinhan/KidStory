import assert from "node:assert/strict";
import type { GameQuestion } from "../../types/game";
import { TEAM_TILES_SPECIALS } from "../../data/teamTilesSpecials";
import { buildBoard } from "./buildBoard";

function q(id: string): GameQuestion {
  return {
    id,
    textBefore: "A ",
    textAfter: "",
    options: ["a", "b", "c", "d"],
    correctIndex: 0,
  };
}

const pool = Array.from({ length: 40 }, (_, i) => q(`q-${i}`));

{
  const board = buildBoard(pool, { boardSize: 16, specialsOn: false }, TEAM_TILES_SPECIALS, () => 0.5);
  assert.equal(board.length, 16);
  assert.ok(board.every((t) => t.kind === "question"));
  assert.ok(board.every((t) => !t.opened));
}

{
  const board = buildBoard(pool, { boardSize: 16, specialsOn: true }, TEAM_TILES_SPECIALS, () => 0.1);
  const specialCount = board.filter((t) => t.kind === "special").length;
  assert.equal(specialCount, Math.round(16 * 0.25));
  assert.equal(board.length, 16);
}

{
  const tiny = [q("only")];
  const board = buildBoard(tiny, { boardSize: 12, specialsOn: false }, TEAM_TILES_SPECIALS, () => 0.2);
  assert.equal(board.length, 12);
  assert.ok(board.every((t) => t.kind === "question"));
}

console.log("buildBoard.test.ts: ok");
