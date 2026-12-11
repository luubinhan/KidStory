import { Dialog } from "../../ui";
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
  return (
    <Dialog
      open
      onOpenChange={() => undefined}
      title="Special tile"
      className="max-w-sm text-center"
    >
      <p className="mt-3 text-2xl font-black text-slate-900">
        {specialMessage(special, currentTeamIndex)}
      </p>
      <button
        type="button"
        onClick={onDismiss}
        className="mt-6 rounded-xl bg-orange-500 px-6 py-2.5 text-sm font-bold text-white hover:bg-orange-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"
      >
        OK
      </button>
    </Dialog>
  );
}
