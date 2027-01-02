import { describe, expect, it } from "vitest";
import { getAchievementsByScope } from "./catalog";
import { createBadgeLookup } from "./progress";
import { getSections } from "./sections";
import { ACHIEVEMENT_SCOPES } from "./types";

describe("getSections", () => {
  const today = { won: [], lost: [], hexDoneEarlier: false };
  const lookup = createBadgeLookup({
    earned: [
      { scope: "classic", key: "last-guess", earnedAt: null, recordedAt: "" },
    ],
    progress: [],
    today,
  });

  it.each(ACHIEVEMENT_SCOPES)("shows every %s badge once", (scope) => {
    const shown = getSections(lookup, scope).flatMap(({ badges }) =>
      badges.map(({ achievement }) => achievement.id)
    );
    const all = getAchievementsByScope(scope).map(({ id }) => id);

    expect(shown.toSorted()).toEqual(all.toSorted());
  });

  it("counts earned badges and marks the next one in each series", () => {
    const guesses = getSections(lookup, "classic")[2];

    expect(guesses.earnedCount).toBe(1);
    expect(
      guesses.badges
        .filter(({ isNext }) => isNext)
        .map(({ achievement }) => achievement.key)
    ).toEqual(["first-guess-1", "three-or-fewer"]);
  });
});
