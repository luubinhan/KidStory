import type { GameQuestion } from "../../types/game";

export type TeamTilesSpecialType =
  | "bonus"
  | "double"
  | "lose_points"
  | "lose_all"
  | "swap"
  | "steal"
  | "give"
  | "extra_turn"
  | "skip_turn";

export type TeamTilesSpecialDef = {
  type: TeamTilesSpecialType;
  weight: number;
  /** Present for bonus / lose_points / steal / give */
  value?: number;
};

export type TeamTilesBoardSize = 12 | 16 | 24;
export type TeamTilesTimerSeconds = 0 | 10 | 20 | 30 | 60;

export type TeamTilesPrefs = {
  boardSize: TeamTilesBoardSize;
  pointsPerQuestion: number;
  timerSeconds: TeamTilesTimerSeconds;
  specialsOn: boolean;
  soundOn: boolean;
};

export type TeamTilesQuestionTile = {
  kind: "question";
  id: string;
  opened: boolean;
  question: GameQuestion;
};

export type TeamTilesSpecialTile = {
  kind: "special";
  id: string;
  opened: boolean;
  special: TeamTilesSpecialDef;
};

export type TeamTilesTile = TeamTilesQuestionTile | TeamTilesSpecialTile;

export type TeamTilesPhase = "setup" | "board" | "question" | "special" | "end";

export type TeamTilesActiveGame = {
  tiles: TeamTilesTile[];
  scores: [number, number];
  currentTeamIndex: 0 | 1;
  phase: Exclude<TeamTilesPhase, "setup">;
  /** Index into tiles while question/special overlay is open */
  activeTileIndex: number | null;
  prefs: TeamTilesPrefs;
};

export type TeamTilesStorageBlob = {
  prefs: TeamTilesPrefs;
  activeGame: TeamTilesActiveGame | null;
};

export const TEAM_TILES_STORAGE_KEY = "kidstory.team-tiles.v1";

export const DEFAULT_TEAM_TILES_PREFS: TeamTilesPrefs = {
  boardSize: 16,
  pointsPerQuestion: 10,
  timerSeconds: 0,
  specialsOn: true,
  soundOn: true,
};
