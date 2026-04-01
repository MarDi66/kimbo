"use client";

import { useState, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Video, Sparkles, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createVideoFromUrl } from "@/app/(dashboard)/dashboard/videos/actions";
import { DotLottieReact } from '@lottiefiles/dotlottie-react';
import { TONES, TONE_LABELS, TONE_DESCRIPTIONS, DEFAULT_TONE, type Tone } from "@/lib/tones";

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
  const [tone, setTone] = useState<Tone>(DEFAULT_TONE);
  const [error, setError] = useState<string | null>(null);
  const [isCreating, startTransition] = useTransition();

  const [loadingStep, setLoadingStep] = useState(0);

  const hasAiCredits =
    aiCreditsRemaining === null ||
    aiCreditsRemaining === undefined ||
    aiCreditsRemaining > 0;

  const quotaLabel =
    aiCreditsRemaining != null && aiCreditsLimit != null
      ? `${aiCreditsRemaining}/${aiCreditsLimit} AI credits remaining`
      : null;

  const steps = hasAiCredits
    ? [
        { icon: Video, label: "Fetching video details..." },
        { icon: FileText, label: "Extracting transcript..." },
        { icon: Sparkles, label: "Generating AI content..." },
      ]
    : [
        { icon: Video, label: "Fetching video details..." },
        { icon: FileText, label: "Extracting transcript..." },
      ];

  useEffect(() => {
    if (!isCreating) return;
    const interval = setInterval(() => {
      setLoadingStep((prev) => (prev < steps.length - 1 ? prev + 1 : prev));
    }, 3000);
    return () => clearInterval(interval);
  }, [isCreating, steps.length]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    const trimmedUrl = url.trim();
    if (!trimmedUrl) {
      setError("Please paste a YouTube URL");
      return;
    }

    setError(null);
    setLoadingStep(0);

    startTransition(async () => {
      const result = await createVideoFromUrl(
        trimmedUrl,
        description.trim() || null,
        tone,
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
    <>
      {isCreating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="flex flex-col items-center gap-8 rounded-2xl border border-border bg-card p-10 shadow-xl animate-in zoom-in-95 duration-300">
            <div className="relative flex items-center justify-center max-w-64">
              <DotLottieReact
                src="https://lottie.host/5ac44bd9-a62c-4423-8563-ef644af8dc68/moYMTerzIp.lottie"
                loop
                autoplay
              />
            </div>

            <div className="flex flex-col items-center gap-3">
              <h2 className="text-lg font-semibold tracking-tight">
                Importing your video
              </h2>
              <div className="flex flex-col gap-2">
                {steps.map((step, i) => {
                  const StepIcon = step.icon;
                  const isActive = i === loadingStep;
                  const isDone = i < loadingStep;
                  return (
                    <div
                      key={i}
                      className={`flex items-center gap-2.5 text-sm transition-all duration-500 ${
                        isActive
                          ? "text-foreground"
                          : isDone
                            ? "text-muted-foreground"
                            : "text-muted-foreground/40"
                      }`}
                    >
                      {isDone ? (
                        <svg className="h-4 w-4 text-primary" viewBox="0 0 16 16" fill="none">
                          <circle cx="8" cy="8" r="8" fill="currentColor" opacity="0.15" />
                          <path d="M5 8.5l2 2 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      ) : isActive ? (
                        <StepIcon className="h-4 w-4 animate-pulse" />
                      ) : (
                        <StepIcon className="h-4 w-4" />
                      )}
                      <span>{step.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <p className="text-xs text-muted-foreground">
              This may take a moment — please don&apos;t close this page.
            </p>
          </div>
        </div>
      )}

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

          <div className="space-y-2">
            <Label htmlFor="tone">Tone</Label>
            <select
              id="tone"
              value={tone}
              onChange={(e) => setTone(e.target.value as Tone)}
              disabled={isCreating}
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            >
              {TONES.map((t) => (
                <option key={t} value={t}>
                  {TONE_LABELS[t]} — {TONE_DESCRIPTIONS[t]}
                </option>
              ))}
            </select>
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
    </>
  );
}
