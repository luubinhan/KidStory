import { gameUnits } from "../../../data/course";
import type { GameQuestion } from "../../../types/game";
import { buildFishingVocabPool } from "../../fishing/lib/buildFishingVocabPool";
import type { FishingVocabItem } from "../../fishing/types";

function shuffle<T>(items: T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

/** One image-quiz question per word: correct + 3 random distractors. */
export function buildTeamTilesQuestionsFromWords(
  words: readonly FishingVocabItem[],
  random: () => number = Math.random,
): GameQuestion[] {
  if (words.length < 4) return [];

  return words.map((correct) => {
    const distractors = shuffle(
      words.filter((w) => w.id !== correct.id),
      random,
    ).slice(0, 3);
    const options = shuffle([correct, ...distractors], random);
    const correctIndex = options.findIndex((o) => o.id === correct.id);
    return {
      id: `tt-${correct.id}`,
      image: correct.imageSrc,
      textBefore: "",
      textAfter: "",
      options: options.map((o) => o.word),
      correctIndex,
    };
  });
}

export function getTeamTilesQuestionPool(): GameQuestion[] {
  return buildTeamTilesQuestionsFromWords(buildFishingVocabPool(gameUnits));
}
