import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  outputFileTracingRoot: process.cwd(),
  async headers() {
    return [
      {
        // Static art (bat, pumpkin, parchment, mascot, wallpaper) rarely changes and has no hashed
        // file name. Without this, Vercel asks the server to revalidate it on every use.
        source: "/:path*.(png|jpg|jpeg|webp|svg)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=604800, stale-while-revalidate=86400",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
