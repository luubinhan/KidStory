import { useEffect } from "react";
import coinImg from "@/src/assets/coin.webp";
import goldSoundUrl from "@/src/assets/sound/gold.mp3";
import wowSoundUrl from "@/src/assets/sound/wow.mp3";
import { prefetchAudioUrls, resolveAudioSrc } from "@/src/lib/audioUrlCache";
import { cn } from "@/src/lib/utils";
import type { PlayerView } from "../types";

type WordMarketCardEventModalProps = {
  view: PlayerView;
  onContinue: () => void;
  onOpenGiftExchange: () => void;
};

export function WordMarketCardEventModal({
  view,
  onContinue,
  onOpenGiftExchange,
}: WordMarketCardEventModalProps) {
  const reveal = view.activeCardReveal;

  useEffect(() => {
    const soundUrl =
      reveal?.kind === "lucky_box"
        ? goldSoundUrl
        : reveal?.kind === "event"
          ? wowSoundUrl
          : null;
    if (!soundUrl) return;
    if (typeof window === "undefined") return;

    prefetchAudioUrls([soundUrl]);
    let cancelled = false;
    void (async () => {
      try {
        const src = await resolveAudioSrc(soundUrl);
        if (cancelled) return;
        const audio = new Audio(src);
        await audio.play();
      } catch {
        // ignore blocked or failed audio playback
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [reveal?.kind, reveal?.title, view.turnNumber]);

  if (!reveal) return null;

  const isMyTurn = view.currentTurn === view.viewerId;

  const accent =
    reveal.kind === "event"
      ? "border-purple-300 bg-purple-50/50"
      : reveal.kind === "lucky_box"
        ? "border-teal-300 bg-teal-50/50"
        : "border-amber-300 bg-amber-50/50";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div
        className={cn(
          "w-full max-w-md overflow-y-auto rounded-3xl border-2 bg-white p-6 text-center shadow-2xl",
          accent,
        )}
      >
        <div className="text-6xl">
          {reveal.emoji === "🪙" ? (
            <img
              src={coinImg}
              alt="coin"
              className="mx-auto h-16 w-16 object-contain"
            />
          ) : (
            reveal.emoji
          )}
        </div>
        <h3 className="mt-3 text-2xl font-black text-slate-800">
          {reveal.title}
        </h3>
        <p className="mt-2 text-sm text-slate-600">{reveal.description}</p>

        {reveal.coinDelta !== 0 && (
          <div
            className={cn(
              "mt-4 inline-flex items-center gap-1.5 rounded-full px-4 py-1 text-2xl font-black",
              reveal.coinDelta > 0
                ? "bg-emerald-100 text-emerald-700"
                : "bg-rose-100 text-rose-700",
            )}
          >
            <span>
              {reveal.coinDelta > 0
                ? `+${reveal.coinDelta} Coins`
                : `${reveal.coinDelta} Coins`}
            </span>
            <img src={coinImg} alt="coin" className="h-4 w-4 object-contain" />
          </div>
        )}

        <div className="mt-5 flex justify-center gap-2">
          {isMyTurn ? (
            reveal.triggersGiftExchange ? (
              <>
                <button
                  type="button"
                  onClick={onContinue}
                  className="cursor-pointer rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Skip Swap
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onContinue();
                    onOpenGiftExchange();
                  }}
                  className="cursor-pointer rounded-xl bg-purple-600 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-purple-700"
                >
                  🤝 Propose Card Swap
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onContinue}
                className="cursor-pointer rounded-xl bg-slate-900 px-6 py-2.5 text-sm font-extrabold text-white hover:bg-slate-800"
              >
                Continue
              </button>
            )
          ) : (
            <p className="text-xs font-semibold text-slate-400">
              Waiting for {view.opponent.name} to continue...
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
