import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Video, Profile } from "@/types/database";

type SitemapVideo = Pick<
  Video,
  | "id"
  | "user_id"
  | "slug"
  | "title"
  | "description"
  | "target_question"
  | "thumbnail_url"
  | "published_at"
  | "created_at"
  | "duration_seconds"
  | "video_provider"
  | "youtube_id"
  | "youtube_url"
  | "api_video_player_url"
  | "api_video_mp4_url"
>;

type SitemapProfile = Pick<Profile, "id" | "username">;

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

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
      .select(
        "id, user_id, slug, title, description, target_question, thumbnail_url, published_at, created_at, duration_seconds, video_provider, youtube_id, youtube_url, api_video_player_url, api_video_mp4_url",
      )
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

function buildVideoEntry(input: {
  baseUrl: string;
  username: string;
  video: SitemapVideo;
}) {
  const { baseUrl, username, video } = input;
  const pageUrl = `${baseUrl}/${username}/${video.slug}`;

  if (!video.thumbnail_url) {
    return null;
  }

  const description =
    video.description ||
    video.target_question ||
    "Watch this video on Kimbo.";
  const published =
    video.published_at || video.created_at || new Date().toISOString();

  let playerUrl: string | null = null;
  if (video.video_provider === "youtube") {
    playerUrl =
      video.youtube_id
        ? `https://www.youtube.com/embed/${video.youtube_id}`
        : video.youtube_url || null;
  } else {
    playerUrl = video.api_video_player_url || null;
  }

  const contentUrl = video.api_video_mp4_url || null;

  return `
  <url>
    <loc>${escapeXml(pageUrl)}</loc>
    <video:video>
      <video:thumbnail_loc>${escapeXml(video.thumbnail_url)}</video:thumbnail_loc>
      <video:title>${escapeXml(video.title)}</video:title>
      <video:description>${escapeXml(description)}</video:description>
      <video:publication_date>${escapeXml(published)}</video:publication_date>
      ${video.duration_seconds ? `<video:duration>${video.duration_seconds}</video:duration>` : ""}
      ${playerUrl ? `<video:player_loc>${escapeXml(playerUrl)}</video:player_loc>` : ""}
      ${contentUrl ? `<video:content_loc>${escapeXml(contentUrl)}</video:content_loc>` : ""}
    </video:video>
  </url>`;
}

export async function GET() {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (!baseUrl) {
    return new NextResponse("Missing NEXT_PUBLIC_APP_URL", { status: 500 });
  }

  try {
    const videos = await fetchAllPublishedVideos();
    const userIds = Array.from(new Set(videos.map((video) => video.user_id)));
    const profiles = await fetchProfilesByIds(userIds);
    const profileById = new Map(
      profiles.map((profile) => [profile.id, profile]),
    );

    const entries = videos
      .map((video) => {
        const profile = profileById.get(video.user_id);
        if (!profile?.username) return null;
        return buildVideoEntry({ baseUrl, username: profile.username, video });
      })
      .filter(Boolean)
      .join("");

    const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${entries}
</urlset>`;

    return new NextResponse(body, {
      headers: {
        "Content-Type": "application/xml",
      },
    });
  } catch (error) {
    console.error("Failed to generate video sitemap:", error);
    return new NextResponse("Failed to generate video sitemap", { status: 500 });
  }
}
