import { ChevronDownIcon, FlameIcon, PlayIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PANEL_CLASS } from "@/features/achievements/components/scope-card";
import { ScopeIcon } from "@/features/achievements/components/scope-icon";
import { formatCount } from "@/features/achievements/format";
import { SCOPE_INFO } from "@/features/achievements/games";
import { cn } from "@/lib/utils";
import type { GameStats } from "./game-stats";
import { TurnsChart } from "./turns-chart";

const COLUMNS =
  "grid grid-cols-[32px_minmax(0,1fr)_minmax(40px,auto)_minmax(54px,auto)_18px] items-center gap-2 px-4 @3xl/main:grid-cols-[36px_minmax(0,1fr)_72px_72px_72px_20px] @3xl/main:gap-3 @3xl/main:px-6";

function GameDetails({ game }: { game: GameStats }) {
  const { scope, details, turns, bestStreak, solved } = game;
  const { playPath, shortName, titleClass } = SCOPE_INFO[scope];

  return (
    <div className="flex flex-col gap-5 px-4 pt-1 pb-5 @3xl/main:flex-row @3xl/main:items-start @3xl/main:gap-8 @3xl/main:pr-6 @3xl/main:pb-6 @3xl/main:pl-18">
      <div className="flex justify-between gap-3 @3xl/main:order-2 @3xl/main:flex-1 @3xl/main:flex-wrap @3xl/main:justify-start @3xl/main:gap-4">
        {details.map(({ label, value }) => (
          <div key={label} className="@3xl/main:min-w-33">
            <div className="text-2xl font-bold tracking-tight">{value}</div>
            <div className="text-muted-foreground text-sm">{label}</div>
          </div>
        ))}
        <div className="@3xl/main:hidden">
          <div className="text-2xl font-bold tracking-tight">
            {formatCount(bestStreak)}
          </div>
          <div className="text-muted-foreground text-sm">Best streak</div>
        </div>
        <Button asChild className="hidden h-11 w-33 @3xl/main:flex">
          <Link
            prefetch={false}
            href={playPath}
            aria-label={`Play ${shortName}`}
          >
            <PlayIcon />
            Play
          </Link>
        </Button>
      </div>
      {turns && solved > 0 && (
        <div className="@3xl/main:flex-2">
          <h3 className="text-sm font-semibold">Turns to win</h3>
          <div className={titleClass}>
            <TurnsChart turns={turns} />
          </div>
        </div>
      )}
      <Button asChild className="h-11 @3xl/main:hidden">
        <Link prefetch={false} href={playPath}>
          <PlayIcon />
          Play {shortName}
        </Link>
      </Button>
    </div>
  );
}

/** Each game's totals. Opening one shows more, and closes the others. */
export function GamesPanel({
  games,
  className,
}: {
  games: GameStats[];
  className?: string;
}) {
  return (
    <section className={cn(PANEL_CLASS, "overflow-hidden pb-1", className)}>
      <h2 className="px-4 pt-4 pb-1.5 text-[22px] font-bold tracking-tight @3xl/main:px-6 @3xl/main:pt-5.5">
        Games
      </h2>
      <div
        aria-hidden
        className={cn(COLUMNS, "text-muted-foreground text-right text-[13px]")}
      >
        <span className="col-start-3">Solved</span>
        <span>Streak</span>
        <span className="hidden @3xl/main:block">Best</span>
      </div>
      {games.map((game, index) => {
        const { name, titleClass } = SCOPE_INFO[game.scope];
        const number =
          "text-right text-[17px] font-semibold tabular-nums whitespace-nowrap";
        return (
          <details
            key={game.scope}
            name="profile-games"
            open={index === 0}
            className="group border-t first-of-type:border-t-0"
          >
            <summary
              className={cn(
                COLUMNS,
                "min-h-17 cursor-pointer list-none [&::-webkit-details-marker]:hidden"
              )}
            >
              <ScopeIcon scope={game.scope} />
              <span className="min-w-0">
                <span
                  className={cn(
                    "block text-[15px] leading-snug font-bold tracking-tight @3xl/main:text-[17px]",
                    titleClass
                  )}
                >
                  {name}
                </span>
                <span className="text-muted-foreground block text-[13px]">
                  {game.unit}
                </span>
              </span>
              <span className={number}>{formatCount(game.solved)}</span>
              <span
                className={cn(number, "flex items-center justify-end gap-1")}
              >
                <FlameIcon
                  aria-hidden
                  className={cn(
                    "size-4",
                    game.streak
                      ? "fill-[#F59E0B] text-[#F59E0B]"
                      : "text-muted-foreground"
                  )}
                />
                <span className="sr-only">Streak </span>
                {formatCount(game.streak)}
              </span>
              <span className={cn(number, "hidden @3xl/main:block")}>
                <span className="sr-only">Best streak </span>
                {formatCount(game.bestStreak)}
              </span>
              <ChevronDownIcon
                aria-hidden
                className="text-muted-foreground size-4.5 group-open:rotate-180"
              />
            </summary>
            <GameDetails game={game} />
          </details>
        );
      })}
    </section>
  );
}
