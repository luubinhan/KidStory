import { getTeamTilesQuestionPool } from "../../../lib/teamTiles/questionPool";
import type {
  TeamTilesBoardSize,
  TeamTilesPrefs,
  TeamTilesTimerSeconds,
} from "../../../types/teamTiles";

type TeamTilesSetupProps = {
  prefs: TeamTilesPrefs;
  setPrefs: (patch: Partial<TeamTilesPrefs>) => void;
  hasResumableGame: boolean;
  onStart: () => void;
  onContinue: () => void;
  onNewGame: () => void;
};

const boardSizes: TeamTilesBoardSize[] = [12, 16, 24];
const timerOptions: TeamTilesTimerSeconds[] = [0, 10, 20, 30, 60];

export function TeamTilesSetup({
  prefs,
  setPrefs,
  hasResumableGame,
  onStart,
  onContinue,
  onNewGame,
}: TeamTilesSetupProps) {
  const hasQuestions = getTeamTilesQuestionPool().length > 0;

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 items-center justify-center px-4 py-8">
      <div className="w-full rounded-2xl border border-amber-200 bg-white p-5 shadow-sm">
        <fieldset>
          <legend className="text-sm font-bold text-slate-800">Board size</legend>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {boardSizes.map((size) => (
              <label
                key={size}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 has-checked:border-orange-500 has-checked:bg-orange-50"
              >
                <input
                  type="radio"
                  name="board-size"
                  value={size}
                  checked={prefs.boardSize === size}
                  onChange={() => setPrefs({ boardSize: size })}
                  className="accent-orange-500"
                />
                {size}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="mt-5 block text-sm font-bold text-slate-800">
          Timer
          <select
            value={prefs.timerSeconds}
            onChange={(event) =>
              setPrefs({
                timerSeconds: Number(event.target.value) as TeamTilesTimerSeconds,
              })
            }
            className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
          >
            {timerOptions.map((seconds) => (
              <option key={seconds} value={seconds}>
                {seconds === 0 ? "Off" : `${seconds} seconds`}
              </option>
            ))}
          </select>
        </label>

        <label className="mt-5 block text-sm font-bold text-slate-800">
          Points per question
          <input
            type="number"
            min={1}
            value={prefs.pointsPerQuestion}
            onChange={(event) =>
              setPrefs({
                pointsPerQuestion: Math.max(1, Number(event.target.value) || 1),
              })
            }
            className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2 font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
          />
        </label>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={prefs.specialsOn}
              onChange={(event) => setPrefs({ specialsOn: event.target.checked })}
              className="size-4 accent-orange-500"
            />
            Special tiles
          </label>
          <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={prefs.soundOn}
              onChange={(event) => setPrefs({ soundOn: event.target.checked })}
              className="size-4 accent-orange-500"
            />
            Sound
          </label>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onStart}
            disabled={!hasQuestions}
            className="rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-orange-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Start
          </button>
          {hasResumableGame ? (
            <>
              <button
                type="button"
                onClick={onContinue}
                className="rounded-xl border border-orange-300 bg-orange-50 px-5 py-2.5 text-sm font-bold text-orange-800 hover:bg-orange-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"
              >
                Continue
              </button>
              <button
                type="button"
                onClick={onNewGame}
                className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2"
              >
                New game
              </button>
            </>
          ) : null}
        </div>
        {!hasQuestions ? (
          <p className="mt-3 text-sm font-medium text-rose-700">
            No questions are available yet.
          </p>
        ) : null}
      </div>
    </main>
  );
}
