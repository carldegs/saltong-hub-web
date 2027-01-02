import { Tables } from "@/lib/supabase/types";

export const PROFILE_VISIBILITIES = ["private", "public"] as const;
export type ProfileVisibility = (typeof PROFILE_VISIBILITIES)[number];

/** Visibility has its own setting, so the profile forms leave it out. */
export type Profile = Omit<Tables<"profiles">, "visibility"> & {
  visibility?: string;
};
