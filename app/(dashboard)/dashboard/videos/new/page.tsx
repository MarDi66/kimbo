import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { extractYouTubeId, getYouTubeThumbnail, slugify } from "@/lib/utils";
import type { Video } from "@/types/database";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Add New Video",
};

async function createVideo(formData: FormData): Promise<void> {
  "use server";

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const youtubeUrl = formData.get("youtube_url") as string;
  const title = formData.get("title") as string;
  const targetQuestion = formData.get("target_question") as string;
  const description = formData.get("description") as string;
  const transcript = formData.get("transcript") as string;

  if (!youtubeUrl || !title || !targetQuestion) {
    redirect("/dashboard/videos/new?error=missing_fields");
  }

  const youtubeId = extractYouTubeId(youtubeUrl);
  if (!youtubeId) {
    redirect("/dashboard/videos/new?error=invalid_url");
  }

  const slug = slugify(title);
  const thumbnailUrl = getYouTubeThumbnail(youtubeId);

  const videoData: Partial<Video> = {
    user_id: user.id,
    youtube_url: youtubeUrl,
    youtube_id: youtubeId,
    title,
    slug,
    target_question: targetQuestion,
    description: description || null,
    transcript: transcript || null,
    thumbnail_url: thumbnailUrl,
    status: "draft",
  };

  const { data: video, error } = await supabase
    .from("videos")
    .insert(videoData as never)
    .select("id")
    .single<{ id: string }>();

  if (error || !video) {
    console.error("Error creating video:", error);
    redirect("/dashboard/videos/new?error=create_failed");
  }

  redirect(`/dashboard/videos/${video.id}`);
}

export default async function NewVideoPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-8">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/dashboard/videos">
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
                d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18"
              />
            </svg>
            Back to Videos
          </Link>
        </Button>
        <h1 className="mt-4 text-2xl font-bold text-foreground">
          Add New Video
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Create a Hybrid Page for your YouTube video
        </p>
      </div>

      <form action={createVideo} className="space-y-6">
        {/* Video Details */}
        <Card className="border-border/50">
          <CardHeader>
            <CardTitle>Video Details</CardTitle>
            <CardDescription>
              Paste your YouTube video URL to get started
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="youtube_url">
                YouTube URL <span className="text-destructive">*</span>
              </Label>
              <Input
                type="url"
                id="youtube_url"
                name="youtube_url"
                placeholder="https://www.youtube.com/watch?v=..."
                required
                className="h-11"
              />
              <p className="text-xs text-muted-foreground">
                Supports youtube.com and youtu.be links
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="title">
                Title <span className="text-destructive">*</span>
              </Label>
              <Input
                type="text"
                id="title"
                name="title"
                placeholder="How to Fix a Wall Hole"
                required
                className="h-11"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="target_question">
                Target Question <span className="text-destructive">*</span>
              </Label>
              <Input
                type="text"
                id="target_question"
                name="target_question"
                placeholder="How do I fix a hole in drywall?"
                required
                className="h-11"
              />
              <p className="text-xs text-muted-foreground">
                What specific question does this video answer? (1 video = 1
                question)
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <textarea
                id="description"
                name="description"
                rows={3}
                placeholder="A brief description of your video..."
                className="flex min-h-20 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>
          </CardContent>
        </Card>

        {/* Transcript */}
        <Card className="border-border/50">
          <CardHeader>
            <CardTitle>Transcript</CardTitle>
            <CardDescription>
              Add the video transcript for AI indexing
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Label htmlFor="transcript">Video Transcript</Label>
              <textarea
                id="transcript"
                name="transcript"
                rows={8}
                placeholder="Paste or type the video transcript here..."
                className="flex min-h-50 w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              />
              <p className="text-xs text-muted-foreground">
                You can copy this from YouTube&apos;s auto-generated captions
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Submit */}
        <div className="flex items-center justify-end gap-3">
          <Button variant="outline" asChild>
            <Link href="/dashboard/videos">Cancel</Link>
          </Button>
          <Button type="submit">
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
                d="M12 4.5v15m7.5-7.5h-15"
              />
            </svg>
            Create Video
          </Button>
        </div>
      </form>
    </div>
  );
}
