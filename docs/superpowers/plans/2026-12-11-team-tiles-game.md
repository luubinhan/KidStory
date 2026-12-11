# Team Tiles Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a 2-team classroom quiz board at `/games-v2/team-tiles` using MC questions from `gameUnits`, optional special tiles, and `localStorage` for prefs + mid-game resume (no coin rewards).

**Architecture:** Pure `src/lib/teamTiles/` builds the board, applies specials, ranks teams, and read/writes storage. `useTeamTilesSession` owns phases, turns, timer, and persist. Thin React components under `games-v2/team-tiles/` plus `TeamTilesGamePage` for chrome.

**Tech Stack:** React 19, TypeScript, Vite, Tailwind v4, react-router-dom, `localStorage`, standalone `npx tsx` + `assert()` tests

**Spec:** `docs/superpowers/specs/2026-12-11-team-tiles-game-design.md`

## Global Constraints

- Game id exactly `team-tiles`; route exactly `/games-v2/team-tiles`; UI name exactly **Team Tiles** (never “Baamboozle” in UI)
- `coinReward: 0`, `diamondReward: 0`; do **not** call `completeGameV2`
- Fixed 2 teams; labels Team 1 / Team 2
- Question pool: flatten `gameUnits[].multipleChoiceQuestions`
- Board sizes only `12 | 16 | 24`; timer only `0 | 10 | 20 | 30 | 60` (`0` = off)
- Specials on → `Math.round(boardSize * 0.25)` special tiles; scores never below 0
- Storage key exactly `kidstory.team-tiles.v1`
- Tests: `npx tsx src/lib/teamTiles/<name>.test.ts` with `assert()` — no Jest/Vitest
- Two-space indent; `satisfies` on data exports; use `cn()` for class merges
- Do not run Snyk; verify with `npm run lint`

---

## File map

| File | Responsibility |
|------|----------------|
| `src/types/teamTiles.ts` | Prefs, tiles, phases, active game, storage blob types |
| `src/data/teamTilesSpecials.ts` | Weighted special defs |
| `src/lib/teamTiles/applySpecial.ts` | Score effects + next team index |
| `src/lib/teamTiles/applySpecial.test.ts` | Special + clamp + turn tests |
| `src/lib/teamTiles/buildBoard.ts` | Sample questions/specials, shuffle |
| `src/lib/teamTiles/buildBoard.test.ts` | Size / ratio / pool tests |
| `src/lib/teamTiles/ranking.ts` | Sort + ties |
| `src/lib/teamTiles/ranking.test.ts` | Ranking tests |
| `src/lib/teamTiles/storage.ts` | Load/save/clear with injectable `Storage` |
| `src/lib/teamTiles/storage.test.ts` | Persist round-trip + corrupt wipe |
| `src/lib/teamTiles/questionPool.ts` | `getTeamTilesQuestionPool()` from `gameUnits` |
| `src/hooks/useTeamTilesSession.ts` | Session state machine + timer + persist |
| `src/components/games-v2/team-tiles/TeamTilesSetup.tsx` | Setup form |
| `src/components/games-v2/team-tiles/TeamTilesBoard.tsx` | Numbered grid |
| `src/components/games-v2/team-tiles/TeamTilesScorebar.tsx` | Scores + ± |
| `src/components/games-v2/team-tiles/TeamTilesQuestionOverlay.tsx` | MC + timer |
| `src/components/games-v2/team-tiles/TeamTilesSpecialOverlay.tsx` | Effect message |
| `src/components/games-v2/team-tiles/TeamTilesEndScreen.tsx` | Ranking / ties |
| `src/pages/TeamTilesGamePage.tsx` | Phase switcher + chrome |
| `src/data/gamesV2.ts` | Catalog entry |
| `src/App.tsx` | Route |
| `AGENTS.md` | Route table row |

---

### Task 1: Types, specials table, applySpecial (TDD)

**Files:**
- Create: `src/types/teamTiles.ts`
- Create: `src/data/teamTilesSpecials.ts`
- Create: `src/lib/teamTiles/applySpecial.test.ts`
- Create: `src/lib/teamTiles/applySpecial.ts`

**Interfaces:**
- Consumes: nothing from later tasks
- Produces:

```ts
// src/types/teamTiles.ts
import type { GameQuestion } from "./game";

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

// src/data/teamTilesSpecials.ts
export const TEAM_TILES_SPECIALS: readonly TeamTilesSpecialDef[];

// src/lib/teamTiles/applySpecial.ts
export function clampScore(n: number): number;
export function otherTeamIndex(current: 0 | 1): 0 | 1;
export function applySpecial(
  scores: readonly [number, number],
  currentTeamIndex: 0 | 1,
  special: Pick<TeamTilesSpecialDef, "type" | "value">,
  targetTeamIndex: 0 | 1,
): { scores: [number, number]; nextTeamIndex: 0 | 1 };
export function advanceAfterQuestion(currentTeamIndex: 0 | 1): 0 | 1;
```

- [ ] **Step 1: Write failing tests**

Create `src/lib/teamTiles/applySpecial.test.ts`:

```ts
import assert from "node:assert/strict";
import {
  applySpecial,
  advanceAfterQuestion,
  clampScore,
  otherTeamIndex,
} from "./applySpecial";

assert.equal(clampScore(-5), 0);
assert.equal(clampScore(12), 12);
assert.equal(otherTeamIndex(0), 1);
assert.equal(otherTeamIndex(1), 0);
assert.equal(advanceAfterQuestion(0), 1);
assert.equal(advanceAfterQuestion(1), 0);

{
  const r = applySpecial([10, 20], 0, { type: "bonus", value: 20 }, 1);
  assert.deepEqual(r.scores, [30, 20]);
  assert.equal(r.nextTeamIndex, 1);
}
{
  const r = applySpecial([10, 0], 0, { type: "double" }, 1);
  assert.deepEqual(r.scores, [20, 0]);
  assert.equal(r.nextTeamIndex, 1);
}
{
  const r = applySpecial([15, 40], 0, { type: "lose_points", value: 20 }, 1);
  assert.deepEqual(r.scores, [0, 40]);
}
{
  const r = applySpecial([15, 40], 0, { type: "lose_all" }, 1);
  assert.deepEqual(r.scores, [0, 40]);
}
{
  const r = applySpecial([10, 50], 0, { type: "swap" }, 1);
  assert.deepEqual(r.scores, [50, 10]);
}
{
  const r = applySpecial([5, 30], 0, { type: "steal", value: 20 }, 1);
  assert.deepEqual(r.scores, [25, 10]);
}
{
  const r = applySpecial([15, 0], 0, { type: "give", value: 20 }, 1);
  assert.deepEqual(r.scores, [0, 15]);
}
{
  const r = applySpecial([10, 10], 0, { type: "extra_turn" }, 1);
  assert.equal(r.nextTeamIndex, 0);
}
{
  const r = applySpecial([10, 10], 0, { type: "skip_turn" }, 1);
  assert.equal(r.nextTeamIndex, 0); // +2 mod 2
}

console.log("applySpecial.test.ts: ok");
```

- [ ] **Step 2: Run test — expect FAIL**

Run: `npx tsx src/lib/teamTiles/applySpecial.test.ts`  
Expected: module not found / cannot resolve `./applySpecial`

- [ ] **Step 3: Implement types, specials, applySpecial**

Create `src/types/teamTiles.ts` with the types block from **Interfaces** above (include `GameQuestion` import and defaults).

Create `src/data/teamTilesSpecials.ts`:

```ts
import type { TeamTilesSpecialDef } from "../types/teamTiles";

export const TEAM_TILES_SPECIALS = [
  { type: "bonus", weight: 3, value: 20 },
  { type: "bonus", weight: 1, value: 50 },
  { type: "double", weight: 2 },
  { type: "lose_points", weight: 2, value: 20 },
  { type: "lose_all", weight: 1 },
  { type: "swap", weight: 2 },
  { type: "steal", weight: 2, value: 20 },
  { type: "give", weight: 2, value: 20 },
  { type: "extra_turn", weight: 2 },
  { type: "skip_turn", weight: 2 },
] as const satisfies readonly TeamTilesSpecialDef[];
```

Create `src/lib/teamTiles/applySpecial.ts`:

```ts
import type { TeamTilesSpecialDef } from "../../types/teamTiles";

export function clampScore(n: number): number {
  return n < 0 ? 0 : n;
}

export function otherTeamIndex(current: 0 | 1): 0 | 1 {
  return current === 0 ? 1 : 0;
}

export function advanceAfterQuestion(currentTeamIndex: 0 | 1): 0 | 1 {
  return otherTeamIndex(currentTeamIndex);
}

export function applySpecial(
  scores: readonly [number, number],
  currentTeamIndex: 0 | 1,
  special: Pick<TeamTilesSpecialDef, "type" | "value">,
  targetTeamIndex: 0 | 1,
): { scores: [number, number]; nextTeamIndex: 0 | 1 } {
  let next: [number, number] = [scores[0], scores[1]];
  const cur = currentTeamIndex;
  const tgt = targetTeamIndex;
  const value = special.value ?? 0;

  switch (special.type) {
    case "bonus":
      next[cur] = clampScore(next[cur] + value);
      break;
    case "double":
      next[cur] = clampScore(next[cur] * 2);
      break;
    case "lose_points":
      next[cur] = clampScore(next[cur] - value);
      break;
    case "lose_all":
      next[cur] = 0;
      break;
    case "swap": {
      const a = next[cur];
      next[cur] = next[tgt];
      next[tgt] = a;
      break;
    }
    case "steal": {
      const take = Math.min(value, next[tgt]);
      next[tgt] = clampScore(next[tgt] - take);
      next[cur] = clampScore(next[cur] + take);
      break;
    }
    case "give": {
      const give = Math.min(value, next[cur]);
      next[cur] = clampScore(next[cur] - give);
      next[tgt] = clampScore(next[tgt] + give);
      break;
    }
    case "extra_turn":
    case "skip_turn":
      break;
  }

  let nextTeamIndex: 0 | 1;
  if (special.type === "extra_turn") {
    nextTeamIndex = cur;
  } else if (special.type === "skip_turn") {
    nextTeamIndex = ((cur + 2) % 2) as 0 | 1;
  } else {
    nextTeamIndex = otherTeamIndex(cur);
  }

  return { scores: next, nextTeamIndex };
}
```

- [ ] **Step 4: Run tests — expect PASS**

Run: `npx tsx src/lib/teamTiles/applySpecial.test.ts`  
Expected: `applySpecial.test.ts: ok`

- [ ] **Step 5: Commit**

```bash
git add src/types/teamTiles.ts src/data/teamTilesSpecials.ts \
  src/lib/teamTiles/applySpecial.ts src/lib/teamTiles/applySpecial.test.ts
git commit -m "$(cat <<'EOF'
feat(team-tiles): add types, specials table, and applySpecial

EOF
)"
```

---

### Task 2: questionPool, buildBoard, ranking (TDD)

**Files:**
- Create: `src/lib/teamTiles/questionPool.ts`
- Create: `src/lib/teamTiles/buildBoard.test.ts`
- Create: `src/lib/teamTiles/buildBoard.ts`
- Create: `src/lib/teamTiles/ranking.test.ts`
- Create: `src/lib/teamTiles/ranking.ts`

**Interfaces:**
- Consumes: `TEAM_TILES_SPECIALS`, `TeamTilesPrefs` / tile types, `gameUnits`
- Produces:

```ts
export function getTeamTilesQuestionPool(): GameQuestion[];

export function buildBoard(
  questions: readonly GameQuestion[],
  prefs: Pick<TeamTilesPrefs, "boardSize" | "specialsOn">,
  specials?: readonly TeamTilesSpecialDef[],
  random?: () => number,
): TeamTilesTile[];

export type TeamTilesRankEntry = {
  teamIndex: 0 | 1;
  score: number;
  rank: number; // 1-based; ties share rank
};

export function rankTeams(scores: readonly [number, number]): TeamTilesRankEntry[];
export function isTie(scores: readonly [number, number]): boolean;
```

- [ ] **Step 1: Write failing tests**

`src/lib/teamTiles/buildBoard.test.ts`:

```ts
import assert from "node:assert/strict";
import type { GameQuestion } from "../../types/game";
import { TEAM_TILES_SPECIALS } from "../../data/teamTilesSpecials";
import { buildBoard } from "./buildBoard";

function q(id: string): GameQuestion {
  return {
    id,
    textBefore: "A ",
    textAfter: "",
    options: ["a", "b", "c", "d"],
    correctIndex: 0,
  };
}

const pool = Array.from({ length: 40 }, (_, i) => q(`q-${i}`));

{
  const board = buildBoard(pool, { boardSize: 16, specialsOn: false }, TEAM_TILES_SPECIALS, () => 0.5);
  assert.equal(board.length, 16);
  assert.ok(board.every((t) => t.kind === "question"));
  assert.ok(board.every((t) => !t.opened));
}

{
  const board = buildBoard(pool, { boardSize: 16, specialsOn: true }, TEAM_TILES_SPECIALS, () => 0.1);
  const specialCount = board.filter((t) => t.kind === "special").length;
  assert.equal(specialCount, Math.round(16 * 0.25));
  assert.equal(board.length, 16);
}

{
  const tiny = [q("only")];
  const board = buildBoard(tiny, { boardSize: 12, specialsOn: false }, TEAM_TILES_SPECIALS, () => 0.2);
  assert.equal(board.length, 12);
  assert.ok(board.every((t) => t.kind === "question"));
}

console.log("buildBoard.test.ts: ok");
```

`src/lib/teamTiles/ranking.test.ts`:

```ts
import assert from "node:assert/strict";
import { isTie, rankTeams } from "./ranking";

assert.equal(isTie([10, 10]), true);
assert.equal(isTie([10, 11]), false);

{
  const r = rankTeams([30, 10]);
  assert.deepEqual(r, [
    { teamIndex: 0, score: 30, rank: 1 },
    { teamIndex: 1, score: 10, rank: 2 },
  ]);
}
{
  const r = rankTeams([10, 30]);
  assert.equal(r[0]!.teamIndex, 1);
  assert.equal(r[0]!.rank, 1);
}
{
  const r = rankTeams([20, 20]);
  assert.equal(r[0]!.rank, 1);
  assert.equal(r[1]!.rank, 1);
}

console.log("ranking.test.ts: ok");
```

- [ ] **Step 2: Run tests — expect FAIL**

Run: `npx tsx src/lib/teamTiles/buildBoard.test.ts`  
Expected: cannot resolve `./buildBoard`

- [ ] **Step 3: Implement**

`src/lib/teamTiles/questionPool.ts`:

```ts
import { gameUnits } from "../../data/course";
import type { GameQuestion } from "../../types/game";

export function getTeamTilesQuestionPool(): GameQuestion[] {
  return gameUnits.flatMap((u) => [...u.multipleChoiceQuestions]);
}
```

`src/lib/teamTiles/buildBoard.ts`:

```ts
import { TEAM_TILES_SPECIALS } from "../../data/teamTilesSpecials";
import type {
  GameQuestion,
} from "../../types/game";
import type {
  TeamTilesPrefs,
  TeamTilesSpecialDef,
  TeamTilesTile,
} from "../../types/teamTiles";

function shuffle<T>(items: T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

function pickWeighted(
  defs: readonly TeamTilesSpecialDef[],
  random: () => number,
): TeamTilesSpecialDef {
  const total = defs.reduce((s, d) => s + d.weight, 0);
  let r = random() * total;
  for (const d of defs) {
    r -= d.weight;
    if (r <= 0) return d;
  }
  return defs[defs.length - 1]!;
}

function sampleQuestions(
  questions: readonly GameQuestion[],
  count: number,
  random: () => number,
): GameQuestion[] {
  if (count <= 0) return [];
  if (questions.length === 0) {
    throw new Error("Team Tiles: empty question pool");
  }
  const shuffled = shuffle([...questions], random);
  if (shuffled.length >= count) return shuffled.slice(0, count);
  const out = [...shuffled];
  while (out.length < count) {
    out.push(shuffled[Math.floor(random() * shuffled.length)]!);
  }
  return out;
}

export function buildBoard(
  questions: readonly GameQuestion[],
  prefs: Pick<TeamTilesPrefs, "boardSize" | "specialsOn">,
  specials: readonly TeamTilesSpecialDef[] = TEAM_TILES_SPECIALS,
  random: () => number = Math.random,
): TeamTilesTile[] {
  const specialCount = prefs.specialsOn
    ? Math.round(prefs.boardSize * 0.25)
    : 0;
  const questionCount = prefs.boardSize - specialCount;
  const pickedQs = sampleQuestions(questions, questionCount, random);

  const tiles: TeamTilesTile[] = [
    ...pickedQs.map((question, i) => ({
      kind: "question" as const,
      id: `q-${question.id}-${i}`,
      opened: false,
      question,
    })),
    ...Array.from({ length: specialCount }, (_, i) => {
      const special = pickWeighted(specials, random);
      return {
        kind: "special" as const,
        id: `s-${special.type}-${i}-${special.value ?? 0}`,
        opened: false,
        special: { ...special },
      };
    }),
  ];

  return shuffle(tiles, random);
}
```

`src/lib/teamTiles/ranking.ts`:

```ts
export type TeamTilesRankEntry = {
  teamIndex: 0 | 1;
  score: number;
  rank: number;
};

export function isTie(scores: readonly [number, number]): boolean {
  return scores[0] === scores[1];
}

export function rankTeams(
  scores: readonly [number, number],
): TeamTilesRankEntry[] {
  const entries: TeamTilesRankEntry[] = [
    { teamIndex: 0, score: scores[0], rank: 1 },
    { teamIndex: 1, score: scores[1], rank: 1 },
  ];
  entries.sort((a, b) => b.score - a.score);
  if (entries[0]!.score === entries[1]!.score) {
    entries[0]!.rank = 1;
    entries[1]!.rank = 1;
  } else {
    entries[0]!.rank = 1;
    entries[1]!.rank = 2;
  }
  return entries;
}
```

- [ ] **Step 4: Run tests — expect PASS**

```bash
npx tsx src/lib/teamTiles/buildBoard.test.ts
npx tsx src/lib/teamTiles/ranking.test.ts
```

Expected: both print `ok`

- [ ] **Step 5: Commit**

```bash
git add src/lib/teamTiles/questionPool.ts src/lib/teamTiles/buildBoard.ts \
  src/lib/teamTiles/buildBoard.test.ts src/lib/teamTiles/ranking.ts \
  src/lib/teamTiles/ranking.test.ts
git commit -m "$(cat <<'EOF'
feat(team-tiles): add question pool, buildBoard, and ranking

EOF
)"
```

---

### Task 3: localStorage helpers (TDD)

**Files:**
- Create: `src/lib/teamTiles/storage.test.ts`
- Create: `src/lib/teamTiles/storage.ts`

**Interfaces:**
- Consumes: `TEAM_TILES_STORAGE_KEY`, `DEFAULT_TEAM_TILES_PREFS`, `TeamTilesStorageBlob`
- Produces:

```ts
export function loadTeamTilesStorage(storage?: Storage): TeamTilesStorageBlob;
export function saveTeamTilesStorage(blob: TeamTilesStorageBlob, storage?: Storage): void;
export function clearTeamTilesActiveGame(storage?: Storage): void;
```

- [ ] **Step 1: Write failing test**

```ts
import assert from "node:assert/strict";
import {
  DEFAULT_TEAM_TILES_PREFS,
  TEAM_TILES_STORAGE_KEY,
  type TeamTilesStorageBlob,
} from "../../types/teamTiles";
import {
  clearTeamTilesActiveGame,
  loadTeamTilesStorage,
  saveTeamTilesStorage,
} from "./storage";

class MemoryStorage implements Storage {
  private map = new Map<string, string>();
  get length() { return this.map.size; }
  clear() { this.map.clear(); }
  getItem(key: string) { return this.map.has(key) ? this.map.get(key)! : null; }
  key(index: number) { return [...this.map.keys()][index] ?? null; }
  removeItem(key: string) { this.map.delete(key); }
  setItem(key: string, value: string) { this.map.set(key, value); }
}

const mem = new MemoryStorage();
assert.deepEqual(loadTeamTilesStorage(mem), {
  prefs: DEFAULT_TEAM_TILES_PREFS,
  activeGame: null,
});

const blob: TeamTilesStorageBlob = {
  prefs: { ...DEFAULT_TEAM_TILES_PREFS, boardSize: 24, soundOn: false },
  activeGame: null,
};
saveTeamTilesStorage(blob, mem);
assert.deepEqual(loadTeamTilesStorage(mem), blob);

mem.setItem(TEAM_TILES_STORAGE_KEY, "{not-json");
assert.deepEqual(loadTeamTilesStorage(mem), {
  prefs: DEFAULT_TEAM_TILES_PREFS,
  activeGame: null,
});
assert.equal(mem.getItem(TEAM_TILES_STORAGE_KEY), null);

saveTeamTilesStorage({
  prefs: DEFAULT_TEAM_TILES_PREFS,
  activeGame: {
    tiles: [],
    scores: [1, 2],
    currentTeamIndex: 0,
    phase: "board",
    activeTileIndex: null,
    prefs: DEFAULT_TEAM_TILES_PREFS,
  },
}, mem);
clearTeamTilesActiveGame(mem);
const after = loadTeamTilesStorage(mem);
assert.equal(after.activeGame, null);
assert.deepEqual(after.prefs, DEFAULT_TEAM_TILES_PREFS);

console.log("storage.test.ts: ok");
```

- [ ] **Step 2: Run — expect FAIL** (`./storage` missing)

- [ ] **Step 3: Implement `storage.ts`**

```ts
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
```

- [ ] **Step 4: Run — expect PASS**

`npx tsx src/lib/teamTiles/storage.test.ts` → `storage.test.ts: ok`

- [ ] **Step 5: Commit**

```bash
git add src/lib/teamTiles/storage.ts src/lib/teamTiles/storage.test.ts
git commit -m "$(cat <<'EOF'
feat(team-tiles): add localStorage load/save helpers

EOF
)"
```

---

### Task 4: `useTeamTilesSession` hook

**Files:**
- Create: `src/hooks/useTeamTilesSession.ts`

**Interfaces:**
- Consumes: `buildBoard`, `getTeamTilesQuestionPool`, `applySpecial`, `otherTeamIndex`, `advanceAfterQuestion`, `rankTeams`, `isTie`, storage helpers, types
- Produces hook API:

```ts
export function useTeamTilesSession(): {
  phase: TeamTilesPhase;
  prefs: TeamTilesPrefs;
  setPrefs: (patch: Partial<TeamTilesPrefs>) => void;
  tiles: TeamTilesTile[];
  scores: [number, number];
  currentTeamIndex: 0 | 1;
  activeTileIndex: number | null;
  timerRemaining: number | null; // null when timer off or not in question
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
};
```

- [ ] **Step 1: Implement hook**

Behavior (must match spec):

1. On mount: `loadTeamTilesStorage()` → set `prefs`; if `activeGame` present, keep it in a `resumable` ref/state but land on `setup` (show Continue). Alternatively restore into state only on `continueGame`.
2. `startNewGame`: `clearTeamTilesActiveGame` then `buildBoard(getTeamTilesQuestionPool(), prefs)` → scores `[0,0]`, team `0`, phase `board`, persist.
3. `continueGame`: load `activeGame` into live state; set phase from saved.
4. `pickTile(i)`: ignore if not `board` or tile opened; set `activeTileIndex`, phase `question` or `special`; persist.
5. `answerQuestion(optionIndex)`: if option === `correctIndex` add `pointsPerQuestion`; else 0. Mark tile opened, `advanceAfterQuestion`, phase `board` or `end` if all opened. Clear active. Persist. Timeout path calls same with a sentinel — implement `onQuestionTimeout` that awards 0.
6. `dismissSpecial`: `applySpecial` with `targetTeamIndex = otherTeamIndex(current)`; mark opened; set scores + nextTeamIndex; phase board/end; persist.
7. `adjustScore`: clamp ≥ 0; persist.
8. Timer: when entering `question` with `timerSeconds > 0`, start interval; at 0 call timeout handler; clear on answer/unmount.
9. Sound: if `soundOn`, optional no-op function `playTeamTilesSfx(_kind: "correct" | "wrong" | "special")` — empty body OK in v1.
10. Persist helper writes `{ prefs, activeGame }` whenever live game fields change while not on pristine setup-without-active.

Skeleton:

```ts
import { useEffect, useRef, useState } from "react";
import { applySpecial, advanceAfterQuestion, clampScore, otherTeamIndex } from "../lib/teamTiles/applySpecial";
import { buildBoard } from "../lib/teamTiles/buildBoard";
import { getTeamTilesQuestionPool } from "../lib/teamTiles/questionPool";
import { isTie, rankTeams } from "../lib/teamTiles/ranking";
import {
  clearTeamTilesActiveGame,
  loadTeamTilesStorage,
  saveTeamTilesStorage,
} from "../lib/teamTiles/storage";
import {
  DEFAULT_TEAM_TILES_PREFS,
  type TeamTilesActiveGame,
  type TeamTilesPhase,
  type TeamTilesPrefs,
  type TeamTilesTile,
} from "../types/teamTiles";

function playTeamTilesSfx(_kind: "correct" | "wrong" | "special"): void {
  // shortcut: no SFX assets wired, add when a shared click pack exists
}

export function useTeamTilesSession() {
  const initial = loadTeamTilesStorage();
  const [phase, setPhase] = useState<TeamTilesPhase>("setup");
  const [prefs, setPrefsState] = useState<TeamTilesPrefs>(initial.prefs);
  const [tiles, setTiles] = useState<TeamTilesTile[]>([]);
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [currentTeamIndex, setCurrentTeamIndex] = useState<0 | 1>(0);
  const [activeTileIndex, setActiveTileIndex] = useState<number | null>(null);
  const [timerRemaining, setTimerRemaining] = useState<number | null>(null);
  const [hasResumableGame, setHasResumableGame] = useState(initial.activeGame !== null);
  const resumableRef = useRef<TeamTilesActiveGame | null>(initial.activeGame);
  const answeringRef = useRef(false);

  const persist = (next: {
    prefs: TeamTilesPrefs;
    activeGame: TeamTilesActiveGame | null;
  }) => {
    saveTeamTilesStorage(next);
    setHasResumableGame(next.activeGame !== null);
    resumableRef.current = next.activeGame;
  };

  const snapshotActive = (
    overrides: Partial<TeamTilesActiveGame> & {
      tiles: TeamTilesTile[];
      scores: [number, number];
      currentTeamIndex: 0 | 1;
      phase: Exclude<TeamTilesPhase, "setup">;
      activeTileIndex: number | null;
      prefs: TeamTilesPrefs;
    },
  ): TeamTilesActiveGame => ({
    tiles: overrides.tiles,
    scores: overrides.scores,
    currentTeamIndex: overrides.currentTeamIndex,
    phase: overrides.phase,
    activeTileIndex: overrides.activeTileIndex,
    prefs: overrides.prefs,
  });

  const setPrefs = (patch: Partial<TeamTilesPrefs>) => {
    setPrefsState((prev) => {
      const next = { ...prev, ...patch };
      persist({ prefs: next, activeGame: resumableRef.current });
      return next;
    });
  };

  const startNewGame = () => {
    const pool = getTeamTilesQuestionPool();
    if (pool.length === 0) return;
    const nextTiles = buildBoard(pool, prefs);
    const active = snapshotActive({
      tiles: nextTiles,
      scores: [0, 0],
      currentTeamIndex: 0,
      phase: "board",
      activeTileIndex: null,
      prefs,
    });
    setTiles(nextTiles);
    setScores([0, 0]);
    setCurrentTeamIndex(0);
    setActiveTileIndex(null);
    setPhase("board");
    persist({ prefs, activeGame: active });
  };

  const continueGame = () => {
    const g = resumableRef.current;
    if (!g) return;
    setTiles(g.tiles);
    setScores(g.scores);
    setCurrentTeamIndex(g.currentTeamIndex);
    setActiveTileIndex(g.activeTileIndex);
    setPrefsState(g.prefs);
    setPhase(g.phase);
  };

  const clearActiveAndStayOnSetup = () => {
    clearTeamTilesActiveGame();
    resumableRef.current = null;
    setHasResumableGame(false);
    setPhase("setup");
  };

  const maybeEnd = (nextTiles: TeamTilesTile[]) =>
    nextTiles.every((t) => t.opened) ? ("end" as const) : ("board" as const);

  const pickTile = (index: number) => {
    if (phase !== "board") return;
    const tile = tiles[index];
    if (!tile || tile.opened) return;
    const nextPhase = tile.kind === "question" ? "question" : "special";
    setActiveTileIndex(index);
    setPhase(nextPhase);
    persist({
      prefs,
      activeGame: snapshotActive({
        tiles,
        scores,
        currentTeamIndex,
        phase: nextPhase,
        activeTileIndex: index,
        prefs,
      }),
    });
  };

  const finishQuestion = (correct: boolean) => {
    if (phase !== "question" || activeTileIndex === null || answeringRef.current) return;
    answeringRef.current = true;
    const tile = tiles[activeTileIndex];
    if (!tile || tile.kind !== "question") {
      answeringRef.current = false;
      return;
    }
    if (prefs.soundOn) playTeamTilesSfx(correct ? "correct" : "wrong");
    const nextScores: [number, number] = [...scores];
    if (correct) nextScores[currentTeamIndex] = clampScore(nextScores[currentTeamIndex] + prefs.pointsPerQuestion);
    const nextTiles = tiles.map((t, i) =>
      i === activeTileIndex ? { ...t, opened: true } : t,
    );
    const nextTeam = advanceAfterQuestion(currentTeamIndex);
    const nextPhase = maybeEnd(nextTiles);
    setScores(nextScores);
    setTiles(nextTiles);
    setCurrentTeamIndex(nextTeam);
    setActiveTileIndex(null);
    setTimerRemaining(null);
    setPhase(nextPhase);
    persist({
      prefs,
      activeGame: snapshotActive({
        tiles: nextTiles,
        scores: nextScores,
        currentTeamIndex: nextTeam,
        phase: nextPhase,
        activeTileIndex: null,
        prefs,
      }),
    });
    answeringRef.current = false;
  };

  const answerQuestion = (optionIndex: number) => {
    const tile = activeTileIndex !== null ? tiles[activeTileIndex] : null;
    if (!tile || tile.kind !== "question") return;
    finishQuestion(optionIndex === tile.question.correctIndex);
  };

  const dismissSpecial = () => {
    if (phase !== "special" || activeTileIndex === null) return;
    const tile = tiles[activeTileIndex];
    if (!tile || tile.kind !== "special") return;
    if (prefs.soundOn) playTeamTilesSfx("special");
    const target = otherTeamIndex(currentTeamIndex);
    const result = applySpecial(scores, currentTeamIndex, tile.special, target);
    const nextTiles = tiles.map((t, i) =>
      i === activeTileIndex ? { ...t, opened: true } : t,
    );
    const nextPhase = maybeEnd(nextTiles);
    setScores(result.scores);
    setTiles(nextTiles);
    setCurrentTeamIndex(result.nextTeamIndex);
    setActiveTileIndex(null);
    setPhase(nextPhase);
    persist({
      prefs,
      activeGame: snapshotActive({
        tiles: nextTiles,
        scores: result.scores,
        currentTeamIndex: result.nextTeamIndex,
        phase: nextPhase,
        activeTileIndex: null,
        prefs,
      }),
    });
  };

  const adjustScore = (teamIndex: 0 | 1, delta: 1 | -1) => {
    if (phase === "setup") return;
    const nextScores: [number, number] = [...scores];
    nextScores[teamIndex] = clampScore(nextScores[teamIndex] + delta);
    setScores(nextScores);
    if (phase === "end") {
      persist({
        prefs,
        activeGame: snapshotActive({
          tiles,
          scores: nextScores,
          currentTeamIndex,
          phase: "end",
          activeTileIndex: null,
          prefs,
        }),
      });
      return;
    }
    persist({
      prefs,
      activeGame: snapshotActive({
        tiles,
        scores: nextScores,
        currentTeamIndex,
        phase: phase === "setup" ? "board" : phase,
        activeTileIndex,
        prefs,
      }),
    });
  };

  const goToSetupFromEnd = () => {
    clearTeamTilesActiveGame();
    resumableRef.current = null;
    setHasResumableGame(false);
    setPhase("setup");
    setTiles([]);
    setActiveTileIndex(null);
  };

  useEffect(() => {
    if (phase !== "question" || prefs.timerSeconds === 0) {
      setTimerRemaining(null);
      return;
    }
    setTimerRemaining(prefs.timerSeconds);
    const id = window.setInterval(() => {
      setTimerRemaining((prev) => {
        if (prev === null) return prev;
        if (prev <= 1) {
          window.clearInterval(id);
          finishQuestion(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
    // intentionally only re-run when entering question / timer pref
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
```

Fix timer stale closure: prefer a ref for `finishQuestion` or call timeout via functional update that reads latest tiles from a ref. Implementer must store `tiles`/`scores`/`activeTileIndex` in refs updated each render so the interval timeout awards correctly.

- [ ] **Step 2: Typecheck**

Run: `npm run lint`  
Expected: no errors related to the new hook (UI not wired yet is OK)

- [ ] **Step 3: Commit**

```bash
git add src/hooks/useTeamTilesSession.ts
git commit -m "$(cat <<'EOF'
feat(team-tiles): add useTeamTilesSession state machine

EOF
)"
```

---

### Task 5: UI components + page

**Files:**
- Create: `src/components/games-v2/team-tiles/TeamTilesSetup.tsx`
- Create: `src/components/games-v2/team-tiles/TeamTilesBoard.tsx`
- Create: `src/components/games-v2/team-tiles/TeamTilesScorebar.tsx`
- Create: `src/components/games-v2/team-tiles/TeamTilesQuestionOverlay.tsx`
- Create: `src/components/games-v2/team-tiles/TeamTilesSpecialOverlay.tsx`
- Create: `src/components/games-v2/team-tiles/TeamTilesEndScreen.tsx`
- Create: `src/pages/TeamTilesGamePage.tsx`

**Interfaces:**
- Consumes: hook API; reuse `GameQuestionImage` from `src/components/game-topic/GameQuestionImage.tsx`; `CourseBottomNav`; `cn` from `src/lib/utils.ts`
- Produces: default-export page

- [ ] **Step 1: Build presentational pieces**

`TeamTilesSetup.tsx` — controlled form bound to `prefs` / `setPrefs`; buttons: Start (`startNewGame`), Continue (if `hasResumableGame`), New game (`clearActiveAndStayOnSetup`). Disable Start if implementer detects empty pool via `getTeamTilesQuestionPool().length === 0`.

Board size radios: 12 / 16 / 24. Timer select: Off / 10 / 20 / 30 / 60. Points number input (min 1). Toggles for specials + sound.

`TeamTilesBoard.tsx` — props: `tiles`, `onPick`, `disabled?`. Grid: `grid-cols-4` when `tiles.length <= 16`, else `grid-cols-6`. Tile button shows `index + 1`; opened → `opacity-40 pointer-events-none`.

`TeamTilesScorebar.tsx` — fixed bottom above nav; two columns; highlight `currentTeamIndex` with ring/bg; `+`/`−` buttons calling `adjustScore`.

`TeamTilesQuestionOverlay.tsx` — fullscreen; `GameQuestionImage` if `question.image`; stem `{textBefore}____{textAfter}`; four option buttons → `onAnswer(i)`; show `timerRemaining` when not null.

`TeamTilesSpecialOverlay.tsx` — message from special type/value (e.g. “Bonus +20!”, “Steal 20 from Team 2”); single OK → `dismissSpecial`. Auto target is always the other team — copy can say so.

`TeamTilesEndScreen.tsx` — list `ranking` as “1. Team N — score”; if `tied`, show “It’s a tie!”; Play again → `goToSetupFromEnd`.

- [ ] **Step 2: Wire `TeamTilesGamePage.tsx`**

```tsx
import { Link } from "react-router-dom";
import { CourseBottomNav } from "../components/course";
import { TeamTilesBoard } from "../components/games-v2/team-tiles/TeamTilesBoard";
import { TeamTilesEndScreen } from "../components/games-v2/team-tiles/TeamTilesEndScreen";
import { TeamTilesQuestionOverlay } from "../components/games-v2/team-tiles/TeamTilesQuestionOverlay";
import { TeamTilesScorebar } from "../components/games-v2/team-tiles/TeamTilesScorebar";
import { TeamTilesSetup } from "../components/games-v2/team-tiles/TeamTilesSetup";
import { TeamTilesSpecialOverlay } from "../components/games-v2/team-tiles/TeamTilesSpecialOverlay";
import { useTeamTilesSession } from "../hooks/useTeamTilesSession";

export default function TeamTilesGamePage() {
  const s = useTeamTilesSession();
  const activeTile =
    s.activeTileIndex !== null ? s.tiles[s.activeTileIndex] : null;

  return (
    <div className="relative min-h-screen bg-gradient-to-b from-amber-50 via-orange-50 to-rose-50 pb-40">
      <div className="mx-auto max-w-3xl px-4 py-4">
        <Link to="/games-v2" className="text-sm font-semibold text-slate-600 hover:text-slate-900">
          ← Games
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Team Tiles</h1>
      </div>

      {s.phase === "setup" ? (
        <TeamTilesSetup
          prefs={s.prefs}
          setPrefs={s.setPrefs}
          hasResumableGame={s.hasResumableGame}
          onStart={s.startNewGame}
          onContinue={s.continueGame}
          onNewGame={s.clearActiveAndStayOnSetup}
        />
      ) : null}

      {s.phase === "board" || s.phase === "question" || s.phase === "special" ? (
        <>
          <TeamTilesBoard
            tiles={s.tiles}
            onPick={s.pickTile}
            disabled={s.phase !== "board"}
          />
          <TeamTilesScorebar
            scores={s.scores}
            currentTeamIndex={s.currentTeamIndex}
            onAdjust={s.adjustScore}
          />
        </>
      ) : null}

      {s.phase === "question" && activeTile?.kind === "question" ? (
        <TeamTilesQuestionOverlay
          question={activeTile.question}
          timerRemaining={s.timerRemaining}
          onAnswer={s.answerQuestion}
        />
      ) : null}

      {s.phase === "special" && activeTile?.kind === "special" ? (
        <TeamTilesSpecialOverlay
          special={activeTile.special}
          currentTeamIndex={s.currentTeamIndex}
          onDismiss={s.dismissSpecial}
        />
      ) : null}

      {s.phase === "end" ? (
        <TeamTilesEndScreen
          ranking={s.ranking}
          tied={s.tied}
          onPlayAgain={s.goToSetupFromEnd}
        />
      ) : null}

      <CourseBottomNav />
    </div>
  );
}
```

Style components with existing Tailwind patterns (rounded-xl buttons, clear focus rings). Keep visuals simple — no new design system.

- [ ] **Step 3: Commit**

```bash
git add src/components/games-v2/team-tiles src/pages/TeamTilesGamePage.tsx
git commit -m "$(cat <<'EOF'
feat(team-tiles): add setup, board, overlays, and page UI

EOF
)"
```

---

### Task 6: Catalog, route, docs, verify

**Files:**
- Modify: `src/data/gamesV2.ts`
- Modify: `src/App.tsx`
- Modify: `AGENTS.md`

- [ ] **Step 1: Register game**

Append to `gamesV2` array in `src/data/gamesV2.ts`:

```ts
{
  id: "team-tiles",
  name: "Team Tiles",
  path: "/games-v2/team-tiles",
  coinReward: 0,
  diamondReward: 0,
},
```

(Omit `thumbnailSrc` — hub placeholder is fine.)

- [ ] **Step 2: Route**

In `src/App.tsx`: import `TeamTilesGamePage` and add:

```tsx
<Route path="/games-v2/team-tiles" element={<TeamTilesGamePage />} />
```

- [ ] **Step 3: AGENTS.md**

Add row under Routes table:

`| `/games-v2/team-tiles` | Team Tiles (2-team quiz board) |`

- [ ] **Step 4: Verify**

```bash
npm run lint
npx tsx src/lib/teamTiles/applySpecial.test.ts
npx tsx src/lib/teamTiles/buildBoard.test.ts
npx tsx src/lib/teamTiles/ranking.test.ts
npx tsx src/lib/teamTiles/storage.test.ts
```

Expected: lint clean; all four tests print `ok`.

Manual smoke (dev server): open `/games-v2` → Team Tiles → Start 12-tile game → answer one MC → open a special → refresh page → Continue resumes → finish board → end ranking.

- [ ] **Step 5: Commit**

```bash
git add src/data/gamesV2.ts src/App.tsx AGENTS.md
git commit -m "$(cat <<'EOF'
feat(team-tiles): register hub card and route

EOF
)"
```

---

## Spec coverage check

| Spec requirement | Task |
|------------------|------|
| Hub + route Team Tiles 0/0 | 6 |
| Setup: board 12/16/24, points, timer, specials, sound | 5 (+ types 1) |
| Fixed 2 teams | 1, 4, 5 |
| Player MC from `gameUnits` | 2, 4, 5 |
| Board shuffle, dim opened, scorebar ± | 2, 4, 5 |
| Timer timeout = 0 pts | 4 |
| Specials table + effects + floor 0 | 1 |
| extra_turn / skip_turn | 1, 4 |
| End ranking + ties | 2, 5 |
| localStorage prefs + resume | 3, 4 |
| No `completeGameV2` | 4, 6 |
| Lib tests | 1–3 |

## Placeholder / consistency notes

- Timer `finishQuestion` must use refs to avoid stale state (called out in Task 4).
- SFX intentionally no-op with `shortcut:` comment.
- `extra_turn` and `skip_turn` both keep the same team with 2 players (spec-approved).
