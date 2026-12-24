import { useCallback, useEffect, useState } from "react";
import { Link, useBlocker, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowLeft, BookOpen, Copy, WifiOff } from "lucide-react";
import { useWordMarketSession } from "./useWordMarketSession";
import { useWordMarketPawnAnimation } from "./useWordMarketPawnAnimation";
import { WordMarketLobby } from "./components/WordMarketLobby";
import { WordMarketMerchantBar } from "./components/WordMarketMerchantBar";
import { WordMarketBoard } from "./components/WordMarketBoard";
import { WordMarketMerchantBoard } from "./components/WordMarketMerchantBoard";
import { WordMarketShopModal } from "./components/WordMarketShopModal";
import { WordMarketChallengeModal } from "./components/WordMarketChallengeModal";
import { WordMarketCardEventModal } from "./components/WordMarketCardEventModal";
import { WordMarketTradeModal } from "./components/WordMarketTradeModal";
import { WordMarketRulebookModal } from "./components/WordMarketRulebookModal";
import { WordMarketErrorModal } from "./components/WordMarketErrorModal";
import { WordMarketEndScreen } from "./components/WordMarketEndScreen";
import { WordMarketDiceRollOverlay } from "./components/WordMarketDiceRollOverlay";

const LEAVE_CONFIRM_MESSAGE =
  "Are you sure you want to leave Word Market? Your current game session may be lost.";

export default function WordMarketGamePage() {
  const [searchParams] = useSearchParams();
  const initialRoom = searchParams.get("room");

  const session = useWordMarketSession(initialRoom);
  const pawnAnim = useWordMarketPawnAnimation(session.view);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [tradeComposerOpen, setTradeComposerOpen] = useState(false);
  const [giftExchangeMode, setGiftExchangeMode] = useState(false);

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      currentLocation.pathname !== nextLocation.pathname,
  );

  useEffect(() => {
    if (blocker.state !== "blocked") return;

    if (window.confirm(LEAVE_CONFIRM_MESSAGE)) {
      blocker.proceed();
    } else {
      blocker.reset();
    }
  }, [blocker]);

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, []);

  const handleRollDice = useCallback(() => {
    pawnAnim.startDiceRoll();
    session.sendIntent({ type: "ROLL_DICE" });
  }, [pawnAnim.startDiceRoll, session.sendIntent]);

  const handleCopyRoom = async () => {
    if (!session.roomCode) return;
    try {
      await navigator.clipboard.writeText(session.roomCode);
      toast.success(`Copied room code ${session.roomCode}`);
    } catch {
      toast.error("Could not copy room code.");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50 via-orange-50/60 to-sky-50 pb-6">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-amber-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2">
          <div className="flex items-center gap-3">
            <Link
              to="/games-v2"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-xs hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Games
            </Link>
            <span className="text-base font-black text-amber-900">
              🏪 Word Market
            </span>
          </div>

          <div className="flex items-center gap-2">
            {session.isLocalMode && session.view && (
              <span className="rounded-xl bg-emerald-100 px-3 py-1.5 text-xs font-extrabold text-emerald-800">
                📱 Same Device
              </span>
            )}
            {!session.isLocalMode && session.roomCode && session.role && (
              <button
                type="button"
                onClick={handleCopyRoom}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-100 px-3 py-1.5 font-mono text-xs font-black text-amber-900 hover:bg-amber-200"
                title="Click to copy Room Code"
              >
                {session.roomCode}
                <Copy className="h-3 w-3" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setRulesOpen(true)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Rules
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-3 py-3 sm:px-4">
        {/* Opponent Disconnect Banner */}
        {session.status === "opponent_disconnected" && session.view && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-rose-300 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-800">
            <span className="inline-flex items-center gap-2">
              <WifiOff className="h-4 w-4" />
              {session.role === "host"
                ? `Opponent disconnected. They can rejoin with code ${session.roomCode}.`
                : "Lost connection to Host."}
            </span>
            <button
              type="button"
              onClick={session.leaveRoom}
              className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-rose-700"
            >
              Leave Room
            </button>
          </div>
        )}

        {/* Phase 1: Lobby */}
        {!session.view && (
          <WordMarketLobby
            role={session.role}
            status={session.status}
            errorMessage={session.errorMessage}
            roomCode={session.roomCode}
            myProfile={session.myProfile}
            opponentProfile={session.opponentProfile}
            onUpdateProfile={session.setMyProfile}
            onCreateRoom={session.createRoom}
            onJoinRoom={session.joinRoom}
            onStartLocalGame={session.startLocalGame}
            onStartGame={session.startGame}
            onLeaveRoom={session.leaveRoom}
          />
        )}

        {/* Phase 2: Ended */}
        {session.view && session.view.phase === "ended" && (
          <WordMarketEndScreen
            view={session.view}
            role={session.role}
            onRematch={session.startGame}
            onLeaveRoom={session.leaveRoom}
          />
        )}

        {/* Phase 3: Active Board & Merchant Dashboard */}
        {session.view && session.view.phase !== "ended" && (
          <div className="space-y-3">
            <WordMarketMerchantBar view={session.view} />

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-8">
                <WordMarketBoard
                  view={session.view}
                  mePosition={pawnAnim.displayedPositions[session.view.me.id]}
                  opponentPosition={
                    pawnAnim.displayedPositions[session.view.opponent.id]
                  }
                  isMoving={pawnAnim.isMovingPawn}
                  onRollDice={handleRollDice}
                  onEndTurn={() => session.sendIntent({ type: "END_TURN" })}
                />
              </div>

              <div className="lg:col-span-4">
                <WordMarketMerchantBoard
                  view={session.view}
                  onClaimMission={(missionId) =>
                    session.sendIntent({ type: "CLAIM_MISSION", missionId })
                  }
                  onOpenTrade={() => {
                    session.clearTradeError();
                    setGiftExchangeMode(false);
                    setTradeComposerOpen(true);
                  }}
                  onOpenRules={() => setRulesOpen(true)}
                  onEndTurn={() => session.sendIntent({ type: "END_TURN" })}
                  onSpeakWord={session.speakWord}
                />
              </div>
            </div>

            {/* Interactive Modals (wait until dice roll & step-by-step pawn move + 1s pause finish) */}
            {!pawnAnim.isModalBlocked &&
              session.view.phase === "resolve_market" && (
                <WordMarketShopModal
                  view={session.view}
                  onBuyCard={(cardId) =>
                    session.sendIntent({ type: "BUY_WORD_CARD", cardId })
                  }
                  onSkip={() => session.sendIntent({ type: "SKIP_MARKET" })}
                  onEndTurn={() =>
                    session.sendIntent({ type: "SKIP_MARKET", endTurn: true })
                  }
                  onSpeakWord={session.speakWord}
                />
              )}

            {!pawnAnim.isModalBlocked &&
              session.view.phase === "resolve_challenge" && (
                <WordMarketChallengeModal
                  view={session.view}
                  onSubmitAnswer={(answer) =>
                    session.sendIntent({ type: "SUBMIT_CHALLENGE", answer })
                  }
                  onContinue={() =>
                    session.sendIntent({ type: "CONFIRM_MODAL" })
                  }
                  onSpeakWord={session.speakWord}
                />
              )}

            {!pawnAnim.isModalBlocked &&
              session.view.phase === "resolve_card" && (
                <WordMarketCardEventModal
                  view={session.view}
                  onContinue={() =>
                    session.sendIntent({ type: "CONFIRM_MODAL" })
                  }
                  onOpenGiftExchange={() => {
                    session.clearTradeError();
                    setGiftExchangeMode(true);
                    setTradeComposerOpen(true);
                  }}
                />
              )}

            <WordMarketDiceRollOverlay
              open={pawnAnim.isRollingDice}
              playerName={session.view.me.name}
              playerAvatar={session.view.me.avatar}
              finalRoll={session.view.lastDiceRoll}
              onFinish={pawnAnim.finishDiceRoll}
            />

            <WordMarketTradeModal
              view={session.view}
              openComposer={tradeComposerOpen}
              isGiftExchange={giftExchangeMode}
              tradeError={session.tradeError}
              onClearTradeError={session.clearTradeError}
              onCloseComposer={() => {
                setTradeComposerOpen(false);
                setGiftExchangeMode(false);
              }}
              onProposeTrade={(payload) =>
                session.sendIntent({ type: "PROPOSE_TRADE", ...payload })
              }
              onRespondTrade={(accept) =>
                session.sendIntent({ type: "RESPOND_TRADE", accept })
              }
            />
          </div>
        )}
      </main>

      <WordMarketRulebookModal
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
      />

      <WordMarketErrorModal
        error={session.onlineError}
        onClose={session.clearOnlineError}
      />
    </div>
  );
}
