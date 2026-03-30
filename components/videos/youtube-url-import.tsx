"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createVideoFromUrl } from "@/app/(dashboard)/dashboard/videos/actions";

export function YoutubeUrlImport({
  aiCreditsRemaining,
  aiCreditsLimit,
}: {
  aiCreditsRemaining?: number | null;
  aiCreditsLimit?: number | null;
}) {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isCreating, startTransition] = useTransition();

  const hasAiCredits =
    aiCreditsRemaining === null ||
    aiCreditsRemaining === undefined ||
    aiCreditsRemaining > 0;

  const quotaLabel =
    aiCreditsRemaining != null && aiCreditsLimit != null
      ? `${aiCreditsRemaining}/${aiCreditsLimit} AI credits remaining`
      : null;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    const trimmedUrl = url.trim();
    if (!trimmedUrl) {
      setError("Please paste a YouTube URL");
      return;
    }

    setError(null);

    startTransition(async () => {
      const result = await createVideoFromUrl(
        trimmedUrl,
        description.trim() || null,
      );

      if (result.error) {
        setError(result.error);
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

  return (
    <Card>
      <CardHeader>
        <CardTitle>Import from URL</CardTitle>
        <CardDescription>
          Paste any public YouTube video URL. We&apos;ll fetch the video details and transcript
          (when available), then generate discoverability metadata with AI.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="youtube-url">YouTube URL</Label>
            <Input
              id="youtube-url"
              type="url"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                setError(null);
              }}
              placeholder="https://www.youtube.com/watch?v=..."
              disabled={isCreating}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="url-description">
              Description <span className="text-muted-foreground">(optional)</span>
            </Label>
            <Input
              id="url-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add context to help AI generate better content..."
              disabled={isCreating}
            />
          </div>

          {!hasAiCredits && quotaLabel && (
            <div className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs text-warning">
              {quotaLabel}. The video will be imported without AI draft generation.
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-error/30 bg-error/10 p-3 text-sm text-error">
              {error}
            </div>
          )}

          <Button type="submit" className="w-full" disabled={isCreating || !url.trim()}>
            {isCreating
              ? hasAiCredits
                ? "Importing & generating AI content..."
                : "Importing..."
              : hasAiCredits
                ? "Import Video"
                : "Import Video (No AI)"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
