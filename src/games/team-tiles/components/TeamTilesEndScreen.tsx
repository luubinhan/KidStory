import { useEffect } from "react";
import youWinUrl from "../../../assets/sound/you-win.mp3";
import { Confetti } from "../../../components/Confetti";
import { resolveAudioSrc } from "../../../lib/audioUrlCache";
import type { TeamTilesRankEntry } from "../lib/ranking";

type TeamTilesEndScreenProps = {
  ranking: TeamTilesRankEntry[];
  tied: boolean;
  onPlayAgain: () => void;
};

export function TeamTilesEndScreen({
  ranking,
  tied,
  onPlayAgain,
}: TeamTilesEndScreenProps) {
  useEffect(() => {
    if (typeof window === "undefined") return;
    let cancelled = false;
    let audio: HTMLAudioElement | null = null;

    void (async () => {
      try {
        const src = await resolveAudioSrc(youWinUrl);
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
  }, []);

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 items-center justify-center px-4 py-8">
      <Confetti />
      <div className="w-full rounded-2xl border border-amber-200 bg-white p-6 text-center shadow-sm">
        <h2 className="text-2xl font-black text-slate-900">
          {tied ? "It’s a tie!" : "Final scores"}
        </h2>
        <div className="mt-5 space-y-2">
          {ranking.map((entry) => (
            <div
              key={entry.teamIndex}
              className="rounded-xl bg-orange-50 px-4 py-3 text-lg font-bold text-slate-800"
            >
              {entry.rank}. Team {entry.teamIndex + 1} — {entry.score}
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={onPlayAgain}
          className="mt-6 cursor-pointer rounded-xl bg-orange-500 px-6 py-2.5 text-sm font-bold text-white hover:bg-orange-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"
        >
          Play again
        </button>
      </div>
    </main>
  );
}
