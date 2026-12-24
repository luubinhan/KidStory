import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { playCelebrationSound } from "@/src/lib/gameCelebrationSound";
import type {
  AuthoritativeGameState,
  GameIntent,
  PeerMessage,
  PlayerId,
  PlayerView,
} from "./types";
import {
  createInitialGameState,
  getTradeIntentError,
  reduceWordMarket,
} from "./lib/engine";
import {
  buildOnlineErrorDetails,
  createGuestTransport,
  createHostTransport,
  type GuestTransport,
  type HostTransport,
  type OnlineErrorDetails,
} from "./lib/peerTransport";
import { generateRoomCode, normalizeRoomCode } from "./lib/roomCode";
import { sanitizeView } from "./lib/sanitizeView";

export type ConnectionStatus =
  | "idle"
  | "creating"
  | "waiting_guest"
  | "joining"
  | "connected"
  | "opponent_disconnected"
  | "error";

export type MerchantProfile = {
  name: string;
  avatar: string;
};

export const AVATAR_CHOICES = ["🦊", "🐰", "🐼", "🦁", "🐸", "🐱"] as const;

export function speakEnglishWord(text: string): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text.toLowerCase());
    utterance.lang = "en-US";
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  } catch {
    // ignore unsupported speech synthesis
  }
}

export function useWordMarketSession(initialRoomFromUrl: string | null) {
  const [role, setRole] = useState<PlayerId | null>(null);
  const [isLocalMode, setIsLocalMode] = useState(false);
  const [status, setStatus] = useState<ConnectionStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [tradeError, setTradeError] = useState<string | null>(null);
  const [onlineError, setOnlineError] = useState<OnlineErrorDetails | null>(
    null,
  );
  const [roomCode, setRoomCode] = useState<string>(
    initialRoomFromUrl ? normalizeRoomCode(initialRoomFromUrl) : "",
  );

  const [myProfile, setMyProfile] = useState<MerchantProfile>({
    name: "Jumi",
    avatar: "🦊",
  });
  const [opponentProfile, setOpponentProfile] = useState<MerchantProfile | null>(
    null,
  );

  const [view, setView] = useState<PlayerView | null>(null);
  const [authState, setAuthState] = useState<AuthoritativeGameState | null>(
    null,
  );

  const hostTransportRef = useRef<HostTransport | null>(null);
  const guestTransportRef = useRef<GuestTransport | null>(null);
  const authStateRef = useRef<AuthoritativeGameState | null>(authState);
  const myProfileRef = useRef(myProfile);
  const opponentProfileRef = useRef(opponentProfile);
  const isLocalModeRef = useRef(isLocalMode);

  authStateRef.current = authState;
  myProfileRef.current = myProfile;
  opponentProfileRef.current = opponentProfile;
  isLocalModeRef.current = isLocalMode;

  const cleanupTransports = useCallback(() => {
    hostTransportRef.current?.destroy();
    hostTransportRef.current = null;
    guestTransportRef.current?.destroy();
    guestTransportRef.current = null;
  }, []);

  const clearOnlineError = useCallback(() => {
    setOnlineError(null);
  }, []);

  const clearTradeError = useCallback(() => {
    setTradeError(null);
  }, []);

  const reportOnlineError = useCallback((details: OnlineErrorDetails) => {
    console.error("[WordMarket Online Error]", details);
    setErrorMessage(details.summary);
    setOnlineError(details);
  }, []);

  useEffect(() => {
    return () => {
      cleanupTransports();
    };
  }, [cleanupTransports]);

  const broadcastState = useCallback(
    (nextState: AuthoritativeGameState): boolean => {
      authStateRef.current = nextState;
      setAuthState(nextState);
      if (isLocalModeRef.current) {
        const viewerId: PlayerId = nextState.pendingTrade
          ? nextState.pendingTrade.to
          : nextState.currentTurn;
        setView(sanitizeView(nextState, viewerId));
        return true;
      }
      const hostView = sanitizeView(nextState, "host");
      const guestView = sanitizeView(nextState, "guest");
      setView(hostView);
      return Boolean(
        hostTransportRef.current?.sendToGuest({ type: "VIEW", view: guestView }),
      );
    },
    [],
  );

  const handleHostIncoming = useCallback(
    (msg: PeerMessage) => {
      if (msg.type === "HELLO") {
        const guestProf = {
          name: msg.name.trim() || "Merchant 2",
          avatar: msg.avatar || "🐰",
        };
        setOpponentProfile(guestProf);
        setStatus("connected");
        toast.success(`${guestProf.avatar} ${guestProf.name} joined the market!`);

        // If a game is already in progress (rejoin), push current sanitized view
        if (authStateRef.current) {
          hostTransportRef.current?.sendToGuest({
            type: "VIEW",
            view: sanitizeView(authStateRef.current, "guest"),
          });
        } else {
          hostTransportRef.current?.sendToGuest({
            type: "LOBBY_STATE",
            hostName: myProfileRef.current.name.trim() || "Merchant 1",
            hostAvatar: myProfileRef.current.avatar,
          });
        }
        return;
      }

      if (msg.type === "INTENT" && authStateRef.current) {
        const current = authStateRef.current;
        if (
          msg.intent.type === "PROPOSE_TRADE" ||
          msg.intent.type === "RESPOND_TRADE"
        ) {
          const tradeErr = getTradeIntentError(current, "guest", msg.intent);
          const next = reduceWordMarket(current, "guest", msg.intent);
          if (tradeErr) {
            if (next !== current) {
              broadcastState(next);
              setTradeError(tradeErr);
            }
            hostTransportRef.current?.sendToGuest({
              type: "TRADE_ERROR",
              message: tradeErr,
            });
            return;
          }
          if (next === current) {
            hostTransportRef.current?.sendToGuest({
              type: "TRADE_ERROR",
              message: "Trade could not be completed. Please try again.",
            });
            return;
          }
          setTradeError(null);
          const sent = broadcastState(next);
          if (!sent) {
            setTradeError(
              "Trade was processed, but failed to sync to your opponent. Please check the connection.",
            );
          }
          return;
        }

        const next = reduceWordMarket(current, "guest", msg.intent);
        if (next !== current) {
          broadcastState(next);
          if (next.phase === "ended" || msg.intent.type === "CLAIM_MISSION") {
            playCelebrationSound();
          }
        }
      }
    },
    [broadcastState],
  );

  const handleGuestIncoming = useCallback((msg: PeerMessage) => {
    if (msg.type === "LOBBY_STATE") {
      setOpponentProfile({ name: msg.hostName, avatar: msg.hostAvatar });
      setStatus("connected");
      return;
    }
    if (msg.type === "VIEW") {
      setView((prev) => {
        if (prev?.phase !== "ended" && msg.view.phase === "ended") {
          playCelebrationSound();
        }
        if (
          msg.view.pendingTrade &&
          prev?.pendingTrade?.id !== msg.view.pendingTrade.id
        ) {
          setTradeError(null);
        }
        return msg.view;
      });
      setStatus("connected");
      return;
    }
    if (msg.type === "TRADE_ERROR") {
      setTradeError(msg.message);
      return;
    }
    if (msg.type === "ERROR") {
      reportOnlineError(
        buildOnlineErrorDetails({
          title: "Online Room Error",
          summary: msg.message,
          action: "connection",
          roomCode: roomCode || undefined,
          errorType: "remote-error",
        }),
      );
    }
  }, [reportOnlineError, roomCode]);

  const createRoom = useCallback(
    (profile: MerchantProfile) => {
      cleanupTransports();
      isLocalModeRef.current = false;
      setIsLocalMode(false);
      const cleanedProfile = {
        name: profile.name.trim() || "Merchant 1",
        avatar: profile.avatar,
      };
      setMyProfile(cleanedProfile);
      setOpponentProfile(null);
      setAuthState(null);
      authStateRef.current = null;
      setView(null);
      setErrorMessage(null);
      setTradeError(null);
      setOnlineError(null);
      setRole("host");
      setStatus("creating");

      const code = generateRoomCode(6);
      setRoomCode(code);

      hostTransportRef.current = createHostTransport(code, {
        onReady: () => {
          setStatus("waiting_guest");
        },
        onGuestConnected: () => {
          hostTransportRef.current?.sendToGuest({
            type: "LOBBY_STATE",
            hostName: cleanedProfile.name,
            hostAvatar: cleanedProfile.avatar,
          });
        },
        onGuestDisconnected: () => {
          setStatus("opponent_disconnected");
          toast.error("Opponent disconnected. Waiting for them to rejoin...");
        },
        onMessage: handleHostIncoming,
        onError: (details) => {
          cleanupTransports();
          setStatus("error");
          reportOnlineError(details);
        },
      });
    },
    [cleanupTransports, handleHostIncoming, reportOnlineError],
  );

  const joinRoom = useCallback(
    (codeInput: string, profile: MerchantProfile) => {
      const normalized = normalizeRoomCode(codeInput);
      if (normalized.length < 4) {
        reportOnlineError(
          buildOnlineErrorDetails({
            title: "Cannot Join Room",
            summary: "Please enter a valid room code (at least 4 characters).",
            action: "join_room",
            roomCode: normalized || codeInput.trim() || undefined,
            errorType: "invalid-room-code",
          }),
        );
        return;
      }

      cleanupTransports();
      isLocalModeRef.current = false;
      setIsLocalMode(false);
      const cleanedProfile = {
        name: profile.name.trim() || "Merchant 2",
        avatar: profile.avatar,
      };
      setMyProfile(cleanedProfile);
      setRoomCode(normalized);
      setOpponentProfile(null);
      setAuthState(null);
      authStateRef.current = null;
      setView(null);
      setErrorMessage(null);
      setTradeError(null);
      setOnlineError(null);
      setRole("guest");
      setStatus("joining");

      guestTransportRef.current = createGuestTransport(normalized, {
        onConnected: () => {
          setStatus("connected");
          guestTransportRef.current?.sendToHost({
            type: "HELLO",
            name: cleanedProfile.name,
            avatar: cleanedProfile.avatar,
          });
        },
        onDisconnected: () => {
          setStatus("opponent_disconnected");
          toast.error("Disconnected from Host.");
        },
        onMessage: handleGuestIncoming,
        onError: (details) => {
          cleanupTransports();
          setStatus("error");
          reportOnlineError(details);
        },
      });
    },
    [cleanupTransports, handleGuestIncoming, reportOnlineError],
  );

  const startLocalGame = useCallback(
    (
      player1: MerchantProfile,
      player2: MerchantProfile,
    ) => {
      cleanupTransports();
      const p1 = {
        name: player1.name.trim() || "Player 1",
        avatar: player1.avatar || "🦊",
      };
      const p2 = {
        name: player2.name.trim() || "Player 2",
        avatar: player2.avatar || "🐰",
      };

      isLocalModeRef.current = true;
      setIsLocalMode(true);
      setRole("host");
      setStatus("connected");
      setErrorMessage(null);
      setTradeError(null);
      setOnlineError(null);
      setRoomCode("");
      setMyProfile(p1);
      setOpponentProfile(p2);

      const initial = createInitialGameState({
        hostName: p1.name,
        hostAvatar: p1.avatar,
        guestName: p2.name,
        guestAvatar: p2.avatar,
      });
      authStateRef.current = initial;
      setAuthState(initial);
      setView(sanitizeView(initial, initial.currentTurn));
    },
    [cleanupTransports],
  );

  const startGame = useCallback(() => {
    if (isLocalModeRef.current && opponentProfileRef.current) {
      startLocalGame(
        myProfileRef.current,
        opponentProfileRef.current,
      );
      return;
    }
    if (role !== "host") {
      reportOnlineError(
        buildOnlineErrorDetails({
          title: "Cannot Start Online Game",
          summary: "Only the room host can start the online room game.",
          action: "start_game",
          roomCode: roomCode || undefined,
          errorType: "not-host",
        }),
      );
      return;
    }
    if (!opponentProfileRef.current) {
      reportOnlineError(
        buildOnlineErrorDetails({
          title: "Cannot Start Online Game",
          summary: "Player 2 has not joined the room yet.",
          action: "start_game",
          roomCode: roomCode || undefined,
          errorType: "opponent-missing",
        }),
      );
      return;
    }
    if (!hostTransportRef.current || !hostTransportRef.current.isConnected()) {
      reportOnlineError(
        buildOnlineErrorDetails({
          title: "Cannot Start Online Game",
          summary:
            "PeerJS connection to Player 2 is not open. Please wait for them to reconnect or create a new room.",
          action: "start_game",
          roomCode: roomCode || undefined,
          errorType: "connection-not-open",
        }),
      );
      return;
    }

    try {
      const initial = createInitialGameState({
        hostName: myProfileRef.current.name.trim() || "Merchant 1",
        hostAvatar: myProfileRef.current.avatar,
        guestName: opponentProfileRef.current.name,
        guestAvatar: opponentProfileRef.current.avatar,
      });
      const sent = broadcastState(initial);
      if (!sent) {
        reportOnlineError(
          buildOnlineErrorDetails({
            title: "Failed to Start Online Game",
            summary:
              "Could not send the initial game state to Player 2 over PeerJS.",
            action: "start_game",
            roomCode: roomCode || undefined,
            errorType: "start-sync-failed",
          }),
        );
      }
    } catch (err) {
      reportOnlineError(
        buildOnlineErrorDetails({
          title: "Failed to Start Online Game",
          summary:
            "An unexpected error occurred while starting the online room game.",
          action: "start_game",
          roomCode: roomCode || undefined,
          err,
          errorType: "start-game-exception",
        }),
      );
    }
  }, [broadcastState, reportOnlineError, role, roomCode, startLocalGame]);

  const sendIntent = useCallback(
    (intent: GameIntent) => {
      const isTradeIntent =
        intent.type === "PROPOSE_TRADE" || intent.type === "RESPOND_TRADE";
      if (isTradeIntent) {
        setTradeError(null);
      }

      if (isLocalModeRef.current) {
        const current = authStateRef.current;
        if (!current) {
          const msg = "Game session reset. Please start a new game.";
          if (isTradeIntent) setTradeError(msg);
          toast.error(msg);
          return;
        }
        const actorId: PlayerId =
          intent.type === "RESPOND_TRADE" && current.pendingTrade
            ? current.pendingTrade.to
            : current.currentTurn;
        if (isTradeIntent) {
          const tradeErr = getTradeIntentError(current, actorId, intent);
          const next = reduceWordMarket(current, actorId, intent);
          if (tradeErr) {
            if (next !== current) broadcastState(next);
            setTradeError(tradeErr);
            return;
          }
          if (next === current) {
            setTradeError("Trade could not be completed. Please try again.");
            return;
          }
          broadcastState(next);
          return;
        }
        const next = reduceWordMarket(current, actorId, intent);
        if (next !== current) {
          broadcastState(next);
          if (next.phase === "ended" || intent.type === "CLAIM_MISSION") {
            playCelebrationSound();
          }
        }
        return;
      }

      if (role === "host") {
        const current = authStateRef.current;
        if (!current) {
          const msg = "Game session reset. Please start a new game.";
          if (isTradeIntent) setTradeError(msg);
          toast.error(msg);
          return;
        }
        if (isTradeIntent) {
          const tradeErr = getTradeIntentError(current, "host", intent);
          const next = reduceWordMarket(current, "host", intent);
          if (tradeErr) {
            if (next !== current) broadcastState(next);
            setTradeError(tradeErr);
            return;
          }
          if (next === current) {
            setTradeError("Trade could not be completed. Please try again.");
            return;
          }
          const sent = broadcastState(next);
          if (!sent) {
            setTradeError(
              "Trade was processed, but failed to sync to your opponent (connection not open).",
            );
          }
          return;
        }
        const next = reduceWordMarket(current, "host", intent);
        if (next !== current) {
          broadcastState(next);
          if (next.phase === "ended" || intent.type === "CLAIM_MISSION") {
            playCelebrationSound();
          }
        }
      } else if (role === "guest") {
        if (!guestTransportRef.current || !guestTransportRef.current.isConnected()) {
          if (isTradeIntent) {
            setTradeError(
              "Disconnected from Host. Unable to send your trade action.",
            );
          }
          reportOnlineError(
            buildOnlineErrorDetails({
              title: "Connection Lost",
              summary:
                "Disconnected from Host. Unable to send your action over PeerJS.",
              action: "connection",
              roomCode: roomCode || undefined,
              errorType: "connection-not-open",
            }),
          );
          return;
        }
        const sent = guestTransportRef.current.sendToHost({
          type: "INTENT",
          intent,
        });
        if (!sent && isTradeIntent) {
          setTradeError(
            "Failed to send trade action to Host. Please check your connection and try again.",
          );
        }
      }
    },
    [broadcastState, reportOnlineError, role, roomCode],
  );

  const leaveRoom = useCallback(() => {
    cleanupTransports();
    isLocalModeRef.current = false;
    setIsLocalMode(false);
    setRole(null);
    setStatus("idle");
    setErrorMessage(null);
    setTradeError(null);
    setOnlineError(null);
    setOpponentProfile(null);
    setAuthState(null);
    authStateRef.current = null;
    setView(null);
  }, [cleanupTransports]);

  return {
    role,
    isLocalMode,
    status,
    errorMessage,
    tradeError,
    clearTradeError,
    onlineError,
    clearOnlineError,
    roomCode,
    myProfile,
    setMyProfile,
    opponentProfile,
    view,
    createRoom,
    joinRoom,
    startLocalGame,
    startGame,
    sendIntent,
    leaveRoom,
    speakWord: speakEnglishWord,
  };
}
