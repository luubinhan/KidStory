import { motion } from "motion/react";
import { ArrowRight, Dices } from "lucide-react";
import { cn } from "@/src/lib/utils";
import { BOARD_SPACES, CATEGORY_META } from "../data/boardSpaces";
import type { BoardSpace, PlayerView } from "../types";
import DiceImage from '@/src/assets/dice.png';

type WordMarketBoardProps = {
  view: PlayerView;
  mePosition?: number;
  opponentPosition?: number;
  isMoving?: boolean;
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
  mePosition,
  opponentPosition,
  isMoving = false,
  onRollDice,
  onEndTurn,
}: WordMarketBoardProps) {
  const isMyTurn = view.currentTurn === view.viewerId;
  const canRoll =
    isMyTurn && view.phase === "turn_roll" && !view.pendingTrade && !isMoving;
  const canEndTurn =
    isMyTurn && view.phase === "turn_manage" && !view.pendingTrade && !isMoving;
  const activeMePos = mePosition ?? view.me.position;
  const activeOppPos = opponentPosition ?? view.opponent.position;

  return (
    <div className="mx-auto w-full max-w-[960px] rounded-3xl border-4 border-amber-300 bg-amber-50/90 p-1.5 shadow-xl sm:p-2">
      <div
        className="grid aspect-square w-full grid-cols-[1.4fr_repeat(6,minmax(0,1fr))_1.4fr] grid-rows-[1.4fr_repeat(6,minmax(0,1fr))_1.4fr] gap-0.5 sm:gap-1"
      >
        {BOARD_SPACES.map((space: BoardSpace) => {
          const hasMe = activeMePos === space.index;
          const hasOpp = activeOppPos === space.index;

          return (
            <div
              key={space.index}
              style={{
                gridRowStart: space.row + 1,
                gridColumnStart: space.col + 1,
                ...(space.image
                  ? { backgroundImage: `url(${space.image})` }
                  : undefined),
              }}
              className={cn(
                "relative flex flex-col items-center justify-center rounded-xl border-2 p-0.5 text-center shadow-xs transition",
                spaceClasses(space),
                space.image && "bg-cover bg-center",
                (hasMe || hasOpp) && "ring-2 ring-slate-800/40",
              )}
              title={`${space.label} (#${space.index + 1})`}
            >
              {!space.image && (
                <>
                  <span className="text-lg leading-none sm:text-2xl">
                    {space.emoji}
                  </span>
                  <span className="mt-0.5 hidden text-[10px] font-extrabold uppercase leading-tight sm:block">
                    {space.label}
                  </span>
                </>
              )}

              {(hasMe || hasOpp) && (
                <div className="absolute -bottom-1.5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-0.5">
                  {hasMe && (
                    <motion.span
                      layoutId={`wm-pawn-${view.me.id}`}
                      transition={{ type: "spring", stiffness: 420, damping: 26 }}
                      className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-emerald-600 bg-white text-2xl shadow-md"
                      title={view.me.name}
                    >
                      {view.me.avatar}
                    </motion.span>
                  )}
                  {hasOpp && (
                    <motion.span
                      layoutId={`wm-pawn-${view.opponent.id}`}
                      transition={{ type: "spring", stiffness: 420, damping: 26 }}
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
          className="flex flex-col items-center justify-center rounded-2xl border-2 border-amber-200 bg-gradient-to-b from-sky-50 via-amber-50/70 to-emerald-50 p-3 text-center shadow-inner sm:p-4"
        >
          {/* Dice & Action Area */}
          <div className="flex flex-col items-center gap-2">
            <div className="flex flex-wrap items-center justify-center gap-2">
              {canRoll && (
                <button
                  type="button"
                  disabled={!canRoll}
                  onClick={onRollDice}
                  className={cn(
                    "inline-flex items-center gap-1.5 transition",
                    canRoll
                      ? "cursor-pointer hover:scale-105 active:scale-95"
                      : "cursor-not-allowed",
                  )}
                >
                  <img src={DiceImage} alt="Dice" className="h-16 w-16 sm:h-20 sm:w-20" />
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
                {isMoving
                  ? "Moving..."
                  : !isMyTurn
                    ? `Waiting for ${view.opponent.name}...`
                    : view.pendingTrade
                      ? "Waiting for trade response..."
                      : "Resolve Space..."}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
