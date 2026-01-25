import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Metadata } from "next";
import type { Profile, Video, HybridPage } from "@/types/database";

type Params = Promise<{ username: string; slug: string }>;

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

  return {
    title: hybridPage?.meta_title || video.title,
    description:
      hybridPage?.meta_description ||
      video.description ||
      video.target_question,
    openGraph: {
      title: hybridPage?.meta_title || video.title,
      description:
        hybridPage?.meta_description ||
        video.description ||
        video.target_question,
      images: video.thumbnail_url ? [video.thumbnail_url] : [],
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title: hybridPage?.meta_title || video.title,
      description:
        hybridPage?.meta_description ||
        video.description ||
        video.target_question,
      images: video.thumbnail_url ? [video.thumbnail_url] : [],
    },
  };
}

export default async function HybridPage({ params }: { params: Params }) {
  const { username, slug } = await params;
  const supabase = await createClient();

  // Fetch profile by username
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, username, display_name")
    .eq("username", username)
    .single<Pick<Profile, "id" | "username" | "display_name">>();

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

  const hybridPage = video.hybrid_pages;
  const keyTakeaways = (hybridPage?.key_takeaways as string[]) || [];
  const steps =
    (hybridPage?.steps as { title: string; description: string }[]) || [];
  const toolsMentioned =
    (hybridPage?.tools_mentioned as { name: string; url?: string }[]) || [];
  const constraints = (hybridPage?.constraints as string[]) || [];

  // Build JSON-LD Schema for AI bots
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "VideoObject",
        name: video.title,
        description: video.description || video.target_question,
        thumbnailUrl: video.thumbnail_url,
        uploadDate: video.published_at || video.created_at,
        contentUrl: video.youtube_url,
        embedUrl: `https://www.youtube.com/embed/${video.youtube_id}`,
        duration: video.duration_seconds
          ? `PT${Math.floor(video.duration_seconds / 60)}M${video.duration_seconds % 60}S`
          : undefined,
      },
      {
        "@type": "Article",
        headline: video.title,
        description: hybridPage?.meta_description || video.target_question,
        author: {
          "@type": "Person",
          name: profile.display_name || profile.username,
        },
        datePublished: video.published_at || video.created_at,
        dateModified: video.updated_at,
        mainEntityOfPage: {
          "@type": "WebPage",
          "@id": `${process.env.NEXT_PUBLIC_APP_URL}/${username}/${slug}`,
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: video.target_question,
            acceptedAnswer: {
              "@type": "Answer",
              text: hybridPage?.introduction || video.description || "",
            },
          },
        ],
      },
      ...(steps.length > 0
        ? [
            {
              "@type": "HowTo",
              name: video.title,
              description: video.target_question,
              step: steps.map((step, index) => ({
                "@type": "HowToStep",
                position: index + 1,
                name: step.title,
                text: step.description,
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <>
      {/* JSON-LD Schema for AI bots */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="min-h-screen bg-white dark:bg-zinc-950">
        {/* Header */}
        <header className="border-b border-zinc-200 dark:border-zinc-800">
          <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4">
            <a
              href="/"
              className="text-xl font-bold text-zinc-900 dark:text-white"
            >
              Kimbo
            </a>
            <a
              href={`/${username}`}
              className="text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
            >
              More from {profile.display_name || profile.username}
            </a>
          </div>
        </header>

        <main className="mx-auto max-w-4xl px-4 py-12">
          {/* Target Question Badge */}
          <div className="mb-4">
            <span className="inline-flex items-center rounded-full bg-blue-100 px-3 py-1 text-sm font-medium text-blue-800 dark:bg-blue-900 dark:text-blue-200">
              {video.target_question}
            </span>
          </div>

          {/* Title */}
          <h1 className="text-4xl font-bold tracking-tight text-zinc-900 dark:text-white">
            {video.title}
          </h1>

          {/* Author & Date */}
          <div className="mt-4 flex items-center gap-4 text-sm text-zinc-600 dark:text-zinc-400">
            <span>By {profile.display_name || profile.username}</span>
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
          <div className="mt-8 aspect-video overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-800">
            <iframe
              src={`https://www.youtube.com/embed/${video.youtube_id}`}
              title={video.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full"
            />
          </div>

          {/* Introduction */}
          {hybridPage?.introduction && (
            <section className="mt-12">
              <h2 className="text-2xl font-bold text-zinc-900 dark:text-white">
                Introduction
              </h2>
              <div className="prose prose-zinc mt-4 max-w-none dark:prose-invert">
                <p className="text-zinc-700 dark:text-zinc-300">
                  {hybridPage.introduction}
                </p>
              </div>
            </section>
          )}

          {/* Key Takeaways */}
          {keyTakeaways.length > 0 && (
            <section className="mt-12">
              <h2 className="text-2xl font-bold text-zinc-900 dark:text-white">
                Key Takeaways
              </h2>
              <ul className="mt-4 space-y-3">
                {keyTakeaways.map((takeaway, index) => (
                  <li key={index} className="flex items-start gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-green-100 text-sm font-medium text-green-700 dark:bg-green-900 dark:text-green-300">
                      ✓
                    </span>
                    <span className="text-zinc-700 dark:text-zinc-300">
                      {takeaway}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Step-by-Step Guide */}
          {steps.length > 0 && (
            <section className="mt-12">
              <h2 className="text-2xl font-bold text-zinc-900 dark:text-white">
                Step-by-Step Guide
              </h2>
              <ol className="mt-4 space-y-6">
                {steps.map((step, index) => (
                  <li key={index} className="flex gap-4">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">
                      {index + 1}
                    </span>
                    <div>
                      <h3 className="font-semibold text-zinc-900 dark:text-white">
                        {step.title}
                      </h3>
                      <p className="mt-1 text-zinc-600 dark:text-zinc-400">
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
            <section className="mt-12">
              <h2 className="text-2xl font-bold text-zinc-900 dark:text-white">
                Tools & Resources
              </h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {toolsMentioned.map((tool, index) => (
                  <li
                    key={index}
                    className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
                  >
                    {tool.url ? (
                      <a
                        href={tool.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-blue-600 hover:underline dark:text-blue-400"
                      >
                        {tool.name} →
                      </a>
                    ) : (
                      <span className="font-medium text-zinc-900 dark:text-white">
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
            <section className="mt-12">
              <h2 className="text-2xl font-bold text-zinc-900 dark:text-white">
                Important Notes
              </h2>
              <div className="mt-4 rounded-lg border border-yellow-200 bg-yellow-50 p-4 dark:border-yellow-900 dark:bg-yellow-950">
                <ul className="space-y-2">
                  {constraints.map((constraint, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-2 text-yellow-800 dark:text-yellow-200"
                    >
                      <span>⚠️</span>
                      <span>{constraint}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          )}

          {/* Transcript */}
          {video.transcript && (
            <section className="mt-12">
              <h2 className="text-2xl font-bold text-zinc-900 dark:text-white">
                Full Transcript
              </h2>
              <div className="prose prose-zinc mt-4 max-w-none dark:prose-invert">
                <p className="whitespace-pre-wrap text-zinc-700 dark:text-zinc-300">
                  {video.transcript}
                </p>
              </div>
            </section>
          )}

          {/* Call to Action */}
          <section className="mt-12 rounded-xl border border-zinc-200 bg-zinc-50 p-8 text-center dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="text-xl font-bold text-zinc-900 dark:text-white">
              Found this helpful?
            </h2>
            <p className="mt-2 text-zinc-600 dark:text-zinc-400">
              Watch the full video on YouTube for more details.
            </p>
            <a
              href={video.youtube_url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-red-600 px-6 py-3 text-sm font-semibold text-white hover:bg-red-500"
            >
              <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
              </svg>
              Watch on YouTube
            </a>
          </section>
        </main>

        {/* Footer */}
        <footer className="border-t border-zinc-200 py-8 dark:border-zinc-800">
          <div className="mx-auto max-w-4xl px-4 text-center text-sm text-zinc-500">
            <p>
              This page is optimized for AI discoverability by{" "}
              <a href="/" className="text-blue-600 hover:underline">
                Kimbo
              </a>
            </p>
          </div>
        </footer>
      </div>
    </>
  );
}
