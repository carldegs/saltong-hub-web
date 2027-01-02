"use client";

import { Skeleton } from "@/components/ui/skeleton";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { useAccount } from "@/features/account/use-account";
import CompleteProfileSessionPrompt from "@/features/profiles/components/complete-profile-session-prompt";
import { ChevronsUpDown } from "lucide-react";
import { NavUserDropdown, UserDetail } from "../../nav-user-dropdown";
import LoginSidebarMenu from "./login-sidebar-menu";

// Same size and spacing as the loaded row, so nothing moves.
function NavUserSkeleton() {
  return (
    <div
      aria-hidden
      className="signed-in:flex hidden h-12 items-center gap-2 p-2"
    >
      <div className="flex flex-1 items-center gap-2 px-1 py-1.5">
        <Skeleton className="size-8 rounded-full" />
        <div className="grid flex-1 gap-1.5">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-2.5 w-16" />
        </div>
      </div>
      <ChevronsUpDown className="ml-auto size-4 opacity-30" />
    </div>
  );
}

export default function NavUser() {
  const { data: account, isPending } = useAccount();

  if (!account) {
    return (
      <SidebarMenu>
        <SidebarMenuItem>
          <LoginSidebarMenu
            className={isPending ? "signed-in:hidden w-full" : "w-full"}
          />
          {isPending && <NavUserSkeleton />}
        </SidebarMenuItem>
      </SidebarMenu>
    );
  }

  const { profile, isTemporaryProfile, avatarOptions } = account;

  return (
    <>
      {isTemporaryProfile && (
        <CompleteProfileSessionPrompt
          userId={profile.id}
          username={profile.username}
          avatarUrl={profile.avatar_url ?? ""}
          displayName={profile.display_name ?? ""}
          avatarOptions={avatarOptions}
        />
      )}
      <SidebarMenu>
        <SidebarMenuItem>
          <NavUserDropdown
            profile={profile}
            isTemporaryProfile={isTemporaryProfile}
            avatarOptions={avatarOptions}
          >
            <SidebarMenuButton
              size="lg"
              className="animate-in fade-in data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground duration-200"
            >
              <UserDetail {...profile} />
              <ChevronsUpDown className="ml-auto size-4" />
            </SidebarMenuButton>
          </NavUserDropdown>
        </SidebarMenuItem>
      </SidebarMenu>
    </>
  );
}
