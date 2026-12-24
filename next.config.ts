import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  output: "standalone",
  serverExternalPackages: ["firebase-admin", "pg"],
  allowedDevOrigins: ["*.us-west2.run.app", "localhost:3000"],
  cacheComponents: true,
  partialPrefetching: false,
  experimental: {
    serverActions: {
      allowedOrigins: ["*.us-west2.run.app", "localhost:3000"],
    },
  },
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
