import { useEffect } from "react";
import coinUpUrl from "../../../assets/sound/coin-up.mp3";
import dogCryUrl from "../../../assets/sound/dog-cry.mp3";
import { Dialog } from "../../../components/ui";
import { resolveAudioSrc } from "../../../lib/audioUrlCache";
import type { TeamTilesSpecialDef } from "../types";

type TeamTilesSpecialOverlayProps = {
  special: TeamTilesSpecialDef;
  currentTeamIndex: 0 | 1;
  scores: readonly [number, number];
  soundOn: boolean;
  onDismiss: () => void;
};

function specialSoundUrl(
  special: TeamTilesSpecialDef,
  currentTeamIndex: 0 | 1,
  scores: readonly [number, number],
): string | null {
  switch (special.type) {
    case "bonus":
    case "double":
    case "steal":
      return coinUpUrl;
    case "lose_points":
    case "lose_all":
    case "give":
      return dogCryUrl;
    case "swap": {
      const otherTeamIndex = currentTeamIndex === 0 ? 1 : 0;
      if (scores[otherTeamIndex] > scores[currentTeamIndex]) return coinUpUrl;
      if (scores[otherTeamIndex] < scores[currentTeamIndex]) return dogCryUrl;
      return null;
    }
    case "extra_turn":
    case "skip_turn":
      return null;
  }
}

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
  scores,
  soundOn,
  onDismiss,
}: TeamTilesSpecialOverlayProps) {
  const soundUrl = specialSoundUrl(special, currentTeamIndex, scores);

  useEffect(() => {
    if (!soundOn || !soundUrl || typeof window === "undefined") return;
    let cancelled = false;
    let audio: HTMLAudioElement | null = null;

    void (async () => {
      try {
        const src = await resolveAudioSrc(soundUrl);
        if (cancelled) return;
        audio = new Audio(src);
        await audio.play();
      } catch {
        // ignore blocked or failed playback
      }
    })();

    return () => {
      cancelled = true;
      if (audio) {
        audio.pause();
        audio.currentTime = 0;
      }
    };
  }, [soundOn, soundUrl]);

  return (
    <Dialog
      open
      onOpenChange={() => undefined}
      title=""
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
