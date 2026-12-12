import { cn } from "../../../lib/utils";
import type { TeamTilesTile } from "../../../types/teamTiles";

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
  return (
    <main
      className={cn(
        "grid min-h-screen w-full auto-rows-fr gap-3 p-4 pb-40",
        tiles.length <= 16 ? "grid-cols-4" : "grid-cols-6",
      )}
    >
      {tiles.map((tile, index) => (
        <button
          key={tile.id}
          type="button"
          onClick={() => onPick(index)}
          disabled={disabled || tile.opened}
          aria-label={`Tile ${index + 1}${tile.opened ? ", opened" : ""}`}
          className={cn(
            "min-h-20 rounded-xl border-2 border-orange-200 bg-white text-xl font-black text-orange-700 shadow-sm transition hover:-translate-y-0.5 hover:border-orange-400 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 sm:text-2xl",
            tile.opened && "pointer-events-none opacity-40",
            disabled && "cursor-not-allowed",
          )}
        >
          {index + 1}
        </button>
      ))}
    </main>
  );
}
