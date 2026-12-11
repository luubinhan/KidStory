import { useEffect, useRef } from "react";
import { GameQuestionImage } from "../../game-topic/GameQuestionImage";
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
  const firstOptionRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    firstOptionRef.current?.focus();
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="team-tiles-question"
      className="fixed inset-0 z-[1100] overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm"
    >
      <div className="mx-auto my-4 w-full max-w-xl rounded-2xl bg-white p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <h2
            id="team-tiles-question"
            className="text-xl font-black text-slate-900"
          >
            Question
          </h2>
          {timerRemaining !== null ? (
            <span className="rounded-full bg-orange-100 px-3 py-1 text-sm font-bold text-orange-800">
              {timerRemaining}s
            </span>
          ) : null}
        </div>

        {question.image ? (
          <div className="[&>div]:max-w-full">
            <GameQuestionImage src={question.image} />
          </div>
        ) : null}

        <p className="my-5 text-center text-xl font-bold text-slate-900">
          {question.textBefore}
          <span aria-label="blank">____</span>
          {question.textAfter}
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          {question.options.map((option, index) => (
            <button
              key={`${option}-${index}`}
              ref={index === 0 ? firstOptionRef : undefined}
              type="button"
              onClick={() => onAnswer(index)}
              className="rounded-xl border-2 border-slate-200 bg-white px-4 py-3 text-left font-bold text-slate-800 hover:border-orange-400 hover:bg-orange-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"
            >
              {option}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
