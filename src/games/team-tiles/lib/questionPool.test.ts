import assert from "node:assert/strict";
import type { FishingVocabItem } from "../../fishing/types";
import { buildTeamTilesQuestionsFromWords } from "./questionPool";

function word(id: string, label = id): FishingVocabItem {
  return {
    id,
    word: label,
    imageSrc: `https://example.com/${id}.jpg`,
    unitId: "unit-test",
  };
}

{
  assert.deepEqual(buildTeamTilesQuestionsFromWords([word("a")], () => 0), []);
}

{
  const words = [word("a"), word("b"), word("c"), word("d")];
  const qs = buildTeamTilesQuestionsFromWords(words, () => 0);
  assert.equal(qs.length, 4);
  for (const q of qs) {
    assert.equal(q.options.length, 4);
    assert.ok(q.image);
    assert.equal(q.options[q.correctIndex], q.id.replace(/^tt-/, ""));
    const unique = new Set(q.options);
    assert.equal(unique.size, 4);
  }
}

{
  const words = [word("cat"), word("dog"), word("bird"), word("fish"), word("cow")];
  const qs = buildTeamTilesQuestionsFromWords(words, () => 0.3);
  const cat = qs.find((q) => q.id === "tt-cat")!;
  assert.equal(cat.image, "https://example.com/cat.jpg");
  assert.equal(cat.options[cat.correctIndex], "cat");
  assert.equal(cat.options.filter((o) => o === "cat").length, 1);
  assert.equal(new Set(cat.options).size, 4);
}

console.log("questionPool.test.ts: ok");
