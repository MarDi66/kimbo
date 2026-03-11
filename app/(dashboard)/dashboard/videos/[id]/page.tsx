import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeftIcon } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getAiQuotaSnapshot } from "@/lib/billing/ai-usage";
import type { HybridPage, Profile, Video } from "@/types/database";
import { PublishToggle, TranscriptUpload, SectionsEditor } from "@/components/hybrid-page";
import { getHybridSections } from "@/lib/hybrid-sections";
import { Badge } from "@/components/ui/badge";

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

  const { data: hybridPage, error: hybridPageError } = await supabase
    .from("hybrid_pages")
    .select("*")
    .eq("video_id", video.id)
    .maybeSingle<HybridPage>();

  if (hybridPageError) {
    console.error("Failed to load hybrid page sections:", hybridPageError);
  }

  const initialSections = getHybridSections(hybridPage);

  const publicUrl = profile?.username
    ? `/${profile.username}/${video.slug}`
    : null;

  const transcriptWordCount = video.transcript
    ? video.transcript.split(/\s+/).filter((word) => word.length > 0).length
    : 0;

  const captionsStatus = getCaptionsStatusMeta(video.captions_status);
  const quota = await getAiQuotaSnapshot(user.id).catch((error) => {
    console.error("Failed to load AI quota for video edit page:", error);
    return null;
  });
  const isAiAvailable = quota ? quota.creditsRemaining > 0 : true;
  const quotaMessage = quota
    ? `AI credits used: ${quota.creditsUsed}/${quota.creditsLimit}. Resets on ${new Date(
        quota.periodEnd,
      ).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })}.`
    : null;

  return (
    <div className="space-y-4 md:space-y-8">
      <div className="space-y-3">
        <Link
          href="/dashboard/videos"
          className="link link-hover inline-flex items-center text-sm text-base-content/70 no-underline"
        >
          <ArrowLeftIcon className="mr-1 h-4 w-4" />
          Back to Videos
        </Link>
        <h1 className="text-xl font-bold text-base-content sm:text-2xl wrap-break-word">
          {video.title}
        </h1>
      </div>

      <PublishToggle
        videoId={video.id}
        currentStatus={video.status}
        publicUrl={publicUrl}
      />

      <SectionsEditor
        videoId={video.id}
        initialSections={initialSections}
        isAiAvailable={isAiAvailable}
        quotaMessage={quotaMessage}
        upgradeUrl="/dashboard/billing"
      />

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-base-content sm:text-lg">
            Source Transcript
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <Badge className={captionsStatus.className}>{captionsStatus.label}</Badge>
            <Badge>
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
