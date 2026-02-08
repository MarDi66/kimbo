import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import type { Profile, Video } from "@/types/database";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  PublishToggle,
  TranscriptUpload,
  VideoDetailsEditor,
} from "@/components/hybrid-page";

export const metadata: Metadata = {
  title: "Edit Video",
};

interface VideoEditPageProps {
  params: Promise<{ id: string }>;
}

function getCaptionsStatusMeta(status: Video["captions_status"]) {
  switch (status) {
    case "available":
      return {
        label: "Captions available",
        className: "bg-green-500/10 text-green-600",
      };
    case "unavailable":
      return {
        label: "No captions",
        className: "bg-yellow-500/10 text-yellow-700",
      };
    default:
      return {
        label: "Captions unknown",
        className: "bg-muted text-muted-foreground",
      };
  }
}

export default async function VideoEditPage({ params }: VideoEditPageProps) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: video, error } = await supabase
    .from("videos")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single<Video>();

  if (error || !video) {
    notFound();
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("username")
    .eq("id", user.id)
    .single<Pick<Profile, "username">>();

  const publicUrl = profile?.username
    ? `/${profile.username}/${video.slug}`
    : null;

  const transcriptWordCount = video.transcript
    ? video.transcript.split(/\s+/).filter((word) => word.length > 0).length
    : 0;

  const captionsStatus = getCaptionsStatusMeta(video.captions_status);

  return (
    <div className="space-y-4 md:space-y-8">
      <div className="space-y-3">
        <Link
          href="/dashboard/videos"
          className="inline-flex items-center text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="mr-1 h-4 w-4" />
          Back to Videos
        </Link>
        <h1 className="text-xl font-bold text-foreground sm:text-2xl wrap-break-word">
          {video.title}
        </h1>
      </div>

      <PublishToggle
        videoId={video.id}
        currentStatus={video.status}
        publicUrl={publicUrl}
      />

      <Card className="border-border/50">
        <CardHeader>
          <CardTitle>Video Details</CardTitle>
        </CardHeader>
        <CardContent>
          <VideoDetailsEditor
            videoId={video.id}
            initialData={{
              title: video.title,
              description: video.description,
            }}
          />
        </CardContent>
      </Card>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-foreground sm:text-lg">
            Captions and Transcript
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <Badge className={captionsStatus.className}>{captionsStatus.label}</Badge>
            <Badge variant="outline">
              {video.transcript
                ? `${transcriptWordCount.toLocaleString()} transcript words`
                : "No transcript"}
            </Badge>
          </div>
        </div>
        <TranscriptUpload videoId={video.id} transcript={video.transcript} />
      </section>
    </div>
  );
}
