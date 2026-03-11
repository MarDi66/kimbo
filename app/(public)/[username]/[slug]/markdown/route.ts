import { createClient } from "@/lib/supabase/server";
import {
  getHybridSections,
  getSummaryFromSections,
  getTimeRequiredFromSections,
  sectionToPlainText,
} from "@/lib/hybrid-sections";
import type { HybridPage, Profile, Video } from "@/types/database";

type Params = Promise<{ username: string; slug: string }>;

function formatChapterTimestamp(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (value: number) => String(value).padStart(2, "0");

  if (hours > 0) {
    return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${minutes}:${pad(seconds)}`;
}

function renderSection(title: string, body: string) {
  const content = body.trim() ? body.trim() : "None.";
  return `## ${title}\n\n${content}\n`;
}

function renderList(items: string[], prefix = "-") {
  if (items.length === 0) return "None.";
  return items.map((item) => `${prefix} ${item}`).join("\n");
}

function toSingleLine(value: string | null | undefined) {
  if (!value) return "";
  return value.replace(/\s+/g, " ").trim();
}

function toYamlValue(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") return "null";
  if (typeof value === "number") return String(value);
  const escaped = toSingleLine(value).replace(/"/g, '\\"');
  return `"${escaped}"`;
}

function toHybridMarkdown({
  profile,
  video,
  hybridPage,
}: {
  profile: Pick<Profile, "username" | "display_name">;
  video: Video;
  hybridPage: HybridPage | null;
}) {
  const sections = getHybridSections(hybridPage);
  const sectionSummary = getSummaryFromSections(sections);
  const timeRequiredMinutes = getTimeRequiredFromSections(sections);
  const title = hybridPage?.meta_title || video.title;
  const summary =
    sectionSummary ||
    hybridPage?.meta_description ||
    video.description ||
    video.target_question;
  const canonicalUrl = `${process.env.NEXT_PUBLIC_APP_URL}/${profile.username}/${video.slug}`;
  const sourceUrl =
    video.youtube_url ||
    video.api_video_player_url ||
    video.api_video_mp4_url ||
    video.api_video_hls_url ||
    null;
  const publishedAt = video.published_at || video.created_at;
  const durationSeconds = video.duration_seconds ?? null;
  const durationMinutes =
    durationSeconds && durationSeconds > 0
      ? Math.round(durationSeconds / 60)
      : null;
  const chapters =
    (video.chapters as { start_seconds: number; title: string }[]) || [];

  const metadata: string[] = [];
  const addMeta = (key: string, value: string | number | null | undefined) => {
    if (value === null || value === undefined || value === "") return;
    metadata.push(`${key}: ${toYamlValue(value)}`);
  };

  addMeta("type", "video");
  addMeta("title", title);
  addMeta("summary", summary);
  addMeta("canonical_url", canonicalUrl);
  addMeta("creator", profile.display_name || profile.username);
  addMeta("username", profile.username);
  addMeta("slug", video.slug);
  addMeta("video_provider", video.video_provider);
  addMeta("video_url", sourceUrl);
  addMeta("thumbnail_url", video.thumbnail_url);
  addMeta("published_at", publishedAt);
  addMeta("updated_at", video.updated_at);
  addMeta("duration_seconds", durationSeconds);
  addMeta("duration_minutes", durationMinutes);
  addMeta("language", video.api_video_language);
  addMeta("captions_status", video.captions_status);
  addMeta("target_question", video.target_question);

  const frontMatter =
    metadata.length > 0 ? `---\n${metadata.join("\n")}\n---\n\n` : "";

  const keyFacts = [
    `Canonical URL: ${canonicalUrl}`,
    sourceUrl ? `Video URL: ${sourceUrl}` : "",
    `Creator: ${profile.display_name || profile.username}`,
    `Target question: ${video.target_question}`,
    publishedAt ? `Published: ${publishedAt}` : "",
    `Updated: ${video.updated_at}`,
    durationSeconds ? `Duration: ${durationSeconds} seconds` : "",
    durationMinutes ? `Duration (rounded): ${durationMinutes} minutes` : "",
    timeRequiredMinutes ? `Time required: ${timeRequiredMinutes} minutes` : "",
    video.api_video_language ? `Language: ${video.api_video_language}` : "",
    `Captions: ${video.captions_status}`,
  ].filter(Boolean);

  const markdownParts = [
    frontMatter,
    `# ${title}`,
    "",
    renderSection("Summary", summary || "Not provided."),
    renderSection("Key facts", renderList(keyFacts)),
    renderSection(
      "Chapters",
      chapters.length === 0
        ? "None."
        : chapters
            .map(
              (chapter) =>
                `- ${formatChapterTimestamp(chapter.start_seconds)} — ${chapter.title}`,
            )
            .join("\n"),
    ),
    ...sections.map((section) => renderSection(section.title, sectionToPlainText(section))),
    renderSection("Transcript", video.transcript || ""),
  ];

  return `${markdownParts.join("\n").trim()}\n`;
}

export async function GET(
  _request: Request,
  { params }: { params: Params },
) {
  const { username, slug } = await params;
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, username, display_name")
    .eq("username", username)
    .single<Pick<Profile, "id" | "username" | "display_name">>();

  if (!profile) {
    return new Response("Not found", { status: 404 });
  }

  const { data: video } = await supabase
    .from("videos")
    .select("*, hybrid_pages(*)")
    .eq("user_id", profile.id)
    .eq("slug", slug)
    .eq("status", "published")
    .single<Video & { hybrid_pages: HybridPage | null }>();

  if (!video) {
    return new Response("Not found", { status: 404 });
  }

  const markdown = toHybridMarkdown({
    profile: {
      username: profile.username,
      display_name: profile.display_name,
    },
    video,
    hybridPage: video.hybrid_pages,
  });

  return new Response(markdown, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
    },
  });
}
