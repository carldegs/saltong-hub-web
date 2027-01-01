import { balitaUrl } from "@/features/balita/config";

export function getOtherGames(placement: "sidebar" | "results_games") {
  return [
    {
      href: "https://singtonado.com/",
      icon: "/singtonado.png",
      name: "Singtonado",
      description: "Online karaoke",
    },
    {
      href: balitaUrl(placement),
      icon: "/balita/icon.svg",
      name: "Balita of the Week",
      description: "Weekly news quiz",
    },
  ];
}
