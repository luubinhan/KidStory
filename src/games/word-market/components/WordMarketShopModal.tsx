import { useEffect } from "react";
import { ArrowRight, Volume2 } from "lucide-react";
import coinImg from "@/src/assets/coin.webp";
import { cn } from "@/src/lib/utils";
import { CATEGORY_META } from "../data/boardSpaces";
import { WORD_CARD_MAP } from "../data/wordCards";
import { getEffectiveCardPrice } from "../lib/engine";
import type { PlayerView } from "../types";
import { WordCardVisual } from "./WordCardVisual";

type WordMarketShopModalProps = {
  view: PlayerView;
  onBuyCard: (cardId: string) => void;
  onSkip: () => void;
  onEndTurn: () => void;
  onSpeakWord: (word: string) => void;
};

export function WordMarketShopModal({
  view,
  onBuyCard,
  onSkip,
  onEndTurn,
  onSpeakWord,
}: WordMarketShopModalProps) {
  const offer = view.activeMarket;
  const isOpen = Boolean(offer);

  useEffect(() => {
    if (!isOpen) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [isOpen]);

  if (!offer) return null;

  const isMyTurn = view.currentTurn === view.viewerId;
  const meta = CATEGORY_META[offer.category];
  const isPeopleCategory = offer.category === "people";
  const actionVerb = isPeopleCategory ? "Call" : "Buy";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border-2 border-amber-200 bg-white p-5 shadow-2xl sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-3xl">{meta.emoji}</span>
            <div>
              <h3 className={cn("text-xl font-black", meta.textClass)}>
                {meta.name}
              </h3>
              <p className="text-xs text-slate-500">
                {isMyTurn
                  ? offer.blockedByClosed
                    ? "This shop is closed right now!"
                    : ""
                  : `${view.opponent.name} is shopping at ${meta.name}...`}
              </p>
            </div>
          </div>
          {isMyTurn && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-sm font-black text-amber-800">
              <img src={coinImg} alt="coin" className="h-4 w-4 object-contain" />
              {view.me.coins}
            </span>
          )}
        </div>

        {offer.blockedByClosed ? (
          <div className="rounded-2xl border-2 border-dashed border-purple-300 bg-purple-50 p-6 text-center">
            <div className="text-4xl">🚪</div>
            <p className="mt-2 text-base font-extrabold text-purple-900">
              Market Closed!
            </p>
            <p className="mt-1 text-xs text-purple-700">
              Because of the Market Closed event, you skip this purchase
              opportunity.
            </p>
            {isMyTurn && (
              <button
                type="button"
                onClick={onSkip}
                className="mt-4 rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-purple-700"
              >
                Continue
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {offer.drawnCardIds.map((cardId) => {
                const card = WORD_CARD_MAP[cardId];
                if (!card) return null;
                const effectivePrice = isMyTurn
                  ? getEffectiveCardPrice(card.price, view.me.buffs)
                  : card.price;
                const canAfford = isMyTurn && view.me.coins >= effectivePrice;
                const alreadyOwned = view.me.wordCardIds.includes(card.id);

                return (
                  <div
                    key={card.id}
                    className={cn(
                      "flex flex-col justify-between rounded-2xl border-2 p-3.5 text-center transition",
                      meta.bgClass,
                      meta.borderClass,
                    )}
                  >
                    <div>

                      <div className="my-2 flex h-24 items-center justify-center">
                        <WordCardVisual
                          card={card}
                          imgClassName="h-24 w-24 rounded-4xl"
                          emojiClassName="text-8xl"
                        />
                      </div>
                      <div className="text-base font-black tracking-wide text-slate-900">
                        {card.word} <button
                          type="button"
                          onClick={() => onSpeakWord(card.word)}
                          className="cursor-pointer rounded-full bg-white/80 p-1 text-slate-600 hover:bg-white"
                          title="Listen"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      {alreadyOwned && isMyTurn && (
                        <div className="mt-1 inline-block rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-bold text-slate-500">
                          Already owned
                        </div>
                      )}
                    </div>

                    {isMyTurn && (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyCard(card.id)}
                        className={cn(
                          "mt-3 cursor-pointer inline-flex w-full items-center justify-center gap-1 rounded-xl px-3 py-2 text-l font-extrabold shadow-xs transition",
                          canAfford
                            ? "bg-emerald-500 text-white hover:bg-emerald-600"
                            : "cursor-not-allowed bg-slate-200 text-slate-400",
                        )}
                      >
                        {effectivePrice === 0 ? (
                          `${actionVerb} FREE! 🏷️`
                        ) : (
                          <>
                            <span>
                              {actionVerb} • {effectivePrice}
                            </span>
                            <img src={coinImg} alt="coin" className="h-3.5 w-3.5 object-contain" />
                          </>
                        )}
                        {effectivePrice !== card.price && (
                          <span className="ml-1 line-through opacity-75">
                            {card.price}
                          </span>
                        )}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {isMyTurn && (
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={onSkip}
                  className="flex-1 cursor-pointer rounded-xl border border-slate-300 bg-white px-4 py-2 text-l font-bold text-slate-600 hover:bg-slate-50"
                >
                  {isPeopleCategory ? "Skip Calling" : "Skip Buying"}
                </button>
                <button
                  type="button"
                  onClick={onEndTurn}
                  className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2 text-l font-extrabold text-white shadow-xs transition hover:from-emerald-600 hover:to-teal-600"
                >
                  End turn
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
