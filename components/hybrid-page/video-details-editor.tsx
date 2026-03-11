"use client";

import { useState, useTransition } from "react";
import { updateVideo } from "@/app/(dashboard)/dashboard/videos/actions";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface VideoDetailsEditorProps {
  videoId: string;
  initialData: {
    title: string;
    description: string | null;
  };
}

export function VideoDetailsEditor({
  videoId,
  initialData,
}: VideoDetailsEditorProps) {
  const [isPending, startTransition] = useTransition();
  const [title, setTitle] = useState(initialData.title);
  const [description, setDescription] = useState(initialData.description || "");

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = await updateVideo(videoId, formData);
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
        <label htmlFor="title" className="text-sm font-medium">
          Video Title
        </label>
        <input
          id="title"
          name="title"
          placeholder="Enter video title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          className="input w-full text-sm sm:text-base"
        />
        <p className="text-sm text-base-content/70">
          This will also update the URL slug for your hybrid page.
        </p>
      </div>

      <div className="space-y-2">
        <label htmlFor="description" className="text-sm font-medium">
          Description
        </label>
        <textarea
          id="description"
          name="description"
          placeholder="Brief description of the video content..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
          className="textarea resize-none text-sm sm:text-base"
        />
        <p className="text-sm text-base-content/70">
          A short summary of what viewers will learn from this video.
        </p>
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={isPending} className="w-full sm:w-auto">
          {isPending ? "Saving..." : "Save Video Details"}
        </Button>
      </div>
    </form>
  );
}
