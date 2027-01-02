-- Players join with an invite as themselves and as a member. Admins can still
-- add members and choose their role.
DROP POLICY IF EXISTS "Admins can add members AND Users can join with an active invite"
  ON "public"."group_members";

CREATE POLICY "Admins can add members AND Users can join with an active invite"
  ON "public"."group_members"
  FOR INSERT
  TO "authenticated"
  WITH CHECK (
    "public"."is_group_admin"((SELECT "auth"."uid"()), "groupId")
    OR (
      "userId" = (SELECT "auth"."uid"())
      AND "role" = 'member'
      AND EXISTS (
        SELECT 1
        FROM "public"."groups" AS "g"
        WHERE "g"."id" = "group_members"."groupId"
          AND "g"."invitesEnabled" = true
          AND "g"."inviteCode" = (
            ("current_setting"('request.headers', true))::json ->>
            'x-supabase-request-invite-code'
          )
      )
    )
  );

-- A group always keeps an admin. Removing the last one is already prevented;
-- this covers changing their role.
CREATE FUNCTION "public"."prevent_last_admin_demotion"() RETURNS "trigger"
  LANGUAGE "plpgsql" SECURITY DEFINER
  SET "search_path" TO ''
  AS $$
BEGIN
  IF OLD.role <> 'admin'
    OR (NEW.role = 'admin' AND NEW."groupId" = OLD."groupId") THEN
    RETURN NEW;
  END IF;

  -- Lock the group so that two admins changed at once are checked in turn.
  PERFORM 1 FROM public.groups WHERE id = OLD."groupId" FOR UPDATE;

  IF NOT EXISTS (
    SELECT 1 FROM public.group_members
    WHERE "groupId" = OLD."groupId"
      AND "userId" <> OLD."userId"
      AND role = 'admin'
  ) THEN
    RAISE EXCEPTION 'A group must have at least one admin';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER "prevent_last_admin_demotion_trigger"
  BEFORE UPDATE ON "public"."group_members"
  FOR EACH ROW EXECUTE FUNCTION "public"."prevent_last_admin_demotion"();
