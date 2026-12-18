import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Project instructions live in the repository root.
  agentRules: false,
  experimental: { agentUpgrade: false },
  devIndicators: false,
  async rewrites() {
    return [{
      source: "/enquiries",
      destination: process.env.CONTACT_MESSAGE_SERVICE_URL || "http://127.0.0.1:8001/service/send/message",
    }];
  },
};

export default nextConfig;
