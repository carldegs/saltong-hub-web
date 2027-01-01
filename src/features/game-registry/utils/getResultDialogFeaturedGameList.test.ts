import { describe, expect, it } from "vitest";
import { getResultDialogFeaturedGameList } from "./getResultDialogFeaturedGameList";

describe("getResultDialogFeaturedGameList", () => {
  it("groups the Saltong modes ahead of Hex, Mathinik, and Sudoku", () => {
    const { saltong, games } = getResultDialogFeaturedGameList("classic");

    expect(saltong.map((game) => game.id)).toEqual(["classic", "max", "mini"]);
    expect(saltong[0]).toMatchObject({ href: "/play/vault", isVault: true });
    expect(games.map((game) => game.id)).toEqual(["hex", "mathinik", "sudoku"]);
    expect(games.filter((game) => game.isNew).map((game) => game.id)).toEqual([
      "mathinik",
      "sudoku",
    ]);
  });

  it("uses the current game's vault in its usual slot", () => {
    const { saltong, games } = getResultDialogFeaturedGameList("sudoku");

    expect(saltong[0]).toMatchObject({ href: "/play", isVault: false });
    expect(games[1]).toMatchObject({ isNew: true, href: "/play/mathinik" });
    expect(games[2]).toMatchObject({
      href: "/play/sudoku/vault",
      isVault: true,
      isNew: false,
    });
  });
});
