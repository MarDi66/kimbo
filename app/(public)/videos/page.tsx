import Link from "next/link";
import Image from "next/image";
import { createClient } from "@/lib/supabase/server";
import type { Metadata } from "next";
import type { Profile, Video } from "@/types/database";
import { Video as VideoIcon } from "lucide-react";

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

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:py-10">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-base-content sm:text-3xl">Videos</h1>
        <p className="text-sm text-base-content/70 sm:text-base">
          Explore published videos with AI-friendly hybrid pages.
        </p>
      </header>

      {videoItems.length === 0 ? (
        <section className="mt-10 rounded-xl border border-dashed border-base-300 p-8 text-center">
          <VideoIcon className="mx-auto h-8 w-8 text-base-content/70" />
          <h2 className="mt-4 text-lg font-semibold text-base-content">No videos yet</h2>
          <p className="mt-2 text-sm text-base-content/70">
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
              <article key={video.id} className="card card-border overflow-hidden border-base-300/60 bg-base-100">
                <Link href={videoUrl} className="group block">
                  <div className="relative aspect-video bg-base-200">
                    {video.thumbnail_url ? (
                      <Image
                        src={video.thumbnail_url}
                        alt={video.title}
                        fill
                        className="object-cover transition-transform group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-base-content/70">
                        <VideoIcon className="h-6 w-6" />
                      </div>
                    )}
                  </div>
                  <div className="card-body gap-2 p-4">
                    <h2 className="line-clamp-2 text-base font-semibold sm:text-lg">{video.title}</h2>
                    <p className="line-clamp-2 text-sm text-base-content/70">
                      {video.description || video.target_question}
                    </p>
                  </div>
                </Link>
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 pb-4 text-xs text-base-content/70 sm:text-sm">
                  {authorUrl ? (
                    <Link href={authorUrl} className="font-medium text-base-content hover:underline">
                      {authorName}
                    </Link>
                  ) : (
                    <span className="font-medium text-base-content">{authorName}</span>
                  )}
                  <time dateTime={video.published_at || video.created_at}>
                    {new Date(video.published_at || video.created_at).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </time>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
