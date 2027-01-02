import { unstable_doesMiddlewareMatch as doesProxyMatch } from "next/experimental/testing/server";
import { describe, expect, it } from "vitest";
import nextConfig from "../next.config.mjs";
import { config } from "./proxy";

type Cookies = Record<string, string>;

const SESSION_COOKIES: Cookies[] = [
  { "sb-abc-auth-token": "base64-xyz" },
  { "sb-abc-auth-token.0": "base64-xyz", "sb-abc-auth-token.1": "xyz" },
  { _ga: "GA1.1", "sb-127-auth-token": "base64-xyz", sidebar_state: "false" },
];
const SIGNED_OUT_COOKIES: Cookies[] = [
  {},
  { _ga: "GA1.1", sidebar_state: "false" },
];

const PUBLIC_PAGES = [
  "/about",
  "/balita",
  "/contact",
  "/contribute",
  "/filipino-wordle",
  "/how-to-play",
  "/how-to-play/saltong",
  "/patch-notes",
  "/patch-notes/introducing-saltong-hub",
  "/policies",
  "/policies/privacy",
  "/policies/terms",
  "/policies/cookies",
];
const PERSONAL_PAGES = ["/", "/play", "/play/hex", "/settings", "/groups"];

describe("proxy matcher", () => {
  const matches = (path: string, cookies?: Cookies) =>
    doesProxyMatch({
      config,
      nextConfig,
      url: path,
      cookies,
    });

  it.each(SESSION_COOKIES)("refreshes the session for %o", (cookies) => {
    for (const path of PERSONAL_PAGES) {
      expect(matches(path, cookies), path).toBe(true);
    }
  });

  it("skips prerendered pages", () => {
    for (const path of PUBLIC_PAGES) {
      expect(matches(path, SESSION_COOKIES[0]), path).toBe(false);
    }
    expect(matches("/about-me", SESSION_COOKIES[0])).toBe(true);
  });

  it("skips visitors without a session and plain files", () => {
    for (const cookies of SIGNED_OUT_COOKIES) {
      expect(matches("/play", cookies)).toBe(false);
    }
    for (const file of ["/manifest.json", "/robots.txt", "/hub.svg"]) {
      expect(matches(file, SESSION_COOKIES[0]), file).toBe(false);
    }
  });
});
