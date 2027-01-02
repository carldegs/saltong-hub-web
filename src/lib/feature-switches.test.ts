import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  playerId: undefined as string | undefined,
  decide: vi.fn(),
}));

vi.mock("@flags-sdk/vercel", () => ({
  vercelAdapter: () => ({ decide: mocks.decide }),
}));
vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({ get: () => undefined, toString: () => "" }),
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: {
      getClaims: async () => ({
        data: mocks.playerId ? { claims: { sub: mocks.playerId } } : null,
      }),
    },
  }),
}));

import {
  areCheckedSavesEnabled,
  arePublicProfilesEnabled,
  isAchievementsUiEnabled,
} from "./feature-switches";

const switches = [
  ["ACHIEVEMENTS_SAVES_ENABLED", areCheckedSavesEnabled],
  ["ACHIEVEMENTS_UI_ENABLED", isAchievementsUiEnabled],
  ["PUBLIC_PROFILES_ENABLED", arePublicProfilesEnabled],
] as const;

const playerSwitches = [
  ["ACHIEVEMENTS_UI_ENABLED", "achievements-ui", isAchievementsUiEnabled],
  ["PUBLIC_PROFILES_ENABLED", "public-profiles", arePublicProfilesEnabled],
] as const;

describe("feature switches", () => {
  beforeEach(() => {
    mocks.playerId = "player";
    mocks.decide.mockReset().mockResolvedValue(true);
  });
  afterEach(() => vi.unstubAllEnvs());

  it.each(switches)("%s is off by default", async (name, read) => {
    vi.stubEnv(name, undefined);
    expect(await read()).toBe(false);
  });

  it.each(switches)('%s is on for everyone with "true"', async (name, read) => {
    vi.stubEnv(name, "1");
    expect(await read()).toBe(false);
    vi.stubEnv(name, "true");
    mocks.playerId = undefined;
    expect(await read()).toBe(true);
    expect(mocks.decide).not.toHaveBeenCalled();
  });

  it.each(playerSwitches)(
    '%s asks Vercel about the player with "flag"',
    async (name, key, read) => {
      vi.stubEnv(name, "flag");
      expect(await read()).toBe(true);
      expect(mocks.decide).toHaveBeenCalledWith(
        expect.objectContaining({ key, entities: { user: { id: "player" } } })
      );
      mocks.decide.mockResolvedValue(false);
      expect(await read()).toBe(false);
    }
  );

  it.each(playerSwitches)(
    "%s is off when signed out or when Vercel can't answer",
    async (name, _key, read) => {
      vi.stubEnv(name, "flag");
      vi.spyOn(console, "warn").mockImplementation(() => {});
      mocks.decide.mockRejectedValue(new Error("no flags"));
      expect(await read()).toBe(false);
      mocks.decide.mockClear();
      mocks.playerId = undefined;
      expect(await read()).toBe(false);
      expect(mocks.decide).not.toHaveBeenCalled();
    }
  );

  it("never uses Vercel's flags for saves", async () => {
    vi.stubEnv("ACHIEVEMENTS_SAVES_ENABLED", "flag");
    expect(areCheckedSavesEnabled()).toBe(false);
  });
});
