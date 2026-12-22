import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { playCelebrationSound } from "@/src/lib/gameCelebrationSound";
import type {
  AuthoritativeGameState,
  GameIntent,
  GameSettings,
  PeerMessage,
  PlayerId,
  PlayerView,
} from "./types";
import { createInitialGameState, reduceWordMarket } from "./lib/engine";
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
  const [settings, setSettings] = useState<GameSettings>({
    winMode: "collection_race",
    timeLimitMinutes: 15,
  });

  const [view, setView] = useState<PlayerView | null>(null);
  const [authState, setAuthState] = useState<AuthoritativeGameState | null>(
    null,
  );

  const hostTransportRef = useRef<HostTransport | null>(null);
  const guestTransportRef = useRef<GuestTransport | null>(null);
  const authStateRef = useRef<AuthoritativeGameState | null>(authState);
  const myProfileRef = useRef(myProfile);
  const opponentProfileRef = useRef(opponentProfile);
  const settingsRef = useRef(settings);
  const isLocalModeRef = useRef(isLocalMode);

  authStateRef.current = authState;
  myProfileRef.current = myProfile;
  opponentProfileRef.current = opponentProfile;
  settingsRef.current = settings;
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
            settings: settingsRef.current,
          });
        }
        return;
      }

      if (msg.type === "INTENT" && authStateRef.current) {
        const next = reduceWordMarket(authStateRef.current, "guest", msg.intent);
        if (next !== authStateRef.current) {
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
      setSettings(msg.settings);
      setStatus("connected");
      return;
    }
    if (msg.type === "VIEW") {
      setView((prev) => {
        if (prev?.phase !== "ended" && msg.view.phase === "ended") {
          playCelebrationSound();
        }
        return msg.view;
      });
      setStatus("connected");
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
    (profile: MerchantProfile, initialSettings: GameSettings) => {
      cleanupTransports();
      isLocalModeRef.current = false;
      setIsLocalMode(false);
      const cleanedProfile = {
        name: profile.name.trim() || "Merchant 1",
        avatar: profile.avatar,
      };
      setMyProfile(cleanedProfile);
      setSettings(initialSettings);
      setOpponentProfile(null);
      setAuthState(null);
      authStateRef.current = null;
      setView(null);
      setErrorMessage(null);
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
            settings: settingsRef.current,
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

  const updateHostSettings = useCallback((nextSettings: GameSettings) => {
    setSettings(nextSettings);
    if (hostTransportRef.current && !authStateRef.current) {
      hostTransportRef.current.sendToGuest({
        type: "LOBBY_STATE",
        hostName: myProfileRef.current.name.trim() || "Merchant 1",
        hostAvatar: myProfileRef.current.avatar,
        settings: nextSettings,
      });
    }
  }, []);

  const startLocalGame = useCallback(
    (
      player1: MerchantProfile,
      player2: MerchantProfile,
      localSettings: GameSettings,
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
      setOnlineError(null);
      setRoomCode("");
      setMyProfile(p1);
      setOpponentProfile(p2);
      setSettings(localSettings);

      const initial = createInitialGameState({
        hostName: p1.name,
        hostAvatar: p1.avatar,
        guestName: p2.name,
        guestAvatar: p2.avatar,
        settings: localSettings,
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
        settingsRef.current,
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
        settings: settingsRef.current,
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
      if (isLocalModeRef.current) {
        const current = authStateRef.current;
        if (!current) {
          toast.error("Game session reset. Please start a new game.");
          return;
        }
        const actorId: PlayerId =
          intent.type === "RESPOND_TRADE" && current.pendingTrade
            ? current.pendingTrade.to
            : current.currentTurn;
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
        if (!authStateRef.current) {
          toast.error("Game session reset. Please start a new game.");
          return;
        }
        const next = reduceWordMarket(authStateRef.current, "host", intent);
        if (next !== authStateRef.current) {
          broadcastState(next);
          if (next.phase === "ended" || intent.type === "CLAIM_MISSION") {
            playCelebrationSound();
          }
        }
      } else if (role === "guest") {
        if (!guestTransportRef.current || !guestTransportRef.current.isConnected()) {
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
        guestTransportRef.current.sendToHost({ type: "INTENT", intent });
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
    setOnlineError(null);
    setOpponentProfile(null);
    setAuthState(null);
    authStateRef.current = null;
    setView(null);
  }, [cleanupTransports]);

  // Host-owned countdown timer for Timed Match mode
  useEffect(() => {
    if (
      role !== "host" ||
      !view ||
      view.phase === "ended" ||
      view.settings.winMode !== "timed"
    ) {
      return;
    }

    const interval = window.setInterval(() => {
      const current = authStateRef.current;
      if (!current || current.phase === "ended" || current.remainingSeconds === null) {
        return;
      }
      if (current.remainingSeconds <= 1) {
        const ended = reduceWordMarket(current, "host", { type: "TIME_EXPIRED" });
        broadcastState(ended);
        playCelebrationSound();
      } else {
        const ticked: AuthoritativeGameState = {
          ...current,
          remainingSeconds: current.remainingSeconds - 1,
        };
        broadcastState(ticked);
      }
    }, 1000);

    return () => window.clearInterval(interval);
  }, [broadcastState, role, view?.phase, view?.settings.winMode]);

  return {
    role,
    isLocalMode,
    status,
    errorMessage,
    onlineError,
    clearOnlineError,
    roomCode,
    myProfile,
    setMyProfile,
    opponentProfile,
    settings,
    updateHostSettings,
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
