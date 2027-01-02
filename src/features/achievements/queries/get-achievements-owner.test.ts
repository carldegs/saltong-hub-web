import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ visitor: undefined as string | undefined }));

const OWNER = {
  id: "b0000000-0000-4000-8000-000000000002",
  username: "suki",
  visibility: "private",
};
const VISITOR = {
  id: "b0000000-0000-4000-8000-000000000001",
  username: "bago",
  visibility: "private",
};

vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  cache: (run: unknown) => run,
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: {
      getClaims: async () => ({
        data: state.visitor ? { claims: { sub: state.visitor } } : null,
      }),
    },
  }),
}));
vi.mock("@/features/profiles/queries/get-profile", () => ({
  getCachedProfileById: async (id: string) => ({
    data: [OWNER, VISITOR].find((profile) => profile.id === id) ?? null,
  }),
  getCachedProfileByUsername: async (name: string) => ({
    data: [OWNER, VISITOR].find((profile) => profile.username === name) ?? null,
  }),
}));

import { getAchievementsOwner } from "./get-achievements-owner";

const canSee = async (who: string) => {
  const owner = await getAchievementsOwner(who);
  return owner && (owner.isOwner ? "owner" : "visitor");
};

describe("getAchievementsOwner", () => {
  beforeEach(() => {
    vi.stubEnv("ACHIEVEMENTS_UI_ENABLED", "true");
    vi.stubEnv("PUBLIC_PROFILES_ENABLED", "true");
    OWNER.visibility = "private";
    state.visitor = undefined;
  });

  it("always shows players their own pages, by username or ID", async () => {
    state.visitor = OWNER.id;
    expect(await canSee("suki")).toBe("owner");
    expect(await canSee(OWNER.id)).toBe("owner");
  });

  it("hides private profiles from everyone else", async () => {
    expect(await canSee("suki")).toBeNull();
    expect(await canSee(OWNER.id)).toBeNull();
    state.visitor = VISITOR.id;
    expect(await canSee("suki")).toBeNull();
    expect(await canSee(OWNER.id)).toBeNull();
  });

  it("shows public profiles to visitors, signed in or not", async () => {
    OWNER.visibility = "public";
    expect(await canSee("suki")).toBe("visitor");
    state.visitor = VISITOR.id;
    expect(await canSee("suki")).toBe("visitor");
    expect(await canSee(OWNER.id)).toBe("visitor");
  });

  it("hides public profiles while that switch is off", async () => {
    OWNER.visibility = "public";
    vi.stubEnv("PUBLIC_PROFILES_ENABLED", "");
    expect(await canSee("suki")).toBeNull();
    state.visitor = OWNER.id;
    expect(await canSee("suki")).toBe("owner");
  });

  it("hides everything while achievements are off", async () => {
    OWNER.visibility = "public";
    state.visitor = OWNER.id;
    vi.stubEnv("ACHIEVEMENTS_UI_ENABLED", "");
    expect(await canSee("suki")).toBeNull();
  });

  it("finds nobody for unknown or malformed addresses", async () => {
    expect(await canSee("nobody")).toBeNull();
    expect(await canSee("%E0%A4%A")).toBeNull();
  });
});
