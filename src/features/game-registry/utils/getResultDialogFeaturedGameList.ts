import {
  type FeaturedGame,
  RESULTS_DIALOG_FEATURED_GAME_LIST,
  RESULTS_DIALOG_SALTONG_GAMES,
} from "../app-config";

const NEW_GAME_IDS = new Set(["sudoku", "mathinik"]);

export const getResultDialogFeaturedGameList = (id: string) => {
  const withResultLink = (game: FeaturedGame) => {
    const isVault = game.id === id;
    return {
      ...game,
      href: isVault ? `${game.path}/vault` : game.path,
      isVault,
      isNew: !isVault && NEW_GAME_IDS.has(game.id),
    };
  };

  return {
    saltong: RESULTS_DIALOG_SALTONG_GAMES.map(withResultLink),
    games: RESULTS_DIALOG_FEATURED_GAME_LIST.map(withResultLink),
  };
};
