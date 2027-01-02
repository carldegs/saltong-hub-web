import { getAchievement } from "../catalog";
import type { UnlockedAchievement } from "../saves/types";
import type { Achievement } from "../types";

/**
 * The badges behind a save's answer, with the rarest first. When one result
 * earns several levels, such as a returning player's 10, 50 and 100 wins, this
 * keeps only the highest.
 */
export function getUnlockedAchievements(unlocked: UnlockedAchievement[]) {
  const best = new Map<string, Achievement>();
  for (const { scope, key } of unlocked) {
    const achievement = getAchievement(scope, key);
    if (!achievement) continue;
    const kind = `${scope}/${achievement.metric}`;
    const other = best.get(kind);
    if (!other || achievement.threshold > other.threshold) {
      best.set(kind, achievement);
    }
  }

  return [...best.values()].sort((a, b) => b.art.tier - a.art.tier);
}
