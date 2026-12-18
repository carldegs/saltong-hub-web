import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  getLeaderboards: vi.fn(),
  getToday: vi.fn(() => "2026-12-18"),
}));

vi.mock("@/lib/supabase/admin-server", () => ({
  createServiceRoleClient: mocks.createClient,
}));
vi.mock("@/utils/time", () => ({ getFormattedDateInPh: mocks.getToday }));
vi.mock("./queries/get-leaderboards", () => ({
  getLeaderboards: mocks.getLeaderboards,
}));

import { getPublicGlobalLeaderboard } from "./public-leaderboard-action";

describe("public global leaderboard action", () => {
  const maybeSingle = vi.fn();
  const eq = vi.fn();
  const select = vi.fn();
  const from = vi.fn();
  const client = { from };

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.createClient.mockReturnValue(client);
    from.mockReturnValue({ select });
    select.mockReturnValue({ eq });
    eq.mockReturnValue({ eq, maybeSingle });
    maybeSingle.mockResolvedValue({ data: { id: "global-id" }, error: null });
    mocks.getLeaderboards.mockResolvedValue({ data: [], error: null });
  });

  it("rejects invalid requests before creating a privileged client", async () => {
    await expect(
      getPublicGlobalLeaderboard({ date: "2026-12-19", mode: "classic" })
    ).rejects.toThrow("Invalid leaderboard request");
    expect(mocks.createClient).not.toHaveBeenCalled();
  });

  it("selects only the configured global group and never a caller-supplied group", async () => {
    await getPublicGlobalLeaderboard({
      date: "2026-12-18",
      mode: "classic",
      groupId: "private-group",
    } as Parameters<typeof getPublicGlobalLeaderboard>[0]);
    expect(eq).toHaveBeenCalledWith("inviteCode", "UM4HRTQ4");
    expect(eq).toHaveBeenCalledWith("name", "Global Leaderboards");
    expect(mocks.getLeaderboards).toHaveBeenCalledWith(client, {
      groupId: "global-id",
      date: "2026-12-18",
      mode: "classic",
    });
  });

  it("fails closed when the configured group cannot be resolved", async () => {
    maybeSingle.mockResolvedValue({ data: null, error: null });
    await expect(
      getPublicGlobalLeaderboard({ date: "2026-12-18", mode: "classic" })
    ).rejects.toThrow("Global leaderboard unavailable");
    expect(mocks.getLeaderboards).not.toHaveBeenCalled();
  });
});
