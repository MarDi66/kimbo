import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { VideoCameraIcon } from "@phosphor-icons/react/ssr";
import { createClient } from "@/lib/supabase/server";
import type { Profile, Video } from "@/types/database";
import { Card, CardContent } from "@/components/ui/card";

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
  const canonicalUrl = `${process.env.NEXT_PUBLIC_APP_URL}/${username}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfilePage",
        "@id": canonicalUrl,
        url: canonicalUrl,
        name: authorName,
        description: profile.bio || `Videos published by ${authorName}.`,
        mainEntity: {
          "@type": "Person",
          "@id": `${canonicalUrl}#person`,
          name: authorName,
          url: canonicalUrl,
          ...(profile.avatar_url
            ? { image: { "@type": "ImageObject", url: profile.avatar_url } }
            : {}),
          ...(profile.bio ? { description: profile.bio } : {}),
        },
      },
      ...(videoItems.length > 0
        ? [
            {
              "@type": "ItemList",
              "@id": `${canonicalUrl}#videos`,
              name: `Videos by ${authorName}`,
              numberOfItems: videoItems.length,
              itemListElement: videoItems.map((video, index) => ({
                "@type": "ListItem",
                position: index + 1,
                url: `${process.env.NEXT_PUBLIC_APP_URL}/${username}/${video.slug}`,
                name: video.title,
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <section className="flex flex-col gap-4 rounded-3xl border border-border bg-card/70 p-6 shadow-sm backdrop-blur sm:flex-row sm:items-center sm:p-8">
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
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{authorName}</h1>
            <p className="text-sm text-muted-foreground sm:text-base">
              {profile.bio || `Videos published by ${authorName}.`}
            </p>
          </div>
        </section>

        {videoItems.length === 0 ? (
          <section className="mt-10 rounded-2xl border border-dashed border-border bg-card/60 p-10 text-center">
            <VideoCameraIcon className="mx-auto h-8 w-8 text-muted-foreground" />
            <h2 className="mt-4 text-lg font-semibold">No published videos yet</h2>
            <p className="mt-2 text-sm text-muted-foreground">Check back soon for new uploads.</p>
          </section>
        ) : (
          <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {videoItems.map((video) => (
              <Card key={video.id} className="overflow-hidden border-border/70 bg-card/80 backdrop-blur">
                <Link href={`/${username}/${video.slug}`} className="block">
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
                <div className="px-4 pb-4 text-xs text-muted-foreground sm:text-sm">
                  <time dateTime={video.published_at || video.created_at}>
                    {new Date(video.published_at || video.created_at).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </time>
                </div>
              </Card>
            ))}
          </section>
        )}
      </div>
    </>
  );
}
