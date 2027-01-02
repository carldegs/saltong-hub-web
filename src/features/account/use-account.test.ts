import type { DbClient } from "@/lib/supabase/client-type";
import { GLOBAL_LEADERBOARD_INVITE_CODE } from "@/features/groups/global-leaderboard";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getProfileById, getRecentUserGroups } = vi.hoisted(() => ({
  getProfileById: vi.fn(),
  getRecentUserGroups: vi.fn(),
}));
vi.mock("@/features/profiles/queries/get-profile", () => ({ getProfileById }));
vi.mock("@/features/groups/queries/get-group", () => ({ getRecentUserGroups }));

import { fetchAccount } from "./use-account";

const getUserIdentities = vi.fn();

function clientWith(claims: object | null) {
  return {
    auth: {
      getClaims: async () => ({ data: claims && { claims }, error: null }),
      getUserIdentities,
    },
  } as unknown as DbClient;
}

describe("fetchAccount", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getProfileById.mockResolvedValue({ data: { id: "u1", username: "ana" } });
    getRecentUserGroups.mockResolvedValue([]);
    getUserIdentities.mockResolvedValue({ data: { identities: [] } });
  });

  it("returns null without reading any data when signed out", async () => {
    expect(await fetchAccount(clientWith(null))).toBeNull();
    expect(getProfileById).not.toHaveBeenCalled();
  });

  it("returns up to three groups without the global leaderboard", async () => {
    getRecentUserGroups.mockResolvedValue([
      { id: "g", inviteCode: GLOBAL_LEADERBOARD_INVITE_CODE },
      ...["1", "2", "3", "4"].map((id) => ({ id, inviteCode: id })),
    ]);
    const account = await fetchAccount(clientWith({ sub: "u1" }));
    expect(account?.groups.map(({ id }) => id)).toEqual(["1", "2", "3"]);
    expect(getUserIdentities).not.toHaveBeenCalled();
  });

  it("still loads the profile when groups fail", async () => {
    getRecentUserGroups.mockRejectedValue(new Error("down"));
    const account = await fetchAccount(clientWith({ sub: "u1" }));
    expect(account).toMatchObject({ userId: "u1", groups: [] });
  });

  it("uses a temporary profile until one is saved", async () => {
    getProfileById.mockResolvedValue({ data: null });
    const account = await fetchAccount(
      clientWith({ sub: "u1", email: "ana@example.com" })
    );
    expect(account?.isTemporaryProfile).toBe(true);
    expect(getUserIdentities).toHaveBeenCalled();
  });

  it("reports a failed profile read instead of showing a wrong profile", async () => {
    getProfileById.mockResolvedValue({ data: null, error: new Error("down") });
    await expect(fetchAccount(clientWith({ sub: "u1" }))).rejects.toThrow();
  });
});
