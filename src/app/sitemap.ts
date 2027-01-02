import { MetadataRoute } from "next";
import { getBlogPosts } from "./patch-notes/utils";
import { SITE_URL } from "@/lib/seo";
import { GAME_GUIDES } from "@/features/game-guides/config";

const baseUrl = SITE_URL;
const FILIPINO_WORDLE_LAST_MODIFIED = new Date("2026-08-21T00:00:00.000Z");
const SITE_LAST_MODIFIED = new Date("2026-09-09T00:00:00.000Z");
const BALITA_LAST_MODIFIED = new Date("2026-12-31T00:00:00.000Z");
const GAME_ROUTES_LAST_MODIFIED = new Date("2026-08-21T00:00:00.000Z");
const POLICIES_LAST_MODIFIED = new Date("2026-12-30T00:00:00.000Z");

// Play game variants
const playVariants = ["", "mini", "max", "hex", "sudoku", "mathinik"];

export default function sitemap(): MetadataRoute.Sitemap {
  // Get all published blog posts
  const blogPosts = getBlogPosts(false); // false = exclude drafts

  // Map blog posts to sitemap entries
  const blogs = blogPosts.map((post) => ({
    url: `${baseUrl}/patch-notes/${post.slug}`,
    lastModified: new Date(post.metadata.publishedAt),
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  // Generate play pages dynamically - Priority 1.0
  const playPages = playVariants.map((variant) => ({
    url: `${baseUrl}/play${variant ? `/${variant}` : ""}`,
    lastModified: GAME_ROUTES_LAST_MODIFIED,
    changeFrequency: "daily" as const,
    priority: 1.0,
  }));

  const guidePages = GAME_GUIDES.map((guide) => ({
    url: `${baseUrl}${guide.path}`,
    lastModified: SITE_LAST_MODIFIED,
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  // Static routes sorted by priority
  const routes = [
    // Home page - Priority 0.9
    {
      url: baseUrl,
      lastModified: SITE_LAST_MODIFIED,
      changeFrequency: "daily" as const,
      priority: 0.9,
    },
    // Contribute - Priority 0.8
    {
      url: `${baseUrl}/contribute`,
      lastModified: SITE_LAST_MODIFIED,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    },
    {
      url: `${baseUrl}/filipino-wordle`,
      lastModified: FILIPINO_WORDLE_LAST_MODIFIED,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    },
    {
      url: `${baseUrl}/balita`,
      lastModified: BALITA_LAST_MODIFIED,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    },
    {
      url: `${baseUrl}/how-to-play`,
      lastModified: SITE_LAST_MODIFIED,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    },
    // Other pages - Priority 0.3
    {
      url: `${baseUrl}/about`,
      lastModified: SITE_LAST_MODIFIED,
      changeFrequency: "monthly" as const,
      priority: 0.3,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: SITE_LAST_MODIFIED,
      changeFrequency: "monthly" as const,
      priority: 0.3,
    },
    {
      url: `${baseUrl}/patch-notes`,
      lastModified: SITE_LAST_MODIFIED,
      changeFrequency: "weekly" as const,
      priority: 0.3,
    },
    {
      url: `${baseUrl}/policies`,
      lastModified: POLICIES_LAST_MODIFIED,
      changeFrequency: "yearly" as const,
      priority: 0.3,
    },
    {
      url: `${baseUrl}/policies/privacy`,
      lastModified: POLICIES_LAST_MODIFIED,
      changeFrequency: "yearly" as const,
      priority: 0.3,
    },
    {
      url: `${baseUrl}/policies/terms`,
      lastModified: POLICIES_LAST_MODIFIED,
      changeFrequency: "yearly" as const,
      priority: 0.3,
    },
    {
      url: `${baseUrl}/policies/cookies`,
      lastModified: POLICIES_LAST_MODIFIED,
      changeFrequency: "yearly" as const,
      priority: 0.3,
    },
    {
      url: `${baseUrl}/policies/ai`,
      lastModified: POLICIES_LAST_MODIFIED,
      changeFrequency: "yearly" as const,
      priority: 0.3,
    },
  ];

  return [...playPages, ...guidePages, ...routes, ...blogs];
}
