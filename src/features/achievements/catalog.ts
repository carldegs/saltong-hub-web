import {
  ACHIEVEMENT_SCOPES,
  type Achievement,
  type AchievementMetric,
  type AchievementScope,
  type AchievementSeries,
  type BadgeSymbol,
  type BadgeTier,
} from "./types";

const DAY_TIERS = [7, 30, 100, 250, 500, 1000];
const COUNT_TIERS = [10, 50, 100, 250, 500, 1000];
const HEX_ROUND_TIERS = [3, 7, 15, 30, 50, 100];
const SALTONG_SWEEP_TIERS = [3, 7, 30, 100, 250, 500];
const HUB_SWEEP_TIERS = [5, 10, 25, 50, 75, 100];

const count = (value: number) => value.toLocaleString("en-US");

type Entry = Omit<Achievement, "id" | "scope">;

const single = (
  key: string,
  series: AchievementSeries,
  metric: AchievementMetric,
  name: string,
  description: string,
  symbol: BadgeSymbol,
  tier: BadgeTier,
  threshold = 1
): Entry => ({
  key,
  series,
  metric,
  threshold,
  name,
  description,
  art: { symbol, tier },
});

/** Six badges that share a symbol and count up to a bigger number each time. */
const ladder = (
  tiers: number[],
  series: AchievementSeries,
  metric: AchievementMetric,
  symbol: BadgeSymbol,
  name: (value: string) => string,
  description: (value: string) => string
): Entry[] =>
  tiers.map((threshold, index) => ({
    key: `${metric.replaceAll("_", "-")}-${threshold}`,
    series,
    metric,
    threshold,
    name: name(count(threshold)),
    description: description(count(threshold)),
    art: { symbol, tier: (index + 1) as BadgeTier, number: threshold },
  }));

const wordGame = (mode: string, lastGuess: number): Entry[] => [
  single(
    "volume-1",
    "volume",
    "volume",
    "First Win",
    `Solve one ${mode} puzzle.`,
    "sprout",
    1
  ),
  ...ladder(
    COUNT_TIERS,
    "volume",
    "volume",
    "blocks",
    (n) => `${n} Wins`,
    (n) => `Solve ${n} different ${mode} puzzles.`
  ),
  ...ladder(
    DAY_TIERS,
    "streak",
    "streak",
    "flame",
    (n) => `${n}-Day Win Streak`,
    (n) => `Win ${mode} live ${n} days in a row.`
  ),
  single(
    "first-guess-1",
    "first-guess",
    "first_guess",
    "Tsamba!",
    `Win a live ${mode} round on guess 1.`,
    "first-row",
    4
  ),
  {
    ...single(
      "first-guess-10",
      "first-guess",
      "first_guess",
      "Tsamba?",
      `Win 10 live ${mode} rounds on guess 1.`,
      "first-row",
      5,
      10
    ),
    art: { symbol: "first-row", tier: 5, number: 10 },
  },
  {
    ...single(
      "first-guess-100",
      "first-guess",
      "first_guess",
      "Hmmm?",
      `Win 100 live ${mode} rounds on guess 1.`,
      "first-row",
      6,
      100
    ),
    art: { symbol: "first-row", tier: 6, number: 100 },
  },
  single(
    "last-guess",
    "last-guess",
    "last_guess",
    "Last Guess",
    `Win a live ${mode} round on guess ${lastGuess}.`,
    "last-row",
    4
  ),
  single(
    "three-or-fewer",
    "three-or-fewer",
    "three_or_fewer",
    "Three or Fewer",
    `Win 10 live ${mode} rounds in three guesses or fewer.`,
    "three-rows",
    4,
    10
  ),
];

const hex: Entry[] = [
  single(
    "volume-1",
    "volume",
    "volume",
    "First Magaling",
    "Reach Magaling in one round.",
    "sprout",
    1
  ),
  ...ladder(
    COUNT_TIERS,
    "volume",
    "volume",
    "blocks",
    (n) => `Magaling ${n} times`,
    (n) => `Reach Magaling in ${n} different rounds.`
  ),
  ...ladder(
    HEX_ROUND_TIERS,
    "streak",
    "streak",
    "flame",
    (n) => `Magaling ${n} rounds in a row`,
    (n) => `Reach Magaling live in ${n} rounds in a row.`
  ),
  single(
    "pangrams-1",
    "pangrams",
    "pangrams",
    "First Pangram",
    "Find a word that uses every letter in a live round.",
    "pangram",
    1
  ),
  ...ladder(
    COUNT_TIERS,
    "pangrams",
    "pangrams",
    "pangram",
    (n) => `${n} Pangrams`,
    (n) => `Find ${n} pangrams in live rounds.`
  ),
  single(
    "bathala-1",
    "bathala",
    "bathala",
    "First Bathala",
    "Reach Bathala with live points in one round.",
    "bolt",
    1
  ),
  ...ladder(
    HEX_ROUND_TIERS,
    "bathala",
    "bathala_streak",
    "bolt-flame",
    (n) => `${n}-Round Bathala Streak`,
    (n) => `Reach Bathala live in ${n} rounds in a row.`
  ),
];

const sudoku: Entry[] = [
  single(
    "volume-1",
    "volume",
    "volume",
    "First Solve",
    "Complete one grid at any difficulty.",
    "sprout",
    1
  ),
  ...ladder(
    COUNT_TIERS,
    "volume",
    "volume",
    "blocks",
    (n) => `${n} Solves`,
    (n) => `Complete ${n} different rounds.`
  ),
  ...ladder(
    DAY_TIERS,
    "streak",
    "streak",
    "flame",
    (n) => `${n}-Day Solve Streak`,
    (n) => `Solve a live round ${n} days in a row.`
  ),
  ...ladder(
    DAY_TIERS,
    "bathala-streak",
    "bathala_streak",
    "bolt-flame",
    (n) => `${n}-Day Bathala Streak`,
    (n) => `Complete a live Bathala round ${n} days in a row.`
  ),
  single(
    "hard-no-hints",
    "no-hints",
    "hard_no_hints",
    "Hard Without Hints",
    "Complete a live Hard round with no hints.",
    "no-hints-hard",
    4
  ),
  single(
    "bathala-no-hints",
    "no-hints",
    "bathala_no_hints",
    "Bathala Without Hints",
    "Complete a live Bathala round with no hints.",
    "no-hints-bathala",
    6
  ),
  single(
    "difficulty-tour",
    "difficulty-tour",
    "difficulty_tour",
    "Difficulty Tour",
    "Complete Easy, Medium, Hard, and Bathala.",
    "dice",
    4,
    4
  ),
];

const mathinik: Entry[] = [
  single(
    "volume-1",
    "volume",
    "volume",
    "First Exact Solve",
    "Hit the exact target in one round.",
    "sprout",
    1
  ),
  ...ladder(
    COUNT_TIERS,
    "volume",
    "volume",
    "blocks",
    (n) => `${n} Exact Solves`,
    (n) => `Hit the exact target in ${n} different rounds.`
  ),
  ...ladder(
    DAY_TIERS,
    "streak",
    "streak",
    "flame",
    (n) => `${n}-Day Solve Streak`,
    (n) => `Hit the exact target live ${n} days in a row.`
  ),
  single(
    "three-steps",
    "three-steps",
    "three_steps",
    "Three-Step Solve",
    "Hit the target live in three operations or fewer.",
    "steps",
    4
  ),
];

const hub: Entry[] = [
  single(
    "saltong-sweep",
    "saltong-sweep",
    "saltong_sweep",
    "Saltong Sweep",
    "Win Classic, Mini, and Max live on the same day.",
    "sweep",
    1
  ),
  ...ladder(
    SALTONG_SWEEP_TIERS,
    "saltong-sweep",
    "saltong_sweep_streak",
    "sweep-flame",
    (n) => `${n}-Day Saltong Sweep Streak`,
    (n) => `Get a Saltong Sweep ${n} days in a row.`
  ),
  {
    ...single(
      "hub-sweeps-1",
      "hub-sweep",
      "hub_sweeps",
      "Hub Daily Sweep",
      "Finish a word game, Hex, Sudoku, and Mathinik live on the same day.",
      "hub-sweep",
      1
    ),
    art: { symbol: "hub-sweep", tier: 1, number: 1 },
  },
  ...ladder(
    HUB_SWEEP_TIERS,
    "hub-sweep",
    "hub_sweeps",
    "hub-sweep",
    (n) => `${n} Hub Daily Sweeps`,
    (n) => `Get a Hub Daily Sweep on ${n} different days.`
  ),
  single(
    "hub-explorer",
    "hub-explorer",
    "hub_explorer",
    "Hub Explorer",
    "Finish a word game, Hex, Sudoku, and Mathinik, on any day.",
    "compass",
    1,
    4
  ),
];

const entries: Record<AchievementScope, Entry[]> = {
  classic: wordGame("Classic", 6),
  mini: wordGame("Mini", 5),
  max: wordGame("Max", 8),
  hex,
  sudoku,
  mathinik,
  hub,
};

/** Every badge, grouped by game and ordered from easy to hard in each series. */
export const ACHIEVEMENTS: readonly Achievement[] = ACHIEVEMENT_SCOPES.flatMap(
  (scope) =>
    entries[scope].map((entry) => ({
      ...entry,
      id: `${scope}/${entry.key}`,
      scope,
    }))
);

const byId = new Map(ACHIEVEMENTS.map((item) => [item.id, item]));

export const getAchievement = (scope: string, key: string) =>
  byId.get(`${scope}/${key}`);

export const getAchievementsByScope = (scope: AchievementScope) =>
  ACHIEVEMENTS.filter((item) => item.scope === scope);

/** The badges of one game, split into its series in display order. */
export function getSeriesByScope(scope: AchievementScope) {
  const groups = new Map<AchievementSeries, Achievement[]>();
  for (const item of getAchievementsByScope(scope)) {
    groups.set(item.series, [...(groups.get(item.series) ?? []), item]);
  }
  return [...groups].map(([series, items]) => ({ series, items }));
}
