import { Database } from "@/lib/supabase/types";
import { SupabaseClient } from "@supabase/supabase-js";
import { GroupMember } from "../types";

export async function joinGroup(
  client: SupabaseClient<Database>,
  data: Omit<GroupMember, "joinedAt" | "role">
) {
  // An upsert with a conflict target also checks the SELECT policy, which
  // excludes users who have not joined the group yet.
  const response = await client.from("group_members").insert({
    ...data,
    joinedAt: new Date().toISOString(),
    role: "member",
  });

  // The only unique key on group_members is the group/user pair. A duplicate
  // therefore means this user already belongs to the group.
  if (response.error?.code === "23505") {
    return { ...response, error: null, status: 200, statusText: "OK" };
  }

  return response;
}
