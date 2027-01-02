import { vercelAdapter } from "@flags-sdk/vercel";
import { flag } from "flags/next";
import { createClient } from "@/lib/supabase/server";

/**
 * Launch switches for achievements. Each is an environment variable, and all
 * are off unless set to "true". Read them on the server and pass the result
 * down, so changing one needs no code change.
 *
 * The screen switches can also be "flag". Then Vercel's flags decide for each
 * signed-in player, and changing them there needs no redeploy. Use it to try
 * something on a few players, then set "true": Vercel limits or bills how often
 * flags are read.
 */
const isOn = (value: string | undefined) => value === "true";

type Entities = { user: { id: string } };

const achievementsUi = flag<boolean, Entities>({
  key: "achievements-ui",
  description: "Achievements pages, the new profile, and new badges in results",
  adapter: vercelAdapter,
  defaultValue: false,
});

const publicProfiles = flag<boolean, Entities>({
  key: "public-profiles",
  description: "The profile visibility setting and public profiles",
  adapter: vercelAdapter,
  defaultValue: false,
});

async function isOnForPlayer(
  value: string | undefined,
  playerFlag: typeof achievementsUi
) {
  if (value !== "flag") return isOn(value);

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  return id ? playerFlag.run({ identify: { user: { id } } }) : false;
}

/** Checked saves for every game, and awarding badges. */
export const areCheckedSavesEnabled = () =>
  isOn(process.env.ACHIEVEMENTS_SAVES_ENABLED);

/** Achievements pages, the new profile, unlock messages, and sharing. */
export const isAchievementsUiEnabled = () =>
  isOnForPlayer(process.env.ACHIEVEMENTS_UI_ENABLED, achievementsUi);

/** The profile visibility setting and public profiles. */
export const arePublicProfilesEnabled = () =>
  isOnForPlayer(process.env.PUBLIC_PROFILES_ENABLED, publicProfiles);
