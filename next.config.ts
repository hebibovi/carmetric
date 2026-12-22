import type { NextConfig } from "next";

/**
 * Static export for GitHub Pages.
 *
 * - `output: "export"` writes plain HTML/CSS/JS to `out/` (no server needed).
 * - NEXT_PUBLIC_BASE_PATH is the sub-path the site is served from, e.g. "/carmetric"
 *   for https://<user>.github.io/carmetric. Leave it unset for a custom domain or local use.
 * - Cache Components and Partial Prefetching are not supported with static export, so
 *   they stay off. The app has no request-time data, so nothing depends on them.
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH?.replace(/\/$/, "") || undefined;

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  // Emit /about/index.html (not about.html) so static hosts like GitHub Pages resolve
  // every route without clashing with the about/ folder Next also writes.
  trailingSlash: true,
  images: { unoptimized: true },
  // Every page lives under /[lang], so the 404 page is a document of its own.
  experimental: { globalNotFound: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
