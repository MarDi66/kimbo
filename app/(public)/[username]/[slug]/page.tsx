import { notFound } from "next/navigation";
import { headers } from "next/headers";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Metadata } from "next";
import type { Profile, Video, HybridPage } from "@/types/database";
import Image from "next/image";
import { PublicPageAnalytics } from "@/components/analytics/public-page-analytics";
import {
  AlertTriangle,
  Check,
  CircleHelp,
  ExternalLink,
  Play,
  Youtube,
} from "lucide-react";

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
  const title = hybridPage?.meta_title || video.title;
  const description =
    hybridPage?.meta_description || video.description || video.target_question;

  const canonicalUrl = `${process.env.NEXT_PUBLIC_APP_URL}/${username}/${slug}`;
  const markdownUrl = `${canonicalUrl}.md`;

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
  const keyTakeaways = (hybridPage?.key_takeaways as string[]) || [];
  const keyOutcomes = (hybridPage?.key_outcomes as string[]) || [];
  const steps =
    (hybridPage?.steps as { title: string; description: string }[]) || [];
  const toolsMentioned =
    (hybridPage?.tools_mentioned as { name: string; url?: string }[]) || [];
  const constraints = (hybridPage?.constraints as string[]) || [];
  const summary = hybridPage?.summary || null;
  const whoItsFor = hybridPage?.who_its_for || null;
  const timeRequiredMinutes = hybridPage?.time_required_minutes ?? null;
  const troubleshooting =
    (hybridPage?.troubleshooting as { problem: string; fix: string }[]) || [];
  const finalChecklist = (hybridPage?.final_checklist as string[]) || [];
  const faq = (hybridPage?.faq as { question: string; answer: string }[]) || [];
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
        description: summary || video.description || video.target_question,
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
          hybridPage?.introduction,
          keyTakeaways.length > 0
            ? `Key Takeaways: ${keyTakeaways.join(". ")}`
            : null,
          steps.length > 0
            ? `Steps: ${steps.map((s, i) => `${i + 1}. ${s.title}: ${s.description}`).join(" ")}`
            : null,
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

      <div className="min-h-screen bg-background">
        {/* Header */}
        <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60">
          <div className="mx-auto flex h-12 max-w-4xl items-center justify-between px-3 sm:h-14 sm:px-4">
            <Link
              href="/"
              className="flex items-center gap-1.5 text-lg font-bold text-foreground sm:gap-2 sm:text-xl"
            >
              <Image src="/kimbo_logo.webp" alt="Kimbo" width={20} height={20} />
              Kimbo
            </Link>
            <nav className="flex items-center gap-2 sm:gap-4">
              <Link
                href="/videos"
                className="text-xs text-muted-foreground hover:text-foreground transition-colors sm:text-sm"
              >
                All videos
              </Link>
              <Link
                href={`/${username}`}
                className="text-xs text-muted-foreground hover:text-foreground transition-colors sm:text-sm"
              >
                <span className="badge hidden sm:inline">More from </span>
                {authorName}
              </Link>
            </nav>
          </div>
        </header>

        <main className="mx-auto max-w-4xl px-3 py-4 sm:px-4 sm:py-8 md:py-12">
          {/* Breadcrumb */}
          <nav className="mb-4 flex items-center gap-1.5 text-xs text-muted-foreground sm:mb-6 sm:gap-2 sm:text-sm">
            <Link
              href="/"
              className="hover:text-foreground transition-colors hidden sm:inline"
            >
              Home
            </Link>
            <span className="badge hidden sm:inline">/</span>
            <Link
              href="/videos"
              className="hover:text-foreground transition-colors"
            >
              Videos
            </Link>
            <span>/</span>
            <Link
              href={`/${username}`}
              className="hover:text-foreground transition-colors truncate"
            >
              {authorName}
            </Link>
            <span>/</span>
            <span className="badge text-foreground truncate">{video.title}</span>
          </nav>

          <div className="mb-3 sm:mb-4">
            <Link
              href={markdownFilePath}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground sm:px-4 sm:text-sm"
            >
              Open markdown (.md)
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Target Question Badge */}
          <div className="mb-3 sm:mb-4">
            <span className="badge inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary sm:px-4 sm:py-1.5 sm:text-sm">
              <CircleHelp className="mr-1.5 h-3.5 w-3.5 sm:mr-2 sm:h-4 sm:w-4" />
              {video.target_question}
            </span>
          </div>

          {/* Title */}
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl md:text-4xl lg:text-5xl wrap-break-word">
            {video.title}
          </h1>

          {/* Author & Date */}
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground sm:mt-4 sm:gap-4 sm:text-sm">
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
              <span className="badge font-medium text-foreground">{authorName}</span>
            </div>
            <span>•</span>
            <time dateTime={video.published_at || video.created_at}>
              {new Date(
                video.published_at || video.created_at,
              ).toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </time>
          </div>

          {/* At a glance */}
          {(summary ||
            whoItsFor ||
            timeRequiredMinutes ||
            keyOutcomes.length > 0 ||
            toolsMentioned.length > 0) && (
            <section className="mt-6 sm:mt-8" id="at-a-glance">
              <h2 className="text-xl font-bold text-foreground sm:text-2xl">
                At a glance
              </h2>
              {summary && (
                <p className="mt-3 text-sm text-muted-foreground leading-relaxed sm:text-base">
                  {summary}
                </p>
              )}
              <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                {whoItsFor && (
                  <div className="rounded-lg border border-border bg-card p-3 sm:p-4">
                    <dt className="text-xs font-semibold uppercase text-muted-foreground">
                      Who it&apos;s for
                    </dt>
                    <dd className="mt-2 text-sm font-medium text-foreground sm:text-base">
                      {whoItsFor}
                    </dd>
                  </div>
                )}
                {timeRequiredMinutes ? (
                  <div className="rounded-lg border border-border bg-card p-3 sm:p-4">
                    <dt className="text-xs font-semibold uppercase text-muted-foreground">
                      Time required
                    </dt>
                    <dd className="mt-2 text-sm font-medium text-foreground sm:text-base">
                      About {timeRequiredMinutes} minutes
                    </dd>
                  </div>
                ) : null}
                {toolsMentioned.length > 0 && (
                  <div className="rounded-lg border border-border bg-card p-3 sm:p-4">
                    <dt className="text-xs font-semibold uppercase text-muted-foreground">
                      Tools & materials
                    </dt>
                    <dd className="mt-2">
                      <ul className="space-y-1 text-sm text-muted-foreground sm:text-base">
                        {toolsMentioned.slice(0, 4).map((tool) => (
                          <li key={tool.name}>{tool.name}</li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                )}
                {keyOutcomes.length > 0 && (
                  <div className="rounded-lg border border-border bg-card p-3 sm:p-4">
                    <dt className="text-xs font-semibold uppercase text-muted-foreground">
                      Key outcomes
                    </dt>
                    <dd className="mt-2">
                      <ul className="space-y-1 text-sm text-muted-foreground sm:text-base">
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

          {/* Video Embed */}
          <div className="mt-4 aspect-video overflow-hidden rounded-lg bg-muted shadow-lg sm:mt-8 sm:rounded-xl">
            {embedUrl ? (
              provider === "api_video" && embedUrl.includes(".mp4") ? (
                <video
                  src={embedUrl}
                  controls
                  className="h-full w-full"
                  poster={video.thumbnail_url || undefined}
                />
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

          {/* Introduction */}
          {hybridPage?.introduction && (
            <section className="mt-8 sm:mt-12" id="introduction">
              <h2 className="text-xl font-bold text-foreground sm:text-2xl">
                Introduction
              </h2>
              <div className="prose prose-neutral mt-3 max-w-none dark:prose-invert sm:mt-4">
                <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
                  {hybridPage.introduction}
                </p>
              </div>
            </section>
          )}

          {/* Key Takeaways */}
          {keyTakeaways.length > 0 && (
            <section className="mt-8 sm:mt-12" id="key-takeaways">
              <h2 className="text-xl font-bold text-foreground sm:text-2xl">
                Key Takeaways
              </h2>
              <ul className="mt-3 space-y-2 sm:mt-4 sm:space-y-3">
                {keyTakeaways.map((takeaway, index) => (
                  <li key={index} className="flex items-start gap-2 sm:gap-3">
                    <span className="badge mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-green-500/10 text-xs font-medium text-green-600 dark:text-green-400 sm:mt-0 sm:h-6 sm:w-6 sm:text-sm">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                    <span className="badge text-sm text-muted-foreground leading-relaxed sm:text-base">
                      {takeaway}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Chapters */}
          {chapters.length > 0 && (
            <section className="mt-8 sm:mt-12" id="chapters">
              <h2 className="text-xl font-bold text-foreground sm:text-2xl">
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
                      className="flex items-center gap-3 rounded-lg border border-border bg-card p-3 text-sm sm:text-base"
                    >
                      <span className="badge font-mono text-xs text-muted-foreground sm:text-sm">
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
                        <span className="badge font-medium text-foreground">
                          {chapter.title}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ol>
            </section>
          )}

          {/* Step-by-Step Guide */}
          {steps.length > 0 && (
            <section className="mt-8 sm:mt-12" id="steps">
              <h2 className="text-xl font-bold text-foreground sm:text-2xl">
                Step-by-Step Guide
              </h2>
              <ol className="mt-4 space-y-4 sm:mt-6 sm:space-y-6">
                {steps.map((step, index) => (
                  <li
                    key={index}
                    id={`step-${index + 1}`}
                    className="flex gap-3 sm:gap-4"
                  >
                    <span className="badge flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground sm:h-8 sm:w-8">
                      {index + 1}
                    </span>
                    <div className="flex-1">
                      <h3 className="text-base font-semibold text-foreground sm:text-lg">
                        {step.title}
                      </h3>
                      <p className="mt-1 text-sm text-muted-foreground leading-relaxed sm:text-base">
                        {step.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* Troubleshooting */}
          {troubleshooting.length > 0 && (
            <section className="mt-8 sm:mt-12" id="troubleshooting">
              <h2 className="text-xl font-bold text-foreground sm:text-2xl">
                Troubleshooting
              </h2>
              <div className="mt-4 space-y-3">
                {troubleshooting.map((item, index) => (
                  <div
                    key={`${item.problem}-${index}`}
                    className="rounded-lg border border-border bg-card p-3 sm:p-4"
                  >
                    <p className="text-sm font-semibold text-foreground sm:text-base">
                      {item.problem}
                    </p>
                    <p className="mt-2 text-sm text-muted-foreground sm:text-base">
                      {item.fix}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Final Checklist */}
          {finalChecklist.length > 0 && (
            <section className="mt-8 sm:mt-12" id="checklist">
              <h2 className="text-xl font-bold text-foreground sm:text-2xl">
                Final Checklist
              </h2>
              <ul className="mt-3 space-y-2 sm:mt-4">
                {finalChecklist.map((item, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <span className="badge mt-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary sm:h-6 sm:w-6">
                      {index + 1}
                    </span>
                    <span className="badge text-sm text-muted-foreground sm:text-base">
                      {item}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Tools Mentioned */}
          {toolsMentioned.length > 0 && (
            <section className="mt-8 sm:mt-12" id="tools">
              <h2 className="text-xl font-bold text-foreground sm:text-2xl">
                Tools & Resources
              </h2>
              <ul className="mt-3 grid gap-2 sm:mt-4 sm:grid-cols-2 sm:gap-3">
                {toolsMentioned.map((tool, index) => (
                  <li
                    key={index}
                    className="rounded-lg border border-border bg-card p-3 transition-colors hover:bg-accent sm:p-4"
                  >
                    {tool.url ? (
                      <a
                        href={tool.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between text-sm font-medium text-primary hover:underline sm:text-base"
                      >
                        <span className="badge truncate">{tool.name}</span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                      </a>
                    ) : (
                      <span className="badge text-sm font-medium text-foreground sm:text-base">
                        {tool.name}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Constraints & Caveats */}
          {constraints.length > 0 && (
            <section className="mt-8 sm:mt-12" id="notes">
              <h2 className="text-xl font-bold text-foreground sm:text-2xl">
                Important Notes
              </h2>
              <div className="mt-3 rounded-lg border border-yellow-500/20 bg-yellow-500/5 p-3 sm:mt-4 sm:p-4">
                <ul className="space-y-2">
                  {constraints.map((constraint, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-2 text-sm text-yellow-700 dark:text-yellow-300 sm:text-base"
                    >
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                      <span>{constraint}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          )}

          {/* FAQ */}
          {faq.length > 0 && (
            <section className="mt-8 sm:mt-12" id="faq">
              <h2 className="text-xl font-bold text-foreground sm:text-2xl">
                FAQ
              </h2>
              <div className="mt-4 space-y-3">
                {faq.map((item, index) => (
                  <details
                    key={`${item.question}-${index}`}
                    className="rounded-lg border border-border bg-card p-3 sm:p-4"
                  >
                    <summary className="cursor-pointer text-sm font-semibold text-foreground sm:text-base">
                      {item.question}
                    </summary>
                    <p className="mt-2 text-sm text-muted-foreground sm:text-base">
                      {item.answer}
                    </p>
                  </details>
                ))}
              </div>
            </section>
          )}

          {/* Transcript */}
          {video.transcript && (
            <section className="mt-8 sm:mt-12" id="transcript">
              <h2 className="text-xl font-bold text-foreground sm:text-2xl">
                Full Transcript
              </h2>
              <details className="mt-3 rounded-lg border border-border sm:mt-4">
                <summary className="cursor-pointer p-3 text-sm font-medium text-foreground hover:bg-accent transition-colors rounded-lg sm:p-4 sm:text-base">
                  Show transcript
                </summary>
                <div className="border-t border-border p-3 sm:p-4">
                  <p className="whitespace-pre-wrap text-xs text-muted-foreground leading-relaxed sm:text-sm">
                    {video.transcript}
                  </p>
                </div>
              </details>
            </section>
          )}

          {/* Related Videos */}
          {relatedItems.length > 0 && (
            <section className="mt-8 sm:mt-12" id="related">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-xl font-bold text-foreground sm:text-2xl">
                  More from {authorName}
                </h2>
                <Link
                  href={`/${username}`}
                  className="text-xs font-medium text-primary hover:underline sm:text-sm"
                >
                  View all
                </Link>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {relatedItems.map((relatedVideo) => (
                  <Link
                    key={relatedVideo.id}
                    href={`/${username}/${relatedVideo.slug}`}
                    className="group rounded-lg border border-border bg-card p-3 transition-colors hover:bg-accent sm:p-4"
                  >
                    <div className="flex gap-3">
                      <div className="relative h-16 w-28 shrink-0 overflow-hidden rounded-md bg-muted sm:h-20 sm:w-32">
                        {relatedVideo.thumbnail_url ? (
                          <Image
                            src={relatedVideo.thumbnail_url}
                            alt={relatedVideo.title}
                            fill
                            className="object-cover transition-transform group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                            <Play className="h-4 w-4" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 space-y-1">
                        <p className="text-sm font-semibold text-foreground line-clamp-2 sm:text-base">
                          {relatedVideo.title}
                        </p>
                        <time
                          className="text-xs text-muted-foreground"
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

          {/* Call to Action */}
          <section className="mt-8 rounded-lg border border-border bg-card p-6 text-center sm:mt-12 sm:rounded-xl sm:p-8">
            <h2 className="text-lg font-bold text-foreground sm:text-xl">
              Found this helpful?
            </h2>
            <p className="mt-2 text-sm text-muted-foreground sm:text-base">
              Watch the full video for more details and visual demonstrations.
            </p>
            {ctaUrl && (
              <a
                href={ctaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white transition-colors sm:px-6 sm:py-3 ${
                  provider === "youtube"
                    ? "bg-red-600 hover:bg-red-500"
                    : "bg-primary hover:bg-primary/90"
                }`}
              >
                {provider === "youtube" ? (
                  <Youtube className="h-4 w-4 sm:h-5 sm:w-5" />
                ) : (
                  <Play className="h-4 w-4 sm:h-5 sm:w-5" />
                )}
                {ctaLabel}
              </a>
            )}
          </section>

          {/* Table of Contents (for long pages) */}
          {(keyTakeaways.length > 0 ||
            steps.length > 0 ||
            keyOutcomes.length > 0 ||
            summary ||
            whoItsFor ||
            timeRequiredMinutes ||
            chapters.length > 0 ||
            troubleshooting.length > 0 ||
            finalChecklist.length > 0 ||
            faq.length > 0 ||
            toolsMentioned.length > 0 ||
            video.transcript) && (
            <aside className="fixed bottom-4 right-4 hidden xl:block">
              <nav className="rounded-lg border border-border bg-card/95 p-3 shadow-lg backdrop-blur">
                <h3 className="mb-2 text-xs font-semibold uppercase text-muted-foreground">
                  On this page
                </h3>
                <ul className="space-y-1 text-sm">
                  {hybridPage?.introduction && (
                    <li>
                      <a
                        href="#introduction"
                        className="text-muted-foreground hover:text-foreground transition-colors"
                      >
                        Introduction
                      </a>
                    </li>
                  )}
                  {(summary ||
                    whoItsFor ||
                    timeRequiredMinutes ||
                    keyOutcomes.length > 0 ||
                    toolsMentioned.length > 0) && (
                    <li>
                      <a
                        href="#at-a-glance"
                        className="text-muted-foreground hover:text-foreground transition-colors"
                      >
                        At a glance
                      </a>
                    </li>
                  )}
                  {keyTakeaways.length > 0 && (
                    <li>
                      <a
                        href="#key-takeaways"
                        className="text-muted-foreground hover:text-foreground transition-colors"
                      >
                        Key Takeaways
                      </a>
                    </li>
                  )}
                  {chapters.length > 0 && (
                    <li>
                      <a
                        href="#chapters"
                        className="text-muted-foreground hover:text-foreground transition-colors"
                      >
                        Chapters
                      </a>
                    </li>
                  )}
                  {steps.length > 0 && (
                    <li>
                      <a
                        href="#steps"
                        className="text-muted-foreground hover:text-foreground transition-colors"
                      >
                        Steps
                      </a>
                    </li>
                  )}
                  {troubleshooting.length > 0 && (
                    <li>
                      <a
                        href="#troubleshooting"
                        className="text-muted-foreground hover:text-foreground transition-colors"
                      >
                        Troubleshooting
                      </a>
                    </li>
                  )}
                  {finalChecklist.length > 0 && (
                    <li>
                      <a
                        href="#checklist"
                        className="text-muted-foreground hover:text-foreground transition-colors"
                      >
                        Final Checklist
                      </a>
                    </li>
                  )}
                  {toolsMentioned.length > 0 && (
                    <li>
                      <a
                        href="#tools"
                        className="text-muted-foreground hover:text-foreground transition-colors"
                      >
                        Tools
                      </a>
                    </li>
                  )}
                  {constraints.length > 0 && (
                    <li>
                      <a
                        href="#notes"
                        className="text-muted-foreground hover:text-foreground transition-colors"
                      >
                        Notes
                      </a>
                    </li>
                  )}
                  {faq.length > 0 && (
                    <li>
                      <a
                        href="#faq"
                        className="text-muted-foreground hover:text-foreground transition-colors"
                      >
                        FAQ
                      </a>
                    </li>
                  )}
                  {video.transcript && (
                    <li>
                      <a
                        href="#transcript"
                        className="text-muted-foreground hover:text-foreground transition-colors"
                      >
                        Transcript
                      </a>
                    </li>
                  )}
                </ul>
              </nav>
            </aside>
          )}
        </main>

        {/* Footer */}
        <footer className="border-t border-border bg-card/50">
          <div className="mx-auto max-w-4xl px-3 py-6 sm:px-4 sm:py-8">
            <div className="flex flex-col items-center justify-between gap-3 text-center sm:flex-row sm:gap-4 sm:text-left">
              <p className="text-xs text-muted-foreground sm:text-sm">
                This page is optimized for AI discoverability by{" "}
                <Link href="/" className="text-primary hover:underline">
                  Kimbo
                </Link>
              </p>
              <p className="text-xs text-muted-foreground sm:text-sm">
                © {new Date().getFullYear()} {authorName}. All rights reserved.
              </p>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}
