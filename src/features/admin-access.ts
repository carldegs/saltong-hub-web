import type { SupabaseClient } from "@supabase/supabase-js";

// TODO: Utilize this everywhere admin check is needed
export async function isAdmin(supabase: SupabaseClient): Promise<boolean> {
  try {
    const { data, error } = await supabase.auth.getClaims();

    if (error || !data?.claims) {
      return false;
    }

    const allowedAdmins =
      process.env.ADMIN_USER_IDS?.split(",").map((id) => id.trim()) || [];

    return allowedAdmins.includes(data.claims.sub);
  } catch {
    return false;
  }
}
