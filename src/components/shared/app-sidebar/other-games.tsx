import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar";
import { ArrowUpRightIcon } from "lucide-react";
import Image from "next/image";
import { getOtherGames } from "@/features/game-registry/other-games";

export const OTHER_GAMES = getOtherGames("sidebar");

export function OtherGamesSidebarMenu() {
  return (
    <SidebarMenu>
      {OTHER_GAMES.map((game) => (
        <SidebarMenuItem key={game.name}>
          <SidebarMenuButton className="h-auto" asChild>
            <a
              href={game.href}
              className="flex w-full items-center gap-3"
              target="_blank"
              rel="noopener"
            >
              <Image
                src={game.icon}
                alt=""
                width={28}
                height={28}
                className="shrink-0"
              />
              <span className="min-w-0">
                <span className="block truncate text-base leading-4">
                  {game.name}
                </span>
                <span className="text-muted-foreground block truncate text-xs leading-3">
                  {game.description}
                </span>
              </span>
              <ArrowUpRightIcon
                aria-hidden="true"
                className="ml-auto opacity-60"
              />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
}
