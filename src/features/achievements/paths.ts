import type { Achievement, AchievementScope } from "./types";

/** Links between one player's achievement pages. */
export const getAchievementsPath = (
  username: string,
  scope?: AchievementScope
) => `/u/${username}/achievements${scope ? `/${scope}` : ""}`;

export const getBadgePath = (
  username: string,
  { scope, key }: Pick<Achievement, "scope" | "key">
) => `${getAchievementsPath(username, scope)}/${key}`;
