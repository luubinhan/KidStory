import type { TeamTilesRankEntry } from "../../../lib/teamTiles/ranking";

type TeamTilesEndScreenProps = {
  ranking: TeamTilesRankEntry[];
  tied: boolean;
  onPlayAgain: () => void;
};

export function TeamTilesEndScreen({
  ranking,
  tied,
  onPlayAgain,
}: TeamTilesEndScreenProps) {
  return (
    <main className="mx-auto max-w-lg px-4 pb-8">
      <div className="rounded-2xl border border-amber-200 bg-white p-6 text-center shadow-sm">
        <h2 className="text-2xl font-black text-slate-900">
          {tied ? "It’s a tie!" : "Final scores"}
        </h2>
        <ol className="mt-5 space-y-2">
          {ranking.map((entry) => (
            <li
              key={entry.teamIndex}
              className="rounded-xl bg-orange-50 px-4 py-3 text-lg font-bold text-slate-800"
            >
              {entry.rank}. Team {entry.teamIndex + 1} — {entry.score}
            </li>
          ))}
        </ol>
        <button
          type="button"
          onClick={onPlayAgain}
          className="mt-6 rounded-xl bg-orange-500 px-6 py-2.5 text-sm font-bold text-white hover:bg-orange-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"
        >
          Play again
        </button>
      </div>
    </main>
  );
}
