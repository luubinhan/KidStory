import { TEAM_TILES_SPECIALS } from "../../data/teamTilesSpecials";
import type { GameQuestion } from "../../types/game";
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
    throw new Error("baamboozle: empty question pool");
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
