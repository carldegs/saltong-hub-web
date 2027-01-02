import type { AchievementScope } from "@/features/achievements/types";
import type { BadgeLookup } from "@/features/achievements/progress";
import { SALTONG_CONFIG } from "@/features/saltong/config";

/** One row of `saltong-user-stats`. */
export type WordStats = {
  mode: string;
  totalWins: number | null;
  totalLosses: number | null;
  currentWinStreak: number | null;
  longestWinStreak: number | null;
  winTurns: unknown[] | null;
};

export type GameStats = {
  scope: Exclude<AchievementScope, "hub">;
  /** What `solved` counts. */
  unit: string;
  solved: number;
  streak: number;
  bestStreak: number;
  details: { label: string; value: string }[];
  /** Word games: how many wins took each number of turns. */
  turns?: number[];
};

const WORD_MODES = ["classic", "mini", "max"] as const;

/**
 * The numbers for each game on the profile. Word games keep using the saved
 * stats, and everything else comes from badge progress. Streaks also come from
 * progress, since the saved one isn't reset until the next round is played.
 */
export function getGameStats(
  wordStats: WordStats[],
  lookup: BadgeLookup | null
): GameStats[] {
  const words = WORD_MODES.map((mode): GameStats => {
    const stats = wordStats.find((item) => item.mode === mode);
    const wins = stats?.totalWins ?? 0;
    const games = wins + (stats?.totalLosses ?? 0);
    const turns = Array.from(
      { length: SALTONG_CONFIG.modes[mode].maxTries },
      (_, index) => Number(stats?.winTurns?.[index] ?? 0)
    );
    const totalTurns = turns.reduce(
      (sum, n, index) => sum + n * (index + 1),
      0
    );
    const turnWins = turns.reduce((sum, n) => sum + n, 0);

    return {
      scope: mode,
      unit: "Wins",
      solved: wins,
      streak: lookup
        ? lookup.getValue(mode, "streak")
        : (stats?.currentWinStreak ?? 0),
      bestStreak: Math.max(
        stats?.longestWinStreak ?? 0,
        lookup?.getBest(mode, "streak") ?? 0
      ),
      details: [
        {
          label: "Win rate",
          value: games ? `${Math.round((wins / games) * 100)}%` : "–",
        },
        {
          label: "Average turns",
          value: turnWins ? (totalTurns / turnWins).toFixed(1) : "–",
        },
      ],
      turns,
    };
  });

  if (!lookup) return words;

  const game = (
    scope: GameStats["scope"],
    unit: string,
    details: GameStats["details"]
  ): GameStats => ({
    scope,
    unit,
    solved: lookup.getValue(scope, "volume"),
    streak: lookup.getValue(scope, "streak"),
    bestStreak: lookup.getBest(scope, "streak"),
    details,
  });
  const count = (...args: Parameters<BadgeLookup["getValue"]>) =>
    lookup.getValue(...args).toLocaleString("en-US");

  return [
    ...words,
    game("hex", "Rounds at Magaling", [
      { label: "Live pangrams", value: count("hex", "pangrams") },
      { label: "Live rounds at Bathala", value: count("hex", "bathala") },
    ]),
    game("sudoku", "Solves", [
      {
        label: "Levels finished",
        value: `${count("sudoku", "difficulty_tour")} of 4`,
      },
      {
        label: "Best Bathala streak",
        value: lookup
          .getBest("sudoku", "bathala_streak")
          .toLocaleString("en-US"),
      },
    ]),
    game("mathinik", "Exact solves", [
      { label: "Three-step solves", value: count("mathinik", "three_steps") },
    ]),
  ];
}
