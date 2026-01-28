import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import type { Video } from "@/types/database";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Image from "next/image";
import { Metadata } from "next";
import { Clock, Link as LinkIcon, Plus, Video } from "lucide-react";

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
    .returns<Video[]>();

  if (error) {
    console.error("Error fetching videos:", error);
  }

  return (
    <div>
      <div className="mb-4 space-y-3 sm:mb-8 sm:flex sm:items-center sm:justify-between sm:space-y-0">
        <div>
          <h1 className="text-xl font-bold text-foreground sm:text-2xl">
            Videos
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your videos and their Hybrid Pages
          </p>
        </div>
        <Button asChild className="w-full sm:w-auto">
          <Link href="/dashboard/videos/new">
            <Plus className="mr-2 h-4 w-4" />
            Import Video
          </Link>
        </Button>
      </div>

      {!videos || videos.length === 0 ? (
        <Card className="border-dashed border-border/50">
          <CardContent className="flex flex-col items-center justify-center py-12 sm:py-16">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-muted sm:h-14 sm:w-14">
              <Video className="h-6 w-6 text-muted-foreground sm:h-7 sm:w-7" />
            </div>
            <h3 className="text-base font-semibold text-foreground sm:text-lg">
              No videos yet
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Get started by importing your first YouTube video
            </p>
            <Button className="mt-4 w-full sm:mt-6 sm:w-auto" asChild>
              <Link href="/dashboard/videos/new">
                <Plus className="mr-2 h-4 w-4" />
                Import Your First Video
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-3">
          {videos.map((video) => (
            <Link
              key={video.id}
              href={`/dashboard/videos/${video.id}`}
              className="group block"
            >
              <Card className="h-full border-border/50 pt-0 transition-colors hover:border-primary/50 hover:bg-accent/50">
                {video.thumbnail_url && (
                  <div className="relative aspect-video overflow-hidden rounded-t-lg bg-muted">
                    <Image
                      src={video.thumbnail_url}
                      alt={video.title}
                      className="h-full w-full object-cover transition-transform group-hover:scale-105"
                      fill
                    />
                    <div className="absolute inset-0 bg-linear-to-t from-black/60 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                  </div>
                )}
                <CardHeader className="p-3 pb-2 sm:p-6 sm:pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="line-clamp-2 text-sm font-semibold transition-colors group-hover:text-primary sm:text-base">
                      {video.title}
                    </CardTitle>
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
                          ? "bg-primary/10 text-primary hover:bg-primary/20"
                          : ""
                      }
                    >
                      {video.status}
                    </Badge>
                  </div>
                  <CardDescription className="line-clamp-2 text-xs sm:text-sm">
                    {video.target_question}
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-3 pt-0 sm:p-6 sm:pt-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground sm:gap-4">
                    <span className="flex items-center gap-1 whitespace-nowrap">
                      <Clock className="h-3.5 w-3.5" />
                      {new Date(video.created_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                    <span className="flex items-center gap-1 truncate">
                      <LinkIcon className="h-3.5 w-3.5" />
                      <span className="truncate">{video.slug}</span>
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
