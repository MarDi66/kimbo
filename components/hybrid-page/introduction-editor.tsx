"use client";

import { useState, useTransition } from "react";
import { updateHybridPageIntroduction } from "@/app/(dashboard)/dashboard/videos/actions";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface IntroductionEditorProps {
  videoId: string;
  initialData: {
    introduction: string | null;
    meta_title: string | null;
    meta_description: string | null;
  };
}

export function IntroductionEditor({
  videoId,
  initialData,
}: IntroductionEditorProps) {
  const [isPending, startTransition] = useTransition();
  const [introduction, setIntroduction] = useState(
    initialData.introduction || "",
  );
  const [metaTitle, setMetaTitle] = useState(initialData.meta_title || "");
  const [metaDescription, setMetaDescription] = useState(
    initialData.meta_description || "",
  );

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = await updateHybridPageIntroduction(videoId, formData);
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
        <label htmlFor="introduction" className="text-sm font-medium sr-only">
          Introduction
        </label>
        <textarea
          id="introduction"
          name="introduction"
          placeholder="Write a compelling introduction that answers the target question directly. This will be the first thing AI bots read..."
          value={introduction}
          onChange={(e) => setIntroduction(e.target.value)}
          rows={6}
          className="textarea resize-none text-sm sm:text-base"
        />
        <p className="text-sm text-base-content/70">
          Write 2-3 paragraphs that directly answer the target question. Be
          concise and informative.
        </p>
      </div>

      <div className="border-t border-base-300 pt-4 sm:pt-6">
        <h4 className="mb-3 text-sm font-medium text-base-content sm:mb-4">
          SEO Meta Tags
        </h4>
        <div className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="meta_title" className="text-sm font-medium">
              Meta Title
            </label>
            <input
              id="meta_title"
              name="meta_title"
              placeholder="Custom title for search engines (optional)"
              value={metaTitle}
              onChange={(e) => setMetaTitle(e.target.value)}
              maxLength={60}
              className="input w-full text-sm sm:text-base"
            />
            <p className="text-sm text-base-content/70">
              {metaTitle.length}/60 characters
            </p>
          </div>

          <div className="space-y-2">
            <label htmlFor="meta_description" className="text-sm font-medium">
              Meta Description
            </label>
            <textarea
              id="meta_description"
              name="meta_description"
              placeholder="Custom description for search engines (optional)"
              value={metaDescription}
              onChange={(e) => setMetaDescription(e.target.value)}
              rows={3}
              maxLength={160}
              className="textarea resize-none text-sm sm:text-base"
            />
            <p className="text-sm text-base-content/70">
              {metaDescription.length}/160 characters
            </p>
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={isPending} className="w-full sm:w-auto">
          {isPending ? "Saving..." : "Save Introduction"}
        </Button>
      </div>
    </form>
  );
}
