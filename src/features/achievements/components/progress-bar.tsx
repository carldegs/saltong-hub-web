import { cn } from "@/lib/utils";
import { SCOPE_INFO } from "../games";
import { getShare, type BadgeProgress } from "../progress";

/** How far along a badge is. The count next to it says the same in text. */
export function ProgressBar({
  badge,
  className,
}: {
  badge: BadgeProgress;
  className?: string;
}) {
  const share = getShare(badge);

  return (
    <div
      aria-hidden
      className={cn(
        "h-2 w-full overflow-hidden rounded-full bg-[#E7E9EB] dark:bg-[#2D2D2D]",
        className
      )}
    >
      <div
        className={cn(
          "h-full rounded-full",
          SCOPE_INFO[badge.achievement.scope].fillClass
        )}
        style={{ width: `${share * 100}%`, minWidth: share ? 8 : 0 }}
      />
    </div>
  );
}
