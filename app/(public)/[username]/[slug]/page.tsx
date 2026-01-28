import { notFound } from "next/navigation";
import { headers } from "next/headers";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Metadata } from "next";
import type { Profile, Video, HybridPage } from "@/types/database";
import Image from "next/image";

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

async function logCrawlerVisit(
  videoId: string,
  path: string,
  userAgent: string,
  ipAddress: string | null,
) {
  const botName = detectBot(userAgent);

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

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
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
  logCrawlerVisit(video.id, `/${username}/${slug}`, userAgent, ipAddress);

  const hybridPage = video.hybrid_pages;
  const keyTakeaways = (hybridPage?.key_takeaways as string[]) || [];
  const steps =
    (hybridPage?.steps as { title: string; description: string }[]) || [];
  const toolsMentioned =
    (hybridPage?.tools_mentioned as { name: string; url?: string }[]) || [];
  const constraints = (hybridPage?.constraints as string[]) || [];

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
  const authorName = profile.display_name || profile.username;

  // Build comprehensive JSON-LD Schema for AI bots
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
        description: video.description || video.target_question,
        thumbnailUrl: video.thumbnail_url,
        uploadDate: video.published_at || video.created_at,
        contentUrl,
        embedUrl,
        duration: video.duration_seconds
          ? `PT${Math.floor(video.duration_seconds / 60)}M${video.duration_seconds % 60}S`
          : undefined,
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
      // FAQPage
      {
        "@type": "FAQPage",
        "@id": `${canonicalUrl}#faq`,
        mainEntity: [
          {
            "@type": "Question",
            name: video.target_question,
            acceptedAnswer: {
              "@type": "Answer",
              text:
                hybridPage?.introduction ||
                video.description ||
                `Watch the video "${video.title}" to learn more.`,
            },
          },
          ...keyTakeaways.slice(0, 3).map((takeaway, index) => ({
            "@type": "Question",
            name: `What is key takeaway ${index + 1} from this video?`,
            acceptedAnswer: {
              "@type": "Answer",
              text: takeaway,
            },
          })),
        ],
      },
      // HowTo (if steps exist)
      ...(steps.length > 0
        ? [
            {
              "@type": "HowTo",
              "@id": `${canonicalUrl}#howto`,
              name: video.title,
              description: video.target_question,
              image: video.thumbnail_url,
              totalTime: video.duration_seconds
                ? `PT${Math.floor(video.duration_seconds / 60)}M${video.duration_seconds % 60}S`
                : undefined,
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
            name: authorName,
            item: `${process.env.NEXT_PUBLIC_APP_URL}/${username}`,
          },
          {
            "@type": "ListItem",
            position: 3,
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

      <div className="min-h-screen bg-background">
        {/* Header */}
        <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60">
          <div className="mx-auto flex h-12 max-w-4xl items-center justify-between px-3 sm:h-14 sm:px-4">
            <Link
              href="/"
              className="flex items-center gap-1.5 text-lg font-bold text-foreground sm:gap-2 sm:text-xl"
            >
              <svg
                className="h-5 w-5 text-primary sm:h-6 sm:w-6"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
              </svg>
              Kimbo
            </Link>
            <nav className="flex items-center gap-2 sm:gap-4">
              <a
                href={`/${username}`}
                className="text-xs text-muted-foreground hover:text-foreground transition-colors sm:text-sm"
              >
                <span className="hidden sm:inline">More from </span>
                {authorName}
              </a>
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
            <span className="hidden sm:inline">/</span>
            <Link
              href={`/${username}`}
              className="hover:text-foreground transition-colors truncate"
            >
              {authorName}
            </Link>
            <span>/</span>
            <span className="text-foreground truncate">{video.title}</span>
          </nav>

          {/* Target Question Badge */}
          <div className="mb-3 sm:mb-4">
            <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary sm:px-4 sm:py-1.5 sm:text-sm">
              <svg
                className="mr-1.5 h-3.5 w-3.5 sm:mr-2 sm:h-4 sm:w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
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
              <span className="font-medium text-foreground">{authorName}</span>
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
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-green-500/10 text-xs font-medium text-green-600 dark:text-green-400 sm:mt-0 sm:h-6 sm:w-6 sm:text-sm">
                      ✓
                    </span>
                    <span className="text-sm text-muted-foreground leading-relaxed sm:text-base">
                      {takeaway}
                    </span>
                  </li>
                ))}
              </ul>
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
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground sm:h-8 sm:w-8">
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
                        <span className="truncate">{tool.name}</span>
                        <svg
                          className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                          />
                        </svg>
                      </a>
                    ) : (
                      <span className="text-sm font-medium text-foreground sm:text-base">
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
                      <svg
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                        />
                      </svg>
                      <span>{constraint}</span>
                    </li>
                  ))}
                </ul>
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
                  <svg
                    className="h-4 w-4 sm:h-5 sm:w-5"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                  </svg>
                ) : (
                  <svg
                    className="h-4 w-4 sm:h-5 sm:w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M5.25 5.25v13.5L19.5 12 5.25 5.25z"
                    />
                  </svg>
                )}
                {ctaLabel}
              </a>
            )}
          </section>

          {/* Table of Contents (for long pages) */}
          {(keyTakeaways.length > 0 ||
            steps.length > 0 ||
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
