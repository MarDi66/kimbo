import { notFound } from "next/navigation";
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

type Params = Promise<{ username: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { username } = await params;
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("username, display_name, bio, avatar_url")
    .eq("username", username)
    .single<Pick<Profile, "username" | "display_name" | "bio" | "avatar_url">>();

  if (!profile) {
    return { title: "Not Found" };
  }

  const canonicalUrl = `${process.env.NEXT_PUBLIC_APP_URL}/${username}`;
  const title = profile.display_name || profile.username;

  return {
    title,
    description: profile.bio || `Videos published by ${title}.`,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description: profile.bio || `Videos published by ${title}.`,
      url: canonicalUrl,
      siteName: "Kimbo",
      type: "profile",
      images: profile.avatar_url ? [profile.avatar_url] : [],
    },
  };
}

type PublicVideo = Pick<
  Video,
  | "id"
  | "slug"
  | "title"
  | "thumbnail_url"
  | "description"
  | "target_question"
  | "published_at"
  | "created_at"
>;

export default async function PublicCreatorPage({ params }: { params: Params }) {
  const { username } = await params;
  const supabase = await createClient();

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, username, display_name, bio, avatar_url")
    .eq("username", username)
    .single<Pick<Profile, "id" | "username" | "display_name" | "bio" | "avatar_url">>();

  if (profileError) {
    console.error("Failed to load creator profile:", profileError);
    throw new Error("Unable to load creator profile");
  }

  if (!profile) {
    notFound();
  }

  const { data: videos, error: videosError } = await supabase
    .from("videos")
    .select(
      "id, slug, title, thumbnail_url, description, target_question, published_at, created_at",
    )
    .eq("user_id", profile.id)
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .overrideTypes<PublicVideo[]>();

  if (videosError) {
    console.error("Failed to load creator videos:", videosError);
    throw new Error("Unable to load creator videos");
  }

  const authorName = profile.display_name || profile.username;
  const videoItems = videos || [];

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
            <Link href="/videos" className="text-muted-foreground">
              Videos
            </Link>
            <Link href="/login" className="text-muted-foreground">
              Log in
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:py-10">
        <section className="flex flex-col gap-4 sm:flex-row sm:items-center">
          {profile.avatar_url ? (
            <Image
              src={profile.avatar_url}
              alt={authorName}
              width={80}
              height={80}
              className="h-16 w-16 rounded-full object-cover sm:h-20 sm:w-20"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-lg font-semibold text-primary sm:h-20 sm:w-20">
              {authorName.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
              {authorName}
            </h1>
            <p className="text-sm text-muted-foreground sm:text-base">
              {profile.bio || `Videos published by ${authorName}.`}
            </p>
          </div>
        </section>

        {videoItems.length === 0 ? (
          <section className="mt-10 rounded-xl border border-dashed border-border p-8 text-center">
            <VideoIcon className="mx-auto h-8 w-8 text-muted-foreground" />
            <h2 className="mt-4 text-lg font-semibold text-foreground">
              No published videos yet
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Check back soon for new uploads.
            </p>
          </section>
        ) : (
          <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {videoItems.map((video) => (
              <Card key={video.id} className="overflow-hidden border-border/60 pt-0">
                <Link href={`/${username}/${video.slug}`} className="group block">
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
                  <CardContent className="pt-0 text-xs text-muted-foreground sm:text-sm">
                    <time dateTime={video.published_at || video.created_at}>
                      {new Date(
                        video.published_at || video.created_at,
                      ).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </time>
                  </CardContent>
                </Link>
              </Card>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}
