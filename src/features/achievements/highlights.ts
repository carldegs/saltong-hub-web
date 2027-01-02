import { ACHIEVEMENTS } from "./catalog";
import type { BadgeLookup, BadgeProgress } from "./progress";
import { ACHIEVEMENT_SCOPES } from "./types";

/** Badges without a date go last. */
const byNewest = (a: BadgeProgress, b: BadgeProgress) =>
  (b.earned?.earnedAt ?? "").localeCompare(a.earned?.earnedAt ?? "");

/** The rarest badges first, then the newest. Shows each kind only once. */
export const getBestBadges = (lookup: BadgeLookup, limit: number) =>
  ACHIEVEMENT_SCOPES.flatMap(lookup.getSeries)
    .map((series) => series.best)
    .filter((badge) => badge.earned)
    .sort(
      (a, b) =>
        b.achievement.art.tier - a.achievement.art.tier || byNewest(a, b)
    )
    .filter(
      ({ achievement }, index, all) =>
        all.findIndex(
          (item) => item.achievement.series === achievement.series
        ) === index
    )
    .slice(0, limit);

export const getLatestBadges = (lookup: BadgeLookup, limit: number) =>
  ACHIEVEMENTS.map(lookup.get)
    .filter((badge) => badge.earned)
    .sort(byNewest)
    .slice(0, limit);

/** The closest badge from each game, closest first. */
export const getClosestBadges = (lookup: BadgeLookup, limit: number) =>
  lookup
    .getClosest(ACHIEVEMENT_SCOPES)
    .filter(
      ({ achievement }, index, all) =>
        all.findIndex(
          (item) => item.achievement.scope === achievement.scope
        ) === index
    )
    .slice(0, limit);
