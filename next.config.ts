import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Enables Partial Pre-Rendering (PPR) and the "use cache" directive.
  // In Next.js 16 this graduated from experimental.cacheComponents to a
  // top-level option.
  cacheComponents: true,
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
