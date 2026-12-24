import { Trophy } from "lucide-react";
import { cn } from "@/src/lib/utils";
import coinImg from "@/src/assets/coin.webp";
import type { PlayerView } from "../types";

type WordMarketMerchantBarProps = {
  view: PlayerView;
};

export function WordMarketMerchantBar({ view }: WordMarketMerchantBarProps) {
  const myCompletedMissions = view.me.completedMissionIds.length;
  const myTotalMissions = view.me.missionIds.length;
  const oppCompletedMissions = view.opponent.completedMissionIds.length;
  const oppTotalMissions =
    oppCompletedMissions + view.opponent.uncompletedMissionCount;
  const isMyTurn = view.currentTurn === view.viewerId;

  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:items-center">
      {/* Me */}
      <div
        className={cn(
          "flex items-center justify-between rounded-2xl border-2 bg-white px-3.5 py-2.5 shadow-sm transition",
          isMyTurn
            ? "border-emerald-500 ring-2 ring-emerald-200"
            : "border-slate-200",
        )}
      >
        <div className="flex items-center gap-2.5">
          <span className="text-2xl">{view.me.avatar}</span>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-extrabold text-slate-800">
                {view.me.name}
              </span>
              <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                YOU
              </span>
            </div>
            <div className="mt-0.5 flex items-center gap-2.5 text-xs font-bold text-slate-600">
              <span className="inline-flex items-center gap-0.5 text-indigo-600">
                🎯 {myCompletedMissions}/{myTotalMissions}
              </span>
            </div>
          </div>
        </div>
        <div className="inline-flex items-center gap-0.5 text-amber-600">
          <img src={coinImg} alt="coin" className="h-8 w-8 object-contain" />
          <strong>{view.me.coins}</strong>
        </div>
      </div>

      {/* Center Turn Pill */}
      <div className="flex flex-col items-center justify-center rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-2 text-center shadow-sm">
        <div className="text-xs font-extrabold uppercase tracking-wider text-amber-700">
          Turn {view.turnNumber} •{" "}
          {isMyTurn ? "Your Turn!" : `${view.opponent.name}'s Turn`}
        </div>
        <div className="mt-0.5 flex items-center gap-3 text-xs font-bold text-slate-700">
          <span className="inline-flex items-center gap-1 text-amber-800">
            <Trophy className="h-3.5 w-3.5" />
            Complete all missions to win
          </span>
        </div>
      </div>

      {/* Opponent */}
      <div
        className={cn(
          "flex items-center justify-between rounded-2xl border-2 bg-white px-3.5 py-2.5 shadow-sm transition",
          !isMyTurn
            ? "border-sky-500 ring-2 ring-sky-200"
            : "border-slate-200",
        )}
      >
        <div className="flex items-center gap-2.5">
          <span className="text-2xl">{view.opponent.avatar}</span>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-extrabold text-slate-800">
                {view.opponent.name}
              </span>
              <span className="rounded-full bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold text-sky-700">
                OPPONENT
              </span>
            </div>
            <div className="mt-0.5 flex items-center gap-2.5 text-xs font-bold text-slate-600">
              <span className="inline-flex items-center gap-0.5 text-indigo-600">
                🎯 {oppCompletedMissions}/{oppTotalMissions}
              </span>
            </div>
          </div>
        </div>
        <div className="inline-flex items-center gap-0.5 text-amber-600">
          <img src={coinImg} alt="coin" className="h-8 w-8 object-contain" />
          <strong>{view.opponent.coins}</strong>
        </div>
      </div>
    </div>
  );
}
