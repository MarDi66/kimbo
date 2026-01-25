"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { updateVideo } from "@/app/(dashboard)/dashboard/videos/actions";
import { toast } from "sonner";

interface VideoDetailsEditorProps {
  videoId: string;
  initialData: {
    title: string;
    description: string | null;
    transcript: string | null;
    target_question: string;
  };
}

export function VideoDetailsEditor({
  videoId,
  initialData,
}: VideoDetailsEditorProps) {
  const [isPending, startTransition] = useTransition();
  const [title, setTitle] = useState(initialData.title);
  const [description, setDescription] = useState(initialData.description || "");
  const [transcript, setTranscript] = useState(initialData.transcript || "");
  const [targetQuestion, setTargetQuestion] = useState(
    initialData.target_question,
  );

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
        <Label htmlFor="title">Video Title</Label>
        <Input
          id="title"
          name="title"
          placeholder="Enter video title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          className="text-sm sm:text-base"
        />
        <p className="text-sm text-muted-foreground">
          This will also update the URL slug for your hybrid page.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="target_question">Target Question</Label>
        <Input
          id="target_question"
          name="target_question"
          placeholder="What question does this video answer?"
          value={targetQuestion}
          onChange={(e) => setTargetQuestion(e.target.value)}
          required
          className="text-sm sm:text-base"
        />
        <p className="text-sm text-muted-foreground">
          The specific question AI users might ask that this video answers. Be
          specific and natural.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          name="description"
          placeholder="Brief description of the video content..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
          className="resize-none text-sm sm:text-base"
        />
        <p className="text-sm text-muted-foreground">
          A short summary of what viewers will learn from this video.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="transcript">Video Transcript</Label>
        <Textarea
          id="transcript"
          name="transcript"
          placeholder="Paste the full transcript of your video here..."
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          rows={10}
          className="font-mono text-xs sm:text-sm"
        />
        <p className="text-sm text-muted-foreground">
          The full transcript helps AI bots understand and cite your content
          accurately. You can get this from YouTube&apos;s auto-generated
          captions.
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
