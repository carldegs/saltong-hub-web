/** The game, mode, or group of games a badge belongs to. */
export const ACHIEVEMENT_SCOPES = [
  "classic",
  "mini",
  "max",
  "hex",
  "sudoku",
  "mathinik",
  "hub",
] as const;

export type AchievementScope = (typeof ACHIEVEMENT_SCOPES)[number];

/**
 * What a badge counts. The database works out the same numbers from saved
 * rounds, and a badge is earned once its number reaches the threshold.
 */
export type AchievementMetric =
  | "volume"
  | "streak"
  | "first_guess"
  | "last_guess"
  | "three_or_fewer"
  | "bathala"
  | "bathala_streak"
  | "pangrams"
  | "hard_no_hints"
  | "bathala_no_hints"
  | "difficulty_tour"
  | "three_steps"
  | "saltong_sweep"
  | "saltong_sweep_streak"
  | "hub_sweeps"
  | "hub_explorer";

/** Badges of one series share a symbol and sit together, from easy to hard. */
export type AchievementSeries =
  | "volume"
  | "streak"
  | "first-guess"
  | "last-guess"
  | "three-or-fewer"
  | "bathala"
  | "bathala-streak"
  | "pangrams"
  | "no-hints"
  | "difficulty-tour"
  | "three-steps"
  | "saltong-sweep"
  | "hub-sweep"
  | "hub-explorer";

export type BadgeSymbol =
  | "sprout"
  | "blocks"
  | "flame"
  | "first-row"
  | "last-row"
  | "three-rows"
  | "bolt"
  | "bolt-flame"
  | "pangram"
  | "no-hints-hard"
  | "no-hints-bathala"
  | "dice"
  | "steps"
  | "sweep"
  | "sweep-flame"
  | "hub-sweep"
  | "compass";

/** From easiest to hardest. The last one has the four-color Hub edge. */
export type BadgeTier = 1 | 2 | 3 | 4 | 5 | 6;

export type Achievement = {
  /** Stable across releases: `scope/key`. */
  id: string;
  scope: AchievementScope;
  /** Unique within its scope. Saved with each award, so never rename one. */
  key: string;
  series: AchievementSeries;
  metric: AchievementMetric;
  threshold: number;
  name: string;
  /** How to earn it. */
  description: string;
  art: { symbol: BadgeSymbol; tier: BadgeTier; number?: number };
};
