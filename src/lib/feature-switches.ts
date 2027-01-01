/**
 * Launch switches for achievements. All are off unless set to "true". Read them
 * on the server and pass the result down, so changing one needs no code change.
 */
const isOn = (value: string | undefined) => value === "true";

/** Checked saves for every game, and awarding badges. */
export const areCheckedSavesEnabled = () =>
  isOn(process.env.ACHIEVEMENTS_SAVES_ENABLED);

/** Achievements pages, the new profile, unlock messages, and sharing. */
export const isAchievementsUiEnabled = () =>
  isOn(process.env.ACHIEVEMENTS_UI_ENABLED);

/** The profile visibility setting and public profiles. */
export const arePublicProfilesEnabled = () =>
  isOn(process.env.PUBLIC_PROFILES_ENABLED);
