import { existsSync } from "node:fs";
import {
  getRedirectUrl,
  getRewrittenUrl,
  unstable_doesMiddlewareMatch as doesProxyMatch,
  unstable_getResponseFromNextConfig as getResponseFromNextConfig,
} from "next/experimental/testing/server";
import { describe, expect, it } from "vitest";
import nextConfig from "../next.config.mjs";
import { config } from "./proxy";

const ORIGIN = "https://saltong.com";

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

async function rewriteFor(path: string, cookies?: Cookies) {
  const response = await getResponseFromNextConfig({
    url: `${ORIGIN}${path}`,
    nextConfig,
    cookies,
  });
  const url = getRewrittenUrl(response);
  return url ? new URL(url).pathname : null;
}

describe("proxy matcher", () => {
  const matches = (path: string, cookies?: Cookies) =>
    doesProxyMatch({
      config,
      nextConfig,
      url: path,
      cookies,
    });

  it.each(SESSION_COOKIES)("refreshes the session for %o", (cookies) => {
    for (const path of [...PUBLIC_PAGES, ...PERSONAL_PAGES]) {
      expect(matches(path, cookies), path).toBe(true);
    }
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

describe("signed-out page rewrites", () => {
  it("serves the prerendered copy only without a session cookie", async () => {
    for (const path of PUBLIC_PAGES) {
      for (const cookies of SIGNED_OUT_COOKIES) {
        expect(await rewriteFor(path, cookies)).toBe(`/signed-out${path}`);
      }
      for (const cookies of SESSION_COOKIES) {
        expect(await rewriteFor(path, cookies), path).toBeNull();
      }
    }
  });

  it("never rewrites pages with player data", async () => {
    for (const path of PERSONAL_PAGES) {
      expect(await rewriteFor(path), path).toBeNull();
      expect(existsSync(`src/app/signed-out${path}/page.tsx`), path).toBe(
        false
      );
    }
  });

  it("leaves public files next to those pages alone", async () => {
    for (const file of ["/patch-notes/bg.jpg", "/balita/icon.svg"]) {
      expect(existsSync(`public${file}`), file).toBe(true);
      expect(await rewriteFor(file), file).toBeNull();
    }
  });

  it("redirects direct visits to the public URL", async () => {
    const response = await getResponseFromNextConfig({
      url: `${ORIGIN}/signed-out/about`,
      nextConfig,
    });
    expect(getRedirectUrl(response)).toBe(`${ORIGIN}/about`);
  });
});
