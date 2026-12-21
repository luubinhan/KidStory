import { motion } from "motion/react";
import { ArrowRight, Dices } from "lucide-react";
import { cn } from "@/src/lib/utils";
import { BOARD_SPACES, CATEGORY_META } from "../data/boardSpaces";
import type { BoardSpace, PlayerView } from "../types";

type WordMarketBoardProps = {
  view: PlayerView;
  onRollDice: () => void;
  onEndTurn: () => void;
};

function spaceClasses(space: BoardSpace): string {
  if (space.type === "market" && space.category) {
    const meta = CATEGORY_META[space.category];
    return `${meta.bgClass} ${meta.borderClass} ${meta.textClass}`;
  }
  switch (space.type) {
    case "start":
      return "bg-gradient-to-br from-amber-300 to-yellow-400 border-amber-500 text-amber-950";
    case "challenge":
      return "bg-orange-100 border-orange-400 text-orange-900";
    case "event":
      return "bg-purple-100 border-purple-400 text-purple-900";
    case "lucky_box":
      return "bg-teal-100 border-teal-400 text-teal-900";
    case "delivery":
      return "bg-lime-100 border-lime-500 text-lime-900";
    case "bonus":
      return "bg-yellow-100 border-yellow-500 text-yellow-950";
    default:
      return "bg-white border-slate-300 text-slate-800";
  }
}

export function WordMarketBoard({
  view,
  onRollDice,
  onEndTurn,
}: WordMarketBoardProps) {
  const isMyTurn = view.currentTurn === view.viewerId;
  const canRoll = isMyTurn && view.phase === "turn_roll" && !view.pendingTrade;
  const canEndTurn =
    isMyTurn && view.phase === "turn_manage" && !view.pendingTrade;

  return (
    <div className="mx-auto w-full max-w-[680px] rounded-3xl border-4 border-amber-300 bg-amber-50/90 p-2 shadow-xl sm:p-3">
      <div
        className="grid aspect-square w-full grid-cols-8 grid-rows-8 gap-1 sm:gap-1.5"
      >
        {BOARD_SPACES.map((space) => {
          const hasMe = view.me.position === space.index;
          const hasOpp = view.opponent.position === space.index;

          return (
            <div
              key={space.index}
              style={{
                gridRowStart: space.row + 1,
                gridColumnStart: space.col + 1,
              }}
              className={cn(
                "relative flex flex-col items-center justify-center rounded-xl border-2 p-0.5 text-center shadow-xs transition",
                spaceClasses(space),
                (hasMe || hasOpp) && "ring-2 ring-slate-800/40",
              )}
              title={`${space.label} (#${space.index + 1})`}
            >
              <span className="text-base leading-none sm:text-xl">
                {space.emoji}
              </span>
              <span className="mt-0.5 hidden text-[9px] font-extrabold uppercase leading-tight sm:block">
                {space.label}
              </span>

              {(hasMe || hasOpp) && (
                <div className="absolute -bottom-1.5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-0.5">
                  {hasMe && (
                    <motion.span
                      layoutId="wm-pawn-me"
                      transition={{ type: "spring", stiffness: 360, damping: 24 }}
                      className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-emerald-600 bg-white text-2xl shadow-md"
                      title={view.me.name}
                    >
                      {view.me.avatar}
                    </motion.span>
                  )}
                  {hasOpp && (
                    <motion.span
                      layoutId="wm-pawn-opp"
                      transition={{ type: "spring", stiffness: 360, damping: 24 }}
                      className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-sky-600 bg-white text-2xl shadow-md"
                      title={view.opponent.name}
                    >
                      {view.opponent.avatar}
                    </motion.span>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {/* Central 6x6 Illustrated Market Town */}
        <div
          style={{ gridRow: "2 / 8", gridColumn: "2 / 8" }}
          className="flex flex-col items-center justify-between rounded-2xl border-2 border-amber-200 bg-gradient-to-b from-sky-50 via-amber-50/70 to-emerald-50 p-3 text-center shadow-inner sm:p-4"
        >
          {/* Town Sign */}
          <div>
            <div className="inline-block rounded-full bg-amber-500 px-3 py-0.5 text-[10px] font-black uppercase tracking-widest text-white shadow-xs">
              ↻ Clockwise Market Town
            </div>
            <h2 className="mt-1 text-lg font-black tracking-tight text-amber-900 sm:text-2xl">
              🏪 WORD MARKET
            </h2>
          </div>

          {/* 4 Mini Stalls */}
          <div className="grid w-full max-w-xs grid-cols-4 gap-1.5">
            {(["fruit", "animal", "toy", "school"] as const).map((cat) => {
              const meta = CATEGORY_META[cat];
              return (
                <div
                  key={cat}
                  className={cn(
                    "rounded-xl border px-1 py-1.5 text-center",
                    meta.bgClass,
                    meta.borderClass,
                  )}
                >
                  <div className="text-base sm:text-lg">{meta.emoji}</div>
                  <div className={cn("text-[9px] font-extrabold", meta.textClass)}>
                    {meta.shortName}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Dice & Action Area */}
          <div className="flex flex-col items-center gap-2">
            {view.lastDiceRoll !== null && (
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-slate-700 shadow-xs">
                <span>Last Roll:</span>
                <span className="flex h-5 w-5 items-center justify-center rounded-md bg-amber-500 font-black text-white">
                  {view.lastDiceRoll}
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-2">
              {canRoll && (
                <button
                  type="button"
                  disabled={!canRoll}
                  onClick={onRollDice}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-black shadow-md transition sm:px-5 sm:py-2.5 sm:text-sm",
                    canRoll
                      ? "cursor-pointer bg-gradient-to-r from-amber-500 to-orange-500 text-white hover:scale-105 active:scale-95"
                      : "cursor-not-allowed bg-slate-200 text-slate-500",
                  )}
                >
                  <Dices className="h-4 w-4 sm:h-5 sm:w-5" />
                </button>
              )}
              
              {canEndTurn && (
                <button
                  type="button"
                  disabled={!canEndTurn}
                  onClick={onEndTurn}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-black shadow-md transition sm:px-5 sm:py-2.5 sm:text-sm",
                    canEndTurn
                      ? "cursor-pointer bg-gradient-to-r from-emerald-500 to-teal-500 text-white hover:scale-105 active:scale-95"
                      : "cursor-not-allowed bg-slate-200 text-slate-500",
                  )}
                >
                  End Turn
                  <ArrowRight className="h-4 w-4 sm:h-5 sm:w-5" />
                </button>
              )}
              
            </div>

            {!canRoll && !canEndTurn && (
              <p className="text-[11px] font-bold text-slate-500">
                {!isMyTurn
                  ? `Waiting for ${view.opponent.name}...`
                  : view.pendingTrade
                    ? "Waiting for trade response..."
                    : "Resolve Space..."}
              </p>
            )}
          </div>

          {/* Compact Activity Log */}
          <div className="w-full rounded-xl bg-white/80 p-2 text-left text-[11px] text-slate-600 shadow-xs">
            {view.log.slice(0, 3).map((entry) => (
              <p key={entry.id} className="truncate leading-relaxed">
                {entry.text}
              </p>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
