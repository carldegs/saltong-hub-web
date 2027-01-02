import { type NextRequest } from "next/server";
import { updateSession } from "./lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    {
      /*
       * Match all request paths except for the ones starting with:
       * - _next/static (static files)
       * - _next/image (image optimization files)
       * and files served as they are (images, manifest, robots, sitemap, ads).
       */
      source:
        "/((?!_next/static|_next/image|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|json|txt|xml)$).*)",
      /*
       * Only visitors with a Supabase session cookie have a session to refresh.
       * The pattern is loose on purpose: an unexpected match only costs one
       * extra run, while a missed one could log a player out.
       */
      has: [
        { type: "header", key: "cookie", value: ".*sb-[^;]*-auth-token.*" },
      ],
    },
  ],
};
