import { useEffect, useRef } from "react";
import type { TeamTilesSpecialDef } from "../../../types/teamTiles";

type TeamTilesSpecialOverlayProps = {
  special: TeamTilesSpecialDef;
  currentTeamIndex: 0 | 1;
  onDismiss: () => void;
};

function specialMessage(
  special: TeamTilesSpecialDef,
  currentTeamIndex: 0 | 1,
): string {
  const currentTeam = currentTeamIndex + 1;
  const otherTeam = currentTeamIndex === 0 ? 2 : 1;
  const value = special.value ?? 0;

  switch (special.type) {
    case "bonus":
      return `Bonus +${value}!`;
    case "double":
      return `Double Team ${currentTeam}'s score!`;
    case "lose_points":
      return `Team ${currentTeam} loses ${value} points!`;
    case "lose_all":
      return `Team ${currentTeam} loses all points!`;
    case "swap":
      return "Swap team scores!";
    case "steal":
      return `Steal ${value} from Team ${otherTeam}!`;
    case "give":
      return `Give ${value} to Team ${otherTeam}!`;
    case "extra_turn":
      return `Team ${currentTeam} gets another turn!`;
    case "skip_turn":
      return `Team ${otherTeam} skips a turn!`;
  }
}

export function TeamTilesSpecialOverlay({
  special,
  currentTeamIndex,
  onDismiss,
}: TeamTilesSpecialOverlayProps) {
  const dismissButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    dismissButtonRef.current?.focus();
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="team-tiles-special"
      className="fixed inset-0 z-[1100] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl">
        <p className="text-sm font-bold uppercase tracking-widest text-orange-600">
          Special tile
        </p>
        <h2
          id="team-tiles-special"
          className="mt-3 text-2xl font-black text-slate-900"
        >
          {specialMessage(special, currentTeamIndex)}
        </h2>
        <button
          ref={dismissButtonRef}
          type="button"
          onClick={onDismiss}
          className="mt-6 rounded-xl bg-orange-500 px-6 py-2.5 text-sm font-bold text-white hover:bg-orange-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"
        >
          OK
        </button>
      </div>
    </div>
  );
}
