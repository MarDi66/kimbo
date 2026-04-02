import type { MetadataRoute } from "next";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAllBlogPosts } from "@/lib/blog";
import type { Video, Profile } from "@/types/database";

type SitemapVideo = Pick<
  Video,
  "user_id" | "slug" | "updated_at" | "published_at" | "created_at"
>;

type SitemapProfile = Pick<Profile, "id" | "username">;

function chunk<T>(items: T[], size: number) {
  const result: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    result.push(items.slice(index, index + size));
  }
  return result;
}

async function fetchAllPublishedVideos() {
  const supabase = createAdminClient();
  const pageSize = 1000;
  let from = 0;
  let done = false;
  const videos: SitemapVideo[] = [];

  while (!done) {
    const { data, error } = await supabase
      .from("videos")
      .select("user_id, slug, updated_at, published_at, created_at")
      .eq("status", "published")
      .range(from, from + pageSize - 1)
      .overrideTypes<SitemapVideo[]>();

    if (error) {
      throw error;
    }

    videos.push(...(data || []));
    if (!data || data.length < pageSize) {
      done = true;
    } else {
      from += pageSize;
    }
  }

  return videos;
}

async function fetchProfilesByIds(userIds: string[]) {
  if (userIds.length === 0) return [];
  const supabase = createAdminClient();
  const results: SitemapProfile[] = [];

  for (const batch of chunk(userIds, 500)) {
    const { data, error } = await supabase
      .from("profiles")
      .select("id, username")
      .in("id", batch)
      .overrideTypes<SitemapProfile[]>();

    if (error) {
      throw error;
    }

    results.push(...(data || []));
  }

  return results;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (!baseUrl) {
    console.error("Missing NEXT_PUBLIC_APP_URL for sitemap generation.");
    return [];
  }

  try {
    const videos = await fetchAllPublishedVideos();
    const userIds = Array.from(new Set(videos.map((video) => video.user_id)));
    const profiles = await fetchProfilesByIds(userIds);
    const profileById = new Map(
      profiles.map((profile) => [profile.id, profile]),
    );

    const urls: MetadataRoute.Sitemap = [
      {
        url: baseUrl,
        lastModified: new Date(),
        changeFrequency: "weekly",
        priority: 1.0,
      },
      {
        url: `${baseUrl}/videos`,
        lastModified: new Date(),
        changeFrequency: "daily",
        priority: 0.8,
      },
      {
        url: `${baseUrl}/pricing`,
        lastModified: new Date(),
        changeFrequency: "monthly",
        priority: 0.6,
      },
      {
        url: `${baseUrl}/privacy`,
        lastModified: new Date(),
        changeFrequency: "yearly",
        priority: 0.3,
      },
      {
        url: `${baseUrl}/terms`,
        lastModified: new Date(),
        changeFrequency: "yearly",
        priority: 0.3,
      },
      {
        url: `${baseUrl}/blog`,
        lastModified: new Date(),
        changeFrequency: "weekly",
        priority: 0.8,
      },
    ];

    const blogPosts = getAllBlogPosts();
    for (const post of blogPosts) {
      urls.push({
        url: `${baseUrl}/blog/${post.slug}`,
        lastModified: new Date(
          post.frontmatter.updatedAt || post.frontmatter.publishedAt,
        ),
        changeFrequency: "monthly",
        priority: 0.7,
      });
    }

    const creatorUrls = new Set<string>();
    for (const video of videos) {
      const profile = profileById.get(video.user_id);
      if (!profile?.username) continue;

      const creatorUrl = `${baseUrl}/${profile.username}`;
      if (!creatorUrls.has(creatorUrl)) {
        creatorUrls.add(creatorUrl);
        urls.push({
          url: creatorUrl,
          lastModified: new Date(),
          changeFrequency: "weekly",
          priority: 0.7,
        });
      }

      const lastModified =
        video.updated_at || video.published_at || video.created_at;
      urls.push({
        url: `${creatorUrl}/${video.slug}`,
        lastModified: lastModified ? new Date(lastModified) : new Date(),
        changeFrequency: "monthly",
        priority: 0.7,
      });
    }

    return urls;
  } catch (error) {
    console.error("Failed to generate sitemap:", error);
    return [];
  }
}
