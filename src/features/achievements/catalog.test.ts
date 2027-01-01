import { describe, expect, it } from "vitest";
import { SALTONG_CONFIG } from "@/features/saltong/config";
import {
  ACHIEVEMENTS,
  getAchievement,
  getAchievementsByScope,
  getSeriesByScope,
} from "./catalog";
import { ACHIEVEMENT_SCOPES } from "./types";

describe("achievement catalog", () => {
  it("has 132 badges, split as planned", () => {
    const counts = Object.fromEntries(
      ACHIEVEMENT_SCOPES.map((scope) => [
        scope,
        getAchievementsByScope(scope).length,
      ])
    );
    expect(ACHIEVEMENTS).toHaveLength(132);
    expect(counts).toEqual({
      classic: 18,
      mini: 18,
      max: 18,
      hex: 27,
      sudoku: 22,
      mathinik: 14,
      hub: 15,
    });
  });

  it("gives every badge its own id, and its own name within a game", () => {
    expect(new Set(ACHIEVEMENTS.map((item) => item.id)).size).toBe(132);
    for (const scope of ACHIEVEMENT_SCOPES) {
      const names = getAchievementsByScope(scope).map((item) => item.name);
      expect(new Set(names).size).toBe(names.length);
    }
  });

  it("uses ids that are safe in a web address", () => {
    for (const item of ACHIEVEMENTS) {
      expect(item.id).toMatch(/^[a-z]+\/[a-z0-9-]+$/);
    }
  });

  it("orders each metric from the smallest threshold to the largest", () => {
    for (const scope of ACHIEVEMENT_SCOPES) {
      const last = new Map<string, number>();
      for (const item of getAchievementsByScope(scope)) {
        expect(item.threshold).toBeGreaterThan(last.get(item.metric) ?? 0);
        last.set(item.metric, item.threshold);
      }
    }
  });

  it("uses the approved names", () => {
    expect(getAchievement("classic", "first-guess-1")?.name).toBe("Tsamba!");
    expect(getAchievement("mini", "first-guess-10")?.name).toBe("Tsamba?");
    expect(getAchievement("max", "first-guess-100")?.name).toBe("Hmmm?");
    expect(getAchievement("hex", "volume-1000")?.name).toBe(
      "Magaling 1,000 times"
    );
    expect(getAchievement("hex", "streak-3")?.name).toBe(
      "Magaling 3 rounds in a row"
    );
    expect(getAchievement("hex", "nope")).toBeUndefined();
  });

  it("names the real last guess in each word game", () => {
    for (const mode of ["classic", "mini", "max"] as const) {
      expect(getAchievement(mode, "last-guess")?.description).toContain(
        `guess ${SALTONG_CONFIG.modes[mode].maxTries}.`
      );
    }
  });

  it("groups Hex into the four series shown on its card", () => {
    expect(
      getSeriesByScope("hex").map(({ series, items }) => [series, items.length])
    ).toEqual([
      ["volume", 7],
      ["streak", 6],
      ["pangrams", 7],
      ["bathala", 7],
    ]);
  });
});
