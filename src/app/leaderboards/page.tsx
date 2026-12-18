import HomeNavbarBrand from "@/app/components/home-navbar-brand";
import { Navbar } from "@/components/shared/navbar";
import { Button } from "@/components/ui/button";
import GroupLeaderboards from "@/features/groups/components/group-leaderboards";
import { GLOBAL_LEADERBOARD_JOIN_PATH } from "@/features/groups/global-leaderboard";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export const metadata = {
  title: "Leaderboards",
  description: "See how players are doing on the Saltong leaderboards.",
};

export default async function GlobalLeaderboardsPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const joinPath = GLOBAL_LEADERBOARD_JOIN_PATH;

  return (
    <div className="grid min-h-dvh w-full grid-rows-[auto_auto_1fr]">
      <Navbar>
        <HomeNavbarBrand />
      </Navbar>
      <div className="mx-auto flex w-full max-w-xl flex-col items-start gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold">Leaderboards</h1>
        <Button asChild className="w-full sm:w-auto">
          <Link
            href={
              data?.claims
                ? joinPath
                : `/auth?signup=1&returnTo=${encodeURIComponent(joinPath)}`
            }
          >
            {data?.claims
              ? "View or join the group"
              : "Create an account to join"}
          </Link>
        </Button>
      </div>
      <GroupLeaderboards
        groupId="global"
        currentUserId=""
        hideUnsolvedMembers
        publicGlobal
      />
    </div>
  );
}
