"use client";

import { XIcon } from "lucide-react";
import { toast } from "sonner";
import { AchievementBadge } from "../badge/achievement-badge";
import type { UnlockedAchievement } from "../saves/types";
import type { Achievement } from "../types";
import { Celebration, getUnlockColors } from "./celebration";
import styles from "./unlock.module.css";
import { getUnlockedAchievements } from "./unlocked-achievements";

const mix = (first: string, second: string, amount: number) =>
  `color-mix(in srgb, ${second} ${amount}%, ${first})`;

export function UnlockToast({
  achievements,
  onDismiss,
}: {
  achievements: Achievement[];
  onDismiss: () => void;
}) {
  const [achievement] = achievements;
  const more = achievements.length - 1;
  const { dark, bright, pale } = getUnlockColors(achievement.scope);

  return (
    <div
      role="status"
      className={`${styles.toast} dark relative h-24 w-full overflow-hidden rounded-[14px] text-white shadow-lg`}
      style={{ background: mix(dark, bright, 42) }}
    >
      <Celebration
        layout="toast"
        scope={achievement.scope}
        rayColor={mix(dark, bright, 60)}
      />
      <div className="relative flex h-full items-center gap-3 pr-1.5 pl-3">
        <span className={styles.badge}>
          <AchievementBadge achievement={achievement} size={80} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold" style={{ color: pale }}>
            {more ? `${achievements.length} unlocked` : "Achievement unlocked"}
          </div>
          <div className="line-clamp-2 text-xl leading-tight font-extrabold tracking-tight">
            {achievement.name}
          </div>
          {more > 0 && (
            <div className="text-sm" style={{ color: pale }}>
              +{more} more
            </div>
          )}
        </div>
        <button
          type="button"
          aria-label="Dismiss"
          onClick={onDismiss}
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center"
          style={{ color: pale }}
        >
          <XIcon className="size-4.5" />
        </button>
      </div>
    </div>
  );
}

/** Announces badges earned in the middle of a round, without stopping play. */
export function showUnlockToast(unlocked: UnlockedAchievement[]) {
  const achievements = getUnlockedAchievements(unlocked);
  if (!achievements.length) return;

  toast.custom(
    (id) => (
      <UnlockToast
        achievements={achievements}
        onDismiss={() => toast.dismiss(id)}
      />
    ),
    {
      duration: 4000,
      position: "top-center",
      // Below the navigation bar.
      className: "mt-12 w-full",
    }
  );
}
