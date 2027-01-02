import { describe, expect, it } from "vitest";
import { SESSION_HINT_SCRIPT } from "./session-hint";

function run(cookie: string, groups: string | null = null) {
  const html = {
    dataset: {} as Record<string, string>,
    vars: {} as Record<string, string>,
    style: {
      setProperty: (key: string, value: string) => (html.vars[key] = value),
    },
  };
  new Function("document", "localStorage", SESSION_HINT_SCRIPT)(
    { cookie, documentElement: html },
    { getItem: () => groups }
  );
  return html;
}

describe("session hint script", () => {
  it.each([
    "sb-abc-auth-token=base64-x",
    "_ga=1; sb-127-auth-token.0=base64-x",
  ])("marks the page as signed in for %s", (cookie) => {
    expect(run(cookie).dataset.signedIn).toBe("");
  });

  it.each([
    "",
    "_ga=1",
    "sb-abc-auth-token=",
    "sb-abc-auth-token-code-verifier=x",
  ])("leaves the page signed out for '%s'", (cookie) => {
    expect(run(cookie).dataset.signedIn).toBeUndefined();
  });

  it("only accepts a valid saved group count", () => {
    const cookie = "sb-abc-auth-token=x";
    expect(run(cookie, "2").vars["--sidebar-groups"]).toBe("2");
    expect(run(cookie, "99").vars).toEqual({});
  });
});
