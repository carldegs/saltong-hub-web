import HomeNavbarBrand from "@/app/components/home-navbar-brand";
import { Navbar } from "@/components/shared/navbar";
import { Button } from "@/components/ui/button";
import GroupLeaderboards from "@/features/groups/components/group-leaderboards";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export const metadata = {
  title: "Global Leaderboards",
  description: "See how players are doing on the Saltong global leaderboards.",
};

export default async function GlobalLeaderboardsPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const joinPath = "/j/UM4HRTQ4";

  return (
    <div className="grid min-h-dvh w-full grid-rows-[auto_auto_1fr]">
      <Navbar>
        <HomeNavbarBrand />
      </Navbar>
      <div className="mx-auto flex w-full max-w-[1800px] flex-wrap items-center justify-between gap-4 px-8 py-4">
        <div>
          <h1 className="text-xl font-bold">Global Leaderboards</h1>
          <p className="text-muted-foreground text-sm">
            See how the community is playing today.
          </p>
        </div>
        <Button asChild>
          <Link
            href={
              data?.claims
                ? joinPath
                : `/auth?signup=1&returnTo=${encodeURIComponent(joinPath)}`
            }
          >
            {data?.claims
              ? "Join the leaderboard"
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
