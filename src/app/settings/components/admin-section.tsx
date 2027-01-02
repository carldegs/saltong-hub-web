import { isAdmin } from "@/features/admin-access";
import { createClient } from "@/lib/supabase/server";
import {
  SettingsSectionContent,
  SettingsSectionHeader,
  SettingsSectionItemLink,
  SettingsSectionList,
} from "./settings-section";

export default async function AdminSection() {
  if (!(await isAdmin(await createClient()))) return null;

  return (
    <section>
      <SettingsSectionHeader>Admin</SettingsSectionHeader>
      <SettingsSectionContent>
        <SettingsSectionList>
          <SettingsSectionItemLink href="/admin">
            Admin tools
          </SettingsSectionItemLink>
        </SettingsSectionList>
      </SettingsSectionContent>
    </section>
  );
}
