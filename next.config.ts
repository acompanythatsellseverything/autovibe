import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  // Configure Turbopack to exclude Strapi folder
  turbopack: {
    resolveAlias: {
      // This helps exclude the folder from processing
    },
  },
  // Set output file tracing root to silence lockfile warning
  outputFileTracingRoot: path.join(__dirname),
  images: {
    // Only the site's own picture host. Never use a wildcard host here: the optimizer would
    // fetch and decode files from any server a visitor names.
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'api.autovibe.es',
        pathname: '/uploads/**',
      },
    ],
    // Disable image optimization in development to avoid private IP issues with localhost
    unoptimized: process.env.NODE_ENV === 'development',
  },
};

export default nextConfig;
