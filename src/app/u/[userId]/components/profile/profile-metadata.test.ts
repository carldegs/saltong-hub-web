import { describe, expect, it } from "vitest";
import { getProfileMetadata } from "./profile-metadata";

describe("getProfileMetadata", () => {
  it("says nothing about a player this visitor can't see", () => {
    expect(getProfileMetadata(null)).toEqual({
      title: "Profile",
      robots: { index: false },
    });
  });

  it("names a player this visitor can see, and stays out of search", () => {
    const metadata = getProfileMetadata({
      username: "suki",
      display_name: "Suki",
    });
    expect(metadata.title).toBe("Suki (@suki)");
    expect(metadata.robots).toEqual({ index: false });
    expect(metadata.openGraph?.url).toBe("https://saltong.com/u/suki");
  });
});
