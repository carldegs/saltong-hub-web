import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/components/home-navbar-brand", () => ({
  default: () => createElement("div"),
}));
vi.mock("@/components/shared/navbar", () => ({
  Navbar: ({ children }: { children: ReactNode }) =>
    createElement("div", null, children),
}));

import BalitaPage, { metadata } from "./page";

describe("Balita of the Week landing page", () => {
  it("links to the quiz and explains it, without leaving on its own", () => {
    const markup = renderToStaticMarkup(createElement(BalitaPage));

    expect(markup).toContain('href="https://www.balitaoftheweek.com/?');
    expect(markup).toContain("How it works");
    expect(markup).not.toContain("Taking you there");
  });

  it("can appear in search results", () => {
    expect(metadata).toMatchObject({
      alternates: { canonical: "https://saltong.com/balita" },
      robots: { index: true, follow: true },
    });
  });
});
