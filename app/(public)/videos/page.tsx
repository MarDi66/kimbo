import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { VideoCameraIcon } from "@phosphor-icons/react/ssr";
import { createClient } from "@/lib/supabase/server";
import type { Profile, Video } from "@/types/database";
import { Card, CardContent } from "@/components/ui/card";

export async function generateMetadata(): Promise<Metadata> {
  const canonicalUrl = `${process.env.NEXT_PUBLIC_APP_URL}/videos`;

  return {
    title: "Videos",
    description: "Browse AI-optimized video pages from Kimbo creators.",
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: "Videos",
      description: "Browse AI-optimized video pages from Kimbo creators.",
      url: canonicalUrl,
      siteName: "Kimbo",
      type: "website",
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large" as const,
        "max-snippet": -1,
      },
    },
  };
}

type PublicVideo = Pick<
  Video,
  | "id"
  | "user_id"
  | "slug"
  | "title"
  | "thumbnail_url"
  | "description"
  | "target_question"
  | "published_at"
  | "created_at"
>;

type PublicProfile = Pick<Profile, "id" | "username" | "display_name" | "avatar_url">;

export default async function PublicVideosPage() {
  const supabase = await createClient();

  const { data: videos, error } = await supabase
    .from("videos")
    .select(
      "id, user_id, slug, title, thumbnail_url, description, target_question, published_at, created_at",
    )
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(48)
    .overrideTypes<PublicVideo[]>();

  if (error) {
    console.error("Failed to load public videos:", error);
    throw new Error("Unable to load videos");
  }

  const videoItems = videos || [];
  const userIds = Array.from(new Set(videoItems.map((video) => video.user_id)));
  let profileById = new Map<string, PublicProfile>();

  if (userIds.length > 0) {
    const { data: profiles, error: profilesError } = await supabase
      .from("profiles")
      .select("id, username, display_name, avatar_url")
      .in("id", userIds)
      .overrideTypes<PublicProfile[]>();

    if (profilesError) {
      console.error("Failed to load creator profiles:", profilesError);
      throw new Error("Unable to load creator profiles");
    }

    profileById = new Map((profiles || []).map((profile) => [profile.id, profile]));
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${process.env.NEXT_PUBLIC_APP_URL}/videos`,
    url: `${process.env.NEXT_PUBLIC_APP_URL}/videos`,
    name: "Videos",
    description: "Browse AI-optimized video pages from Kimbo creators.",
    isPartOf: {
      "@type": "WebSite",
      "@id": `${process.env.NEXT_PUBLIC_APP_URL}/#website`,
      url: process.env.NEXT_PUBLIC_APP_URL,
      name: "Kimbo",
    },
    ...(videoItems.length > 0
      ? {
          mainEntity: {
            "@type": "ItemList",
            numberOfItems: videoItems.length,
            itemListElement: videoItems.map((video, index) => {
              const profile = profileById.get(video.user_id);
              const videoUrl = profile?.username
                ? `${process.env.NEXT_PUBLIC_APP_URL}/${profile.username}/${video.slug}`
                : `${process.env.NEXT_PUBLIC_APP_URL}/videos`;
              return {
                "@type": "ListItem",
                position: index + 1,
                url: videoUrl,
                name: video.title,
              };
            }),
          },
        }
      : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Videos</h1>
        <p className="text-sm text-muted-foreground sm:text-base">
          Explore published videos with AI-friendly hybrid pages.
        </p>
      </header>

      {videoItems.length === 0 ? (
        <section className="mt-10 rounded-2xl border border-dashed border-border bg-card/60 p-10 text-center">
          <VideoCameraIcon className="mx-auto h-8 w-8 text-muted-foreground" />
          <h2 className="mt-4 text-lg font-semibold">No videos yet</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Once creators publish videos, they&apos;ll show up here.
          </p>
        </section>
      ) : (
        <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {videoItems.map((video) => {
            const profile = profileById.get(video.user_id);
            const authorName = profile?.display_name || profile?.username || "Creator";
            const authorUrl = profile?.username ? `/${profile.username}` : null;
            const videoUrl = profile?.username ? `/${profile.username}/${video.slug}` : "/videos";

            return (
              <Card key={video.id} className="overflow-hidden border-border/70 bg-card/80 backdrop-blur">
                <Link href={videoUrl} className="block">
                  <div className="relative aspect-video bg-muted">
                    {video.thumbnail_url ? (
                      <Image
                        src={video.thumbnail_url}
                        alt={video.title}
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                        <VideoCameraIcon className="h-6 w-6" />
                      </div>
                    )}
                  </div>
                  <CardContent className="gap-2 p-4">
                    <h2 className="line-clamp-2 text-base font-semibold sm:text-lg">{video.title}</h2>
                    <p className="line-clamp-2 text-sm text-muted-foreground">
                      {video.description || video.target_question}
                    </p>
                  </CardContent>
                </Link>
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 pb-4 text-xs text-muted-foreground sm:text-sm">
                  {authorUrl ? (
                    <Link
                      href={authorUrl}
                      className="font-medium text-foreground underline-offset-4 hover:underline"
                    >
                      {authorName}
                    </Link>
                  ) : (
                    <span className="font-medium text-foreground">{authorName}</span>
                  )}
                  <time dateTime={video.published_at || video.created_at}>
                    {new Date(video.published_at || video.created_at).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </time>
                </div>
              </Card>
            );
          })}
        </section>
      )}
    </div>
    </>
  );
}
