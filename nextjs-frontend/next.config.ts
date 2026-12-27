import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Project instructions live in the repository root.
  agentRules: false,
  experimental: { agentUpgrade: false },
  devIndicators: false,
};

export default nextConfig;
