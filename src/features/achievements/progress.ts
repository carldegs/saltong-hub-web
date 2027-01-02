import { ACHIEVEMENTS, getAchievement, getSeriesByScope } from "./catalog";
import type {
  Achievement,
  AchievementMetric,
  AchievementScope,
  AchievementSeries,
} from "./types";

export type EarnedBadge = {
  scope: string;
  key: string;
  /** Empty when older rounds prove the badge but not when it was earned. */
  earnedAt: string | null;
  recordedAt: string;
};

export type PlayerAchievements = {
  earned: EarnedBadge[];
  /** A streak's `value` is the one still going. `best` is the longest ever. */
  progress: { scope: string; metric: string; value: number; best: number }[];
  today: {
    /** Word modes and games finished live today. */
    won: string[];
    lost: string[];
    /** The current Hex round was finished on an earlier day. */
    hexDoneEarlier: boolean;
  };
};

export type BadgeProgress = {
  achievement: Achievement;
  earned?: EarnedBadge;
  value: number;
};

/** What a game's card calls each of its series. */
const SERIES_LABELS: Record<AchievementSeries, string> = {
  volume: "Wins",
  streak: "Streak",
  "first-guess": "First guesses",
  "last-guess": "Last guess",
  "three-or-fewer": "Three or fewer",
  bathala: "Bathala",
  "bathala-streak": "Bathala streak",
  pangrams: "Pangrams",
  "no-hints": "No hints",
  "difficulty-tour": "Every level",
  "three-steps": "Three steps",
  "saltong-sweep": "Saltong Sweep",
  "hub-sweep": "Hub Daily Sweep",
  "hub-explorer": "Hub Explorer",
};

export function getSeriesLabel(
  scope: AchievementScope,
  series: AchievementSeries
) {
  if (series === "volume") {
    if (scope === "hex") return "Magaling";
    if (scope === "sudoku" || scope === "mathinik") return "Solves";
  }
  return SERIES_LABELS[series];
}

/** Looks up what a player has earned and how far along they are. */
export function createBadgeLookup(data: PlayerAchievements) {
  const earned = new Map(
    data.earned.map((item) => [`${item.scope}/${item.key}`, item])
  );
  const values = new Map(
    data.progress.map((item) => [`${item.scope}/${item.metric}`, item])
  );

  const getValue = (scope: AchievementScope, metric: AchievementMetric) =>
    values.get(`${scope}/${metric}`)?.value ?? 0;

  const get = (achievement: Achievement): BadgeProgress => ({
    achievement,
    earned: earned.get(achievement.id),
    value: Math.min(
      getValue(achievement.scope, achievement.metric),
      achievement.threshold
    ),
  });

  /** One game's badges by series, each with the one to show for it. */
  const getSeries = (scope: AchievementScope) =>
    getSeriesByScope(scope).map(({ series, items }) => {
      const badges = items.map(get);
      return {
        series,
        label: getSeriesLabel(scope, series),
        badges,
        earnedCount: badges.filter((badge) => badge.earned).length,
        /** The hardest one earned, or the first one to go for. */
        best: badges.findLast((badge) => badge.earned) ?? badges[0],
        next: badges.find((badge) => !badge.earned),
      };
    });

  /** The badges in these games a player is closest to, closest first. */
  const getClosest = (scopes: readonly AchievementScope[]) =>
    scopes
      .flatMap(getSeries)
      .flatMap(({ next }) => (next ? [next] : []))
      .sort((a, b) => getShare(b) - getShare(a));

  return {
    get,
    getSeries,
    getClosest,
    getValue,
    getBest: (scope: AchievementScope, metric: AchievementMetric) =>
      values.get(`${scope}/${metric}`)?.best ?? 0,
    earnedCount: ACHIEVEMENTS.filter((item) => earned.has(item.id)).length,
  };
}

export type BadgeLookup = ReturnType<typeof createBadgeLookup>;

/** How much of a badge is done, from 0 to 1. */
export const getShare = ({ achievement, value }: BadgeProgress) =>
  Math.min(value / achievement.threshold, 1);

export type SweepStep = {
  scope: AchievementScope;
  label: string;
  /** `lost` and `waiting` can't be finished today. */
  status: "done" | "open" | "lost" | "waiting";
};

export type Sweep = {
  title: string;
  steps: SweepStep[];
  /** What finishing today counts toward. */
  badge: Achievement;
  /** The count after finishing today. */
  countToday: number;
};

/** What's done and left today for each of the two sweeps. */
export function getSweeps(
  { today }: PlayerAchievements,
  lookup: BadgeLookup
): [Sweep, Sweep] {
  const won = (key: string) => today.won.includes(key);
  const modes = [
    ["classic", "Classic"],
    ["mini", "Mini"],
    ["max", "Max"],
  ] as const;

  const wordSteps = modes.map(([scope, label]): SweepStep => {
    const lost = today.lost.includes(scope);
    return {
      scope,
      label,
      status: won(scope) ? "done" : lost ? "lost" : "open",
    };
  });
  // Any word game will do, so show the one that's done or still to play.
  const anyWord =
    wordSteps.find((step) => step.status === "done") ??
    wordSteps.find((step) => step.status === "open") ??
    wordSteps[0];

  const hubSteps: SweepStep[] = [
    { ...anyWord, label: "Any word" },
    {
      scope: "hex",
      label: "Hex",
      status: won("hex") ? "done" : today.hexDoneEarlier ? "waiting" : "open",
    },
    {
      scope: "sudoku",
      label: "Sudoku",
      status: won("sudoku") ? "done" : "open",
    },
    {
      scope: "mathinik",
      label: "Mathinik",
      status: won("mathinik") ? "done" : "open",
    },
  ];

  const build = (
    title: string,
    steps: SweepStep[],
    first: string,
    metric: AchievementMetric
  ): Sweep => {
    const done = steps.every((step) => step.status === "done");
    const count = lookup.getValue("hub", metric) + (done ? 0 : 1);
    const firstBadge = getAchievement("hub", first)!;
    // Keep showing a badge that finishing today earns.
    const next =
      ACHIEVEMENTS.find(
        (item) =>
          item.scope === "hub" &&
          item.metric === metric &&
          item.threshold >= count &&
          !lookup.get(item).earned
      ) ?? ACHIEVEMENTS.findLast((item) => item.metric === metric)!;

    return {
      title,
      steps,
      badge: lookup.get(firstBadge).earned ? next : firstBadge,
      countToday: count,
    };
  };

  return [
    build("Saltong Sweep", wordSteps, "saltong-sweep", "saltong_sweep_streak"),
    build("Hub Daily Sweep", hubSteps, "hub-sweeps-1", "hub_sweeps"),
  ];
}
