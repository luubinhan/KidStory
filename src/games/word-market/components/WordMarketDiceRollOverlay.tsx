import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import diceRollUrl from "../../../assets/sound/dice.mp3";
import { prefetchAudioUrls, resolveAudioSrc } from "../../../lib/audioUrlCache";

type WordMarketDiceRollOverlayProps = {
  open: boolean;
  playerName: string;
  playerAvatar: string;
  finalRoll: number | null;
  onFinish: () => void;
};

const ROLL_DURATION_MS = 3000;
const REVEAL_DURATION_MS = 1000;
const CUBE_SIZE = 176;
const HALF_SIZE = CUBE_SIZE / 2;

const PIP_POSITIONS: Record<number, readonly [number, number][]> = {
  1: [[50, 50]],
  2: [
    [27, 27],
    [73, 73],
  ],
  3: [
    [27, 27],
    [50, 50],
    [73, 73],
  ],
  4: [
    [27, 27],
    [73, 27],
    [27, 73],
    [73, 73],
  ],
  5: [
    [27, 27],
    [73, 27],
    [50, 50],
    [27, 73],
    [73, 73],
  ],
  6: [
    [27, 23],
    [73, 23],
    [27, 50],
    [73, 50],
    [27, 77],
    [73, 77],
  ],
};

// Target cube rotation to bring face N squarely to the front
const FACE_TARGET_ROTATION: Record<number, { rx: number; ry: number }> = {
  1: { rx: 0, ry: 0 },
  2: { rx: 0, ry: -90 },
  3: { rx: -90, ry: 0 },
  4: { rx: 90, ry: 0 },
  5: { rx: 0, ry: 90 },
  6: { rx: 0, ry: 180 },
};

const FACES: readonly { value: number; transform: string }[] = [
  { value: 1, transform: `rotateY(0deg) translateZ(${HALF_SIZE}px)` },
  { value: 6, transform: `rotateY(180deg) translateZ(${HALF_SIZE}px)` },
  { value: 2, transform: `rotateY(90deg) translateZ(${HALF_SIZE}px)` },
  { value: 5, transform: `rotateY(-90deg) translateZ(${HALF_SIZE}px)` },
  { value: 3, transform: `rotateX(90deg) translateZ(${HALF_SIZE}px)` },
  { value: 4, transform: `rotateX(-90deg) translateZ(${HALF_SIZE}px)` },
];

function CubeFace({ value, transform }: { value: number; transform: string }) {
  const pips = PIP_POSITIONS[value] ?? PIP_POSITIONS[1];
  const isOne = value === 1;

  return (
    <div
      style={{
        width: CUBE_SIZE,
        height: CUBE_SIZE,
        transform,
        backfaceVisibility: "hidden",
      }}
      className="absolute inset-0 flex items-center justify-center rounded-3xl border-2 border-slate-200/90 bg-gradient-to-br from-white via-slate-50 to-slate-200/80 shadow-[inset_0_0_22px_rgba(15,23,42,0.12)]"
    >
      <svg viewBox="0 0 100 100" className="h-full w-full p-2.5">
        {pips.map(([cx, cy], idx) => (
          <g key={idx}>
            <circle
              cx={cx}
              cy={cy + 1.5}
              r={isOne ? 13 : 9.5}
              className="fill-white/70"
            />
            <circle
              cx={cx}
              cy={cy}
              r={isOne ? 13 : 9.5}
              className={isOne ? "fill-rose-500" : "fill-slate-800"}
            />
          </g>
        ))}
      </svg>
    </div>
  );
}

export function WordMarketDiceRollOverlay({
  open,
  playerName,
  playerAvatar,
  finalRoll,
  onFinish,
}: WordMarketDiceRollOverlayProps) {
  const [isSettled, setIsSettled] = useState(false);
  const [rollKey, setRollKey] = useState(0);

  useEffect(() => {
    prefetchAudioUrls([diceRollUrl]);
  }, []);

  useEffect(() => {
    if (!open || typeof window === "undefined") return;
    let cancelled = false;
    let audio: HTMLAudioElement | null = null;

    void (async () => {
      try {
        const src = await resolveAudioSrc(diceRollUrl);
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
  }, [open]);

  useEffect(() => {
    if (!open) {
      setIsSettled(false);
      return;
    }

    setIsSettled(false);
    setRollKey((k) => k + 1);

    const settleTimer = window.setTimeout(() => {
      setIsSettled(true);
    }, ROLL_DURATION_MS);

    const finishTimer = window.setTimeout(() => {
      onFinish();
    }, ROLL_DURATION_MS + REVEAL_DURATION_MS);

    return () => {
      window.clearTimeout(settleTimer);
      window.clearTimeout(finishTimer);
    };
  }, [open, onFinish]);

  const target = useMemo(() => {
    const face = finalRoll && finalRoll >= 1 && finalRoll <= 6 ? finalRoll : 1;
    const base = FACE_TARGET_ROTATION[face];
    return {
      face,
      rx: base.rx + 360 * 5,
      ry: base.ry + 360 * 4,
    };
  }, [finalRoll, rollKey]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex h-dvh w-screen flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-amber-50 via-white to-orange-50 px-6 py-10 text-center"
        >
          <motion.div
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.96, opacity: 0 }}
            className="flex w-full max-w-md flex-col items-center"
          >
            <div className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-4 py-1.5 text-sm font-extrabold text-amber-800">
              <span className="text-lg">{playerAvatar}</span>
              <span>{playerName}</span>
            </div>
            {/* 3D Perspective Stage */}
            <div
              className="relative my-14 flex flex-col items-center justify-center sm:my-16"
              style={{ perspective: 1100 }}
            >
              {isSettled && (
                <motion.div
                  initial={{ scale: 0.5, opacity: 0.85 }}
                  animate={{ scale: 1.75, opacity: 0 }}
                  transition={{ duration: 0.75, ease: "easeOut" }}
                  className="pointer-events-none absolute h-56 w-56 rounded-full bg-amber-400/50"
                />
              )}

              {/* Vertical Arc & Table Bounces */}
              <motion.div
                key={`bounce-${rollKey}`}
                initial={{ y: -120, scale: 0.8 }}
                animate={{
                  y: [-120, 0, -68, 0, -32, 0, -10, 0],
                  scale: [0.85, 1.03, 0.96, 1.01, 0.99, 1, 1, 1],
                }}
                transition={{
                  duration: ROLL_DURATION_MS / 1000,
                  times: [0, 0.22, 0.4, 0.58, 0.72, 0.84, 0.92, 1],
                  ease: "easeOut",
                }}
                style={{ transformStyle: "preserve-3d" }}
              >
                {/* True 3D Rotating Cube */}
                <motion.div
                  key={`cube-${rollKey}`}
                  initial={{ rotateX: 35, rotateY: 45, rotateZ: -25 }}
                  animate={{
                    rotateX: target.rx,
                    rotateY: target.ry,
                    rotateZ: [
                      -25, 22, -16, 10, -5, 0,
                    ],
                  }}
                  transition={{
                    rotateX: {
                      duration: ROLL_DURATION_MS / 1000,
                      ease: [0.12, 0.86, 0.2, 1],
                    },
                    rotateY: {
                      duration: ROLL_DURATION_MS / 1000,
                      ease: [0.12, 0.86, 0.2, 1],
                    },
                    rotateZ: {
                      duration: ROLL_DURATION_MS / 1000,
                      ease: "easeOut",
                    },
                  }}
                  style={{
                    width: CUBE_SIZE,
                    height: CUBE_SIZE,
                    transformStyle: "preserve-3d",
                    position: "relative",
                  }}
                >
                  {FACES.map((face) => (
                    <CubeFace
                      key={face.value}
                      value={face.value}
                      transform={face.transform}
                    />
                  ))}
                </motion.div>
              </motion.div>

              {/* Dynamic Ground Shadow */}
              <motion.div
                key={`shadow-${rollKey}`}
                initial={{ scale: 0.45, opacity: 0.2 }}
                animate={{
                  scale: [0.45, 1.05, 0.65, 1.0, 0.82, 0.98, 0.92, 1],
                  opacity: [0.2, 0.45, 0.25, 0.42, 0.3, 0.4, 0.35, 0.42],
                }}
                transition={{
                  duration: ROLL_DURATION_MS / 1000,
                  times: [0, 0.22, 0.4, 0.58, 0.72, 0.84, 0.92, 1],
                  ease: "easeOut",
                }}
                className="mt-10 h-6 w-48 rounded-full bg-slate-900/35 blur-md"
              />
            </div>

            {/* Progress Bar */}
            <div className="h-3 w-full max-w-sm overflow-hidden rounded-full bg-amber-100">
              <motion.div
                key={`bar-${rollKey}`}
                initial={{ width: "0%" }}
                animate={{ width: "100%" }}
                transition={{
                  duration: ROLL_DURATION_MS / 1000,
                  ease: "linear",
                }}
                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
