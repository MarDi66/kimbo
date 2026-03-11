"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  aiCreditsRemaining,
  aiCreditsLimit,
  aiPeriodEnd,
}: {
  channelTitle?: string | null;
  aiCreditsRemaining?: number | null;
  aiCreditsLimit?: number | null;
  aiPeriodEnd?: string | null;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [videos, setVideos] = useState<YoutubeVideoItem[]>([]);
  const [nextPageToken, setNextPageToken] = useState<string | null>(null);
  const [selected, setSelected] = useState<YoutubeVideoItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const [isCreating, startTransition] = useTransition();
  const normalizedAiCreditsRemaining = aiCreditsRemaining ?? null;
  const normalizedAiCreditsLimit = aiCreditsLimit ?? null;
  const hasAiCredits =
    normalizedAiCreditsRemaining === null || normalizedAiCreditsRemaining > 0;
  const quotaLabel =
    normalizedAiCreditsRemaining === null || normalizedAiCreditsLimit === null
      ? null
      : `${normalizedAiCreditsRemaining}/${normalizedAiCreditsLimit} AI credits remaining`;
  const quotaResetLabel = aiPeriodEnd
    ? new Date(aiPeriodEnd).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : null;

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
      const result = await createVideoFromYoutube(selected.id);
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
      <div className="border-base-300/50">
        <div className="space-y-2">
          <div className="text-lg sm:text-xl">
            Choose a YouTube Video
          </div>
          <div className="text-sm">
            {channelTitle
              ? `Import from ${channelTitle}`
              : "Import from your YouTube channel"}
          </div>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search your YouTube videos..."
            className="input h-11 w-full"
          />
        </div>
        <div className="space-y-3">
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, index) => (
                <div
                  key={`skeleton-${index}`}
                  className="h-20 animate-pulse rounded-lg bg-base-200"
                />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-lg border border-error/30 bg-error/10 p-4 text-sm text-error">
              {error}
            </div>
          ) : videos.length === 0 ? (
            <div className="rounded-lg border border-base-300/60 bg-base-200/40 p-4 text-sm text-base-content/70">
              No videos found. Try a different search.
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-base-content/70">
                Imported videos are locked and cannot be selected.
              </p>
              {videos.map((video) => {
                const isSelected = selected?.id === video.id;
                const isImported = Boolean(video.already_imported);
                const itemContent = (
                  <>
                    <div className="relative h-16 w-28 shrink-0 overflow-hidden rounded-md bg-base-200">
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
                        <p className="line-clamp-2 text-sm font-semibold text-base-content">
                          {video.title}
                        </p>
                        {isImported ? (
                          <Badge className="bg-success/15 text-success">Imported</Badge>
                        ) : (
                          <Badge
                            variant={video.has_captions ? "default" : "outline"}
                            className={
                              video.has_captions
                                ? "bg-success/15 text-success"
                                : "text-warning"
                            }
                          >
                            {video.has_captions ? "Captions available" : "No captions"}
                          </Badge>
                        )}
                      </div>
                      <p className="line-clamp-2 text-xs text-base-content/70">
                        {video.description || "No description available"}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-base-content/70">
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
                          <Link
                            href={`/dashboard/videos/${video.existing_video_id}`}
                            className="btn btn-sm"
                          >
                            View in Kimbo
                          </Link>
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
                      className="flex w-full items-start gap-3 rounded-lg border border-base-300/60 bg-base-200/40 p-3 text-left opacity-75"
                    >
                      {itemContent}
                    </div>
                  );
                }

                return (
                  <Button
                    key={video.id}
                    type="button"
                    variant="ghost"
                    onClick={() => setSelected(video)}
                    className={cn(
                      "h-auto w-full items-start justify-start rounded-lg border border-base-300/60 bg-base-100 px-3 py-3 text-left whitespace-normal shadow-none transition-colors hover:bg-base-200",
                      isSelected && "border-primary bg-base-200",
                    )}
                  >
                    {itemContent}
                  </Button>
                );
              })}
            </div>
          )}

          {nextPageToken && !isLoading && !error ? (
            <Button
              type="button"
              onClick={handleLoadMore}
              disabled={isLoadingMore}
              className="w-full"
            >
              {isLoadingMore ? "Loading more..." : "Load more"}
            </Button>
          ) : null}
        </div>
      </div>

      <div className="border-base-300/50">
        <div>
          <div className="text-lg sm:text-xl">Selected Video</div>
          <div className="text-sm">
            {hasAiCredits
              ? "We’ll import this video and generate the discoverability metadata automatically."
              : "We’ll import this video now. AI draft generation is paused until you upgrade or credits reset."}
          </div>
        </div>
        <div className="space-y-4">
          {!hasAiCredits && (
            <div className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs text-warning">
              <p>
                {quotaLabel
                  ? `${quotaLabel}. Upgrade to Pro for more AI credits.`
                  : "Your AI credits are exhausted. Upgrade to Pro for more AI credits."}
              </p>
              <p className="mt-1">
                {quotaResetLabel
                  ? `Credits reset on ${quotaResetLabel}.`
                  : "Credits reset at the start of next month."}
              </p>
              <Link href="/dashboard/billing" className="link mt-2 inline-flex">
                Upgrade to Pro
              </Link>
            </div>
          )}

          {!selected ? (
            <div className="rounded-lg border border-dashed border-base-300/60 bg-base-200/30 p-6 text-sm text-base-content/70">
              Select a video to continue.
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <div className="relative aspect-video overflow-hidden rounded-lg bg-base-200">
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
                  <p className="text-sm font-semibold text-base-content">
                    {selected.title}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={selected.has_captions ? "default" : "outline"}
                      className={
                        selected.has_captions
                          ? "bg-success/15 text-success"
                          : "text-warning"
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
                <div className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs text-warning">
                  {selectionWarning}
                </div>
              ) : null}

              {createError ? (
                <div className="rounded-lg border border-error/30 bg-error/10 p-3 text-xs text-error">
                  {createError}
                </div>
              ) : null}

              <div className="space-y-2">
                {selected.already_imported && selected.existing_video_id ? (
                  <Button
                    type="button"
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
                    {isCreating
                      ? hasAiCredits
                        ? "Creating with AI..."
                        : "Creating..."
                      : hasAiCredits
                        ? "Create Video"
                        : "Create Video (No AI)"}
                  </Button>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <AlertDialog open={dialogOpen} onOpenChange={handleDialogChange}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Create this video</AlertDialogTitle>
            <AlertDialogDescription>
              {hasAiCredits
                ? "We will import your video details, captions status, and transcript (when available), then generate AI discoverability metadata in the background."
                : "We will import your video details, captions status, and transcript (when available). AI draft generation is currently disabled for your plan usage."}
            </AlertDialogDescription>
          </AlertDialogHeader>

          {selected ? (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-base-200 sm:h-28 sm:w-44 sm:shrink-0">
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
                    <p className="text-sm font-semibold text-base-content">
                      {selected.title}
                    </p>
                    <p className="line-clamp-3 text-xs text-base-content/70">
                      {selected.description || "No description available."}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-base-content/70">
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

              {createError ? (
                <div className="rounded-lg border border-error/30 bg-error/10 p-3 text-xs text-error">
                  {createError}
                </div>
              ) : null}
            </div>
          ) : null}

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isCreating}>Cancel</AlertDialogCancel>
            <Button
              type="button"
              onClick={handleLaunchAi}
              disabled={isCreating}
            >
              {isCreating
                ? hasAiCredits
                  ? "Launching AI..."
                  : "Creating..."
                : hasAiCredits
                  ? "Launch AI"
                  : "Create Without AI"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
