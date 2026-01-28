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
import {
  ChevronDown,
  FileText,
  FileUp,
  Loader2,
  RefreshCw,
  Trash2,
} from "lucide-react";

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
                  <FileText className="h-4 w-4" />
                  {showTranscript ? "Hide Transcript" : "View Transcript"}
                </span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${showTranscript ? "rotate-180" : ""}`}
                />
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
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Uploading...
                      </>
                    ) : (
                      <>
                        <RefreshCw className="mr-2 h-4 w-4" />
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
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Clearing...
                  </>
                ) : (
                  <>
                    <Trash2 className="mr-2 h-4 w-4" />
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
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  ) : (
                    <FileUp className="h-6 w-6 text-muted-foreground" />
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
                  Download captions from your video host in SRT format
                </li>
                <li>
                  Export from transcription tools like Whisper or Descript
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
