import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import type { Database } from "@/lib/supabase/types";
import { joinGroup } from "./join-group";

const member = { groupId: "group-id", userId: "user-id" };

function clientWithResponse(
  response: (url: URL, init: RequestInit) => Response
) {
  return createClient<Database>("http://localhost:54321", "test-key", {
    global: {
      fetch: async (input, init) =>
        response(new URL(String(input)), init ?? {}),
    },
  });
}

describe("joining a group", () => {
  it("allows a new member to join without requiring membership read access", async () => {
    const client = clientWithResponse((url, init) => {
      const prefer = new Headers(init.headers).get("prefer") ?? "";
      if (
        url.searchParams.has("on_conflict") ||
        prefer.includes("resolution=")
      ) {
        return Response.json(
          { code: "42501", message: "row-level security policy" },
          { status: 403 }
        );
      }
      expect(JSON.parse(String(init.body))).toMatchObject({
        ...member,
        role: "member",
      });
      return new Response(null, { status: 201 });
    });

    expect((await joinGroup(client, member)).error).toBeNull();
  });

  it("treats an existing membership as a successful join", async () => {
    const client = clientWithResponse(() =>
      Response.json(
        {
          code: "23505",
          message: "duplicate key value violates unique constraint",
        },
        { status: 409 }
      )
    );
    expect((await joinGroup(client, member)).error).toBeNull();
  });

  it("preserves other database errors", async () => {
    const client = clientWithResponse(() =>
      Response.json(
        { code: "42501", message: "row-level security policy" },
        { status: 403 }
      )
    );
    expect((await joinGroup(client, member)).error?.code).toBe("42501");
  });
});
