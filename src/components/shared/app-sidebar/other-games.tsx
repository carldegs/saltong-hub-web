import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar";
import { ArrowUpRightIcon } from "lucide-react";
import Image from "next/image";
import { balitaUrl } from "@/features/balita/config";

export const OTHER_GAMES = [
  {
    href: "https://singtonado.com/",
    icon: "/singtonado.png",
    name: "Singtonado",
  },
  {
    href: balitaUrl("sidebar"),
    icon: "/balita/icon.svg",
    name: "Balita of the Week",
  },
];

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
              <Image src={game.icon} alt="" width={28} height={28} />
              <span className="text-base">{game.name}</span>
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
