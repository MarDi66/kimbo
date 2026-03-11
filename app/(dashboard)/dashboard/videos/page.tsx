import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { ClockIcon, LinkSimpleIcon, PlusIcon, VideoCameraIcon } from "@phosphor-icons/react/ssr";
import { createClient } from "@/lib/supabase/server";
import type { Video } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Videos",
};

export default async function VideosPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: videos, error } = await supabase
    .from("videos")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .overrideTypes<Video[]>();

  if (error) {
    console.error("Error fetching videos:", error);
  }

  return (
    <div>
      <div className="mb-4 space-y-3 sm:mb-8 sm:flex sm:items-center sm:justify-between sm:space-y-0">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Videos</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your videos and their hybrid pages.
          </p>
        </div>
        <Link
          href="/dashboard/videos/new"
          className={cn(buttonVariants(), "w-full sm:w-auto")}
        >
          <PlusIcon className="mr-2 h-4 w-4" />
          Import Video
        </Link>
      </div>

      {!videos || videos.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/70 p-10 text-center">
          <div className="flex flex-col items-center justify-center py-10 sm:py-14">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-muted sm:h-14 sm:w-14">
              <VideoCameraIcon className="h-6 w-6 text-muted-foreground sm:h-7 sm:w-7" />
            </div>
            <h3 className="text-base font-semibold sm:text-lg">No videos yet</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Get started by importing your first YouTube video.
            </p>
            <Link
              href="/dashboard/videos/new"
              className={cn(buttonVariants(), "mt-4 w-full sm:mt-6 sm:w-auto")}
            >
              <PlusIcon className="mr-2 h-4 w-4" />
              Import Your First Video
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-3">
          {videos.map((video) => (
            <Link
              key={video.id}
              href={`/dashboard/videos/${video.id}`}
              className="block"
            >
              <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card/80 transition-colors hover:bg-accent/40">
                {video.thumbnail_url ? (
                  <div className="relative aspect-video overflow-hidden bg-muted">
                    <Image
                      src={video.thumbnail_url}
                      alt={video.title}
                      className="h-full w-full object-cover"
                      fill
                    />
                  </div>
                ) : null}

                <div className="flex flex-1 flex-col gap-4 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="line-clamp-2 text-sm font-semibold sm:text-base">
                      {video.title}
                    </div>
                    <Badge
                      variant={
                        video.status === "published"
                          ? "default"
                          : video.status === "draft"
                            ? "secondary"
                            : "outline"
                      }
                      className={
                        video.status === "published"
                          ? "border-primary/20 bg-primary/10 text-primary hover:bg-primary/10"
                          : ""
                      }
                    >
                      {video.status}
                    </Badge>
                  </div>

                  <div className="line-clamp-2 text-xs text-muted-foreground sm:text-sm">
                    {video.description || "No description available"}
                  </div>

                  <div className="mt-auto flex flex-wrap items-center gap-2 text-xs text-muted-foreground sm:gap-4">
                    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-border bg-background px-2.5 py-1">
                      <ClockIcon className="h-3.5 w-3.5" />
                      {new Date(video.created_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                    <span className="inline-flex items-center gap-1 truncate rounded-full border border-border bg-background px-2.5 py-1">
                      <LinkSimpleIcon className="h-3.5 w-3.5" />
                      <span className="truncate">{video.slug}</span>
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
