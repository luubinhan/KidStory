import {
  DEFAULT_TEAM_TILES_PREFS,
  TEAM_TILES_STORAGE_KEY,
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
    (p.timerSeconds === 0 ||
      p.timerSeconds === 10 ||
      p.timerSeconds === 20 ||
      p.timerSeconds === 30 ||
      p.timerSeconds === 60) &&
    typeof p.specialsOn === "boolean" &&
    typeof p.soundOn === "boolean"
  );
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
