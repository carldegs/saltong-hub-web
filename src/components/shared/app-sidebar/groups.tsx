"use client";

import ProfileAvatar from "@/app/components/profile-avatar";
import {
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { useAccount } from "@/features/account/use-account";
import { cn } from "@/lib/utils";
import { ChevronRightIcon, PlusCircleIcon } from "lucide-react";
import Link from "next/link";

// Reserves space for as many groups as this browser showed last time.
function GroupsSkeleton() {
  return (
    <div
      aria-hidden
      className="h-[calc(var(--sidebar-groups,1)*2rem)] overflow-hidden"
    >
      {["w-28", "w-20", "w-24"].map((width) => (
        <div key={width} className="flex h-8 items-center gap-3 px-2">
          <Skeleton className="size-4 rounded-full" />
          <Skeleton className={cn("h-3", width)} />
        </div>
      ))}
    </div>
  );
}

export function GroupsSidebarMenu() {
  const { data: account, isPending } = useAccount();

  if (!account && !isPending) {
    return null;
  }

  return (
    <SidebarGroup className={cn(isPending && "signed-in:flex hidden")}>
      <SidebarGroupLabel>GROUPS</SidebarGroupLabel>
      <SidebarGroupAction
        className="mr-4 text-sm whitespace-nowrap hover:underline"
        asChild
      >
        <Link href="/groups" prefetch={false}>
          <span>See All</span>
          <ChevronRightIcon />
        </Link>
      </SidebarGroupAction>
      <SidebarMenu className="gap-0">
        {isPending && <GroupsSkeleton />}
        {account?.groups.map(({ avatarUrl, id, name }) => (
          <SidebarMenuItem key={id} className="animate-in fade-in duration-200">
            <SidebarMenuButton className="h-auto py-1.5" asChild>
              <Link
                href={`/groups/${id}`}
                className="flex w-full items-center gap-3"
                prefetch={false}
              >
                <ProfileAvatar
                  path={avatarUrl ?? ""}
                  fallback={name}
                  profileType="group"
                  className="size-4"
                />
                <span className="text-sm">{name}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
        <SidebarMenuItem>
          <SidebarMenuButton className="h-auto py-1.5" asChild>
            <Link
              href="/groups/create"
              className="flex w-full items-center gap-3"
              prefetch={false}
            >
              <PlusCircleIcon className="h-4 w-4" />
              Create Group
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarGroup>
  );
}
