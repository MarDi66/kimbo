import { createAdminClient } from "@/lib/supabase/admin";
import type { Video, Profile } from "@/types/database";

type FullVideo = Pick<
  Video,
  | "user_id"
  | "slug"
  | "title"
  | "description"
  | "target_question"
  | "published_at"
>;

type FullProfile = Pick<Profile, "id" | "username" | "display_name">;

export async function GET() {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (!baseUrl) {
    return new Response("Configuration error", { status: 500 });
  }

  try {
    const supabase = createAdminClient();

    const { data: videos, error } = await supabase
      .from("videos")
      .select(
        "user_id, slug, title, description, target_question, published_at",
      )
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(500)
      .overrideTypes<FullVideo[]>();

    if (error) throw error;

    const videoItems = videos || [];
    const userIds = Array.from(new Set(videoItems.map((v) => v.user_id)));

    let profileById = new Map<string, FullProfile>();
    if (userIds.length > 0) {
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("id, username, display_name")
        .in("id", userIds)
        .overrideTypes<FullProfile[]>();

      if (profilesError) throw profilesError;

      profileById = new Map(
        (profiles || []).map((p) => [p.id, p]),
      );
    }

    const lines: string[] = [
      "# Kimbo — Full Content Index",
      "",
      `> Generated: ${new Date().toISOString()}`,
      "",
      "Kimbo converts YouTube videos into structured, AI-readable web pages.",
      "Each entry below links to a dedicated page with structured data (JSON-LD),",
      "full transcript, chapters, FAQs, steps, tools, and more.",
      "",
      "## Formats",
      "",
      "- HTML (primary): /{username}/{slug}",
      "- Markdown: /{username}/{slug}.md",
      "- Captions (WebVTT): /{username}/{slug}.vtt",
      "",
      "## Sitemaps",
      "",
      `- XML: ${baseUrl}/sitemap.xml`,
      `- Video: ${baseUrl}/video-sitemap.xml`,
      "",
      `## Published Videos (${videoItems.length})`,
      "",
    ];

    for (const video of videoItems) {
      const profile = profileById.get(video.user_id);
      if (!profile?.username) continue;

      const url = `${baseUrl}/${profile.username}/${video.slug}`;
      const author = profile.display_name || profile.username;
      const description =
        video.target_question || video.description || "No description.";

      lines.push(`### ${video.title}`);
      lines.push(`- URL: ${url}`);
      lines.push(`- Markdown: ${url}.md`);
      lines.push(`- Author: ${author}`);
      lines.push(`- Description: ${description}`);
      if (video.published_at) {
        lines.push(
          `- Published: ${new Date(video.published_at).toISOString().split("T")[0]}`,
        );
      }
      lines.push("");
    }

    return new Response(lines.join("\n"), {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=3600, s-maxage=3600",
      },
    });
  } catch (error) {
    console.error("Failed to generate llms-full.txt:", error);
    return new Response("Unable to generate content index", { status: 500 });
  }
}
