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
  createGuestTransport,
  createHostTransport,
  type GuestTransport,
  type HostTransport,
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
  const [status, setStatus] = useState<ConnectionStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [roomCode, setRoomCode] = useState<string>(
    initialRoomFromUrl ? normalizeRoomCode(initialRoomFromUrl) : "",
  );

  const [myProfile, setMyProfile] = useState<MerchantProfile>({
    name: "Merchant",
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

  const hostTransportRef = useRef<HostTransport | null>(null);
  const guestTransportRef = useRef<GuestTransport | null>(null);
  const authStateRef = useRef<AuthoritativeGameState | null>(null);
  const myProfileRef = useRef(myProfile);
  const opponentProfileRef = useRef(opponentProfile);
  const settingsRef = useRef(settings);

  myProfileRef.current = myProfile;
  opponentProfileRef.current = opponentProfile;
  settingsRef.current = settings;

  const cleanupTransports = useCallback(() => {
    hostTransportRef.current?.destroy();
    hostTransportRef.current = null;
    guestTransportRef.current?.destroy();
    guestTransportRef.current = null;
    authStateRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      cleanupTransports();
    };
  }, [cleanupTransports]);

  const broadcastState = useCallback((nextState: AuthoritativeGameState) => {
    authStateRef.current = nextState;
    const hostView = sanitizeView(nextState, "host");
    const guestView = sanitizeView(nextState, "guest");
    setView(hostView);
    hostTransportRef.current?.sendToGuest({ type: "VIEW", view: guestView });
  }, []);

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
      toast.error(msg.message);
    }
  }, []);

  const createRoom = useCallback(
    (profile: MerchantProfile, initialSettings: GameSettings) => {
      cleanupTransports();
      const cleanedProfile = {
        name: profile.name.trim() || "Merchant 1",
        avatar: profile.avatar,
      };
      setMyProfile(cleanedProfile);
      setSettings(initialSettings);
      setOpponentProfile(null);
      setView(null);
      setErrorMessage(null);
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
        onError: (message) => {
          setErrorMessage(message);
          setStatus("error");
          toast.error(message);
        },
      });
    },
    [cleanupTransports, handleHostIncoming],
  );

  const joinRoom = useCallback(
    (codeInput: string, profile: MerchantProfile) => {
      const normalized = normalizeRoomCode(codeInput);
      if (normalized.length < 4) {
        toast.error("Please enter a valid room code.");
        return;
      }

      cleanupTransports();
      const cleanedProfile = {
        name: profile.name.trim() || "Merchant 2",
        avatar: profile.avatar,
      };
      setMyProfile(cleanedProfile);
      setRoomCode(normalized);
      setOpponentProfile(null);
      setView(null);
      setErrorMessage(null);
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
        onError: (message) => {
          setErrorMessage(message);
          setStatus("error");
          toast.error(message);
        },
      });
    },
    [cleanupTransports, handleGuestIncoming],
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

  const startGame = useCallback(() => {
    if (role !== "host" || !opponentProfileRef.current) return;
    const initial = createInitialGameState({
      hostName: myProfileRef.current.name.trim() || "Merchant 1",
      hostAvatar: myProfileRef.current.avatar,
      guestName: opponentProfileRef.current.name,
      guestAvatar: opponentProfileRef.current.avatar,
      settings: settingsRef.current,
    });
    broadcastState(initial);
  }, [broadcastState, role]);

  const sendIntent = useCallback(
    (intent: GameIntent) => {
      if (role === "host") {
        if (!authStateRef.current) return;
        const next = reduceWordMarket(authStateRef.current, "host", intent);
        if (next !== authStateRef.current) {
          broadcastState(next);
          if (next.phase === "ended" || intent.type === "CLAIM_MISSION") {
            playCelebrationSound();
          }
        }
      } else if (role === "guest") {
        guestTransportRef.current?.sendToHost({ type: "INTENT", intent });
      }
    },
    [broadcastState, role],
  );

  const leaveRoom = useCallback(() => {
    cleanupTransports();
    setRole(null);
    setStatus("idle");
    setErrorMessage(null);
    setOpponentProfile(null);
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
    status,
    errorMessage,
    roomCode,
    myProfile,
    setMyProfile,
    opponentProfile,
    settings,
    updateHostSettings,
    view,
    createRoom,
    joinRoom,
    startGame,
    sendIntent,
    leaveRoom,
    speakWord: speakEnglishWord,
  };
}
