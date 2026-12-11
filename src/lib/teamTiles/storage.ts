import {
  DEFAULT_TEAM_TILES_PREFS,
  TEAM_TILES_STORAGE_KEY,
  type TeamTilesActiveGame,
  type TeamTilesPrefs,
  type TeamTilesStorageBlob,
} from "../../types/teamTiles";

function getStore(storage?: Storage): Storage | null {
  if (storage) return storage;
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function isPrefs(v: unknown): v is TeamTilesPrefs {
  if (!v || typeof v !== "object") return false;
  const p = v as TeamTilesPrefs;
  return (
    (p.boardSize === 12 || p.boardSize === 16 || p.boardSize === 24) &&
    typeof p.pointsPerQuestion === "number" &&
    Number.isFinite(p.pointsPerQuestion) &&
    p.pointsPerQuestion >= 1 &&
    (p.timerSeconds === 0 ||
      p.timerSeconds === 10 ||
      p.timerSeconds === 20 ||
      p.timerSeconds === 30 ||
      p.timerSeconds === 60) &&
    typeof p.specialsOn === "boolean" &&
    typeof p.soundOn === "boolean"
  );
}

function isActiveGame(v: unknown): v is TeamTilesActiveGame {
  if (!v || typeof v !== "object") return false;
  const game = v as TeamTilesActiveGame;
  if (
    !Array.isArray(game.tiles) ||
    !Array.isArray(game.scores) ||
    game.scores.length !== 2 ||
    !game.scores.every((score) => Number.isFinite(score) && score >= 0) ||
    (game.currentTeamIndex !== 0 && game.currentTeamIndex !== 1) ||
    !["board", "question", "special", "end"].includes(game.phase) ||
    !isPrefs(game.prefs)
  ) {
    return false;
  }

  if (
    game.activeTileIndex !== null &&
    (!Number.isInteger(game.activeTileIndex) ||
      game.activeTileIndex < 0 ||
      game.activeTileIndex >= game.tiles.length)
  ) {
    return false;
  }

  return game.tiles.every((tile) => {
    if (
      !tile ||
      typeof tile !== "object" ||
      typeof tile.id !== "string" ||
      typeof tile.opened !== "boolean"
    ) {
      return false;
    }
    if (tile.kind === "question") {
      const question = tile.question;
      return (
        !!question &&
        typeof question === "object" &&
        typeof question.id === "string" &&
        Array.isArray(question.options) &&
        question.options.every((option) => typeof option === "string") &&
        Number.isInteger(question.correctIndex) &&
        question.correctIndex >= 0 &&
        question.correctIndex < question.options.length
      );
    }
    return (
      tile.kind === "special" &&
      !!tile.special &&
      typeof tile.special === "object" &&
      [
        "bonus",
        "double",
        "lose_points",
        "lose_all",
        "swap",
        "steal",
        "give",
        "extra_turn",
        "skip_turn",
      ].includes(tile.special.type)
    );
  });
}

export function loadTeamTilesStorage(storage?: Storage): TeamTilesStorageBlob {
  const store = getStore(storage);
  if (!store) return { prefs: DEFAULT_TEAM_TILES_PREFS, activeGame: null };
  try {
    const raw = store.getItem(TEAM_TILES_STORAGE_KEY);
    if (!raw) return { prefs: DEFAULT_TEAM_TILES_PREFS, activeGame: null };
    const parsed = JSON.parse(raw) as Partial<TeamTilesStorageBlob>;
    if (!isPrefs(parsed.prefs)) {
      store.removeItem(TEAM_TILES_STORAGE_KEY);
      return { prefs: DEFAULT_TEAM_TILES_PREFS, activeGame: null };
    }
    if (parsed.activeGame != null && !isActiveGame(parsed.activeGame)) {
      const clean = { prefs: parsed.prefs, activeGame: null };
      store.setItem(TEAM_TILES_STORAGE_KEY, JSON.stringify(clean));
      return clean;
    }
    return {
      prefs: parsed.prefs,
      activeGame: parsed.activeGame ?? null,
    };
  } catch {
    try {
      store.removeItem(TEAM_TILES_STORAGE_KEY);
    } catch {
      /* ignore */
    }
    return { prefs: DEFAULT_TEAM_TILES_PREFS, activeGame: null };
  }
}

export function saveTeamTilesStorage(
  blob: TeamTilesStorageBlob,
  storage?: Storage,
): void {
  const store = getStore(storage);
  if (!store) return;
  try {
    store.setItem(TEAM_TILES_STORAGE_KEY, JSON.stringify(blob));
  } catch {
    /* quota / private mode — keep memory-only */
  }
}

export function clearTeamTilesActiveGame(storage?: Storage): void {
  const current = loadTeamTilesStorage(storage);
  saveTeamTilesStorage({ prefs: current.prefs, activeGame: null }, storage);
}
