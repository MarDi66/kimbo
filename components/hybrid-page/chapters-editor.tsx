"use client";

import { useMemo, useState, useTransition } from "react";
import { updateVideoChapters } from "@/app/(dashboard)/dashboard/videos/actions";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { ClockIcon, PlusIcon, TrashIcon } from "@phosphor-icons/react";

type Chapter = {
  start_seconds: number;
  title: string;
};

interface ChaptersEditorProps {
  videoId: string;
  initialChapters: Chapter[];
}

type ChapterInput = {
  timestamp: string;
  title: string;
};

function formatTimestamp(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (value: number) => String(value).padStart(2, "0");
  if (hours > 0) {
    return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${minutes}:${pad(seconds)}`;
}

function parseTimestampToSeconds(value: string) {
  const parts = value.trim().split(":").map((part) => part.trim());
  if (parts.length < 2 || parts.length > 3) return null;

  const numbers = parts.map((part) => Number.parseInt(part, 10));
  if (numbers.some((num) => Number.isNaN(num))) return null;

  const [maybeHours, maybeMinutes, maybeSeconds] =
    parts.length === 3
      ? [numbers[0], numbers[1], numbers[2]]
      : [0, numbers[0], numbers[1]];

  if (maybeMinutes < 0 || maybeSeconds < 0 || maybeSeconds > 59) return null;
  return maybeHours * 3600 + maybeMinutes * 60 + maybeSeconds;
}

export function ChaptersEditor({
  videoId,
  initialChapters,
}: ChaptersEditorProps) {
  const [isPending, startTransition] = useTransition();
  const initialState = useMemo<ChapterInput[]>(
    () =>
      initialChapters.length > 0
        ? initialChapters.map((chapter) => ({
            timestamp: formatTimestamp(chapter.start_seconds),
            title: chapter.title,
          }))
        : [{ timestamp: "", title: "" }],
    [initialChapters],
  );
  const [chapters, setChapters] = useState<ChapterInput[]>(initialState);

  const addChapter = () => {
    setChapters([...chapters, { timestamp: "", title: "" }]);
  };

  const removeChapter = (index: number) => {
    if (chapters.length === 1) {
      setChapters([{ timestamp: "", title: "" }]);
    } else {
      setChapters(chapters.filter((_, i) => i !== index));
    }
  };

  const updateChapter = (
    index: number,
    field: keyof ChapterInput,
    value: string,
  ) => {
    const next = [...chapters];
    next[index] = { ...next[index], [field]: value };
    setChapters(next);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    let hasInvalid = false;
    const cleaned = chapters
      .map((chapter) => {
        const title = chapter.title.trim();
        const timestamp = chapter.timestamp.trim();

        if (!title && !timestamp) return null;

        const seconds = parseTimestampToSeconds(timestamp);
        if (!title || seconds === null) {
          hasInvalid = true;
          return null;
        }

        return { title, start_seconds: seconds };
      })
      .filter(Boolean) as Chapter[];

    if (hasInvalid) {
      toast.error("Please provide a valid timestamp and title for each chapter.");
      return;
    }

    startTransition(async () => {
      const result = await updateVideoChapters(videoId, cleaned);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success(result.message);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
      <div className="space-y-2">
        <label className="text-sm font-medium sr-only">Chapters</label>
        <p className="text-sm text-base-content/70">
          Add timestamps like 0:00 or 01:15:30. These power chapter navigation
          and search features.
        </p>
      </div>

      <div className="space-y-3">
        {chapters.map((chapter, index) => (
          <div
            key={index}
            className="flex flex-col gap-3 rounded-lg border border-base-300 bg-base-100 p-3 sm:flex-row sm:items-start sm:gap-2 sm:p-4"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
              <ClockIcon className="h-4 w-4" />
            </div>
            <div className="flex-1 space-y-2">
              <div className="grid gap-2 sm:grid-cols-3">
                <div className="space-y-2">
                  <label htmlFor={`chapter-time-${index}`} className="text-sm font-medium">
                    Timestamp
                  </label>
                  <input
                    id={`chapter-time-${index}`}
                    placeholder="0:00"
                    value={chapter.timestamp}
                    onChange={(e) => updateChapter(index, "timestamp", e.target.value)}
                    className="input w-full"
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <label htmlFor={`chapter-title-${index}`} className="text-sm font-medium">
                    Title
                  </label>
                  <input
                    id={`chapter-title-${index}`}
                    placeholder="Intro, Step 1, Summary..."
                    value={chapter.title}
                    onChange={(e) => updateChapter(index, "title", e.target.value)}
                    className="input w-full"
                  />
                </div>
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => removeChapter(index)}
              className="shrink-0 self-start text-error sm:self-auto"
              aria-label={`Remove chapter ${index + 1}`}
            >
              <TrashIcon className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>

      <Button
        type="button"
        onClick={addChapter}
        className="w-full text-sm sm:text-base"
      >
        <PlusIcon className="h-4 w-4" />
        Add Chapter
      </Button>

      <div className="flex justify-end">
        <Button type="submit" disabled={isPending} className="w-full sm:w-auto">
          {isPending ? "Saving..." : "Save Chapters"}
        </Button>
      </div>
    </form>
  );
}
