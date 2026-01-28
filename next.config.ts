import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: "500mb",
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "img.youtube.com",
        pathname: "/vi/**",
      },
      {
        protocol: "https",
        hostname: "i.ytimg.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "gqwcpylobarnnlyarfad.supabase.co",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "cdn.api.video",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
