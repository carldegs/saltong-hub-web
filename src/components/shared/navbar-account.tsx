"use client";

import ProfileAvatar from "@/app/components/profile-avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { useAccount } from "@/features/account/use-account";
import LoginSidebarMenu from "./app-sidebar/nav-user/login-sidebar-menu";
import { NavUserDropdown } from "./nav-user-dropdown";

const LOGIN_CLASS = "h-9 w-auto gap-1.5 px-2.5 font-bold md:px-4";

/** Avatar menu that loads in the browser, so the page can be prerendered. */
export default function NavbarAccount() {
  const { data: account, isPending } = useAccount();

  if (isPending) {
    return (
      <>
        <LoginSidebarMenu className={`${LOGIN_CLASS} signed-in:hidden`} />
        <Skeleton
          aria-hidden
          className="signed-in:block hidden size-9 rounded-full"
        />
      </>
    );
  }

  if (!account) return <LoginSidebarMenu className={LOGIN_CLASS} />;

  const { profile, isTemporaryProfile, avatarOptions } = account;

  return (
    <NavUserDropdown
      profile={profile}
      isTemporaryProfile={isTemporaryProfile}
      avatarOptions={avatarOptions}
      side="bottom"
    >
      <ProfileAvatar
        path={profile.avatar_url ?? ""}
        fallback={profile.username || "?"}
        className="animate-in fade-in size-9 cursor-pointer rounded-lg duration-200"
      />
    </NavUserDropdown>
  );
}
