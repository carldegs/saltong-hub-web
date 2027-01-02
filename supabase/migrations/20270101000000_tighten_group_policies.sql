-- Member counts are maintained by triggers on group_members. Run them as the
-- owner so they do not depend on the caller's access to groups.
ALTER FUNCTION "public"."increment_group_member_count"()
  SECURITY DEFINER SET "search_path" TO '';

ALTER FUNCTION "public"."decrement_group_member_count"()
  SECURITY DEFINER SET "search_path" TO '';

-- Group settings are saved by a server action that checks for an admin and
-- then writes with the service role, so no client needs an UPDATE policy.
DROP POLICY IF EXISTS "Enable insert for authenticated users only"
  ON "public"."groups";

DROP POLICY IF EXISTS "Authenticated users can create groups"
  ON "public"."groups";

CREATE POLICY "Users can create their own groups"
  ON "public"."groups"
  FOR INSERT
  TO "authenticated"
  WITH CHECK ((SELECT "auth"."uid"()) = "createdBy");
