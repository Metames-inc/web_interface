import type { NextConfig } from "next";

/** STATIC_EXPORT=1 produces a static preview build (out/) for sharing; the app needs no server in the MVP. */
const isExport = process.env.STATIC_EXPORT === "1";

const nextConfig: NextConfig = {
  ...(isExport ? { output: "export" as const, images: { unoptimized: true } } : {}),
  // Partial prerendering is not supported by static export.
  cacheComponents: !isExport,
  partialPrefetching: !isExport,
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
