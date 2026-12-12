import { useMemo } from "react";
import { cn } from "../../../lib/utils";
import type { TeamTilesTile } from "../types";

const TILE_BG_COLORS = [
  "bg-red-500",
  "bg-orange-500",
  "bg-amber-500",
  "bg-lime-600",
  "bg-green-500",
  "bg-emerald-500",
  "bg-teal-500",
  "bg-cyan-500",
  "bg-sky-500",
  "bg-blue-500",
  "bg-indigo-500",
  "bg-violet-500",
  "bg-purple-500",
  "bg-fuchsia-500",
  "bg-pink-500",
  "bg-rose-500",
] as const;

type TeamTilesBoardProps = {
  tiles: TeamTilesTile[];
  onPick: (index: number) => void;
  disabled?: boolean;
};

export function TeamTilesBoard({
  tiles,
  onPick,
  disabled = false,
}: TeamTilesBoardProps) {
  const boardKey = tiles.map((tile) => tile.id).join(",");

  const tileColors = useMemo(
    () =>
      tiles.map(
        () =>
          TILE_BG_COLORS[Math.floor(Math.random() * TILE_BG_COLORS.length)],
      ),
    [boardKey],
  );

  return (
    <main
      className={cn(
        "grid min-h-screen w-full auto-rows-fr gap-3 p-4 pb-24",
        tiles.length <= 16 ? "grid-cols-4" : "grid-cols-6",
      )}
    >
      {tiles.map((tile, index) => {
        const isDisabled = disabled || tile.opened;
        return (
          <button
            key={tile.id}
            type="button"
            onClick={() => onPick(index)}
            disabled={isDisabled}
            aria-label={`Tile ${index + 1}${tile.opened ? ", opened" : ""}`}
            className={cn(
              "flex min-h-20 items-center justify-center rounded-xl border-2 font-black shadow-sm transition [container-type:size] focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2",
              isDisabled
                ? "cursor-not-allowed border-slate-300 bg-slate-200 text-slate-200 shadow-none"
                : cn(
                    "cursor-pointer border-white/30 text-white hover:-translate-y-0.5 hover:brightness-110 hover:shadow-md",
                    tileColors[index],
                  ),
              tile.opened && "pointer-events-none",
            )}
          >
            <span className="leading-none text-[length:60cqmin]">{index + 1}</span>
          </button>
        );
      })}
    </main>
  );
}
