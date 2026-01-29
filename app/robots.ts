import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL;
  const sitemapBase = baseUrl || "https://example.com";

  return {
    rules: {
      userAgent: "*",
      allow: "/",
    },
    sitemap: [`${sitemapBase}/sitemap.xml`, `${sitemapBase}/video-sitemap.xml`],
  };
}
