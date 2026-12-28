import { describe, expect, it } from "vitest";
import {
  publicLeaderboardRows,
  validPublicLeaderboardRequest,
} from "./public-leaderboard-utils";
import { getGroupDisplayName } from "./global-leaderboard";
import type {
  SaltongLeaderboardEntry,
  HexLeaderboardEntry,
} from "./queries/get-leaderboards";

describe("public global leaderboard", () => {
  it("renames only the global group for display", () => {
    expect(getGroupDisplayName("Global Leaderboards", "UM4HRTQ4")).toBe(
      "Leaderboards"
    );
    expect(getGroupDisplayName("Global Leaderboards", "OTHER")).toBe(
      "Global Leaderboards"
    );
  });
  it("only accepts supported games and valid non-future dates", () => {
    expect(
      validPublicLeaderboardRequest("2026-12-18", "classic", "2026-12-18")
    ).toBe(true);
    expect(
      validPublicLeaderboardRequest("2026-12-19", "classic", "2026-12-18")
    ).toBe(false);
    expect(
      validPublicLeaderboardRequest("2026-02-30", "hex", "2026-12-18")
    ).toBe(false);
    expect(
      validPublicLeaderboardRequest("2026-12-18", "private-group", "2026-12-18")
    ).toBe(false);
  });

  it("omits unfinished rounds and private timing and role details", () => {
    const row: SaltongLeaderboardEntry = {
      userId: "1",
      username: "player",
      displayName: "Player",
      avatarUrl: "avatar",
      role: "admin",
      startedAt: "private start",
      endedAt: "private end",
      solvedTurn: 3,
    };
    const results = publicLeaderboardRows(
      [row, { ...row, userId: "2", endedAt: "" }],
      "classic"
    );
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({ userId: "1", solvedTurn: 3 });
    expect(JSON.stringify(results)).not.toContain("private");
    expect(JSON.stringify(results)).not.toContain("admin");
  });

  it("exposes elapsed time without exposing timestamps", () => {
    const row: SaltongLeaderboardEntry = {
      userId: "1",
      username: "player",
      displayName: "Player",
      avatarUrl: "avatar",
      role: "member",
      startedAt: "2026-12-18T10:00:00Z",
      endedAt: "2026-12-18T10:02:14Z",
      solvedTurn: 3,
    };
    const [result] = publicLeaderboardRows([row], "classic");
    expect(result).toMatchObject({ elapsedSeconds: 134 });
    expect(JSON.stringify(result)).not.toContain("2026-12-18T10:");
  });

  it("omits hex players without scores", () => {
    const row: HexLeaderboardEntry = {
      userId: "1",
      username: "player",
      displayName: "Player",
      avatarUrl: "avatar",
      role: "member",
      startedAt: "private",
      liveScore: 7,
      vaultScore: 0,
      isTopRank: false,
    };
    const results = publicLeaderboardRows(
      [row, { ...row, userId: "2", liveScore: 0 }],
      "hex"
    );
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({ userId: "1", liveScore: 7 });
    expect(JSON.stringify(results)).not.toContain("private");
  });
});
