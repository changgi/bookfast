import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    root: process.cwd(),
  },
  images: {
    unoptimized: true,
  },
  // Full-length EPUB/PDF editions live outside public/ (private-books/) so they
  // are only reachable through the entitlement-checked download route handler.
  outputFileTracingIncludes: {
    "/api/download/[id]": ["./private-books/**/*.epub", "./private-books/**/*.pdf"],
  },
};

export default nextConfig;
