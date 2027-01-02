import { describe, expect, it } from "vitest";
import { createBadgeLookup } from "@/features/achievements/progress";
import { getGameStats, type WordStats } from "./game-stats";

const classic: WordStats = {
  mode: "classic",
  totalWins: 4,
  totalLosses: 1,
  currentWinStreak: 4,
  longestWinStreak: 3,
  winTurns: [0, 1, 2, 1],
};
const lookup = (
  progress: Parameters<typeof createBadgeLookup>[0]["progress"] = []
) =>
  createBadgeLookup({
    earned: [],
    progress,
    today: { won: [], lost: [], hexDoneEarlier: false },
  });

describe("getGameStats", () => {
  it("works out win rate and average turns", () => {
    const [stats] = getGameStats([classic], lookup());

    expect(stats.solved).toBe(4);
    expect(stats.details.map(({ value }) => value)).toEqual(["80%", "3.0"]);
    expect(stats.turns).toEqual([0, 1, 2, 1, 0, 0]);
  });

  it("shows a streak only while it's still going", () => {
    const [stats] = getGameStats(
      [classic],
      lookup([{ scope: "classic", metric: "streak", value: 0, best: 9 }])
    );

    expect(stats).toMatchObject({ streak: 0, bestStreak: 9 });
  });

  it("covers every game for a new player", () => {
    const games = getGameStats([], lookup());

    expect(games).toHaveLength(6);
    expect(games.every(({ solved }) => solved === 0)).toBe(true);
    expect(JSON.stringify(games)).not.toMatch(/NaN|null/);
  });

  it("still has word games when badges can't load", () => {
    const games = getGameStats([classic], null);

    expect(games.map(({ scope }) => scope)).toEqual(["classic", "mini", "max"]);
    expect(games[0].streak).toBe(4);
  });
});
