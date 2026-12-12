import { gameUnits } from "../../../data/course";
import type { GameQuestion } from "../../../types/game";

export function getTeamTilesQuestionPool(): GameQuestion[] {
  return gameUnits.flatMap((u) => [...u.multipleChoiceQuestions]);
}
