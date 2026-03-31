import { notFound } from "next/navigation";
import { headers } from "next/headers";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Chapter } from "@/lib/chapters";
import {
  getHybridSections,
  getSectionAnchorId,
  getSummaryFromSections,
} from "@/lib/hybrid-sections";
import {
  buildTimestampUrl,
  buildTranscriptChunks,
  normalizeLanguageTag,
  parseTranscriptSegments,
} from "@/lib/transcript";
import type { Metadata } from "next";
import type { Profile, Video, HybridPage } from "@/types/database";
import Image from "next/image";
import { PublicPageAnalytics } from "@/components/analytics/public-page-analytics";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  ArrowSquareOutIcon,
  BooksIcon,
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
  return buildTimestampUrl(url, seconds);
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

function getPageLanguage(video: Pick<Video, "transcript_language" | "api_video_language">) {
  return normalizeLanguageTag(video.transcript_language || video.api_video_language) || "en";
}

function getLanguageLabel(language: string) {
  try {
    const displayNames = new Intl.DisplayNames(["en"], {
      type: "language",
    });

    return displayNames.of(language.split("-")[0]) || language;
  } catch {
    return language;
  }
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
  const pageLanguage = getPageLanguage(video);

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
      "content-language": pageLanguage,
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
    (video.chapters as Chapter[]) || [];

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
  const captionFilePath = `/${username}/${slug}.vtt`;
  const captionUrl = `${canonicalUrl}.vtt`;
  const markdownFilePath = `/${username}/${slug}.md`;
  const authorName = profile.display_name || profile.username;
  const pageLanguage = getPageLanguage(video);
  const transcriptLanguageLabel = getLanguageLabel(pageLanguage);
  const transcriptSegments = parseTranscriptSegments(video.transcript_segments);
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
  const transcriptChunks = buildTranscriptChunks({
    segments: transcriptSegments,
    chapters,
  });
  const hasTranscript = transcriptChunks.length > 0 || Boolean(video.transcript);
  const transcriptWordCount = (video.transcript ||
    transcriptSegments.map((segment) => segment.text).join(" "))
    .split(/\s+/)
    .filter(Boolean).length;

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
  if (hasTranscript) {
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
        inLanguage: pageLanguage,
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
        inLanguage: pageLanguage,
        duration: formatDurationIso(video.duration_seconds),
        ...(video.transcript ? { transcript: video.transcript } : {}),
        ...(transcriptSegments.length > 0
          ? {
              caption: {
                "@type": "MediaObject",
                contentUrl: captionUrl,
                encodingFormat: "text/vtt",
                inLanguage: pageLanguage,
                name: `${video.title} captions`,
              },
            }
          : {}),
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
        inLanguage: pageLanguage,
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

      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10 md:py-14">
        {/* Breadcrumb */}
        <nav
          className="flex items-center gap-1.5 text-sm text-muted-foreground"
          aria-label="Breadcrumb"
        >
          <Link
            href="/"
            className="transition-colors hover:text-foreground"
          >
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <Link
            href="/videos"
            className="transition-colors hover:text-foreground"
          >
            Videos
          </Link>
          <span aria-hidden="true">/</span>
          <Link
            href={`/${username}`}
            className="max-w-40 truncate transition-colors hover:text-foreground"
          >
            {authorName}
          </Link>
        </nav>

        {/* Header */}
        <header className="mt-6 border-b border-border pb-8">
          {video.target_question && (
            <p className="flex items-center gap-1.5 text-sm font-medium text-primary">
              <QuestionIcon className="h-4 w-4 shrink-0" />
              {video.target_question}
            </p>
          )}
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground wrap-break-word sm:text-4xl lg:text-5xl">
            {video.title}
          </h1>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              {profile.avatar_url ? (
                <Image
                  src={profile.avatar_url}
                  alt={authorName}
                  className="h-7 w-7 rounded-full"
                  width={28}
                  height={28}
                />
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary">
                  {authorName.charAt(0).toUpperCase()}
                </div>
              )}
              <span className="font-medium text-foreground">
                {authorName}
              </span>
            </div>
            <time dateTime={video.published_at || video.created_at}>
              {publishedDate}
            </time>
            {showUpdatedDate && (
              <time dateTime={video.updated_at!}>
                Updated {updatedDate}
              </time>
            )}
            {transcriptWordCount > 0 && (
              <span>
                {transcriptWordCount.toLocaleString()} words
              </span>
            )}
          </div>
        </header>

        {/* Video */}
        <section className="mt-8">
          <div className="aspect-video overflow-hidden rounded-xl bg-muted shadow-md">
            {embedUrl ? (
              provider === "api_video" && embedUrl.includes(".mp4") ? (
                <video
                  src={embedUrl}
                  controls
                  className="h-full w-full"
                  poster={video.thumbnail_url || undefined}
                >
                  {transcriptSegments.length > 0 && (
                    <track
                      kind="captions"
                      label={`${transcriptLanguageLabel} captions`}
                      srcLang={pageLanguage}
                      src={captionFilePath}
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
              <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
                Video unavailable
              </div>
            )}
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            {ctaUrl ? (
              <Button
                asChild
                variant={provider === "youtube" ? "destructive" : "default"}
                size="sm"
              >
                <a href={ctaUrl} target="_blank" rel="noopener noreferrer">
                  {provider === "youtube" ? (
                    <YoutubeLogoIcon className="h-4 w-4" />
                  ) : (
                    <PlayIcon className="h-4 w-4" />
                  )}
                  {ctaLabel}
                </a>
              </Button>
            ) : (
              <div />
            )}
            <Link
              href={markdownFilePath}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              Markdown
              <ArrowSquareOutIcon className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>

        {/* Mobile table of contents */}
        {hasTableOfContents && (
          <nav className="mt-6 lg:hidden" aria-label="Table of contents">
            <div className="flex gap-2 overflow-x-auto pb-1">
              {tocItems.map((item) => (
                <a
                  key={`m-toc-${item.id}`}
                  href={`#${item.id}`}
                  className="shrink-0 rounded-full border border-border px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
                >
                  {item.label}
                </a>
              ))}
            </div>
          </nav>
        )}

        {/* Content + sidebar */}
        <div className="mt-10 lg:grid lg:grid-cols-[minmax(0,1fr)_14rem] lg:gap-10">
          <article className="space-y-10">
            {/* Summary lead */}
            {hasHybridSections && sectionSummary && (
              <p className="text-lg leading-relaxed text-muted-foreground">
                {sectionSummary}
              </p>
            )}

            {/* At a glance (legacy) */}
            {(summary ||
              whoItsFor ||
              timeRequiredMinutes ||
              keyOutcomes.length > 0 ||
              toolsMentioned.length > 0) && (
              <section id="at-a-glance" className="scroll-mt-20">
                <h2 className="text-xl font-semibold text-foreground sm:text-2xl">
                  At a glance
                </h2>
                {summary && (
                  <p className="mt-3 leading-relaxed text-muted-foreground">
                    {summary}
                  </p>
                )}
                <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                  {whoItsFor && (
                    <div className="rounded-lg border border-border p-4">
                      <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Who it&apos;s for
                      </dt>
                      <dd className="mt-1.5 text-sm font-medium text-foreground">
                        {whoItsFor}
                      </dd>
                    </div>
                  )}
                  {timeRequiredMinutes ? (
                    <div className="rounded-lg border border-border p-4">
                      <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Time required
                      </dt>
                      <dd className="mt-1.5 text-sm font-medium text-foreground">
                        About {timeRequiredMinutes} minutes
                      </dd>
                    </div>
                  ) : null}
                  {toolsMentioned.length > 0 && (
                    <div className="rounded-lg border border-border p-4">
                      <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Tools & materials
                      </dt>
                      <dd className="mt-1.5">
                        <ul className="space-y-1 text-sm text-muted-foreground">
                          {toolsMentioned.slice(0, 4).map((tool) => (
                            <li key={tool.name}>{tool.name}</li>
                          ))}
                        </ul>
                      </dd>
                    </div>
                  )}
                  {keyOutcomes.length > 0 && (
                    <div className="rounded-lg border border-border p-4">
                      <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Key outcomes
                      </dt>
                      <dd className="mt-1.5">
                        <ul className="space-y-1 text-sm text-muted-foreground">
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

            {/* Hybrid sections */}
            {hasHybridSections &&
              hybridSections.map((section) => (
                <section
                  key={section.id}
                  id={getSectionAnchorId(section.id)}
                  className="scroll-mt-20"
                >
                  <h2 className="text-xl font-semibold text-foreground sm:text-2xl">
                    {section.title}
                  </h2>
                  <div className="mt-3 whitespace-pre-wrap leading-relaxed text-muted-foreground">
                    {section.content}
                  </div>
                  {section.citations && section.citations.length > 0 && (
                    <Collapsible className="mt-4 rounded-lg border border-border/80 bg-muted/40">
                      <CollapsibleTrigger className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-medium text-foreground">
                        <span className="flex items-center gap-2">
                          <BooksIcon className="h-4 w-4 text-primary" />
                          Transcript citations
                        </span>
                        <span className="text-xs text-muted-foreground">
                          Show sources
                        </span>
                      </CollapsibleTrigger>
                      <CollapsibleContent className="border-t border-border/80 px-4 py-4">
                        <ul className="space-y-3">
                          {section.citations.map((citation) => {
                            const watchUrl = buildTimestampUrl(
                              contentUrl,
                              citation.start_seconds,
                            );

                            return (
                              <li key={`${section.id}-${citation.anchor_id}`}>
                                <div className="flex flex-wrap items-center gap-2 text-sm">
                                  <a
                                    href={`#${citation.anchor_id}`}
                                    className="font-medium text-primary hover:underline"
                                  >
                                    {citation.label}
                                  </a>
                                  {watchUrl && (
                                    <a
                                      href={watchUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-muted-foreground hover:text-foreground hover:underline"
                                    >
                                      Watch from here
                                    </a>
                                  )}
                                </div>
                                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                                  {citation.excerpt}
                                </p>
                              </li>
                            );
                          })}
                        </ul>
                      </CollapsibleContent>
                    </Collapsible>
                  )}
                </section>
              ))}

            {/* Introduction (legacy) */}
            {introduction && (
              <section id="introduction" className="scroll-mt-20">
                <h2 className="text-xl font-semibold text-foreground sm:text-2xl">
                  Introduction
                </h2>
                <p className="mt-3 leading-relaxed text-muted-foreground sm:text-lg">
                  {introduction}
                </p>
              </section>
            )}

            {/* Key Takeaways (legacy) */}
            {keyTakeaways.length > 0 && (
              <section id="key-takeaways" className="scroll-mt-20">
                <h2 className="text-xl font-semibold text-foreground sm:text-2xl">
                  Key Takeaways
                </h2>
                <ul className="mt-4 space-y-3">
                  {keyTakeaways.map((takeaway, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-3"
                    >
                      <CheckIcon className="mt-1 h-4 w-4 shrink-0 text-emerald-500" />
                      <span className="leading-relaxed text-muted-foreground">
                        {takeaway}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Chapters */}
            {chapters.length > 0 && (
              <section id="chapters" className="scroll-mt-20">
                <h2 className="text-xl font-semibold text-foreground sm:text-2xl">
                  Chapters
                </h2>
                <ol className="mt-4 divide-y divide-border">
                  {chapters.map((chapter, index) => {
                    const chapterLink = buildChapterLink(
                      contentUrl,
                      chapter.start_seconds,
                    );
                    return (
                      <li
                        key={`${chapter.title}-${index}`}
                        className="flex items-center gap-3 py-3"
                      >
                        <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                          {formatChapterTimestamp(chapter.start_seconds)}
                        </span>
                        {chapterLink ? (
                          <a
                            href={chapterLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-primary hover:underline"
                          >
                            {chapter.title}
                          </a>
                        ) : (
                          <span className="font-medium text-foreground">
                            {chapter.title}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </section>
            )}

            {/* Steps (legacy) */}
            {steps.length > 0 && (
              <section id="steps" className="scroll-mt-20">
                <h2 className="text-xl font-semibold text-foreground sm:text-2xl">
                  Step-by-Step Guide
                </h2>
                <ol className="mt-6 space-y-6">
                  {steps.map((step, index) => (
                    <li
                      key={index}
                      id={`step-${index + 1}`}
                      className="flex gap-4"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                        {index + 1}
                      </span>
                      <div>
                        <h3 className="font-semibold text-foreground">
                          {step.title}
                        </h3>
                        <p className="mt-1 leading-relaxed text-muted-foreground">
                          {step.description}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {/* Troubleshooting (legacy) */}
            {troubleshooting.length > 0 && (
              <section id="troubleshooting" className="scroll-mt-20">
                <h2 className="text-xl font-semibold text-foreground sm:text-2xl">
                  Troubleshooting
                </h2>
                <div className="mt-4 space-y-4">
                  {troubleshooting.map((item, index) => (
                    <div
                      key={`${item.problem}-${index}`}
                      className="rounded-lg border border-border p-4"
                    >
                      <p className="font-semibold text-foreground">
                        {item.problem}
                      </p>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {item.fix}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Checklist (legacy) */}
            {finalChecklist.length > 0 && (
              <section id="checklist" className="scroll-mt-20">
                <h2 className="text-xl font-semibold text-foreground sm:text-2xl">
                  Final Checklist
                </h2>
                <ul className="mt-4 space-y-2">
                  {finalChecklist.map((item, index) => (
                    <li key={index} className="flex items-start gap-3">
                      <CheckIcon className="mt-1 h-4 w-4 shrink-0 text-primary" />
                      <span className="text-muted-foreground">{item}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Tools (legacy) */}
            {toolsMentioned.length > 0 && (
              <section id="tools" className="scroll-mt-20">
                <h2 className="text-xl font-semibold text-foreground sm:text-2xl">
                  Tools & Resources
                </h2>
                <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                  {toolsMentioned.map((tool, index) => (
                    <li
                      key={index}
                      className="rounded-lg border border-border p-3 transition-colors hover:bg-accent"
                    >
                      {tool.url ? (
                        <a
                          href={tool.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between text-sm font-medium text-primary"
                        >
                          <span className="truncate">{tool.name}</span>
                          <ArrowSquareOutIcon className="h-3.5 w-3.5 shrink-0" />
                        </a>
                      ) : (
                        <span className="text-sm font-medium text-foreground">
                          {tool.name}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Constraints / Notes (legacy) */}
            {constraints.length > 0 && (
              <section
                id="notes"
                className="scroll-mt-20 rounded-lg border-l-4 border-amber-400 bg-amber-50/50 py-4 pr-4 pl-5 dark:bg-amber-950/20"
              >
                <h2 className="text-xl font-semibold text-foreground sm:text-2xl">
                  Important Notes
                </h2>
                <ul className="mt-3 space-y-2">
                  {constraints.map((constraint, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-2 text-sm"
                    >
                      <WarningIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                      <span className="text-muted-foreground">
                        {constraint}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* FAQ (legacy) */}
            {faq.length > 0 && (
              <section id="faq" className="scroll-mt-20">
                <h2 className="text-xl font-semibold text-foreground sm:text-2xl">
                  FAQ
                </h2>
                <dl className="mt-4 divide-y divide-border">
                  {faq.map((item, index) => (
                    <div
                      key={`${item.question}-${index}`}
                      className="py-4 first:pt-0 last:pb-0"
                    >
                      <dt className="font-semibold text-foreground">
                        {item.question}
                      </dt>
                      <dd className="mt-2 leading-relaxed text-muted-foreground">
                        {item.answer}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}

            {/* Transcript */}
            {hasTranscript && (
              <section id="transcript" className="scroll-mt-20">
                <Collapsible className="mt-0 rounded-lg border border-border/80 bg-muted/30">
                  <CollapsibleTrigger className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left">
                    <span className="text-xl font-semibold text-foreground sm:text-2xl">
                      Full Transcript
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Show transcript
                    </span>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="border-t border-border/80 px-4 py-4">
                    <div className="max-h-[32rem] space-y-4 overflow-y-auto pr-1">
                      {transcriptChunks.length > 0 ? (
                        transcriptChunks.map((chunk) => {
                          const chunkUrl = buildTimestampUrl(
                            contentUrl,
                            chunk.start_seconds,
                          );

                          return (
                            <article
                              key={chunk.anchor_id}
                              id={chunk.anchor_id}
                              className="rounded-lg border border-border bg-background p-4"
                            >
                              <div className="flex flex-wrap items-center gap-2 text-sm">
                                {chunkUrl ? (
                                  <a
                                    href={chunkUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="font-mono font-medium text-primary hover:underline"
                                  >
                                    {chunk.label}
                                  </a>
                                ) : (
                                  <span className="font-mono font-medium text-foreground">
                                    {chunk.label}
                                  </span>
                                )}
                                {chunk.chapter_title && (
                                  <span className="rounded-full bg-base-200 px-2 py-0.5 text-xs text-base-content/70">
                                    {chunk.chapter_title}
                                  </span>
                                )}
                              </div>
                              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                                {chunk.text}
                              </p>
                            </article>
                          );
                        })
                      ) : (
                        <div className="rounded-lg border border-border bg-background p-4">
                          <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                            {video.transcript}
                          </p>
                        </div>
                      )}
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              </section>
            )}

            {/* Related videos */}
            {relatedItems.length > 0 && (
              <section
                id="related"
                className="scroll-mt-20 border-t border-border pt-10"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-foreground sm:text-2xl">
                    More from {authorName}
                  </h2>
                  <Link
                    href={`/${username}`}
                    className="text-sm font-medium text-primary hover:underline"
                  >
                    View all
                  </Link>
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {relatedItems.map((relatedVideo) => (
                    <Link
                      key={relatedVideo.id}
                      href={`/${username}/${relatedVideo.slug}`}
                      className="group block overflow-hidden rounded-lg border border-border transition-colors hover:bg-accent"
                    >
                      <div className="relative aspect-video bg-muted">
                        {relatedVideo.thumbnail_url ? (
                          <Image
                            src={relatedVideo.thumbnail_url}
                            alt={relatedVideo.title}
                            fill
                            className="object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                            <PlayIcon className="h-5 w-5" />
                          </div>
                        )}
                      </div>
                      <div className="p-3">
                        <p className="line-clamp-2 text-sm font-semibold text-foreground group-hover:text-primary">
                          {relatedVideo.title}
                        </p>
                        <time
                          className="mt-1 block text-xs text-muted-foreground"
                          dateTime={
                            relatedVideo.published_at ||
                            relatedVideo.created_at
                          }
                        >
                          {new Date(
                            relatedVideo.published_at ||
                              relatedVideo.created_at,
                          ).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </time>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* CTA */}
            <section className="border-t border-border pt-10 text-center">
              <h2 className="text-lg font-semibold text-foreground sm:text-xl">
                Found this helpful?
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Watch the full video for more details and visual
                demonstrations.
              </p>
              {ctaUrl && (
                <Button
                  asChild
                  variant={
                    provider === "youtube" ? "destructive" : "default"
                  }
                  className="mt-4"
                >
                  <a
                    href={ctaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {provider === "youtube" ? (
                      <YoutubeLogoIcon className="h-4 w-4" />
                    ) : (
                      <PlayIcon className="h-4 w-4" />
                    )}
                    {ctaLabel}
                  </a>
                </Button>
              )}
            </section>
          </article>

          {/* Desktop sidebar */}
          {hasTableOfContents && (
            <aside className="hidden lg:block">
              <nav
                className="sticky top-20 space-y-1"
                aria-label="Table of contents"
              >
                <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  On this page
                </p>
                {tocItems.map((item) => (
                  <a
                    key={`toc-${item.id}`}
                    href={`#${item.id}`}
                    className="block py-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {item.label}
                  </a>
                ))}
              </nav>
            </aside>
          )}
        </div>
      </div>
    </>
  );
}
