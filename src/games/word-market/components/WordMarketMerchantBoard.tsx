import { ArrowRightLeft, CheckCircle2, Sparkles } from "lucide-react";
import coinImg from "@/src/assets/coin.webp";
import { cn } from "@/src/lib/utils";
import { MISSION_CARD_MAP } from "../data/missionCards";
import { WORD_CARD_MAP } from "../data/wordCards";
import { getClaimableMissionIds } from "../lib/collections";
import type { PlayerView } from "../types";
import { WordCardVisual } from "./WordCardVisual";

type WordMarketMerchantBoardProps = {
  view: PlayerView;
  onClaimMission: (missionId: string) => void;
  onOpenTrade: () => void;
  onOpenRules: () => void;
  onEndTurn: () => void;
  onSpeakWord: (word: string) => void;
};

export function WordMarketMerchantBoard({
  view,
  onClaimMission,
  onOpenTrade,
  onOpenRules,
  onEndTurn,
  onSpeakWord,
}: WordMarketMerchantBoardProps) {
  const isMyTurn = view.currentTurn === view.viewerId;
  const canManage =
    isMyTurn && (view.phase === "turn_roll" || view.phase === "turn_manage");
  const canEndTurn = isMyTurn && view.phase === "turn_manage" && !view.pendingTrade;

  const claimableMissions = new Set(getClaimableMissionIds(view.me));

  const activeBuffLabels: string[] = [];
  if (view.me.buffs.freeShopping) activeBuffLabels.push("🎟️ −1 coin next buy");
  if (view.me.buffs.specialDiscount) activeBuffLabels.push("🏷️ Free card ≤ 2 coins");
  if (view.me.buffs.doubleReward) activeBuffLabels.push("✨ ×2 next Challenge");
  if (view.me.buffs.priceIncrease) activeBuffLabels.push("📈 +1 coin next buy");
  if (view.me.buffs.marketClosed) activeBuffLabels.push("🚪 Next Market Closed");

  return (
    <div className="space-y-4 rounded-3xl border-2 border-slate-200 bg-white/95 p-4 shadow-lg">
      {/* Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-800">
            {view.me.avatar} Your Assets
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">

          <button
            type="button"
            disabled={!canManage || Boolean(view.pendingTrade)}
            onClick={onOpenTrade}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition",
              canManage && !view.pendingTrade
                ? "bg-sky-500 text-white hover:bg-sky-600"
                : "cursor-not-allowed bg-slate-100 text-slate-400",
            )}
          >
            <ArrowRightLeft className="h-3.5 w-3.5" />
            Trade
          </button>
        </div>
      </div>

      {/* Active Buffs */}
      {activeBuffLabels.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {activeBuffLabels.map((label) => (
            <span
              key={label}
              className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-bold text-purple-800"
            >
              {label}
            </span>
          ))}
        </div>
      )}

      {/* Private Mission Cards */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-amber-800">
            🎯 Your Mission
          </h4>
          <span className="text-[11px] font-semibold text-slate-400">
            Opponent completed: {view.opponent.completedMissionIds.length}/2
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {view.me.missionIds.map((missionId) => {
            const mission = MISSION_CARD_MAP[missionId];
            if (!mission) return null;
            const isCompleted = view.me.completedMissionIds.includes(missionId);
            const isReady = claimableMissions.has(missionId);
            const ownedSet = new Set(view.me.wordCardIds);

            return (
              <div
                key={missionId}
                className={cn(
                  "rounded-2xl border-2 p-3 transition",
                  isCompleted
                    ? "border-emerald-300 bg-emerald-50/70"
                    : isReady
                      ? "border-amber-400 bg-amber-50 ring-2 ring-amber-200"
                      : "border-amber-200/80 bg-orange-50/40",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-lg">{mission.customerEmoji}</span>
                      <span className="text-l font-extrabold text-slate-800">
                        {mission.title}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[14px] text-slate-600">
                      {mission.story}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-0.5 rounded-lg bg-white px-2 py-0.5 text-[14px] font-extrabold text-amber-700 shadow-xs">
                    +{mission.coinReward}
                    <img src={coinImg} alt="coin" className="h-3 w-3 object-contain" />
                    <span className="ml-0.5">+{mission.bonusPoints}pt</span>
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap gap-1.5">
                  {mission.requiredWordIds.map((reqId) => {
                    const card = WORD_CARD_MAP[reqId];
                    if (!card) return null;
                    const owned = ownedSet.has(reqId);
                    return (
                      <span
                        key={reqId}
                        className={cn(
                          "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xl font-bold",
                          owned
                            ? "bg-emerald-500 text-white"
                            : "bg-white text-slate-600 border border-slate-200",
                        )}
                      >
                        {owned && <CheckCircle2 className="h-3 w-3" />}
                        <WordCardVisual card={card} imgClassName="h-6 w-6" />
                        <span>{card.word}</span>
                      </span>
                    );
                  })}
                </div>

                {isCompleted ? (
                  <p className="mt-2 text-l font-extrabold text-emerald-700">
                    ✅ Mission Completed!
                  </p>
                ) : isReady ? (
                  <button
                    type="button"
                    disabled={!canManage}
                    onClick={() => onClaimMission(missionId)}
                    className={cn(
                      "mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold text-white shadow-sm",
                      canManage
                        ? "bg-amber-500 hover:bg-amber-600"
                        : "cursor-not-allowed bg-slate-300",
                    )}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Claim Mission Reward!
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
