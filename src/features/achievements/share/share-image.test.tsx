import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ACHIEVEMENTS } from "../catalog";
import { ShareImage } from "./share-image";

const draw = (count: number) =>
  renderToStaticMarkup(
    <ShareImage achievements={ACHIEVEMENTS.slice(0, count)} label="Badges" />
  );

describe("ShareImage", () => {
  it("draws every badge", () => {
    for (const achievement of ACHIEVEMENTS) {
      const html = renderToStaticMarkup(
        <ShareImage achievements={[achievement]} label={achievement.name} />
      );
      expect(html).not.toMatch(/NaN|undefined/);
    }
  });

  it("shows up to three badges and counts the rest", () => {
    expect(draw(3)).toContain("3 new badges");
    expect(draw(3)).not.toContain("more");
    expect(draw(5)).toContain("5 new badges");
    expect(draw(5)).toContain("+2 more");
  });
});
