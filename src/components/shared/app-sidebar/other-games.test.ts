import { describe, expect, it } from "vitest";
import { OTHER_GAMES } from "./other-games";

describe("other games sidebar menu", () => {
  it("features Singtonado and Balita of the Week with their own logos", () => {
    expect(OTHER_GAMES).toEqual([
      {
        href: "https://singtonado.com/",
        icon: "/singtonado.png",
        name: "Singtonado",
        description: "Online karaoke",
      },
      {
        href: "https://www.balitaoftheweek.com/?utm_source=saltong&utm_medium=referral&utm_content=sidebar",
        icon: "/balita/icon.svg",
        name: "Balita of the Week",
        description: "Weekly news quiz",
      },
    ]);
  });
});
