"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn, formatDuration } from "@/lib/utils";
import { createVideoFromYoutube } from "@/app/(dashboard)/dashboard/videos/actions";

type YoutubeVideoItem = {
  id: string;
  title: string;
  description: string;
  thumbnail_url: string | null;
  published_at: string | null;
  duration_seconds: number | null;
  has_captions: boolean;
  already_imported?: boolean;
  existing_video_id?: string | null;
};

type VideosResponse = {
  videos: YoutubeVideoItem[];
  nextPageToken: string | null;
  error?: string;
};

export function YoutubeVideoPicker({
  channelTitle,
}: {
  channelTitle?: string | null;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [videos, setVideos] = useState<YoutubeVideoItem[]>([]);
  const [nextPageToken, setNextPageToken] = useState<string | null>(null);
  const [selected, setSelected] = useState<YoutubeVideoItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [userDescription, setUserDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const [isCreating, startTransition] = useTransition();

  const selectionWarning = useMemo(() => {
    if (!selected) return null;
    if (selected.has_captions) return null;
    return "No available captions for this video. You’ll need to add transcript/captions manually later.";
  }, [selected]);

  const fetchVideos = useCallback(
    async (options?: { pageToken?: string | null; reset?: boolean }) => {
      const params = new URLSearchParams();
      if (query.trim()) {
        params.set("q", query.trim());
      }
      if (options?.pageToken) {
        params.set("pageToken", options.pageToken);
      }

      const response = await fetch(`/api/youtube/videos?${params.toString()}`, {
        cache: "no-store",
      });
      const payload = (await response.json()) as VideosResponse;

      if (!response.ok) {
        throw new Error(payload.error || "Failed to load YouTube videos");
      }

      setNextPageToken(payload.nextPageToken);
      setVideos((prev) =>
        options?.reset ? payload.videos : [...prev, ...payload.videos],
      );
    },
    [query],
  );

  useEffect(() => {
    setIsLoading(true);
    setError(null);
    const timeout = setTimeout(() => {
      fetchVideos({ reset: true })
        .catch((err) => {
          setError(err.message || "Unable to load YouTube videos");
        })
        .finally(() => setIsLoading(false));
    }, 350);

    return () => clearTimeout(timeout);
  }, [fetchVideos]);

  useEffect(() => {
    setDialogOpen(false);
    setUserDescription("");
    setCreateError(null);
  }, [selected?.id]);

  const handleLoadMore = async () => {
    if (!nextPageToken) return;
    setIsLoadingMore(true);
    setError(null);

    try {
      await fetchVideos({ pageToken: nextPageToken });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load more");
    } finally {
      setIsLoadingMore(false);
    }
  };

  const handleCreateVideo = () => {
    if (!selected) return;
    setCreateError(null);
    setDialogOpen(true);
  };

  const handleLaunchAi = () => {
    if (!selected) return;
    setCreateError(null);

    startTransition(async () => {
      const result = await createVideoFromYoutube(
        selected.id,
        userDescription.trim() ? userDescription.trim() : null,
      );
      if (result.error) {
        console.error("Failed to create video:", result.error);
        setCreateError(result.error);
        if (result.existingVideoId) {
          router.push(`/dashboard/videos/${result.existingVideoId}`);
        }
        return;
      }
      if (result.videoId) {
        router.push(`/dashboard/videos/${result.videoId}`);
      }
    });
  };

  const handleDialogChange = (nextOpen: boolean) => {
    if (isCreating) return;
    setDialogOpen(nextOpen);
    if (!nextOpen) {
      setCreateError(null);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
      <Card className="border-border/50">
        <CardHeader className="space-y-2">
          <CardTitle className="text-lg sm:text-xl">
            Choose a YouTube Video
          </CardTitle>
          <CardDescription className="text-sm">
            {channelTitle
              ? `Import from ${channelTitle}`
              : "Import from your YouTube channel"}
          </CardDescription>
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search your YouTube videos..."
            className="h-11"
          />
        </CardHeader>
        <CardContent className="space-y-3">
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, index) => (
                <div
                  key={`skeleton-${index}`}
                  className="h-20 animate-pulse rounded-lg bg-muted"
                />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
              {error}
            </div>
          ) : videos.length === 0 ? (
            <div className="rounded-lg border border-border/60 bg-muted/40 p-4 text-sm text-muted-foreground">
              No videos found. Try a different search.
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-muted-foreground">
                Imported videos are locked and cannot be selected.
              </p>
              {videos.map((video) => {
                const isSelected = selected?.id === video.id;
                const isImported = Boolean(video.already_imported);
                const itemContent = (
                  <>
                    <div className="relative h-16 w-28 shrink-0 overflow-hidden rounded-md bg-muted">
                      {video.thumbnail_url && (
                        <Image
                          src={video.thumbnail_url}
                          alt={video.title}
                          fill
                          className="object-cover"
                        />
                      )}
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="line-clamp-2 text-sm font-semibold text-foreground">
                          {video.title}
                        </p>
                        {isImported ? (
                          <Badge className="bg-green-500/10 text-green-600">
                            Imported
                          </Badge>
                        ) : (
                          <Badge
                            variant={video.has_captions ? "default" : "outline"}
                            className={
                              video.has_captions
                                ? "bg-green-500/10 text-green-600"
                                : "text-yellow-600 dark:text-yellow-400"
                            }
                          >
                            {video.has_captions ? "Captions available" : "No captions"}
                          </Badge>
                        )}
                      </div>
                      <p className="line-clamp-2 text-xs text-muted-foreground">
                        {video.description || "No description available"}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        {video.duration_seconds && (
                          <span>{formatDuration(video.duration_seconds)}</span>
                        )}
                        {video.published_at && (
                          <span>
                            {new Date(video.published_at).toLocaleDateString(
                              "en-US",
                              { month: "short", day: "numeric", year: "numeric" },
                            )}
                          </span>
                        )}
                      </div>
                      {isImported && video.existing_video_id && (
                        <div>
                          <Button variant="outline" size="sm" asChild>
                            <Link href={`/dashboard/videos/${video.existing_video_id}`}>
                              View in Kimbo
                            </Link>
                          </Button>
                        </div>
                      )}
                    </div>
                  </>
                );

                if (isImported) {
                  return (
                    <div
                      key={video.id}
                      aria-disabled="true"
                      className="flex w-full items-start gap-3 rounded-lg border border-border/60 bg-muted/40 p-3 text-left opacity-75"
                    >
                      {itemContent}
                    </div>
                  );
                }

                return (
                  <button
                    key={video.id}
                    type="button"
                    onClick={() => setSelected(video)}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-lg border border-border/60 bg-background p-3 text-left transition hover:border-primary/50 hover:bg-accent/40",
                      isSelected && "border-primary/60 bg-accent/40",
                    )}
                  >
                    {itemContent}
                  </button>
                );
              })}
            </div>
          )}

          {nextPageToken && !isLoading && !error ? (
            <Button
              type="button"
              variant="outline"
              onClick={handleLoadMore}
              disabled={isLoadingMore}
              className="w-full"
            >
              {isLoadingMore ? "Loading more..." : "Load more"}
            </Button>
          ) : null}
        </CardContent>
      </Card>

      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="text-lg sm:text-xl">Selected Video</CardTitle>
          <CardDescription className="text-sm">
            We’ll auto-fill your hybrid page using AI.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!selected ? (
            <div className="rounded-lg border border-dashed border-border/60 bg-muted/30 p-6 text-sm text-muted-foreground">
              Select a video to continue.
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <div className="relative aspect-video overflow-hidden rounded-lg bg-muted">
                  {selected.thumbnail_url ? (
                    <Image
                      src={selected.thumbnail_url}
                      alt={selected.title}
                      fill
                      className="object-cover"
                    />
                  ) : null}
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-foreground">
                    {selected.title}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={selected.has_captions ? "default" : "outline"}
                      className={
                        selected.has_captions
                          ? "bg-green-500/10 text-green-600"
                          : "text-yellow-600 dark:text-yellow-400"
                      }
                    >
                      {selected.has_captions ? "Captions available" : "No captions"}
                    </Badge>
                    {selected.already_imported && (
                      <Badge variant="secondary">Already imported</Badge>
                    )}
                  </div>
                </div>
              </div>

              {selectionWarning ? (
                <div className="rounded-lg border border-yellow-500/30 bg-yellow-500/10 p-3 text-xs text-yellow-700 dark:text-yellow-300">
                  {selectionWarning}
                </div>
              ) : null}

              {createError ? (
                <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
                  {createError}
                </div>
              ) : null}

              <div className="space-y-2">
                {selected.already_imported && selected.existing_video_id ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() =>
                      router.push(`/dashboard/videos/${selected.existing_video_id}`)
                    }
                  >
                    View Imported Video
                  </Button>
                ) : (
                  <Button
                    type="button"
                    className="w-full"
                    onClick={handleCreateVideo}
                    disabled={isCreating}
                  >
                    {isCreating ? "Creating with AI..." : "Create Video"}
                  </Button>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={dialogOpen} onOpenChange={handleDialogChange}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Add details for better AI results</AlertDialogTitle>
            <AlertDialogDescription>
              Be precise. The more detail you provide about what the video teaches,
              the better the AI draft will be.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {selected ? (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-muted sm:h-28 sm:w-44 sm:shrink-0">
                  {selected.thumbnail_url ? (
                    <Image
                      src={selected.thumbnail_url}
                      alt={selected.title}
                      fill
                      className="object-cover"
                    />
                  ) : null}
                </div>
                <div className="space-y-2">
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {selected.title}
                    </p>
                    <p className="line-clamp-3 text-xs text-muted-foreground">
                      {selected.description || "No description available."}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    {selected.duration_seconds && (
                      <span>{formatDuration(selected.duration_seconds)}</span>
                    )}
                    {selected.published_at && (
                      <span>
                        {new Date(selected.published_at).toLocaleDateString(
                          "en-US",
                          { month: "short", day: "numeric", year: "numeric" },
                        )}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="video-description">Your description (optional)</Label>
                <Textarea
                  id="video-description"
                  value={userDescription}
                  onChange={(event) => setUserDescription(event.target.value)}
                  placeholder="Explain the key steps, tools, constraints, and outcomes. Mention who it’s for and any prerequisites."
                  className="min-h-32"
                  disabled={isCreating}
                />
                <p className="text-xs text-muted-foreground">
                  This will be used alongside the YouTube title and description.
                </p>
              </div>

              {createError ? (
                <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
                  {createError}
                </div>
              ) : null}
            </div>
          ) : null}

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isCreating}>Cancel</AlertDialogCancel>
            <Button type="button" onClick={handleLaunchAi} disabled={isCreating}>
              {isCreating ? "Launching AI..." : "Launch AI"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
