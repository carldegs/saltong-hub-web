import BalitaBanner from "@/components/banners/balita-banner";
import NewFeatureBadge from "@/components/shared/new-feature-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { sendEvent } from "@/lib/analytics";
import { ArrowUpRightIcon, PlayIcon, VaultIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { getOtherGames } from "../other-games";
import { getResultDialogFeaturedGameList } from "../utils/getResultDialogFeaturedGameList";

export default function ResultPlayMoreCard({
  currentGameId,
  currentMode,
  leadingItems = [],
  onGameSelect,
}: {
  currentGameId: string;
  currentMode?: string;
  leadingItems?: ReactNode[];
  onGameSelect?: () => void;
}) {
  const { saltong, games } = getResultDialogFeaturedGameList(currentGameId);
  const isSaltongResult = saltong.some((game) => game.isVault);

  function renderGame(game: (typeof games)[number], compact = false) {
    const title = game.isVault ? `${game.displayName} Vault` : game.displayName;
    const description = game.isVault
      ? `Play previous rounds of ${game.displayName}`
      : game.blurb;

    return (
      <li key={game.id}>
        <Item
          variant={compact ? "default" : "muted"}
          size="sm"
          className={compact ? "border-0 px-3 py-1.5" : "rounded-lg"}
        >
          <ItemMedia className="relative">
            <Image src={game.icon} alt="" width={36} height={36} />
            {game.isVault && (
              <VaultIcon
                aria-hidden="true"
                className="text-primary bg-muted absolute -right-1 -bottom-1 size-5 rounded-md"
              />
            )}
          </ItemMedia>
          <ItemContent className="min-w-0">
            <ItemTitle className="text-primary flex-wrap">
              {title}
              {game.isNew && <NewFeatureBadge />}
            </ItemTitle>
            {!compact && <ItemDescription>{description}</ItemDescription>}
          </ItemContent>
          <ItemActions>
            <Button
              size="sm"
              asChild
              className={compact ? "h-11 font-bold" : "font-bold"}
            >
              <Link
                href={game.href}
                aria-label={`Play ${title}`}
                prefetch={false}
                onClick={() => {
                  const location = "results_dialog";
                  const action = game.isVault ? "play_vault" : "play_game";
                  const targetGameId = game.isVault ? "vault" : game.id;

                  if (isSaltongResult) {
                    sendEvent("button_click", {
                      location,
                      action,
                      ...(game.isVault
                        ? { mode: currentGameId }
                        : { currentMode: currentGameId, targetMode: game.id }),
                    });
                  } else if (currentGameId === "hex") {
                    sendEvent("button_click", {
                      location,
                      action: "play_game",
                      gameId: game.id === "classic" ? "main" : targetGameId,
                    });
                  } else {
                    sendEvent("button_click", {
                      location,
                      action,
                      currentGameId,
                      currentMode,
                      targetGameId,
                    });
                  }
                  onGameSelect?.();
                }}
              >
                <PlayIcon />
                PLAY
              </Link>
            </Button>
          </ItemActions>
        </Item>
      </li>
    );
  }

  return (
    <>
      <BalitaBanner placement="results_banner" />
      <Card>
        <CardHeader>
          <CardTitle>Play More Games</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {leadingItems}
          <ul className="space-y-2">
            <li className="bg-muted/50 rounded-lg py-2">
              <h3 className="text-primary px-3 pb-1 text-sm font-medium">
                Saltong
              </h3>
              <ul>{saltong.map((game) => renderGame(game, true))}</ul>
            </li>
            {games.map((game) => renderGame(game))}
            <li className="pt-2">
              <h3 className="text-muted-foreground mb-2 text-sm font-medium">
                Other Games
              </h3>
              <ul className="space-y-2">
                {getOtherGames("results_games").map((game) => (
                  <li key={game.name}>
                    <Item
                      variant="muted"
                      size="sm"
                      className="rounded-lg"
                      asChild
                    >
                      <a href={game.href} target="_blank" rel="noopener">
                        <ItemMedia>
                          <Image
                            src={game.icon}
                            alt=""
                            width={36}
                            height={36}
                          />
                        </ItemMedia>
                        <ItemContent className="min-w-0">
                          <ItemTitle className="text-primary">
                            {game.name}
                          </ItemTitle>
                          <ItemDescription>{game.description}</ItemDescription>
                        </ItemContent>
                        <ArrowUpRightIcon
                          aria-hidden="true"
                          className="size-4 shrink-0"
                        />
                        <span className="sr-only">(opens in a new tab)</span>
                      </a>
                    </Item>
                  </li>
                ))}
              </ul>
            </li>
          </ul>
        </CardContent>
      </Card>
    </>
  );
}
