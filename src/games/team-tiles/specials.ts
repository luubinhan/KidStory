import type { TeamTilesSpecialDef } from "./types";

export const TEAM_TILES_SPECIALS = [
  { type: "bonus", weight: 3, value: 20 },
  { type: "bonus", weight: 1, value: 50 },
  { type: "bonus", weight: 2, value: 20 },
  { type: "bonus", weight: 2, value: 10 },
  { type: "bonus", weight: 2, value: 30 },
  { type: "bonus", weight: 2, value: 40 },
  { type: "double", weight: 2 },
  { type: "lose_points", weight: 2, value: 20 },
//  { type: "lose_all", weight: 1 },
//  { type: "swap", weight: 2 },
//  { type: "steal", weight: 2, value: 20 },
//  { type: "give", weight: 2, value: 20 },
//  { type: "extra_turn", weight: 2 },
//  { type: "skip_turn", weight: 2 },
] as const satisfies readonly TeamTilesSpecialDef[];
