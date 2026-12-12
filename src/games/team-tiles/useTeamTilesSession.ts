import { useEffect, useRef, useState } from "react";
import coinUpUrl from "../../assets/sound/coin-up.mp3";
import dogCryUrl from "../../assets/sound/dog-cry.mp3";
import goldUrl from "../../assets/sound/gold.mp3";
import { prefetchAudioUrls, resolveAudioSrc } from "../../lib/audioUrlCache";
import {
  advanceAfterQuestion,
  applySpecial,
  clampScore,
  otherTeamIndex,
} from "./lib/applySpecial";
import { buildBoard } from "./lib/buildBoard";
import { getTeamTilesQuestionPool } from "./lib/questionPool";
import { isTie, rankTeams } from "./lib/ranking";
import {
  clearTeamTilesActiveGame,
  loadTeamTilesStorage,
  saveTeamTilesStorage,
} from "./lib/storage";
import type {
  TeamTilesActiveGame,
  TeamTilesPhase,
  TeamTilesPrefs,
  TeamTilesTile,
} from "./types";

const SFX_URLS: Partial<Record<"correct" | "wrong" | "special", string>> = {
  correct: goldUrl,
  wrong: dogCryUrl,
};

function playTeamTilesSfx(kind: "correct" | "wrong" | "special"): void {
  const url = SFX_URLS[kind];
  if (!url || typeof window === "undefined") return;
  void (async () => {
    try {
      const src = await resolveAudioSrc(url);
      const audio = new Audio(src);
      await audio.play();
    } catch {
      // ignore blocked or failed playback
    }
  })();
}

export function useTeamTilesSession(): {
  phase: TeamTilesPhase;
  prefs: TeamTilesPrefs;
  setPrefs: (patch: Partial<TeamTilesPrefs>) => void;
  tiles: TeamTilesTile[];
  scores: [number, number];
  currentTeamIndex: 0 | 1;
  activeTileIndex: number | null;
  timerRemaining: number | null;
  hasResumableGame: boolean;
  ranking: ReturnType<typeof rankTeams>;
  tied: boolean;
  startNewGame: () => void;
  continueGame: () => void;
  clearActiveAndStayOnSetup: () => void;
  pickTile: (index: number) => void;
  answerQuestion: (optionIndex: number) => void;
  dismissSpecial: () => void;
  adjustScore: (teamIndex: 0 | 1, delta: 1 | -1) => void;
  goToSetupFromEnd: () => void;
} {
  const initialRef = useRef<ReturnType<typeof loadTeamTilesStorage> | null>(null);
  if (initialRef.current === null) initialRef.current = loadTeamTilesStorage();
  const initial = initialRef.current;

  const [phase, setPhase] = useState<TeamTilesPhase>("setup");
  const [prefs, setPrefsState] = useState<TeamTilesPrefs>(initial.prefs);
  const [tiles, setTiles] = useState<TeamTilesTile[]>([]);
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [currentTeamIndex, setCurrentTeamIndex] = useState<0 | 1>(0);
  const [activeTileIndex, setActiveTileIndex] = useState<number | null>(null);
  const [timerRemaining, setTimerRemaining] = useState<number | null>(null);
  const [hasResumableGame, setHasResumableGame] = useState(
    initial.activeGame !== null,
  );
  const resumableRef = useRef<TeamTilesActiveGame | null>(initial.activeGame);
  const answeringRef = useRef(false);
  const phaseRef = useRef(phase);
  const prefsRef = useRef(prefs);
  const tilesRef = useRef(tiles);
  const scoresRef = useRef(scores);
  const currentTeamIndexRef = useRef(currentTeamIndex);
  const activeTileIndexRef = useRef(activeTileIndex);

  phaseRef.current = phase;
  prefsRef.current = prefs;
  tilesRef.current = tiles;
  scoresRef.current = scores;
  currentTeamIndexRef.current = currentTeamIndex;
  activeTileIndexRef.current = activeTileIndex;

  const persist = (next: {
    prefs: TeamTilesPrefs;
    activeGame: TeamTilesActiveGame | null;
  }) => {
    saveTeamTilesStorage(next);
    setHasResumableGame(next.activeGame !== null);
    resumableRef.current = next.activeGame;
  };

  const snapshotActive = (
    values: TeamTilesActiveGame,
  ): TeamTilesActiveGame => values;

  const setPrefs = (patch: Partial<TeamTilesPrefs>) => {
    const next = { ...prefsRef.current, ...patch };
    prefsRef.current = next;
    setPrefsState(next);
    persist({ prefs: next, activeGame: resumableRef.current });
  };

  const startNewGame = () => {
    const pool = getTeamTilesQuestionPool();
    if (pool.length === 0) return;
    clearTeamTilesActiveGame();
    const nextPrefs = prefsRef.current;
    const nextTiles = buildBoard(pool, nextPrefs);
    const active = snapshotActive({
      tiles: nextTiles,
      scores: [0, 0],
      currentTeamIndex: 0,
      phase: "board",
      activeTileIndex: null,
      prefs: nextPrefs,
    });
    tilesRef.current = nextTiles;
    scoresRef.current = [0, 0];
    currentTeamIndexRef.current = 0;
    activeTileIndexRef.current = null;
    phaseRef.current = "board";
    setTiles(nextTiles);
    setScores([0, 0]);
    setCurrentTeamIndex(0);
    setActiveTileIndex(null);
    setTimerRemaining(null);
    setPhase("board");
    persist({ prefs: nextPrefs, activeGame: active });
  };

  const continueGame = () => {
    const game = resumableRef.current;
    if (!game) return;
    tilesRef.current = game.tiles;
    scoresRef.current = game.scores;
    currentTeamIndexRef.current = game.currentTeamIndex;
    activeTileIndexRef.current = game.activeTileIndex;
    prefsRef.current = game.prefs;
    phaseRef.current = game.phase;
    setTiles(game.tiles);
    setScores(game.scores);
    setCurrentTeamIndex(game.currentTeamIndex);
    setActiveTileIndex(game.activeTileIndex);
    setPrefsState(game.prefs);
    setPhase(game.phase);
  };

  const clearActiveAndStayOnSetup = () => {
    clearTeamTilesActiveGame();
    resumableRef.current = null;
    setHasResumableGame(false);
    phaseRef.current = "setup";
    setTimerRemaining(null);
    setPhase("setup");
  };

  const maybeEnd = (nextTiles: TeamTilesTile[]) =>
    nextTiles.every((tile) => tile.opened) ? ("end" as const) : ("board" as const);

  const pickTile = (index: number) => {
    if (phaseRef.current !== "board") return;
    const nextTiles = tilesRef.current;
    const tile = nextTiles[index];
    if (!tile || tile.opened) return;
    const nextPhase = tile.kind === "question" ? "question" : "special";
    activeTileIndexRef.current = index;
    phaseRef.current = nextPhase;
    answeringRef.current = false;
    setActiveTileIndex(index);
    setPhase(nextPhase);
    persist({
      prefs: prefsRef.current,
      activeGame: snapshotActive({
        tiles: nextTiles,
        scores: scoresRef.current,
        currentTeamIndex: currentTeamIndexRef.current,
        phase: nextPhase,
        activeTileIndex: index,
        prefs: prefsRef.current,
      }),
    });
  };

  const finishQuestion = (correct: boolean) => {
    const nextPhaseSource = phaseRef.current;
    const tileIndex = activeTileIndexRef.current;
    if (
      nextPhaseSource !== "question" ||
      tileIndex === null ||
      answeringRef.current
    ) {
      return;
    }
    answeringRef.current = true;
    const currentTiles = tilesRef.current;
    const tile = currentTiles[tileIndex];
    if (!tile || tile.kind !== "question") {
      answeringRef.current = false;
      return;
    }

    const currentPrefs = prefsRef.current;
    const teamIndex = currentTeamIndexRef.current;
    if (currentPrefs.soundOn) {
      playTeamTilesSfx(correct ? "correct" : "wrong");
    }
    const nextScores: [number, number] = [...scoresRef.current];
    if (correct) {
      nextScores[teamIndex] = clampScore(
        nextScores[teamIndex] + currentPrefs.pointsPerQuestion,
      );
    }
    const nextTiles = currentTiles.map((currentTile, index) =>
      index === tileIndex ? { ...currentTile, opened: true } : currentTile,
    );
    const nextTeam = advanceAfterQuestion(teamIndex);
    const nextPhase = maybeEnd(nextTiles);

    scoresRef.current = nextScores;
    tilesRef.current = nextTiles;
    currentTeamIndexRef.current = nextTeam;
    activeTileIndexRef.current = null;
    phaseRef.current = nextPhase;
    setScores(nextScores);
    setTiles(nextTiles);
    setCurrentTeamIndex(nextTeam);
    setActiveTileIndex(null);
    setTimerRemaining(null);
    setPhase(nextPhase);
    persist({
      prefs: currentPrefs,
      activeGame: snapshotActive({
        tiles: nextTiles,
        scores: nextScores,
        currentTeamIndex: nextTeam,
        phase: nextPhase,
        activeTileIndex: null,
        prefs: currentPrefs,
      }),
    });
    answeringRef.current = false;
  };

  const answerQuestion = (optionIndex: number) => {
    const tileIndex = activeTileIndexRef.current;
    const tile = tileIndex === null ? null : tilesRef.current[tileIndex];
    if (!tile || tile.kind !== "question") return;
    finishQuestion(optionIndex === tile.question.correctIndex);
  };

  const onQuestionTimeout = () => {
    finishQuestion(false);
  };

  const dismissSpecial = () => {
    const tileIndex = activeTileIndexRef.current;
    if (phaseRef.current !== "special" || tileIndex === null) return;
    const currentTiles = tilesRef.current;
    const tile = currentTiles[tileIndex];
    if (!tile || tile.kind !== "special") return;
    const currentPrefs = prefsRef.current;
    const teamIndex = currentTeamIndexRef.current;
    if (currentPrefs.soundOn) playTeamTilesSfx("special");
    const target = otherTeamIndex(teamIndex);
    const result = applySpecial(
      scoresRef.current,
      teamIndex,
      tile.special,
      target,
    );
    const nextTiles = currentTiles.map((currentTile, index) =>
      index === tileIndex ? { ...currentTile, opened: true } : currentTile,
    );
    const nextPhase = maybeEnd(nextTiles);

    scoresRef.current = result.scores;
    tilesRef.current = nextTiles;
    currentTeamIndexRef.current = result.nextTeamIndex;
    activeTileIndexRef.current = null;
    phaseRef.current = nextPhase;
    setScores(result.scores);
    setTiles(nextTiles);
    setCurrentTeamIndex(result.nextTeamIndex);
    setActiveTileIndex(null);
    setPhase(nextPhase);
    persist({
      prefs: currentPrefs,
      activeGame: snapshotActive({
        tiles: nextTiles,
        scores: result.scores,
        currentTeamIndex: result.nextTeamIndex,
        phase: nextPhase,
        activeTileIndex: null,
        prefs: currentPrefs,
      }),
    });
  };

  const adjustScore = (teamIndex: 0 | 1, delta: 1 | -1) => {
    if (phaseRef.current === "setup") return;
    const nextScores: [number, number] = [...scoresRef.current];
    nextScores[teamIndex] = clampScore(nextScores[teamIndex] + delta);
    scoresRef.current = nextScores;
    setScores(nextScores);
    persist({
      prefs: prefsRef.current,
      activeGame: snapshotActive({
        tiles: tilesRef.current,
        scores: nextScores,
        currentTeamIndex: currentTeamIndexRef.current,
        phase: phaseRef.current as Exclude<TeamTilesPhase, "setup">,
        activeTileIndex: activeTileIndexRef.current,
        prefs: prefsRef.current,
      }),
    });
  };

  const goToSetupFromEnd = () => {
    clearTeamTilesActiveGame();
    resumableRef.current = null;
    setHasResumableGame(false);
    tilesRef.current = [];
    activeTileIndexRef.current = null;
    phaseRef.current = "setup";
    setPhase("setup");
    setTiles([]);
    setActiveTileIndex(null);
    setTimerRemaining(null);
  };

  useEffect(() => {
    if (prefs.soundOn) {
      prefetchAudioUrls([goldUrl, dogCryUrl, coinUpUrl]);
    }
  }, [prefs.soundOn]);

  useEffect(() => {
    if (phase !== "question" || prefs.timerSeconds === 0) {
      setTimerRemaining(null);
      return;
    }
    let remaining = prefs.timerSeconds;
    setTimerRemaining(remaining);
    const id = window.setInterval(() => {
      remaining -= 1;
      setTimerRemaining(remaining);
      if (remaining <= 0) {
        window.clearInterval(id);
        onQuestionTimeout();
      }
    }, 1000);
    return () => window.clearInterval(id);
    // The timeout reads current session values from refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, activeTileIndex, prefs.timerSeconds]);

  return {
    phase,
    prefs,
    setPrefs,
    tiles,
    scores,
    currentTeamIndex,
    activeTileIndex,
    timerRemaining,
    hasResumableGame,
    ranking: rankTeams(scores),
    tied: isTie(scores),
    startNewGame,
    continueGame,
    clearActiveAndStayOnSetup,
    pickTile,
    answerQuestion,
    dismissSpecial,
    adjustScore,
    goToSetupFromEnd,
  };
}
