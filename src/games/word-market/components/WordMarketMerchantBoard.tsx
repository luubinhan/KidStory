import { ArrowRightLeft, BookOpen, CheckCircle2, Sparkles, Volume2 } from "lucide-react";
import { cn } from "@/src/lib/utils";
import { CATEGORY_META } from "../data/boardSpaces";
import { MISSION_CARD_MAP } from "../data/missionCards";
import { WORD_CARD_MAP } from "../data/wordCards";
import {
  CATEGORIES,
  getClaimableMissionIds,
  getCompletedSetsByCategory,
  getDistinctCardsByCategory,
} from "../lib/collections";
import type { PlayerView } from "../types";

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

  const grouped = getDistinctCardsByCategory(view.me.wordCardIds);
  const setsByCat = getCompletedSetsByCategory(view.me.wordCardIds);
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
            {view.me.avatar} Your Merchant Board
          </h3>
          <p className="text-xs text-slate-500">
            Tap any Word Card to hear English pronunciation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenRules}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
          >
            <BookOpen className="h-3.5 w-3.5" />
            Rules
          </button>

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

          {canEndTurn && (
            <button
              type="button"
              onClick={onEndTurn}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-600"
            >
              End Turn →
            </button>
          )}
        </div>
      </div>

      {/* Active Buffs */}
      {activeBuffLabels.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold uppercase text-slate-400">
            Active Effects:
          </span>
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

      {/* 4 Category Collection Trays */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {CATEGORIES.map((cat) => {
          const meta = CATEGORY_META[cat];
          const cardIds = grouped[cat];
          const completedSets = setsByCat[cat];

          return (
            <div
              key={cat}
              className={cn(
                "rounded-2xl border-2 p-3",
                meta.bgClass,
                meta.borderClass,
              )}
            >
              <div className="mb-2 flex items-center justify-between">
                <span className={cn("text-xs font-extrabold", meta.textClass)}>
                  {meta.emoji} {meta.name}
                </span>
                <span className="rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                  {cardIds.length} words • {completedSets} set
                  {completedSets === 1 ? "" : "s"}
                </span>
              </div>

              {cardIds.length === 0 ? (
                <p className="py-2 text-xs italic text-slate-500/80">
                  No cards yet — collect 3 different words for a Set (+3 pts)!
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {cardIds.map((id) => {
                    const card = WORD_CARD_MAP[id];
                    if (!card) return null;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onSpeakWord(card.word)}
                        className="inline-flex items-center gap-1 rounded-xl border border-white/80 bg-white px-2 py-1 text-xs font-bold text-slate-800 shadow-xs hover:bg-slate-50"
                        title={`${card.word} — ${card.vietnamese} (${card.value} pts)`}
                      >
                        <span>{card.emoji}</span>
                        <span>{card.word}</span>
                        <Volume2 className="h-3 w-3 text-slate-400" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Private Mission Cards */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-amber-800">
            🎯 Your Secret Mission Cards (Private)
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
                      <span className="text-sm font-extrabold text-slate-800">
                        {mission.title}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-600">
                      {mission.story}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-white px-2 py-0.5 text-[10px] font-extrabold text-amber-700 shadow-xs">
                    +{mission.coinReward}🪙 +{mission.bonusPoints}pt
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
                          "inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold",
                          owned
                            ? "bg-emerald-500 text-white"
                            : "bg-white text-slate-600 border border-slate-200",
                        )}
                      >
                        {owned && <CheckCircle2 className="h-3 w-3" />}
                        <span>{card.emoji}</span>
                        <span>{card.word}</span>
                      </span>
                    );
                  })}
                </div>

                {isCompleted ? (
                  <p className="mt-2 text-xs font-extrabold text-emerald-700">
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
