import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { getAchievement } from "../catalog";
import type { Achievement } from "../types";
import { RoundAchievementsView } from "./round-achievements";
import type { RoundUnlocks } from "./round-unlocks";
import { UnlockToast } from "./unlock-toast";

vi.mock("@/providers/modal/modal-provider", () => ({
  useModalStore: () => () => {},
}));

const render = (state: RoundUnlocks, onlyUnlocks = false) =>
  renderToStaticMarkup(
    <RoundAchievementsView state={state} onlyUnlocks={onlyUnlocks} />
  );

const win = { scope: "classic", key: "volume-1" };
const streak = { scope: "classic", key: "streak-7" };
const wins10 = { scope: "classic", key: "volume-10" };
const century = { scope: "classic", key: "volume-100" };
const sudokuWins = { scope: "sudoku", key: "volume-100" };
const maxWin = { scope: "max", key: "volume-1" };
const lastGuess = { scope: "classic", key: "last-guess" };

describe("RoundAchievementsView", () => {
  it("shows one badge with its rule", () => {
    const html = render({ status: "saved", unlocked: [win] });
    expect(html).toContain("Achievement unlocked");
    expect(html).toContain(getAchievement("classic", "volume-1")!.description);
    expect(html).toContain('href="/achievements"');
  });

  it("shows three of several badges and counts the rest", () => {
    const html = render({
      status: "saved",
      unlocked: [win, streak, lastGuess, maxWin],
    });
    expect(html).toContain("4 unlocked");
    expect(html).toContain("+1 more");
  });

  it("puts the rarest badge first", () => {
    const html = render({ status: "saved", unlocked: [win, sudokuWins] });
    const at = (scope: "classic" | "sudoku", key: string) =>
      html.indexOf(getAchievement(scope, key)!.name);
    expect(at("sudoku", "volume-100")).toBeLessThan(at("classic", "volume-1"));
  });

  it("keeps only the highest level of each achievement", () => {
    const wins = render({ status: "saved", unlocked: [win, century, wins10] });
    expect(wins).toContain("Achievement unlocked");
    expect(wins).toContain(getAchievement("classic", "volume-100")!.name);
    expect(wins).not.toContain(getAchievement("classic", "volume-1")!.name);

    const mixed = render({
      status: "saved",
      unlocked: [win, wins10, streak, sudokuWins],
    });
    expect(mixed).toContain("3 unlocked");
    expect(mixed).not.toContain(getAchievement("classic", "volume-1")!.name);
  });

  it("shows nothing when a saved round earned no badges", () => {
    expect(render({ status: "saved", unlocked: [] })).toBe("");
  });

  it("ignores badges this version doesn't know", () => {
    expect(
      render({ status: "saved", unlocked: [{ scope: "chess", key: "mate" }] })
    ).toBe("");
  });

  it("says when the result is saving, and offers Retry when that can help", () => {
    expect(render({ status: "saving", unlocked: [] })).toContain(
      "Saving your result"
    );
    const failed = (reason: "failed" | "signed-out" | "invalid") =>
      render({
        status: "failed",
        unlocked: [],
        failure: { reason, retry: () => {} },
      });
    expect(failed("failed")).toContain("Retry");
    expect(failed("signed-out")).not.toContain("Retry");
    expect(failed("invalid")).not.toContain("Retry");
  });

  it("keeps save progress out of results that save every word", () => {
    expect(render({ status: "saving", unlocked: [] }, true)).toBe("");
  });
});

describe("UnlockToast", () => {
  const toastFor = (achievements: Achievement[]) =>
    renderToStaticMarkup(
      <UnlockToast achievements={achievements} onDismiss={() => {}} />
    );

  it("names the first badge and counts the rest", () => {
    const first = getAchievement("hex", "volume-1")!;
    expect(toastFor([first])).toContain("Achievement unlocked");
    const both = toastFor([first, getAchievement("hex", "volume-10")!]);
    expect(both).toContain("2 unlocked");
    expect(both).toContain("+1 more");
    expect(both).toContain('aria-label="Dismiss"');
  });
});
