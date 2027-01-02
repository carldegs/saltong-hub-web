import type { ReactNode } from "react";
import HomeNavbarBrand from "@/app/components/home-navbar-brand";
import { Navbar } from "@/components/shared/navbar";

/** The navbar and background shared by the profile and achievement pages. */
export function AchievementsShell({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh w-full grid-rows-[auto_1fr]">
      <Navbar>
        <HomeNavbarBrand />
      </Navbar>
      <main className="dark:bg-background @container/main bg-[#F5F5F5]">
        {children}
      </main>
    </div>
  );
}
