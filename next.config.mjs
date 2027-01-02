import createMDX from "@next/mdx";

// Pages that look the same for every signed-out visitor. Each one has a
// prerendered copy under src/app/signed-out. Slugs exclude dots so that images
// in public/patch-notes are still served as files.
const SIGNED_OUT_STATIC_PAGES = [
  "/about",
  "/balita",
  "/contact",
  "/contribute",
  "/filipino-wordle",
  "/how-to-play",
  "/how-to-play/:game([^./]+)",
  "/patch-notes",
  "/patch-notes/:slug([^./]+)",
  "/policies",
  "/policies/:policy(cookies|privacy|terms)",
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // TOOD: look into enabling and utilizing this
  // cacheComponents: true,
  turbopack: {
    rules: {
      "*.svg": {
        loaders: ["@svgr/webpack"],
        as: "*.js",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
        ],
      },
      {
        source: "/favicon.ico",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/:filename(main|max|mini|hex).svg",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=2592000, immutable",
          },
        ],
      },
      {
        source: "/:filename(botw).png",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=2592000, immutable",
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/blog",
        destination: "/patch-notes",
        permanent: true,
      },
      // The prerendered copies are internal. Keep one public URL per page.
      {
        source: "/signed-out/:path*",
        destination: "/:path*",
        permanent: false,
      },
    ];
  },
  async rewrites() {
    return {
      // Signed-out visitors get the prerendered copy. Anyone with a Supabase
      // session cookie keeps the normal page, rendered per request.
      // Keep the cookie pattern the same as the matcher in src/proxy.ts.
      beforeFiles: SIGNED_OUT_STATIC_PAGES.map((source) => ({
        source,
        destination: `/signed-out${source.replace(/\(.*\)/, "")}`,
        missing: [
          {
            type: "header",
            key: "cookie",
            value: ".*sb-[^;]*-auth-token.*",
          },
        ],
      })),
    };
  },
  pageExtensions: ["js", "jsx", "mdx", "ts", "tsx"],
};

import { withVercelToolbar } from "@vercel/toolbar/plugins/next";

const withMDX = createMDX({
  options: {
    remarkPlugins: ["remark-gfm"],
  },
});

export default withMDX(withVercelToolbar()(nextConfig));
