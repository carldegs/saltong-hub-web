import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const player = vi.hoisted(() => ({ id: undefined as string | undefined }));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: {
      getClaims: async () => ({
        data: player.id ? { claims: { sub: player.id } } : null,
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
  ["ACHIEVEMENTS_UI_ENABLED", isAchievementsUiEnabled],
  ["PUBLIC_PROFILES_ENABLED", arePublicProfilesEnabled],
] as const;

describe("feature switches", () => {
  beforeEach(() => {
    player.id = "player-1";
  });
  afterEach(() => vi.unstubAllEnvs());

  it.each(switches)("%s is off by default", async (name, read) => {
    for (const value of [undefined, "", "1"]) {
      vi.stubEnv(name, value);
      expect(await read()).toBe(false);
    }
  });

  it.each(switches)('%s is on for everyone with "true"', async (name, read) => {
    vi.stubEnv(name, "true");
    player.id = undefined;
    expect(await read()).toBe(true);
  });

  it.each(playerSwitches)(
    "%s is on only for listed players",
    async (name, read) => {
      vi.stubEnv(name, "player-1, player-22");
      expect(await read()).toBe(true);
      player.id = "player-22";
      expect(await read()).toBe(true);
      player.id = "player-2";
      expect(await read()).toBe(false);
      player.id = undefined;
      expect(await read()).toBe(false);
    }
  );

  it("never turns saves on for only some players", () => {
    vi.stubEnv("ACHIEVEMENTS_SAVES_ENABLED", "player-1");
    expect(areCheckedSavesEnabled()).toBe(false);
  });
});
