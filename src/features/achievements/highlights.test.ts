import { describe, expect, it } from "vitest";
import { getBestBadges, getClosestBadges, getLatestBadges } from "./highlights";
import { createBadgeLookup, type BadgeProgress } from "./progress";

const earn = (id: string, earnedAt: string | null) => {
  const [scope, key] = id.split("/");
  return { scope, key, earnedAt, recordedAt: "2026-10-01T00:00:00Z" };
};
const ids = (badges: BadgeProgress[]) =>
  badges.map(({ achievement }) => achievement.id);

const lookup = createBadgeLookup({
  earned: [
    earn("classic/volume-1", "2026-03-01T00:00:00Z"),
    earn("classic/volume-10", "2026-03-04T00:00:00Z"),
    earn("classic/last-guess", "2026-04-01T00:00:00Z"),
    earn("mini/last-guess", "2026-05-01T00:00:00Z"),
    earn("hex/volume-1", null),
  ],
  progress: [
    { scope: "classic", metric: "volume", value: 45, best: 45 },
    { scope: "classic", metric: "streak", value: 6, best: 6 },
    { scope: "sudoku", metric: "volume", value: 0, best: 0 },
  ],
  today: { won: [], lost: [], hexDoneEarlier: false },
});

describe("profile highlights", () => {
  it("puts the rarest badges first, then the newest, one of each kind", () => {
    expect(ids(getBestBadges(lookup, 5))).toEqual([
      "mini/last-guess",
      "classic/volume-10",
    ]);
    expect(getBestBadges(lookup, 1)).toHaveLength(1);
  });

  it("puts badges with no date after the latest ones", () => {
    expect(ids(getLatestBadges(lookup, 5))).toEqual([
      "mini/last-guess",
      "classic/last-guess",
      "classic/volume-10",
      "classic/volume-1",
      "hex/volume-1",
    ]);
  });

  it("suggests the closest badge from different games", () => {
    const closest = getClosestBadges(lookup, 3);

    expect(closest[0].achievement.id).toBe("classic/volume-50");
    expect(
      new Set(closest.map(({ achievement }) => achievement.scope)).size
    ).toBe(3);
  });
});
