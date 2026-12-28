import { leaderboardDurationSeconds } from "./leaderboard-duration";
import {
  HexLeaderboardEntry,
  SaltongLeaderboardEntry,
} from "./queries/get-leaderboards";

export function validPublicLeaderboardRequest(
  date: string,
  mode: string,
  today: string
) {
  if (!["classic", "mini", "max", "hex"].includes(mode)) return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > today || date < "2022-01-01")
    return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date
  );
}

export function publicLeaderboardRows(
  rows: (HexLeaderboardEntry | SaltongLeaderboardEntry)[],
  mode: string
): (HexLeaderboardEntry | SaltongLeaderboardEntry)[] {
  if (mode === "hex") {
    return (rows as HexLeaderboardEntry[])
      .filter((row) => !!row.liveScore || !!row.vaultScore)
      .map(
        ({
          userId,
          username,
          displayName,
          avatarUrl,
          liveScore,
          vaultScore,
          isTopRank,
        }) => ({
          userId,
          username,
          displayName,
          avatarUrl,
          liveScore,
          vaultScore,
          isTopRank,
          role: "",
          startedAt: "",
        })
      );
  }
  return (rows as SaltongLeaderboardEntry[])
    .filter((row) => !!row.endedAt)
    .map(
      ({
        userId,
        username,
        displayName,
        avatarUrl,
        solvedTurn,
        startedAt,
        endedAt,
      }) => ({
        userId,
        username,
        displayName,
        avatarUrl,
        solvedTurn,
        elapsedSeconds: solvedTurn
          ? leaderboardDurationSeconds(startedAt, endedAt)
          : null,
        endedAt: "completed",
        role: "",
        startedAt: "",
      })
    );
}
