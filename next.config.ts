import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "img.youtube.com",
        pathname: "/vi/**",
      },
      {
        protocol: "https",
        hostname: "gqwcpylobarnnlyarfad.supabase.co",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
