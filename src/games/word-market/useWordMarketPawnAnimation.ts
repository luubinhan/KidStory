import { useCallback, useEffect, useRef, useState } from "react";
import woodStepUrl from "@/src/assets/sound/wood-step.mp3";
import { prefetchAudioUrls, resolveAudioSrc } from "@/src/lib/audioUrlCache";
import { BOARD_SIZE } from "./data/boardSpaces";
import type { PlayerId, PlayerView } from "./types";

export type TurnAnimationPhase = "idle" | "rolling" | "moving";

const INITIAL_STEP_DELAY_MS = 220;
const STEP_INTERVAL_MS = 350;
const LANDING_DELAY_MS = 1000;
const MAX_DICE_STEPS = 6;

function getPlayerPositions(view: PlayerView): Record<PlayerId, number> {
  return view.me.id === "host"
    ? { host: view.me.position, guest: view.opponent.position }
    : { host: view.opponent.position, guest: view.me.position };
}

export function useWordMarketPawnAnimation(view: PlayerView | null) {
  const [turnAnimPhase, setTurnAnimPhase] = useState<TurnAnimationPhase>("idle");
  const [displayedPositions, setDisplayedPositions] = useState<
    Record<PlayerId, number>
  >(() => (view ? getPlayerPositions(view) : { host: 0, guest: 0 }));

  const displayedPositionsRef = useRef(displayedPositions);
  displayedPositionsRef.current = displayedPositions;

  const rollingPlayerIdRef = useRef<PlayerId | null>(null);
  const woodStepSrcRef = useRef<string | null>(null);
  const initializedRef = useRef(false);
  const prevPhaseRef = useRef<PlayerView["phase"] | null>(null);

  const hasView = view !== null;
  const phase = view?.phase ?? null;
  const viewerId = view?.viewerId ?? null;
  const hostPos = view
    ? view.me.id === "host"
      ? view.me.position
      : view.opponent.position
    : 0;
  const guestPos = view
    ? view.me.id === "guest"
      ? view.me.position
      : view.opponent.position
    : 0;

  useEffect(() => {
    prefetchAudioUrls([woodStepUrl]);
    let cancelled = false;
    void resolveAudioSrc(woodStepUrl).then((src) => {
      if (!cancelled) {
        woodStepSrcRef.current = src;
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const playWoodStep = useCallback(() => {
    if (typeof window === "undefined") return;
    const src = woodStepSrcRef.current ?? woodStepUrl;
    try {
      const audio = new Audio(src);
      void audio.play().catch(() => {});
    } catch {
      // ignore blocked or failed audio playback
    }
  }, []);

  // Reset when leaving room, starting/rematching, or ending game
  useEffect(() => {
    const prevPhase = prevPhaseRef.current;
    prevPhaseRef.current = phase;

    if (!hasView) {
      initializedRef.current = false;
      rollingPlayerIdRef.current = null;
      const zero: Record<PlayerId, number> = { host: 0, guest: 0 };
      displayedPositionsRef.current = zero;
      setTurnAnimPhase("idle");
      setDisplayedPositions(zero);
      return;
    }

    if (!initializedRef.current || (prevPhase === "ended" && phase !== "ended")) {
      initializedRef.current = true;
      rollingPlayerIdRef.current = null;
      const synced: Record<PlayerId, number> = { host: hostPos, guest: guestPos };
      displayedPositionsRef.current = synced;
      setTurnAnimPhase("idle");
      setDisplayedPositions(synced);
      return;
    }

    if (phase === "ended") {
      rollingPlayerIdRef.current = null;
      const synced: Record<PlayerId, number> = { host: hostPos, guest: guestPos };
      displayedPositionsRef.current = synced;
      setTurnAnimPhase("idle");
      setDisplayedPositions(synced);
    }
  }, [hasView, phase, hostPos, guestPos]);

  const startDiceRoll = useCallback(() => {
    if (!viewerId) return;
    rollingPlayerIdRef.current = viewerId;
    setTurnAnimPhase("rolling");
  }, [viewerId]);

  const finishDiceRoll = useCallback(() => {
    setTurnAnimPhase("moving");
  }, []);

  // Step-by-step movement for the rolling player after dice roll overlay finishes
  useEffect(() => {
    if (!hasView || turnAnimPhase !== "moving") return;

    const playerId = rollingPlayerIdRef.current ?? viewerId;
    if (!playerId) {
      setTurnAnimPhase("idle");
      return;
    }

    const targetPos = playerId === "host" ? hostPos : guestPos;
    const startPos = displayedPositionsRef.current[playerId];
    const steps = (targetPos - startPos + BOARD_SIZE) % BOARD_SIZE;

    if (steps === 0) {
      // In online guest mode, wait briefly if host VIEW with new position hasn't arrived yet
      if (phase === "turn_roll") return;
      const timer = window.setTimeout(() => {
        rollingPlayerIdRef.current = null;
        setTurnAnimPhase("idle");
      }, LANDING_DELAY_MS);
      return () => window.clearTimeout(timer);
    }

    if (steps > MAX_DICE_STEPS) {
      setDisplayedPositions((prev) => ({ ...prev, [playerId]: targetPos }));
      rollingPlayerIdRef.current = null;
      setTurnAnimPhase("idle");
      return;
    }

    const timers: number[] = [];

    for (let step = 1; step <= steps; step++) {
      const nextPos = (startPos + step) % BOARD_SIZE;
      const delay = INITIAL_STEP_DELAY_MS + (step - 1) * STEP_INTERVAL_MS;
      timers.push(
        window.setTimeout(() => {
          setDisplayedPositions((prev) => ({ ...prev, [playerId]: nextPos }));
          playWoodStep();
        }, delay),
      );
    }

    const finishDelay =
      INITIAL_STEP_DELAY_MS + (steps - 1) * STEP_INTERVAL_MS + LANDING_DELAY_MS;
    timers.push(
      window.setTimeout(() => {
        rollingPlayerIdRef.current = null;
        setTurnAnimPhase("idle");
      }, finishDelay),
    );

    return () => {
      for (const id of timers) {
        window.clearTimeout(id);
      }
    };
  }, [hasView, turnAnimPhase, hostPos, guestPos, phase, viewerId, playWoodStep]);

  // Step-by-step movement for opponent moves in online mode (and snapping on rematch/rejoin)
  useEffect(() => {
    if (!hasView || !initializedRef.current || turnAnimPhase !== "idle") return;

    const targets: Record<PlayerId, number> = { host: hostPos, guest: guestPos };
    const timers: number[] = [];

    for (const playerId of ["host", "guest"] as const) {
      const startPos = displayedPositionsRef.current[playerId];
      const targetPos = targets[playerId];
      const steps = (targetPos - startPos + BOARD_SIZE) % BOARD_SIZE;

      if (steps === 0) continue;

      if (steps > MAX_DICE_STEPS) {
        setDisplayedPositions((prev) => ({ ...prev, [playerId]: targetPos }));
        continue;
      }

      for (let step = 1; step <= steps; step++) {
        const nextPos = (startPos + step) % BOARD_SIZE;
        const delay = (step - 1) * STEP_INTERVAL_MS;
        timers.push(
          window.setTimeout(() => {
            setDisplayedPositions((prev) => ({ ...prev, [playerId]: nextPos }));
            playWoodStep();
          }, delay),
        );
      }
    }

    return () => {
      for (const id of timers) {
        window.clearTimeout(id);
      }
    };
  }, [hasView, turnAnimPhase, hostPos, guestPos, playWoodStep]);

  return {
    turnAnimPhase,
    isRollingDice: turnAnimPhase === "rolling",
    isMovingPawn: turnAnimPhase === "moving",
    isModalBlocked: turnAnimPhase !== "idle",
    displayedPositions,
    startDiceRoll,
    finishDiceRoll,
  };
}
