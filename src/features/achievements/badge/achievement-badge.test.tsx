import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ACHIEVEMENTS, getAchievement } from "../catalog";
import { AchievementBadge } from "./achievement-badge";

const draw = (id: string, props = {}) => {
  const [scope, key] = id.split("/");
  return renderToStaticMarkup(
    <AchievementBadge achievement={getAchievement(scope, key)!} {...props} />
  );
};

describe("AchievementBadge", () => {
  it("draws every badge differently, earned and locked", () => {
    for (const locked of [false, true]) {
      const drawings = ACHIEVEMENTS.map((item) => draw(item.id, { locked }));
      expect(drawings.join("")).not.toMatch(/NaN|undefined/);
      if (!locked) expect(new Set(drawings).size).toBe(ACHIEVEMENTS.length);
    }
  });

  it("shows the number, and shortens 1,000", () => {
    expect(draw("classic/volume-250")).toContain(">250</text>");
    expect(draw("classic/volume-1000")).toContain(">1K</text>");
    expect(draw("hub/hub-sweeps-1")).toContain(">1</text>");
    expect(draw("classic/volume-1")).not.toContain("<text");
  });

  it("uses only theme colors when locked", () => {
    for (const item of ACHIEVEMENTS) {
      expect(draw(item.id, { locked: true })).not.toMatch(/"#[0-9a-f]{6}"/i);
    }
  });

  it("is hidden from screen readers unless it has a label", () => {
    expect(draw("hex/bathala-1")).toContain('aria-hidden="true"');
    const labelled = draw("hex/bathala-1", { label: "First Bathala" });
    expect(labelled).toContain('role="img"');
    expect(labelled).toContain('aria-label="First Bathala"');
  });
});
