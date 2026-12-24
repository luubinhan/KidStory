import { useEffect, useState } from "react";
import { AlertTriangle, ArrowRightLeft, X } from "lucide-react";
import coinImg from "@/src/assets/coin.webp";
import { cn } from "@/src/lib/utils";
import { isTradeableWordCard, WORD_CARD_MAP } from "../data/wordCards";
import type { PlayerView } from "../types";
import { WordCardVisual } from "./WordCardVisual";

type WordMarketTradeModalProps = {
  view: PlayerView;
  openComposer: boolean;
  isGiftExchange: boolean;
  tradeError: string | null;
  onClearTradeError: () => void;
  onCloseComposer: () => void;
  onProposeTrade: (payload: {
    offeredCardIds: string[];
    offeredCoins: number;
    requestedCardIds: string[];
    requestedCoins: number;
    isGiftExchange?: boolean;
  }) => void;
  onRespondTrade: (accept: boolean) => void;
};

function TradeErrorBanner({
  message,
  onDismiss,
}: {
  message: string;
  onDismiss: () => void;
}) {
  return (
    <div
      role="alert"
      className="mb-4 flex items-start gap-2 rounded-2xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-left text-sm font-semibold text-rose-800"
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
      <span className="flex-1">{message}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss trade error"
        className="rounded-md p-0.5 text-rose-500 hover:bg-rose-100 hover:text-rose-700"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export function WordMarketTradeModal({
  view,
  openComposer,
  isGiftExchange,
  tradeError,
  onClearTradeError,
  onCloseComposer,
  onProposeTrade,
  onRespondTrade,
}: WordMarketTradeModalProps) {
  const [offeredCardIds, setOfferedCardIds] = useState<string[]>([]);
  const [requestedCardIds, setRequestedCardIds] = useState<string[]>([]);
  const [offeredCoins, setOfferedCoins] = useState(0);
  const [requestedCoins, setRequestedCoins] = useState(0);

  const pending = view.pendingTrade;

  useEffect(() => {
    if (!openComposer) {
      setOfferedCardIds([]);
      setRequestedCardIds([]);
      setOfferedCoins(0);
      setRequestedCoins(0);
    }
  }, [openComposer]);

  useEffect(() => {
    if (openComposer && pending) {
      onCloseComposer();
    }
  }, [openComposer, pending, onCloseComposer]);

  // Incoming trade modal for the recipient
  if (pending && pending.to === view.viewerId) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
        <div className="w-full overflow-y-auto max-w-md rounded-3xl border-2 border-sky-300 bg-white p-6 shadow-2xl">
          <div className="mb-3 flex items-center gap-2">
            <ArrowRightLeft className="h-5 w-5 text-sky-600" />
            <h3 className="text-lg font-black text-slate-800">
              Trade Offer from {view.opponent.name}
            </h3>
          </div>

          {tradeError && (
            <TradeErrorBanner
              message={tradeError}
              onDismiss={onClearTradeError}
            />
          )}

          <div className="space-y-3 rounded-2xl bg-slate-50 p-4 text-sm">
            <div>
              <p className="text-l font-bold uppercase text-emerald-700">
                You Receive:
              </p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {pending.offeredCardIds.map((id) => {
                  const card = WORD_CARD_MAP[id];
                  return (
                    <span
                      key={id}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2 py-1 text-l font-bold text-emerald-900"
                    >
                      {card && <WordCardVisual card={card} imgClassName="h-4 w-4" />}
                      <span>{card?.word ?? id}</span>
                    </span>
                  );
                })}
                {pending.offeredCoins > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2 py-1 text-l font-bold text-amber-900">
                    +{pending.offeredCoins}
                    <img src={coinImg} alt="coin" className="h-3.5 w-3.5 object-contain" />
                  </span>
                )}
                {pending.offeredCardIds.length === 0 &&
                  pending.offeredCoins === 0 && (
                    <span className="text-l text-slate-400">Nothing</span>
                  )}
              </div>
            </div>

            <div>
              <p className="text-l font-bold uppercase text-rose-700">
                You Give:
              </p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {pending.requestedCardIds.map((id) => {
                  const card = WORD_CARD_MAP[id];
                  return (
                    <span
                      key={id}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-100 px-2 py-1 text-l font-bold text-rose-900"
                    >
                      {card && <WordCardVisual card={card} imgClassName="h-4 w-4" />}
                      <span>{card?.word ?? id}</span>
                    </span>
                  );
                })}
                {pending.requestedCoins > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2 py-1 text-l font-bold text-amber-900">
                    {pending.requestedCoins}
                    <img src={coinImg} alt="coin" className="h-3.5 w-3.5 object-contain" />
                  </span>
                )}
                {pending.requestedCardIds.length === 0 &&
                  pending.requestedCoins === 0 && (
                    <span className="text-l text-slate-400">Nothing</span>
                  )}
              </div>
            </div>
          </div>

          <div className="mt-5 flex gap-2.5">
            <button
              type="button"
              onClick={() => onRespondTrade(false)}
              className="flex-1 rounded-xl border border-slate-300 bg-white py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50"
            >
              Decline
            </button>
            <button
              type="button"
              onClick={() => onRespondTrade(true)}
              className="flex-1 rounded-xl bg-emerald-500 py-2.5 text-sm font-extrabold text-white hover:bg-emerald-600"
            >
              Accept Trade
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Waiting banner for proposer
  if (pending && pending.from === view.viewerId) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
        <div className="w-full max-w-sm rounded-3xl border-2 border-sky-200 bg-white p-6 text-center shadow-xl">
          <div className="text-4xl animate-bounce">🤝</div>
          <h3 className="mt-2 text-lg font-black text-slate-800">
            Trade Offer Sent!
          </h3>
          <p className="mt-1 text-l text-slate-500">
            Waiting for {view.opponent.name} to accept or decline...
          </p>
          {tradeError && (
            <div className="mt-4">
              <TradeErrorBanner
                message={tradeError}
                onDismiss={onClearTradeError}
              />
            </div>
          )}
        </div>
      </div>
    );
  }

  if (!openComposer) {
    if (!tradeError) return null;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
        <div className="w-full max-w-md rounded-3xl border-2 border-rose-300 bg-white p-6 shadow-2xl">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-rose-600" />
              <h3 className="text-lg font-black text-slate-800">
                Trade Error
              </h3>
            </div>
            <button
              type="button"
              onClick={onClearTradeError}
              aria-label="Close trade error"
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <p className="rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-semibold text-rose-800">
            {tradeError}
          </p>
          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={onClearTradeError}
              className="rounded-xl bg-rose-600 px-5 py-2 text-sm font-extrabold text-white hover:bg-rose-700"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    );
  }

  const myTradeableCardIds = view.me.wordCardIds.filter(isTradeableWordCard);
  const opponentTradeableCardIds =
    view.opponent.wordCardIds.filter(isTradeableWordCard);

  const toggleId = (list: string[], id: string, max?: number) => {
    if (list.includes(id)) return list.filter((x) => x !== id);
    if (max && list.length >= max) return [...list.slice(0, max - 1), id];
    return [...list, id];
  };

  const canSubmit =
    offeredCardIds.length > 0 ||
    offeredCoins > 0 ||
    requestedCardIds.length > 0 ||
    requestedCoins > 0;

  const handleCloseComposer = () => {
    onClearTradeError();
    onCloseComposer();
  };

  const handleSend = () => {
    onProposeTrade({
      offeredCardIds,
      offeredCoins: isGiftExchange ? 0 : offeredCoins,
      requestedCardIds,
      requestedCoins: isGiftExchange ? 0 : requestedCoins,
      isGiftExchange,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border-2 border-sky-200 bg-white p-5 shadow-2xl sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-black text-slate-800">
            🤝 {isGiftExchange ? "Gift Exchange (1-for-1 Swap)" : "Propose a Trade"}
          </h3>
          <button
            type="button"
            onClick={handleCloseComposer}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {tradeError && (
          <TradeErrorBanner
            message={tradeError}
            onDismiss={onClearTradeError}
          />
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          {/* Your Offer */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-l font-extrabold uppercase text-slate-600">
              You Offer
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {myTradeableCardIds.length === 0 ? (
                <span className="text-l text-slate-400">No Word Cards</span>
              ) : (
                myTradeableCardIds.map((id, idx) => {
                  const card = WORD_CARD_MAP[id];
                  const selected = offeredCardIds.includes(id);
                  return (
                    <button
                      key={`${id}-${idx}`}
                      type="button"
                      onClick={() =>
                        setOfferedCardIds((prev) =>
                          toggleId(prev, id, isGiftExchange ? 1 : undefined),
                        )
                      }
                      className={cn(
                        "inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-l font-bold transition",
                        selected
                          ? "border-sky-500 bg-sky-500 text-white"
                          : "border-slate-200 bg-white text-slate-700",
                      )}
                    >
                      {card && <WordCardVisual card={card} imgClassName="h-4 w-4" />}
                      <span>{card?.word}</span>
                    </button>
                  );
                })
              )}
            </div>

            {!isGiftExchange && (
              <div className="mt-3 flex items-center justify-between text-l font-bold text-slate-600">
                <span>Coins (max {view.me.coins}):</span>
                <input
                  type="number"
                  min={0}
                  max={view.me.coins}
                  value={offeredCoins}
                  onChange={(e) =>
                    setOfferedCoins(
                      Math.min(
                        view.me.coins,
                        Math.max(0, Number(e.target.value) || 0),
                      ),
                    )
                  }
                  className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-center font-bold"
                />
              </div>
            )}
          </div>

          {/* You Request */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-l font-extrabold uppercase text-slate-600">
              You Request from {view.opponent.name}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {opponentTradeableCardIds.length === 0 ? (
                <span className="text-l text-slate-400">No Word Cards</span>
              ) : (
                opponentTradeableCardIds.map((id, idx) => {
                  const card = WORD_CARD_MAP[id];
                  const selected = requestedCardIds.includes(id);
                  return (
                    <button
                      key={`${id}-${idx}`}
                      type="button"
                      onClick={() =>
                        setRequestedCardIds((prev) =>
                          toggleId(prev, id, isGiftExchange ? 1 : undefined),
                        )
                      }
                      className={cn(
                        "inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-l font-bold transition",
                        selected
                          ? "border-emerald-500 bg-emerald-500 text-white"
                          : "border-slate-200 bg-white text-slate-700",
                      )}
                    >
                      {card && <WordCardVisual card={card} imgClassName="h-4 w-4" />}
                      <span>{card?.word}</span>
                    </button>
                  );
                })
              )}
            </div>

            {!isGiftExchange && (
              <div className="mt-3 flex items-center justify-between text-l font-bold text-slate-600">
                <span>Coins (max {view.opponent.coins}):</span>
                <input
                  type="number"
                  min={0}
                  max={view.opponent.coins}
                  value={requestedCoins}
                  onChange={(e) =>
                    setRequestedCoins(
                      Math.min(
                        view.opponent.coins,
                        Math.max(0, Number(e.target.value) || 0),
                      ),
                    )
                  }
                  className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-center font-bold"
                />
              </div>
            )}
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={handleCloseComposer}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-l font-bold text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canSubmit}
            onClick={handleSend}
            className={cn(
              "rounded-xl px-5 py-2 text-l font-extrabold text-white shadow-sm",
              canSubmit
                ? "bg-sky-500 hover:bg-sky-600"
                : "cursor-not-allowed bg-slate-300",
            )}
          >
            Send Trade Offer
          </button>
        </div>
      </div>
    </div>
  );
}
