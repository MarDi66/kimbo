import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import type { Profile, Video } from "@/types/database";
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
        className: "bg-success/15 text-success",
      };
    case "unavailable":
      return {
        label: "No captions",
        className: "bg-warning/15 text-warning",
      };
    default:
      return {
        label: "Captions unknown",
        className: "bg-base-200 text-base-content/70",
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
          className="inline-flex items-center text-sm text-base-content/70 transition-colors hover:text-base-content"
        >
          <ArrowLeft className="mr-1 h-4 w-4" />
          Back to Videos
        </Link>
        <h1 className="text-xl font-bold text-base-content sm:text-2xl break-words">
          {video.title}
        </h1>
      </div>

      <PublishToggle
        videoId={video.id}
        currentStatus={video.status}
        publicUrl={publicUrl}
      />

      <div className="border-base-300/50">
        <div>
          <div>Video Details</div>
        </div>
        <div>
          <VideoDetailsEditor
            videoId={video.id}
            initialData={{
              title: video.title,
              description: video.description,
            }}
          />
        </div>
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-base-content sm:text-lg">
            Captions and Transcript
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <span className={captionsStatus.className}>{captionsStatus.label}</span>
            <span>
              {video.transcript
                ? `${transcriptWordCount.toLocaleString()} transcript words`
                : "No transcript"}
            </span>
          </div>
        </div>
        <TranscriptUpload videoId={video.id} transcript={video.transcript} />
      </section>
    </div>
  );
}
