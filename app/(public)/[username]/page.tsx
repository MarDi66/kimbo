import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { createClient } from "@/lib/supabase/server";
import type { Metadata } from "next";
import type { Profile, Video } from "@/types/database";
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
    <div className="mx-auto max-w-5xl px-4 py-6 sm:py-10">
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
          <h1 className="text-2xl font-bold text-base-content sm:text-3xl">{authorName}</h1>
          <p className="text-sm text-base-content/70 sm:text-base">
            {profile.bio || `Videos published by ${authorName}.`}
          </p>
        </div>
      </section>

      {videoItems.length === 0 ? (
        <section className="mt-10 rounded-xl border border-dashed border-base-300 p-8 text-center">
          <VideoIcon className="mx-auto h-8 w-8 text-base-content/70" />
          <h2 className="mt-4 text-lg font-semibold text-base-content">No published videos yet</h2>
          <p className="mt-2 text-sm text-base-content/70">Check back soon for new uploads.</p>
        </section>
      ) : (
        <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {videoItems.map((video) => (
            <article key={video.id} className="card card-border overflow-hidden border-base-300/60 bg-base-100">
              <Link href={`/${username}/${video.slug}`} className="group block">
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
              <div className="px-4 pb-4 text-xs text-base-content/70 sm:text-sm">
                <time dateTime={video.published_at || video.created_at}>
                  {new Date(video.published_at || video.created_at).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </time>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
