import { describe, expect, it, vi } from "vitest";

vi.mock("../actions", () => ({}));

import { isHintTracked } from "./use-hint-tracking";

describe("isHintTracked", () => {
  it.each([
    ["hard", "2027-01-02", true],
    ["bathala", "2027-01-02", true],
    ["easy", "2027-01-02", false],
    ["medium", "2027-01-02", false],
    ["hard", "2027-01-01", false],
  ] as const)("%s on %s: %s", (mode, date, tracked) => {
    expect(isHintTracked(date, mode, "2027-01-02")).toBe(tracked);
  });
});
