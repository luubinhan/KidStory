import { cn } from "../../../lib/utils";

type TeamTilesScorebarProps = {
  scores: [number, number];
  currentTeamIndex: 0 | 1;
  onAdjust: (teamIndex: 0 | 1, delta: 1 | -1) => void;
  disabled?: boolean;
};

export function TeamTilesScorebar({
  scores,
  currentTeamIndex,
  onAdjust,
  disabled = false,
}: TeamTilesScorebarProps) {
  return (
    <div className="sticky top-0 z-20 w-full px-3 pt-3">
      <div className="mx-auto grid max-w-xl grid-cols-2 gap-2 rounded-2xl border border-white/80 bg-white/90 p-2 shadow-lg backdrop-blur">
        {scores.map((score, index) => {
          const teamIndex = index as 0 | 1;
          return (
            <section
              key={teamIndex}
              className={cn(
                "flex items-center justify-center gap-2 rounded-xl px-3 py-2",
                currentTeamIndex === teamIndex
                  ? "bg-orange-100 ring-2 ring-orange-400"
                  : "bg-slate-50",
              )}
              aria-label={`Team ${teamIndex + 1}, ${score} points`}
            >
              <div className="text-center">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Team {teamIndex + 1}
                </p>
                <p className="text-xl font-black text-slate-900">{score}</p>
              </div>
              <div className="flex gap-1" hidden>
                {([-1, 1] as const).map((delta) => (
                  <button
                    key={delta}
                    type="button"
                    disabled={disabled}
                    onClick={() => onAdjust(teamIndex, delta)}
                    aria-label={`${delta < 0 ? "Subtract" : "Add"} one point for Team ${teamIndex + 1}`}
                    className="size-8 rounded-lg border border-slate-200 bg-white text-lg font-bold text-slate-700 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {delta < 0 ? "−" : "+"}
                  </button>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
