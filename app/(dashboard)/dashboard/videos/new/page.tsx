import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getAiQuotaSnapshot } from "@/lib/billing/ai-usage";
import { YoutubeVideoPicker } from "@/components/videos/youtube-video-picker";

export const metadata: Metadata = {
  title: "Add New Video",
};

export default async function NewVideoPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: youtubeAccount } = await supabase
    .from("youtube_accounts")
    .select("id, channel_id, channel_title, scopes")
    .eq("user_id", user.id)
    .maybeSingle<{
      id: string;
      channel_id: string | null;
      channel_title: string | null;
      scopes: string[];
    }>();

  const aiQuota = await getAiQuotaSnapshot(user.id).catch((error) => {
    console.error("Failed to load AI quota on import page:", error);
    return null;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-base-content">Add New Video</h1>
          <p className="mt-1 text-sm text-base-content/70">
            Import a YouTube video into your dashboard
          </p>
        </div>
        <Link href="/dashboard/videos" className="btn">
          Back to Videos
        </Link>
      </div>

      {!youtubeAccount ? (
        <div className="card card-border border-base-300/50 bg-base-100">
          <div className="card-body gap-4 sm:gap-6">
            <div className="space-y-2">
              <h2 className="card-title">Connect YouTube</h2>
              <p className="text-base-content/70">
              Connect your YouTube account to import your videos and captions.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <Link href="/api/youtube/connect?next=/dashboard/videos/new" className="btn w-full sm:w-auto">
                Connect YouTube
              </Link>
              <Link href="/dashboard/settings" className="btn btn-outline w-full sm:w-auto">
                Go to Settings
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <YoutubeVideoPicker
          channelTitle={youtubeAccount.channel_title}
          aiCreditsRemaining={aiQuota?.creditsRemaining ?? null}
          aiCreditsLimit={aiQuota?.creditsLimit ?? null}
          aiPeriodEnd={aiQuota?.periodEnd ?? null}
        />
      )}
    </div>
  );
}
