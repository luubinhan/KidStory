import { RotateCcw, Trophy } from "lucide-react";
import coinImg from "@/src/assets/coin.webp";
import { cn } from "@/src/lib/utils";
import type { PlayerId, PlayerView } from "../types";

type WordMarketEndScreenProps = {
  view: PlayerView;
  role: PlayerId | null;
  onRematch: () => void;
  onLeaveRoom: () => void;
};

export function WordMarketEndScreen({
  view,
  role,
  onRematch,
  onLeaveRoom,
}: WordMarketEndScreenProps) {
  const result = view.result;
  if (!result) return null;

  const winner = result.winnerId
    ? result.scores.find((s) => s.playerId === result.winnerId)
    : null;
  const iWon = result.winnerId === view.viewerId;

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border-2 border-amber-300 bg-white/95 p-6 text-center shadow-2xl">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-amber-600">
        <Trophy className="h-9 w-9" />
      </div>

      <h2 className="mt-3 text-3xl font-black text-slate-800">
        {result.isTie
          ? "🤝 Shared Victory!"
          : iWon
            ? "🎉 You Are the Master Merchant!"
            : `🏆 ${winner?.name} Wins Word Market!`}
      </h2>
      <p className="mt-1 text-sm text-slate-500">
        {result.reason === "collection_race"
          ? "Victory by completing 3 Collection Sets!"
          : "Time is up — ranked by final merchant score."}
      </p>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {result.scores.map((score, idx) => {
          const isWinnerCard =
            result.isTie || score.playerId === result.winnerId;
          return (
            <div
              key={score.playerId}
              className={cn(
                "rounded-2xl border-2 p-4 text-left",
                isWinnerCard
                  ? "border-amber-400 bg-amber-50/70"
                  : "border-slate-200 bg-slate-50",
              )}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-3xl">{score.avatar}</span>
                  <div>
                    <p className="font-extrabold text-slate-800">
                      {score.name}
                    </p>
                    <p className="text-[11px] font-bold text-slate-500">
                      {result.isTie ? "Co-Winner" : idx === 0 ? "1st Place" : "2nd Place"}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-black text-amber-700">
                    {score.totalScore}
                  </p>
                  <p className="text-[10px] font-bold uppercase text-slate-400">
                    points
                  </p>
                </div>
              </div>

              <div className="mt-3 space-y-1 border-t border-slate-200/80 pt-2.5 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span className="inline-flex items-center gap-1">
                    <img src={coinImg} alt="coin" className="h-3.5 w-3.5 object-contain" />
                    Coins ({score.coins})
                  </span>
                  <strong>+{score.coins}</strong>
                </div>
                <div className="flex justify-between">
                  <span>🃏 Word Cards</span>
                  <strong>+{score.cardPoints}</strong>
                </div>
                <div className="flex justify-between">
                  <span>📦 Completed Sets ({score.completedSets})</span>
                  <strong>+{score.setBonusPoints}</strong>
                </div>
                <div className="flex justify-between">
                  <span>🎯 Completed Missions ({score.completedMissions})</span>
                  <strong>+{score.missionBonusPoints}</strong>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={onLeaveRoom}
          className="rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
        >
          Back to Lobby
        </button>
        {role === "host" && (
          <button
            type="button"
            onClick={onRematch}
            className="inline-flex items-center gap-2 rounded-2xl bg-emerald-500 px-6 py-3 text-sm font-extrabold text-white shadow-md hover:bg-emerald-600"
          >
            <RotateCcw className="h-4 w-4" />
            Play Again
          </button>
        )}
      </div>
    </div>
  );
}
