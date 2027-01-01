import { describe, expect, it, vi } from "vitest";
import type { SaltongUserRound } from "../types";

vi.mock("../actions", () => ({ saveSaltongRound: vi.fn() }));

import { withPendingSaltongSave } from "./checked-save";

const round = (grid: string, endedAt: string | null = null) =>
  ({ grid, endedAt }) as SaltongUserRound;
const pending = (grid: string) => ({ round: round(grid), saveRef: "ref" });

describe("withPendingSaltongSave", () => {
  it("keeps guesses the server doesn't have yet", () => {
    expect(
      withPendingSaltongSave(round("isda"), pending("isdabuto"))?.grid
    ).toBe("isdabuto");
    expect(withPendingSaltongSave(null, pending("isda"))?.grid).toBe("isda");
  });

  it("prefers the server once it has the same or more guesses", () => {
    const saved = round("isdabuto");
    expect(withPendingSaltongSave(saved, pending("isda"))).toBe(saved);
    expect(withPendingSaltongSave(saved, pending("isdabuto"))).toBe(saved);
    expect(withPendingSaltongSave(saved, null)).toBe(saved);
  });

  it("never replaces a finished or different round", () => {
    const finished = round("bata", "2027-01-02T00:00:00Z");
    expect(withPendingSaltongSave(finished, pending("bataisda"))).toBe(
      finished
    );
    const other = round("ulan");
    expect(withPendingSaltongSave(other, pending("isdabuto"))).toBe(other);
  });
});
