import type { NextConfig } from "next";

/** STATIC_EXPORT=1 produces a static preview build (out/) for sharing; the app needs no server in the MVP. */
const isExport = process.env.STATIC_EXPORT === "1";

const nextConfig: NextConfig = {
  ...(isExport ? { output: "export" as const, images: { unoptimized: true } } : {}),
  // ASSUMPTION (D17): Cache Components / PPR off. The MVP is client-rendered over mock repositories;
  // there is no server data to cache, and PPR is incompatible with the static preview export.
  cacheComponents: false,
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
