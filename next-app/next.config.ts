import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

// Same validation as lib/site.ts, which this config file cannot import.
const configuredUrl = process.env.SITE_URL?.replace(/\/$/, "");
const siteUrl =
  configuredUrl && /^https:\/\/[^/]+$/.test(configuredUrl)
    ? configuredUrl
    : undefined;

const nextConfig = (phase: string): NextConfig => ({
  poweredByHeader: false,
  async redirects() {
    // Production is also reachable at Vercel's own *.vercel.app addresses, and
    // Google indexed that duplicate despite its canonical tags. Send its pages
    // to the real domain. Previews keep working, and /api stays reachable there
    // because Vercel cron requests do not follow redirects.
    if (!siteUrl || process.env.VERCEL_ENV !== "production") return [];
    return [
      {
        source: "/:path((?!api/|_next/).*)",
        has: [{ type: "host", value: ".*\\.vercel\\.app" }],
        destination: `${siteUrl}/:path`,
        permanent: true,
      },
    ];
  },
  // Running a preview alongside dev must not overwrite either server's chunks.
  distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
  // Each language has its own static root document with the correct HTML lang.
  experimental: { globalNotFound: true },
  async headers() {
    // Keep HTML and HTTP indexing instructions consistent in all languages.
    return [
      "/:houseId(house\\d+)",
      "/zh/:houseId(house\\d+)",
      "/zh-hant/:houseId(house\\d+)",
    ].map((source) => ({
      source,
      headers: [{ key: "X-Robots-Tag", value: "noindex, follow" }],
    }));
  },
  images: {
    // WebP avoids AVIF's slower first-request encoding on the project library.
    formats: ["image/webp"],
    qualities: [65, 75, 90],
    deviceSizes: [640, 960, 1280, 1600, 1920],
    imageSizes: [96, 160, 320, 480],
    minimumCacheTTL: 86400,
  },
});
export default nextConfig;
