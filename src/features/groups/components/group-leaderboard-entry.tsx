import React from "react";
import { MemberRow } from "@/components/shared/member-row";
import { cn } from "@/lib/utils";
import { XIcon } from "lucide-react";
import {
  formatLeaderboardDuration,
  leaderboardDurationSeconds,
} from "../leaderboard-duration";
import {
  HexLeaderboardEntry,
  SaltongLeaderboardEntry,
} from "../queries/get-leaderboards";

interface GroupLeaderboardEntryProps {
  data: HexLeaderboardEntry | SaltongLeaderboardEntry;
  mode: string;
  isTimeTiebreaker?: boolean;
}

export function GroupLeaderboardEntry({
  data,
  mode,
  isTimeTiebreaker = false,
}: GroupLeaderboardEntryProps) {
  const isHex = mode === "hex";
  const hexData = data as HexLeaderboardEntry;
  const saltongData = data as SaltongLeaderboardEntry;
  const elapsedSeconds =
    !isHex && saltongData.solvedTurn
      ? (saltongData.elapsedSeconds ??
        leaderboardDurationSeconds(saltongData.startedAt, saltongData.endedAt))
      : null;

  return (
    <React.Fragment>
      <MemberRow
        avatarUrl={data.avatarUrl}
        displayName={`${data.displayName} ${isHex && hexData.isTopRank ? "⚡" : ""}`}
        username={data.username}
        faded={
          isHex
            ? !hexData.liveScore && !hexData.vaultScore
            : !saltongData.endedAt
        }
      />
      <div className="flex items-center justify-end gap-2">
        {elapsedSeconds !== null && (
          <span
            className={cn(
              "text-sm whitespace-nowrap tabular-nums",
              isTimeTiebreaker
                ? "text-card-foreground font-semibold"
                : "text-muted-foreground"
            )}
            aria-label={`Elapsed solve time: ${formatLeaderboardDuration(elapsedSeconds)}`}
          >
            {formatLeaderboardDuration(elapsedSeconds)}
          </span>
        )}
        {isHex ? (
          <>
            <div
              className={cn(
                "bg-muted text-muted-foreground flex items-center justify-center rounded-lg px-3 py-1.5 text-center text-lg leading-none font-bold",
                {
                  "bg-saltong-purple-100 text-purple-800":
                    hexData.liveScore > 0,
                  "bg-saltong-purple-50 text-purple-800":
                    hexData.vaultScore > 0 && !hexData.liveScore,
                }
              )}
            >
              {hexData.liveScore ?? hexData.vaultScore ?? "-"}
              {hexData.vaultScore > 0 && !hexData.liveScore ? "*" : ""}
            </div>
          </>
        ) : (
          <div
            className={cn(
              "bg-muted text-muted-foreground flex aspect-square size-8 items-center justify-center rounded-lg text-center text-lg leading-none font-bold",
              {
                "bg-saltong-green-100 text-green-800": saltongData.solvedTurn,
                "bg-saltong-red-100 text-red-800":
                  saltongData.endedAt && !saltongData.solvedTurn,
              }
            )}
          >
            {saltongData.solvedTurn && saltongData.solvedTurn}
            {!saltongData.solvedTurn && saltongData.endedAt && (
              <XIcon className="size-6" />
            )}
            {!saltongData.endedAt && "–"}
          </div>
        )}
      </div>
    </React.Fragment>
  );
}
