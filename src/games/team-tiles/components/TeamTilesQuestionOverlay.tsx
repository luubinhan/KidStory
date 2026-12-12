import { GameQuestionImage } from "../../../components/game-topic/GameQuestionImage";
import { Dialog } from "../../../components/ui";
import type { GameQuestion } from "../../../types/game";

type TeamTilesQuestionOverlayProps = {
  question: GameQuestion;
  timerRemaining: number | null;
  onAnswer: (optionIndex: number) => void;
};

export function TeamTilesQuestionOverlay({
  question,
  timerRemaining,
  onAnswer,
}: TeamTilesQuestionOverlayProps) {
  return (
    <Dialog
      open
      onOpenChange={() => undefined}
      title="Question"
      className="max-w-xl p-5"
    >
      {timerRemaining !== null ? (
        <div className="-mt-7 flex justify-end">
          <span className="rounded-full bg-orange-100 px-3 py-1 text-sm font-bold text-orange-800">
            {timerRemaining}s
          </span>
        </div>
      ) : null}

      {question.image ? (
        <div className="mb-5 [&>div]:max-w-full">
          <GameQuestionImage src={question.image} />
        </div>
      ) : null}

      {(question.textBefore || question.textAfter) ? (
        <p className="my-5 text-center text-xl font-bold text-slate-900">
          {question.textBefore}
          <span aria-label="blank">____</span>
          {question.textAfter}
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        {question.options.map((option, index) => (
          <button
            key={`${option}-${index}`}
            type="button"
            onClick={() => onAnswer(index)}
            className="cursor-pointer rounded-xl border-2 border-slate-200 bg-white px-4 py-3 text-left font-bold text-slate-800 hover:border-orange-400 hover:bg-orange-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"
          >
            {option}
          </button>
        ))}
      </div>
    </Dialog>
  );
}
