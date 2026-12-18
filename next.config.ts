import type { NextConfig } from "next";

const config: NextConfig = {
  reactStrictMode: true,
  // Lets a check build go to its own folder so it never disturbs a running dev server.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // The Docker image uses the small standalone build. Vercel ignores this.
  output: process.env.DOCKER_BUILD ? "standalone" : undefined,
  // Heavy server-only libraries are kept out of the bundler.
  serverExternalPackages: ["pdf-lib", "mammoth", "jszip", "unpdf"],
  // Security headers for every response.
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default config;
