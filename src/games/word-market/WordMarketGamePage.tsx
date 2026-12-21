import { useCallback, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowLeft, BookOpen, Copy, WifiOff } from "lucide-react";
import { useWordMarketSession } from "./useWordMarketSession";
import { WordMarketLobby } from "./components/WordMarketLobby";
import { WordMarketMerchantBar } from "./components/WordMarketMerchantBar";
import { WordMarketBoard } from "./components/WordMarketBoard";
import { WordMarketMerchantBoard } from "./components/WordMarketMerchantBoard";
import { WordMarketShopModal } from "./components/WordMarketShopModal";
import { WordMarketChallengeModal } from "./components/WordMarketChallengeModal";
import { WordMarketCardEventModal } from "./components/WordMarketCardEventModal";
import { WordMarketTradeModal } from "./components/WordMarketTradeModal";
import { WordMarketRulebookModal } from "./components/WordMarketRulebookModal";
import { WordMarketEndScreen } from "./components/WordMarketEndScreen";
import { WordMarketDiceRollOverlay } from "./components/WordMarketDiceRollOverlay";

export default function WordMarketGamePage() {
  const [searchParams] = useSearchParams();
  const initialRoom = searchParams.get("room");

  const session = useWordMarketSession(initialRoom);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [tradeComposerOpen, setTradeComposerOpen] = useState(false);
  const [giftExchangeMode, setGiftExchangeMode] = useState(false);
  const [isRollingDice, setIsRollingDice] = useState(false);

  const handleRollDice = useCallback(() => {
    setIsRollingDice(true);
    session.sendIntent({ type: "ROLL_DICE" });
  }, [session.sendIntent]);

  const handleDiceAnimationFinish = useCallback(() => {
    setIsRollingDice(false);
  }, []);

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
    <div className="min-h-screen bg-gradient-to-b from-amber-50 via-orange-50/60 to-sky-50 pb-12">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-amber-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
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

      <main className="mx-auto max-w-7xl px-3 py-5 sm:px-4">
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
            settings={session.settings}
            onUpdateProfile={session.setMyProfile}
            onUpdateSettings={session.updateHostSettings}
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
          <div className="space-y-4">
            <WordMarketMerchantBar view={session.view} />

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-7">
                <WordMarketBoard
                  view={session.view}
                  onRollDice={handleRollDice}
                  onEndTurn={() => session.sendIntent({ type: "END_TURN" })}
                />
              </div>

              <div className="lg:col-span-5">
                <WordMarketMerchantBoard
                  view={session.view}
                  onClaimMission={(missionId) =>
                    session.sendIntent({ type: "CLAIM_MISSION", missionId })
                  }
                  onOpenTrade={() => {
                    setGiftExchangeMode(false);
                    setTradeComposerOpen(true);
                  }}
                  onOpenRules={() => setRulesOpen(true)}
                  onEndTurn={() => session.sendIntent({ type: "END_TURN" })}
                  onSpeakWord={session.speakWord}
                />
              </div>
            </div>

            {/* Interactive Modals (wait until 5s dice roll overlay finishes) */}
            {!isRollingDice && session.view.phase === "resolve_market" && (
              <WordMarketShopModal
                view={session.view}
                onBuyCard={(cardId) =>
                  session.sendIntent({ type: "BUY_WORD_CARD", cardId })
                }
                onSkip={() => session.sendIntent({ type: "SKIP_MARKET" })}
                onSpeakWord={session.speakWord}
              />
            )}

            {!isRollingDice && session.view.phase === "resolve_challenge" && (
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

            {!isRollingDice && session.view.phase === "resolve_card" && (
              <WordMarketCardEventModal
                view={session.view}
                onContinue={() =>
                  session.sendIntent({ type: "CONFIRM_MODAL" })
                }
                onOpenGiftExchange={() => {
                  setGiftExchangeMode(true);
                  setTradeComposerOpen(true);
                }}
              />
            )}

            <WordMarketDiceRollOverlay
              open={isRollingDice}
              playerName={session.view.me.name}
              playerAvatar={session.view.me.avatar}
              finalRoll={session.view.lastDiceRoll}
              onFinish={handleDiceAnimationFinish}
            />

            <WordMarketTradeModal
              view={session.view}
              openComposer={tradeComposerOpen}
              isGiftExchange={giftExchangeMode}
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

      {/* Same-Device Pass & Play Handoff Overlay (protects secret missions) */}
      {session.isLocalMode &&
        session.localHandoff &&
        session.view &&
        session.view.phase !== "ended" && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 p-4 backdrop-blur-md">
            <div className="w-full max-w-sm rounded-3xl border-2 border-amber-300 bg-white p-6 text-center shadow-2xl">
              <p className="text-xs font-extrabold uppercase tracking-wider text-amber-600">
                Pass the Device
              </p>
              <div className="mt-3 text-6xl">{session.localHandoff.avatar}</div>
              <h3 className="mt-2 text-2xl font-black text-slate-800">
                {session.localHandoff.name}&apos;s Turn!
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Hand the device to {session.localHandoff.name} so their secret
                Mission Cards stay private.
              </p>
              <button
                type="button"
                onClick={session.dismissLocalHandoff}
                className="mt-5 cursor-pointer w-full rounded-2xl bg-emerald-500 px-5 py-3 text-sm font-extrabold text-white shadow-md hover:bg-emerald-600"
              >
                I&apos;m {session.localHandoff.name} — Ready!
              </button>
            </div>
          </div>
        )}
    </div>
  );
}
