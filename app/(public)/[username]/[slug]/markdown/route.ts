import { createClient } from "@/lib/supabase/server";
import type { Chapter } from "@/lib/chapters";
import {
  deriveSectionsFromLegacyHybridPage,
  getSummaryFromSections,
  parseSectionsFromDb,
} from "@/lib/hybrid-sections";
import {
  buildTimestampUrl,
  buildTranscriptChunks,
  normalizeLanguageTag,
  parseTranscriptSegments,
} from "@/lib/transcript";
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

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter(Boolean) : [];
}

function asStepsArray(
  value: unknown,
): { title: string; description: string }[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => ({
      title: typeof item?.title === "string" ? item.title : "",
      description: typeof item?.description === "string" ? item.description : "",
    }))
    .filter((item) => item.title || item.description);
}

function asToolsArray(
  value: unknown,
): { name: string; url?: string }[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => ({
      name: typeof item?.name === "string" ? item.name : "",
      url: typeof item?.url === "string" ? item.url : undefined,
    }))
    .filter((item) => item.name);
}

function asTroubleshootingArray(
  value: unknown,
): { problem: string; fix: string }[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => ({
      problem: typeof item?.problem === "string" ? item.problem : "",
      fix: typeof item?.fix === "string" ? item.fix : "",
    }))
    .filter((item) => item.problem || item.fix);
}

function asFaqArray(value: unknown): { question: string; answer: string }[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => ({
      question: typeof item?.question === "string" ? item.question : "",
      answer: typeof item?.answer === "string" ? item.answer : "",
    }))
    .filter((item) => item.question || item.answer);
}

function renderSection(title: string, body: string) {
  const content = body.trim() ? body.trim() : "None.";
  return `## ${title}\n\n${content}\n`;
}

function renderCitations(
  citations: {
    anchor_id: string;
    start_seconds: number;
    end_seconds: number;
    label: string;
    excerpt: string;
  }[],
) {
  if (citations.length === 0) return "";

  return [
    "Sources:",
    ...citations.map(
      (citation) =>
        `- ${citation.label} (#${citation.anchor_id}) — ${citation.excerpt}`,
    ),
  ].join("\n");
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
  const storedSections = parseSectionsFromDb(hybridPage?.sections);
  const hasStoredSections = Boolean(storedSections && storedSections.length > 0);
  const sections = hasStoredSections
    ? (storedSections ?? [])
    : deriveSectionsFromLegacyHybridPage(hybridPage);
  const sectionSummary = getSummaryFromSections(sections);

  const title = hybridPage?.meta_title || video.title;
  const summary =
    sectionSummary ||
    hybridPage?.summary ||
    video.description ||
    video.target_question;
  const canonicalUrl = `${process.env.NEXT_PUBLIC_APP_URL}/${profile.username}/${video.slug}`;
  const captionUrl = `${canonicalUrl}.vtt`;
  const sourceUrl =
    video.youtube_url ||
    video.api_video_player_url ||
    video.api_video_mp4_url ||
    video.api_video_hls_url ||
    null;
  const transcriptLanguage =
    normalizeLanguageTag(video.transcript_language || video.api_video_language) || null;
  const publishedAt = video.published_at || video.created_at;
  const durationSeconds = video.duration_seconds ?? null;
  const durationMinutes =
    durationSeconds && durationSeconds > 0
      ? Math.round(durationSeconds / 60)
      : null;

  const keyTakeaways = asStringArray(hybridPage?.key_takeaways);
  const keyOutcomes = asStringArray(hybridPage?.key_outcomes);
  const constraints = asStringArray(hybridPage?.constraints);
  const finalChecklist = asStringArray(hybridPage?.final_checklist);
  const steps = asStepsArray(hybridPage?.steps);
  const tools = asToolsArray(hybridPage?.tools_mentioned);
  const troubleshooting = asTroubleshootingArray(hybridPage?.troubleshooting);
  const faq = asFaqArray(hybridPage?.faq);
  const chapters =
    (video.chapters as Chapter[]) || [];
  const transcriptChunks = buildTranscriptChunks({
    segments: parseTranscriptSegments(video.transcript_segments),
    chapters,
  });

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
  addMeta("language", transcriptLanguage || video.api_video_language);
  addMeta("transcript_language", transcriptLanguage);
  addMeta("captions_status", video.captions_status);
  addMeta("target_question", video.target_question);
  if (transcriptChunks.length > 0) {
    addMeta("captions_url", captionUrl);
  }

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
    hybridPage?.time_required_minutes
      ? `Time required: ${hybridPage.time_required_minutes} minutes`
      : "",
    video.api_video_language ? `Language: ${video.api_video_language}` : "",
    `Captions: ${video.captions_status}`,
  ].filter(Boolean);

  const markdownParts = [
    frontMatter,
    `# ${title}`,
    "",
    renderSection("Summary", summary || "Not provided."),
    renderSection("Key facts", renderList(keyFacts)),
    ...(hasStoredSections
      ? sections.map((section) =>
          renderSection(
            section.title,
            [
              section.content,
              renderCitations(section.citations || []),
            ]
              .filter(Boolean)
              .join("\n\n"),
          ),
        )
      : [
          renderSection("Introduction", hybridPage?.introduction || ""),
          renderSection(
            "At a glance",
            [
              hybridPage?.summary ? `Summary: ${hybridPage.summary}` : "",
              hybridPage?.who_its_for ? `Who it's for: ${hybridPage.who_its_for}` : "",
              hybridPage?.time_required_minutes
                ? `Time required: ${hybridPage.time_required_minutes} minutes`
                : "",
            ]
              .filter(Boolean)
              .join("\n"),
          ),
          renderSection("Key takeaways", renderList(keyTakeaways)),
          renderSection("Key outcomes", renderList(keyOutcomes)),
          renderSection("Who it's for", hybridPage?.who_its_for || ""),
          renderSection(
            "Time required",
            hybridPage?.time_required_minutes
              ? `${hybridPage.time_required_minutes} minutes`
              : "",
          ),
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
          renderSection(
            "Steps",
            steps.length === 0
              ? "None."
              : steps
                  .map(
                    (step, index) =>
                      `${index + 1}. ${step.title}${step.description ? ` — ${step.description}` : ""}`,
                  )
                  .join("\n"),
          ),
          renderSection(
            "Tools mentioned",
            tools.length === 0
              ? "None."
              : tools
                  .map((tool) =>
                    tool.url ? `- ${tool.name} (${tool.url})` : `- ${tool.name}`,
                  )
                  .join("\n"),
          ),
          renderSection("Constraints", renderList(constraints)),
          renderSection(
            "Troubleshooting",
            troubleshooting.length === 0
              ? "None."
              : troubleshooting
                  .map((item) => `- Problem: ${item.problem}\n  Fix: ${item.fix}`)
                  .join("\n"),
          ),
          renderSection("Final checklist", renderList(finalChecklist)),
          renderSection(
            "FAQ",
            faq.length === 0
              ? "None."
              : faq
                  .map(
                    (item) => `- Q: ${item.question}\n  A: ${item.answer}`,
                  )
                  .join("\n"),
          ),
        ]),
    renderSection(
      "Transcript",
      transcriptChunks.length === 0
        ? video.transcript || ""
        : transcriptChunks
            .map((chunk) => {
              const timestampUrl = buildTimestampUrl(sourceUrl || undefined, chunk.start_seconds);
              const heading = `### ${chunk.label}${chunk.chapter_title ? ` — ${chunk.chapter_title}` : ""}`;
              const links = [
                timestampUrl ? `Watch: ${timestampUrl}` : "",
                `Anchor: ${canonicalUrl}#${chunk.anchor_id}`,
              ]
                .filter(Boolean)
                .join("\n");

              return [heading, links, "", chunk.text].filter(Boolean).join("\n");
            })
            .join("\n\n"),
    ),
  ];

  return {
    markdown: `${markdownParts.join("\n").trim()}\n`,
    transcriptLanguage,
  };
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

  const { markdown, transcriptLanguage } = toHybridMarkdown({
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
      ...(transcriptLanguage ? { "Content-Language": transcriptLanguage } : {}),
    },
  });
}
