"use client";

import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import Link from "next/link";
import { useAccount } from "@/features/account/use-account";
import { Settings, BookOpen, Info, User } from "lucide-react";
import CompleteProfileDialog from "@/features/profiles/components/complete-profile";

export function SettingsSidebarMenu() {
  const { data: account, isPending } = useAccount();
  const { userId, profile, isTemporaryProfile, avatarOptions } = account ?? {};

  return (
    <SidebarMenu>
      {isPending && (
        <SidebarMenuItem aria-hidden className="signed-in:block hidden">
          <div className="flex h-8 items-center gap-3 p-2 text-sm opacity-50">
            <User className="h-4 w-4" />
            Profile
          </div>
        </SidebarMenuItem>
      )}
      {!!userId && (
        <SidebarMenuItem>
          <SidebarMenuButton className="h-auto py-1.5" asChild>
            {profile && !isTemporaryProfile ? (
              <Link
                href={`/u/${profile.username}`}
                className="flex w-full items-center gap-3"
                prefetch={false}
              >
                <User className="h-4 w-4" />
                <span className="flex items-center">
                  <span className="text-sm">Profile</span>
                </span>
              </Link>
            ) : (
              <CompleteProfileDialog
                userId={userId}
                action="redirect"
                username={profile?.username}
                avatarUrl={profile?.avatar_url ?? ""}
                displayName={profile?.display_name ?? ""}
                avatarOptions={avatarOptions}
              >
                <a className="flex w-full cursor-pointer items-center gap-3 px-2 py-1.5">
                  <User className="h-4 w-4" />
                  <span className="flex items-center">
                    <span className="text-sm">Profile</span>
                  </span>{" "}
                </a>
              </CompleteProfileDialog>
            )}
          </SidebarMenuButton>
        </SidebarMenuItem>
      )}

      <SidebarMenuItem>
        <SidebarMenuButton className="h-auto py-1.5" asChild>
          <Link
            href="/settings"
            className="flex w-full items-center gap-3"
            prefetch={false}
          >
            <Settings className="h-4 w-4" />
            <span className="text-sm">Settings</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>

      <SidebarMenuItem>
        <SidebarMenuButton className="h-auto py-1.5" asChild>
          <Link
            href="/patch-notes"
            className="flex w-full items-center gap-3"
            prefetch={false}
          >
            <BookOpen className="h-4 w-4" />
            <span className="text-sm">Patch Notes</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>

      <SidebarMenuItem>
        <SidebarMenuButton className="h-auto py-1.5" asChild>
          <Link
            href="/about"
            className="flex w-full items-center gap-3"
            prefetch={false}
          >
            <Info className="h-4 w-4" />
            <span className="text-sm">About</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
