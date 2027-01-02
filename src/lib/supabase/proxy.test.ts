import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { updateSession } from "./proxy";

const COOKIE = "sb-test-auth-token";
const USER = { id: "user-1", aud: "authenticated", email: "a@example.test" };

const encode = (value: unknown) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");

function createSession(name: string, expiresAt: number) {
  const token = [
    encode({ alg: "HS256", typ: "JWT" }),
    encode({ sub: USER.id, exp: expiresAt }),
    encode("signature"),
  ].join(".");
  return {
    access_token: token,
    refresh_token: name,
    token_type: "bearer",
    expires_in: 3600,
    expires_at: expiresAt,
    user: USER,
  };
}

const requestWith = (session: unknown) =>
  new NextRequest("https://saltong.com/play", {
    headers: { cookie: `${COOKIE}=base64-${encode(session)}` },
  });

const now = () => Math.floor(Date.now() / 1000);

describe("updateSession", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://test.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "test-key");
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) =>
        Response.json(
          String(input).includes("/token")
            ? createSession("new", now() + 3600)
            : USER
        )
      )
    );
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("sends refreshed cookies with headers that prevent caching", async () => {
    const response = await updateSession(requestWith(createSession("old", 1)));

    expect(response.cookies.get(COOKIE)?.value).toMatch(/^base64-/);
    expect(response.headers.get("cache-control")).toContain("private");
    expect(response.headers.get("cache-control")).toContain("no-store");
  });

  it("leaves the response alone when the session is still valid", async () => {
    const response = await updateSession(
      requestWith(createSession("current", now() + 3600))
    );

    expect(response.cookies.getAll()).toEqual([]);
    expect(response.headers.get("cache-control")).toBeNull();
  });
});
