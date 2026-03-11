import { notFound } from "next/navigation";
import { headers } from "next/headers";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  getHybridSections,
  getSectionAnchorId,
  getSummaryFromSections,
} from "@/lib/hybrid-sections";
import type { Metadata } from "next";
import type { Profile, Video, HybridPage } from "@/types/database";
import Image from "next/image";
import { PublicPageAnalytics } from "@/components/analytics/public-page-analytics";
import {
  ArrowSquareOutIcon,
  CheckIcon,
  PlayIcon,
  QuestionIcon,
  WarningIcon,
  YoutubeLogoIcon,
} from "@phosphor-icons/react/ssr";
import { Button } from "@/components/ui/button";

type Params = Promise<{ username: string; slug: string }>;

// Bot detection patterns for crawler logging
const BOT_PATTERNS: { pattern: RegExp; name: string }[] = [
  { pattern: /ChatGPT/i, name: "ChatGPT" },
  { pattern: /GPTBot/i, name: "GPTBot" },
  { pattern: /Claude/i, name: "Claude" },
  { pattern: /Anthropic/i, name: "Anthropic" },
  { pattern: /Perplexity/i, name: "Perplexity" },
  { pattern: /PerplexityBot/i, name: "PerplexityBot" },
  { pattern: /Googlebot/i, name: "Googlebot" },
  { pattern: /Bingbot/i, name: "Bingbot" },
  { pattern: /Google-Extended/i, name: "Google-Extended" },
  { pattern: /CCBot/i, name: "CCBot" },
  { pattern: /cohere-ai/i, name: "Cohere" },
  { pattern: /FacebookBot/i, name: "FacebookBot" },
  { pattern: /Twitterbot/i, name: "Twitterbot" },
  { pattern: /Slackbot/i, name: "Slackbot" },
  { pattern: /Discordbot/i, name: "Discordbot" },
  { pattern: /LinkedInBot/i, name: "LinkedInBot" },
  { pattern: /WhatsApp/i, name: "WhatsApp" },
  { pattern: /TelegramBot/i, name: "TelegramBot" },
  { pattern: /DuckDuckBot/i, name: "DuckDuckBot" },
  { pattern: /Baiduspider/i, name: "Baiduspider" },
  { pattern: /YandexBot/i, name: "YandexBot" },
  { pattern: /Sogou/i, name: "Sogou" },
  { pattern: /Exabot/i, name: "Exabot" },
  { pattern: /facebookexternalhit/i, name: "Facebook" },
  { pattern: /ia_archiver/i, name: "Alexa" },
  { pattern: /SemrushBot/i, name: "SemrushBot" },
  { pattern: /AhrefsBot/i, name: "AhrefsBot" },
  { pattern: /MJ12bot/i, name: "Majestic" },
  { pattern: /DotBot/i, name: "DotBot" },
];

function detectBot(userAgent: string): string | null {
  for (const { pattern, name } of BOT_PATTERNS) {
    if (pattern.test(userAgent)) {
      return name;
    }
  }
  return null;
}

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

function buildChapterLink(url: string | undefined, seconds: number) {
  if (!url) return null;
  if (!url.includes("youtube.com/watch")) return null;
  const separator = url.includes("?") ? "&" : "?";
  return `${url}${separator}t=${seconds}s`;
}

function formatDurationIso(totalSeconds: number | null) {
  if (!totalSeconds || totalSeconds <= 0) return undefined;
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const hourPart = hours > 0 ? `${hours}H` : "";
  const minutePart = minutes > 0 ? `${minutes}M` : "";
  const secondPart = seconds > 0 ? `${seconds}S` : "";
  return `PT${hourPart}${minutePart}${secondPart || "0S"}`;
}

function buildSeekToAction(url: string | undefined) {
  if (!url || !url.includes("youtube.com/watch")) return undefined;
  const separator = url.includes("?") ? "&" : "?";
  return {
    "@type": "SeekToAction",
    target: `${url}${separator}t={seek_to_second_number}s`,
    "startOffset-input": "required name=seek_to_second_number",
  };
}

async function logCrawlerVisit(
  videoId: string,
  path: string,
  userAgent: string,
  ipAddress: string | null,
  botNameOverride?: string | null,
) {
  const botName = botNameOverride ?? detectBot(userAgent);

  // Only log if it's a known bot
  if (!botName) return;

  try {
    const supabase = await createClient();
    await supabase.from("crawler_logs").insert({
      video_id: videoId,
      user_agent: userAgent,
      bot_name: botName,
      ip_address: ipAddress,
      path,
    } as never);
  } catch (error) {
    // Silently fail - don't break the page for logging errors
    console.error("Failed to log crawler visit:", error);
  }
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { username, slug } = await params;
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, username, display_name")
    .eq("username", username)
    .single<Pick<Profile, "id" | "username" | "display_name">>();

  if (!profile) {
    return {
      title: "Not Found",
    };
  }

  const { data: video } = await supabase
    .from("videos")
    .select("*, hybrid_pages(*)")
    .eq("user_id", profile.id)
    .eq("slug", slug)
    .eq("status", "published")
    .single<Video & { hybrid_pages: HybridPage | null }>();

  if (!video) {
    return {
      title: "Not Found",
    };
  }

  const hybridPage = video.hybrid_pages;
  const hybridSections = getHybridSections(hybridPage);
  const sectionSummary = getSummaryFromSections(hybridSections);
  const title = hybridPage?.meta_title || video.title;
  const description =
    hybridPage?.meta_description ||
    sectionSummary ||
    video.description ||
    video.target_question;

  const canonicalUrl = `${process.env.NEXT_PUBLIC_APP_URL}/${username}/${slug}`;
  const markdownUrl = `${canonicalUrl}.md`;

  const metaProvider = video.video_provider || "youtube";
  const metaEmbedUrl =
    metaProvider === "api_video"
      ? video.api_video_player_url || undefined
      : video.youtube_id
        ? `https://www.youtube.com/embed/${video.youtube_id}`
        : undefined;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
      types: {
        "text/markdown": markdownUrl,
      },
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: "Kimbo",
      images: video.thumbnail_url
        ? [
            {
              url: video.thumbnail_url,
              width: 1280,
              height: 720,
              alt: video.title,
            },
          ]
        : [],
      type: "article",
      publishedTime: video.published_at || video.created_at,
      modifiedTime: video.updated_at,
      authors: [profile.display_name || profile.username],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: video.thumbnail_url ? [video.thumbnail_url] : [],
      creator: `@${profile.username}`,
    },
    other: {
      ...(metaEmbedUrl ? { "og:video": metaEmbedUrl } : {}),
      ...(metaEmbedUrl ? { "og:video:type": "text/html" } : {}),
      "og:video:width": "1280",
      "og:video:height": "720",
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
  };
}

export default async function HybridPageView({ params }: { params: Params }) {
  const { username, slug } = await params;
  const supabase = await createClient();

  // Get headers for crawler logging
  const headersList = await headers();
  const userAgent = headersList.get("user-agent") || "";
  const forwardedFor = headersList.get("x-forwarded-for");
  const ipAddress = forwardedFor ? forwardedFor.split(",")[0].trim() : null;
  const botName = detectBot(userAgent);
  const shouldTrackHuman = !botName;

  // Fetch profile by username
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, username, display_name, avatar_url")
    .eq("username", username)
    .single<Pick<Profile, "id" | "username" | "display_name" | "avatar_url">>();

  if (!profile) {
    notFound();
  }

  // Fetch published video with hybrid page
  const { data: video } = await supabase
    .from("videos")
    .select("*, hybrid_pages(*)")
    .eq("user_id", profile.id)
    .eq("slug", slug)
    .eq("status", "published")
    .single<Video & { hybrid_pages: HybridPage | null }>();

  if (!video) {
    notFound();
  }

  // Log crawler visit asynchronously (don't await)
  logCrawlerVisit(video.id, `/${username}/${slug}`, userAgent, ipAddress, botName);

  const hybridPage = video.hybrid_pages;
  const hybridSections = getHybridSections(hybridPage);
  const hasHybridSections = hybridSections.length > 0;
  const sectionSummary = getSummaryFromSections(hybridSections);
  const keyTakeaways = hasHybridSections
    ? []
    : ((hybridPage?.key_takeaways as string[]) || []);
  const keyOutcomes = hasHybridSections
    ? []
    : ((hybridPage?.key_outcomes as string[]) || []);
  const steps = hasHybridSections
    ? []
    : ((hybridPage?.steps as { title: string; description: string }[]) || []);
  const toolsMentioned = hasHybridSections
    ? []
    : ((hybridPage?.tools_mentioned as { name: string; url?: string }[]) || []);
  const constraints = hasHybridSections
    ? []
    : ((hybridPage?.constraints as string[]) || []);
  const summary = hasHybridSections ? null : (hybridPage?.summary || null);
  const whoItsFor = hasHybridSections ? null : (hybridPage?.who_its_for || null);
  const timeRequiredMinutes = hasHybridSections
    ? null
    : (hybridPage?.time_required_minutes ?? null);
  const introduction = hasHybridSections ? null : (hybridPage?.introduction || null);
  const troubleshooting = hasHybridSections
    ? []
    : ((hybridPage?.troubleshooting as { problem: string; fix: string }[]) || []);
  const finalChecklist = hasHybridSections
    ? []
    : ((hybridPage?.final_checklist as string[]) || []);
  const faq = hasHybridSections
    ? []
    : ((hybridPage?.faq as { question: string; answer: string }[]) || []);
  const chapters =
    (video.chapters as { start_seconds: number; title: string }[]) || [];

  const provider = video.video_provider || "youtube";
  const embedUrl =
    provider === "api_video"
      ? video.api_video_player_url || undefined
      : video.youtube_id
        ? `https://www.youtube.com/embed/${video.youtube_id}`
        : undefined;
  const contentUrl =
    provider === "api_video"
      ? video.api_video_mp4_url || video.api_video_player_url || undefined
      : video.youtube_url || undefined;
  const ctaUrl =
    provider === "api_video"
      ? video.api_video_player_url || video.api_video_mp4_url || undefined
      : video.youtube_url || undefined;
  const ctaLabel =
    provider === "api_video" ? "Watch full video" : "Watch on YouTube";

  const canonicalUrl = `${process.env.NEXT_PUBLIC_APP_URL}/${username}/${slug}`;
  const markdownFilePath = `/${username}/${slug}.md`;
  const authorName = profile.display_name || profile.username;
  type RelatedVideo = Pick<
    Video,
    "id" | "slug" | "title" | "thumbnail_url" | "published_at" | "created_at"
  >;

  const { data: relatedVideos, error: relatedError } = await supabase
    .from("videos")
    .select("id, slug, title, thumbnail_url, published_at, created_at")
    .eq("user_id", profile.id)
    .eq("status", "published")
    .neq("id", video.id)
    .order("published_at", { ascending: false })
    .limit(6)
    .overrideTypes<RelatedVideo[]>();

  if (relatedError) {
    console.error("Failed to load related videos:", relatedError);
  }

  const relatedItems = relatedVideos || [];
  const publishedDate = new Date(
    video.published_at || video.created_at,
  ).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const updatedDate = video.updated_at
    ? new Date(video.updated_at).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : null;
  const showUpdatedDate = updatedDate && updatedDate !== publishedDate;
  const transcriptWordCount = video.transcript
    ? video.transcript.split(/\s+/).filter(Boolean).length
    : 0;

  const tocItems: { id: string; label: string }[] = [];

  if (hasHybridSections) {
    tocItems.push(
      ...hybridSections.map((section) => ({
        id: getSectionAnchorId(section.id),
        label: section.title,
      })),
    );
  } else {
    if (introduction) {
      tocItems.push({ id: "introduction", label: "Introduction" });
    }
    if (
      summary ||
      whoItsFor ||
      timeRequiredMinutes ||
      keyOutcomes.length > 0 ||
      toolsMentioned.length > 0
    ) {
      tocItems.push({ id: "at-a-glance", label: "At a glance" });
    }
    if (keyTakeaways.length > 0) {
      tocItems.push({ id: "key-takeaways", label: "Key Takeaways" });
    }
    if (steps.length > 0) {
      tocItems.push({ id: "steps", label: "Steps" });
    }
    if (troubleshooting.length > 0) {
      tocItems.push({ id: "troubleshooting", label: "Troubleshooting" });
    }
    if (finalChecklist.length > 0) {
      tocItems.push({ id: "checklist", label: "Final Checklist" });
    }
    if (toolsMentioned.length > 0) {
      tocItems.push({ id: "tools", label: "Tools" });
    }
    if (constraints.length > 0) {
      tocItems.push({ id: "notes", label: "Notes" });
    }
    if (faq.length > 0) {
      tocItems.push({ id: "faq", label: "FAQ" });
    }
  }

  if (chapters.length > 0) {
    tocItems.push({ id: "chapters", label: "Chapters" });
  }
  if (video.transcript) {
    tocItems.push({ id: "transcript", label: "Transcript" });
  }

  const hasTableOfContents = tocItems.length > 0;

  const chapterClips = chapters.map((chapter, index) => {
    const next = chapters[index + 1];
    const endOffset =
      next?.start_seconds ??
      (video.duration_seconds ? Math.max(video.duration_seconds - 1, 0) : null);
    const clipUrl = buildChapterLink(contentUrl, chapter.start_seconds);

    return {
      "@type": "Clip",
      "@id": `${canonicalUrl}#clip-${index + 1}`,
      name: chapter.title,
      startOffset: chapter.start_seconds,
      ...(endOffset !== null ? { endOffset } : {}),
      url: clipUrl || canonicalUrl,
    };
  });

  // Build comprehensive JSON-LD Schema for AI bots
  const faqEntities = faq.map((item) => ({
    "@type": "Question",
    name: item.question,
    acceptedAnswer: {
      "@type": "Answer",
      text: item.answer,
    },
  }));

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      // WebPage
      {
        "@type": "WebPage",
        "@id": canonicalUrl,
        url: canonicalUrl,
        name: hybridPage?.meta_title || video.title,
        description:
          hybridPage?.meta_description ||
          sectionSummary ||
          video.description ||
          video.target_question,
        inLanguage: "en-US",
        isPartOf: {
          "@type": "WebSite",
          "@id": `${process.env.NEXT_PUBLIC_APP_URL}/#website`,
          url: process.env.NEXT_PUBLIC_APP_URL,
          name: "Kimbo",
          description:
            "Make your videos discoverable by AI search engines",
        },
        primaryImageOfPage: video.thumbnail_url
          ? {
              "@type": "ImageObject",
              url: video.thumbnail_url,
            }
          : undefined,
        datePublished: video.published_at || video.created_at,
        dateModified: video.updated_at,
      },
      // VideoObject
      {
        "@type": "VideoObject",
        "@id": `${canonicalUrl}#video`,
        name: video.title,
        description:
          sectionSummary || summary || video.description || video.target_question,
        thumbnailUrl: video.thumbnail_url ? [video.thumbnail_url] : undefined,
        uploadDate: video.published_at || video.created_at,
        contentUrl,
        embedUrl,
        duration: formatDurationIso(video.duration_seconds),
        author: {
          "@type": "Person",
          name: authorName,
          url: `${process.env.NEXT_PUBLIC_APP_URL}/${username}`,
        },
        publisher: {
          "@type": "Organization",
          name: "Kimbo",
          url: process.env.NEXT_PUBLIC_APP_URL,
          logo: {
            "@type": "ImageObject",
            url: `${process.env.NEXT_PUBLIC_APP_URL}/kimbo_logo.webp`,
          },
        },
        potentialAction: buildSeekToAction(contentUrl),
        ...(chapterClips.length > 0 ? { hasPart: chapterClips } : {}),
      },
      // Article
      {
        "@type": "Article",
        "@id": `${canonicalUrl}#article`,
        headline: video.title,
        description:
          hybridPage?.meta_description ||
          sectionSummary ||
          video.description ||
          video.target_question,
        image: video.thumbnail_url,
        author: {
          "@type": "Person",
          name: authorName,
          url: `${process.env.NEXT_PUBLIC_APP_URL}/${username}`,
        },
        publisher: {
          "@type": "Organization",
          name: "Kimbo",
          url: process.env.NEXT_PUBLIC_APP_URL,
        },
        datePublished: video.published_at || video.created_at,
        dateModified: video.updated_at,
        mainEntityOfPage: {
          "@type": "WebPage",
          "@id": canonicalUrl,
        },
        articleBody: [
          ...(hasHybridSections
            ? hybridSections.map((section) => `${section.title}: ${section.content}`)
            : [
                introduction,
                keyTakeaways.length > 0
                  ? `Key Takeaways: ${keyTakeaways.join(". ")}`
                  : null,
                steps.length > 0
                  ? `Steps: ${steps.map((s, i) => `${i + 1}. ${s.title}: ${s.description}`).join(" ")}`
                  : null,
              ]),
          video.transcript,
        ]
          .filter(Boolean)
          .join("\n\n"),
      },
      // FAQPage (only when FAQ entries exist)
      ...(faqEntities.length > 0
        ? [
            {
              "@type": "FAQPage",
              "@id": `${canonicalUrl}#faq`,
              mainEntity: faqEntities,
            },
          ]
        : []),
      // HowTo (if steps exist)
      ...(steps.length > 0
        ? [
            {
              "@type": "HowTo",
              "@id": `${canonicalUrl}#howto`,
              name: video.title,
              description: video.target_question,
              image: video.thumbnail_url,
              totalTime: formatDurationIso(video.duration_seconds),
              step: steps.map((step, index) => ({
                "@type": "HowToStep",
                position: index + 1,
                name: step.title,
                text: step.description,
                url: `${canonicalUrl}#step-${index + 1}`,
              })),
              tool: toolsMentioned.map((tool) => ({
                "@type": "HowToTool",
                name: tool.name,
                url: tool.url,
              })),
            },
          ]
        : []),
      // BreadcrumbList
      {
        "@type": "BreadcrumbList",
        "@id": `${canonicalUrl}#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: process.env.NEXT_PUBLIC_APP_URL,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Videos",
            item: `${process.env.NEXT_PUBLIC_APP_URL}/videos`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: authorName,
            item: `${process.env.NEXT_PUBLIC_APP_URL}/${username}`,
          },
          {
            "@type": "ListItem",
            position: 4,
            name: video.title,
            item: canonicalUrl,
          },
        ],
      },
    ],
  };

  return (
    <>
      {/* JSON-LD Schema for AI bots */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {shouldTrackHuman && (
        <PublicPageAnalytics
          ownerUserId={profile.id}
          videoId={video.id}
          videoSlug={video.slug}
          videoProvider={provider}
        />
      )}

      <div className="relative min-h-screen bg-base-100">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-linear-to-b from-primary/15 via-base-100/70 to-transparent" />
        <div className="pointer-events-none absolute -left-20 top-24 h-60 w-60 rounded-full bg-secondary/10 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 top-8 h-72 w-72 rounded-full bg-accent/10 blur-3xl" />

        <main className="relative mx-auto max-w-6xl px-3 py-4 sm:px-4 sm:py-8 md:py-12">
          <section className="rounded-2xl border border-base-300/70 bg-base-100/90 p-4 shadow-sm backdrop-blur sm:p-6">
            <nav className="flex items-center gap-1.5 text-xs text-base-content/70 sm:gap-2 sm:text-sm">
              <Link
                href="/"
                className="link link-hover hidden text-base-content/70 no-underline sm:inline"
              >
                Home
              </Link>
              <span className="hidden sm:inline">/</span>
              <Link
                href="/videos"
                className="link link-hover text-base-content/70 no-underline"
              >
                Videos
              </Link>
              <span>/</span>
              <Link
                href={`/${username}`}
                className="link link-hover truncate text-base-content/70 no-underline"
              >
                {authorName}
              </Link>
              <span>/</span>
              <span className="text-base-content truncate">{video.title}</span>
            </nav>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="badge inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary sm:px-4 sm:py-1.5 sm:text-sm">
                <QuestionIcon className="mr-1.5 h-3.5 w-3.5 sm:mr-2 sm:h-4 sm:w-4" />
                {video.target_question}
              </span>
              {transcriptWordCount > 0 && (
                <span className="badge rounded-full bg-base-200 px-3 py-1 text-xs text-base-content/70 sm:text-sm">
                  {transcriptWordCount.toLocaleString()} transcript words
                </span>
              )}
            </div>

            <h1 className="mt-4 wrap-break-word text-2xl font-bold tracking-tight text-base-content sm:text-3xl md:text-4xl lg:text-5xl">
              {video.title}
            </h1>

            <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2 text-xs text-base-content/70 sm:gap-4 sm:text-sm">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  {profile.avatar_url ? (
                    <Image
                      src={profile.avatar_url}
                      alt={authorName}
                      className="h-6 w-6 rounded-full sm:h-8 sm:w-8"
                      width={24}
                      height={24}
                    />
                  ) : (
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-xs text-primary sm:h-8 sm:w-8">
                      {authorName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <span className="badge font-medium text-base-content">{authorName}</span>
                </div>
                <span>•</span>
                <time dateTime={video.published_at || video.created_at}>
                  {publishedDate}
                </time>
                {showUpdatedDate && (
                  <>
                    <span>•</span>
                    <time dateTime={video.updated_at!}>
                      Updated {updatedDate}
                    </time>
                  </>
                )}
              </div>

              <Link
                href={markdownFilePath}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline btn-sm inline-flex items-center gap-1.5 rounded-full px-3 text-xs sm:px-4 sm:text-sm"
              >
                Open markdown
                <ArrowSquareOutIcon className="h-3.5 w-3.5" />
              </Link>
            </div>

            {hasTableOfContents && (
              <div className="mt-4 xl:hidden">
                <p className="text-xs font-semibold uppercase tracking-wide text-base-content/60">
                  Jump to
                </p>
                <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
                  {tocItems.map((item) => (
                    <a
                      key={`mobile-toc-${item.id}`}
                      href={`#${item.id}`}
                      className="btn btn-ghost btn-xs whitespace-nowrap rounded-full text-base-content/70 hover:text-base-content"
                    >
                      {item.label}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </section>

          <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_17rem]">
            <article className="space-y-6 sm:space-y-8">
              {hasHybridSections && sectionSummary && (
                <p className="text-sm leading-relaxed text-base-content/70 sm:text-base">
                  {sectionSummary}
                </p>
              )}

              {(summary ||
                whoItsFor ||
                timeRequiredMinutes ||
                keyOutcomes.length > 0 ||
                toolsMentioned.length > 0) && (
                <section
                  className="rounded-2xl border border-base-300/70 bg-base-100/85 p-4 shadow-sm sm:p-6"
                  id="at-a-glance"
                >
                  <h2 className="text-xl font-bold text-base-content sm:text-2xl">
                    At a glance
                  </h2>
                  {summary && (
                    <p className="mt-3 text-sm leading-relaxed text-base-content/70 sm:text-base">
                      {summary}
                    </p>
                  )}
                  <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                    {whoItsFor && (
                      <div className="rounded-xl border border-base-300 bg-base-100 p-3 sm:p-4">
                        <dt className="text-xs font-semibold uppercase text-base-content/70">
                          Who it&apos;s for
                        </dt>
                        <dd className="mt-2 text-sm font-medium text-base-content sm:text-base">
                          {whoItsFor}
                        </dd>
                      </div>
                    )}
                    {timeRequiredMinutes ? (
                      <div className="rounded-xl border border-base-300 bg-base-100 p-3 sm:p-4">
                        <dt className="text-xs font-semibold uppercase text-base-content/70">
                          Time required
                        </dt>
                        <dd className="mt-2 text-sm font-medium text-base-content sm:text-base">
                          About {timeRequiredMinutes} minutes
                        </dd>
                      </div>
                    ) : null}
                    {toolsMentioned.length > 0 && (
                      <div className="rounded-xl border border-base-300 bg-base-100 p-3 sm:p-4">
                        <dt className="text-xs font-semibold uppercase text-base-content/70">
                          Tools & materials
                        </dt>
                        <dd className="mt-2">
                          <ul className="space-y-1 text-sm text-base-content/70 sm:text-base">
                            {toolsMentioned.slice(0, 4).map((tool) => (
                              <li key={tool.name}>{tool.name}</li>
                            ))}
                          </ul>
                        </dd>
                      </div>
                    )}
                    {keyOutcomes.length > 0 && (
                      <div className="rounded-xl border border-base-300 bg-base-100 p-3 sm:p-4">
                        <dt className="text-xs font-semibold uppercase text-base-content/70">
                          Key outcomes
                        </dt>
                        <dd className="mt-2">
                          <ul className="space-y-1 text-sm text-base-content/70 sm:text-base">
                            {keyOutcomes.map((outcome, index) => (
                              <li key={index}>{outcome}</li>
                            ))}
                          </ul>
                        </dd>
                      </div>
                    )}
                  </dl>
                </section>
              )}

              <section className="overflow-hidden rounded-2xl border border-base-300/70 bg-base-100/85 p-3 shadow-sm sm:p-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-base-content sm:text-lg">
                    Video
                  </h2>
                  {ctaUrl && (
                    <Button asChild variant={provider === "youtube" ? "destructive" : "default"} size="xs">
                      <a
                        href={ctaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {provider === "youtube" ? (
                          <YoutubeLogoIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                        ) : (
                          <PlayIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                        )}
                        {ctaLabel}
                      </a>
                    </Button>
                  )}
                </div>

                <div className="aspect-video overflow-hidden rounded-xl bg-base-200 shadow-lg">
                  {embedUrl ? (
                    provider === "api_video" && embedUrl.includes(".mp4") ? (
                      <video
                        src={embedUrl}
                        controls
                        className="h-full w-full"
                        poster={video.thumbnail_url || undefined}
                      >
                        {video.transcript && (
                          <track
                            kind="captions"
                            label="English"
                            srcLang="en"
                            default
                          />
                        )}
                      </video>
                    ) : (
                      <iframe
                        src={embedUrl}
                        title={video.title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="h-full w-full"
                      />
                    )
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-sm text-base-content/70">
                      Video unavailable
                    </div>
                  )}
                </div>
              </section>

              {hasHybridSections && (
                <section
                  className="space-y-3 rounded-2xl border border-base-300/70 bg-base-100/85 p-4 shadow-sm sm:space-y-4 sm:p-6"
                  id="sections"
                >
                  <h2 className="text-xl font-bold text-base-content sm:text-2xl">
                    Hybrid Page Sections
                  </h2>
                  <div className="space-y-3 sm:space-y-4">
                    {hybridSections.map((section) => (
                      <article
                        key={section.id}
                        id={getSectionAnchorId(section.id)}
                        className="rounded-xl border border-base-300 bg-base-100 p-3 sm:p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-base font-semibold text-base-content sm:text-lg">
                            {section.title}
                          </h3>
                          <span className="rounded-full bg-base-200 px-2 py-0.5 text-xs text-base-content/70">
                            {section.type}
                          </span>
                        </div>
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-base-content/80 sm:text-base">
                          {section.content}
                        </p>
                      </article>
                    ))}
                  </div>
                </section>
              )}

              {introduction && (
                <section
                  className="rounded-2xl border border-base-300/70 bg-base-100/85 p-4 shadow-sm sm:p-6"
                  id="introduction"
                >
                  <h2 className="text-xl font-bold text-base-content sm:text-2xl">
                    Introduction
                  </h2>
                  <div className="prose prose-neutral mt-3 max-w-none sm:mt-4">
                    <p className="text-base leading-relaxed text-base-content/70 sm:text-lg">
                      {introduction}
                    </p>
                  </div>
                </section>
              )}

              {keyTakeaways.length > 0 && (
                <section
                  className="rounded-2xl border border-base-300/70 bg-base-100/85 p-4 shadow-sm sm:p-6"
                  id="key-takeaways"
                >
                  <h2 className="text-xl font-bold text-base-content sm:text-2xl">
                    Key Takeaways
                  </h2>
                  <ul className="mt-3 space-y-2 sm:mt-4 sm:space-y-3">
                    {keyTakeaways.map((takeaway, index) => (
                      <li key={index} className="flex items-start gap-2 sm:gap-3">
                        <span className="badge mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-success/15 text-xs font-medium text-success sm:mt-0 sm:h-6 sm:w-6 sm:text-sm">
                          <CheckIcon className="h-3.5 w-3.5" />
                        </span>
                        <span className="text-sm leading-relaxed text-base-content/80 sm:text-base">
                          {takeaway}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {chapters.length > 0 && (
                <section
                  className="rounded-2xl border border-base-300/70 bg-base-100/85 p-4 shadow-sm sm:p-6"
                  id="chapters"
                >
                  <h2 className="text-xl font-bold text-base-content sm:text-2xl">
                    Chapters
                  </h2>
                  <ol className="mt-3 space-y-2 sm:mt-4">
                    {chapters.map((chapter, index) => {
                      const chapterLink = buildChapterLink(
                        contentUrl,
                        chapter.start_seconds,
                      );

                      return (
                        <li
                          key={`${chapter.title}-${index}`}
                          className="flex items-center gap-3 rounded-xl border border-base-300 bg-base-100 p-3 text-sm sm:text-base"
                        >
                          <span className="badge font-mono text-xs text-base-content/70 sm:text-sm">
                            {formatChapterTimestamp(chapter.start_seconds)}
                          </span>
                          {chapterLink ? (
                            <a
                              href={chapterLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="link link-hover link-primary font-medium no-underline"
                            >
                              {chapter.title}
                            </a>
                          ) : (
                            <span className="font-medium text-base-content">
                              {chapter.title}
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                </section>
              )}

              {steps.length > 0 && (
                <section
                  className="rounded-2xl border border-base-300/70 bg-base-100/85 p-4 shadow-sm sm:p-6"
                  id="steps"
                >
                  <h2 className="text-xl font-bold text-base-content sm:text-2xl">
                    Step-by-Step Guide
                  </h2>
                  <ol className="mt-4 space-y-4 sm:mt-6 sm:space-y-6">
                    {steps.map((step, index) => (
                      <li
                        key={index}
                        id={`step-${index + 1}`}
                        className="flex gap-3 sm:gap-4"
                      >
                        <span className="badge flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-content sm:h-8 sm:w-8">
                          {index + 1}
                        </span>
                        <div className="flex-1">
                          <h3 className="text-base font-semibold text-base-content sm:text-lg">
                            {step.title}
                          </h3>
                          <p className="mt-1 text-sm leading-relaxed text-base-content/70 sm:text-base">
                            {step.description}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>
              )}

              {troubleshooting.length > 0 && (
                <section
                  className="rounded-2xl border border-base-300/70 bg-base-100/85 p-4 shadow-sm sm:p-6"
                  id="troubleshooting"
                >
                  <h2 className="text-xl font-bold text-base-content sm:text-2xl">
                    Troubleshooting
                  </h2>
                  <div className="mt-4 space-y-3">
                    {troubleshooting.map((item, index) => (
                      <div
                        key={`${item.problem}-${index}`}
                        className="rounded-xl border border-base-300 bg-base-100 p-3 sm:p-4"
                      >
                        <p className="text-sm font-semibold text-base-content sm:text-base">
                          {item.problem}
                        </p>
                        <p className="mt-2 text-sm text-base-content/70 sm:text-base">
                          {item.fix}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {finalChecklist.length > 0 && (
                <section
                  className="rounded-2xl border border-base-300/70 bg-base-100/85 p-4 shadow-sm sm:p-6"
                  id="checklist"
                >
                  <h2 className="text-xl font-bold text-base-content sm:text-2xl">
                    Final Checklist
                  </h2>
                  <ul className="mt-3 space-y-2 sm:mt-4">
                    {finalChecklist.map((item, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <span className="badge mt-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary sm:h-6 sm:w-6">
                          {index + 1}
                        </span>
                        <span className="text-sm text-base-content/80 sm:text-base">
                          {item}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {toolsMentioned.length > 0 && (
                <section
                  className="rounded-2xl border border-base-300/70 bg-base-100/85 p-4 shadow-sm sm:p-6"
                  id="tools"
                >
                  <h2 className="text-xl font-bold text-base-content sm:text-2xl">
                    Tools & Resources
                  </h2>
                  <ul className="mt-3 grid gap-2 sm:mt-4 sm:grid-cols-2 sm:gap-3">
                    {toolsMentioned.map((tool, index) => (
                      <li
                        key={index}
                        className="rounded-xl border border-base-300 bg-base-100 p-3 transition-colors hover:bg-base-200 sm:p-4"
                      >
                        {tool.url ? (
                          <a
                            href={tool.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="link link-hover link-primary flex items-center justify-between text-sm font-medium no-underline sm:text-base"
                          >
                            <span className="truncate">{tool.name}</span>
                            <ArrowSquareOutIcon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                          </a>
                        ) : (
                          <span className="text-sm font-medium text-base-content sm:text-base">
                            {tool.name}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {constraints.length > 0 && (
                <section
                  className="rounded-2xl border border-warning/30 bg-warning/5 p-4 shadow-sm sm:p-6"
                  id="notes"
                >
                  <h2 className="text-xl font-bold text-base-content sm:text-2xl">
                    Important Notes
                  </h2>
                  <ul className="mt-3 space-y-2 sm:mt-4">
                    {constraints.map((constraint, index) => (
                      <li
                        key={index}
                        className="flex items-start gap-2 text-sm text-warning sm:text-base"
                      >
                        <WarningIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                        <span>{constraint}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {faq.length > 0 && (
                <section
                  className="rounded-2xl border border-base-300/70 bg-base-100/85 p-4 shadow-sm sm:p-6"
                  id="faq"
                >
                  <h2 className="text-xl font-bold text-base-content sm:text-2xl">
                    FAQ
                  </h2>
                  <div className="mt-4 space-y-3">
                    {faq.map((item, index) => (
                      <div
                        key={`${item.question}-${index}`}
                        className="rounded-xl border border-base-300 bg-base-100 p-3 sm:p-4"
                      >
                        <h3 className="text-sm font-semibold text-base-content sm:text-base">
                          {item.question}
                        </h3>
                        <p className="mt-2 text-sm text-base-content/70 sm:text-base">
                          {item.answer}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {video.transcript && (
                <section
                  className="rounded-2xl border border-base-300/70 bg-base-100/85 p-4 shadow-sm sm:p-6"
                  id="transcript"
                >
                  <h2 className="text-xl font-bold text-base-content sm:text-2xl">
                    Full Transcript
                  </h2>
                  <div className="mt-3 rounded-xl border border-base-300 p-3 sm:mt-4 sm:p-4">
                    <p className="whitespace-pre-wrap text-xs leading-relaxed text-base-content/70 sm:text-sm">
                      {video.transcript}
                    </p>
                  </div>
                </section>
              )}

              {relatedItems.length > 0 && (
                <section
                  className="rounded-2xl border border-base-300/70 bg-base-100/85 p-4 shadow-sm sm:p-6"
                  id="related"
                >
                  <div className="flex items-center justify-between gap-4">
                    <h2 className="text-xl font-bold text-base-content sm:text-2xl">
                      More from {authorName}
                    </h2>
                    <Link
                      href={`/${username}`}
                      className="link link-hover link-primary text-xs font-medium no-underline sm:text-sm"
                    >
                      View all
                    </Link>
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {relatedItems.map((relatedVideo) => (
                      <Link
                        key={relatedVideo.id}
                        href={`/${username}/${relatedVideo.slug}`}
                        className="rounded-xl border border-base-300 bg-base-100 p-3 transition-colors hover:bg-base-200 sm:p-4"
                      >
                        <div className="flex gap-3">
                          <div className="relative h-16 w-28 shrink-0 overflow-hidden rounded-md bg-base-200 sm:h-20 sm:w-32">
                            {relatedVideo.thumbnail_url ? (
                              <Image
                                src={relatedVideo.thumbnail_url}
                                alt={relatedVideo.title}
                                fill
                                className="object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-base-content/70">
                                <PlayIcon className="h-4 w-4" />
                              </div>
                            )}
                          </div>
                          <div className="flex-1 space-y-1">
                            <p className="line-clamp-2 text-sm font-semibold text-base-content sm:text-base">
                              {relatedVideo.title}
                            </p>
                            <time
                              className="text-xs text-base-content/70"
                              dateTime={relatedVideo.published_at || relatedVideo.created_at}
                            >
                              {new Date(
                                relatedVideo.published_at || relatedVideo.created_at,
                              ).toLocaleDateString("en-US", {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              })}
                            </time>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </section>
              )}

              <section className="rounded-2xl border border-base-300/70 bg-linear-to-r from-base-100 to-base-200/40 p-6 text-center shadow-sm sm:p-8">
                <h2 className="text-lg font-bold text-base-content sm:text-xl">
                  Found this helpful?
                </h2>
                <p className="mt-2 text-sm text-base-content/70 sm:text-base">
                  Watch the full video for more details and visual demonstrations.
                </p>
                {ctaUrl && (
                  <Button asChild variant={provider === "youtube" ? "destructive" : "default"} className="mt-4">
                    <a
                      href={ctaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {provider === "youtube" ? (
                        <YoutubeLogoIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                      ) : (
                        <PlayIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                      )}
                      {ctaLabel}
                    </a>
                  </Button>
                )}
              </section>
            </article>

            {hasTableOfContents && (
              <aside className="hidden xl:block">
                <div className="sticky top-18 space-y-4">
                  <nav className="rounded-2xl border border-base-300/70 bg-base-100/95 p-4 shadow-sm backdrop-blur">
                    <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-base-content/60">
                      On this page
                    </h3>
                    <ul className="space-y-1.5 text-sm">
                      {tocItems.map((item) => (
                        <li key={`desktop-toc-${item.id}`}>
                          <a
                            href={`#${item.id}`}
                            className="link link-hover text-base-content/70 no-underline hover:text-base-content"
                          >
                            {item.label}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </nav>
                </div>
              </aside>
            )}
          </div>
        </main>
      </div>
    </>
  );
}
