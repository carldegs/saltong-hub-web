import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getClaims: vi.fn(), rpc: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getClaims: mocks.getClaims } }),
}));
vi.mock("@/lib/supabase/admin-server", () => ({
  createServiceRoleClient: () => ({ rpc: mocks.rpc }),
}));

import { saveSaltongRound } from "./actions";

const input = {
  mode: "mini" as const,
  date: "2027-01-02",
  grid: "isdabata",
  saveRef: "00000000-0000-4000-8000-000000000001",
};

describe("saveSaltongRound", () => {
  beforeEach(() => {
    vi.stubEnv("ACHIEVEMENTS_SAVES_ENABLED", "true");
    mocks.getClaims.mockResolvedValue({ data: { claims: { sub: "player" } } });
    mocks.rpc.mockResolvedValue({
      data: {
        status: "saved",
        round: { grid: "isdabata" },
        unlocked: [{ scope: "mini", key: "volume-1" }],
      },
      error: null,
    });
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    mocks.rpc.mockReset();
  });

  it("saves for the player in the session", async () => {
    await expect(
      saveSaltongRound({ ...input, userId: "someone-else" } as typeof input)
    ).resolves.toEqual({
      ok: true,
      status: "saved",
      round: { grid: "isdabata" },
      unlocked: [{ scope: "mini", key: "volume-1" }],
    });
    expect(mocks.rpc).toHaveBeenCalledWith("save_saltong_round", {
      p_user: "player",
      p_mode: "mini",
      p_date: "2027-01-02",
      p_grid: "isdabata",
      p_save_ref: input.saveRef,
    });
  });

  it("does nothing while the switch is off", async () => {
    vi.stubEnv("ACHIEVEMENTS_SAVES_ENABLED", "");
    await expect(saveSaltongRound(input)).resolves.toEqual({
      ok: false,
      reason: "failed",
    });
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("asks a signed-out player to sign in", async () => {
    mocks.getClaims.mockResolvedValue({ data: null });
    await expect(saveSaltongRound(input)).resolves.toEqual({
      ok: false,
      reason: "signed-out",
    });
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("rejects bad input before it reaches the database", async () => {
    await expect(saveSaltongRound({ ...input, grid: "1234" })).resolves.toEqual(
      { ok: false, reason: "invalid" }
    );
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("reports rejected rounds and database errors apart", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.rpc.mockResolvedValueOnce({
      data: { status: "invalid" },
      error: null,
    });
    await expect(saveSaltongRound(input)).resolves.toEqual({
      ok: false,
      reason: "invalid",
    });
    mocks.rpc.mockResolvedValueOnce({ data: null, error: new Error("down") });
    await expect(saveSaltongRound(input)).resolves.toEqual({
      ok: false,
      reason: "failed",
    });
  });
});
