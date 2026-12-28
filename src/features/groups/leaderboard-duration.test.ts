import { describe, expect, it } from "vitest";
import {
  formatLeaderboardDuration,
  sortLeaderboardBySolveTime,
} from "./leaderboard-duration";

describe("leaderboard solve times", () => {
  it("sorts equal guess counts by displayed elapsed seconds and keeps failures last", () => {
    const row = (
      id: string,
      solvedTurn: number | null,
      endedAt: string | null
    ) => ({
      id,
      solvedTurn,
      startedAt: "2026-01-01T00:00:00Z",
      endedAt,
    });
    const rows = [
      row("slow", 3, "2026-01-01T00:02:14Z"),
      row("failed", null, "2026-01-01T00:01:00Z"),
      row("fast", 3, "2026-01-01T00:00:45Z"),
      row("fewer", 2, "2026-01-01T00:10:00Z"),
      row("invalid", 3, null),
    ];
    expect(sortLeaderboardBySolveTime(rows).map((r) => r.id)).toEqual([
      "fewer",
      "fast",
      "slow",
      "invalid",
      "failed",
    ]);
    expect(rows[0].id).toBe("slow");
  });
  it("formats seconds with optional hours and retains intervening zeroes", () => {
    expect(formatLeaderboardDuration(5)).toBe("0:05");
    expect(formatLeaderboardDuration(134)).toBe("2:14");
    expect(formatLeaderboardDuration(3605)).toBe("1:00:05");
  });
});
