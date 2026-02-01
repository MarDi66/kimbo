"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { updateHybridPageIntroduction } from "@/app/(dashboard)/dashboard/videos/actions";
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
        <Label htmlFor="introduction" className="sr-only">
          Introduction
        </Label>
        <Textarea
          id="introduction"
          name="introduction"
          placeholder="Write a compelling introduction that answers the target question directly. This will be the first thing AI bots read..."
          value={introduction}
          onChange={(e) => setIntroduction(e.target.value)}
          rows={6}
          className="resize-none text-sm sm:text-base"
        />
        <p className="text-sm text-muted-foreground">
          Write 2-3 paragraphs that directly answer the target question. Be
          concise and informative.
        </p>
      </div>

      <div className="border-t border-border pt-4 sm:pt-6">
        <h4 className="mb-3 text-sm font-medium text-foreground sm:mb-4">
          SEO Meta Tags
        </h4>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="meta_title">Meta Title</Label>
            <Input
              id="meta_title"
              name="meta_title"
              placeholder="Custom title for search engines (optional)"
              value={metaTitle}
              onChange={(e) => setMetaTitle(e.target.value)}
              maxLength={60}
              className="text-sm sm:text-base"
            />
            <p className="text-sm text-muted-foreground">
              {metaTitle.length}/60 characters
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="meta_description">Meta Description</Label>
            <Textarea
              id="meta_description"
              name="meta_description"
              placeholder="Custom description for search engines (optional)"
              value={metaDescription}
              onChange={(e) => setMetaDescription(e.target.value)}
              rows={3}
              maxLength={160}
              className="resize-none text-sm sm:text-base"
            />
            <p className="text-sm text-muted-foreground">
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
