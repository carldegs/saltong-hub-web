import { Button } from "@/components/ui/button";

/** Shown in place of badges when they can't be read. */
export function AchievementsLoadError({ retryHref }: { retryHref: string }) {
  return (
    <div className="bg-card flex items-center justify-between gap-4 rounded-xl p-4 ring-1 ring-black/10 dark:ring-white/15">
      <div>
        <h2 className="pb-0 text-base font-semibold">
          Achievements didn’t load
        </h2>
        <div className="text-muted-foreground text-sm">
          Your badges are safe.
        </div>
      </div>
      <Button asChild variant="outline">
        {/* A full reload, so the badges are read again. */}
        <a href={retryHref}>Retry</a>
      </Button>
    </div>
  );
}
