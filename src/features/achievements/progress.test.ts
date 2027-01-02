import { describe, expect, it } from "vitest";
import { ACHIEVEMENTS } from "./catalog";
import {
  createBadgeLookup,
  getSweeps,
  type PlayerAchievements,
} from "./progress";
import { ACHIEVEMENT_SCOPES } from "./types";

const earn = (...ids: string[]): PlayerAchievements["earned"] =>
  ids.map((id) => {
    const [scope, key] = id.split("/");
    return { scope, key, earnedAt: null, recordedAt: "2026-10-01T00:00:00Z" };
  });
const count = (id: string, value: number, best = value) => {
  const [scope, metric] = id.split("/");
  return { scope, metric, value, best };
};
const player = (
  data: Partial<PlayerAchievements> = {}
): PlayerAchievements => ({
  earned: [],
  progress: [],
  ...data,
  today: { won: [], lost: [], hexDoneEarlier: false, ...data.today },
});
const sweepsOf = (data: PlayerAchievements) =>
  getSweeps(data, createBadgeLookup(data));
const statuses = (sweep: { steps: { status: string }[] }) =>
  sweep.steps.map((step) => step.status).join(" ");

describe("createBadgeLookup", () => {
  it("shows the hardest earned badge of each series", () => {
    const lookup = createBadgeLookup(
      player({
        earned: earn("classic/volume-1", "classic/volume-10"),
        progress: [count("classic/volume", 41)],
      })
    );
    const [wins, streak] = lookup.getSeries("classic");

    expect(wins.best.achievement.key).toBe("volume-10");
    expect(wins.earnedCount).toBe(2);
    expect(wins.next).toMatchObject({
      achievement: { key: "volume-50" },
      value: 41,
    });
    expect(streak.best.achievement.key).toBe("streak-7");
    expect(streak.best.earned).toBeUndefined();
  });

  it("suggests the closest badge, and the first one to a new player", () => {
    const progress = [count("classic/volume", 137), count("classic/streak", 6)];
    const earned = earn(
      ...["volume-1", "volume-10", "volume-50", "volume-100"].map(
        (key) => `classic/${key}`
      )
    );
    const closest = (data: PlayerAchievements) =>
      createBadgeLookup(data).getClosest(["classic"])[0].achievement.key;

    expect(closest(player({ progress, earned }))).toBe("streak-7");
    expect(closest(player())).toBe("volume-1");
  });

  it("has nothing left to suggest once every badge is earned", () => {
    const lookup = createBadgeLookup(
      player({ earned: earn(...ACHIEVEMENTS.map(({ id }) => id)) })
    );

    expect(lookup.earnedCount).toBe(132);
    expect(lookup.getClosest(ACHIEVEMENT_SCOPES)).toEqual([]);
  });

  it("ignores a badge this version doesn't know", () => {
    expect(
      createBadgeLookup(player({ earned: earn("crossword/volume-1") }))
        .earnedCount
    ).toBe(0);
  });
});

describe("getSweeps", () => {
  it("starts with the first sweep of each kind", () => {
    const [saltong, hub] = sweepsOf(player());

    expect(statuses(saltong)).toBe("open open open");
    expect(saltong.badge.key).toBe("saltong-sweep");
    expect(statuses(hub)).toBe("open open open open");
    expect(hub.badge.key).toBe("hub-sweeps-1");
  });

  it("counts today toward the streak before it's finished", () => {
    const [sweep] = sweepsOf(
      player({
        earned: earn("hub/saltong-sweep"),
        progress: [count("hub/saltong_sweep_streak", 1)],
        today: { won: ["classic", "mini"], lost: [], hexDoneEarlier: false },
      })
    );

    expect(statuses(sweep)).toBe("done done open");
    expect(sweep.badge.key).toBe("saltong-sweep-streak-3");
    expect(sweep.countToday).toBe(2);
  });

  it("doesn't count a finished sweep twice", () => {
    const [sweep] = sweepsOf(
      player({
        earned: earn("hub/saltong-sweep"),
        progress: [count("hub/saltong_sweep_streak", 2)],
        today: {
          won: ["classic", "mini", "max"],
          lost: [],
          hexDoneEarlier: false,
        },
      })
    );

    expect(sweep.countToday).toBe(2);
  });

  it("accepts any word game, and shows one that can still be won", () => {
    const today = (won: string[], lost: string[]) =>
      sweepsOf(player({ today: { won, lost, hexDoneEarlier: false } }))[1]
        .steps[0];

    expect(today(["max"], ["classic"])).toMatchObject({
      scope: "max",
      status: "done",
    });
    expect(today([], ["classic"])).toMatchObject({
      scope: "mini",
      status: "open",
    });
    expect(today([], ["classic", "mini", "max"]).status).toBe("lost");
  });

  it("waits for the next Hex round when this one was done earlier", () => {
    const [, hub] = sweepsOf(
      player({ today: { won: [], lost: [], hexDoneEarlier: true } })
    );

    expect(hub.steps[1].status).toBe("waiting");
  });
});
