import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: false,
    agentUpgrade: false,
  },
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  agentRules: false,
  turbopack: {
    // msw/browser помечен `node: null`, из-за чего SSR-проход клиентского компонента его не находит.
    resolveAlias: { "msw/browser": "./node_modules/msw/lib/browser/index.js" },
  },
};

export default nextConfig;
