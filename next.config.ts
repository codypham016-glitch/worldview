import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  // Some pages read several outside sources, and a slow one should not stop a deployment.
  staticPageGenerationTimeout: 120,
  experimental: { agentUpgrade: false },
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    },
    { source: "/geo/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=604800" }] },
  ],
};
export default config;
