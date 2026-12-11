# Team Tiles (Games V2) — Design Spec

**Date:** 2026-12-11  
**Status:** Approved (brainstorming session)

## Summary

Add a classroom-style team quiz to Games V2, inspired by Baamboozle “classic.” Two teams take turns opening numbered tiles on a shared board. Question tiles are multiple-choice from `gameUnits` (units 11–18). Optional special tiles apply score effects. No backend; prefs + mid-game state in `localStorage`. No coin/diamond rewards.

## Decisions

| Topic | Choice |
|-------|--------|
| Product name | **Team Tiles** (do not use “Baamboozle” in UI) |
| Route | `/games-v2/team-tiles` |
| Hub card | `id: "team-tiles"`, rewards `0` / `0` |
| Teams | Fixed **2** (Team 1 / Team 2); not editable in v1 |
| Question mode | **Player MC** — tap one of 4 options; auto-score |
| Question pool | All `gameUnits` MC questions (~41), shuffled sample |
| Board size | Setup: **12 / 16 / 24** |
| Points | Setup: points per correct answer (default **10**) |
| Timer | Setup: off / 10 / 20 / 30 / 60s; timeout = wrong (0 pts) |
| Specials | Setup toggle; when on, ~**25%** of tiles are specials (rest questions) |
| Sound | Setup toggle; v1 may stub if no existing SFX fits |
| Persistence | `localStorage`: last prefs **and** mid-game resume |
| Rewards | **None** — no `completeGameV2` |
| Score floor | Never below **0**; manual +/− on scorebar also clamps |
| Out of scope | Editable names, >2 teams, unit picker, coin rewards, reveal special before open |

## Approach

**Chosen: Pure lib + session hook + thin page (Approach 1)**

- Pure `src/lib/teamTiles/`: build board, apply specials, ranking
- Hook: phases, turn order, timer, localStorage
- Page + small presentational components under `games-v2/team-tiles/`

Rejected:

- **Heavy component tree** — more files than needed
- **Reuse `GameTopicPracticeSession`** — solo progress/hints/end flow fights team turns + timer

## Architecture

```
src/App.tsx                                      Route /games-v2/team-tiles
src/data/gamesV2.ts                              Catalog entry team-tiles (0 / 0)
src/data/teamTilesSpecials.ts                    Special defs: type, weight, value
src/lib/teamTiles/buildBoard.ts                  Sample questions + specials, shuffle
src/lib/teamTiles/applySpecial.ts                Effects + score clamp
src/lib/teamTiles/ranking.ts                     Sort + ties
src/lib/teamTiles/*.test.ts                      assert() scripts
src/lib/teamTiles/storage.ts                     Load/save/wipe localStorage
src/hooks/useTeamTilesSession.ts                 Phases, turns, timer, persist
src/components/games-v2/team-tiles/*             Setup, board, scorebar, question, special, end
src/pages/TeamTilesGamePage.tsx                  Phase switcher + chrome
```

### Boundaries

- **Pure lib:** no React, no DOM, no `localStorage` except optional thin `storage.ts` helpers that take `Storage` for testability.
- **Hook owns:** `setup` \| `board` \| `question` \| `special` \| `end`, scores, current team, opened tiles, timer tick, persist.
- **Components:** render + emit intents (`pickTile`, `answer`, `confirmSpecial`, `adjustScore`, `newGame`, `continue`).

### Phases

```text
setup → (Start) → board
board → (pick question tile) → question → board
board → (pick special tile)  → special  → board
board → (all opened) → end
end → (Play again) → setup (prefs kept; activeGame cleared)
```

## Setup

Persisted prefs:

- `boardSize`: 12 \| 16 \| 24
- `pointsPerQuestion`: number (default 10)
- `timerSeconds`: 0 \| 10 \| 20 \| 30 \| 60 (`0` = off)
- `specialsOn`: boolean
- `soundOn`: boolean

If `activeGame` exists, Setup shows **Continue** plus **New game** (New game clears `activeGame` only).

## Board & loop

1. Teams alternate round-robin (index 0 ↔ 1).
2. Current team picks an unopened tile.
3. **Question:** fullscreen MC (image, `textBefore`/`textAfter` blank, 4 options). Correct → `+pointsPerQuestion` to current team. Wrong or timeout → `0`. Mark opened; advance team.
4. **Special:** apply immediately. Target needed → auto-pick the only other team (brief message OK; no multi-target UI required with 2 teams). Mark opened; then:
   - `extra_turn`: **do not** advance
   - `skip_turn`: advance **twice** (skip opponent; with 2 teams current plays again)
   - else: advance once
5. When every tile is opened → `end`: ranking; ties share place / co-winners.

**Display:** tiles numbered `1…N` by board index after shuffle. Opened tiles dimmed and not selectable. Scorebar fixed at bottom; highlight current team; manual `+` / `−` per team (clamp ≥ 0).

**Grid:** CSS grid — 4 columns for 12/16, 6 columns for 24 (responsive tweak OK).

## Special tiles

Configurable in `src/data/teamTilesSpecials.ts` as a readonly list of `{ type, weight, value }`.

| type | Effect |
|------|--------|
| `bonus` | Current team `+value` (separate entries for +20 and +50) |
| `double` | Current team score × 2 |
| `lose_points` | Current team `−value` (floor 0) |
| `lose_all` | Current team → 0 |
| `swap` | Swap scores with target |
| `steal` | Take `value` from target → current (target floor 0) |
| `give` | Move `value` from current → target (current floor 0) |
| `extra_turn` | Stay on current team after close |
| `skip_turn` | Advance turn index by 2 |

When specials on: `specialCount = Math.round(boardSize * 0.25)`, `questionCount = boardSize - specialCount`. Weighted sample of specials (draw `specialCount` independent weighted picks → distinct tile instances). When off: `questionCount = boardSize`. Questions: shuffle pool, take first `questionCount` **without** replacement; if pool is shorter than `questionCount`, fill the remainder by sampling **with** replacement so the board always fills. (Today’s pool ~41 ≥ 24.)

Default special table values (weights tunable later):

| type | weight | value |
|------|--------|-------|
| bonus | 3 | 20 |
| bonus | 1 | 50 |
| double | 2 | — |
| lose_points | 2 | 20 |
| lose_all | 1 | — |
| swap | 2 | — |
| steal | 2 | 20 |
| give | 2 | 20 |
| extra_turn | 2 | — |
| skip_turn | 2 | — |

## Persistence

- Key: `kidstory.team-tiles.v1`
- Value: `{ prefs, activeGame: ActiveGame | null }`
- Persist after every meaningful transition (tile open, score change, phase change, prefs change).
- Corrupt / invalid JSON → remove key, land on setup with defaults.
- Resume restores tiles, scores, current team, and in-progress `question` / `special` overlay if any.

## UI notes

- Match existing games-v2 page chrome (back to `/games-v2`, bottom nav if others use it).
- Question overlay is player-driven MC only (no host Correct/Wrong).
- End screen: ordered ranking; call out tie when scores equal.
- Sound: wire a toggle; play existing short SFX if available, otherwise no-op in v1.

## Testing

Standalone `npx tsx` assert scripts:

1. **buildBoard** — correct size; specials off ⇒ 0 specials; specials on ⇒ ~25%; question ids drawn from pool.
2. **applySpecial** — bonus/double/lose/steal/give/swap; scores never negative; `extra_turn` / `skip_turn` turn index.
3. **ranking** — order by score desc; ties share rank / both winners.

## Error handling

- Missing question image: show placeholder / omit image (same tolerance as other MC UIs).
- Storage quota / private mode failure: keep session in memory; skip persist without crashing.
- Empty MC pool (shouldn’t happen): Setup Start disabled or toast; do not enter board.
