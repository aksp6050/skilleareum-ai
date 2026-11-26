import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      // Legacy → new locations (after the Nov 2026 nav refactor)
      { source: "/todays-activities", destination: "/my-journey", permanent: true },
      { source: "/analytics", destination: "/analyses", permanent: true },
      { source: "/career-passport/badges", destination: "/skill-badge", permanent: true },
    ];
  },
  // The SQLite dev database lives inside the project (prisma/dev.db). Almost
  // every request writes to it (CostLog, AgentRun, and especially the SuperMind
  // heartbeat fired on each dashboard mount). By default the dev server's file
  // watcher treats those writes as source changes and recompiles — which
  // reloads the page, which remounts the dashboard, which fires the heartbeat
  // again: an endless recompile/Fast-Refresh loop that makes the dashboard and
  // the /demo flow thrash and never settle. Nothing in prisma/ is imported by
  // the running app (the client is generated into node_modules), so exclude the
  // whole folder from the watcher to break the loop.
  webpack: (config, { dev }) => {
    if (dev) {
      config.watchOptions = {
        ...config.watchOptions,
        ignored: ["**/node_modules/**", "**/.git/**", "**/.next/**", "**/prisma/**"],
      };
    }
    return config;
  },
};

export default nextConfig;
