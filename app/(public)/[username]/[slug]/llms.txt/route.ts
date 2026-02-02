import { createClient } from "@/lib/supabase/server";
import type { HybridPage, Profile, Video } from "@/types/database";

type Params = { username: string; slug: string };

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

function renderList(items: string[], prefix = "-") {
  if (items.length === 0) return "None.";
  return items.map((item) => `${prefix} ${item}`).join("\n");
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
  const title = hybridPage?.meta_title || video.title;
  const summary =
    hybridPage?.summary || video.description || video.target_question;
  const canonicalUrl = `${process.env.NEXT_PUBLIC_APP_URL}/${profile.username}/${video.slug}`;

  const keyTakeaways = asStringArray(hybridPage?.key_takeaways);
  const keyOutcomes = asStringArray(hybridPage?.key_outcomes);
  const constraints = asStringArray(hybridPage?.constraints);
  const finalChecklist = asStringArray(hybridPage?.final_checklist);
  const steps = asStepsArray(hybridPage?.steps);
  const tools = asToolsArray(hybridPage?.tools_mentioned);
  const troubleshooting = asTroubleshootingArray(hybridPage?.troubleshooting);
  const faq = asFaqArray(hybridPage?.faq);
  const chapters =
    (video.chapters as { start_seconds: number; title: string }[]) || [];

  const sections = [
    "Introduction",
    "At a glance",
    "Key takeaways",
    "Key outcomes",
    "Who it's for",
    "Time required",
    "Chapters",
    "Steps",
    "Tools mentioned",
    "Constraints",
    "Troubleshooting",
    "Final checklist",
    "FAQ",
    "Transcript",
  ];

  const markdownParts = [
    `# ${title}`,
    "",
    `Summary: ${summary || "Not provided."}`,
    `URL: ${canonicalUrl}`,
    `Creator: ${profile.display_name || profile.username}`,
    `Target question: ${video.target_question}`,
    "",
    "Sections:",
    sections.map((section) => `- ${section}`).join("\n"),
    "",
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
    renderSection("Transcript", video.transcript || ""),
  ];

  return `${markdownParts.join("\n").trim()}\n`;
}

export async function GET(
  _request: Request,
  { params }: { params: Params },
) {
  const { username, slug } = params;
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