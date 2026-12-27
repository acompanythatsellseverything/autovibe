import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  // Without this, Next.js looks for a lockfile in the folders above and warns
  outputFileTracingRoot: path.join(__dirname),
  // proxy.ts removes a final slash itself, together with the other address variants, in one redirect
  skipTrailingSlashRedirect: true,
  images: {
    // Only pictures of the site itself. Never allow other hosts here: the optimizer would
    // fetch and decode files from any server a visitor names.
    remotePatterns: [],
    // 75 is the standard, 80 is for the covers in the lists, which contain small text
    qualities: [75, 80],
    unoptimized: process.env.NODE_ENV === 'development',
  },
  // Metadata always goes into the head of the first HTML, for every visitor and every search engine
  htmlLimitedBots: /.*/,
};

export default nextConfig;
