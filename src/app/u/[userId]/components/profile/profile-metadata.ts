import type { Metadata } from "next";
import { canonicalUrl } from "@/lib/seo";

/**
 * Titles and link previews. The layout adds the site name to titles. Without an owner, the visitor can't see this page,
 * so nothing here may say whether the player exists.
 */
export function getProfileMetadata(
  owner: { username: string; display_name: string | null } | null
): Metadata {
  const robots = { index: false };
  if (!owner) return { title: "Profile", robots };

  const { username } = owner;
  const name = owner.display_name ?? username;
  const description = `See ${name}’s stats and achievements on Saltong Hub.`;
  return {
    title: `${name} (@${username})`,
    description,
    robots,
    openGraph: {
      title: `${name} on Saltong Hub`,
      description,
      type: "profile",
      url: canonicalUrl(`/u/${username}`),
    },
  };
}
