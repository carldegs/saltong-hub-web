import { afterEach, describe, expect, it, vi } from "vitest";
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

describe("feature switches", () => {
  afterEach(() => vi.unstubAllEnvs());

  it.each(switches)("%s is off by default", (name, read) => {
    vi.stubEnv(name, undefined);
    expect(read()).toBe(false);
  });

  it.each(switches)('%s turns on only for "true"', (name, read) => {
    vi.stubEnv(name, "1");
    expect(read()).toBe(false);
    vi.stubEnv(name, "true");
    expect(read()).toBe(true);
  });
});
