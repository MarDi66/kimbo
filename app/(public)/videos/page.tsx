import Link from "next/link";
import Image from "next/image";
import { createClient } from "@/lib/supabase/server";
import type { Metadata } from "next";
import type { Profile, Video } from "@/types/database";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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

    profileById = new Map(
      (profiles || []).map((profile) => [profile.id, profile]),
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-background/95">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:h-16">
          <Link
            href="/"
            className="flex items-center gap-2 text-lg font-bold text-foreground"
          >
            <Image src="/kimbo_logo.webp" alt="Kimbo" width={24} height={24} />
            Kimbo
          </Link>
          <nav className="flex items-center gap-3 text-sm">
            <Link href="/videos" className="text-foreground">
              Videos
            </Link>
            <Link href="/login" className="text-muted-foreground">
              Log in
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:py-10">
        <header className="space-y-2">
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
            Videos
          </h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            Explore published videos with AI-friendly hybrid pages.
          </p>
        </header>

        {videoItems.length === 0 ? (
          <section className="mt-10 rounded-xl border border-dashed border-border p-8 text-center">
            <VideoIcon className="mx-auto h-8 w-8 text-muted-foreground" />
            <h2 className="mt-4 text-lg font-semibold text-foreground">
              No videos yet
            </h2>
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
              const videoUrl = profile?.username
                ? `/${profile.username}/${video.slug}`
                : "/videos";

              return (
                <Card key={video.id} className="overflow-hidden border-border/60 pt-0">
                  <Link href={videoUrl} className="group block">
                    <div className="relative aspect-video bg-muted">
                      {video.thumbnail_url ? (
                        <Image
                          src={video.thumbnail_url}
                          alt={video.title}
                          fill
                          className="object-cover transition-transform group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                          <VideoIcon className="h-6 w-6" />
                        </div>
                      )}
                    </div>
                    <CardHeader className="pt-4">
                      <CardTitle className="text-base sm:text-lg line-clamp-2">
                        {video.title}
                      </CardTitle>
                      <CardDescription className="line-clamp-2">
                        {video.description || video.target_question}
                      </CardDescription>
                    </CardHeader>
                  </Link>
                  <CardContent className="pt-0 text-xs text-muted-foreground sm:text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {authorUrl ? (
                        <Link
                          href={authorUrl}
                          className="font-medium text-foreground hover:underline"
                        >
                          {authorName}
                        </Link>
                      ) : (
                        <span className="font-medium text-foreground">
                          {authorName}
                        </span>
                      )}
                      <time dateTime={video.published_at || video.created_at}>
                        {new Date(
                          video.published_at || video.created_at,
                        ).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </time>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </section>
        )}
      </main>
    </div>
  );
}
