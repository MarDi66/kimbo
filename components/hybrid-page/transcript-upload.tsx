"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  uploadTranscript,
  clearTranscript,
  type ActionState,
} from "@/app/(dashboard)/dashboard/videos/actions";

interface TranscriptUploadProps {
  videoId: string;
  transcript: string | null;
}

export function TranscriptUpload({
  videoId,
  transcript,
}: TranscriptUploadProps) {
  const [state, formAction, isPending] = useActionState<
    ActionState | null,
    FormData
  >(async (_, formData) => {
    return uploadTranscript(videoId, formData);
  }, null);

  const [isClearing, setIsClearing] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Show toast on state change
  useEffect(() => {
    if (state?.success) {
      toast.success(state.message || "Transcript uploaded!");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } else if (state?.error) {
      toast.error(state.error);
    }
  }, [state]);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (fileInputRef.current) {
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(file);
        fileInputRef.current.files = dataTransfer.files;

        // Auto-submit the form
        const form = fileInputRef.current.closest("form");
        if (form) {
          form.requestSubmit();
        }
      }
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      // Auto-submit the form
      const form = e.target.closest("form");
      if (form) {
        form.requestSubmit();
      }
    }
  };

  const handleClearTranscript = async () => {
    setIsClearing(true);
    try {
      const result = await clearTranscript(videoId);
      if (result.success) {
        toast.success(result.message || "Transcript cleared!");
      } else if (result.error) {
        toast.error(result.error);
      }
    } catch {
      toast.error("Failed to clear transcript");
    } finally {
      setIsClearing(false);
    }
  };

  const wordCount = transcript
    ? transcript.split(/\s+/).filter((w) => w.length > 0).length
    : 0;

  return (
    <Card className="border-border/50">
      <CardHeader className="p-4 sm:p-6">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-lg sm:text-xl">Transcript</CardTitle>
            <CardDescription className="text-sm">
              Upload an SRT file to add captions/transcript to your video
            </CardDescription>
          </div>
          {transcript && (
            <span className="rounded-full bg-green-500/10 px-2 py-1 text-xs font-medium text-green-600 dark:text-green-400">
              {wordCount.toLocaleString()} words
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
        {transcript ? (
          <div className="space-y-4">
            {/* Transcript Preview */}
            <div className="relative">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowTranscript(!showTranscript)}
                className="mb-2 w-full justify-between"
              >
                <span className="flex items-center gap-2">
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.5}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
                    />
                  </svg>
                  {showTranscript ? "Hide Transcript" : "View Transcript"}
                </span>
                <svg
                  className={`h-4 w-4 transition-transform ${showTranscript ? "rotate-180" : ""}`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </Button>

              {showTranscript && (
                <Textarea
                  value={transcript}
                  readOnly
                  className="min-h-50 resize-none bg-muted/30 font-mono text-sm"
                  rows={10}
                />
              )}
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-2 sm:flex-row">
              <form action={formAction} className="flex-1">
                <div className="relative">
                  <input
                    ref={fileInputRef}
                    type="file"
                    name="transcript_file"
                    accept=".srt,.txt"
                    onChange={handleInputChange}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    disabled={isPending}
                  >
                    {isPending ? (
                      <>
                        <svg
                          className="mr-2 h-4 w-4 animate-spin"
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          />
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          />
                        </svg>
                        Uploading...
                      </>
                    ) : (
                      <>
                        <svg
                          className="mr-2 h-4 w-4"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={1.5}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99"
                          />
                        </svg>
                        Replace Transcript
                      </>
                    )}
                  </Button>
                </div>
              </form>
              <Button
                type="button"
                variant="destructive"
                onClick={handleClearTranscript}
                disabled={isClearing}
                className="w-full sm:w-auto"
              >
                {isClearing ? (
                  <>
                    <svg
                      className="mr-2 h-4 w-4 animate-spin"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    Clearing...
                  </>
                ) : (
                  <>
                    <svg
                      className="mr-2 h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                      />
                    </svg>
                    Clear
                  </>
                )}
              </Button>
            </div>
          </div>
        ) : (
          <form action={formAction}>
            {/* Drop Zone */}
            <div
              className={`relative rounded-lg border-2 border-dashed p-6 text-center transition-colors sm:p-8 ${
                dragActive
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/50"
              }`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              <input
                ref={fileInputRef}
                type="file"
                name="transcript_file"
                accept=".srt,.txt"
                onChange={handleInputChange}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                disabled={isPending}
              />
              <div className="space-y-3">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                  {isPending ? (
                    <svg
                      className="h-6 w-6 animate-spin text-primary"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                  ) : (
                    <svg
                      className="h-6 w-6 text-muted-foreground"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={1.5}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m6.75 12l-3-3m0 0l-3 3m3-3v6m-1.5-15H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
                      />
                    </svg>
                  )}
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {isPending
                      ? "Uploading transcript..."
                      : "Drop an SRT file here, or click to browse"}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    SRT subtitle files (.srt) up to 5MB
                  </p>
                </div>
              </div>
            </div>

            {/* Help Text */}
            <div className="mt-4 rounded-lg bg-muted/30 p-3 text-xs text-muted-foreground">
              <p className="font-medium text-foreground">
                Where to get SRT files:
              </p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                <li>
                  Download from YouTube Studio (Subtitles → Download → .srt)
                </li>
                <li>
                  Use tools like{" "}
                  <a
                    href="https://downsub.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline"
                  >
                    DownSub
                  </a>{" "}
                  or{" "}
                  <a
                    href="https://savesubs.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline"
                  >
                    SaveSubs
                  </a>
                </li>
                <li>Generate with transcription services like Whisper</li>
              </ul>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
